import {AppBase,Quat,Vec3,type GraphNode,type Entity,type MorphInstance,type MeshInstance} from 'playcanvas'
import {corpsDe} from './corps/index.ts'
import {BORDS,PARAMETRE,PLIS} from './encre/tissu.ts'
import {drape,type Etat} from './drape.ts'
import {tankTops} from './tankTop.ts'
const step=1/120,deg=180/Math.PI
const clamp=(x:number,low=0,high=1)=>Math.max(low,Math.min(high,x))
const span=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
type Motion={vx:number,vz:number,victory?:boolean}
type Station={node:GraphNode,spring:Hinge,sin:number,cos:number,cote:number}

// Hinge travaille en degrés. L’amortissement est le rapport au régime
// critique. L’intégration semi-implicite a toujours le même pas de 1/120 s.
export class Hinge {
 angle=0
 speed=0
 omega:number
 damping:number
 max:number
 constructor(frequency:number,ratio:number,angle:number){
  this.omega=Math.PI*2*frequency
  this.damping=2*ratio*this.omega
  this.max=angle
 }
 clear(){this.angle=this.speed=0}
 solve(goal:number,minimum=-this.max){
  this.speed+=step*(this.omega*this.omega*(goal-this.angle)-this.damping*this.speed)
  const next=this.angle+step*this.speed
  this.angle=clamp(next,minimum,this.max)
  if(next!==this.angle)this.speed=0
  return this.angle
 }
}

