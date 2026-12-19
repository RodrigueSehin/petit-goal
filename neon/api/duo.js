// Variante Neon d'api/duo.js (invitations « Sur le même Wi-Fi »).
// Aujourd'hui, la vraie route api/duo.js utilise Upstash et doit le rester.
// Pour basculer un jour sur Neon : remplacer api/duo.js par ce fichier.
import {invitations} from '../server/invitations.mjs'
import {database} from '../neon/lib/db.mjs'
import {neonStore} from '../neon/lib/store.mjs'

const sql=database()
const secret=process.env.PETIT_GOAL_SECRET
export default invitations(sql&&secret?neonStore(sql):null,secret)
