// Remplaçant de @neondatabase/serverless pour les tests : même forme
// (requêtes en gabarit, sql.query, sql.transaction), sur PGlite, un
// Postgres complet en mémoire. Aucune base Neon n'est nécessaire.
import {readdirSync, readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {statements} from '../scripts/statements.mjs'

export async function testDatabase() {
  const db=new PGlite()
  const run=async (text,params)=>(await db.query(text,params)).rows
  const lazy=(text,params)=>({text,params,then:(ok,ko)=>run(text,params).then(ok,ko)})
  const sql=(strings,...values)=>lazy(strings.reduce((t,s,i)=>t+'$'+i+s),values)
  sql.query=(text,params=[])=>lazy(text,params)
  sql.transaction=async queries=>db.transaction(async tx=>{
    const out=[]
    for (const q of queries) out.push((await tx.query(q.text,q.params)).rows)
    return out
  })
  // Toutes les migrations, dans l'ordre, comme scripts/migrate.mjs.
  const folder=new URL('../migrations/',import.meta.url)
  for (const name of readdirSync(folder).filter(f=>f.endsWith('.sql')).sort())
    for (const q of statements(readFileSync(new URL(name,folder),'utf8'))) await db.exec(q)
  return {db,sql}
}
