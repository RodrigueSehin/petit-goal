import {createHmac} from 'node:crypto'
import {network} from './invitations.mjs'

// Mesure d'audience anonyme de Petit Poto (phase 0 du plan produit). Le navigateur envoie des
// événements sans aucun identifiant ; on n'incrémente que des totaux par jour. L'adresse IP ne
// sert qu'à limiter le débit, sous forme d'empreinte, et n'est jamais gardée.
//
// Compteurs (expirent après 400 jours) :
//   pg:m:<jour>:visit                       visites du jour (une par navigateur et par jour)
//   pg:r:<cohorte>:<n>                      navigateurs vus pour la première fois le jour <cohorte>
//                                           et revenus n jours plus tard (n = 0, 1, 7, 30)
//   pg:m:<jour>:start:<mode>                matchs lancés
//   pg:m:<jour>:end:<mode>:<win|draw|loss>  matchs menés à leur terme
//   pg:m:<jour>:left:<mode>                 matchs quittés avant la fin
//   pg:m:<jour>:share, pg:m:<jour>:invite   partages et invitations
//   pg:m:<jour>:online                      profils mis en ligne
//   pg:m:<jour>:buy                         achats en POTO COINS à la boutique (jamais l'article)
const TTL=400*86400
export const MODES=['timed','mini','maracana','cup','worldcup','duo','training']
const RESULTS=['win','draw','loss']
export const RETENTION=[0,1,7,30]
const day=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)

/** Clés à incrémenter pour un événement valide, ou null s'il est refusé. */
export function counters(event,today) {
  if (!event||typeof event!=='object') return null
  const {name,mode,result,cohort,age}=event
  if (name==='visit') {
    if (!day(cohort)||!Number.isInteger(age)||age<0||age>400) return null
    const keys=['pg:m:'+today+':visit']
    if (RETENTION.includes(age)) keys.push('pg:r:'+cohort+':'+age)
    return keys
  }
  if (name==='share'||name==='invite'||name==='online'||name==='buy') return ['pg:m:'+today+':'+name]
  if (!MODES.includes(mode)) return null
  if (name==='start') return ['pg:m:'+today+':start:'+mode]
  if (name==='left') return ['pg:m:'+today+':left:'+mode]
  if (name==='end'&&RESULTS.includes(result)) return ['pg:m:'+today+':end:'+mode+':'+result]
  return null
}

// store : limit(id,max) -> booléen, add(keys,ttl).
export function metrics(store,secret,clock=()=>Date.now()) {
  const digest=value=>createHmac('sha256',secret).update(value).digest('base64url')
  return async function route(req,res) {
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('Content-Type','application/json')
    const reply=(status,value={})=>{res.statusCode=status;res.end(JSON.stringify(value))}
    if (req.method!=='POST') return reply(405)
    const headers=req.headers
    const address=network(headers['x-vercel-forwarded-for'])
    if (!address||headers.origin!=='https://'+headers.host||
        !/^(application\/json|text\/plain)(?:;|$)/i.test(headers['content-type']??'')) return reply(403)
    if (Number(headers['content-length'])>600) return reply(413)
    if (!store||!secret) return reply(503)
    let body=req.body
    if (typeof body==='string') try {body=JSON.parse(body)} catch {return reply(400)}
    const keys=counters(body,new Date(clock()).toISOString().slice(0,10))
    if (!keys) return reply(400)
    try {
      if (!await store.limit('pg:mrate:'+digest(headers.host+'|'+address),60)) return reply(429)
      await store.add(keys,TTL)
      return reply(204)
    } catch {
      return reply(503)
    }
  }
}

export function memoryMetricsStore() {
  const counts=new Map(),rates=new Map()
  return {
    counts,
    async limit(id,max) {const n=(rates.get(id)??0)+1;rates.set(id,n);return n<=max},
    async add(keys) {for (const k of keys) counts.set(k,(counts.get(k)??0)+1)},
  }
}

export function redisMetricsStore(redis) {
  return {
    async limit(id,max) {
      const bucket=id+':'+Math.floor(Date.now()/60000)
      const [n]=await redis.transaction(['INCR',bucket],['EXPIRE',bucket,65])
      return n<=max
    },
    async add(keys,ttl) {
      await redis.transaction(...keys.flatMap(k=>[['INCR',k],['EXPIRE',k,ttl]]))
    },
  }
}
