// Lancement explicite uniquement. Un serveur est limité à la boucle locale
// pour le capitaine. Le second reçoit un seul invité du même réseau privé.
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { WebSocketServer, WebSocket } from 'ws'
import { lifetime, macWifi, makeTicket, privateAddress, readPage, subnet, terminalQR, wifiNetwork } from './phone.mjs'

export function findNetwork(interfaces=networkInterfaces()){
  const device=process.env.PG_WIFI
  if(!device && process.platform==='darwin') return macWifi()
  const ports=device?[device]:Object.keys(interfaces).filter(d=>/wi[-‐‑ ]?fi|wireless|wlan|^en\d+$/i.test(d))
  const found=wifiNetwork(ports,interfaces)
  if(!found)throw new Error('Carte Wi-Fi privée introuvable. Consulte docs/reseau.md pour choisir la carte.')
  return found
}
export function allowed(request,endpoint,upgrade,now=Date.now()){
  const {localAddress:local,localPort:port,remoteAddress:ip}=request.socket
  const {host,ticket,prefix,expires,role}=endpoint
  const origin=host+':'+port
  return now<expires && local===host && request.headers.host===origin &&
    (role==='host'||host==='127.0.0.1'?ip==='127.0.0.1':privateAddress(ip)&&subnet(ip,prefix)===subnet(host,prefix)) &&
    (upgrade ? request.method==='GET' && request.headers.origin==='http://'+origin && request.url===ticket+'/stream'
      : ['HEAD','GET'].includes(request.method) && request.url===ticket)
}

export async function relay(network,html){
  const sockets=new Map(), servers=[], expires=Date.now()+lifetime
  const peer=role=>sockets.get(role==='host'?'guest':'host')
  const stop=()=>{
    for(const s of sockets.values())s.terminate()
    for(const server of servers){server.close();server.closeAllConnections()}
  }
  async function endpoint(role,host){
    const ticket=makeTicket()
    const key={host,prefix:network.prefix,role,ticket,expires}
    const server=createServer({headersTimeout:8000,requestTimeout:12000},(req,res)=>{
      if(!allowed(req,key,false)){
        res.writeHead(404,{'Cache-Control':'no-store',Connection:'close'});res.end();return
      }
      res.writeHead(200,{
        'Content-Type':'text/html; charset=utf-8','Content-Length':html.byteLength,
        'Cache-Control':'no-store','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin',
        'X-Content-Type-Options':'nosniff','Content-Security-Policy':"frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
        Connection:'close'
      })
      res.end(req.method==='HEAD'?undefined:html)
    })
    servers.push(server)
    server.maxConnections=5
    const ws=new WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false})
    server.on('upgrade',(req,socket,head)=>{
      socket.on('error',()=>socket.destroy())
      if(!allowed(req,key,true)||sockets.has(role)){socket.destroy();return}
      ws.handleUpgrade(req,socket,head,s=>{
        sockets.set(role,s)
        let last=Date.now(),packets=0
        s.on('error',()=>s.terminate())
        s.on('close',()=>{
          sockets.delete(role)
          const other=peer(role)
          if(other?.readyState===WebSocket.OPEN)other.send(JSON.stringify({kind:role==='host'?'left':'lost'}))
        })
        s.on('message',(value,binary)=>{
          const t=Date.now()
          if(t-last>1000){packets=0;last=t}
          if(++packets>350){s.close(1008);return}
          const other=peer(role)
          if(other?.readyState!==WebSocket.OPEN || other.bufferedAmount>65536)return
          if(binary && (role==='guest'?value.length!==8:value.length>256))return
          other.send(value,{binary})
        })
        if(peer(role)?.readyState===WebSocket.OPEN){
          s.send('{"kind":"linked"}')
          peer(role).send('{"kind":"linked"}')
        }
      })
    })
    await new Promise((resolve,reject)=>{
      server.once('error',reject)
      server.listen({host,port:0,exclusive:true},resolve)
    })
    return 'http://'+host+':'+server.address().port+ticket+'#duo-'+role
  }
  try{
    const host=await endpoint('host','127.0.0.1')
    const guest=await endpoint('guest',network.host)
    return {host,guest,stop}
  }catch(e){stop();throw e}
}
async function main(){
  const network=findNetwork(),html=await readPage()
  const session=await relay(network,html)
  let stopped=false
  const stop=()=>{
    if(stopped)return
    stopped=true;clearTimeout(timeout);clearInterval(check)
    session.stop()
    console.log('\nSalon fermé.')
  }
  const timeout=setTimeout(stop,lifetime)
  const check=setInterval(()=>{
    const live=wifiNetwork([network.device],networkInterfaces())
    if(live?.host!==network.host||live.prefix!==network.prefix)stop()
  },5000)
  for(const signal of ['SIGINT','SIGHUP','SIGTERM'])process.once(signal,stop)
  if(process.platform==='win32')console.log('Si Windows le propose, autorise Node uniquement sur Réseaux privés. Sur ton Wi-Fi de confiance, ouvre Paramètres > Réseau et Internet > Wi-Fi > Propriétés > Privé.')
  if(process.platform==='darwin')console.log('Si le Mac le demande, autorise le réseau local pour Terminal ou Node dans Réglages Système > Confidentialité et sécurité > Réseau local.')
  console.log('\n1. Sur cet ordinateur, ouvre ce lien dans le navigateur et choisis ton mode.\n'+session.host)
  console.log('\n2. Sur le même Wi-Fi privé, ton adversaire ou partenaire scanne ce code.\n')
  console.log(await terminalQR(session.guest))
  console.log(session.guest+'\n\nNe partage pas ces liens en public. Laisse ce terminal ouvert.\nDurée 15 minutes. Ctrl + C ferme le salon.')
}
if(import.meta.main)main().catch(e=>{console.error(e.message);process.exitCode=1})
