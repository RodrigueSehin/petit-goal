type Endpoint = { send:(value:string|ArrayBuffer,fast?:boolean)=>void, close:()=>void }
type Inbox = (msg:string|ArrayBuffer)=>void
export type Route = 'guest'|'host'
export class DirectLink implements Endpoint {
  private peer:RTCPeerConnection
  private control:RTCDataChannel
  private snapshots:RTCDataChannel
  private linked=false
  private stopped=false
  private role:Route
  constructor(role:Route,inbox:Inbox){
    this.role=role
    const conn=this.peer=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}],bundlePolicy:'max-bundle'})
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
    if(remote)await conn.setRemoteDescription({type:this.role==='host'?'answer':'offer',sdp:remote})
    if(remote&&this.role==='host')return ''
    await conn.setLocalDescription(this.role==='guest'?await conn.createAnswer():await conn.createOffer())
    if(conn.iceGatheringState!=='complete')await new Promise<void>(resolve=>{
      const flush=()=>{clearTimeout(timer);conn.onicegatheringstatechange=null;resolve()}
      const timer=setTimeout(flush,1800)
      conn.onicegatheringstatechange=()=>{if(conn.iceGatheringState==='complete')flush()}
    })
    return conn.localDescription?.sdp??''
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

