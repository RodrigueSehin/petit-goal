import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../src/match.ts'
import {Charge} from '../src/charge.ts'
import {skills} from '../src/gestes.ts'
import {trigger,secondTrigger} from '../src/controls.ts'
import {device} from './fixtures/inputs.mjs'

const make=(seed=1)=>{
  const m=new Match({seed,rule:'timed',control:'team',difficulty:1})
  Object.assign(m.players[3],{x:.96,z:0,think:1})
  return m
}
export function stroke(io,device,kind){
  const [x,z]=kind==='cut'?[-1,0]:kind==='step'?[0,1]:[1,0]
  if(device==='keyboard'){
    io.key('KeyE')
    io.key(x===1?'ArrowRight':x===-1?'ArrowLeft':'ArrowDown')
    if(kind==='spin'){io.key('ArrowRight',false);io.key('ArrowDown')}
    io.key('KeyE',false)
  }else if(device==='pad'){
    io.pad.axes=[0,0,x,z];io.read()
    if(kind==='spin'){
      io.pad.axes=[0,0,0,1];io.read()
      io.pad.axes=[0,0,-1,0];io.read()
    }
    io.pad.axes=[0,0,0,0]
  }else{
    io.touch('gesture')
    io.move(x*50,z*50)
    if(kind==='spin')io.move(0,50)
    io.lift(kind==='spin'?-50:x*50,z*50)
  }
  return io.read()
}
for(const source of ['keyboard','pad','touch'])for(const kind of skills){
  test(source+' · '+kind,()=>{
    const m=make(),io=device(m),charge=new Charge()
    if(kind==='fake'){
      if(source==='pad')io.pad.buttons[1].pressed=true
      else if(source==='keyboard')io.key('KeyK')
      else io.touch('shoot')
      m.update(1/120,charge.apply(m,io.read(),1/120))
      if(source==='pad')io.pad.buttons[0].pressed=true
      else if(source==='keyboard')io.key('KeyJ')
      else io.touch('pass',0,0,'pointerdown',2)
      m.update(1/120,charge.apply(m,io.read(80),1/120))
    }else m.update(1/120,stroke(io,source,kind))
    assert.equal(m.trick?.kind,kind)
    assert.equal(m.events.includes('pass')||m.events.includes('kick'),false)
    while(m.trick){
      m.update(1/120)
      if(m.trick)assert.ok(Math.hypot(m.ball.x-m.players[0].x,m.ball.z-m.players[0].z)<.78)
    }
    io.end()
  })
}
test('Une seule action par touche et une seconde entre gestes',()=>{
  const keys=[...Object.keys(trigger),...Object.keys(secondTrigger),'KeyE','KeyY','KeyZ','KeyQ','KeyS','KeyD']
  assert.equal(keys.length,new Set(keys).size)
  const m=make()
  const step={x:0,z:0,gesture:'cut'}
  m.update(1/120,step)
  for(let i=1;i<120;i++){m.update(1/120,step);assert.ok(!m.events.includes('trick'))}
  m.update(1/120,step);assert.ok(m.events.includes('trick'))
})
test('Bien placé contre le porteur, 1 000 essais à graine fixée',t=>{
  let n=0
  for(let seed=0;seed<1000;seed++){
    const m=make(17171*seed)
    m.update(1/120,{x:0,z:0,gesture:skills[seed%skills.length]})
    if(m.trick.won){n++;assert.ok(m.players[3].recovery>=.30&&m.players[3].recovery<=.5)}
  }
  t.diagnostic(n+' réussites')
  assert.ok(n>=500&&n<=800)
})

import {readFileSync} from 'node:fs'
import {GraphNode,Vec3} from 'playcanvas'
import {trickPose} from '../src/trickPose.ts'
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

test('Squelette GLB · au moins un appui et une chaussure à moins de 60 cm de la balle',t=>{
  let max=0,low=0,above=0
  for(const kind of skills){
    const r=model(0),g=make()
    g.update(1/120,{x:0,z:0,gesture:kind})
    while(g.trick){
      r.body.setLocalEulerAngles(5,0,0)
      trickPose(r,g.players[0],g.trick)
      let nearest=Infinity,foot=Infinity
      for(const {shin} of r.limbs){
        for(const [y,z] of [[-.461,-.108],[-.475,.04],[-.437,.19]]){
          const point=shin.getWorldTransform().transformPoint(new Vec3(0,y,z))
          foot=Math.min(foot,point.y)
          nearest=Math.min(nearest,Math.hypot(point.x-g.ball.x,point.z-g.ball.z,point.y-g.ball.y))
        }
      }
      above=Math.max(above,foot);low=Math.min(low,foot);max=Math.max(max,nearest)
      g.update(1/120)
    }
  }
  t.diagnostic(JSON.stringify({max,low,above}))
  assert.ok(max<.6)
  assert.ok(low>-.012&&above<.018)
})
