import {digest, limit} from './http.mjs'

// Joueurs en ligne. Le navigateur tire un identifiant aléatoire par onglet
// et envoie un « ping » toutes les 30 s ; est en ligne qui a pingé dans
// les 45 dernières secondes. place : menu, queue (partie rapide) ou match.
export const WINDOW=45
const places=['menu','queue','match']

export async function presence({sql,body,secret}) {
  const {action='ping',visitor,place='menu'}=body
  if (action==='count') return [200,await counts(sql)]
  if (typeof visitor!=='string' || !/^[A-Za-z0-9_-]{16,64}$/.test(visitor)) return [400]
  const id=digest(secret,'visitor|'+visitor)
  if (!await limit(sql,'presence:'+id,12)) return [429]
  if (action==='leave') {
    await sql`DELETE FROM presence WHERE visitor = ${id}`
    return [200,await counts(sql)]
  }
  if (action!=='ping' || !places.includes(place)) return [400]
  const [,[row]]=await sql.transaction([
    sql`INSERT INTO presence (visitor, place, seen_at) VALUES (${id}, ${place}, now())
        ON CONFLICT (visitor) DO UPDATE SET place = excluded.place, seen_at = now()`,
    count(sql),
  ])
  return [200,row]
}

const count=sql=>sql`
  SELECT count(*)::int AS online,
         (count(*) FILTER (WHERE place = 'match'))::int AS playing,
         (count(*) FILTER (WHERE place = 'queue'))::int AS waiting
  FROM presence WHERE seen_at > now() - make_interval(secs => ${WINDOW})`
async function counts(sql) {
  const [row]=await count(sql)
  return row
}
