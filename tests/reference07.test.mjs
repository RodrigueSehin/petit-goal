import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {Match} from '../src/match.ts'
import {reference} from '../scripts/reference.mjs'

const fixtures=JSON.parse(readFileSync(new URL('fixtures/biyem-060.json',import.meta.url)))
// Les trois exceptions ne dispensent pas de la vérification des événements
// qui suivent le pénalty. L'empreinte inclut la graine, le score et chaque image.
const exceptions=new Map([
  [1008,{penalty:6441,oldKick:6575,kick:6580,goal:6602,score:9,restored:8,
    hash:'2d76dba1c85cd34d264cf1f423056b881f3febacb0f5364c4310d6a0f1467446'}],
  [1011,{penalty:1933,oldKick:2068,kick:2110,goal:2130,score:8,restored:6,
    hash:'cbce00e8f9b1ffca74d5bae420aa78a5b6f467ebb00f3a3efe782a3bc8567931'}],
  [1020,{penalty:6936,oldKick:7042,kick:7109,goal:7130,score:8,restored:9,
    hash:'8a7e757f60ff91e763b366a87d3a978add30038d0593b8b792ec8d2573be4243'}]
])

test('P23 — 24 historiques en relecture et dans le moteur courant, trois écarts de pénalty bornés',()=>{
  assert.deepEqual(fixtures.map(f=>f.seed),Array.from({length:24},(_,i)=>1000+i))
  let identical=0
  for(const row of fixtures){
    const {seed}=row
    assert.deepEqual(reference(seed,false,true),row,'ancienne règle, graine '+seed)
    const current=reference(seed)
    const diff=exceptions.get(seed)
    if(!diff){
      assert.deepEqual(current,row,'match sans pénalty, graine '+seed)
      identical++
      continue
    }
    const at=row.log.findIndex(e=>e.includes('penalty'))
    assert.ok(at>=0)
    assert.deepEqual(row.log[at],[diff.penalty,'penalty'])
    assert.deepEqual(current.log.slice(0,at+1),row.log.slice(0,at+1))
    assert.deepEqual(row.log[at+1],[diff.oldKick,'kick'])
    assert.deepEqual(current.log[at+1],[diff.kick,'kick'])
    assert.deepEqual(current.log[at+2],[diff.goal,'goal'])
    assert.deepEqual(current.score,[0,diff.score])
    assert.deepEqual(current.log.at(-1).slice(1),['end'])
    assert.equal(createHash('sha256').update(JSON.stringify(current)).digest('hex'),diff.hash,'suite du match '+seed)
  }
  assert.equal(identical,21)
})

// Expérience de contrôle. Rejouer le vrai tir en 2D puis réaligner uniquement
// le générateur sur sa valeur historique à la sortie du tir. Le protocole est
// isolé dans le test, il n'existe aucune réécriture de graine en jeu.
function replay(seed,restore){
  const m=new Match({rule:'timed',control:'team',difficulty:seed%3,seed,classicPenalties:!restore})
  const kickoff={x:1,z:0,shoot:false,pass:false,sprint:false,swap:false}
  const draws=[]
  let penalty=false
  for(let i=0;i<60*360&&m.phase!=='end';i++){
    const k=m.awaitingKickoff?kickoff:m.keeperRelease>0&&m.keeperRelease<2.2?{...kickoff,pass:true}:undefined
    m.update(1/60,k)
    if(m.events.includes('penalty'))penalty=true
    if(!penalty||!m.events.includes('kick'))continue
    if(restore){
      const saved=restore[draws.length]
      assert.ok(Number.isInteger(saved))
      // L'IA consomme 11 tirages pour le nouveau tireur contre 4 historiquement.
      let newer=saved
      for(let d=0;d<7;d++)newer=(Math.imul(newer,1664525)+1013904223)>>>0
      assert.equal(m.seed,newer)
      m.seed=saved
    }
    draws.push(m.seed)
    penalty=false
  }
  assert.equal(m.phase,'end')
  return {score:m.score,draws}
}

test('P23 — isoler le changement de tir des décisions ultérieures du match',()=>{
  for(const [seed,expected] of exceptions){
    const classic=replay(seed)
    assert.deepEqual(classic.score,fixtures.find(v=>v.seed===seed).score)
    const control=replay(seed,classic.draws)
    assert.ok(control.draws.length>0)
    assert.deepEqual(control.score,[0,expected.restored])
  }
})
