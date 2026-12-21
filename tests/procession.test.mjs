import test from 'node:test'
import assert from 'node:assert/strict'
import * as pc from 'playcanvas'
import {Match} from '../src/match.ts'
import {createArrival} from '../src/cup/arrival.ts'
import {image} from './fixtures/parite.mjs'
import {joueur} from './fixtures/vivant.mjs'
import {lineupAt,shotAt,walkers} from '../src/cup/entrance.ts'
import {processionPose} from '../src/cup/procession.ts'

// Même ordre que la scène, avec les semelles et le squelette du modèle livré.
function acteur(id){
 const r=joueur(id)
 r.locks=()=>{}
 r.cloth=(p,dt,phase,playing,free)=>{
  for(const l of r.feet)l.lock.place(l.shin,l.foot,l.toe,p,dt,free,false,()=>0)
 }
 return r
}
function incarner(r,id,p,dt,libre,virage,regard,etat,coupure){
 r.contexte.vitesse={x:p.vx,z:p.vz}
 r.contexte.coupure=coupure
 r.finir(dt,libre,etat)
}

test('Les deux pieds de départ suivent les trois marches et le seuil du car',()=>{
 for(const id of [0,1]){
  const r=acteur(id)
  for(let f=0;f<=48;f++){
   const t=f/60,door=-.8+1.5*t
   r.entity.setPosition(0,0,door)
   r.contexte.horloge=t
   processionPose(r,id,t,1/60,{distance:door+.8,speed:1.5,door,cut:f===0},incarner)
   const n=door<-.74?0:door<-.35?1:door<.04?2:3
   const {lock}=r.feet[(n+id+1)%2]
   assert.ok(Math.abs(lock.height-[.70,.49,.28,0][n])<.008,`hauteur à ${door} m`)
   assert.ok(Math.abs(lock.avant.z-[-.87,-.48,-.09,.36][n])<.025,`appui à ${door} m`)
   assert.ok(r.wrists.every(w=>Math.abs(w.getPosition().x)<.55))
   assert.ok(r.head.getPosition().y<2.48)
  }
 }
})

test('Les huit joueurs s’immobilisent et saluent sans faire glisser les pieds',()=>{
 for(const side of [0,1])for(let rank=0;rank<4;rank++){
  const trajet=t=>walkers(shotAt('final',t,false),true,side,rank)
  const r=acteur(trajet(lineupAt).id)
  let appuis,haut=0
  for(let f=0;f<=180;f++){
   const t=lineupAt+f/30,walk=trajet(t),{x,z,yaw,id}=walk
   r.entity.setPosition(x,0,z)
   r.entity.setEulerAngles(0,yaw*180/Math.PI,0)
   r.contexte.horloge=t
   const compteur=r.corps.image
   processionPose(r,id,t,1/30,{...walk,cut:f===0},incarner)
   assert.equal(r.corps.image,compteur+1)
   assert.equal(r.corps.jeu,false)
   assert.ok(r.feet.every(l=>l.lock.height>=0))
   if(t<12.4)continue
   haut=Math.max(haut,r.wrists[side].getPosition().y)
   appuis??=r.feet.map(l=>l.foot.getPosition().clone())
   r.feet.forEach((l,i)=>assert.ok(l.foot.getPosition().distance(appuis[i])<.001))
  }
  assert.equal(haut>1.55,rank===1||rank===3)
 }
})

test('Passer pendant la descente ou un salut redonne la pose du coup d’envoi',()=>{
 const m=new Match({difficulty:1,rule:'timed',seed:12,control:'team',cupRound:0})
 for(const [t,rank] of [[2.65,0],[4.56,0],[10.7,1]]){
  const walk=walkers(shotAt('opening',t,false),false,0,rank)
  const {x,z,yaw,id}=walk,r=acteur(id),temoin=acteur(id)
  r.entity.setPosition(x,0,z)
  r.entity.setEulerAngles(0,yaw*180/Math.PI,0)
  r.contexte.horloge=t
  processionPose(r,id,t,1/60,{...walk,cut:true},incarner)
  for(const a of [r,temoin]){
   a.contexte.auto=true
   image(a,m,id,1/60,t,true)
  }
  for(const os of ['Head','HandL','HandR','FootL','FootR']){
   assert.ok(r.get(os).getPosition().distance(temoin.get(os).getPosition())<.001,`${os} à ${t} s`)
  }
 }
})

test('Ouverture et finale • six puis huit joueurs sortent du car et récupèrent chacun leur ombre',()=>{
 const canvas={width:1280,height:720}
 const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
 const cam=new pc.Entity(),sun=new pc.Entity(),ball=new pc.Entity()
 const trophy={root:new pc.Entity(),ready:true,breeze:{setValue(){}}}
 for(const node of [cam,sun,ball,trophy.root])app.root.addChild(node)
 cam.addComponent('camera')
 const rigs=Array.from({length:8},(_,id)=>{
  const r=acteur(id)
  r.lod=()=>{}
  r.gaze=()=>0
  app.root.addChild(r.entity)
  return r
 })
 const shadows=rigs.map(()=>{const e=new pc.Entity();app.root.addChild(e);return e})
 const called=[]
 function pose(r,id,...args){called.push(id);incarner(r,id,...args)}
 try{
  for(const stage of ['opening','final'])for(const rule of ['mini','timed']){
   const prize=stage==='final'?trophy:undefined
   const scene=createArrival(app,cam,sun,rigs,shadows,ball,pose,prize,rule)
   const expected=rule==='mini'?[0,1,2,3,4,5]:[0,1,6,2,3,4,7,5]
   for(const [width,height] of [[1280,720],[390,844]]){
    globalThis.innerWidth=width
    globalThis.innerHeight=height
    for(const t of [1,3.14,6.3,7.95,stage==='final'?12.65:10.65]){
     called.length=0
     for(const r of rigs)r.contexte.horloge=t
     scene.pose(shotAt(stage,t,false),true,1/60,false)
     const visible=t===1?[]:t===3.14?[0,3]:expected
     assert.deepEqual(called,visible)
     for(const {id,entity} of rigs){
      assert.equal(entity.enabled,visible.includes(id))
      assert.equal(shadows[id].enabled,visible.includes(id)&&!(t===3.14&&id===3))
      if(shadows[id].enabled){
       const p=entity.getPosition(),q=shadows[id].getPosition()
       assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.001)
      }
     }
     if(prize)assert.equal(prize.root.enabled,t>=lineupAt)
    }
   }
   scene.destroy()
   assert.equal(app.root.findByName('Avant-match'),null)
  }
 }finally{
  app.destroy()
  delete globalThis.innerWidth
  delete globalThis.innerHeight
 }
})
