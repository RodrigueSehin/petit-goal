// Regroupe plusieurs messages du jeu dans un seul message WebSocket.
// L'invité produit 120 commandes par seconde et l'hôte 20 instantanés :
// envoyés un par un, ils dépasseraient les quotas gratuits. Groupés toutes
// les 50 ms, cela fait 20 messages par seconde et par joueur.
// Format : [type u8 : 0 texte, 1 binaire][longueur u16][octets]...
export type Item=string|ArrayBuffer
export const MAX_FRAME=16384
const encoder=new TextEncoder(),decoder=new TextDecoder()

export function pack(items:Item[]):ArrayBuffer[]{
  const frames:ArrayBuffer[]=[]
  let parts:Uint8Array[]=[],size=0
  const flush=()=>{
    if(!size)return
    const out=new Uint8Array(size);let at=0
    for(const p of parts){out.set(p,at);at+=p.length}
    frames.push(out.buffer);parts=[];size=0
  }
  for(const item of items){
    const body=typeof item==='string'?encoder.encode(item):new Uint8Array(item)
    if(body.length+3>MAX_FRAME)throw RangeError('message trop long pour le relais')
    if(size+body.length+3>MAX_FRAME)flush()
    const head=new Uint8Array(3)
    head[0]=typeof item==='string'?0:1
    new DataView(head.buffer).setUint16(1,body.length)
    parts.push(head,body);size+=3+body.length
  }
  flush()
  return frames
}

export function unpack(frame:ArrayBuffer):Item[]|null{
  const view=new DataView(frame),items:Item[]=[]
  let at=0
  while(at<frame.byteLength){
    if(at+3>frame.byteLength)return null
    const type=view.getUint8(at),length=view.getUint16(at+1)
    const start=at+3,end=start+length
    if(type>1||end>frame.byteLength)return null
    items.push(type===0?decoder.decode(new Uint8Array(frame,start,length)):frame.slice(start,end))
    at=end
  }
  return items
}
