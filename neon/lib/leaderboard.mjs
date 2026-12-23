// Classements, en lecture seule (GET), mis en cache 60 s par Vercel pour ne
// pas réveiller Neon à chaque visite.
// board : players (joueurs inscrits), quartiers (les neuf quartiers d'Abidjan)
//         ou clubs (les clubs du jeu).
// period : week, month ou all.
// Joueurs et quartiers ne comptent que les matchs entre deux profils
// différents, trois au plus par jour contre le même adversaire (vue
// counted_sides, migration 0002).
const periods={week:7,month:30,all:36500}
const boards=['players','quartiers','clubs']

export async function leaderboard({sql,body}) {
  const period=body.period??'week',days=periods[period]
  const board=body.board??'players'
  if (!days || !boards.includes(board)) return [400]
  if (board==='clubs') {
    const rows=await sql`
      SELECT club, count(*)::int AS played,
             (count(*) FILTER (WHERE outcome = 1))::int AS wins,
             (count(*) FILTER (WHERE outcome = 0))::int AS draws,
             (count(*) FILTER (WHERE outcome = -1))::int AS losses,
             sum(goals_for)::int AS goals_for, sum(goals_against)::int AS goals_against,
             (3 * count(*) FILTER (WHERE outcome = 1) + count(*) FILTER (WHERE outcome = 0))::int AS points
      FROM match_sides WHERE confirmed_at >= now() - make_interval(days => ${days})
      GROUP BY club ORDER BY points DESC, sum(goals_for - goals_against) DESC, club`
    return [200,{board,period,rows}]
  }
  if (board==='quartiers') {
    // Les victoires en ligne de ses habitants rapportent des points au quartier.
    const rows=await sql`
      SELECT quartier, count(DISTINCT player)::int AS players, count(*)::int AS played,
             (count(*) FILTER (WHERE outcome = 1))::int AS wins,
             (count(*) FILTER (WHERE outcome = 0))::int AS draws,
             (count(*) FILTER (WHERE outcome = -1))::int AS losses,
             sum(goals_for)::int AS goals_for,
             (3 * count(*) FILTER (WHERE outcome = 1) + count(*) FILTER (WHERE outcome = 0))::int AS points
      FROM counted_sides
      WHERE quartier IS NOT NULL AND confirmed_at >= now() - make_interval(days => ${days})
      GROUP BY quartier ORDER BY points DESC, sum(goals_for - goals_against) DESC, quartier`
    return [200,{board,period,rows}]
  }
  const rows=await sql`
    SELECT p.pseudo, p.quartier, count(*)::int AS played,
           (count(*) FILTER (WHERE s.outcome = 1))::int AS wins,
           (count(*) FILTER (WHERE s.outcome = 0))::int AS draws,
           (count(*) FILTER (WHERE s.outcome = -1))::int AS losses,
           sum(s.goals_for)::int AS goals_for, sum(s.goals_against)::int AS goals_against,
           (3 * count(*) FILTER (WHERE s.outcome = 1) + count(*) FILTER (WHERE s.outcome = 0))::int AS points
    FROM counted_sides s JOIN players p ON p.id = s.player
    WHERE s.confirmed_at >= now() - make_interval(days => ${days})
    GROUP BY p.id, p.pseudo, p.quartier
    ORDER BY points DESC, sum(s.goals_for - s.goals_against) DESC, sum(s.goals_for) DESC, count(*) ASC
    LIMIT 20`
  return [200,{board,period,rows}]
}
