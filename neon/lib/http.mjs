import {createHmac, randomBytes} from 'node:crypto'
import {isIP} from 'node:net'
import {clean} from './cleanup.mjs'

// Copie de la règle de server/invitations.mjs : une adresse IPv6 par appareil,
// un préfixe /64 partagé par le réseau.
export function network(ip) {
  if (isIP(ip)===4) return ip
  if (isIP(ip)!==6) return null
  const [a,b='']=ip.split('::')
  const left=a?a.split(':'):[],right=b?b.split(':'):[]
  return left.concat(Array(8-left.length-right.length).fill('0'),right)
    .slice(0,4).map(v=>parseInt(v,16).toString(16)).join(':')
}

export const digest=(secret,value)=>createHmac('sha256',secret).update(value).digest('base64url')
export const token=()=>randomBytes(24).toString('base64url')
export const uint=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
export const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)

// Limite par minute, équivalent Postgres de INCR + EXPIRE.
export async function limit(sql,id,max) {
  const bucket=id+':'+Math.floor(Date.now()/60000)
  const [row]=await sql`
    INSERT INTO rate_limits (bucket, hits, expires_at) VALUES (${bucket}, 1, now() + interval '65 seconds')
    ON CONFLICT (bucket) DO UPDATE SET hits = rate_limits.hits + 1
    RETURNING hits`
  return row.hits<=max
}

// Enveloppe commune des fonctions Vercel du dossier neon/api.
// handler({sql, body, scope, secret}) renvoie [statut, valeur].
// options.sql et options.secret servent aux tests.
export function endpoint(handler,options={}) {
  const method=options.method??'POST'
  return async function route(req,res) {
    res.setHeader('Cache-Control',options.cache??'private, no-store')
    res.setHeader('Content-Type','application/json')
    const reply=(status,value={})=>{res.statusCode=status;res.end(JSON.stringify(value))}
    if (req.method!==method) return reply(405)
    const headers=req.headers
    const address=network(headers['x-vercel-forwarded-for'])
    if (!address) return reply(403)
    let body
    if (method==='POST') {
      if (headers.origin!=='https://'+headers.host ||
          !/^application\/json(?:;|$)/i.test(headers['content-type'])) return reply(403)
      if (Number(headers['content-length'])>16000) return reply(413)
      try {body=req.body} catch {return reply(400)}
      if (!body || typeof body!=='object' || JSON.stringify(body).length>16000) return reply(400)
    } else body=req.query??Object.fromEntries(new URL(req.url,'http://local').searchParams)
    const sql=options.sql?options.sql():(await import('./db.mjs')).database()
    const secret=options.secret??process.env.PETIT_GOAL_SECRET
    if (!sql || !secret) return reply(503)
    const scope=digest(secret,headers.host+'|'+address)
    try {
      if (method==='POST' && Math.random()<(options.cleanup??1/40)) await clean(sql)
      const [status,value]=await handler({sql,body,scope,secret})
      return reply(status,value)
    } catch {return reply(503)}
  }
}
