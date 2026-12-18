import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vec3} from 'playcanvas'
import {sample,gltf} from '../scripts/skin-sample.mjs'
import {Contact,solePoint,footprint} from '../src/sole.ts'
import {stridePose,placeShoe} from '../src/stride.ts'
import {Match} from '../src/match.ts'

function instrument(id){
 const rig=sample(id),mesh=rig.mesh('Surface')
 const legs=['L','R'].map((s,i)=>{
  const vertices=[],points=[]
  for(let j=0;j<mesh.points.length;j+=3){
   const [x,y,z]=mesh.points.subarray(j,j+3)
   if(y>=.082||Math.sign(x)!==(i?-1:1))continue
   vertices.push(j/3)
   points.push(solePoint(x,y,z,gltf.nodes[gltf.skins[id].joints[mesh.bones[4*(j/3)+1]]].name.startsWith('Toe')?mesh.weights[4*(j/3)+1]/255:0,i?-1:1))
  }
  return {limb:rig.limbs[i],foot:rig.get('Foot'+s),toe:rig.get('Toe'+s),lock:new Contact(points),vertices}
 })
 return {rig,legs,mesh}
}
const delta=1/60
function assess(times,pose){
 const out={frames:0,standing:0,good:0,max:0,min:Infinity,angle:0,slip:0,peak:0,steps:0}
 const axis=new Vec3(),point=new Vec3()
 for(const sample of times){
  const {p,rig,legs,mesh,seconds,ground}=sample
  for(let frame=0;frame<seconds*60;frame++){
   const fixed=pose(sample,frame)
   for(const l of legs)l.lock.place(l.limb.shin,l.foot,l.toe,p,delta,!fixed,fixed,ground)
   rig.update()
   for(const l of legs){
    const lock=l.lock
    let min=Infinity
    for(const j of l.vertices)min=Math.min(min,mesh.point(j,point).y)
    const height=min-lock.floor
    assert.ok(Math.abs(height-lock.height)<.00001)
    out.frames++;out.min=Math.min(out.min,height)
    if(!lock.locked){assert.ok(!fixed);l.anchor=null;continue}
    out.standing++
    out.max=Math.max(height,out.max)
    if(height>=-.003&&height<=.005)out.good++
    const shadow=footprint(height)
    assert.ok(shadow.opacity>=.35&&shadow.opacity<=.5)
    const angle=Math.acos(Math.min(1,l.foot.getRotation().transformVector(Vec3.UP,axis).y))*180/Math.PI
    out.angle=Math.max(out.angle,angle)
    if(!l.anchor||lock.justLanded){l.anchor=l.foot.getPosition().clone();out.steps++}
    const drift=Math.hypot(l.anchor.x-lock.previous.x,l.anchor.z-lock.previous.z)
    out.slip+=drift
    out.peak=Math.max(drift,out.peak)
   }
  }
 }
 console.log('Mesures semelles',out)
 assert.ok(out.min>=-.008&&out.max<=.015)
 assert.ok(out.standing>200&&out.good/out.standing>=.99)
 assert.ok(out.angle<=5)
 assert.ok(out.slip/out.standing<=.01&&out.peak<=.02)
 return out
}
test('Repos et lancer des deux côtés • les deux chaussures touchent le plan de la scène',()=>{
 const times=Array.from({length:8},(_,id)=>({...instrument(id),seconds:1,p:{vx:0,vz:0},ground:()=>id*.001}))
 const out=assess(times,({rig},i)=>{
  const y=.899-.028*Math.sin(Math.PI*i/60)
  rig.entity.setLocalPosition(0,y-.91,0)
  rig.body.setLocalEulerAngles(6*Math.cos(i*.08),2,0)
  rig.limbs.forEach((limb,j)=>placeShoe(rig.body,limb,y,j?-.146:.146,j?-.045:.045,0))
  return true
 })
 assert.equal(out.frames,out.good)
 assert.equal(footprint(.25).opacity,0)
})
test('Semelles de la distribution • cinq allures à 60 Hz et 24 extraits de match',()=>{
 const clips=[0,1.35,3.1,4.35,5.8].map((speed,id)=>({...instrument(id),seconds:1,p:{id,vx:0,vz:speed,x:0,z:0},ground:()=>0}))
 for(let seed=1;seed<=24;seed++){
   const m=new Match({seed,difficulty:1,control:'team',rule:'timed'})
   const p=m.players[seed%6]
   clips.push({...instrument(p.id),m,p,seconds:1,ground:()=>0})
 }
 assess(clips,({rig,p,m},i)=>{
  if(m)m.update(delta,m.awaitingKickoff?{x:1,z:0,pass:false,shoot:false,sprint:false,swap:false}:undefined)
  else p.z+=p.vz*delta
  rig.entity.setLocalPosition(p.x,0,p.z)
  rig.entity.setLocalEulerAngles(0,Math.atan2(p.fx??p.vx,p.fz??p.vz)*180/Math.PI,0)
  stridePose(rig,p,0,i/60,delta,false)
  return false
 })
})
