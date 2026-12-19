// Relais en direct de Petit Goal sur Cloudflare (PartyServer, la suite de
// PartyKit). Une salle = un Durable Object = un match à deux. Le relais ne
// comprend rien au football : il fait passer les paquets binaires de l'hôte
// à l'invité et inversement, comme le ferait la connexion WebRTC directe.
// L'hôte garde l'autorité sur la simulation, exactement comme aujourd'hui.
import {routePartykitRequest, Server, type Connection, type ConnectionContext} from 'partyserver'
import {readPass, validPass, type Role} from './pass.ts'

type Env={Duo:DurableObjectNamespace<Duo>,RELAY_SECRET:string,ALLOWED_ORIGINS:string}
type State={role:Role}

const MAX_FRAME=16384    // octets par message
const MAX_RATE=60        // messages par seconde et par joueur (le client en envoie 20)

export class Duo extends Server<Env>{
  // Hibernation : une salle sans message ne coûte rien en durée.
  static options={hibernate:true}
  private budget=new Map<string,{second:number,count:number}>()

  private others(conn:Connection){
    return [...this.getConnections<State>()].filter(c=>c.id!==conn.id&&c.state?.role&&c.state.role!==(conn.state as State|null)?.role)
  }
  private control(conn:Connection,here:boolean){
    conn.send(JSON.stringify({relay:'peer',here}))
  }

  onConnect(conn:Connection<State>,ctx:ConnectionContext){
    const role=new URL(ctx.request.url).searchParams.get('role') as Role
    // Une reconnexion remplace l'ancienne connexion du même rôle.
    for(const old of this.getConnections<State>())
      if(old.id!==conn.id&&old.state?.role===role)old.close(4000,'remplacée')
    conn.setState({role})
    const peers=this.others(conn)
    this.control(conn,peers.length>0)
    for(const peer of peers)this.control(peer,true)
  }

  onMessage(conn:Connection<State>,message:string|ArrayBuffer|ArrayBufferView){
    // Le jeu n'envoie que du binaire : le texte est réservé au relais.
    if(typeof message==='string'||message.byteLength>MAX_FRAME)return
    const second=Math.floor(Date.now()/1000)
    const b=this.budget.get(conn.id)
    if(b&&b.second===second){if(++b.count>MAX_RATE)return}
    else this.budget.set(conn.id,{second,count:1})
    for(const peer of this.others(conn))peer.send(message)
  }

  onClose(conn:Connection<State>){
    this.budget.delete(conn.id)
    for(const peer of this.others(conn))this.control(peer,false)
  }
}

export default {
  async fetch(request:Request,env:Env):Promise<Response>{
    const allowed=(env.ALLOWED_ORIGINS??'').split(',').map(s=>s.trim()).filter(Boolean)
    const secret=(env.RELAY_SECRET??'').trim()
    const url=new URL(request.url)
    // Diagnostic : dit si le secret est présent, si l'origine est admise et si
    // un laissez-passer est valide, sans rien révéler du secret.
    if(url.pathname==='/check'){
      const origin=request.headers.get('Origin')??''
      const pass=readPass(url,url.searchParams.get('room')??'')
      return Response.json({secret:secret.length>0,origin:allowed.includes(origin),pass:!!pass&&await validPass(pass,secret)},
        {headers:allowed.includes(origin)?{'Access-Control-Allow-Origin':origin,'Cache-Control':'no-store'}:{'Cache-Control':'no-store'}})
    }
    return (await routePartykitRequest(request,env,{
      async onBeforeConnect(req,{party,name}){
        if(party!=='duo')return new Response('salle inconnue',{status:404})
        if(!allowed.includes(req.headers.get('Origin')??''))return new Response('origine refusée',{status:403})
        const pass=readPass(new URL(req.url),name)
        if(!pass||!await validPass(pass,secret))return new Response('laissez-passer refusé',{status:403})
      },
      onBeforeRequest:()=>new Response('WebSocket seulement',{status:405})
    }))??new Response('introuvable',{status:404})
  }
} satisfies ExportedHandler<Env>
