import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DURATION,Match} from '../src/match.ts'
import {result} from '../src/ui/report.ts'
import {Twilight,lightAt} from '../src/twilight.ts'
import {audienceSize,openingCall} from '../src/cup/atmosphere.ts'
import {audience} from '../src/supporters.ts'
import {STADIUMS} from '../src/stadiums.ts'

const dt=1/120
const game=(cupRound,seed=12)=>new Match({rule:'timed',control:'team',difficulty:1,seed,cupRound})
const idle={x:0,z:0,sprint:false,pass:false,shoot:false,swap:false}

// Viser hors cadre pendant dix paires, puis ouvrir le côté droit au tireur
// adverse. Le moteur décide des trajectoires, de l'ordre et du coup de sifflet.
function suddenDeath(round,seed){
  const m=game(round,seed)
  m.elapsed=120*DURATION-1
  m.kickoffPending=false
  m.update(dt)
  assert.equal(m.shootout,true)
  m.series.skip()
  const wide={u:1.12,v:.61,power:.64,type:'placed',delayAfterWhistle:.5}
  for(let frame=0;frame<3200&&m.phase!=='end';frame++){
    const s=m.spot,keys={...idle,skipEntry:true}
    if(s&&!s.result&&s.strike<0){
      if(s.team===0)keys.shot=wide
      else{
        s.shot=m.series.history.length<20?wide:{...wide,u:.76}
        keys.dive={u:-1,v:0}
      }
    }
    m.update(.05,keys)
  }
  assert.equal(m.phase,'end')
  assert.deepEqual(m.score,[0,0])
  assert.ok(m.report.goals.every(n=>n===0))
  return m
}

test('Coupe · la 11e paire départage les quatre tours, dans les deux ordres de tir',()=>{
  for(const round of [0,1,2,3]){
    const first=new Set()
    for(const seed of [12,12345]){
      const m=suddenDeath(round,seed)
      first.add(m.series.first)
      assert.deepEqual(m.penaltyShots,[11,11])
      assert.deepEqual(m.penaltyScore,[0,1])
      assert.equal(m.series.history.length,22)
      assert.equal(m.series.history[20].team,m.series.first)
      assert.equal(m.series.history[21].team,1-m.series.first)
      assert.equal(result(m).winner,1)
    }
    assert.deepEqual(first,new Set([0,1]))
  }
})

test('La Santé hors coupe · l’égalité après dix paires termine toujours la séance',()=>{
  for(const seed of [12,12345]){
    const m=suddenDeath(undefined,seed)
    assert.deepEqual(m.penaltyShots,[10,10])
    assert.deepEqual(m.penaltyScore,[0,0])
    assert.equal(result(m).winner,null)
  }
})

test('Coupe · les buts et passes décisives au-delà des six temps forts comptent, les buts contre son camp restent collectifs',()=>{
  const m=game(3)
  // Rejouer la passe et la réception, puis faire franchir la ligne au ballon.
  function goal(player,team,sender){
    m.kickoffPending=false
    m.owner=-1
    m.lastKick=sender
    m.events.splice(0,m.events.length,'pass')
    m.report.record(m,0,dt)
    m.owner=player
    m.events.length=0
    m.report.record(m,0,dt)
    const dir=team?-1:1
    m.owner=-1
    m.age=.36
    m.lastKick=player
    Object.assign(m.ball,{x:dir*(m.pitch.halfLength+.15),y:m.crossbar/2,z:0,vx:dir*20,vy:0,vz:0})
    m.update(dt)
    assert.equal(m.phase,'goal')
    assert.equal(m.goalPlayer,player)
    m.celebration=0
    m.update(dt)
  }
  for(let i=0;i<7;i++)goal(6,0,1)
  goal(0,0,6)
  goal(3,0,4)
  goal(1,1,0)
  goal(3,1,4)
  m.kickoffPending=false
  m.elapsed=120*DURATION-1
  m.update(dt)
  assert.equal(m.phase,'end')
  assert.deepEqual(m.score,[9,2])
  assert.equal(result(m).moments.length,6)
  assert.deepEqual(m.report.goals,[1,0,0,1,0,0,7,0])
  assert.deepEqual(m.report.assists,[0,7,0,0,1,0,1,0])
  assert.deepEqual(m.report.data.points,[3,14,0,3,2,0,23,0])
})

test('Coupe · crépuscule stable en demi-finale, nuit en finale, retour au jour sans oscillation',()=>{
  for(const reduced of [false,true])for(const hz of [30,59,120]){
    const frames=[],sky=new Twilight(frame=>frames.push(frame))
    sky.select(false)
    for(const target of [.5,1,.5,false]){
      const start=frames.length,direction=Math.sign(Number(target)-frames.at(-1).night)
      sky.select(target)
      for(let i=0;i<4*hz;i++)sky.update(1/hz,reduced)
      assert.deepEqual(frames.at(-1),lightAt(Number(target)))
      for(let i=start;i<frames.length;i++)assert.ok((frames[i].night-frames[i-1].night)*direction>0)
      const settled=frames.length
      sky.select(target)
      for(let i=0;i<hz;i++)sky.update(1/hz,reduced)
      assert.equal(frames.length,settled)
    }
  }
})

test('Coupe · gradins et appels du public progressent à chaque tour dans chaque stade',()=>{
  const matches=[game(0),game(1),game(2),game(3)]
  assert.deepEqual(matches.map(audienceSize),[12,18,27,36])
  assert.deepEqual(matches.map(openingCall),['On est ensemble !','Allez le quartier !','On veut la finale !','C’est la finale hein !'])
  assert.equal(audienceSize(game()),36)
  assert.equal(openingCall(game()),'')
  for(const {id} of STADIUMS){
    const seats=audience(id,false)
    for(const m of matches){
      const fans=seats.filter(p=>p.id<audienceSize(m)&&!p.child)
      assert.equal(fans.length,audienceSize(m))
      assert.deepEqual(new Set(fans.map(p=>p.team)),new Set([0,1]))
    }
  }
})
