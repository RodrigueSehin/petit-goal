import {presence, redisPresenceStore} from '../server/presence.mjs'
import {upstash} from '../server/upstash.mjs'

// Joueurs en ligne (plan produit, phase 2) : compteur de l'accueil, sur le même
// Upstash que api/duo.js. Aucun identifiant de joueur : seulement l'empreinte
// d'un identifiant d'onglet tiré au hasard, oubliée après 75 s.
const url=process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
const token=process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
export default presence(url&&token?redisPresenceStore(upstash(url,token)):null,token)
