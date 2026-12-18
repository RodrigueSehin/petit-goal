import {test} from 'node:test'
import assert from 'node:assert/strict'
import {GraphNode,Mat4,Vec3} from 'playcanvas'
import {eyelids,expression,attention,gaze} from '../src/expression.ts'
import {sample} from '../scripts/skin-sample.mjs'

test('Expression • huit visages, transitions amorties et 30 secondes au repos à 60 Hz',()=>{
 let still=0
 for(let id=0;id<8;id++){
  const {morph,values}=sample(id).mesh('Skin')
  const names=morph.morph.targets.map(t=>t.name)
  for(const k of ['Smile','Focus','Effort','Frown','Surprise','Blink_L','Blink_R','BrowUp_L','BrowUp_R'])assert.ok(names.includes(k))
  assert.ok(!names.some(k=>k.startsWith('viseme')))
  const update=expression(morph,id)
  let last=0
  const previous=values.slice()
  for(let i=0;i<1800;i++){
   update(i/60,0,0)
   if(values.some((v,j)=>Math.abs(v-previous[j])>.025)){
    last=i
    previous.set(values)
   }
   still=Math.max(still,i-last)
  }
  update(30,0,0,0,false,true)
  const start=values[names.indexOf('Surprise')]
  assert.ok(start>0&&start<.3)
  for(let i=1;i<=20;i++)update(30+i/60,0,0,0,false,true)
  assert.ok(values[names.indexOf('Surprise')]>.8)
 }
 assert.ok(still<120)
 console.log('Durée maximale avant variation de 0,025 sur une clé faciale',still/60,'s')
})

test('Paupières • fréquence, fermeture et double battement sur 44 séquences de 60 secondes',()=>{
 const counts=[]
 let pairs=0
 for(let id=0;id<44;id++){
  const close=eyelids(id)
  let down=false,cycles=0,last=-100,full=0
  for(let i=0;i<7200;i++){
   const weight=close(i/120)
   assert.ok(weight>=0&&weight<=1)
   if(weight>.25&&!down){
    cycles++
    if(i-last<36)pairs++
    last=i
   }
   full=Math.max(full,weight)
   if(weight<=.25&&down){assert.ok(full>.94);full=0}
   down=weight>.25
  }
  counts.push(cycles)
  assert.ok(cycles>=5&&cycles<=15)
 }
 assert.ok(pairs>0)
 console.log('Clignements par minute',Math.min(...counts),Math.max(...counts),'paires',pairs)
})

test('Regard • sphères articulées, fixation, reflet mobile et poursuite de tête amortie',()=>{
 const look=attention()
 assert.equal(look(1/60,0,.39,1,true),0)
 const first=look(1/60,0,1,0,false)
 assert.ok(first>0&&first<12)
 let last=0
 for(let i=0;i<90;i++)last=look(1/60,0,1,0,false)
 assert.ok(last>66&&last<=67)
 for(let id=0;id<8;id++){
  const r=sample(id),skin=r.mesh('Skin')
  const sun=new GraphNode(),track=gaze(r.entity,r.head,id)
  const object={x:3,y:0,z:1}
  track(1,sun,object);r.update()
  const local=new Mat4().invert(r.head.getWorldTransform())
  for(const s of ['L','R']){
   const eye=r.get('Eye'+s)
   assert.ok(eye.getLocalEulerAngles().y>7)
   const ring=skin.loops['equateur'+s]
   assert.equal(ring.length,24)
   for(const i of ring){
    const d=local.transformPoint(skin.point(i)).distance(eye.getLocalPosition())
    assert.ok(Math.abs(d-.074)<.0002)
   }
  }
  const initial=r.get('LightL').getLocalEulerAngles().y
  sun.setEulerAngles(0,0,90)
  track(1,sun,object)
  assert.ok(Math.abs(initial-r.get('LightL').getLocalEulerAngles().y)>4)
  track(1.36,sun,{...object,x:-3})
  assert.ok(r.get('EyeL').getLocalEulerAngles().y< -7)
 }
})

test('Profil • l’iris proche garde sa surface et l’autre orbite reste derrière le nez',()=>{
 let minimum=1
 for(let id=0;id<8;id++){
  const r=sample(id),sun=new GraphNode(),track=gaze(r.entity,r.head,id)
  const local=new Mat4().invert(r.head.getWorldTransform())
  const origin=r.head.getPosition()
  for(const sign of [-1,1]){
   const near=r.get(sign===1?'EyeL':'EyeR'),far=r.get(sign===1?'EyeR':'EyeL')
   track(1+sign,sun,{x:-3*sign,y:0,z:1})
   const natural=near.getRotation().clone()
   for(let deg=0;deg<=90;deg+=3){
    const theta=sign*deg*Math.PI/180
    const camera=origin.clone().add(new Vec3(3.65*Math.sin(theta),.15,3.65*Math.cos(theta)))
    track.project(camera)
    // Aire projetée du disque pupillaire par rapport à la vue de face.
    const facing=-near.forward.dot(camera.sub(near.getPosition()).normalize())
    minimum=Math.min(minimum,facing)
    const depth=local.transformPoint(far.getPosition()).z+.074+.0035
    assert.ok(depth<.2)
   }
   track.project()
   assert.ok(Math.abs(natural.dot(near.getRotation()))>.9999)
  }
 }
 console.log('Projection minimale de l’axe des pupilles',minimum)
 assert.ok(minimum>.42)
})
