import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {GraphNode,Vec3} from 'playcanvas'
import {Match} from '../src/match.ts'
import {penaltyClip,poseKeeper} from '../src/keeperPose.ts'
import {handOffset} from '../src/throw.ts'
import {BALL_RADIUS,autoShot,keeperAt} from '../src/shootout/physics.ts'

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

function contact(m,rig){
  const s=m.spot,keeper=m.players[s.keeper],target=new Vec3(m.ball.x,m.ball.y,m.ball.z)
  const before=JSON.stringify(m)
  assert.equal(poseKeeper(rig,m,keeper,s.tick/120,new Vec3(),.72),true)
  assert.equal(JSON.stringify(m),before)
  const gaps=rig.limbs.map(({upper,lower},j)=>{
    assert.equal(upper.getLocalScale().y,1)
    assert.equal(lower.getLocalScale().y,1)
    const palm=lower.getWorldTransform().transformPoint(handOffset(j?-1:1))
    return Math.abs(palm.distance(target)-BALL_RADIUS)
  })
  return Math.min(...gaps)
}
test('P13 — 500 arrêts, paume du squelette distribué à moins de 5 cm de la surface du ballon',()=>{
  let seed=709
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const rig=[model(5),model(2)],gaps=[],byPart={}
  for(let i=0;i<12000&&gaps.length<500;i++){
    const side=i%2
    const m=new Match({difficulty:1,control:'team',rule:i%3?'timed':'sunday',seed:Math.floor(rng()*2**32),duo:'versus'})
    const shot=autoShot(1,.6+.4*rng(),rng)
    const dive={u:Math.abs(shot.u)<.33?0:Math.sign(shot.u),v:Math.round(shot.v*2-1)}
    m.penalty(side)
    const s=m.spot
    let gap
    for(let j=0;j<300&&!s.result;j++){
      const attack=j===0?{...tick,shot}:tick
      const guard=s.tick===s.strike-11?{...tick,dive}:tick
      m.update(1/120,side?guard:attack,side?attack:guard)
      if(s.tick===s.contact?.tick)gap=contact(m,rig[side])
    }
    if(s.result!=='save')continue
    const part=s.contact.part
    byPart[part]=Math.max(byPart[part]||0,gap)
    gaps.push(gap)
  }
  console.log('P13 GLB',gaps.length,'arrêts. Maxima par collision',byPart)
  assert.equal(gaps.length,500)
  assert.ok(Math.max(...gaps)<.05)
})

test('Neuf directions de plongeon, glissade, relevé et célébration',()=>{
  const m=new Match({difficulty:1,rule:'timed',control:'team',seed:52})
  m.penalty(0)
  const s=m.spot,r=model(5)
  const poses=new Set()
  let low=0
  for(const u of [-1,0,1])for(const v of [-1,0,1]){
    s.result=null;s.contact=null
    s.dive={u,v,tick:120}
    s.strike=125
    for(let i=0;i<240;i++){
      s.tick=120+i
      const p=keeperAt(s,m.pitch)
      m.players[s.keeper].z=p.hip.z
      poseKeeper(r,m,m.players[s.keeper],i/120,new Vec3())
      if(i===42)poses.add([r.body,r.limbs[0].lower,r.limbs[1].lower].map(n=>n.getPosition().toString()).join())
      for(const {shin} of r.limbs)for(const [down,z] of [[.461,-.108],[.475,.04],[.437,.19]]){
        const pt=shin.getWorldTransform().transformPoint(new Vec3(0,-down,z))
        low=Math.min(low,pt.y)
      }
      if(i===90){
        s.result='save'
        s.contact={tick:160,x:20.3,y:.83,z:.97,kind:'parry',hand:'right',part:'right'}
      }
    }
    assert.equal(penaltyClip(s).action,'poing')
  }
  console.log('Semelle minimale en plongeon',low)
  assert.equal(poses.size,9)
  assert.ok(low>-.005)
})
