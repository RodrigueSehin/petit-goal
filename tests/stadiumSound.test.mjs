import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../src/match.ts'
import {Sound} from '../src/sound.ts'
import {STADIUMS} from '../src/stadiums.ts'
import {CHANTS,Highlights,reactions,recordingCity,recordingKey,Variants} from '../src/stadiumAudio.ts'
import {Terrace,spatialPan,listenFrom} from '../src/terrace.ts'
import {catalog} from '../src/specials/catalog.ts'
import {createHash} from 'node:crypto'

const game=stadium=>new Match({stadium,difficulty:1,control:'team',rule:'timed',seed:110})
test('Ambiance • 212 sons en cache, trois variantes sans répétition par stade et réaction',()=>{
  const variants=new Variants(),bank=new Terrace(),signals=new Map()
  const ctx={createBuffer(n,length,rate){
    assert.equal(n,1)
    const samples=new Float32Array(length)
    return {duration:length/rate,getChannelData:()=>samples}
  }}
  for(const {id} of STADIUMS)for(const cue of reactions){
    const lines=CHANTS[id].lines[cue]
    assert.equal(new Set(lines).size,3)
    let last
    for(let i=0;i<120;i++){
      const {text}=variants.next(id,cue)
      assert.ok(lines.includes(text))
      assert.notEqual(last,text)
      last=text
    }
    for(let i=0;i<3;i++){
      const sample=bank.clip(ctx,id,cue,i)
      assert.equal(sample,bank.clip(ctx,id,cue,i))
      const samples=sample.getChannelData(0)
      assert.ok(samples.every(n=>Number.isFinite(n)&&Math.abs(n)<.9))
      assert.ok(samples.some(n=>Math.abs(n)>.5))
      const key=recordingKey(id,cue,i)
      assert.equal(lines[i],CHANTS[recordingCity(id,cue,i)].lines[cue][i])
      const hash=createHash('sha256').update(samples).digest('hex')
      if(signals.has(key))assert.equal(signals.get(key),hash)
      signals.set(key,hash)
    }
  }
  assert.equal(signals.size,212)
  assert.equal(new Set(signals.values()).size,212)
})

test('Ambiance • but prioritaire, arrêt et échec du tireur sur penalty sans doublon',()=>{
  const h=new Highlights(),m=game('london')
  m.owner=-1;m.keeper=2;m.ball.x=-20
  for(const [actions,expected] of [
    [['kick'],{cue:'chance',team:1}],
    [['save'],{cue:'save',team:0}],
    [['miss'],undefined],
    [['kick'],{cue:'chance',team:1}],
    [['post'],{cue:'miss',team:1}],
    [['goal','post'],{cue:'score',team:1}]
  ]){
    m.events.splice(0,m.events.length,...actions)
    m.scorer=1;m.ball.vx=-18
    assert.deepEqual(h.reaction(m),expected)
  }
})

test('Ambiance • tir raté sur la grille de Peckham, un seul oh sans remise en jeu',()=>{
  const m=game('london'),h=new Highlights()
  m.owner=-1;m.ball.vx=16;m.events.push('kick')
  assert.deepEqual(h.reaction(m),{cue:'chance',team:0})
  m.events.length=0;m.ball.x=m.pitch.halfLength-.3;m.ball.z=5;m.ball.vx=-12
  assert.deepEqual(h.reaction(m),{cue:'miss',team:0})
  assert.equal(h.reaction(m),undefined)
})

test('Ambiance • une passe spéciale doit parvenir au partenaire et un dribble doit réussir',()=>{
  for(const team of [0,1]){
    const h=new Highlights(),m=game('rio'),actor=2+team*3,receiver=team*3
    m.owner=-1;m.boosted=true;m.boostPlayer=actor;m.receiver=receiver
    m.events.push('pass','boost')
    assert.equal(h.reaction(m),undefined)
    m.events.length=0;m.owner=receiver;m.boosted=false
    assert.deepEqual(h.reaction(m),{cue:'special',team})
    assert.equal(h.reaction(m),undefined)
    m.owner=-1;m.events.push('pass','boost')
    assert.equal(h.reaction(m),undefined)
    m.events.splice(0,2,'tackle');m.owner=team?0:3
    assert.equal(h.reaction(m),undefined)
    m.techniques[actor]=catalog.find(s=>s.kind==='dribble')
    m.moves[team]={actor,evaded:false}
    m.owner=actor;m.boosted=true;m.events.splice(0,1,'boost')
    assert.equal(h.reaction(m),undefined)
    m.events.length=0;m.moves[team].evaded=true
    assert.deepEqual(h.reaction(m),{cue:'special',team})
  }
})

test('Ambiance • position de la caméra et tribunes sur le côté opposé au banc',()=>{
  listenFrom({x:0,z:15},{x:1,z:0})
  const center=spatialPan(9,-14)
  listenFrom({x:5,z:15},{x:1,z:0})
  assert.ok(spatialPan(9,-14)<center)
  listenFrom({x:0,z:0},{x:0,z:1})
  assert.ok(spatialPan(9,-14)<0)
  listenFrom({x:0,z:15},{x:1,z:0})
})
test('Ambiance • les effets passent devant le public, les réglages enregistrés priment',t=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  t.after(()=>{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  })
  const storage=new Map()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>storage.get(key)}})
  assert.deepEqual(new Sound(String).mix,{music:0,crowd:.4,effects:.8})
  storage.set('petit-goal.mix.v1',JSON.stringify({music:.3,crowd:0,effects:.5}))
  assert.deepEqual(new Sound(String).mix,{music:.3,crowd:0,effects:.5})
})
test('Ambiance • les trois pistes sont indépendantes et le volume borné',()=>{
  const s=new Sound(String)
  s.setMix({music:.1,crowd:.6,effects:.98})
  s.setMix({music:4,crowd:-1,effects:NaN})
  assert.deepEqual(s.mix,{music:1,crowd:0,effects:.98})
  s.setMix({crowd:.3})
  assert.equal(s.mix.effects,.98)
})
