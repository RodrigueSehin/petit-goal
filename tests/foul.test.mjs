import {test} from 'node:test'
import assert from 'node:assert/strict'
import {seriousFoul} from '../src/foul.ts'

const player={team:0,x:0,z:0,fx:1,fz:0,vx:0,vz:0,recovery:0,lunge:0}
const ball={x:.63,z:0,vx:0,vz:0}
const slide={...player,team:1,x:-.81,vx:6.2,lunge:.12}
const decision=(d={},p={},b={})=>seriousFoul({...slide,...d},{...player,...p},{...ball,...b})
test('engagement net par derrière ou charge violente de trois quarts',()=>{
  assert.equal(decision(),true)
  assert.equal(decision({x:-.405,z:-.70148,vx:3.5,vz:6.062}),true)
  assert.equal(decision({x:-.405,z:-.70148,vx:2.9,vz:5.023}),false)
})
test('contacts légitimes, frôlements et collisions provoquées par le porteur',()=>{
  for(const d of [{x:-.84},{vx:4.2},{vx:0},{vx:-6},{lunge:0},{recovery:.2},{team:0},{vx:3.8,vz:5.5}])
    assert.equal(decision(d),false)
  assert.equal(decision({vx:2},{vx:-6}),false)
  assert.equal(decision({},{vx:4}),false)
  assert.equal(decision({},{fx:-1}),false)
  assert.equal(decision({},{fx:0,fz:1},{x:0,z:.61}),false)
})
test('priorité au ballon et marge de 18 ms pour une action ambiguë',()=>{
  assert.equal(decision({},{},{x:.18}),false)
  assert.equal(decision({},{},{x:.38}),false)
  assert.equal(decision({},{},{x:.43,vx:-2}),false)
  assert.equal(decision({},{},{x:.54}),true)
})
test('même décision sur 360 orientations, les deux camps et deux sens',()=>{
  for(let i=0;i<360;i++)for(const team of [0,1]){
    const a=i*Math.PI/180,fx=Math.cos(a),fz=Math.sin(a)
    const d={...slide,team,x:12-.81*fx,z:-.81*fz,vx:6.2*fx,vz:6.2*fz}
    const p={...player,team:1-team,x:12,fx,fz}
    for(const sign of [-1,1])
      assert.equal(seriousFoul(d,p,{...ball,x:12+sign*.63*fx,z:sign*.63*fz}),sign===1)
  }
})
