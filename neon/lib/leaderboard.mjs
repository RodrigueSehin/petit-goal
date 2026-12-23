import {ELIGIBLE, range} from './periods.mjs'
import {weekendPodiums} from './awards.mjs'
import {edition, monthId, shiftMonth} from './cup.mjs'

// Classements, en lecture seule (GET), mis en cache par Vercel pour ne pas
// réveiller Neon à chaque visite.
// board : players (joueurs inscrits), quartiers (les neuf quartiers d'Abidjan),
//         clubs (les clubs du jeu), kings (ROI DU QUARTIER du mois en cours)
//         ou hall (Hall of Fame : rois des mois passés, champions des saisons passées).
// period (players, quartiers, clubs) : week, month, all, season ou weekend (periods.mjs).
// Joueurs, quartiers, rois et Hall of Fame ne comptent que les matchs entre deux
// profils différents, trois au plus par jour contre le même adversaire (vue
// counted_sides, migration 0002).
const boards=['players','quartiers','clubs','kings','hall','cup']
const FAR=new Date('9999-01-01T00:00:00Z')
const stats=`count(*)::int AS played,
  (count(*) FILTER (WHERE outcome = 1))::int AS wins,
  (count(*) FILTER (WHERE outcome = 0))::int AS draws,
  (count(*) FILTER (WHERE outcome = -1))::int AS losses,
  sum(goals_for)::int AS goals_for, sum(goals_against)::int AS goals_against,
  (3 * count(*) FILTER (WHERE outcome = 1) + count(*) FILTER (WHERE outcome = 0))::int AS points`

export async function leaderboard({sql,body,now=new Date()}) {
  const board=body.board??'players'
  if (!boards.includes(board)) return [400]
  if (board==='kings') return [200,{board,...await kings(sql,now)}]
  if (board==='hall') return [200,{board,...await hall(sql,now)}]
  if (board==='cup') return [200,{board,...(await cups(sql,now)).current}]
  const period=body.period??'week',span=range(period,now)
  if (!span || period==='kings') return [400]
  const since=span.since,until=span.until??FAR
  const window={period,id:span.id??null,since:since.toISOString(),until:span.until?.toISOString()??null}
  if (board==='clubs') {
    const rows=await sql.query(`
      SELECT club, ${stats} FROM match_sides WHERE confirmed_at >= $1 AND confirmed_at < $2
      GROUP BY club ORDER BY points DESC, sum(goals_for - goals_against) DESC, club`,[since,until])
    return [200,{board,...window,rows}]
  }
  if (board==='quartiers') {
    // Les victoires en ligne de ses habitants rapportent des points au quartier.
    const rows=await sql.query(`
      SELECT quartier, count(DISTINCT player)::int AS players, ${stats}
      FROM counted_sides
      WHERE quartier IS NOT NULL AND confirmed_at >= $1 AND confirmed_at < $2
      GROUP BY quartier ORDER BY points DESC, sum(goals_for - goals_against) DESC, quartier`,[since,until])
    return [200,{board,...window,rows}]
  }
  const rows=await sql.query(`
    SELECT p.pseudo, p.quartier, ${stats}
    FROM counted_sides s JOIN players p ON p.id = s.player
    WHERE confirmed_at >= $1 AND confirmed_at < $2
    GROUP BY p.id, p.pseudo, p.quartier
    ORDER BY points DESC, sum(goals_for - goals_against) DESC, sum(goals_for) DESC, count(*) ASC
    LIMIT 20`,[since,until])
  return [200,{board,...window,rows}]
}

// Meilleur joueur de chaque quartier sur une fenêtre, d'après le quartier
// qu'il avait au moment de chaque match.
const leaders=(group)=>`
  WITH s AS (
    SELECT ${group} AS slot, quartier, player, ${stats}, sum(goals_for - goals_against)::int AS diff
    FROM counted_sides
    WHERE quartier IS NOT NULL AND confirmed_at >= $1 AND confirmed_at < $2
    GROUP BY 1, quartier, player
  ), r AS (
    SELECT *, row_number() OVER (PARTITION BY slot, quartier ORDER BY points DESC, diff DESC, goals_for DESC, played ASC) AS n
    FROM s WHERE played >= $3
  )
  SELECT slot, r.quartier, p.pseudo, r.points, r.played, r.wins FROM r JOIN players p ON p.id = r.player
  WHERE n = 1 ORDER BY slot DESC, r.quartier`

