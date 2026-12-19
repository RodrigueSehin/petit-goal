// Banc de parité du squelette 0.10. Le même code de pose est joué sur deux
// squelettes : celui d'avant (tests/fixtures/squelette-0.9.json, extrait de
// `git show 2075ba7:public/models/motion.glb`) et celui du modèle distribué,
// passé par la couche corps. Les os communs doivent avoir la même matrice monde.
import {GraphNode,Quat,Vec3} from 'playcanvas'
import {readFileSync} from 'node:fs'
import {sample,gltf} from '../../scripts/skin-sample.mjs'
import {authoredClip,armEase,poserBras} from '../../src/locomotion.ts'
import {attention} from '../../src/expression.ts'
import {stridePose,placeShoe} from '../../src/stride.ts'
import {strikePose,displayContact} from '../../src/strike.ts'
import {throwPose,throwFeet,grip} from '../../src/throw.ts'
import {duelPose} from '../../src/duels.ts'
import {poseKeeper} from '../../src/keeperPose.ts'
import {signaturePose} from '../../src/specials/gesture.ts'
import {trickPose} from '../../src/trickPose.ts'
import {Contact,solePoint} from '../../src/sole.ts'

const fixture=JSON.parse(readFileSync(new URL('./squelette-0.9.json',import.meta.url)))
export const anciens=fixture.bones[0].map(b=>b.n.replace(/^P\d_/,''))
const clips=[0,1,2,3,4].map(authoredClip)
const speeds=[0,1.35,3.1,4.35,5.8]
const follow=(v,t,s)=>v+(t-v)*s
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const pos=new Vec3()

