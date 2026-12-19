import {Quat,Vec3,type GraphNode} from 'playcanvas'
import {Spring,fraction} from './corps/rotations.ts'

// Os de tissu du maillot (squelette 0.10) : pilotes de Drape, Yoke, Back,
// Collar et Bib, et petite simulation par contraintes du bas du maillot.
//
// Le maillot pend du thorax. `Drape` porte tout le bas : il suit la rotation
// du buste par rapport au bassin, avec retard, et l'ourlet glisse donc sur le
// short. Sous lui, 16 particules (8 à mi-hauteur, 8 sur l'ourlet) tiennent à
// 8 ancres par des longes, se repoussent des capsules du corps et donnent leur
// direction aux os `Hem k` et `Hem k Tip`. Le niveau léger n'a pas de
// particules : pilotes sans retard, charnières d'avant (src/tailoring.ts).
//
// Repère de calcul : celui de `Body`. Mètres, radians, secondes.

const PAS=1/120,deg=Math.PI/180
const RC=.28,EG=1.2,EW=1.3*2*Math.PI,EZ=.25,TV=1.4,EO=.6,ER=.3
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x))
const N=8

// ——— Repos, d'après scripts/squelette.mjs ———
/** `Yoke`, articulation de l'épaule et pivot de la clavicule dans le repère de `Chest`, côté gauche. */
const EMPIECEMENT=[.105,.1,0],EPAULE=[.205,.024,0],CLAVICULE=[.025,.065,.03]
/** Longueurs : ancre → mi-hauteur → ourlet. */
const HAUT=[.016,-.128,.014],BAS=[.016,-.153,.013]

// ——— Réglages ———
/** Rappel vers la forme de repos, par sous-pas : 3 % ≈ 3,3 Hz. */
const RAPPEL=.03
/** Vitesse conservée par sous-pas : 0,9 ≈ amortissement 0,33 (0,87 avant : le tissu ne rebondissait pas assez pour se voir). */
const INERTIE=.9
/** Part de l'accélération du joueur transmise au tissu (au freinage : FREIN), et saut de vitesse maximal par image (m/s). */
const ENTRAINEMENT=1.2,FREIN=3,SAUT=1.6
/** Le tissu pend : part de l'inclinaison du buste convertie en déport. */
const PENTE=[26,52]
/** Bornes autour de la position de repos : mi-hauteur, ourlet. */
const BORNE=[.04,.2]
/** L'ourlet de devant a la place de partir loin : rien devant lui. */
const DEVANT=.1
/** Frottement : part du glissement retirée au contact. */
const FROTTEMENT=.4
/** Débattement maximal d'un os d'ourlet. */
const ANGLE=35*deg,AVANT=15*deg

const qA=new Quat(),qB=new Quat(),qC=new Quat(),qD=new Quat(),qE=new Quat()
const vA=new Vec3(),vB=new Vec3(),vC=new Vec3(),vD=new Vec3(),vE=new Vec3()

/** Plus courte rotation qui amène a sur b (non normés). */
function arc(a:Vec3,b:Vec3,out:Quat){
 const w=Math.sqrt(a.lengthSq()*b.lengthSq())+a.dot(b)
 vE.cross(a,b)
 // Vecteurs opposés, ou alignés à mieux qu'un microradian (le repos, aux
 // arrondis du modèle près) : identité exacte.
 if(w<1e-9||vE.lengthSq()<2.5e-13*w*w)return out.set(0,0,0,1)
 return out.set(vE.x,vE.y,vE.z,w).normalize()
}
/** Borne l'angle d'une rotation. */
function borner(q:Quat,max:number){
 const angle=2*Math.acos(clamp(Math.abs(q.w),0,1))
 if(angle>max)q.slerp(Quat.IDENTITY,q,max/angle)
 return q
}
/** Sépare q en lacet autour de Y (renvoyé, radians) et balancement. */
function lacet(q:Quat,balancement:Quat){
 const n=Math.hypot(q.y,q.w)
 if(n<1e-9){balancement.copy(q);return 0}
 const s=q.w<0?-1/n:1/n
 qE.set(0,-q.y*s,0,q.w*s)
 balancement.mul2(q,qE)
 return 2*Math.atan2(q.y*s,q.w*s)
}

