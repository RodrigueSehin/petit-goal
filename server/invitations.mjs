import {createHmac, randomBytes, randomInt} from 'node:crypto'
import {isIP} from 'node:net'

const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const lifetime=120
const codeOf=()=>Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')
const token=()=>randomBytes(24).toString('base64url')

// Une adresse IPv6 par appareil, un préfixe réseau partagé.
export function network(ip) {
  if (isIP(ip)===4) return ip
  if (isIP(ip)!==6) return null
  const [a,b='']=ip.split('::')
  const left=a?a.split(':'):[],right=b?b.split(':'):[]
  return left.concat(Array(8-left.length-right.length).fill('0'),right)
    .slice(0,4).map(v=>parseInt(v,16).toString(16)).join(':')
}

function validDescription(sdp) {
  return typeof sdp==='string' && sdp.length<=12000 && /^v=0\r?\n/.test(sdp)
    && /^m=application \d+ (UDP\/DTLS\/SCTP|DTLS\/SCTP) /m.test(sdp)
    && sdp.match(/^m=/gm)?.length===1 && /^a=fingerprint:sha-256 /im.test(sdp)
    && !/ typ relay\b/i.test(sdp)
}

// L'API ne voit ni les équipes finales, ni le match. La liste ne publie
// jamais le descriptif WebRTC. Seul le créateur peut lire la réponse.
export function invitations(store,secret) {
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
    if (Number(headers['content-length'])>16000) return reply(413)
    if (!store) return reply(503)
    let body
    try {body=req.body} catch {return reply(400)}
    if (!body || JSON.stringify(body).length>16000) return reply(400)
    const {action,code,sdp,club,mode,key}=body
    const scope=digest(headers.host+'|'+address)
    const list='pg:list:'+scope
    try {
      if (!await store.limit('pg:rate:'+scope,240)) return reply(429)
      if (action==='list') {
        const rooms=await store.list(list)
        return reply(200,{rooms:rooms.filter(room=>room.scope===scope&&room.mode==='versus').map(({code,club,mode})=>({code,club,mode}))})
      }
      if (action==='create') {
        if (!validDescription(sdp) || !Number.isInteger(club) || club<0 || club>15 ||
            mode!=='versus') return reply(400)
        if (!await store.limit('pg:create:'+scope,12)) return reply(429)
        const key=token()
        for (let attempt=0;attempt<5;attempt++) {
          const code=codeOf()
          const room={scope,code,club,mode,sdp,owner:digest(key)}
          if (await store.put('pg:room:'+code,room,lifetime)) {
            await store.publish(list,code,lifetime)
            return reply(201,{code,key})
          }
        }
        return reply(503)
      }
      if (typeof code!=='string'||!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) return reply(400)
      const id='pg:room:'+code,room=await store.get(id)
      if (!room || room.mode!=='versus') return reply(404)
      if (room.scope!==scope) return reply(403)
      const answer='pg:answer:'+room.owner
      if (action==='offer') {
        if (await store.get(answer)) return reply(409)
        return reply(200,{sdp:room.sdp})
      }
      if (action==='answer') {
        if (!validDescription(sdp)) return reply(400)
        if (!await store.put(answer,{sdp},lifetime)) return reply(409)
        return reply(200)
      }
      if (typeof key!=='string'||room.owner!==digest(key)) return reply(403)
      if (action==='poll') return reply(200,await store.get(answer)??{})
      if (action==='close') {
        await store.remove(id,answer)
        return reply(200)
      }
      return reply(400)
    } catch {return reply(503)}
  }
}
