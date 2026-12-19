// Stockage Neon pour server/invitations.mjs, à la place du stockage Upstash
// d'api/duo.js. Même interface : limit, put, get, remove, publish, list.
// Les clés Redis sont traduites en lignes : pg:room:CODE -> duo_rooms,
// pg:answer:OWNER -> duo_answers, pg:list:SCOPE -> requête sur duo_rooms.
import {limit} from './http.mjs'

const ROOM='pg:room:',ANSWER='pg:answer:',LIST='pg:list:'

export function neonStore(sql) {
  return {
    limit:(id,max)=>limit(sql,id,max),
    async put(id,value,ttl) {
      // NX : on n'écrase qu'une ligne expirée.
      if (id.startsWith(ROOM)) {
        const rows=await sql`
          INSERT INTO duo_rooms (code, scope, club, mode, sdp, owner, expires_at)
          VALUES (${value.code}, ${value.scope}, ${value.club}, ${value.mode}, ${value.sdp}, ${value.owner},
                  now() + make_interval(secs => ${ttl}))
          ON CONFLICT (code) DO UPDATE SET scope = excluded.scope, club = excluded.club, mode = excluded.mode,
            sdp = excluded.sdp, owner = excluded.owner, created_at = now(), expires_at = excluded.expires_at
          WHERE duo_rooms.expires_at < now()
          RETURNING code`
        return rows.length>0
      }
      if (id.startsWith(ANSWER)) {
        const rows=await sql`
          INSERT INTO duo_answers (owner, sdp, expires_at)
          VALUES (${id.slice(ANSWER.length)}, ${value.sdp}, now() + make_interval(secs => ${ttl}))
          ON CONFLICT (owner) DO UPDATE SET sdp = excluded.sdp, expires_at = excluded.expires_at
          WHERE duo_answers.expires_at < now()
          RETURNING owner`
        return rows.length>0
      }
      throw Error('clé inconnue')
    },
    async get(id) {
      if (id.startsWith(ROOM)) {
        const [room]=await sql`
          SELECT scope, code, club, mode, sdp, owner FROM duo_rooms
          WHERE code = ${id.slice(ROOM.length)} AND expires_at > now()`
        return room??null
      }
      if (id.startsWith(ANSWER)) {
        const [answer]=await sql`
          SELECT sdp FROM duo_answers WHERE owner = ${id.slice(ANSWER.length)} AND expires_at > now()`
        return answer??null
      }
      throw Error('clé inconnue')
    },
    async remove(...ids) {
      const codes=ids.filter(i=>i.startsWith(ROOM)).map(i=>i.slice(ROOM.length))
      const owners=ids.filter(i=>i.startsWith(ANSWER)).map(i=>i.slice(ANSWER.length))
      await sql.transaction([
        sql`DELETE FROM duo_rooms WHERE code = ANY(${codes})`,
        sql`DELETE FROM duo_answers WHERE owner = ANY(${owners})`,
      ])
    },
    // La liste se déduit de duo_rooms : rien à publier.
    publish:async()=>{},
    async list(list) {
      return await sql`
        SELECT r.scope, r.code, r.club, r.mode, r.owner FROM duo_rooms r
        WHERE r.scope = ${list.slice(LIST.length)} AND r.expires_at > now()
          AND NOT EXISTS (SELECT 1 FROM duo_answers a WHERE a.owner = r.owner AND a.expires_at > now())
        ORDER BY r.created_at DESC LIMIT 24`
    }
  }
}
