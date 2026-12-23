import { bi } from './i18n.ts'
import { InvitationError, unavailable } from './invitation.ts'
import type { RelayPass } from './relayLink.ts'
import type { Duel } from './duoProtocol.ts'

// « En ligne » : trouve un adversaire inconnu par /api/quick, puis renvoie
// le laissez-passer de la salle du relais où jouer.
export type Opponent={role:'host'|'guest',relay:RelayPass}
type Reply={status:number,body:{role?:string,ticket?:string,key?:string,status?:string,relay?:RelayPass}}

async function ask(action:string,fields:object,abort?:AbortSignal):Promise<Reply>{
  abort?.throwIfAborted()
  const cancel=new AbortController()
  const timeout=setTimeout(()=>cancel.abort(),6000)
  const close=()=>cancel.abort()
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
  abort.throwIfAborted()
  const cancel=()=>{clearTimeout(t);reject(abort.reason)}
  const t=setTimeout(()=>{abort.removeEventListener('abort',cancel);resolve()},ms)
  abort.addEventListener('abort',cancel,{once:true})
})

// Une inscription peut déjà avoir créé un ticket côté serveur. Laisser finir
// cette seule requête permet de le libérer même après un départ contre l'IA.
export async function findOpponent(mode:Duel,rule:number,abort:AbortSignal,waiting:()=>void):Promise<Opponent>{
  abort.throwIfAborted()
  if(mode!=='versus')throw new InvitationError(()=>unavailable)
  let current:{ticket:string,key:string}|undefined
  const leave=()=>{
    if(!current)return
    void ask('leave',{...current,mode,rule}).catch(()=>{})
    current=undefined
  }
  async function search():Promise<Opponent>{
    for(;;){
      abort.throwIfAborted()
      const join=await ask('join',{mode,rule})
      const {ticket,key}=join.body
      if(join.status===201&&ticket&&key)current={ticket,key}
      abort.throwIfAborted()
      if(join.status===200)return checked(join.body.relay,'guest')
      if(!current)throw new InvitationError(()=>unavailable)
      waiting()
      for(;;){
        await sleep(1500,abort)
        const poll=await ask('poll',current,abort)
        abort.throwIfAborted()
        if(poll.status===404){current=undefined;break} // ticket expiré
        if(poll.status!==200)throw new InvitationError(()=>unavailable)
        if(poll.body.status==='matched')return checked(poll.body.relay,'host')
        if(poll.body.status!=='waiting')throw new InvitationError(()=>unavailable)
      }
    }
  }
  return new Promise((resolve,reject)=>{
    const cancel=()=>{leave();reject(abort.reason)}
    abort.addEventListener('abort',cancel,{once:true})
    search().then(resolve,error=>{leave();reject(error)})
      .finally(()=>abort.removeEventListener('abort',cancel))
  })
}

// Salon privé : un code à partager pour enchaîner les matchs entre amis, où
// qu'ils soient (le match passe par le relais). Le créateur garde sa clé sur
// cet appareil pour reprendre sa place d'hôte s'il revient.
export type Salon={code:string,role:'host'|'guest',rule:number,relay:RelayPass}
const SALON_KEY='pg.salon.v1'
const salonFormat=/^[A-HJ-NP-Z2-9]{6}$/
export function salonURL(code:string){
  return location.origin+location.pathname+'#salon='+code
}
export function readSalon(value:string){
  const code=/[#&]salon=([A-Za-z0-9]{6})(?:&|$)/.exec(value)?.[1]?.toUpperCase()
  return code&&salonFormat.test(code)?code:null
}
function salonKey(code:string){
  try{
    const saved=JSON.parse(localStorage.getItem(SALON_KEY)??'null')
    return saved?.code===code&&saved.until>Date.now()&&typeof saved.key==='string'?saved.key as string:undefined
  }catch{return undefined}
}
export async function openSalon(rule:number,abort?:AbortSignal):Promise<Salon>{
  const reply=await ask('salon',{mode:'versus',rule},abort)
  const {code,key,relay}=reply.body as {code?:string,key?:string,relay?:RelayPass}
  if(reply.status!==201||!code||!salonFormat.test(code)||!key)throw new InvitationError(()=>unavailable)
  try{localStorage.setItem(SALON_KEY,JSON.stringify({code,key,until:Date.now()+3*3600e3}))}catch{/* navigation privée */}
  return {code,role:'host',rule,relay:checked(relay,'host').relay}
}
export async function enterSalon(code:string,abort?:AbortSignal):Promise<Salon|null>{
  const key=salonKey(code)
  const reply=await ask('enter',{code,...(key?{key}:{})},abort)
  if(reply.status===404||reply.status===400)return null
  const {role,rule,relay}=reply.body as {role?:string,rule?:number,relay?:RelayPass}
  if(reply.status!==200||(role!=='host'&&role!=='guest')||!Number.isInteger(rule))throw new InvitationError(()=>unavailable)
  return {code,role,rule:rule!,relay:checked(relay,role).relay}
}
