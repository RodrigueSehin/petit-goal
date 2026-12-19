import {quick, redisQuickStore} from '../server/quick.mjs'
import {upstash} from '../server/upstash.mjs'

// « Jouer en ligne » : file d'attente sur le même Upstash que api/duo.js,
// puis laissez-passer pour le relais en direct (RELAY_URL, RELAY_SECRET).
const url=process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
const token=process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
export default quick(url&&token?redisQuickStore(upstash(url,token)):null,token,
  {url:process.env.RELAY_URL?.replace(/\/+$/,''),secret:process.env.RELAY_SECRET?.trim()})
