// Vérifie le laissez-passer signé par neon/lib/relayPass.mjs (ou par tout
// service de mise en relation qui connaît RELAY_SECRET) :
// sig = HMAC-SHA256(secret, room|role|exp) en base64url.
export type Role='host'|'guest'
export type Pass={room:string,role:Role,exp:number,sig:string}

const encoder=new TextEncoder()
function base64url(bytes:ArrayBuffer){
  let s=''
  for(const b of new Uint8Array(bytes))s+=String.fromCharCode(b)
  return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}

export function readPass(url:URL,room:string):Pass|null{
  const role=url.searchParams.get('role'),exp=Number(url.searchParams.get('exp')),sig=url.searchParams.get('sig')
  if((role!=='host'&&role!=='guest')||!Number.isInteger(exp)||!sig||sig.length>64)return null
  if(!/^[A-Za-z0-9_-]{4,64}$/.test(room))return null
  return {room,role,exp,sig}
}

export async function validPass(pass:Pass,secret:string,now=Date.now()){
  if(!secret||pass.exp*1000<now)return false
  const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
  const expected=base64url(await crypto.subtle.sign('HMAC',key,encoder.encode(pass.room+'|'+pass.role+'|'+pass.exp)))
  // Comparaison à durée constante.
  if(expected.length!==pass.sig.length)return false
  let diff=0
  for(let i=0;i<expected.length;i++)diff|=expected.charCodeAt(i)^pass.sig.charCodeAt(i)
  return diff===0
}
