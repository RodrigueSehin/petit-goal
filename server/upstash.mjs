// Petit client REST pour Upstash for Redis, partagé par les fonctions qui en
// ont besoin. api/duo.js garde son propre client, inchangé.
export function upstash(url,token) {
  async function send(path,body) {
    const response=await fetch(url+path,{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(3500),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify(body)
    })
    if (!response.ok) throw Error()
    return response.json()
  }
  return {
    async command(...args) {
      const data=await send('',args)
      if (data.error) throw Error()
      return data.result
    },
    async transaction(...commands) {
      const data=await send('/multi-exec',commands)
      if (!Array.isArray(data)||data.some(x=>x.error)) throw Error()
      return data.map(x=>x.result)
    }
  }
}
