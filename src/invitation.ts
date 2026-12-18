export const codeFormat=/^[A-HJ-NP-Z2-9]{6}$/
export const needInternet='Connecte-toi à Internet pour trouver ton partenaire sur le site du jeu.'
export const unavailable='Impossible de trouver ton partenaire pour le moment. Réessaie dans un instant.'
export const unknownCode='Code introuvable. Vérifie les lettres ou demande un nouveau code.'
export const blocked='Ce Wi-Fi bloque peut-être les appareils entre eux. Essaie le partage de connexion d’un téléphone.'
export class InvitationError extends Error {}
export function failure(error:unknown){
  return error instanceof InvitationError?error.message:!navigator.onLine?needInternet:unavailable
}
export function inviteURL(code:string) {
  return location.origin+location.pathname+'#partie='+code
}
export function readInvite(value:string) {
  const code=value.slice(-6)
  return codeFormat.test(code)&&value===inviteURL(code)?code:''
}

type Invitation={code:string,key:string}
type Listing={code:string,club:number,mode:'versus'|'coop'}
type Reply={sdp?:string,rooms?:Listing[],code?:string,key?:string}
export async function signal(action:string,fields:object={},abort?:AbortSignal):Promise<Reply>{
  const cancel=new AbortController()
  const timeout=setTimeout(()=>cancel.abort(),6000)
  const close=()=>cancel.abort()
  abort?.throwIfAborted()
  abort?.addEventListener('abort',close,{once:true})
  try{
    const reply=await fetch('/api/duo',{
      method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',
      cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:cancel.signal,
      keepalive:action==='close',body:JSON.stringify({action,...fields})
    })
    if(reply.status===403)throw new InvitationError('Connecte les deux appareils au même Wi-Fi.')
    if(reply.status===404)throw new InvitationError(unknownCode)
    if(reply.status===409)throw new InvitationError('Cette partie a déjà commencé. Demande un nouveau code.')
    if(reply.status===429)throw new InvitationError('Trop de demandes. Réessaie dans une minute.')
    if(!reply.ok)throw new InvitationError(unavailable)
    return await reply.json()
  }finally{
    clearTimeout(timeout)
    abort?.removeEventListener('abort',close)
  }
}
export class InvitationSession {
  private controller=new AbortController()
  private host?:Invitation
  get closed(){return this.controller.signal.aborted}
  request(action:string,fields:object={}){
    return signal(action,fields,this.controller.signal)
  }
  async create(sdp:string,club:number,mode:string){
    const {code,key}=await this.request('create',{sdp,club,mode})
    if(!code||!codeFormat.test(code)||!key)throw new InvitationError(unavailable)
    this.host={code,key}
    return code
  }
  async answer(){
    while(!this.closed&&this.host){
      const {sdp}=await this.request('poll',this.host)
      if(sdp)return sdp
      await new Promise(resolve=>setTimeout(resolve,1000))
    }
    throw new InvitationError(unavailable)
  }
  end(){
    this.controller.abort()
    if(this.host)void signal('close',this.host).catch(()=>{})
    this.host=undefined
  }
}
