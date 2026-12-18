import {randomBytes} from 'node:crypto'
import {invitations} from './invitations.mjs'

// Adaptateur réservé aux essais Vite sur la boucle locale.
export function memoryStore(now=Date.now) {
  const entries=new Map()
  function get(id) {
    const item=entries.get(id)
    if (item && item.expires>now()) return item.value
    entries.delete(id)
  }
  const set=(id,value,ttl)=>entries.set(id,{value,expires:now()+ttl*1000})
  return {
    get,
    limit(id,max) {
      for(const key of entries.keys())get(key)
      const bucket=id+':'+Math.floor(now()/60000)
      const count=1+(get(bucket)??0)
      set(bucket,count,65)
      return count<=max
    },
    put(id,value,ttl) {
      if (get(id)) return false
      set(id,value,ttl)
      return true
    },
    remove:(...ids)=>ids.forEach(id=>entries.delete(id)),
    publish:(list,code,ttl)=>set(list,[code,...get(list)??[]].slice(0,24),ttl),
    list:list=>(get(list)??[]).map(code=>get('pg:room:'+code)).filter(r=>r&&!get('pg:answer:'+r.owner))
  }
}

export function localDuo(server) {
  const route=invitations(memoryStore(),randomBytes(32))
  server.middlewares.use('/api/duo',async (req,res)=>{
    const {origin,host}=req.headers
    if (!/^(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(host) || origin!=='http://'+host ||
        !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) {
      res.writeHead(403).end()
      return
    }
    try {
      let raw=''
      for await (const chunk of req) {
        raw+=chunk
        if (raw.length>16000) {res.writeHead(413).end();return}
      }
      await route({method:req.method,headers:{...req.headers,origin:'https://'+host,
        'x-vercel-forwarded-for':'127.0.0.1'},body:JSON.parse(raw)},res)
    } catch {res.writeHead(400).end()}
  })
}
