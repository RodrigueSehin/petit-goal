import {invitations} from '../server/invitations.mjs'

// Exclusivement côté serveur. Aucun repli sur la mémoire d'une instance
// Vercel isolée quand la base partagée manque.
const url=process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
const token=process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
async function redis(...commands) {
  const response=await fetch(url+'/multi-exec',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(3500),
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify(commands)
  })
  if (!response.ok) throw Error()
  const data=await response.json()
  if (!Array.isArray(data)||data.some(x=>x.error)) throw Error()
  return data[0].result
}

const store={
  async limit(id,max) {
    const bucket=id+':'+Math.floor(Date.now()/60000)
    return await redis(['INCR',bucket],['EXPIRE',bucket,65])<=max
  },
  put:(id,value,ttl)=>redis(['SET',id,JSON.stringify(value),'EX',ttl,'NX']),
  get:async id=>JSON.parse(await redis(['GET',id])),
  remove:(...ids)=>redis(['DEL',...ids]),
  publish:(list,code,ttl)=>redis(['LPUSH',list,code],['LTRIM',list,0,23],['EXPIRE',list,ttl]),
  async list(list) {
    const codes=await redis(['LRANGE',list,0,23])
    if (!codes.length) return []
    const rows=await redis(['MGET',...codes.map(c=>'pg:room:'+c)])
    const rooms=rows.filter(Boolean).map(s=>JSON.parse(s))
    if (!rooms.length) return []
    const taken=await redis(['MGET',...rooms.map(r=>'pg:answer:'+r.owner)])
    return rooms.filter((_,i)=>!taken[i])
  }
}
export default invitations(url&&token?store:null,token)
