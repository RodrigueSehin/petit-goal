import {digest, limit, token, uint, uuid} from './http.mjs'
import {relayPass} from './relayPass.mjs'

// Partie rapide avec quelqu'un d'en ligne.
// join : prend la plus ancienne personne compatible qui attend, sinon met
//        le joueur en attente. Un verrou consultatif sérialise les « join »,
//        pour que deux personnes ne prennent jamais le même adversaire.
// poll : l'hôte qui attend relance toutes les 1 à 2 s ; sans relance,
//        son ticket expire après 30 s (onglet fermé).
// answer : l'invité dépose sa réponse WebRTC (transport direct).
// leave : quitte la file.
const LOCK=730_412_051
const WAIT=30

// Copie de la règle de server/invitations.mjs (une seule voie de données,
// pas de candidat relais).
function validDescription(sdp) {
  return typeof sdp==='string' && sdp.length<=12000 && /^v=0\r?\n/.test(sdp)
    && /^m=application \d+ (UDP\/DTLS\/SCTP|DTLS\/SCTP) /m.test(sdp)
    && sdp.match(/^m=/gm)?.length===1 && /^a=fingerprint:sha-256 /im.test(sdp)
    && !/ typ relay\b/i.test(sdp)
}

export async function quick({sql,body,scope,secret,relaySecret=process.env.RELAY_SECRET}) {
  const {action}=body
  if (action==='join') return join({sql,body,scope,secret,relaySecret})
  const {ticket,key}=body
  if (!uuid(ticket) || typeof key!=='string' || key.length>64) return [400]
  const me=digest(secret,'quick|'+key)
  if (action==='poll') {
    const [row]=await sql`
      UPDATE quick_tickets
      SET expires_at = CASE WHEN status = 'waiting' THEN now() + make_interval(secs => ${WAIT}) ELSE expires_at END
      WHERE id = ${ticket} AND owner = ${me} AND expires_at > now() AND status <> 'closed'
      RETURNING status, transport, answer, room, partner_club`
    if (!row) return [404]
    if (row.status==='waiting') return [200,{status:'waiting'}]
    if (row.transport==='direct') return [200,{status:'matched',club:row.partner_club,...row.answer?{sdp:row.answer}:{}}]
    if (!relaySecret) return [503]
    return [200,{status:'matched',club:row.partner_club,relay:relayPass(relaySecret,row.room,'host')}]
  }
  if (action==='answer') {
    if (!validDescription(body.sdp)) return [400]
    const rows=await sql`
      UPDATE quick_tickets SET answer = ${body.sdp}
      WHERE id = ${ticket} AND partner = ${me} AND status = 'matched' AND transport = 'direct'
        AND answer IS NULL AND expires_at > now()
      RETURNING id`
    return rows.length?[200]:[409]
  }
  if (action==='leave') {
    await sql`
      UPDATE quick_tickets SET status = 'closed', expires_at = now()
      WHERE id = ${ticket} AND (owner = ${me} OR partner = ${me})`
    return [200]
  }
  return [400]
}

async function join({sql,body,scope,secret,relaySecret}) {
  const {transport,mode,rule,club,where='world',sdp}=body
  if (!['direct','relay'].includes(transport) || !['versus','coop'].includes(mode) ||
      !uint(rule,9) || !uint(club,10) || !['world','network'].includes(where)) return [400]
  if (transport==='direct' && !validDescription(sdp)) return [400]
  if (transport==='relay' && !relaySecret) return [503]
  if (!await limit(sql,'quick:'+scope,30)) return [429]
  const key=token(),me=digest(secret,'quick|'+key)
  const area=where==='network'?scope:null
  const room=transport==='relay'?'q-'+token().slice(0,22):null
  const [,rows]=await sql.transaction([
    sql`SELECT pg_advisory_xact_lock(${LOCK})`,
    sql`
      WITH picked AS (
        SELECT id FROM quick_tickets
        WHERE status = 'waiting' AND expires_at > now() AND transport = ${transport}
          AND mode = ${mode} AND rule = ${rule} AND scope IS NOT DISTINCT FROM ${area}::text
        ORDER BY created_at LIMIT 1
        FOR UPDATE SKIP LOCKED
      ), claimed AS (
        UPDATE quick_tickets q
        SET status = 'matched', partner = ${me}, partner_club = ${club}, room = ${room},
            matched_at = now(), expires_at = now() + interval '2 minutes'
        FROM picked WHERE q.id = picked.id
        RETURNING q.id, q.sdp, q.club
      ), created AS (
        INSERT INTO quick_tickets (owner, scope, transport, mode, rule, club, sdp, expires_at)
        SELECT ${me}::text, ${area}::text, ${transport}::text, ${mode}::text, ${rule}::smallint, ${club}::smallint,
               ${transport==='direct'?sdp:null}::text,
               now() + make_interval(secs => ${WAIT})
        WHERE NOT EXISTS (SELECT 1 FROM claimed)
        RETURNING id
      )
      SELECT 'guest' AS role, id, sdp, club FROM claimed
      UNION ALL
      SELECT 'host', id, NULL, NULL FROM created`,
  ])
  const [row]=rows
  if (row.role==='host') return [201,{role:'host',ticket:row.id,key}]
  // L'invité jette son offre et répond à celle de l'hôte (direct),
  // ou rejoint la salle du relais.
  if (transport==='direct') return [200,{role:'guest',ticket:row.id,key,club:row.club,sdp:row.sdp}]
  return [200,{role:'guest',ticket:row.id,key,club:row.club,relay:relayPass(relaySecret,room,'guest')}]
}