// Points de la semelle, communs aux deux squelettes (le maillage n'a pas changé).
function soles(id){
 const mesh=sample(id).mesh('Surface')
 return ['L','R'].map((s,k)=>{
  const points=[]
  for(let n=0;n<mesh.points.length;n+=3){
   const [x,y,z]=mesh.points.subarray(n,n+3)
   if(y>=.082||(x<0)!==!!k)continue
   const b=4*n/3+1,tip=gltf.nodes[gltf.skins[id].joints[mesh.bones[b]]].name==='Toe'+s
   points.push(solePoint(x,y,z,tip?mesh.weights[b]/255:0,k?-1:1))
  }
  return points
 })
}
function habiller(id,entity,get,corps){
 const limbs=['L','R'].map(s=>({leg:get('Thigh'+s),shin:get('Shin'+s),upper:get('Arm'+s),lower:get('Forearm'+s)}))
 const wrists=['L','R'].map(s=>get('Hand'+s))
 const feet=soles(id).map((points,k)=>({lock:new Contact(points),shin:limbs[k].shin,foot:get('Foot'+'LR'[k]),toe:get('Toe'+'LR'[k])}))
 const r={id,entity,get,corps,body:get('Body'),head:get('Head'),hair:get('Hair'),limbs,wrists,feet,
  stride:id*2,run:0,angle:0,look:attention(),mood(){},grip(){}}
 r.graph=graphe(r)
 return r
}
/** Squelette d'avant la 0.10, avec son suivi de nuque et sa remise à zéro du buste. */
export function ancien(id){
 const nodes=new Map(),entity=new GraphNode('P'+id)
 for(const b of fixture.bones[id]){
  const n=new GraphNode(b.n)
  n.setLocalPosition(...b.t)
  if(b.s)n.setLocalScale(...b.s)
  nodes.set(b.n.replace(/^P\d_/,''),n)
  ;(b.p?nodes.get(b.p.replace(/^P\d_/,'')):entity).addChild(n)
 }
 const r=habiller(id,entity,k=>nodes.get(k),null)
 const neck=nodes.get('Neck'),spine=nodes.get('Spine'),chest=nodes.get('Chest')
 let suivi=0,tour=0
 // Copie de src/neck.ts et de la ligne de src/fabric.ts au commit 2075ba7.
 r.finir=(dt,libre)=>{
  if(!libre)chest.setLocalEulerAngles(0,0,0)
  const {x,y,z}=r.head.getLocalEulerAngles()
  const goal=Math.max(-70,Math.min(70,y)),reset=dt<=0||dt>.15
  suivi+=(goal-suivi)*(reset?1:1-Math.exp(-dt/.062))
  tour+=(suivi-tour)*(reset?1:1-Math.exp(-dt/.091))
  neck.setLocalEulerAngles(.3*x,suivi*.34,.31*z)
  spine.setLocalEulerAngles(0,tour*.081,0)
 }
 r.debut=()=>{}
 return r
}
/** Squelette distribué, avec la couche corps. */
export function nouveau(id){
 const s=sample(id)
 // La parité se mesure étages coupés : la couche rend alors la pose d'avant la 0.10.
 s.corps.reglages.etages=false
 const r=habiller(id,s.entity,s.get,s.corps)
 // La parité se mesure étages au repos : le corps du gardien a son propre banc (tests/gardien.test.mjs).
 s.corps.memoire.gardien.actif=false
 r.echantillon=s
 r.debut=()=>s.corps.reprendre()
 r.finir=(dt,libre,etat)=>s.corps.appliquer(dt,{id,horloge:0,vitesse:{x:0,z:0},allure:r.run,phase:r.stride,virage:0,cap:r.angle,regard:null,libre,etat})
 return r
}
// Les cinq allures mélangées selon la vitesse, comme le graphe du jeu.
function graphe(r){
 const pistes=clips[0].curves.map(c=>c.paths[0].entityPath.at(-1))
 const os=pistes.map(n=>r.get(n)),avant=os.map(()=>new Quat()),a=new Quat(),b=new Quat()
 const sorties=os.map(()=>new Quat())
 let pace=0,derniere=-2
 return (v,phase,dt,turn)=>{
  // Étages actifs : le mélange des bras du jeu courant (poserBras). Étages coupés ou ancien squelette : celui d'avant.
  const vivant=!!r.corps?.reglages.etages,image=r.corps?.image??0,suite=image===derniere+1||image===derniere
  derniere=image
  pace+=(v-pace)*(1-Math.exp(-18*dt))
  const s=clamp(pace,0,5.8)
  let k=0
  while(k<3&&s>speeds[k+1])k++
  const u=clamp((s-speeds[k])/(speeds[k+1]-speeds[k]),0,1)
  const t=((phase%1)+1)%1*60,f=Math.floor(t),g=t-f
  const ease=armEase(dt,turn)
  for(const [j,nom] of pistes.entries()){
   const lire=(clip,out)=>{
    const d=clip.outputs[clip.curves[j].output].data
    out.set(d[4*f],d[4*f+1],d[4*f+2],d[4*f+3])
    return out.slerp(out,b.set(d[4*f+4],d[4*f+5],d[4*f+6],d[4*f+7]),g)
   }
   lire(clips[k],a)
   const q=new Quat().slerp(a,lire(clips[k+1],new Quat()),u)
   if(nom==='Chest'){
    if(r.corps)r.corps.demande.buste.copy(q);else os[j].setLocalRotation(q)
    continue
   }
   if(/^(Arm|Forearm)/.test(nom)){
    if(vivant)q.copy(poserBras(sorties[j],avant[j].copy(os[j].getLocalRotation()),q,dt,turn,suite))
    else q.slerp(avant[j].copy(os[j].getLocalRotation()),q,ease)
   }
   os[j].setLocalRotation(q)
  }
 }
}