// Le ressort travaille dans le repère de son parent. Une capsule s’étend
// de a à b. Les coordonnées transversales et le rayon incluent la marge
// de 10 mm. Le ventre utilise la même projection avec a=b.
export function clearance(x:number,y:number,z:number,a:number,b:number,r:number){
 const dy=y-clamp(y,a,b)
 return Math.hypot(x,dy,z)-r
}
function barrier(clearance:number,length:number,max:number){
 return -Math.asin(clamp(clearance/length,0,Math.sin(max/deg)))*deg
}
const tilt=(bone:GraphNode,written?:Quat)=>{
 const q=written??bone.getLocalRotation()
 return Math.acos(clamp(1-2*(q.x*q.x+q.z*q.z),-1,1))*deg
}
// ——— Ombres de contact ———
// Chaque bord de vêtement (manches, jambes du short, col, ourlet) est décrit
// dans le repère de l'os qui le porte, puis envoyé au shader en repère monde
// (src/encre/tissu.ts). L'ombre suit donc le tissu, ressorts compris.
type Bord={os:GraphNode,e:Vec3,a:Vec3,x:Vec3,r:number,l:number,pli:number}
const pE=new Vec3(),pA=new Vec3(),pX=new Vec3(),pC=new Vec3(),pN=new Vec3(),pU=new Vec3(),pV=new Vec3()
function poser(out:Float32Array,slot:number,b:Bord|null){
 const o=slot*12
 if(!b){out[o+3]=0;return}
 const m=b.os.getWorldTransform()
 m.transformPoint(b.e,pE);m.transformVector(b.a,pA).normalize();m.transformVector(b.x,pX).normalize()
 out[o]=pE.x;out[o+1]=pE.y;out[o+2]=pE.z;out[o+3]=b.r
 out[o+4]=pA.x;out[o+5]=pA.y;out[o+6]=pA.z;out[o+7]=b.l
 out[o+8]=pX.x;out[o+9]=pX.y;out[o+10]=pX.z;out[o+11]=b.pli
}
function contacts(root:GraphNode){
 const node=(key:string)=>root.findByName(key)!
 const part=(key:string)=>(root.findByName(root.name+'_'+key) as Entity|null)?.render??null
 const vide=new Float32Array(BORDS*12),peau=new Float32Array(BORDS*12),short=new Float32Array(BORDS*12)
 // Repos : Sleeve (±0,235 ; 1,291 ; 0), Thigh (±0,092 ; 0,91 ; 0), Chest (0 ; 1,29 ; 0).
 const manches=[1,-1].map((s,i):Bord=>({os:node('Sleeve'+'LR'[i]),e:new Vec3(.0545*s,-.154,0),
  a:new Vec3(-.46*s,1,0).normalize(),x:new Vec3(0,0,1),r:.088,l:.085,pli:0}))
 const jambes=[1,-1].map((s,i):Bord=>({os:node('Thigh'+'LR'[i]),e:new Vec3(.031*s,-.3035,-.006),
  a:new Vec3(0,1,.218).normalize(),x:new Vec3(1,0,0),r:.108,l:.095,pli:0}))
 // Collar est à (0 ; 1,392 ; 0,012) au repos, ou Chest (0 ; 1,29 ; 0) sur un ancien modèle.
 const anneau=root.findByName('Collar')
 const col:Bord={os:anneau??node('Chest'),e:anneau?new Vec3(0,-.0192,-.012):new Vec3(0,.0828,0),a:new Vec3(0,-1,-.309).normalize(),x:new Vec3(1,0,0),r:.17,l:.03,pli:.2}
 const pointes=Array.from({length:8},(_,k)=>{
  const a=k*Math.PI/4
  return {os:node('Hem'+k+'Tip'),p:new Vec3(.016*Math.sin(a),-.153,.013*Math.cos(a)),w:new Vec3()}
 })
 const tronc=node('Body')
 const long=part('Keeper'),jersey=part('Jersey')?.meshInstances[0],tous=new Set<MeshInstance>()
 let age=0
 // Tout maillage du personnage reçoit le paramètre : sans lui, il hériterait
 // des bords du maillage dessiné juste avant avec le même matériau. Les
 // coiffures changent de maillage en cours de partie, d'où la relecture.
 function distribuer(){
  const receveurs=new Map<MeshInstance,Float32Array>(),maillots=new Set<MeshInstance>()
  for(const key of ['Jersey','JerseyLow','Keeper','KeeperLow'])for(const m of part(key)?.meshInstances??[])maillots.add(m)
  for(const m of part('Skin')?.meshInstances??[])receveurs.set(m,peau)
  for(const key of ['Shorts','ShortsLow'])for(const m of part(key)?.meshInstances??[])receveurs.set(m,short)
  const e=root as Entity
  if(!e.findComponents)return
  for(const render of e.findComponents('render') as unknown as {meshInstances:MeshInstance[]}[])for(const m of render.meshInstances??[]){
   if(tous.has(m))continue
   tous.add(m)
   m.setParameter(PARAMETRE,receveurs.get(m)??vide)
   // Les plis ne se dessinent que sur les maillots ; les autres maillages reçoivent zéro.
   m.setParameter(PLIS,maillots.has(m)?plis:sansPlis)
  }
 }
 const etat={ourlet:0},plis=new Float32Array(4),sansPlis=new Float32Array(4)
 const calculer=()=>{
  if(age--<=0){distribuer();age=90}
  // Seul le maillot à manches courtes porte une ombre de revers.
  const sansRevers=!!long?.enabled||!!jersey&&tankTops.has(jersey)
  for(let i=0;i<2;i++){poser(peau,i,sansRevers?null:manches[i]);poser(peau,2+i,jambes[i])}
  poser(peau,4,col)
  // Ourlet : plan moyen des huit pointes, pour suivre le battement du tissu.
  pC.set(0,0,0);pN.set(0,0,0)
  for(const h of pointes)pC.add(h.os.getWorldTransform().transformPoint(h.p,h.w))
  pC.mulScalar(1/8)
  for(let k=0;k<8;k++)pN.add(pU.cross(pV.sub2(pointes[k].w,pC),pE.sub2(pointes[(k+1)%8].w,pC)))
  tronc.getWorldTransform().transformVector(Vec3.UP,pU)
  if(pN.lengthSq()<1e-12)pN.copy(pU)
  pN.normalize()
  if(pN.dot(pU)<0)pN.mulScalar(-1)
  // Les clés correctives remontent l'ourlet sans passer par les os.
  pC.addScaled(pN,etat.ourlet)
  short[0]=pC.x;short[1]=pC.y;short[2]=pC.z;short[3]=.34
  short[4]=pN.x;short[5]=pN.y;short[6]=pN.z;short[7]=.085
  short[8]=1;short[9]=0;short[10]=0;short[11]=0
 }
 // Dans le jeu, les bords sont relevés juste avant le rendu : un personnage
 // tourné ou déplacé après le tissu (studio, menus) garde ses ombres en place.
 // Sans application (tests, banc), ils le sont à la fin du tissu.
 const app=(root as Entity).findComponents?AppBase.getApplication():undefined
 // Joueur hors du champ à l'image précédente (tous ses maillots écartés par
 // le découpage) : rien à recalculer ; il le sera dès qu'il réapparaît.
 // Les quatre nœuds de maillot, cherchés une fois (findByName parcourt tout le personnage) ; leur rendu est relu à chaque image.
 const noeudsMaillots=['Jersey','JerseyLow','Keeper','KeeperLow'].map(key=>root.findByName(root.name+'_'+key) as Entity|null)
 const vus=()=>{
  let connu=false
  for(const n of noeudsMaillots)for(const m of n?.render?.meshInstances??[]){
   connu=true
   if(m.visibleThisFrame)return true
  }
  return !connu
 }
 let premier=true
 app?.on('prerender',()=>{if((root as Entity).enabled&&(premier||vus())){premier=false;calculer()}})
 return Object.assign(()=>{if(!app)calculer()},{peau,short,etat,plis})
}
/** Part de l'angle des ressorts de manche appliquée à l'os : la manche lui
 * appartient en entier depuis qu'elle ne suit plus la torsion du bras. */
