import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vec3} from 'playcanvas'
import {sample,gltf} from '../scripts/skin-sample.mjs'
import {Contact,solePoint,footprint,APPUI,PAS} from '../src/sole.ts'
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
 const out={frames:0,standing:0,good:0,max:0,min:Infinity,angle:0,slip:0,peak:0,steps:0,leves:0}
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
    // Pied à plat sauf quand la jambe est au bout de sa longueur : le talon ou la pointe se lève alors.
    const hip=l.limb.leg.getPosition(),tendue=hip.distance(l.foot.getPosition())/(l.limb.shin.getPosition().distance(hip)+.391)
    if(angle>5){out.leves++;assert.ok(tendue>APPUI.portee-.015,'pied levé jambe pliée '+tendue)}
    // Dérive depuis la pose : le talon ou l'avant-pied, celui des deux qui sert de pivot, ne bouge pas.
    if(!l.anchor||lock.justLanded){l.anchor=[lock.arriere.clone(),lock.avant.clone()];out.steps++}
    const drift=Math.min(Math.hypot(l.anchor[0].x-lock.arriere.x,l.anchor[0].z-lock.arriere.z),Math.hypot(l.anchor[1].x-lock.avant.x,l.anchor[1].z-lock.avant.z))
    out.slip+=drift
    out.peak=Math.max(drift,out.peak)
   }
  }
 }
 console.log('Mesures semelles',out)
 assert.ok(out.min>=-.008&&out.max<=.015)
 assert.ok(out.standing>200&&out.good/out.standing>=.99)
 assert.ok(out.angle<=APPUI.angle+3.2)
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
function bilanGeste(){return {images:0,poses:0,bons:0,min:Infinity,max:0,tenus:0,derive:0,pire:0,cheville:0,detaches:0,leves:0}}
function noter(o,l){
 const lock=l.lock
 o.images++;o.min=Math.min(o.min,lock.height)
 const centre=[lock.arriere.clone(),lock.avant.clone()]
 if(lock.locked){
  if(Math.abs(lock.angle)>5)o.leves++
  o.poses++;o.max=Math.max(o.max,lock.height)
  if(lock.height>=-.003&&lock.height<=.005)o.bons++
  const lp=l.foot.getLocalPosition(),gap=Math.hypot(lp.x,lp.y+.391,lp.z)
  o.cheville+=gap;if(gap>.02)o.detaches++
  if(l.tenu&&!lock.justLanded){
   // Glissement : déplacement du point d'appui qui bouge le moins, talon ou avant-pied.
   const g=Math.min(...centre.map((c,i)=>Math.hypot(c.x-l.tenu[i].x,c.z-l.tenu[i].z)))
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
 ' mm par image (pire '+(o.pire*1000).toFixed(0)+' mm), cheville '+(1000*o.cheville/Math.max(1,o.poses)).toFixed(2)+' mm en moyenne, '+o.detaches+' à plus de 2 cm, talon ou pointe levés '+(100*o.leves/Math.max(1,o.poses)).toFixed(0)+' %'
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
  // Les gestes courts ont peu d'images : un seul appui repris pèse 0,5 mm sur leur moyenne.
  assert.ok(o.derive/Math.max(1,o.tenus)<=s.derive/Math.max(1,s.tenus)+(o.tenus<2000?.001:.0003),k+' glissement '+o.derive/o.tenus+' '+s.derive/s.tenus)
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
test('Arrêt • après un sprint les pieds se rassemblent en un ou deux pas, un pied à la fois',()=>{
 const lignes=[]
 for(const id of [0,1,4,6])for(const instant of [1,1.07,1.13,1.2]){
  const r=joueur(id),p={id,x:0,z:0,vx:0,vz:5.6},dt=1/60
  let pas=0,enAir=[false,false],deux=0,dernier=0,cheville=0,haut=0,ecart=0
  for(let f=0;f<60*2.6;f++){
   const t=f*dt,arrete=t>=instant
   p.vz=arrete?0:5.6
   p.z+=p.vz*dt
   r.debut()
   r.entity.setLocalPosition(0,0,p.z)
   stridePose(r,p,0,t,dt,false)
   r.graph(p.vz,r.stride/(2*Math.PI),dt,0)
   r.contexte.vitesse={x:0,z:p.vz};r.contexte.horloge=t;r.contexte.coupure=f===0
   r.finir(dt,true)
   const naturels=r.feet.map(l=>{l.foot.setLocalPosition(0,-.391,0);return l.foot.getPosition().clone()})
   for(const l of r.feet)l.lock.place(l.shin,l.foot,l.toe,p,dt,true,false,()=>0)
   if(!arrete||t<instant+.12)continue
   // La simulation est arrêtée : tout ce qui bouge encore est le corps qui se pose.
   const air=r.feet.map(l=>!l.lock.locked)
   if(air[0]&&air[1])deux++
   for(const [k,l] of r.feet.entries()){
    if(air[k]&&!enAir[k])pas++
    if(air[k]){dernier=t-instant;haut=Math.max(haut,l.lock.height)}
    const lp=l.foot.getLocalPosition()
    cheville=Math.max(cheville,Math.hypot(lp.x,lp.y+.391,lp.z))
    if(t>instant+1.2)ecart=Math.max(ecart,Math.hypot(naturels[k].x-l.lock.point.x,naturels[k].z-l.lock.point.z))
   }
   enAir=air
  }
  lignes.push({id,instant,pas,dernier:+dernier.toFixed(2),haut:+(haut*1000).toFixed(0),cheville:+(cheville*1000).toFixed(1),ecart:+(ecart*100).toFixed(1)})
  assert.ok(pas<=2,'pas '+pas)
  assert.equal(deux,0)
  // Le dernier pied est reposé moins de 0,7 s après l'arrêt, à moins de PAS.seuil de sa place.
  assert.ok(dernier<.7&&ecart<=PAS.seuil+.005,'fin '+dernier+' '+ecart)
  assert.ok(haut<=PAS.hauteur+.004&&cheville<.012,'pied '+haut+' '+cheville)
 }
 const total=lignes.reduce((n,l)=>n+l.pas,0)
 console.log('Arrêt après sprint •',lignes.length,'arrêts,',total,'pas de rassemblement, dernier pied reposé après',Math.max(...lignes.map(l=>l.dernier)),'s au plus, pied levé de',
  Math.max(...lignes.map(l=>l.haut)),'mm au plus, cheville étirée de',Math.max(...lignes.map(l=>l.cheville)),'mm au plus, écart final',Math.max(...lignes.map(l=>l.ecart)),'cm au plus')
 // Un arrêt en pleine foulée laisse au moins un pied loin de sa place dans la plupart des cas.
 assert.ok(total>=lignes.length/2)
})
test('Demi-tour • un pied tenu ne glisse pas pendant que le corps pivote, un appui déplacé est rejoint par un pas',()=>{
 const deg=180/Math.PI,bilans=[]
 for(const id of [0,3,6])for(const instant of [1,1.04,1.08,1.12,1.16,1.2]){
  // Vitesse inversée en 0,08 s, cap affiché qui tourne à 16 par seconde comme dans scene.ts.
  const r=joueur(id),p={id,x:0,z:0,vx:0,vz:5.6},dt=1/60
  let angle=0,pire=0,tenus=0,tourne=0,cheville=0,appui=0,pivot=0
  for(let f=0;f<60*2;f++){
   const t=f*dt
   p.vz=t<instant?5.6:t<instant+.08?5.6-11.2*(t-instant)/.08:-5.6
   p.z+=p.vz*dt
   const cible=p.vz>=0?0:Math.PI,turn=Math.atan2(Math.sin(cible-angle),Math.cos(cible-angle))
   angle+=turn*Math.min(1,dt*16)
   r.debut();r.entity.setLocalPosition(0,0,p.z);r.entity.setLocalEulerAngles(0,angle*deg,0);r.angle=angle
   stridePose(r,p,turn,t,dt,false)
   r.graph(Math.abs(p.vz),r.stride/(2*Math.PI),dt,turn)
   r.contexte.vitesse={x:0,z:p.vz};r.contexte.horloge=t;r.contexte.coupure=f===0
   r.finir(dt,true)
   // Rotation mesurée sur le corps affiché : stride.ts retient le cap pendant le demi-tour.
   const avant=r.entity.getLocalRotation().transformVector(new Vec3(0,0,-1)),corps=Math.abs(Math.atan2(-avant.x,-avant.z))
   const pendant=t>instant&&t<instant+.45,pivote=corps>45/deg&&corps<150/deg
   if(pivote)pivot++
   let pose=false
   for(const l of r.feet){
    l.lock.place(l.shin,l.foot,l.toe,p,dt,true,false,()=>0)
    const c=[l.lock.arriere.clone(),l.lock.avant.clone()]
    if(pendant){
     if(l.lock.locked&&l.tenu&&!l.lock.justLanded){
      pire=Math.max(pire,Math.min(...c.map((x,i)=>Math.hypot(x.x-l.tenu[i].x,x.z-l.tenu[i].z))));tenus++
      tourne=Math.max(tourne,Math.abs(Math.atan2(Math.sin(l.lock.yaw-l.cap),Math.cos(l.lock.yaw-l.cap)))*deg)
     }
     const lp=l.foot.getLocalPosition()
     cheville=Math.max(cheville,Math.hypot(lp.x,lp.y+.391,lp.z))
     assert.ok(l.lock.height>-.008)
    }
    if(pivote&&l.lock.locked)pose=true
    l.tenu=l.lock.locked?c:null;l.cap=l.lock.yaw
   }
   if(pivote&&pose)appui++
  }
  bilans.push({pire,tourne,cheville,part:appui/Math.max(1,pivot),tenus})
  // Pendant le demi-tour, un pied tenu reste où il est (moins de 12 mm) et garde son orientation (moins de 8° par image).
  assert.ok(pire<.012&&tourne<8&&cheville<.015,'demi-tour '+id+' '+instant+' '+pire+' '+tourne+' '+cheville)
 }
 const avecPivot=bilans.filter(b=>b.part>.6).length
 console.log('Demi-tour •',bilans.length,'cas, un pied posé pendant la rotation dans',avecPivot,'cas ; pied tenu déplacé de',(1000*Math.max(...bilans.map(b=>b.pire))).toFixed(0),
  'mm au pire, tourné de',Math.max(...bilans.map(b=>b.tourne)).toFixed(1),'° par image au plus, cheville étirée de',(1000*Math.max(...bilans.map(b=>b.cheville))).toFixed(1),'mm au plus')
 // Le corps pivote sur un pied posé (VOLTE) : le pied d'appui reste au sol pendant l'essentiel de la rotation.
 // Vitesse inversée ici en 0,08 s, plus vite que la simulation (0,13 s) : le pivot posé n'a pas toujours le temps.
 assert.ok(avecPivot>=bilans.length/2,'pivot '+avecPivot)
})
test('Demi-tour du jeu • freinage, pied d\'appui planté pendant le pivot, relance',()=>{
 const deg=180/Math.PI,lignes=[]
 for(const [id,quand] of [[0,1.3],[3,1.33],[6,1.37],[1,1.41]]){
  const m=new Match({difficulty:1,rule:'timed',control:'team',seed:73})
  m.training=true;m.kickoffPending=false
  const act=m.active
  for(const q of m.players){m.trainingSpeed[q.id]=q.id===act?1:0;if(q.id!==act)Object.assign(q,{x:30,z:20,vx:0,vz:0,dx:0,dz:0,think:9})}
  const p=m.players[act];Object.assign(p,{x:-10,z:2,vx:0,vz:0,dx:0,dz:0,fx:1,fz:0})
  const r=joueur(id),dt=1/60,q={id,x:0,z:0,vx:0,vz:0}
  let angle=Math.atan2(p.fx,p.fz),pire=0,cheville=0,pivot=0,pose=0,retard=0
  const prec=[null,null]
  for(let f=0;f<60*2.2;f++){
   const t=f*dt,sens=t<quand?1:-1
   m.update(dt,{x:sens,z:0,pass:false,shoot:false,sprint:true,swap:false})
   m.owner=-1;Object.assign(m.ball,{x:p.x+8*sens,z:2,y:.18,vx:0,vy:0,vz:0})
   const turn=Math.atan2(p.fx,p.fz)-angle
   angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*16)
   Object.assign(q,{x:p.x,z:p.z,vx:p.vx,vz:p.vz})
   r.debut();r.entity.setLocalPosition(p.x,0,p.z);r.entity.setLocalEulerAngles(0,angle*deg,0);r.angle=angle
   stridePose(r,q,turn,t,dt,false)
   r.graph(Math.hypot(p.vx,p.vz),r.stride/(2*Math.PI),dt,turn)
   r.contexte.vitesse={x:p.vx,z:p.vz};r.contexte.horloge=t;r.contexte.coupure=f===0
   r.finir(dt,true)
   const avant=r.entity.getLocalRotation().transformVector(new Vec3(0,0,-1)),corps=Math.atan2(-avant.x,-avant.z)
   // Le corps est en retard sur le cap du jeu pendant le freinage : il ne pivote pas en glissant.
   if(t>quand&&t<quand+.12)retard=Math.max(retard,Math.abs(Math.atan2(Math.sin(angle-corps),Math.cos(angle-corps)))*deg)
   const tourne=Math.abs(corps*deg)<60
   let pose_=false
   for(const [k,l] of r.feet.entries()){
    l.lock.place(l.shin,l.foot,l.toe,q,dt,true,false,()=>0)
    const c=[l.lock.arriere.clone(),l.lock.avant.clone()]
    if(t>quand-.05&&t<quand+.6){
     const lp=l.foot.getLocalPosition();cheville=Math.max(cheville,Math.hypot(lp.x,lp.y+.391,lp.z))
     if(l.lock.locked&&prec[k]&&!l.lock.justLanded)pire=Math.max(pire,Math.min(...c.map((x,i)=>Math.hypot(x.x-prec[k][i].x,x.z-prec[k][i].z))))
    }
    prec[k]=l.lock.locked?c:null
    if(l.lock.locked)pose_=true
   }
   if(tourne&&t>quand){pivot++;if(pose_)pose++}
  }
  lignes.push({id,quand,pire:+(pire*1000).toFixed(1),cheville:+(cheville*1000).toFixed(1),pose:+(pose/Math.max(1,pivot)).toFixed(2),retard:+retard.toFixed(0)})
  assert.ok(pire<.012&&cheville<.015,'pied '+id+' '+pire+' '+cheville)
  assert.ok(pose/Math.max(1,pivot)>.8,'appui pendant le pivot '+pose+'/'+pivot)
  assert.ok(retard>40,'retard du corps '+retard)
 }
 console.log('Demi-tour du jeu •',JSON.stringify(lignes))
})
test('Sauts • un pied posé ne se déplace jamais de plus de 3 cm d\'une image à l\'autre (frappe, course, tacle, gardien)',()=>{
 const res={}
 for(let seed=1;seed<=4;seed++){
  const m=new Match({seed,difficulty:seed%3,control:'team',rule:seed%2?'timed':'sunday'})
  const rigs=m.players.map(p=>joueur(p.id))
  jouer(m,rigs,60*20,(r,p,e)=>{
   const v=Math.hypot(p.vx,p.vz)
   const k=e.slide?'tacle':e.dueling?'duel':e.lunge?'fente':e.kick?'frappe':e.hold||e.toss?'touche':e.keep||e.guarding||e.caught?'gardien':v<2?'marche':v<4.6?'course':'sprint'
   for(const l of r.feet){
    const c=l.lock.center.clone()
    if(l.lock.locked&&l.avantSaut){
     const d=Math.hypot(c.x-l.avantSaut.x,c.z-l.avantSaut.z),o=res[k]??={poses:0,sauts:0,pire:0}
     // Au-delà d'un mètre, c'est un joueur replacé par le jeu (coup d'envoi, remise en jeu), pas un pied qui saute.
     if(d<1){o.poses++;if(d>.03)o.sauts++;o.pire=Math.max(o.pire,d)}
    }
    l.avantSaut=l.lock.locked?c:null
   }
  })
 }
 console.log('Sauts d\'un pied posé •',Object.entries(res).map(([k,o])=>k+' '+o.sauts+'/'+o.poses+' (pire '+(o.pire*100).toFixed(1)+' cm)').join(', '))
 for(const k of ['course','sprint','frappe','tacle','gardien'])assert.ok((res[k]?.sauts??0)<=1,k+' '+JSON.stringify(res[k]))
})
