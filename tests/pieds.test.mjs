import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vec3} from 'playcanvas'
import {sample,gltf} from '../scripts/skin-sample.mjs'
import {Contact,solePoint,footprint} from '../src/sole.ts'
import {stridePose,placeShoe} from '../src/stride.ts'
import {Match} from '../src/match.ts'
import {celebrate} from '../src/celebration.ts'
import {joueur,jouer} from './fixtures/vivant.mjs'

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

// ——— Couche corps active, dans l'ordre du jeu : pose, couche corps, appuis ———
// Par geste : hauteur de la semelle des pieds posés, enfoncement de tous les
// pieds, déplacement de la semelle d'un pied tenu, écart entre le pied et le
// bout du tibia (un bassin qui bouge sans que la jambe suive étirerait la cheville).
function bilanGeste(){return {images:0,poses:0,bons:0,min:Infinity,max:0,tenus:0,derive:0,pire:0,cheville:0,detaches:0}}
function noter(o,l){
 const lock=l.lock
 o.images++;o.min=Math.min(o.min,lock.height)
 const centre=lock.center.clone()
 if(lock.locked){
  o.poses++;o.max=Math.max(o.max,lock.height)
  if(lock.height>=-.003&&lock.height<=.005)o.bons++
  const lp=l.foot.getLocalPosition(),gap=Math.hypot(lp.x,lp.y+.391,lp.z)
  o.cheville+=gap;if(gap>.02)o.detaches++
  if(l.tenu&&!lock.justLanded){
   const g=Math.hypot(centre.x-l.tenu.x,centre.z-l.tenu.z)
   // Un saut de plus de 10 cm est un nouvel appui (replacement, coup d'envoi), pas un glissement.
   if(g<.1){o.tenus++;o.derive+=g;o.pire=Math.max(o.pire,g)}
  }
 }
 l.tenu=lock.locked?centre:null
}
function matchs(etages){
 const out={}
 for(let seed=1;seed<=6;seed++){
  const m=new Match({seed,difficulty:seed%3,control:'team',rule:seed%2?'timed':'sunday'})
  const rigs=m.players.map(p=>joueur(p.id,etages)),avant=rigs.map(()=>'')
  jouer(m,rigs,60*20,(r,p,e)=>{
   const v=Math.hypot(p.vx,p.vz)
   const k=e.slide?'tacle glissé':e.dueling?'duel':e.lunge?'fente':e.kick?'frappe':e.hold||e.toss?'touche':e.keep||e.guarding||e.caught?'gardien':v<.05?'repos':v<2?'marche':v<4.6?'course':'sprint'
   // Au changement de geste l'ancre de mesure repart : le pied peut être replacé.
   if(k!==avant[p.id])for(const l of r.feet)l.tenu=null
   avant[p.id]=k
   for(const l of r.feet)noter(out[k]??=bilanGeste(),l)
  })
 }
 return out
}
const ligne=(k,o)=>'  '+k.padEnd(13)+String(o.images).padStart(6)+' images, '+String(o.poses).padStart(5)+' posés dont '+(100*o.bons/Math.max(1,o.poses)).toFixed(1)+
 ' % entre −3 et 5 mm, semelle de '+(o.min*1000).toFixed(1)+' à '+(o.max*1000).toFixed(1)+' mm, glissement '+(1000*o.derive/Math.max(1,o.tenus)).toFixed(2)+
 ' mm par image (pire '+(o.pire*1000).toFixed(0)+' mm), cheville '+(1000*o.cheville/Math.max(1,o.poses)).toFixed(2)+' mm en moyenne, '+o.detaches+' à plus de 2 cm'
test('Semelles par geste • couche corps active : repos, marche, course, sprint, frappe, fente, tacle, duel, touche, gardien',()=>{
 const avec=matchs(true),sans=matchs(false)
 console.log('Semelles par geste, couche corps active •\n'+Object.entries(avec).map(([k,o])=>ligne(k,o)).join('\n'))
 for(const k of ['repos','marche','course','sprint','frappe','tacle glissé','duel','touche','gardien'])assert.ok(avec[k]?.images>200,k)
 for(const [k,o] of Object.entries(avec)){
  // Ni enfoncement ni flottement : tout pied reste au-dessus de −8 mm, tout pied posé entre −3 et 5 mm.
  assert.ok(o.min>=-.008&&o.max<=.015,k+' '+o.min+' '+o.max)
  assert.ok(o.bons/Math.max(1,o.poses)>=.99,k)
  // Le bassin et le buste bougent : la semelle d'un pied tenu ne se déplace pas plus qu'avant, la cheville ne s'étire pas plus.
  const s=sans[k]
  assert.ok(o.derive/Math.max(1,o.tenus)<=s.derive/Math.max(1,s.tenus)+.0003,k+' glissement '+o.derive/o.tenus+' '+s.derive/s.tenus)
  assert.ok(o.cheville/Math.max(1,o.poses)<=s.cheville/Math.max(1,s.poses)+.0005,k+' cheville')
 }
 // Allures : la semelle d'un pied tenu roule, elle ne glisse pas (moins de 2 mm par image, 1 cm au pire).
 for(const k of ['course','sprint'])assert.ok(avec[k].derive/avec[k].tenus<.002&&avec[k].pire<.012,k)
})
test('Semelles en célébration • les cinq célébrations, couche corps active',()=>{
 globalThis.innerWidth??=1920;globalThis.innerHeight??=1080
 const cam={camera:{fov:40},setPosition(){},lookAt(){}},o=bilanGeste()
 for(let variant=0;variant<5;variant++){
  const m=new Match({seed:31+variant,difficulty:1,control:'team',rule:'timed'})
  m.scorer=variant%2;m.phase='goal'
  const hero=m.players.find(p=>p.team===m.scorer&&!m.isKeeper(p.id)).id
  const set=m.players.map(p=>joueur(p.id)),shadows=set.map(()=>({enabled:true,setPosition(){}}))
  const montre=i=>m.players[i].team===m.scorer&&!m.isKeeper(i)
  for(let f=0;f<=220;f++){
   for(const r of set)r.debut()
   celebrate(m,set,shadows,cam,hero,f/60,10+f/60,variant)
   for(const [i,r] of set.entries())if(montre(i)){
    r.contexte.horloge=f/60;r.contexte.coupure=f===0
    r.finir(1/60,false,{celebration:true})
    for(const l of r.feet){l.lock.place(l.shin,l.foot,l.toe,{vx:0,vz:0},1/60,false,false,()=>0);noter(o,l)}
   }
  }
 }
 console.log('Semelles en célébration •\n'+ligne('célébration',o))
 assert.ok(o.images>=5*221*3*2)
 assert.ok(o.min>=-.008&&o.max<=.015,o.min+' '+o.max)
 assert.ok(o.poses>300&&o.bons/o.poses>=.99)
})