const MANCHE=.55
/** Même chose pour les charnières de l'ourlet au niveau léger (80 % du poids contre 56). */
const OURLET=.7
/** Jambe du short à la poussée : vers l'arrière (Rear) et le dehors, degrés. */
const PA=24,PO=3
export function tailoring(root:GraphNode,targets:MorphInstance[]=[],options:{leger?:boolean,gardien?:boolean}={}){
 const node=(key:string)=>root.findByName(key)!
 const body=node('Body')
 // Après la couche corps, la rotation locale de Arm est exprimée dans le
 // repère de la clavicule. Les correctifs se règlent sur la pose écrite par
 // le jeu, dans le repère de Body, et la manche ne suit pas la torsion du bras.
 const corps=corpsDe(root)
 const pose=corps?.actif?corps.pose:null
 const twisted=new Quat()
 const forward=new Vec3(),leftHem=new Vec3(),rightHem=new Vec3()
 const hems:Station[]=Array.from({length:16},(_,i)=>{
  const k=i>>1,tip=i%2===1,a=k*Math.PI/4
  // `cote` : part de l'angle gardée sur les côtés (calculée une fois).
  return {node:node('Hem'+k+(tip?'Tip':'')),sin:Math.sin(a),cos:Math.cos(a),cote:1-.91*Math.abs(Math.sin(a))**4,
    spring:new Hinge(tip?3:3.25,tip?.4:.42,25)}
 })
 const arms=['L','R'].map(s=>({upper:node('Arm'+s),leg:node('Thigh'+s),sleeve:node('Sleeve'+s),cuff:node('Cuff'+s),
  lower:node('Forearm'+s),axis:node('Forearm'+s).getLocalPosition().clone().normalize(),home:node('Sleeve'+s).getLocalPosition().clone(),
  shorts:node('Short'+s),genou:node('Shin'+s).getLocalPosition().clone(),rear:node('Rear'+s),a:new Hinge(3.7,.5,20),b:new Hinge(2.8,.48,30),c:new Hinge(2.65,.47,30)}))
 // `plie` : clé de frappe d'un maillot (quatre clés ou plus), atténuée quand les deux cuisses sont levées. Calculé une fois.
 const shapes=targets.flatMap(face=>face.morph.targets.map((t,i)=>({face,i,key:t.name as keyof typeof correct,plie:t.name.startsWith('Kick')&&face.morph.targets.length>=4})))
 const correct={Overhead:0,Lean:0,KickL:0,KickR:0,ElbowL:0,ElbowR:0,ReachL:0,ReachR:0,TwistL:0,TwistR:0}
 const armLimit=barrier(clearance(0,-.178,.098,-.26,0,.066),.154,20)
 const thighLimit=barrier(clearance(0,-.321,.1165,-.4,0,.084),.22,18)
 let vx=0,vz=0,acc=0,clock=0,active=false,lastCycle=0,cap=0
 const ombres=contacts(root)
 // Os de tissu du haut et particules du bas du maillot. Niveau léger (plus de
 // 26 m ou téléphone à quatre cœurs) : le maillage léger est affiché, les
 // particules s'arrêtent et les charnières d'avant reprennent l'ourlet.
 const tissu=drape(root)
 const bas=root.findByName(root.name+'_JerseyLow') as Entity|null
 const leger=()=>options.leger??(!!bas?.render&&bas.enabled)
 const etat:Etat={run:0,phase:0,ax:0,az:0,vent:0,claque:0,horloge:0,virage:0,penche:0}
 const long=(root.findByName(root.name+'_Keeper') as Entity|null)?.render??null
 const slide=new Vec3(),genou=new Vec3(),butees=new Float64Array(16),qManche=new Quat()
 return Object.assign((p:Motion,dt:number,cycle:number,playing:boolean)=>{
  if(dt===0&&active&&playing){ombres();return}
  const skip=dt<=0||dt>.12||!active||!playing
  if(skip){
   for(const h of hems)h.spring.clear()
   for(const a of arms){a.a.clear();a.b.clear();a.c.clear()}
   vx=p.vx;vz=p.vz;lastCycle=cycle;acc=0
  }
  active=playing
  const run=playing?clamp(Math.hypot(p.vx,p.vz)/5.8):0
  const h=Math.max(dt,step)
  root.getLocalRotation().transformVector(Vec3.BACK,forward)
  const ax=(p.vx-vx)/h,az=(p.vz-vz)/h
  const drive=clamp((ax*forward.x+az*forward.z)*.65,-252,252)
  const turn=clamp((ax*forward.z-az*forward.x)*.39,-95,95)
  const breeze=clamp((p.vx*forward.x+p.vz*forward.z)/5.8,-1,1)
  const flap=3.2*clamp((run*5.8-4)/1.8)
  const delta=span(lastCycle,cycle)
  correct.Lean=clamp((body.getLocalEulerAngles().x-8)/14)
  const heading=Math.atan2(forward.x,forward.z)
  etat.run=run;etat.phase=cycle;etat.vent=breeze;etat.claque=flap/3.2;etat.penche=correct.Lean
  etat.ax=ax*forward.z-az*forward.x;etat.az=ax*forward.x+az*forward.z
  etat.virage=skip?0:span(cap,heading);etat.horloge=clock+(skip?0:dt)
  cap=heading
  const keeper=options.gardien??!!long?.enabled
  const light=leger()
  const particles=tissu?.avancer(dt,etat,light,skip)??false
  const twist=tissu?.lacet??0,co=Math.cos(twist),si=Math.sin(twist)
  if(!skip)acc+=dt
  // Niveau léger : la butée de chaque charnière d'ourlet ne dépend que du lacet de Drape, calculée une fois par image.
  if(!particles&&acc+1e-9>=step)for(let i=0;i<16;i+=2){
   const hem=hems[i]
   const x0=.256*hem.sin,z0=.176*hem.cos,x=x0*co+z0*si,z=z0*co-x0*si
   const gap=Math.min(clearance(x,.938,z,.893,1.04,.14),clearance(x,.938,z,1.08,1.08,.137))
   butees[i]=barrier(gap,.43,25)
  }
  while(acc+1e-9>=step){
   acc-=step;clock+=step
   const phase=cycle-delta*acc/h
   if(!particles)for(let i=0;i<16;i+=2){
    const hem=hems[i],tip=hems[i+1]
    const gust=flap*Math.sin(clock*45.24+i)
    const swing=run*(4.5+15*Math.sin(phase+.42*i))
    const gravity=run*(-2.6*hem.cos)
    const goal=swing+gravity-(drive+7*breeze)*hem.cos-turn*hem.sin
    // L'ourlet tourne avec Drape : sa position face aux capsules du bassin aussi (butées calculées avant la boucle).
    const minimum=butees[i]
    const base=hem.spring.solve(goal,minimum)
    tip.spring.solve(.68*base+.32*goal+gust,minimum)
   }
   for(let i=0;i<2;i++){
    const side=i?-1:1,arm=arms[i],wave=run*Math.cos(phase+.32)*side
    arm.a.solve(19*wave-.09*drive,-20)
    // Au sprint, les jambes du short flottent : battement rapide en plus de la foulée.
    const flotte=14*clamp((run*5.8-3.5)/2.3)*Math.sin(clock*31.4+2.1*i)
    const ample=16
    arm.b.solve(ample*wave+.09*drive+flotte,thighLimit)
    arm.c.solve(-ample*wave-.09*drive-flotte,thighLimit)
   }
  }
  if(!particles)for(let i=0;i<16;i++){
   const hem=hems[i]
   const flutter=i%2?flap*Math.sin(clock*45.24+i):0
   const a=OURLET*clamp(hem.spring.angle+flutter,-25,25)*hem.cote
   hem.node.setLocalEulerAngles(-a*hem.cos,0,a*hem.sin)
  }
  // À 32 cm sous la hanche, les deux bas du short s’écartent légèrement
  // quand les cuisses se rapprochent dans un changement de direction.
  arms[0].leg.getLocalRotation().transformVector(Vec3.DOWN,leftHem).mulScalar(.32).add(arms[0].leg.getLocalPosition())
  arms[1].leg.getLocalRotation().transformVector(Vec3.DOWN,rightHem).mulScalar(.32).add(arms[1].leg.getLocalPosition())
  const spread=clamp((.155-leftHem.distance(rightHem))/.2*deg,0,8)
  for(let i=0;i<2;i++){
   const arm=arms[i],side=i?-1:1
   // La manche longue du gardien est près du bras : elle bat quatre fois moins.
   const play=keeper?.25*MANCHE:MANCHE
   // Une seule écriture de la rotation : battement, puis détorsion de la manche.
   qManche.setFromEulerAngles(play*clamp(arm.a.angle,armLimit,-armLimit),0,play*side*run*2)
   arm.sleeve.setLocalRotation(pose&&pose.torsion>0?twisted.mul2(pose.detorsion[i],qManche):qManche)
   // Bras levé au-dessus de l'épaule : la manche courte glisse vers l'épaule
   // (60 mm à 130°) au lieu d'aller toucher l'oreille.
   if(tissu&&!keeper){
    const up=clamp((tissu.elevation(i)*deg-75)/55)
    // Sur le podium, les coudes s'ouvrent de côté. La peau est masquée
    // jusqu'à 15 cm sous le pivot du bras. Garder le revers par-dessus.
    const recul=p.victory?.008:.06
    if(up>0)arm.sleeve.setLocalPosition(slide.copy(arm.axis).mulScalar(-recul*up).add(arm.sleeve.getLocalPosition()))
    else if(!pose)arm.sleeve.setLocalPosition(arm.home)
    // Bras levé devant (touche, ballon derrière la tête) : la manche
    // s'aplatit contre le bras côté tempe au lieu d'y entrer (axe X du
    // repère sans torsion, qui regarde la tête dans ce geste) : moitié de
    // son ampleur à 130°. L'ouverture garde 28 mm sous le bras.
    const serre=1-up*(p.victory?.18:.5*clamp(tissu.devant(i)/.5))
    arm.sleeve.setLocalScale(serre,1,1)
   }
   // Le poignet de la manche longue suit la pronation de l'avant-bras (src/corps/index.ts), puis bat.
   qManche.setFromEulerAngles(clamp(arm.a.angle,-7,7),0,0)
   arm.cuff.setLocalRotation(pose&&pose.torsion>0?twisted.mul2(pose.poignet[i],qManche):qManche)
   // Poussée : jambe derrière le corps en course, le bas de la jambe du
   // short part vers l'arrière et le dehors (il s'éloigne de la cuisse).
   arm.leg.getLocalRotation().transformVector(arm.genou,genou)
   const dos=-genou.z/genou.length()
   const pousse=run*clamp((dos+.35)/.3)
   arm.shorts.setLocalEulerAngles(-arm.b.angle,0,side*(spread+PO*pousse))
   arm.rear.setLocalEulerAngles(arm.c.angle+PA*pousse,0,side*(spread+PO*pousse))
  }
  const left=tilt(arms[0].leg),right=tilt(arms[1].leg)
  // En pleine flexion, la cuisse soulève encore l’ourlet une fois la
  // correction de frappe saturée. Partager la remontée avec les bras levés.
  const lift=clamp((Math.max(left,right)-94)/12)
  correct.Overhead=Math.max(lift,clamp((Math.max(tilt(arms[0].upper,pose?.ecrit.bras[0].q),tilt(arms[1].upper,pose?.ecrit.bras[1].q))-90)/33))
  correct.KickL=clamp((left-57)/32)
  correct.KickR=clamp((right-57)/32)
  // Pli du coude de la manche longue, de 40 à 110° de flexion.
  correct.ElbowL=clamp((tilt(arms[0].lower)-40)/70)
  correct.ElbowR=clamp((tilt(arms[1].lower)-40)/70)
  // Plis de tension dessinés par le shader : bras en avant de 30 à 80° (sinus
  // 0,5 à 0,98), buste tourné contre le bassin de 6 à 20° (Drape en suit 85 %).
  // Pas de clé de déformation pour eux : 50 ko de modèle pour 8 mm de relief
  // qu'on ne voit pas à la distance de jeu.
  if(tissu){
   correct.ReachL=clamp((tissu.devant(0)-.5)/.48);correct.ReachR=clamp((tissu.devant(1)-.5)/.48)
   const turned=tissu.lacet*deg/.85
   correct.TwistL=clamp((turned-6)/14);correct.TwistR=clamp((-turned-6)/14)
   // Bras levé au-dessus de l'épaule (touche) : mêmes plis, plus ceux du flanc.
   const leveL=clamp((tissu.elevation(0)*deg-95)/40),leveR=clamp((tissu.elevation(1)*deg-95)/40)
   ombres.plis[0]=Math.max(correct.ReachL,leveL);ombres.plis[1]=Math.max(correct.ReachR,leveR)
   // Les plis du ventre se creusent à chaque appui au lieu de rester dessinés.
   ombres.plis[2]=correct.TwistL-correct.TwistR;ombres.plis[3]=correct.Lean*(1-.3*run*(1+Math.sin(2*cycle)))
  }
  const folded=1-.63*Math.min(correct.KickL,correct.KickR)
  for(const s of shapes){
   const weight=s.plie?folded:1
   s.face.setWeight(s.i,correct[s.key]*weight)
  }
  lastCycle=cycle;vx=p.vx;vz=p.vz
  // Remontée de l'ourlet par les clés Overhead (52 mm) et Lean (10 mm).
  ombres.etat.ourlet=.052*correct.Overhead+.01*correct.Lean
  ombres()
 },{
  /** Bords d'ombre envoyés au shader : BORDS × 12 nombres pour la peau, autant pour le short. */
  bords:{peau:ombres.peau,short:ombres.short},
  /** Poids des plis de tension envoyés au shader (bras gauche, bras droit, buste tourné, buste penché). */
  plis:ombres.plis
 })
}
export function clothTargets(root:Entity){
 const types=['Jersey','JerseyLow','Keeper','KeeperLow','Shorts','ShortsLow']
 return types.flatMap(part=>{
  const node=root.findByName(root.name+'_'+part) as Entity|null
  const morph=node?.render?.meshInstances[0].morphInstance
  return morph?[morph]:[]
 })
}
