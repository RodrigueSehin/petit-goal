import {ELIGIBLE, range} from './periods.mjs'

// Titres permanents (plan produit, phase 3) : ils débloquent les récompenses
// cosmétiques du jeu (couronne, maillots spéciaux, badges). Calculés à partir
// des périodes terminées, sur la vue counted_sides, comme le Hall of Fame :
//   king      premier de son quartier sur un mois civil, 5 matchs au moins
//   champion  premier joueur d'une saison (trimestre), 5 matchs au moins
//   weekend   podium (1 à 3) d'un tournoi du week-end, 3 matchs au moins
export const WEEKEND_ELIGIBLE=3
const stats=`count(*)::int AS played,
  (3 * count(*) FILTER (WHERE outcome = 1) + count(*) FILTER (WHERE outcome = 0))::int AS points,
  sum(goals_for - goals_against)::int AS diff, sum(goals_for)::int AS goals`
const order='ORDER BY points DESC, diff DESC, goals DESC, played ASC'

// Les week-ends commencent le vendredi à 18 h (UTC) : on décale de 18 h et on
// coupe à la semaine du lundi, ce qui place tout le week-end dans la même case.
const weekendSlot=`to_char(date_trunc('week', (confirmed_at AT TIME ZONE 'UTC') - interval '4 days 18 hours') + interval '4 days 18 hours', 'YYYY-MM-DD')`
const inWeekend=`(confirmed_at AT TIME ZONE 'UTC') - date_trunc('week', (confirmed_at AT TIME ZONE 'UTC') - interval '4 days 18 hours') - interval '4 days 18 hours' < interval '54 hours'`

/** Podiums des tournois du week-end terminés entre since et until. */
export function weekendPodiums(sql,since,until,limit=3) {
  return sql.query(`
    WITH s AS (
      SELECT ${weekendSlot} AS slot, player, ${stats}
      FROM counted_sides WHERE confirmed_at >= $1 AND confirmed_at < $2 AND ${inWeekend}
      GROUP BY 1, player
    ), r AS (SELECT *, row_number() OVER (PARTITION BY slot ${order}) AS n FROM s WHERE played >= $3)
    SELECT slot, n::int AS rank, player, p.pseudo, p.quartier, r.points, r.played FROM r JOIN players p ON p.id = r.player
    WHERE n <= $4 ORDER BY slot DESC, n`,[since,until,WEEKEND_ELIGIBLE,limit])
}

export async function awardsOf(sql,player,now=new Date()) {
  const month=range('kings',now).since,season=range('season',now).since,weekend=range('weekend',now)
  // Un week-end en cours n'a pas encore de podium.
  const weekendEnd=weekend.until>now?weekend.since:weekend.until
  const kings=await sql.query(`
    WITH s AS (
      SELECT to_char(confirmed_at AT TIME ZONE 'UTC', 'YYYY-MM') AS slot, quartier, player, ${stats}
      FROM counted_sides WHERE quartier IS NOT NULL AND confirmed_at < $1
      GROUP BY 1, quartier, player
    ), r AS (SELECT *, row_number() OVER (PARTITION BY slot, quartier ${order}) AS n FROM s WHERE played >= $2)
    SELECT slot, quartier FROM r WHERE n = 1 AND player = $3 ORDER BY slot`,[month,ELIGIBLE,player])
  const champions=await sql.query(`
    WITH s AS (
      SELECT to_char(confirmed_at AT TIME ZONE 'UTC', 'YYYY') || '-T' || extract(quarter FROM confirmed_at AT TIME ZONE 'UTC')::int AS slot,
             player, ${stats}
      FROM counted_sides WHERE confirmed_at < $1 GROUP BY 1, player
    ), r AS (SELECT *, row_number() OVER (PARTITION BY slot ${order}) AS n FROM s WHERE played >= $2)
    SELECT slot FROM r WHERE n = 1 AND player = $3 ORDER BY slot`,[season,ELIGIBLE,player])
  const podiums=(await weekendPodiums(sql,new Date(0),weekendEnd)).filter(r=>r.player===player)
  return [
    ...kings.map(k=>({kind:'king',period:k.slot,quartier:k.quartier})),
    ...champions.map(c=>({kind:'champion',period:c.slot})),
    ...podiums.reverse().map(w=>({kind:'weekend',period:w.slot,rank:w.rank})),
  ]
}
