import {test} from 'node:test'
import assert from 'node:assert/strict'
import {GraphNode,Vec3} from 'playcanvas'
import {rig} from '../scripts/rig-sample.mjs'
import {stridePose} from '../src/stride.ts'
import {FootLock} from '../src/grounding.ts'
import {Match} from '../src/match.ts'

const dt=1/60
const clamp=x=>Math.max(0,Math.min(1,x))
const path={
  sprint:()=>[5.8,Math.PI/2],
  freinage:t=>[5.8*(1-clamp((t-.68)/.41)),.15],
  coupes:t=>[4.35,Math.PI/2*(clamp((t-.42)/.33)-clamp((t-1.21)/.33))],
  dribble:()=>[5.2,Math.PI/2],
}
function runner(id){
  const r=rig(id)
  for(const [i,leg] of r.limbs.entries()){
    const side=i?'R':'L'
    leg.foot=new GraphNode('Foot'+side)
    leg.shin.addChild(leg.foot)
    leg.foot.setLocalPosition(0,-.391,0)
    leg.toe=new GraphNode('Toe'+side)
    leg.foot.addChild(leg.toe)
    leg.toe.setLocalPosition(0,-.055,.12)
    leg.lock=new FootLock()
    leg.sole=leg.shin.points.filter(p=>p.y<-.389)
    leg.old=new Vec3()
  }
  return r
}
const where=new Vec3(),local=new Vec3(),tip=new Vec3(0,.009,.07)
function sample(l,measure,i,speed){
  const lift=clamp((l.shin.getPosition().y-.53)/.16)
  const previous=l.lock.locked
  l.lock.sample(l.shin,l.foot,dt,lift===0)
  const swing=lift*clamp(speed/5.8)
  l.foot.setLocalEulerAngles(swing*12,0,0)
  l.toe.setLocalEulerAngles(-swing*5,0,0)
  const foot=l.foot.getWorldTransform(),toe=l.toe.getWorldTransform()
  // Poids attribués par scripts/motion-glb.mjs au maillage de la semelle.
  let sole=Infinity
  for(const v of l.sole){
    foot.transformPoint(local.set(v.x,v.y+.391,v.z),where)
    let y=where.y
    if(v.z>.112&&v.y<-.39){
      toe.transformPoint(local.set(v.x,v.y+.446,v.z-.12),where)
      const weight=Math.round(255*clamp((v.z-.112)*13))/255
      y+=weight*(where.y-y)
    }
    sole=Math.min(sole,y)
  }
  measure.minimum=Math.min(measure.minimum,sole)
  toe.transformPoint(tip,where)
  const v=i?where.distance(l.old)/dt:Infinity
  const slide=Math.hypot(where.x-l.old.x,where.z-l.old.z)/dt
  if(where.y<.05&&v<.2){
    measure.samples++
    measure.sum+=v
    measure.peak=Math.max(measure.peak,sole)
  }
  // Mesurer les ruptures sur tout l’appui déclaré, même au-delà de 0,2 m/s.
  if(previous&&l.lock.locked){
    measure.planted++
    measure.drift+=slide
    if(v>.2)measure.fast++
    measure.float=Math.max(measure.float,sole)
  }
  l.old.copy(where)
}
for(const [name,track] of Object.entries(path))test('Appuis à 60 Hz en '+name,()=>{
  const measure={samples:0,sum:0,minimum:Infinity,peak:0,planted:0,drift:0,fast:0,float:0}
  for(let id=0;id<8;id++){
    const r=runner(id)
    const m=new Match({rule:'timed',control:'team',difficulty:1,seed:42})
    for(const q of m.players){q.x=50;q.z=50}
    const p=m.players[id],owns=name==='dribble'
    m.owner=id
    p.x=-5;p.z=-3
    Object.assign(m.ball,{x:p.x+.61,z:p.z})
    let facing=track(0)[1]
    for(let i=0;i<120;i++){
      const t=i*dt,[speed,heading]=track(t)
      p.vx=Math.sin(heading)*speed;p.vz=Math.cos(heading)*speed
      for(let j=0;j<2;j++){
        p.x+=p.vx/120;p.z+=p.vz/120
        if(owns){p.fx=1;p.fz=0;m.dribble()}
      }
      facing+=(heading-facing)*.32
      r.entity.setLocalPosition(p.x,0,p.z)
      r.entity.setLocalEulerAngles(0,facing*180/Math.PI,0)
      stridePose(r,p,heading-facing,t,dt,owns,undefined,owns?m.ball:undefined,m.dribblePhase)
      for(const leg of r.limbs)sample(leg,measure,i,speed)
    }
  }
  const values={contacts:measure.samples,vitesse:measure.sum/measure.samples,
    glissement:measure.drift/measure.planted,rapides:measure.fast/measure.planted,
    sol:measure.minimum,haut:measure.peak,appui:measure.float,poses:measure.planted}
  console.log(name,JSON.stringify(values))
  assert.ok(values.contacts>100&&values.poses>100)
  assert.ok(values.vitesse<.02)
  assert.ok(values.rapides<.05)
  assert.ok(values.sol>=-.005)
  assert.ok(values.haut<=.01&&values.appui<=.01)
  assert.ok(values.glissement<.02)
})
