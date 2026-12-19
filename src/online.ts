import { bi } from './i18n.ts'
import { InvitationError, unavailable } from './invitation.ts'
import type { RelayPass } from './relayLink.ts'
import type { Duel } from './duoProtocol.ts'

// « En ligne » : trouve un adversaire inconnu par /api/quick, puis renvoie
// le laissez-passer de la salle du relais où jouer.
export type Opponent={role:'host'|'guest',relay:RelayPass}
type Reply={status:number,body:{role?:string,ticket?:string,key?:string,status?:string,relay?:RelayPass}}

async function ask(action:string,fields:object,abort?:AbortSignal):Promise<Reply>{
  const cancel=new AbortController()
  const timeout=setTimeout(()=>cancel.abort(),6000)
  const close=()=>cancel.abort()
  abort?.throwIfAborted()
  abort?.addEventListener('abort',close,{once:true})
  try{
    const reply=await fetch('/api/quick',{
      method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',
      cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:cancel.signal,
      keepalive:action==='leave',body:JSON.stringify({action,...fields})
    })
    if(reply.status===429)throw new InvitationError(()=>bi('Trop de demandes. Réessaie dans une minute.','Too many requests. Try again in a minute.'))
    if(reply.status===503)throw new InvitationError(()=>bi('Le jeu en ligne n’est pas disponible pour le moment.','Online play isn’t available right now.'))
    return {status:reply.status,body:reply.ok?await reply.json():{}}
  }finally{
    clearTimeout(timeout)
    abort?.removeEventListener('abort',close)
  }
}

function checked(pass:RelayPass|undefined,role:'host'|'guest'):Opponent{
  if(!pass||pass.role!==role||!/^https:\/\//.test(pass.url)||typeof pass.room!=='string'||
     !Number.isInteger(pass.exp)||typeof pass.sig!=='string')throw new InvitationError(()=>unavailable)
  return {role,relay:pass}
}
const sleep=(ms:number,abort:AbortSignal)=>new Promise<void>((resolve,reject)=>{
  const t=setTimeout(resolve,ms)
  abort.addEventListener('abort',()=>{clearTimeout(t);reject(abort.reason)},{once:true})
})

// waiting() est appelé quand on attend que quelqu'un arrive.
export async function findOpponent(mode:Duel,rule:number,abort:AbortSignal,waiting:()=>void):Promise<Opponent>{
  for(;;){
    const join=await ask('join',{mode,rule},abort)
    if(join.status===200)return checked(join.body.relay,'guest')
    const {ticket,key}=join.body
    if(join.status!==201||!ticket||!key)throw new InvitationError(()=>unavailable)
    waiting()
    try{
      for(;;){
        await sleep(1500,abort)
        const poll=await ask('poll',{ticket,key},abort)
        if(poll.status===404)break           // ticket perdu : on se remet dans la file
        if(poll.status!==200)throw new InvitationError(()=>unavailable)
        if(poll.body.status==='matched')return checked(poll.body.relay,'host')
      }
    }catch(e){
      void ask('leave',{ticket,key,mode,rule}).catch(()=>{})
      throw e
    }
  }
}
