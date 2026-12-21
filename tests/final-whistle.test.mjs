import test from 'node:test'
import assert from 'node:assert/strict'
import {CELEBRATION,DURATION,Match} from '../src/match.ts'
import {SETUP_TICKS} from '../src/shootout/series.ts'
import {framePacket,idle,Playback} from '../src/duoProtocol.ts'
import {stageOf} from '../src/ui/endScreens.ts'

const step=1/120
const drive=x=>({x,z:0,pass:false,shoot:false,swap:false,sprint:true})
const positions=m=>m.players.map(p=>[p.x,p.z])

function still(m){
  assert.ok(m.shootout&&m.series.intro)
  assert.equal(m.time,DURATION)
  assert.equal(m.restartKind,null)
  assert.equal(m.owner,-1)
  assert.equal(m.spot,null)
  assert.ok(m.players.every(p=>!p.sprinting&&!p.jump&&p.vx===0&&p.vz===0&&
    p.dx===0&&p.dz===0&&!p.kick&&!p.lunge&&!p.slide&&!p.dodge&&!p.stumble))
  assert.deepEqual([m.ball.vx,m.ball.vy,m.ball.vz],[0,0,0])
  assert.equal(m.contactMove,undefined)
  assert.equal(m.rush,null)
}

test('La Santé • en plein sprint au nul, le tirage arrête les deux équipes avant le premier pénalty',()=>{
  for(const options of [{},{control:'solo'},{duo:'versus'},{cupRound:3}]){
    const m=new Match({rule:'timed',seed:134,difficulty:1,control:'team',...options})
    m.elapsed=(DURATION-1)*120
    const one=drive(1),two=drive(-1)
    for(let i=0;i<119;i++)m.update(step,one,two)
    assert.ok(m.players.some(p=>Math.hypot(p.vx,p.vz)>2))
    assert.ok(m.players.some(p=>p.sprinting))
    m.contactMove={id:0,style:'heel',until:m.playTick+32}
    m.update(step,one,two)
    still(m)
    const stopped=positions(m),stages=new Set()
    for(let i=0;i<SETUP_TICKS;i++){
      stages.add(stageOf(m,0))
      if(i%60===0){
        still(m)
        assert.deepEqual(positions(m),stopped)
      }
      m.update(step,one,two)
    }
    assert.deepEqual([...stages],['whistle','draw','lineup'])
    assert.equal(m.series.intro,false)
    assert.equal(m.restartKind,'penalty')
    assert.equal(m.spot.team,m.series.first)
    assert.deepEqual(m.events,['penalty'])
    for(let i=0;i<1200&&!m.series.history.length;i++)m.update(step)
    assert.equal(m.series.history.length,1)
    assert.deepEqual(m.score,[0,0])
    assert.equal(m.time,DURATION)
  }
})

test('La Santé • un but égalisateur au dernier pas termine sa célébration avant le tirage',()=>{
  const m=new Match({rule:'timed',seed:53,difficulty:1,control:'team',duo:'versus'})
  m.score[0]=1
  m.elapsed=DURATION*120-1
  m.kickoffPending=false
  m.owner=-1
  m.lastKick=3
  Object.assign(m.ball,{x:-m.pitch.halfLength-.15,y:1,z:0,vx:-10})
  m.update(step)
  assert.equal(m.phase,'goal')
  assert.deepEqual(m.score,[1,1])
  for(let i=0;i<Math.round(CELEBRATION/step);i++)m.update(step)
  still(m)
  m.series.skip()
  m.update(step)
  assert.equal(m.restartKind,'penalty')
  assert.deepEqual(m.score,[1,1])
})

test('La Santé • le stick maintenu ne déplace plus le joueur invité pendant le tirage',()=>{
  const host=new Match({rule:'timed',seed:134,difficulty:1,control:'team',duo:'versus'})
  host.elapsed=DURATION*120-1
  host.update(step,drive(1),drive(-1))
  const packet=framePacket(host,1,0)
  for(const seat of [1,2]){
    const guest=new Match(host.options)
    const viewer=new Playback(guest)
    assert.ok(viewer.push(packet,0))
    viewer.draw(guest,100,step,idle(),seat)
    const stopped=positions(guest)
    assert.ok(guest.shootout)
    const keys=drive(seat===1?1:-1)
    for(let i=1;i<=18;i++){
      viewer.sent(i,keys)
      viewer.draw(guest,100+i*step*1000,step,keys,seat)
      assert.deepEqual(positions(guest),stopped)
    }
  }
})
