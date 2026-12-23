// Neon ne fait pas expirer les lignes seul (Upstash si). On nettoie donc
// de temps en temps, au fil des requêtes, en une seule transaction.
export function clean(sql) {
  return sql.transaction([
    sql`DELETE FROM duo_rooms WHERE expires_at < now()`,
    sql`DELETE FROM duo_answers WHERE expires_at < now()`,
    sql`DELETE FROM rate_limits WHERE expires_at < now()`,
    sql`DELETE FROM presence WHERE seen_at < now() - interval '10 minutes'`,
    sql`DELETE FROM quick_tickets WHERE expires_at < now() - interval '10 minutes'`,
    sql`DELETE FROM player_transfers WHERE expires_at < now()`,
    sql`DELETE FROM matches WHERE status <> 'confirmed' AND reported_at < now() - interval '2 days'`,
  ])
}
