import {limit, uint, uuid} from './http.mjs'
import {verifyPlayer} from './players.mjs'

// Résultat d'un match à deux. Chaque appareil envoie le résultat qu'il a vu
// avec la séance (Room.id, partagée par l'hôte) et la manche (Room.round).
// Le premier envoi crée une ligne en attente ; le second, venu de l'autre
// côté, la confirme si les deux résultats concordent, sinon la marque
// contestée. Seuls les matchs confirmés entrent dans les classements.
function readResult(r) {
  if (!r || typeof r!=='object') return null
  const {rule,ground,clubs,score,pens=null,seconds}=r
  const pair=(v,max)=>Array.isArray(v)&&v.length===2&&uint(v[0],max)&&uint(v[1],max)
  if (!uint(rule,9) || !uint(ground,63) || !pair(clubs,63) || clubs[0]===clubs[1] ||
      !pair(score,99) || !(pens===null||pair(pens,99)) || !uint(seconds,900)) return null
  return {rule,ground,clubs,score,pens,seconds}
}

export async function matches({sql,body,scope,secret}) {
  const {action}=body
  if (action==='history') return history(sql,body.player)
  if (action!=='report') return [400]
  const {session,round,side}=body
  const result=readResult(body.result)
  if (typeof session!=='string' || !session || session.length>80 || !uint(round,1000) ||
      !uint(side,1) || !result) return [400]
  if (!await limit(sql,'matches:'+scope,20)) return [429]
  const player=await verifyPlayer(sql,secret,body.player)
  if (player===false) return [403]
  const {rule,ground,clubs,score,pens,seconds}=result
  const home=side===0?player:null,away=side===1?player:null
  const rows=await sql`
    INSERT INTO matches (session, round, rule, ground, home_club, away_club, home_score, away_score,
                         home_pens, away_pens, seconds, home_player, away_player, first_side,
                         home_quartier, away_quartier)
    VALUES (${session}, ${round}, ${rule}, ${ground}, ${clubs[0]}, ${clubs[1]}, ${score[0]}, ${score[1]},
            ${pens?.[0]??null}, ${pens?.[1]??null}, ${seconds}, ${home}, ${away}, ${side},
            (SELECT quartier FROM players WHERE id = ${home}), (SELECT quartier FROM players WHERE id = ${away}))
    ON CONFLICT (session, round) DO UPDATE SET
      status = CASE WHEN matches.rule = excluded.rule AND matches.ground = excluded.ground
                     AND matches.home_club = excluded.home_club AND matches.away_club = excluded.away_club
                     AND matches.home_score = excluded.home_score AND matches.away_score = excluded.away_score
                     AND matches.home_pens IS NOT DISTINCT FROM excluded.home_pens
                     AND matches.away_pens IS NOT DISTINCT FROM excluded.away_pens
                     AND abs(matches.seconds - excluded.seconds) <= 5
                THEN 'confirmed' ELSE 'disputed' END,
      confirmed_at = now(),
      home_player = coalesce(matches.home_player, excluded.home_player),
      away_player = coalesce(matches.away_player, excluded.away_player),
      home_quartier = coalesce(matches.home_quartier, excluded.home_quartier),
      away_quartier = coalesce(matches.away_quartier, excluded.away_quartier)
    WHERE matches.status = 'pending' AND matches.first_side <> excluded.first_side
    RETURNING status`
  if (!rows.length) return [409]
  return [rows[0].status==='pending'?201:200,{status:rows[0].status}]
}

async function history(sql,player) {
  if (!uuid(player)) return [400]
  const rows=await sql`
    SELECT s.confirmed_at AS at, s.rule, s.club, s.goals_for, s.goals_against, s.outcome,
           o.pseudo AS opponent
    FROM match_sides s LEFT JOIN players o ON o.id = s.opponent
    WHERE s.player = ${player}
    ORDER BY s.confirmed_at DESC LIMIT 20`
  return [200,{matches:rows}]
}