// ROI DU QUARTIER du mois en cours : le premier de chaque quartier, et s'il a
// déjà ses cinq matchs (sinon il n'est que prétendant).
async function kings(sql,now) {
  const span=range('kings',now)
  const rows=await sql.query(leaders(`'now'`),[span.since,span.until,1])
  return {period:'kings',id:span.id,since:span.since.toISOString(),until:span.until.toISOString(),eligible:ELIGIBLE,
    rows:rows.map(({slot,...r})=>({...r,eligible:r.played>=ELIGIBLE}))}
}

// Hall of Fame : rois des douze derniers mois terminés, et champions (premier
// joueur, tous quartiers confondus) des huit dernières saisons terminées.
async function hall(sql,now) {
  const month=range('kings',now).since,season=range('season',now).since
  const yearAgo=new Date(Date.UTC(month.getUTCFullYear()-1,month.getUTCMonth(),1))
  const twoYears=new Date(Date.UTC(season.getUTCFullYear()-2,season.getUTCMonth(),1))
  const kingRows=await sql.query(leaders(`to_char(confirmed_at AT TIME ZONE 'UTC', 'YYYY-MM')`),[yearAgo,month,ELIGIBLE])
  const champions=await sql.query(`
    WITH s AS (
      SELECT to_char(confirmed_at AT TIME ZONE 'UTC', 'YYYY') || '-T' || extract(quarter FROM confirmed_at AT TIME ZONE 'UTC')::int AS slot,
             player, ${stats}, sum(goals_for - goals_against)::int AS diff
      FROM counted_sides WHERE confirmed_at >= $1 AND confirmed_at < $2
      GROUP BY 1, player
    ), r AS (
      SELECT *, row_number() OVER (PARTITION BY slot ORDER BY points DESC, diff DESC, goals_for DESC, played ASC) AS n
      FROM s WHERE played >= $3
    )
    SELECT slot, p.pseudo, p.quartier, r.points, r.played, r.wins FROM r JOIN players p ON p.id = r.player
    WHERE n = 1 ORDER BY slot DESC`,[twoYears,season,ELIGIBLE])
  // Vainqueurs des huit derniers tournois du week-end terminés.
  const weekend=range('weekend',now),end=weekend.until>now?weekend.since:weekend.until
  const weekends=(await weekendPodiums(sql,new Date(end.getTime()-8*7*86400000),end,1)).map(({slot,player,rank,...r})=>({weekend:slot,...r}))
  return {kings:kingRows.map(({slot,...r})=>({month:slot,...r})),champions:champions.map(({slot,...r})=>({season:slot,...r})),weekends,cups:(await cups(sql,now)).past}
}

// Coupe d'Abidjan (cup.mjs) : une seule requête rassemble, par mois, par tour
// de la semaine et par quartier, les points des sept derniers mois ; les
// éditions et leurs têtes de série (mois précédent) s'en déduisent.
async function cups(sql,now) {
  const current=monthId(now),first=shiftMonth(current,-7)
  const since=new Date(first+'-01T00:00:00Z')
  const rows=await sql.query(`
    SELECT to_char(confirmed_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month,
           CASE WHEN extract(day FROM confirmed_at AT TIME ZONE 'UTC') < 8 THEN 0
                WHEN extract(day FROM confirmed_at AT TIME ZONE 'UTC') < 15 THEN 1
                WHEN extract(day FROM confirmed_at AT TIME ZONE 'UTC') < 22 THEN 2 ELSE 3 END AS round,
           quartier, ${stats}, sum(goals_for - goals_against)::int AS diff
    FROM counted_sides WHERE quartier IS NOT NULL AND confirmed_at >= $1 AND confirmed_at < $2
    GROUP BY 1, 2, 3`,[since,new Date(now.getTime()+86400000)])
  const data={}
  for (const r of rows) ((data[r.month]??={})[r.quartier]??=[{},{},{},{}])[r.round]={points:r.points,played:r.played,diff:r.diff,goals:r.goals_for}
  const make=id=>edition(id,data[id],data[shiftMonth(id,-1)],now)
  const past=[]
  for (let k=1;k<=5;k++) {
    const e=make(shiftMonth(current,-k)),final=e.rounds[3].ties[0]
    // Une coupe où personne n'a joué n'a pas de champion : la tête de série ne suffit pas.
    const played=Object.values(data[e.id]??{}).some(rounds=>rounds.some(r=>r.played>0))
    if (e.champion!=null&&played) past.push({month:e.id,champion:e.champion,final:[final.a,final.b].map(t=>({quartier:t.quartier,points:t.points}))})
  }
  return {current:make(current),past}
}