export const heldBall=new Vec3()
/** Une image du joueur `i`, d'après la boucle de src/scene.ts (jeu courant). */
export function image(r,m,i,dt,clock,first,strain=0){
 const p=m.players[i],b=m.ball,v=Math.hypot(p.vx,p.vz)
 r.debut()
 const holdId=m.restartKind==='throw'?m.restartPlayer:-1
 r.run=first?0:follow(r.run,Math.min(1,v/4.65),Math.min(1,dt*14))
 const hold=holdId===i,toss=m.thrower===i?m.throwTime/.34:0
 const caught=m.owner===i?m.catchPose:0
 const keep=m.isKeeper(i)&&!m.keeperRoaming(i)&&!hold&&m.owner!==i&&m.restartPlayer!==i&&p.kick<=0
 const run=keep||hold?0:r.run
 r.stride+=dt*(5+v*1.77)
 const stride=Math.sin(r.stride)*run
 const turn=Math.atan2(p.fx,p.fz)-r.angle
 r.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*(first?1:Math.min(1,dt*16))
 const strike=p.kick>0?Math.sin(p.kick/.32*Math.PI):0
 const bend=clamp(p.lunge*9,0,1)
 const breath=Math.sin(clock*2.65+i)
 const stance=keep?1:hold?0:.32+.14*breath
 const pose=hold||toss>0?throwPose(m.throwWindup,toss,breath):null
 const dive=keep?m.keeperDive(i):0
 const reach=dive*(p.team===0?-1:1)
 const lift=hold&&pose?-pose.crouch:-.105*stance-.07*bend-.063*stride*stride+.028*run
 r.entity.setLocalPosition(p.x,lift-.065*Math.abs(reach),p.z)
 if(hold)r.angle=Math.atan2(p.fx,p.fz)
 const heading=r.angle
 r.entity.setLocalEulerAngles(0,heading*180/Math.PI,0)
 const tilt=pose?pose.tilt:5+run*14+13*bend+9*stance+8*strain
 const bank=keep?-37*reach-p.vz*(p.team===0?-1:1)*1.15:4*stride-8*strike+Math.sin(turn)*run*8
 r.body.setLocalEulerAngles(tilt,9*stride-11*strain+16*strike,bank)
 if(caught)r.entity.getWorldTransform().transformPoint(pos.set(0,1.18+.02*breath,.407),heldBall)
 if(hold&&pose)r.entity.getWorldTransform().transformPoint(pos.set(0,pose.height,pose.depth),heldBall)
 r.head.setLocalEulerAngles(hold?-tilt-7:-tilt*.58+1.8*breath,-6*stride,-bank*.58)
 r.limbs.forEach(({leg,shin,upper,lower},k)=>{
  const side=k===0?1:-1,step=stride*side
  const knee=run*Math.max(0,Math.cos(r.stride)*side)
  const volley=k===1?strike*64+45*bend-33*strain:-9*strike
  const flex=7+stance*38
  let thigh=-tilt-flex*.51+step*40-9*run-20*knee-volley
  let calf=flex+57*knee+11*run+11*strike+strain*(k?41:0)
  let arm=-2-43*step-7*run,elbow=-24-43*run-11*breath
  let spread=4+run*8+strike*37+strain*23
  if(keep){
   const moving=Math.min(1,Math.abs(p.vz)*.32),shuffling=moving*Math.sin(15*clock)
   thigh+=shuffling*side*12
   calf+=Math.max(0,side*shuffling)*12
   arm=-26+5*breath-14*moving
   spread=32+moving*18+Math.abs(reach)*43
   elbow=-31+17*Math.abs(reach)
  }
  if(toss>0){
   const u=1-toss
   arm=-22-105*toss;elbow=-18+8*Math.sin(Math.PI*u);spread=-6+13*u
   thigh=-tilt-7+side*9;calf=15
  }
  leg.setLocalEulerAngles(Math.max(-96,thigh),-side*4,side*(keep?16:6)-bank*.63)
  shin.setLocalEulerAngles(calf,0,0)
  upper.setLocalPosition(side*.205,.404+(hold?.045:.045*toss),0)
  if(hold&&pose){
   throwFeet(r.body,r.limbs[k],side,pose.crouch)
   grip(upper,lower,side,heldBall,r.entity.getRotation())
  }else{
   upper.setLocalScale(1,1,1);lower.setLocalScale(1,1,1)
   upper.setLocalEulerAngles(arm,-side*7,side*spread)
   lower.setLocalEulerAngles(elbow,side*8,0)
   if(toss>.42&&pose){
    const endA=upper.getLocalRotation().clone(),endB=lower.getLocalRotation().clone()
    const target=r.entity.getWorldTransform().transformPoint(pos.set(0,pose.height,pose.depth))
    grip(upper,lower,side,target,r.entity.getRotation())
    const w=(1-toss)/.58
    for(const [bone,rotation] of [[upper,endA],[lower,endB]]){
     bone.setLocalRotation(new Quat().slerp(bone.getLocalRotation(),rotation,w))
     bone.setLocalScale(1,follow(bone.getLocalScale().y,1,w),1)
    }
   }
  }
 })
 const dueling=!hold&&!caught&&duelPose(r,p,b)
 if(dueling&&p.slide){
  const contact=Math.min(1,(1-p.slide)*8,p.slide*3.6)
  r.head.rotateLocal(26*contact,0,-(p.tackleFoot??0)*10*contact)
 }
 const guarding=!dueling&&m.isKeeper(i)&&!hold&&toss<=0&&(keep||caught>0||p.kick>0)&&poseKeeper(r,m,p,clock,heldBall)
 const libre=!guarding&&!dueling&&!keep&&!caught&&!hold&&toss<=0&&p.lunge<=0
 if(libre){
  stridePose(r,p,turn,clock,dt,m.owner===i,undefined,m.owner===i?b:undefined,m.dribblePhase)
  r.graph(v,r.stride/(2*Math.PI),dt,turn)
  strikePose(r,i,p.kick,strain,false,run,b,dt,true)
  if(m.owner===-1&&m.lastKicker===i&&p.kick>.22)displayContact(r,b,p.kick,dt)
 }
 if(!hold&&!toss){
  const yaw=r.look(dt,heading,b.x-p.x,b.z-p.z,first)
  r.head.rotateLocal(0,yaw*(i===m.owner?.12:.63),0)
 }
 if(dueling||keep||caught||hold||toss>0)for(const wrist of r.wrists)wrist.setLocalEulerAngles(0,0,0)
 signaturePose(r,m,i,strain)
 if(m.contactMove?.id===i){
  const u=clamp((m.contactMove.until-m.playTick)/32,0,1),near=m.contactMove.style
  if(near==='head'){
   r.head.rotateLocal(27*u,-11*u,0);r.body.rotateLocal(12*u,0,0)
   for(const [j,l] of r.limbs.entries())placeShoe(r.body,l,.91+r.entity.getPosition().y,(j?-1:1)*.17,.08,0)
  }
 }
 if(m.trick&&i===m.trick.actor)trickPose(r,p,m.trick)
 const free=!dueling&&!keep&&!caught&&!hold&&!p.kick&&!p.lunge
 const etat={hold,toss:toss>0,caught:caught>0,keep,guarding:!!guarding,dueling:!!dueling,kick:p.kick>0,
  lunge:p.lunge>0,slide:!!p.slide,dive:Math.abs(dive)>.05,trick:!!m.trick&&i===m.trick.actor,run:libre&&v>1}
 // Contexte du jeu pour un personnage posé étages actifs (tests/fixtures/vivant.mjs) qui le demande.
 if(r.contexte?.auto){r.contexte.vitesse={x:p.vx,z:p.vz};r.contexte.horloge=clock;r.contexte.coupure=first;r.contexte.regard={x:b.x,y:b.y,z:b.z}}
 // La couche corps (ou son équivalent d'avant), puis la correction des appuis.
 r.finir(first?.2:dt,free,{gardien:keep||!!guarding,plongeon:dive,tientBallon:hold||!!caught,touche:toss,frappe:strike,charge:strain,ballon:hold&&!keep?heldBall:null})
  if(!globalThis.SANS_APPUIS)for(const f of r.feet)f.lock.place(f.shin,f.foot,f.toe,p,first?.2:dt,free,hold||toss>0,()=>0)
 return etat
}

