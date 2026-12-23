import {randomInt} from 'node:crypto'
import {digest, limit, token, uint, uuid} from './http.mjs'
import {range} from './periods.mjs'
import {awardsOf} from './awards.mjs'

// Profils sans compte ni e-mail : un pseudo et une clé que le navigateur
// garde (localStorage). Perdre la clé, c'est perdre le profil, sauf si on a
// demandé un code de transfert depuis l'appareil d'origine.

// Le public est jeune : quelques mots grossiers refusés dans les pseudos,
// comparés sans accents, sans chiffres déguisés ni séparateurs.
const rude=['merde','connard','connasse','salope','pute','encule','batard','bordel','nique','fdp','ntm',
  'fuck','shit','bitch','asshole','dick','pussy','nazi','hitler','pd']
const plain=v=>v.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
  .replace(/[0@]/g,'o').replace(/[1!]/g,'i').replace(/3/g,'e').replace(/4/g,'a').replace(/5/g,'s').replace(/[^a-z]/g,'')
export const rudePseudo=v=>{const p=plain(v);return rude.some(w=>w.length<=3?p===w:p.includes(w))}

export function cleanPseudo(value) {
  if (typeof value!=='string') return ''
  const pseudo=value.normalize('NFC').trim().replace(/\s+/g,' ')
  return /^[\p{L}\p{N}][\p{L}\p{N} _.'-]{1,15}$/u.test(pseudo)&&!rudePseudo(pseudo)?pseudo:''
}

// Neuf quartiers d'Abidjan, dans l'ordre de src/career/store.ts.
export const QUARTIERS=9
const quartierOf=v=>uint(v,QUARTIERS-1)?v:null

// Même alphabet que les invitations : sans I, O, 0 ni 1.
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const transferCode=()=>Array.from({length:8},()=>alphabet[randomInt(alphabet.length)]).join('')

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

export async function players({sql,body,scope,secret,now=new Date()}) {
  const {action}=body
  if (action==='create') {
    const pseudo=cleanPseudo(body.pseudo)
    if (!pseudo) return [400]
    if (!await limit(sql,'players:'+scope,5)) return [429]
    const key=token(),quartier=quartierOf(body.quartier)
    const rows=await sql`
      INSERT INTO players (pseudo, key_hash, quartier) VALUES (${pseudo}, ${digest(secret,'player|'+key)}, ${quartier})
      ON CONFLICT DO NOTHING RETURNING id`
    if (!rows.length) return [409]
    return [201,{id:rows[0].id,pseudo,key,quartier}]
  }
  if (action==='claim') {
    // Récupération sur un autre appareil : le code sert une fois, et la clé
    // change, ce qui déconnecte l'appareil d'origine.
    if (typeof body.code!=='string' || !/^[A-HJ-NP-Z2-9]{8}$/.test(body.code.toUpperCase())) return [400]
    if (!await limit(sql,'claim:'+scope,5)) return [429]
    const [found]=await sql`
      DELETE FROM player_transfers WHERE code = ${body.code.toUpperCase()} AND expires_at > now()
      RETURNING player`
    if (!found) return [404]
    const key=token()
    const [me]=await sql`
      UPDATE players SET key_hash = ${digest(secret,'player|'+key)}, seen_at = now()
      WHERE id = ${found.player} RETURNING id, pseudo, quartier`
    if (!me) return [404]
    return [200,{...me,key}]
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
  if (action==='quartier') {
    const quartier=quartierOf(body.quartier)
    if (quartier===null) return [400]
    await sql`UPDATE players SET quartier = ${quartier} WHERE id = ${id}`
    return [200,{id,quartier}]
  }
  if (action==='transfer') {
    if (!await limit(sql,'transfer:'+scope,5)) return [429]
    await sql`DELETE FROM player_transfers WHERE player = ${id}`
    for (let attempt=0;attempt<4;attempt++) {
      const code=transferCode()
      const rows=await sql`
        INSERT INTO player_transfers (code, player, expires_at) VALUES (${code}, ${id}, now() + interval '10 minutes')
        ON CONFLICT DO NOTHING RETURNING code`
      if (rows.length) return [201,{code,seconds:600}]
    }
    return [503]
  }
  if (action==='me') {
    const [me]=await sql`
      SELECT p.pseudo, p.quartier, count(s.id)::int AS played,
             (count(*) FILTER (WHERE s.outcome = 1))::int AS wins,
             (count(*) FILTER (WHERE s.outcome = 0))::int AS draws,
             (count(*) FILTER (WHERE s.outcome = -1))::int AS losses,
             coalesce(sum(s.goals_for), 0)::int AS goals_for,
             coalesce(sum(s.goals_against), 0)::int AS goals_against
      FROM players p LEFT JOIN match_sides s ON s.player = p.id
      WHERE p.id = ${id} GROUP BY p.pseudo, p.quartier`
    // Saison et tournoi du week-end en cours : de quoi placer le joueur dans sa division.
    const window=async (period,at=now)=>{
      const {since,until}=range(period,at)
      const [w]=await sql`
        SELECT count(*)::int AS played,
               (3 * count(*) FILTER (WHERE outcome = 1) + count(*) FILTER (WHERE outcome = 0))::int AS points
        FROM counted_sides WHERE player = ${id} AND confirmed_at >= ${since} AND confirmed_at < ${until}`
      return w
    }
    // Saison précédente : la division de départ en dépend (une division de moins).
    const before=new Date(range('season',now).since.getTime()-1)
    return [200,{...me,season:{id:range('season',now).id,...await window('season')},
      previous:{id:range('season',before).id,...await window('season',before)},
      weekend:{id:range('weekend',now).id,...await window('weekend')},
      awards:await awardsOf(sql,id,now)}]
  }
  if (action==='delete') {
    await sql`DELETE FROM players WHERE id = ${id}`
    return [200]
  }
  return [400]
}
