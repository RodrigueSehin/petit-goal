import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {GraphNode,Vec3} from 'playcanvas'
import {Match} from '../src/match.ts'
import {distribution,keeperFrame,poseKeeper,shuffle,splitStep} from '../src/keeperPose.ts'
import {handOffset} from '../src/throw.ts'

const file=readFileSync(new URL('../public/models/motion.glb',import.meta.url))
const {nodes}=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString())
function model(id){
  function build(n){
    const node=new GraphNode(n.name)
    if(n.translation)node.setLocalPosition(...n.translation)
    if(n.rotation)node.setLocalRotation(...n.rotation)
    if(n.scale)node.setLocalScale(...n.scale)
    for(const j of n.children??[])node.addChild(build(nodes[j]))
    return node
  }
  const entity=build(nodes.find(n=>n.name==='P'+id)),get=n=>entity.findByName(n)
  const limbs=['L','R'].map(s=>({leg:get('Thigh'+s),shin:get('Shin'+s),upper:get('Arm'+s),lower:get('Forearm'+s)}))
  return {entity,body:get('Body'),head:get('P'+id+'_Head'),limbs}
}
const tick={x:0,z:0,shoot:false,pass:false,swap:false,sprint:false}
function fire(i){
  const m=new Match({rule:i%3?'timed':'sunday',difficulty:i%3,control:'team',seed:10+i})
  for(const p of m.players)if(!m.isKeeper(p.id))Object.assign(p,{x:p.id-2,z:p.id%2?6:-6,think:4})
  const dir=i%2===0?1:-1
  const d=4.5+(i*1.3180339887)%6,z=(i*2.17)%4-2,speed=12+i*2.581%12
  const u=speed/Math.hypot(d,z)
  m.owner=-1
  Object.assign(m.ball,{x:dir*(m.pitch.halfLength-d),z:0,vx:dir*d*u,vz:z*u,vy:.1+i*.73%6.9})
  return [m,m.players[dir>0?5:2]]
}
function pose(m,p,r,t){
  r.entity.setLocalEulerAngles(0,Math.atan2(p.fx,p.fz)*180/Math.PI,0)
  const held=new Vec3()
  assert.ok(poseKeeper(r,m,p,t,held))
  return held
}

test('100 arrêts de Match, les gants atteignent le ballon au contact sans modifier la simulation',()=>{
  let stops=0,reached=0,dual=0,catches=0,both=0
  for(let i=0;i<500&&stops<100;i++){
    const [m,p]=fire(i)
    for(let k=0;k<200&&!m.events.length;k++)m.update(1/120,tick)
    if(!m.events.includes('save'))continue
    const before=JSON.stringify(m)
    const r=model(p.id)
    const held=pose(m,p,r,0)
    assert.equal(JSON.stringify(m),before)
    const target=new Vec3(m.ball.x,m.ball.y,m.ball.z)
    assert.ok(r.limbs.every(l=>sole(l)>=-.005))
    const distances=r.limbs.map(({upper,lower},j)=>{
      assert.equal(upper.getLocalScale().y,1)
      assert.equal(lower.getLocalScale().y,1)
      return lower.getWorldTransform().transformPoint(handOffset(j?-1:1)).distance(target)
    })
    if(m.catchPose){
      catches++
      if(Math.max(...distances)<m.pitch.radius)both++
      assert.ok(held.distance(target)<.033)
    }
    if(Math.min(...distances)<m.pitch.radius)reached++
    if(Math.max(...distances)<m.pitch.radius)dual++
    assert.ok(Math.hypot(r.entity.getPosition().x-p.x,r.entity.getPosition().z-p.z)<.30)
    stops++
  }
  console.log({stops,reached,dual,catches,both})
  assert.equal(stops,100)
  assert.ok(reached>=90&&dual>=90)
  assert.ok(both>=.9*catches)
})

