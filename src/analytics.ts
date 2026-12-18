import { inject } from '@vercel/analytics'

// Réserver les statistiques au site de production. Le lanceur Wi-Fi utilise
// un chemin temporaire privé qui ne doit jamais être transmis.
export function enableAnalytics(production:boolean,origin:string,portable:boolean){
  if(!production||portable||origin!=='https://petitgoal.lndev.me')return
  inject({mode:'production',beforeSend:event=>{
    const url=new URL(event.url,origin)
    return {...event,url:url.origin+url.pathname}
  }})
}
