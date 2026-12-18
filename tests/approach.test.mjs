import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Approach,STEP_IN} from '../src/approach.ts'
import {Match} from '../src/match.ts'

const fresh=()=>{
  const m=new Match({difficulty:1,rule:'timed',control:'team',seed:31})
  assert.ok(m.startShootoutForTesting())
  return m
}
const neutral={x:0,z:0,pass:false,shoot:false,swap:false,sprint:false}
test('la direction est verrouillée dès le premier appui et le ballon attend le pied',()=>{
  for (const hz of [30,60,120,144]){
    const m=fresh(),a=new Approach()
    let fired=0
    for(let frame=0;frame<hz*.37;frame++){
      const cmd=a.apply(m,frame===0?{...neutral,x:1,shoot:true}:neutral,1/hz)
      m.update(1/hz,cmd)
      if(m.events.includes('kick')){
        fired++
        assert.ok(Math.abs((frame+1)/hz-STEP_IN)<2/hz)
        assert.ok(m.ball.vz>0)
      }
      if(frame===2)assert.ok(a.progress(m)>0 && m.penaltyAim>0 && m.ball.vx===0)
    }
    assert.equal(fired,1)
  }
})
test('pas de transfert de la visée à la revanche, au gardien ou au jeu courant',()=>{
  const m=fresh(),a=new Approach()
  a.apply(m,{...neutral,x:1,shoot:true},.1)
  const next=fresh()
  assert.equal(a.progress(next),0)
  assert.equal(a.apply(next,neutral,.1),neutral)
  next.restartTeam=1
  const left={...neutral,x:-1}
  assert.equal(a.apply(next,left,.1),left)
  const direct={...neutral,shoot:true}
  assert.equal(a.apply(new Match(),direct,.1),direct)
})