/** Capsule de a à b, rayon r ; c et R2 : sphère englobante, pour écarter vite les capsules lointaines. */
type Capsule={a:Vec3,b:Vec3,r:number,cx:number,cy:number,cz:number,R2:number}
const capsule=(r:number):Capsule=>({a:new Vec3(),b:new Vec3(),r,cx:0,cy:0,cz:0,R2:0})
function englober(c:Capsule){
 c.cx=.5*(c.a.x+c.b.x);c.cy=.5*(c.a.y+c.b.y);c.cz=.5*(c.a.z+c.b.z)
 const R=c.r+.5*c.a.distance(c.b);c.R2=R*R
}
export type Etat={
 /** Allure de 0 à 1 et phase de la foulée. */
 run:number,phase:number
 /** Accélération du joueur dans son repère : latérale (+X) et avant (+Z), m/s². */
 ax:number,az:number
 /** Vitesse vers l'avant, de −1 à 1. */
 vent:number
 /** Battement à grande vitesse, de 0 à 1, et horloge du tissu. */
 claque:number,horloge:number
 /** Lacet du joueur depuis l'image précédente, radians. */
 virage:number
 /** Inclinaison du buste vers l'avant, degrés (rampe de la clé Lean). */
 penche:number
}

export function drape(root:GraphNode){
 const node=(k:string)=>root.findByName(k) as GraphNode|null
 const body=node('Body')!,trouve=node('Drape')
 // Ancien modèle sans os de tissu : rien à piloter.
 if(!trouve||!node('YokeL'))return null
 const os:GraphNode=trouve
 const spine=node('Spine')!,chest=node('Chest')!,pelvis=node('Pelvis')!
 const collar=node('Collar')!,bib=node('Bib')!
 const cotes=['L','R'].map((s,i)=>({signe:i?-1:1,yoke:node('Yoke'+s)!,back:node('Back'+s)!,clav:node('Clavicle'+s)!,
  arm:node('Arm'+s)!,thigh:node('Thigh'+s)!,shin:node('Shin'+s)!,cuisse:capsule(.13),fore:node('Forearm'+s)!,hand:node('Hand'+s)!,q:new Quat(),plus:new Quat(),dos:new Quat(),leve:0,haut:EPAULE[1]-CLAVICULE[1],elevation:0,devant:0,
  epaule:new Vec3((i?-1:1)*EPAULE[0],EPAULE[1],EPAULE[2]),
  coude:new Vec3(),d0:new Vec3((i?-1:1)*(EPAULE[0]-EMPIECEMENT[0]),EPAULE[1]-EMPIECEMENT[1],0),
  pivot:new Vec3((i?-1:1)*EMPIECEMENT[0],EMPIECEMENT[1],0),capsule:capsule(.045)}))
 for(const c of cotes)c.coude.copy(c.fore.getLocalPosition()).normalize()
 const hems=Array.from({length:N},(_,k)=>{
  const a=k*Math.PI/4,s=Math.sin(a),c=Math.cos(a)
  return {haut:node('Hem'+k)!,bas:node('Hem'+k+'Tip')!,sin:s,cos:c,
   // Devant, rien n'arrête l'ourlet : il peut partir plus loin (freinage).
   angle:ANGLE+AVANT*Math.max(0,c),
   ancre:new Vec3(.224*s,0,.149*c),d0:new Vec3(HAUT[0]*s,HAUT[1],HAUT[2]*c),e0:new Vec3(BAS[0]*s,BAS[1],BAS[2]*c)}
 })
 const drape0=os.getLocalPosition().clone(),collar0=collar.getLocalPosition().clone()
 const tSpine=spine.getLocalPosition().clone(),tChest=chest.getLocalPosition().clone()
 // Particules : i < 8 à mi-hauteur, i ≥ 8 sur l'ourlet. Repos dans le repère de Drape.
 const repos=new Float64Array(2*N*3),x=new Float64Array(2*N*3),p=new Float64Array(2*N*3),cible=new Float64Array(2*N*3)
 const acc=new Float64Array(4*N),borne=new Float64Array(2*N)
 for(let i=0;i<2*N;i++)borne[i]=BORNE[i<N?0:1]+(i<N?0:DEVANT*Math.max(0,hems[i%N].cos))
 const elan={x:0,v:0},ancres=new Float64Array(N*3),avant=new Float64Array(N*3),foulee=new Float64Array(N),bat=new Float64Array(N),levee=[false,false]
 for(const [k,h] of hems.entries()){
  vA.add2(h.ancre,h.d0);repos.set([vA.x,vA.y,vA.z],3*k)
  vA.add(h.e0);repos.set([vA.x,vA.y,vA.z],3*(k+N))
 }
 const dist=(i:number,j:number)=>Math.hypot(repos[3*i]-repos[3*j],repos[3*i+1]-repos[3*j+1],repos[3*i+2]-repos[3*j+2])
 // Contraintes de distance : i, j, longueur, raideur à l'étirement, raideur à la compression.
 const liens:number[]=[]
 const lier=(i:number,j:number,etire:number,comprime:number)=>liens.push(i,j,dist(i,j),etire,comprime)
 for(let k=0;k<N;k++){
  const n=(k+1)%N,m=(k+2)%N
  lier(k,k+N,1,1)
  lier(k,n,1,.25);lier(k+N,n+N,1,.25)
  lier(k,n+N,.5,0);lier(n,k+N,.5,0)
  lier(k,m,.1,.1);lier(k+N,m+N,.1,.1)
 }
 // Tableaux typés : des indices entiers et des réels séparés (un indice lu comme réel ralentit l'accès au tableau).
 const L=liens.length/5,lI=new Int32Array(L),lJ=new Int32Array(L),lL=new Float64Array(L),lE=new Float64Array(L),lC=new Float64Array(L),lW=new Float64Array(L)
 for(let c=0;c<L;c++){
  const i=liens[5*c],j=liens[5*c+1]
  // La particule de mi-hauteur tient à son ancre : elle bouge moins.
  lI[c]=3*i;lJ[c]=3*j;lL[c]=liens[5*c+2];lE[c]=liens[5*c+3];lC[c]=liens[5*c+4];lW[c]=i<N&&j>=N?.3:.5
 }
 const long=[Math.hypot(...HAUT),Math.hypot(...HAUT)+Math.hypot(...BAS)]
 // Capsules du corps, dans le repère de leur os puis dans celui de Body.
 const bassin=capsule(.16),ventre=capsule(.115),cotesCage=capsule(.13)
 const yaw=new Spring(.09),retard=new Spring(.16),dx=new Spring(.09),dz=new Spring(.09),bavette=new Spring(.11)
 const penche=new Quat(),qDrape=new Quat(),pDrape=new Vec3(),qBuste=new Quat(),pBuste=new Vec3()
 let pret=false,avance=0
 const versBody=(local:Vec3,out:Vec3)=>qDrape.transformVector(local,out).add(pDrape)

 /** Pilotes des os du haut et de Drape. `leger` : sans retard ni plastron. */
 function piloter(dt:number,e:Etat,leger:boolean,coupure:boolean){
  // Parts des retards de l'image, calculées une fois (sans fermeture créée à chaque image).
  const net=leger||coupure,k07=net?1:fraction(dt,.07/Math.LN2),k08=net?1:fraction(dt,.08/Math.LN2),k09=net?1:fraction(dt,.09/Math.LN2)
  // Buste par rapport au bassin : Body → Spine → Chest.
  qBuste.mul2(spine.getLocalRotation(),chest.getLocalRotation())
  spine.getLocalRotation().transformVector(tChest,pBuste).add(tSpine)
  const tour=lacet(qBuste,qA)
  if(leger||coupure){yaw.x=.85*tour;yaw.v=0;dx.x=.8*clamp(pBuste.x,-.04,.04);dx.v=0;dz.x=.8*clamp(pBuste.z,-.04,.04);dz.v=0}
  else{yaw.follow(.85*tour,dt);dx.follow(.8*clamp(pBuste.x,-.04,.04),dt);dz.follow(.8*clamp(pBuste.z,-.04,.04),dt)}
  // Le joueur tourne : le bas du maillot garde un temps son orientation
  // dans le monde, puis rattrape le buste (demi-tour, crochet). Lacet total
  // de Drape borné à 14° : au-delà, le bas du maillot entre dans le short.
  if(leger||coupure){retard.x=retard.v=0}
  else{retard.x=clamp(retard.x-e.virage,-RC,RC);retard.follow(0,dt)}
  penche.slerp(penche,qB.slerp(Quat.IDENTITY,qA,.3),k09)
  qDrape.copy(penche).mul(qB.setFromAxisAngle(Vec3.UP,clamp(yaw.x+retard.x,-.25,.25)/deg))
  pDrape.set(drape0.x+dx.x,drape0.y,drape0.z+dz.x)
  os.setLocalRotation(qDrape);os.setLocalPosition(pDrape)
  // Empiècements : l'épaule du maillot suit la clavicule comme la peau qu'elle
  // couvre (même rotation autour du même pivot), monte encore un peu quand le
  // bras se lève et avance avec lui. L'épaule pousse le tissu sans retard ;
  // il redescend après elle.
  let leve=0
  for(const c of cotes){
   const qClav=c.clav.getLocalRotation(),tClav=c.clav.getLocalPosition()
   // Direction du bras dans le repère du buste.
   qB.mul2(qClav,c.arm.getLocalRotation()).transformVector(c.coude,vC)
   const elevation=Math.acos(clamp(-vC.y,-1,1))
   const monte=clamp(.2*(elevation-45*deg),0,14*deg),devant=clamp(vC.z-c.coude.z,-1,1)
   c.elevation=elevation;c.devant=devant
   // Part de la clavicule : sans retard à la montée, 70 ms à la descente.
   vA.sub2(c.epaule,tClav)
   qClav.transformVector(vA,vD)
   if(leger||coupure||vD.y>=c.haut)c.q.copy(qClav)
   else c.q.slerp(c.q,qClav,k07)
   c.q.transformVector(vA,vD)
   c.haut=vD.y
   c.leve=vD.y-vA.y
   // Part du bras : l'épaule du maillot monte encore un peu et avance avec lui.
   qC.setFromEulerAngles(0,-c.signe*6*devant,c.signe*monte/deg)
   c.plus.slerp(c.plus,qC,k07)
   c.plus.transformVector(c.d0,vD)
   c.leve+=vD.y-c.d0.y
   leve+=.5*Math.max(0,c.leve)
   c.yoke.setLocalRotation(qA.mul2(c.q,c.plus))
   // Pivot effectif : celui de la clavicule.
   c.yoke.setLocalPosition(c.q.transformVector(vA.sub2(c.pivot,tClav),vA).add(tClav))
   // Dos : panneau tendu quand le bras avance, pli au milieu quand il recule,
   // et battement à chaque appui en course.
   const tire=devant>0?-8*devant:-6*devant,bat=2.5*e.run*Math.sin(2*e.phase+.6)
   qC.setFromEulerAngles(bat,c.signe*tire,0)
   c.dos.slerp(c.dos,qC,k08)
   c.back.setLocalRotation(c.dos)
  }
  // Col : il reste sur les épaules et monte de la moitié de leur levée.
  // Buste penché, il pend vers l'avant : il s'écarte du haut du torse au lieu d'y entrer.
  collar.setLocalPosition(collar0.x,collar0.y+clamp(.5*leve,0,.015),collar0.z+.012*e.penche)
  collar.setLocalEulerAngles(2*e.penche,0,0)
  // Plastron : le devant pend du thorax. Il s'écarte du ventre quand le
  // buste penche et rebondit à chaque appui.
  if(leger){bib.setLocalRotation(Quat.IDENTITY);bavette.x=bavette.v=0}
  else{
   const but=-9*e.penche-1.6*e.run*(1+Math.sin(2*e.phase+1.1))
   if(coupure){bavette.x=but;bavette.v=0}else bavette.follow(but,dt)
   bib.setLocalEulerAngles(bavette.x,0,0)
  }
 }

 function capsules(){
  // Bassin et short, ventre et reins, côtes : capsules transversales.
  // Celle du bassin dépasse le short de 15 mm : posée à sa surface (rayon 0,125), elle laissait l'ourlet entrer
  // dans le dos du short quand le buste se redresse en course (24 poses de course sur 925, étages du corps actifs).
  const qP=pelvis.getLocalRotation(),tP=pelvis.getLocalPosition()
  qP.transformVector(vA.set(.075,.02,0),bassin.a).add(tP);qP.transformVector(vA.set(-.075,.02,0),bassin.b).add(tP)
  const qS=spine.getLocalRotation()
  qS.transformVector(vA.set(.055,0,0),ventre.a).add(tSpine);qS.transformVector(vA.set(-.055,0,0),ventre.b).add(tSpine)
  qBuste.transformVector(vA.set(.075,-.04,0),cotesCage.a).add(pBuste);qBuste.transformVector(vA.set(-.075,-.04,0),cotesCage.b).add(pBuste)
  // Avant-bras : du coude au poignet, dans le repère de Body, par la chaîne
  // Spine → Chest → Clavicle → Arm → Forearm des rotations locales : pas de
  // matrice monde à recalculer en cours d'image.
  for(const c of cotes){
   qA.mul2(qBuste,c.clav.getLocalRotation())
   qA.transformVector(c.arm.getLocalPosition(),vA).add(qBuste.transformVector(c.clav.getLocalPosition(),vB).add(pBuste))
   qA.mul(c.arm.getLocalRotation())
   qA.transformVector(c.fore.getLocalPosition(),c.capsule.a).add(vA)
   qA.mul(c.fore.getLocalRotation()).transformVector(c.hand.getLocalPosition(),c.capsule.b).add(c.capsule.a)
   // Cuisse, du haut de la jambe du short au genou : rayon du short + 25 mm.
   // Body → Pelvis → Thigh, par les rotations locales : pas de matrice monde.
   qP.transformVector(c.thigh.getLocalPosition(),c.cuisse.a).add(tP)
   qA.mul2(qP,c.thigh.getLocalRotation()).transformVector(c.shin.getLocalPosition(),c.cuisse.b).add(c.cuisse.a)
  }
  levee[0]=cotes[0].cuisse.b.y-cotes[0].cuisse.a.y>-.32;levee[1]=cotes[1].cuisse.b.y-cotes[1].cuisse.a.y>-.32
  englober(bassin);englober(ventre);englober(cotesCage)
  for(const c of cotes){englober(c.capsule);englober(c.cuisse)}
 }
 /** Particule (indice o = 3 i) dans la sphère englobante de la capsule. */
 const pres=(o:number,c:Capsule)=>{
  const ex=x[o]-c.cx,ey=x[o+1]-c.cy,ez=x[o+2]-c.cz
  return ex*ex+ey*ey+ez*ez<=c.R2
 }
 /** Sort la particule i de la capsule, avec frottement. */
 function repousser(i:number,c:Capsule){
  const o=3*i,ex=x[o]-c.cx,ey=x[o+1]-c.cy,ez=x[o+2]-c.cz
  if(ex*ex+ey*ey+ez*ez>c.R2)return
  const ax=c.a.x,ay=c.a.y,az=c.a.z,bx=c.b.x-ax,by=c.b.y-ay,bz=c.b.z-az
  const l=bx*bx+by*by+bz*bz
  const t=l>1e-12?clamp(((x[o]-ax)*bx+(x[o+1]-ay)*by+(x[o+2]-az)*bz)/l):0
  const ux=x[o]-ax-t*bx,uy=x[o+1]-ay-t*by,uz=x[o+2]-az-t*bz,d=Math.sqrt(ux*ux+uy*uy+uz*uz)
  if(d>=c.r||d<1e-9)return
  const s=(c.r-d)/d
  x[o]+=ux*s;x[o+1]+=uy*s;x[o+2]+=uz*s
  // Frottement : la vitesse tangentielle perd une part de sa valeur.
  const nx=ux/d,ny=uy/d,nz=uz/d
  const wx=x[o]-p[o],wy=x[o+1]-p[o+1],wz=x[o+2]-p[o+2],wn=wx*nx+wy*ny+wz*nz
  p[o]+=FROTTEMENT*(wx-wn*nx);p[o+1]+=FROTTEMENT*(wy-wn*ny);p[o+2]+=FROTTEMENT*(wz-wn*nz)
 }
 function poserAncres(){
  for(let k=0;k<N;k++){
   versBody(hems[k].ancre,vA)
   ancres[3*k]=vA.x;ancres[3*k+1]=vA.y;ancres[3*k+2]=vA.z
  }
  // Le bas libre tourne encore après Drape (demi-tour) et part devant au
  // freinage : la forme visée se déplace, les particules la suivent avec
  // leur retard, les capsules du corps les arrêtent. Tout ce qui est grand
  // va vers l'extérieur (évasement) : un mouvement vers le dehors ne peut pas
  // traverser le short ; vers l'avant, seul le devant part loin.
  const tour=clamp(TV*retard.x,-.45,.45)-clamp(yaw.x+retard.x,-.25,.25)+clamp(yaw.x,-.25,.25),co=Math.cos(tour),si=Math.sin(tour)
  const evase=EO*Math.max(0,elan.x)+ER*Math.abs(retard.x)
  for(let i=0;i<2*N;i++){
   versBody(vA.set(repos[3*i],repos[3*i+1],repos[3*i+2]),vB)
   const h=hems[i%N],g=i<N?.45:1,f=g*clamp(.5+h.cos),rx=vB.x-pDrape.x,rz=vB.z-pDrape.z
   cible[3*i]=pDrape.x+rx*co+rz*si+g*evase*h.sin
   cible[3*i+1]=vB.y+.35*f*Math.max(0,elan.x)+.3*g*evase
   cible[3*i+2]=pDrape.z+rz*co-rx*si+f*elan.x+g*evase*h.cos
  }
 }
 function remettre(){
  elan.x=elan.v=0
  poserAncres()
  x.set(cible);p.set(cible);avant.set(ancres)
  avance=0;pret=true
 }
 function ecrire(){
  qD.copy(qDrape).conjugate()
  for(let k=0;k<N;k++){
   const h=hems[k]
   // Particule de mi-hauteur dans le repère de Drape, puis direction depuis le pivot.
   qD.transformVector(vA.set(x[3*k]-pDrape.x,x[3*k+1]-pDrape.y,x[3*k+2]-pDrape.z),vA)
   borner(arc(h.d0,vB.sub2(vA,h.ancre),qA),h.angle)
   h.haut.setLocalRotation(qA)
   // Pointe : depuis le pivot réel de Tip, dans le repère de Hem.
   const o=3*(k+N)
   qD.transformVector(vA.set(x[o]-pDrape.x,x[o+1]-pDrape.y,x[o+2]-pDrape.z),vA)
   qA.transformVector(h.d0,vC).add(h.ancre)
   qB.copy(qA).conjugate().transformVector(vB.sub2(vA,vC),vB)
   h.bas.setLocalRotation(borner(arc(h.e0,vB,qC),h.angle))
  }
 }

 /** Une image. Renvoie faux quand il n'y a pas de particules à ce niveau. */
 function avancer(dt:number,e:Etat,leger:boolean,coupure:boolean){
  piloter(dt,e,leger,coupure)
  if(leger){pret=false;return false}
  if(coupure||!pret){remettre();ecrire();return true}
  capsules()
  // Élan : oscillateur sous-amorti poussé par la décélération. L'ourlet part
  // devant, revient, repasse un peu derrière.
  {const freine=Math.max(0,-clamp(e.az,-60,60))
   elan.v+=(EG*freine-EW*EW*elan.x-2*EZ*EW*elan.v)*dt;elan.x=clamp(elan.x+elan.v*dt,-.04,.2)}
  avant.set(ancres)
  poserAncres()
  // Le joueur tourne : dans son repère, le tissu libre reste en arrière.
  const tour=-.7*clamp(e.virage,-.2,.2),co=Math.cos(tour),si=Math.sin(tour)
  for(let i=0;i<2*N;i++){
   const o=3*i,rx=x[o],rz=x[o+2],qx=p[o],qz=p[o+2]
   x[o]=rx*co+rz*si;x[o+2]=rz*co-rx*si;p[o]=qx*co+qz*si;p[o+2]=qz*co-qx*si
  }
  // Pesanteur dans le repère de Body, moins celle du repos : le tissu pend.
  qA.copy(body.getLocalRotation()).conjugate().transformVector(Vec3.DOWN,vA)
  const gx=vA.x,gz=vA.z
  const limite=SAUT/Math.max(dt,PAS)
  // Au freinage l'ourlet part devant, dans le vide : entraînement fort. À
  // l'accélération il recule contre le short : entraînement d'origine.
  const az=clamp(e.az,-limite,limite)
  const fx=-ENTRAINEMENT*clamp(e.ax,-limite,limite),fz=-(az<0?FREIN:ENTRAINEMENT)*az-10*e.vent
  // Foulée : une valeur par pan et par image, pas par sous-pas.
  for(let k=0;k<N;k++)foulee[k]=.3+Math.sin(e.phase+.84*k)
  // Pseudo-forces de chaque particule pour l'image (la rangée de l'ourlet est refaite à chaque sous-pas s'il bat).
  for(let i=0;i<2*N;i++){
   const rang=i<N?0:1,h=hems[i%N]
   const roulis=e.run*(rang?13.5:6)*foulee[i%N]+0
   acc[2*i]=fx+PENTE[rang]*gx+roulis*h.sin;acc[2*i+1]=fz+PENTE[rang]*gz+roulis*h.cos
  }
  avance+=dt
  let pas=0
  const total=Math.min(3,Math.floor(avance/PAS+1e-9))
  while(avance+1e-9>=PAS){
   avance-=PAS
   if(pas>=3)continue
   pas++
   const u=pas/total,horloge=e.horloge-avance
   // Battement à grande vitesse : seul terme qui change d'un sous-pas à l'autre.
   if(e.claque>0)for(let k=0;k<N;k++)bat[k]=17*e.claque*Math.sin(horloge*45.24+2*k)
   // 1. Ancres interpolées entre l'image précédente et celle-ci.
   // 2. Verlet : inertie, pseudo-forces, rappel vers le repos. Le battement ne change que la rangée de l'ourlet.
   if(e.claque>0)for(let i=N;i<2*N;i++){
    const h=hems[i-N],roulis=e.run*13.5*foulee[i-N]+bat[i-N]
    acc[2*i]=fx+PENTE[1]*gx+roulis*h.sin;acc[2*i+1]=fz+PENTE[1]*gz+roulis*h.cos
   }
   for(let i=0;i<2*N;i++){
    const o=3*i,accX=acc[2*i],accZ=acc[2*i+1]
    const x0=x[o],x1=x[o+1],x2=x[o+2]
    x[o]=x0+(x0-p[o])*INERTIE+accX*PAS*PAS+RAPPEL*(cible[o]-x0)
    x[o+1]=x1+(x1-p[o+1])*INERTIE+RAPPEL*(cible[o+1]-x1)
    x[o+2]=x2+(x2-p[o+2])*INERTIE+accZ*PAS*PAS+RAPPEL*(cible[o+2]-x2)
    p[o]=x0;p[o+1]=x1;p[o+2]=x2
   }
   // 3. Contraintes, des ancres vers l'ourlet.
   for(let k=0;k<N;k++){
    const a=3*k,o=3*k
    const ax=avant[a]+(ancres[a]-avant[a])*u,ay=avant[a+1]+(ancres[a+1]-avant[a+1])*u,az=avant[a+2]+(ancres[a+2]-avant[a+2])*u
    const ux=x[o]-ax,uy=x[o+1]-ay,uz=x[o+2]-az,d=Math.sqrt(ux*ux+uy*uy+uz*uz)
    if(d>1e-9){const s=long[0]/d;x[o]=ax+ux*s;x[o+1]=ay+uy*s;x[o+2]=az+uz*s}
   }
   for(let c=0;c<L;c++){
    const i=lI[c],j=lJ[c],l=lL[c]
    const ux=x[j]-x[i],uy=x[j+1]-x[i+1],uz=x[j+2]-x[i+2],d=Math.sqrt(ux*ux+uy*uy+uz*uz)
    if(d<1e-9)continue
    const raideur=d>l?lE[c]:lC[c]
    if(!raideur)continue
    const wi=lW[c],s=raideur*(d-l)/d
    x[i]+=wi*s*ux;x[i+1]+=wi*s*uy;x[i+2]+=wi*s*uz
    x[j]-=(1-wi)*s*ux;x[j+1]-=(1-wi)*s*uy;x[j+2]-=(1-wi)*s*uz
   }
   // Longes : jamais plus loin de l'ancre que le chemin au repos + 3 %.
   for(let i=N;i<2*N;i++){
    const a=3*(i-N),o=3*i,ux=x[o]-ancres[a],uy=x[o+1]-ancres[a+1],uz=x[o+2]-ancres[a+2],d=Math.sqrt(ux*ux+uy*uy+uz*uz),max=1.03*long[1]
    if(d>max){const s=max/d;x[o]=ancres[a]+ux*s;x[o+1]=ancres[a+1]+uy*s;x[o+2]=ancres[a+2]+uz*s}
   }
   // 4. Capsules puis bornes autour du repos.
   for(let i=0;i<2*N;i++){
    const o=3*i
    // Test de la sphère englobante avant l'appel : la plupart des capsules sont loin.
    if(i<N){if(pres(o,cotesCage))repousser(i,cotesCage);if(pres(o,ventre))repousser(i,ventre)}
    else if(pres(o,bassin))repousser(i,bassin)
    // Cuisse levée (tacle glissé, frappe en course) : l'ourlet passe devant.
    // Cuisse pendante (flexion sous 37°) : trop loin de l'ourlet, pas de test.
    if(levee[0]&&pres(o,cotes[0].cuisse))repousser(i,cotes[0].cuisse)
    if(levee[1]&&pres(o,cotes[1].cuisse))repousser(i,cotes[1].cuisse)
    const k=i%N
    if(k>=1&&k<=3){if(pres(o,cotes[0].capsule))repousser(i,cotes[0].capsule)}
    else if(k>=5&&pres(o,cotes[1].capsule))repousser(i,cotes[1].capsule)
    const ux=x[o]-cible[o],uy=x[o+1]-cible[o+1],uz=x[o+2]-cible[o+2],d=Math.sqrt(ux*ux+uy*uy+uz*uz),max=borne[i]
    if(d>max){
     const s=max/d
     x[o]=cible[o]+ux*s;x[o+1]=cible[o+1]+uy*s;x[o+2]=cible[o+2]+uz*s
     for(let c=0;c<3;c++)p[o+c]=x[o+c]-(x[o+c]-p[o+c])*.5
    }
   }
  }
  ecrire()
  return true
 }
 return {avancer,
  /** Lacet de Drape par rapport au bassin, radians : les charnières du niveau léger en tiennent compte. */
  get lacet(){return yaw.x},
  /** Levée de chaque épaule du maillot, mètres, et élévation de chaque bras, radians. */
  levee:(k:number)=>cotes[k].leve,elevation:(k:number)=>cotes[k].elevation,
  /** Part du bras tournée vers l'avant, de −1 à 1 (sinus de la flexion). */
  devant:(k:number)=>cotes[k].devant,
  particules:x,cible}
}
