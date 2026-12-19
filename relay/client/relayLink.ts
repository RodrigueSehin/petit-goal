// Remplaçant de DirectLink (src/duoLink.ts) quand les deux joueurs passent
// par le relais au lieu d'une connexion directe. Même interface pour Room
// (src/duoRoom.ts) : send(valeur, rapide) et close(), et les mêmes
// messages de lien dans la boîte de réception ({"kind":"linked"} et
// {"kind":"lost"}). Room n'a donc pas à changer.
// À copier dans src/ le jour où le relais est branché.
import {pack, unpack, type Item} from './frames.ts'

export type RelayPass={room:string,role:'host'|'guest',exp:number,sig:string}
type Inbox=(msg:string|ArrayBuffer)=>void

const FLUSH_MS=50
const RETRY_MS=[250,500,1000,2000,3000,3000]   // ~10 s, comme la pause de reconnexion

export class RelayLink{
  private socket?:WebSocket
  private queue:Item[]=[]
  private latest?:ArrayBuffer      // dernier instantané « rapide » non envoyé
  private timer=0
  private tries=0
  private linked=false
  private stopped=false
  private origin:string
  private pass:RelayPass
  private inbox:Inbox
  constructor(origin:string,pass:RelayPass,inbox:Inbox){
    this.origin=origin;this.pass=pass;this.inbox=inbox
    this.open()
  }
  private url(){
    const {room,role,exp,sig}=this.pass
    const u=new URL('/parties/duo/'+encodeURIComponent(room),this.origin.replace(/^http/,'ws'))
    u.search=new URLSearchParams({role,exp:String(exp),sig}).toString()
    return u.toString()
  }
  private open(){
    const ws=this.socket=new WebSocket(this.url())
    ws.binaryType='arraybuffer'
    ws.onopen=()=>{this.tries=0}
    ws.onmessage=({data})=>{
      if(this.stopped)return
      if(typeof data==='string'){
        // Messages du relais : présence de l'autre joueur.
        let m:{relay?:string,here?:boolean}
        try{m=JSON.parse(data)}catch{return}
        if(m.relay==='peer')this.setLinked(!!m.here)
        return
      }
      for(const item of unpack(data)??[])this.inbox(item)
    }
    ws.onclose=()=>{
      if(this.stopped)return
      this.setLinked(false)
      const wait=RETRY_MS[this.tries++]
      if(wait!==undefined)setTimeout(()=>{if(!this.stopped)this.open()},wait)
    }
  }
  private setLinked(ok:boolean){
    if(this.linked===ok)return
    this.linked=ok
    this.inbox(ok?'{"kind":"linked"}':'{"kind":"lost"}')
  }
  // fast = instantané de position : seul le plus récent compte.
  send(value:string|ArrayBuffer,fast=false){
    if(this.stopped)return
    if(fast&&value instanceof ArrayBuffer)this.latest=value
    else this.queue.push(value)
    if(!this.timer)this.timer=window.setTimeout(()=>this.flush(),FLUSH_MS)
  }
  private flush(){
    this.timer=0
    const ws=this.socket
    if(!ws||ws.readyState!==WebSocket.OPEN)return
    const items=this.queue
    if(this.latest&&ws.bufferedAmount<65536)items.push(this.latest)
    this.queue=[];this.latest=undefined
    for(const frame of pack(items))ws.send(frame)
  }
  close(){
    this.stopped=true
    clearTimeout(this.timer)
    this.socket?.close(1000)
  }
}
