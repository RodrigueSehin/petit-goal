import { inject } from '@vercel/analytics'

// Réserver les statistiques au site de production. Retirer les invitations de l’URL.
export function enableAnalytics(production:boolean,origin:string,portable:boolean){
  if(!production||portable||origin!=='https://petitgoal.lndev.me')return
  inject({mode:'production',beforeSend:event=>{
    const url=new URL(event.url,origin)
    return {...event,url:url.origin+url.pathname}
  }})
}
