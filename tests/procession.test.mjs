import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../src/match.ts'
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
