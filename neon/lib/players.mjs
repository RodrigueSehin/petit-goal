import {digest, limit, token, uuid} from './http.mjs'

// Profils sans compte ni e-mail : un pseudo et une clé que le navigateur
// garde (localStorage). Perdre la clé, c'est perdre le profil.
export function cleanPseudo(value) {
  if (typeof value!=='string') return ''
  const pseudo=value.normalize('NFC').trim().replace(/\s+/g,' ')
  return /^[\p{L}\p{N}][\p{L}\p{N} _.'-]{1,15}$/u.test(pseudo)?pseudo:''
}

export async function verifyPlayer(sql,secret,player) {
  if (!player) return null
  if (!uuid(player.id) || typeof player.key!=='string' || player.key.length>64) return false
  const rows=await sql`
    UPDATE players SET seen_at = now()
    WHERE id = ${player.id} AND key_hash = ${digest(secret,'player|'+player.key)}
    RETURNING id`
  return rows.length?player.id:false
}

const taken=e=>e?.code==='23505'

export async function players({sql,body,scope,secret}) {
  const {action}=body
  if (action==='create') {
    const pseudo=cleanPseudo(body.pseudo)
    if (!pseudo) return [400]
    if (!await limit(sql,'players:'+scope,5)) return [429]
    const key=token()
    const rows=await sql`
      INSERT INTO players (pseudo, key_hash) VALUES (${pseudo}, ${digest(secret,'player|'+key)})
      ON CONFLICT DO NOTHING RETURNING id`
    if (!rows.length) return [409]
    return [201,{id:rows[0].id,pseudo,key}]
  }
  const id=await verifyPlayer(sql,secret,{id:body.id,key:body.key})
  if (!id) return [403]
  if (action==='rename') {
    const pseudo=cleanPseudo(body.pseudo)
    if (!pseudo) return [400]
    try {
      await sql`UPDATE players SET pseudo = ${pseudo} WHERE id = ${id}`
    } catch (e) {
      if (taken(e)) return [409]
      throw e
    }
    return [200,{id,pseudo}]
  }
  if (action==='me') {
    const [me]=await sql`
      SELECT p.pseudo, count(s.id)::int AS played,
             (count(*) FILTER (WHERE s.outcome = 1))::int AS wins,
             (count(*) FILTER (WHERE s.outcome = 0))::int AS draws,
             (count(*) FILTER (WHERE s.outcome = -1))::int AS losses,
             coalesce(sum(s.goals_for), 0)::int AS goals_for,
             coalesce(sum(s.goals_against), 0)::int AS goals_against
      FROM players p LEFT JOIN match_sides s ON s.player = p.id
      WHERE p.id = ${id} GROUP BY p.pseudo`
    return [200,me]
  }
  if (action==='delete') {
    await sql`DELETE FROM players WHERE id = ${id}`
    return [200]
  }
  return [400]
}
