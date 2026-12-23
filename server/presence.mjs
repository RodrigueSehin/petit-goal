import {createHmac} from 'node:crypto'
import {network} from './invitations.mjs'

// Joueurs en ligne (plan produit, phase 2) : compteur de l'accueil, sur le
// même Upstash que api/duo.js. Chaque onglet tire un identifiant au hasard ;
// le serveur n'en garde que l'empreinte, dans deux ensembles triés par heure
// du dernier signal :
//   pg:on:menu    onglets ouverts hors match (accueil, menus, file d'attente)
//   pg:on:match   onglets en match
// Un onglet compte pendant 75 s après son dernier signal. Le jeu en envoie un
// par minute, seulement quand l'onglet est visible.
export const WINDOW=75
const PLACES=['menu','match']

// store : limit(id,max) -> booléen, seen(visitor,place,now) -> {online,playing},
// gone(visitor).
export function presence(store,secret,clock=()=>Date.now()) {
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
    if (Number(headers['content-length'])>300) return reply(413)
    if (!store||!secret) return reply(503)
    let body=req.body
    if (typeof body==='string') try {body=JSON.parse(body)} catch {return reply(400)}
    const {action,visitor,place}=body??{}
    if (typeof visitor!=='string'||!/^[0-9a-f]{32}$/.test(visitor)) return reply(400)
    if (action==='ping'&&!PLACES.includes(place)) return reply(400)
    if (action!=='ping'&&action!=='leave') return reply(400)
    try {
      // Une dizaine d'onglets par réseau et par minute, pour ne pas gonfler le compteur.
      if (!await store.limit('pg:onrate:'+digest(headers.host+'|'+address),20)) return reply(429)
      const id=digest('visitor|'+visitor)
      if (action==='leave') {await store.gone(id);return reply(204)}
      return reply(200,await store.seen(id,place,clock()))
    } catch {
      return reply(503)
    }
  }
}

export function redisPresenceStore(redis) {
  return {
    async limit(id,max) {
      const bucket=id+':'+Math.floor(Date.now()/60000)
      const [n]=await redis.transaction(['INCR',bucket],['EXPIRE',bucket,65])
      return n<=max
    },
    async seen(id,place,now) {
      const other=place==='match'?'menu':'match',since=String(now-WINDOW*1000)
      const commands=[['ZADD','pg:on:'+place,String(now),id],['ZREM','pg:on:'+other,id],
        ['ZCOUNT','pg:on:menu',since,'+inf'],['ZCOUNT','pg:on:match',since,'+inf']]
      // Ménage de temps en temps : les ensembles ne gardent pas les onglets partis.
      if (Math.random()<1/20) commands.push(['ZREMRANGEBYSCORE','pg:on:menu','-inf','('+since],['ZREMRANGEBYSCORE','pg:on:match','-inf','('+since],
        ['EXPIRE','pg:on:menu',3600],['EXPIRE','pg:on:match',3600])
      const result=await redis.transaction(...commands)
      return {online:result[2]+result[3],playing:result[3]}
    },
    async gone(id) {
      await redis.transaction(['ZREM','pg:on:menu',id],['ZREM','pg:on:match',id])
    },
  }
}

export function memoryPresenceStore() {
  const sets={menu:new Map(),match:new Map()},rates=new Map()
  const count=(set,since)=>[...set.values()].filter(t=>t>=since).length
  return {
    async limit(id,max) {const n=(rates.get(id)??0)+1;rates.set(id,n);return n<=max},
    async seen(id,place,now) {
      sets[place].set(id,now);sets[place==='match'?'menu':'match'].delete(id)
      const since=now-WINDOW*1000,playing=count(sets.match,since)
      return {online:count(sets.menu,since)+playing,playing}
    },
    async gone(id) {sets.menu.delete(id);sets.match.delete(id)},
  }
}
