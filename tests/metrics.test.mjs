import test from 'node:test'
import assert from 'node:assert/strict'
import {metrics, memoryMetricsStore, counters} from '../server/metrics.mjs'

function call(route,body,{ip='203.0.113.7',origin='https://petitgoal.lndev.me',type='text/plain'}={}) {
  return new Promise(resolve=>{
    const res={setHeader(){},end(text){resolve({status:this.statusCode,body:text?JSON.parse(text):{}})}}
    route({method:'POST',body:JSON.stringify(body),headers:{host:'petitgoal.lndev.me',origin,'content-type':type,'x-vercel-forwarded-for':ip}},res)
  })
}
const DAY=Date.parse('2026-12-23T10:00:00Z')

test('mesure : totaux par jour, sans identifiant, pour les matchs et les visites',async()=>{
  const store=memoryMetricsStore(),route=metrics(store,'secret',()=>DAY)
  assert.equal((await call(route,{name:'visit',cohort:'2026-12-22',age:1})).status,204)
  assert.equal((await call(route,{name:'start',mode:'maracana'})).status,204)
  assert.equal((await call(route,{name:'end',mode:'maracana',result:'win'})).status,204)
  assert.equal((await call(route,{name:'left',mode:'mini'})).status,204)
  assert.equal((await call(route,{name:'share'})).status,204)
  assert.deepEqual(Object.fromEntries(store.counts),{
    'pg:m:2026-12-23:visit':1,'pg:r:2026-12-22:1':1,'pg:m:2026-12-23:start:maracana':1,
    'pg:m:2026-12-23:end:maracana:win':1,'pg:m:2026-12-23:left:mini':1,'pg:m:2026-12-23:share':1,
  })
  // Aucune clé ne contient d'adresse ni d'identifiant.
  for (const key of store.counts.keys()) assert.doesNotMatch(key,/203\.0\.113/)
})

test('mesure : refuse les événements inconnus, les mauvaises origines et limite le débit',async()=>{
  const store=memoryMetricsStore(),route=metrics(store,'secret',()=>DAY)
  assert.equal((await call(route,{name:'start',mode:'inconnu'})).status,400)
  assert.equal((await call(route,{name:'end',mode:'mini',result:'abandon'})).status,400)
  assert.equal((await call(route,{name:'visit',cohort:'hier',age:1})).status,400)
  assert.equal((await call(route,{name:'start',mode:'mini'},{origin:'https://ailleurs.example'})).status,403)
  assert.equal((await call(route,{name:'start',mode:'mini'},{type:'text/html'})).status,403)
  assert.equal(metrics(null,'secret').length,2)
  assert.equal((await call(metrics(null,'secret'),{name:'share'})).status,503)
  let last
  for (let i=0;i<62;i++) last=await call(route,{name:'share'},{ip:'198.51.100.3'})
  assert.equal(last.status,429)
})

test('mesure : seuls les jours 0, 1, 7 et 30 alimentent la rétention',()=>{
  assert.deepEqual(counters({name:'visit',cohort:'2026-12-01',age:7},'2026-12-08'),['pg:m:2026-12-08:visit','pg:r:2026-12-01:7'])
  assert.deepEqual(counters({name:'visit',cohort:'2026-12-01',age:3},'2026-12-04'),['pg:m:2026-12-04:visit'])
})

import {visitOf} from '../src/audience.ts'
import {report, keysFor} from '../scripts/audience.mjs'

test('mesure côté jeu : une visite par jour, avec l’âge depuis le premier jour', () => {
  const store = new Map(), local = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  assert.deepEqual(visitOf(local, new Date('2026-12-01T09:00:00Z')), { name: 'visit', cohort: '2026-12-01', age: 0 })
  assert.equal(visitOf(local, new Date('2026-12-01T21:00:00Z')), null, 'une seule fois par jour')
  assert.deepEqual(visitOf(local, new Date('2026-12-08T09:00:00Z')), { name: 'visit', cohort: '2026-12-01', age: 7 })
  assert.equal([...store.keys()].some(k => /id|user|name/i.test(k)), false, 'aucun identifiant gardé')
})

test('tableau d’audience : matchs par visite, taux de matchs terminés et retour à J1', () => {
  const values = { 'pg:m:2026-12-01:visit': 10, 'pg:m:2026-12-01:start:mini': 15, 'pg:m:2026-12-01:start:maracana': 5,
    'pg:m:2026-12-01:end:mini:win': 9, 'pg:m:2026-12-01:end:maracana:loss': 3, 'pg:m:2026-12-01:left:mini': 6,
    'pg:r:2026-12-01:0': 10, 'pg:r:2026-12-01:1': 4 }
  const table = report(values, ['2026-12-01'])
  assert.match(table, /\| 2026-12-01 \| 10 \| 20 \| 12 \| 6 \| 2\.00 \| 60 % \| 0 \| 0 \| 0 \| 0 \| 40 % \| 0 % \| 0 % \|/)
  assert.ok(keysFor(['2026-12-01']).includes('pg:r:2026-12-01:7'))
})
