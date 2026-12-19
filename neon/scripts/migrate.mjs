// Applique les fichiers neon/migrations/*.sql pas encore passés, dans l'ordre.
// Usage : DATABASE_URL=postgres://... node neon/scripts/migrate.mjs
import {readdirSync, readFileSync} from 'node:fs'
import {neon} from '@neondatabase/serverless'
import {statements} from './statements.mjs'

const url=process.env.DATABASE_URL
if (!url) {console.error('DATABASE_URL manquante');process.exit(1)}
const sql=neon(url)
const folder=new URL('../migrations/',import.meta.url)

await sql`CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`
const done=new Set((await sql`SELECT name FROM schema_migrations`).map(r=>r.name))
for (const name of readdirSync(folder).filter(f=>f.endsWith('.sql')).sort()) {
  if (done.has(name)) continue
  const queries=statements(readFileSync(new URL(name,folder),'utf8')).map(q=>sql.query(q))
  await sql.transaction([...queries,sql`INSERT INTO schema_migrations (name) VALUES (${name})`])
  console.log('appliquée :',name)
}
console.log('base à jour')