test('appel, relances et garde symétrique',()=>{
  assert.ok(splitStep(0)>0)
  assert.equal(splitStep(.15),0)
  assert.equal(distribution(.2,.25,11),'volée')
  assert.equal(distribution(.4,1.1,6),'roulé')
  assert.equal(distribution(1,1,8),'latéral')
  assert.equal(distribution(5.5,.98,14),'épaule')
  const m=new Match()
  for(const id of [2,5]){
    const p=m.players[id],r=model(id)
    const f=keeperFrame(m,p,0)
    assert.equal(f.action,'garde')
    pose(m,p,r,0)
    const xr=r.limbs.map(l=>l.shin.getWorldTransform().transformPoint(new Vec3(0,-.437,.19)))
    assert.ok(Math.abs(xr[0].distance(xr[1])-.364)<.005)
    assert.ok(Math.abs(xr[0].y)<.006&&Math.abs(xr[1].y)<.006)
    assert.ok(!poseKeeper(r,Object.assign(m,{roaming:true,awayRoaming:true}),p,1,new Vec3()))
    m.roaming=m.awayRoaming=false
  }
})

test('pas chassés sur la semelle du GLB à 60 Hz',()=>{
  const m=new Match(),p=m.players[2],r=model(2)
  const previous=[null,null]
  let contacts=0,slip=0,excess=0,lowest=1,highest=-1
  p.vz=2
  const toe=new Vec3(0,-.437,.19)
  for(let k=0;k<120;k++){
    p.z=k/30
    pose(m,p,r,k/60)
    for(const [j,l] of r.limbs.entries()){
      const point=l.shin.getWorldTransform().transformPoint(toe)
      if(shuffle(p.z,j?-1:1,false).planted){
        lowest=Math.min(lowest,point.y);highest=Math.max(highest,point.y)
        if(previous[j]){
          const speed=point.distance(previous[j])*60
          contacts++;slip+=speed
          if(speed>.2)excess++
        }
        previous[j]=point
      }else previous[j]=null
    }
  }
  console.log({contacts,slip:slip/contacts,excess,lowest,highest})
  assert.ok(contacts>=75)
  assert.ok(slip/contacts<.02)
  assert.ok(excess/contacts<.05)
  assert.ok(lowest>=-.005&&highest<=.01)
})

function sole(l){
  return Math.min(...[[.461,-.108],[.47,-.099],[.47163,-.08842],[.47412,-.05829],[.47496,-.01319],
    [.475,.04],[.47438,.09319],[.46775,.13829],[.45387,.16842],[.446,.179],[.437,.19]].map(
      ([y,z])=>l.shin.getWorldTransform().transformPoint(new Vec3(0,-y,z)).y))
}

test('100 départs de tir en jeu et sur pénalty, les deux chaussures quittent le sol',()=>{
  let jumps=0
  for(let i=0;i<100;i++){
    const m=new Match({rule:i%2?'timed':'sunday',difficulty:i%3,control:'team',classicPenalties:true,seed:10+i})
    const p=m.players[5],r=model(5)
    if(i%4===0)assert.ok(m.startShootoutForTesting())
    else assert.ok(m.placeForTraining(0,8+i%7,Math.sin(i)*2))
    const launch={...tick,x:Math.sin(i),z:Math.cos(i),shoot:true,boost:i%3===0}
    m.update(1/120,launch)
    assert.ok(m.events.includes('kick'))
    const frame=keeperFrame(m,p,0)
    assert.equal(frame.action,'appel')
    pose(m,p,r,0)
    if(r.limbs.every(l=>sole(l)>0))jumps++
    for(let k=1;k<=30;k++){
      m.update(1/60,tick)
      if(m.phase!=='play'||m.restartKind||m.keeperRoaming(p.id)||m.owner===p.id&&!m.catchPose||p.kick>0)break
      pose(m,p,r,k/60)
      for(const l of r.limbs){
        assert.ok(sole(l)>=-.005,'semelle sous le sol pendant la parade '+i+' · '+k+' · '+sole(l))
        assert.ok(l.shin.getPosition().y>0)
      }
    }
  }
  assert.equal(jumps,100)
})
