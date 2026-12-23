import {createHmac, randomBytes, randomInt} from 'node:crypto'
import {network} from './invitations.mjs'

// « Jouer en ligne » : met en relation deux inconnus, où qu'ils soient.
// Le premier qui cherche attend dans une file de face-à-face par règle. Le
// suivant le prend et reçoit tout de suite sa place dans une salle du relais
// en direct (dossier relay/, sur Cloudflare). L'hôte qui attend relance toutes
// les 1,5 s : sans relance, son ticket disparaît après 30 s.
// Le match passe ensuite par le relais, jamais par cette fonction.
const WAIT=30
// Salon privé : un code de six caractères à partager (WhatsApp, QR), valable
// trois heures, pour enchaîner les matchs entre amis où qu'ils soient. Le
// créateur garde une clé qui lui rend sa place d'hôte s'il revient.
export const SALON_TTL=3*3600
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const salonCode=()=>Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')
const token=()=>randomBytes(24).toString('base64url')

export function relayPass(relay,room,role,ttl=7200) {
  const exp=Math.floor(Date.now()/1000)+ttl
  const sig=createHmac('sha256',relay.secret).update(room+'|'+role+'|'+exp).digest('base64url')
  return {url:relay.url,room,role,exp,sig}
}

// store : limit(id,max), enqueue(queue,id,owner,room,ttl) -> id de l'hôte pris
// ou null, ticket(id,ttl) -> {owner,status,room} ou null, drop(queue,id),
// openSalon(code,value,ttl) -> vrai si le code était libre, salon(code) -> value ou null.
// relay : {url, secret}.
export function quick(store,secret,relay) {
  const digest=value=>createHmac('sha256',secret).update(value).digest('base64url')
  return async function route(req,res) {
    res.setHeader('Cache-Control','private, no-store')
    res.setHeader('Content-Type','application/json')
    const reply=(status,value={})=>{res.statusCode=status;res.end(JSON.stringify(value))}
    if (req.method!=='POST') return reply(405)
    const headers=req.headers
    const address=network(headers['x-vercel-forwarded-for'])
    if (!address || headers.origin!=='https://'+headers.host ||
        !/^application\/json(?:;|$)/i.test(headers['content-type'])) return reply(403)
    if (Number(headers['content-length'])>2000) return reply(413)
    if (!store || !secret || !relay?.secret || !/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(relay.url??'')) return reply(503)
    let body
    try {body=req.body} catch {return reply(400)}
    if (!body || typeof body!=='object' || JSON.stringify(body).length>2000) return reply(400)
    const {action,mode,rule,ticket,key}=body
    if ((action==='join'||action==='leave'||action==='salon') &&
        (mode!=='versus'||!Number.isInteger(rule)||rule<0||rule>9)) return reply(400)
    const scope=digest(headers.host+'|'+address)
    try {
      if (!await store.limit('pg:qrate:'+scope,120)) return reply(429)
      if (action==='join') {
        if (!await store.limit('pg:qjoin:'+scope,20)) return reply(429)
        const id=token().slice(0,16),key=token(),room='q-'+token().slice(0,22)
        const host=await store.enqueue('pg:queue:'+mode+':'+rule,id,digest(key),room,WAIT)
        if (host) return reply(200,{role:'guest',relay:relayPass(relay,room,'guest')})
        return reply(201,{role:'host',ticket:id,key})
      }
      if (action==='salon') {
        if (!await store.limit('pg:qsalon:'+scope,6)) return reply(429)
        const key=token(),room='s-'+token().slice(0,22)
        for (let attempt=0;attempt<4;attempt++) {
          const code=salonCode()
          if (await store.openSalon(code,{room,owner:digest(key),rule},SALON_TTL))
            return reply(201,{code,key,rule,relay:relayPass(relay,room,'host',SALON_TTL)})
        }
        return reply(503)
      }
      if (action==='enter') {
        const code=typeof body.code==='string'?body.code.toUpperCase():''
        if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code) || (body.key!==undefined&&(typeof body.key!=='string'||body.key.length>64))) return reply(400)
        if (!await store.limit('pg:qenter:'+scope,20)) return reply(429)
        const found=await store.salon(code)
        if (!found) return reply(404)
        // Le créateur qui revient avec sa clé reprend la place d'hôte.
        const role=body.key&&digest(body.key)===found.owner?'host':'guest'
        return reply(200,{role,rule:found.rule,relay:relayPass(relay,found.room,role,SALON_TTL)})
      }
      if (typeof ticket!=='string' || !/^[A-Za-z0-9_-]{16}$/.test(ticket) ||
          typeof key!=='string' || key.length>64) return reply(400)
      const found=await store.ticket(ticket,WAIT)
      if (!found) return reply(404)
      if (found.owner!==digest(key)) return reply(403)
      if (action==='poll') {
        if (found.status==='waiting') return reply(200,{status:'waiting'})
        return reply(200,{status:'matched',relay:relayPass(relay,found.room,'host')})
      }
      if (action==='leave') {
        await store.drop('pg:queue:'+mode+':'+rule,ticket)
        return reply(200)
      }
      return reply(400)
    } catch {return reply(503)}
  }
}