const va=new Vec3(),vb=new Vec3()
const talon=new Vec3(0,-.084,-.07),pointe=new Vec3(0,-.029,.1)
/** Écarts entre les deux squelettes : position et orientation de chaque os commun. */
export function comparer(vieux,neuf,out){
 for(const nom of anciens){
  const x=vieux.get(nom).getWorldTransform(),y=neuf.get(nom).getWorldTransform()
  let e=0
  for(let k=12;k<15;k++)e=Math.max(e,Math.abs(x.data[k]-y.data[k]))
  let o=0
  for(let k=0;k<11;k++)o=Math.max(o,Math.abs(x.data[k]-y.data[k]))
  if(e>out.position){out.position=e;out.os=nom}
  if(o>out.orientation){out.orientation=o;out.osOrientation=nom}
  const groupe=/^Head/.test(nom)?'tete':/^Hand/.test(nom)?'mains':/^Forearm/.test(nom)?'coudes':/^Shin/.test(nom)?'genoux':null
  if(groupe)out[groupe]=Math.max(out[groupe],e)
 }
 for(const s of ['L','R'])for(const [nom,point] of [['Foot'+s,talon],['Toe'+s,pointe]]){
  vieux.get(nom).getWorldTransform().transformPoint(point,va)
  neuf.get(nom).getWorldTransform().transformPoint(point,vb)
  out.semelles=Math.max(out.semelles,va.distance(vb))
 }
 out.poses++
 return out
}
export const bilan=()=>({poses:0,position:0,orientation:0,os:'',osOrientation:'',tete:0,mains:0,coudes:0,genoux:0,semelles:0})
