import {delivered} from './delivery.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vec3} from 'playcanvas'
import {Match} from '../src/match.ts'
import {throwPose,throwFeet,grip,handOffset} from '../src/throw.ts'
import {decodePacket,framePacket,idle} from '../src/duoProtocol.ts'
import {rig} from '../scripts/rig-sample.mjs'
const step=1/120

test('appuis des deux chaussures et hauteur de lâcher des deux mains sur les deux lignes',()=>{
  let peak=0,arm=0
  for(let id=0;id<8;id++)for(const edge of [-1,1]){
    const r=rig(id)
    r.entity.setLocalEulerAngles(0,edge===1?180:0,0)
    for(let j=0;j<=58;j++){
      const pose=throwPose(j/58,0,0)
      r.entity.setLocalPosition(0,-pose.crouch,edge*.27)
      r.body.setLocalEulerAngles(pose.tilt,0,0)
      const center=r.entity.getWorldTransform().transformPoint(new Vec3(0,pose.height,pose.depth))
      arm=Math.min(arm,pose.depth)
      for(const [k,l] of r.limbs.entries()){
        const side=k?-1:1
        throwFeet(r.body,l,side,pose.crouch)
        const pts=l.shin.points.map(v=>l.shin.getWorldTransform().transformPoint(v))
        peak=Math.max(peak,Math.abs(Math.min(...pts.map(v=>v.y))))
        assert.ok(pts.every(v=>edge*v.z>=-.001))
        l.upper.setLocalPosition(.205*side,.449,0)
        grip(l.upper,l.lower,side,center,r.entity.getRotation())
        const palm=l.lower.getWorldTransform().transformPoint(handOffset(side))
        assert.ok(Math.abs(palm.distance(center)-.2115)<.01)
        if(j===58)assert.ok(center.y>1.9&&palm.y>r.head.getPosition().y)
      }
    }
  }
  console.log('Écart vertical maximal des appuis',peak,'m, armé',arm,'m')
  assert.ok(arm<-.19&&peak<=.02)
})

test('180 touches, bon camp, position, double appel, visée synchronisée et réception à 1,5 m',()=>{
  let accurate=0,peak=0
  for(let i=0;i<180;i++){
    const opts={rule:i%3?'timed':'three',difficulty:i%3,control:'team',duo:'versus',seed:i}
    const m=new Match(opts),guest=new Match(opts)
    const edge=i%2?1:-1,team=(i>>1)%2
    const x=(i*11%37-18)*m.pitch.halfLength/18
    Object.assign(m.ball,{x,z:edge*(m.pitch.halfWidth+.185)})
    m.crossedLine(1-team)
    assert.equal(m.restartKind,'throw')
    assert.equal(m.restartTeam,team)
    const delivery=delivered(m)
    const from=m.players[m.restartPlayer]
    assert.ok(Math.hypot(from.x-x,from.z-edge*m.pitch.halfWidth)<.5)
    const calls=m.players.filter(p=>p!==from&&!m.isKeeper(p.id)&&p.team===team)
    const before=calls.map(p=>Math.hypot(p.x-from.x,p.z-from.z))
    for(let j=0;j<60;j++)m.update(step)
    const after=calls.map(p=>Math.hypot(p.x-from.x,p.z-from.z))
    assert.ok(after.some((d,k)=>d>before[k]+.1)&&after.some((d,k)=>d<before[k]-.1))
    assert.ok(decodePacket(guest,framePacket(m,1,0)))
    assert.equal(m.throwAim,guest.throwAim)
    const target=m.throwAim
    const keys={...idle(),pass:true}
    m.update(step,team?idle():keys,team?keys:idle())
    let tick=61
    for(;tick<=720&&m.restartKind;tick++)m.update(step)
    peak=Math.max((delivery+tick)/120,peak)
    assert.equal(m.restartKind,null)
    assert.equal(m.receiver,target)
    const aim={...m.players[target]}
    let miss=Infinity
    for(let n=0;n<180;n++){
      m.update(step)
      if(m.ball.y<=1.29)miss=Math.min(miss,Math.hypot(aim.x-m.ball.x,aim.z-m.ball.z))
      if(m.owner>=0)break
    }
    if(miss<1.5)accurate++
  }
  console.log('Touches courtes précises',accurate,'/ 180, maximum',peak,'s')
  assert.ok(accurate>=162&&peak<=6)
})