// Prise atomique dans la file Redis : le plus ancien ticket encore en attente
// devient « matched », sinon on ajoute le nôtre.
export const ENQUEUE=`
local q=KEYS[1]
while true do
  local t=redis.call('ZRANGE',q,0,0)[1]
  if not t then break end
  redis.call('ZREM',q,t)
  local k='pg:ticket:'..t
  if redis.call('HGET',k,'status')=='waiting' then
    redis.call('HSET',k,'status','matched','room',ARGV[3])
    redis.call('EXPIRE',k,120)
    return t
  end
end
local k='pg:ticket:'..ARGV[1]
redis.call('HSET',k,'status','waiting','owner',ARGV[2])
redis.call('EXPIRE',k,tonumber(ARGV[4]))
redis.call('ZADD',q,tonumber(ARGV[5]),ARGV[1])
redis.call('EXPIRE',q,120)
return false`

export function redisQuickStore(redis) {
  return {
    async limit(id,max) {
      const bucket=id+':'+Math.floor(Date.now()/60000)
      const [count]=await redis.transaction(['INCR',bucket],['EXPIRE',bucket,65])
      return count<=max
    },
    enqueue:async(queue,id,owner,room,ttl)=>
      await redis.command('EVAL',ENQUEUE,'1',queue,id,owner,room,String(ttl),String(Date.now()))??null,
    async ticket(id,ttl) {
      const flat=await redis.command('HGETALL','pg:ticket:'+id)
      if (!flat?.length) return null
      const found={}
      for (let i=0;i<flat.length;i+=2) found[flat[i]]=flat[i+1]
      if (found.status==='waiting') await redis.command('EXPIRE','pg:ticket:'+id,ttl)
      return found
    },
    drop:(queue,id)=>redis.transaction(['ZREM',queue,id],['DEL','pg:ticket:'+id]),
    openSalon:async(code,value,ttl)=>await redis.command('SET','pg:salon:'+code,JSON.stringify(value),'EX',String(ttl),'NX')==='OK',
    async salon(code) {
      const raw=await redis.command('GET','pg:salon:'+code)
      try {return raw?JSON.parse(raw):null} catch {return null}
    }
  }
}

// Même comportement en mémoire, pour Vite en local et pour les tests.
export function memoryQuickStore(now=Date.now) {
  const queues=new Map(),tickets=new Map(),hits=new Map(),salons=new Map()
  const alive=id=>{
    const t=tickets.get(id)
    if (t && t.expires>now()) return t
    tickets.delete(id)
  }
  return {
    limit(id,max) {
      const bucket=id+':'+Math.floor(now()/60000)
      const n=(hits.get(bucket)??0)+1
      hits.set(bucket,n)
      return n<=max
    },
    enqueue(queue,id,owner,room,ttl) {
      const list=queues.get(queue)??[]
      while (list.length) {
        const t=list.shift(),found=alive(t)
        if (found?.status==='waiting') {
          Object.assign(found,{status:'matched',room,expires:now()+120000})
          queues.set(queue,list)
          return t
        }
      }
      tickets.set(id,{owner,status:'waiting',expires:now()+ttl*1000})
      queues.set(queue,[...list,id])
      return null
    },
    ticket(id,ttl) {
      const found=alive(id)
      if (!found) return null
      if (found.status==='waiting') found.expires=now()+ttl*1000
      return {owner:found.owner,status:found.status,room:found.room}
    },
    drop(queue,id) {
      queues.set(queue,(queues.get(queue)??[]).filter(t=>t!==id))
      tickets.delete(id)
    },
    openSalon(code,value,ttl) {
      const old=salons.get(code)
      if (old&&old.expires>now()) return false
      salons.set(code,{value,expires:now()+ttl*1000})
      return true
    },
    salon(code) {
      const found=salons.get(code)
      return found&&found.expires>now()?found.value:null
    }
  }
}
