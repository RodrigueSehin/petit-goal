import {metrics, redisMetricsStore} from '../server/metrics.mjs'
import {upstash} from '../server/upstash.mjs'

// Mesure d'audience anonyme (plan produit, phase 0) : totaux par jour sur le même Upstash que
// api/duo.js et api/quick.js. Aucun identifiant de joueur n'est reçu ni gardé.
const url=process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
const token=process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
export default metrics(url&&token?redisMetricsStore(upstash(url,token)):null,token)
