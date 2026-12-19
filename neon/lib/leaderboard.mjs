// Classements, en lecture seule (GET), mis en cache 60 s par Vercel pour ne
// pas réveiller Neon à chaque visite.
// board : players (joueurs inscrits) ou clubs (les 11 clubs du jeu).
// period : week, month ou all.
const periods={week:7,month:30,all:36500}

export async function leaderboard({sql,body}) {
  const days=periods[body.period??'week']
  const board=body.board??'players'
  if (!days || !['players','clubs'].includes(board)) return [400]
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
    return [200,{board,period:body.period??'week',rows}]
  }
  // Un joueur contre lui-même (deux appareils, même profil) ne compte pas.
  const rows=await sql`
    SELECT p.pseudo, count(*)::int AS played,
           (count(*) FILTER (WHERE s.outcome = 1))::int AS wins,
           (count(*) FILTER (WHERE s.outcome = 0))::int AS draws,
           (count(*) FILTER (WHERE s.outcome = -1))::int AS losses,
           sum(s.goals_for)::int AS goals_for, sum(s.goals_against)::int AS goals_against,
           (3 * count(*) FILTER (WHERE s.outcome = 1) + count(*) FILTER (WHERE s.outcome = 0))::int AS points
    FROM match_sides s JOIN players p ON p.id = s.player
    WHERE s.opponent IS NOT NULL AND s.opponent <> s.player
      AND s.confirmed_at >= now() - make_interval(days => ${days})
    GROUP BY p.id, p.pseudo
    ORDER BY points DESC, sum(s.goals_for - s.goals_against) DESC, sum(s.goals_for) DESC, count(*) ASC
    LIMIT 20`
  return [200,{board,period:body.period??'week',rows}]
}
