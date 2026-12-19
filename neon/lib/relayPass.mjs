import {createHmac} from 'node:crypto'

// Laissez-passer pour le relais en direct (dossier ../../relay). Le relais
// vérifie la même signature avec RELAY_SECRET, partagé entre Vercel et
// Cloudflare. Il ne contient ni pseudo ni adresse. Valable 2 h, pour les
// revanches et les reconnexions.
export function relayPass(secret,room,role,ttl=7200) {
  const exp=Math.floor(Date.now()/1000)+ttl
  const sig=createHmac('sha256',secret).update(room+'|'+role+'|'+exp).digest('base64url')
  return {room,role,exp,sig}
}
