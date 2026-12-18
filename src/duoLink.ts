// Seules les données nécessaires à une liaison SCTP/DTLS locale passent dans
// le code d’appairage. Aucun serveur STUN, TURN ou de signalisation.
type Endpoint = { send:(value:string|ArrayBuffer,fast?:boolean)=>void, close:()=>void }
type Inbox = (msg:string|ArrayBuffer)=>void
export type Route = 'guest'|'host'
const hostAddress=/^(?:(?:10|192\.168|172\.(?:1[6-9]|2\d|3[01]))(?:\.\d{1,3})+|[a-z\d-]{1,100}\.local|(?:fd|fc)[0-9a-f:]{3,43})$/i
function validAddress(value:string){
  if(!hostAddress.test(value))return false
  if(value.endsWith('.local')||value.includes(':'))return true
  const parts=value.split('.')
  return parts.length===4&&parts.every(n=>/^\d{1,3}$/.test(n)&&Number(n)<=255)
}

export function packOffer(sdp:string,role:Route) {
  const lines=sdp.split(/\r?\n/)
  const get=(field:string)=>lines.find(l=>l.startsWith('a='+field+':'))?.split(':').slice(1).join(':')||''
  const digest=get('fingerprint').replace(/^sha-256 /i,'')
  const fingerprint=btoa(String.fromCharCode(...digest.split(':').map(hex=>parseInt(hex,16)))).replace(/=+$/,'')
  const paths=new Set<string>()
  for(const line of lines){
    if(!line.startsWith('a=candidate:'))continue
    const [,component,protocol,,ip,port,,kind]=line.split(' ')
    if(component==='1'&&protocol.toLowerCase()==='udp'&&kind==='host'&&validAddress(ip))
      paths.add(ip+'!'+Number(port).toString(36))
  }
  if(!paths.size)throw Error('Aucune adresse Wi-Fi locale. Utilise le lanceur sur ordinateur ou un partage de connexion.')
  return [role==='host'?'PG1H':get('setup')==='passive'?'PG1P':'PG1J',get('mid'),get('ice-ufrag'),get('ice-pwd'),fingerprint,...[...paths].slice(0,5)].join('~')
}

export function unpackOffer(raw:string,role:Route):RTCSessionDescriptionInit{
  const data=raw.trim()
  const [mark,id,user,password,fingerprint,...paths]=data.split('~')
  const wrong=()=>Error('Code invalide. Reprends le code affiché par l’autre appareil.')
  if(data.length>1300||!(role==='guest'?mark==='PG1H':mark==='PG1P'||mark==='PG1J')||
    !/^[a-zA-Z0-9_-]{1,32}$/.test(id??'')||!/^[a-zA-Z0-9+/]{4,256}$/.test(user??'')||
    !/^[a-zA-Z0-9+/]{22,256}$/.test(password??'')||!/^[a-zA-Z0-9+/]{43}$/.test(fingerprint??'')||
    !paths.length||paths.length>5)throw wrong()
  const hash=Array.from(atob(fingerprint),ch=>ch.charCodeAt(0).toString(16).padStart(2,'0')).join(':').toUpperCase()
  const candidates=paths.map((path,index)=>{
    const [ip,base]=path.split('!')
    const port=parseInt(base,36)
    if(!validAddress(ip)||!/^[a-z0-9]{1,4}$/.test(base)||!(port>=1024&&port<=65535))throw wrong()
    return 'a=candidate:'+(index+1)+' 1 udp '+(2122260223-index)+' '+ip+' '+port+' typ host'
  })
  const setup=role==='guest'?'actpass':mark==='PG1P'?'passive':'active'
  const lines=['v=0','o=- 1776 2 IN IP4 127.0.0.1','s=-','t=0 0','a=group:BUNDLE '+id,
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0',
    'a=ice-ufrag:'+user,'a=ice-pwd:'+password,'a=fingerprint:sha-256 '+hash,
    'a=setup:'+setup,'a=mid:'+id,'a=sctp-port:5000','a=max-message-size:65536',
    ...candidates,'a=end-of-candidates','']
  return {type:role==='guest'?'offer':'answer',sdp:lines.join('\r\n')}
}

export class DirectLink implements Endpoint {
  private peer:RTCPeerConnection
  private control:RTCDataChannel
  private snapshots:RTCDataChannel
  private linked=false
  private stopped=false
  private role:Route
  constructor(role:Route,inbox:Inbox){
    this.role=role
    const conn=this.peer=new RTCPeerConnection({iceServers:[],bundlePolicy:'max-bundle'})
    this.control=conn.createDataChannel('duo',{negotiated:true,id:0,ordered:true})
    this.snapshots=conn.createDataChannel('pitch',{negotiated:true,id:1,ordered:false,maxRetransmits:0})
    for(const channel of [this.control,this.snapshots]){
      channel.binaryType='arraybuffer'
      channel.onmessage=({data})=>{if(!this.stopped)inbox(data)}
    }
    const connected=()=>{
      const ok=conn.connectionState==='connected'&&this.control.readyState==='open'
      if(this.stopped||this.linked===ok)return
      this.linked=ok;inbox(ok?'{"kind":"linked"}':'{"kind":"lost"}')
    }
    conn.onconnectionstatechange=connected
    this.control.onopen=this.control.onclose=connected
  }
  async exchange(remote?:string){
    const conn=this.peer
    if(remote)await conn.setRemoteDescription(unpackOffer(remote,this.role))
    if(remote&&this.role==='host')return ''
    await conn.setLocalDescription(this.role==='guest'?await conn.createAnswer():await conn.createOffer())
    if(conn.iceGatheringState!=='complete')await new Promise<void>(resolve=>{
      const flush=()=>{clearTimeout(timer);conn.onicegatheringstatechange=null;resolve()}
      const timer=setTimeout(flush,3000)
      conn.onicegatheringstatechange=()=>{if(conn.iceGatheringState==='complete')flush()}
    })
    return packOffer(conn.localDescription?.sdp??'',this.role)
  }
  send(value:string|ArrayBuffer,fast=false){
    const c=fast?this.snapshots:this.control
    if(c.readyState!=='open'||c.bufferedAmount>65536)return
    if(typeof value==='string')c.send(value)
    else c.send(value)
  }
  close(){
    this.stopped=true
    this.control.close();this.snapshots.close();this.peer.close()
  }
}

export function launcherRole(loc:Pick<Location,'protocol'|'hostname'|'pathname'|'hash'>):Route|null{
  if(loc.protocol!=='http:'||!/^\/p\/[\w-]{24}$/.test(loc.pathname))return null
  if(loc.hostname==='127.0.0.1'&&loc.hash==='#duo-host')return 'host'
  if((validAddress(loc.hostname)||loc.hostname==='127.0.0.1')&&loc.hash==='#duo-guest')return 'guest'
  return null
}
export function wifiSocket(inbox:Inbox):Endpoint{
  let closed=false,socket:WebSocket,timer=0
  const dial=()=>{
    socket=new WebSocket('ws://'+location.host+location.pathname+'/stream')
    socket.binaryType='arraybuffer'
    socket.onmessage=({data})=>{if(!closed)inbox(data)}
    socket.onclose=()=>{
      if(closed)return
      inbox('{"kind":"lost"}')
      if(!closed)timer=window.setTimeout(dial,1000)
    }
  }
  dial()
  return {
    send(value){if(socket.readyState===WebSocket.OPEN&&socket.bufferedAmount<65536)socket.send(value)},
    close(){closed=true;clearTimeout(timer);socket.close()}
  }
}
