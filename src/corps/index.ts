import {Quat,Vec3,type GraphNode} from 'playcanvas'
import {nuque} from '../neck.ts'
import {autour,composer,exprimer,separer,torsionBras} from './rotations.ts'
import * as tronc from './tronc.ts'
import * as epaules from './epaules.ts'
import * as secondaire from './secondaire.ts'
import * as gardien from './gardien.ts'

// Couche « corps » du squelette 0.10.
//
// Le code de jeu pose les personnages comme avant la 0.10 : il écrit les
// rotations locales de Arm, Forearm, Hand et Head, et la position locale de
// Arm, dans le repère de Body. Entre `reprendre` et `appliquer` (la « phase
// de jeu »), le squelette lui présente ce repère : Spine, Chest, Neck et
// Clavicle ont une rotation nulle, et Clavicle est rabattue sur l'origine de
// Body. Lectures et écritures, locales ou monde, valent donc ce qu'elles
// valaient quand Arm et Head étaient des enfants de Body.
//
// `appliquer` remet la hiérarchie en place, donne au tronc et aux clavicules
// la pose décidée par les points d'extension, puis ré-exprime tête, cou et
// bras pour qu'ils gardent la pose monde que le jeu a écrite.

/** Parts de torsion. Mêmes valeurs que scripts/squelette.mjs (test `squelette`). */
export const TORSION={bras:.25,avantBras:[1/3,2/3]}

/** De loin le joueur fait 40 à 70 pixels : comme en dessin animé, les gestes s'amplifient avec la distance à la
 * caméra. Facteur 1 jusqu'à `pres` mètres, `max` à partir de `pres + plage`, lissé. */
export const EXAGERATION={pres:8,plage:14,max:1.6}
export function exageration(loin:number|undefined){
 if(loin===undefined)return 1
 const u=Math.max(0,Math.min(1,(loin-EXAGERATION.pres)/EXAGERATION.plage))
 return 1+(EXAGERATION.max-1)*u*u*(3-2*u)
}
export type Etat={
 /** Gardien sur sa ligne ou posé par keeperPose. */
 gardien:boolean
 /** Plongeon du gardien, de −1 à 1 (signe = côté). */
 plongeon:number
 /** Ballon dans les mains : touche armée, prise du gardien, ramassage. */
 tientBallon:boolean
 /** Lancer de touche : 1 au lâcher, 0 à la fin du geste. */
 touche:number
 /** Enveloppe de la frappe, de 0 à 1. */
 frappe:number
 /** Tir chargé ou spéciale, de 0 à 1. */
 charge:number
 /** Fente ou tacle, de 0 à 1. */
 tacle:number
 /** Duel, tacle glissé ou chute posés par duels.ts. */
 duel:boolean
 /** Tireur ou gardien d'un penalty. */
 penalty:boolean
 /** Gros plan de célébration (celebration.ts pose tout le corps). */
 celebration:boolean
 /** Joueur qui va chercher ou rapporte le ballon (pickupPose.ts). */
 ramassage:boolean
 /** Porteur du ballon au pied. */
 porteur:boolean
 /** Centre du ballon tenu à deux mains pour une touche, repère monde, ou null : les paumes le prennent par les côtés. */
 ballon?:{x:number,y:number,z:number}|null
 /** Mains posées sur un objet que le jeu place lui-même (coupe portée à deux mains) : les poignets restent où le
  * jeu les a mis, sans geste de touche ni de gardien. */
 prise?:boolean
 /** Poids de la célébration du buste, de 0 à 1 (1 si absent) : un geste filmé sans coupure la fait entrer en fondu. */
 fete?:number
}
export type Contexte={
 /** Durée de l'image en secondes. */
 dt:number
 /** Emplacement du personnage, de 0 à 7. */
 id:number
 /** Horloge du rendu en secondes. */
 horloge:number
 /** Vitesse et accélération en repère monde, m/s et m/s². */
 vitesse:{x:number,z:number}
 acceleration:{x:number,z:number}
 /** Allure de 0 à 1 (1 à 4,65 m/s et au-delà), déjà lissée. */
 allure:number
 /** Phase de la foulée en radians (pied gauche en avant à π/2). */
 phase:number
 /** Écart en radians entre le cap voulu et le cap affiché. */
 virage:number
 /** Cap affiché en radians autour de Y. */
 cap:number
 /** Distance à la caméra en mètres, si le jeu la donne : de loin, les gestes sont exagérés (EXAGERATION). */
 loin?:number
 /** Point regardé, repère monde, ou null. */
 regard:{x:number,y:number,z:number}|null
 /** Geste libre : locomotion, sans duel, garde, prise, touche, penalty, frappe ni fente. */
 libre:boolean
 /** Première image d'une séquence ou personnage replacé : les ressorts des points d'extension repartent de leur cible. */
 coupure:boolean
 etat:Etat
}
export type Entree=Omit<Contexte,'dt'|'acceleration'|'etat'|'coupure'>&{etat?:Partial<Etat>,coupure?:boolean}

export type Bras={
 /** Arm : position, rotation et échelle locales, repère de Body. */
 p:Vec3,q:Quat,s:Vec3
 /** Forearm : rotation et échelle locales. */
 avant:{q:Quat,s:Vec3}
 /** Hand : rotation locale. */
 main:Quat
}
export type Tete={p:Vec3,q:Quat}
export type Pose={
 /** Ce que le jeu a écrit pendant la phase de jeu. Lecture seule. */
 ecrit:{bras:[Bras,Bras],tete:Tete}
 /** Copie de travail de `ecrit`, que les points d'extension retouchent. */
 bras:[Bras,Bras]
 tete:Tete
 /** Pelvis : position et rotation locales. Repos : zéro et identité. */
 bassin:{p:Vec3,q:Quat}
 /** Spine et Chest : rotations locales. */
 colonne:Quat
 buste:Quat
 /** Neck : rotation dans le repère de Body. */
 cou:Quat
 /** ClavicleL, ClavicleR : rotations locales. Repos : identité. */
 clavicules:[Quat,Quat]
 /** 0 : tête et bras gardent la pose monde écrite par le jeu. 1 : ils sont portés par le buste et la clavicule. */
 suivi:{bras:number,tete:number}
 /** 0 : Neck et Head restent à la place que le jeu leur donne dans le repère de Body. 1 : ils sont au bout de la
  * chaîne (Chest → Neck → Head), l'orientation restant celle de `cou` et de `tete.q`. */
 attache:{tete:number}
 /** 0 : torsion entière dans Arm et Forearm. 1 : répartie sur les os de torsion. */
 torsion:number
 /** Sortie : rotation à appliquer avant la rotation locale de Sleeve pour qu'elle ne suive pas la torsion du bras. */
 detorsion:[Quat,Quat]
 /** Sortie : part de la pronation que suit le poignet de la manche longue (celle de ForearmTwist2), à appliquer
  * avant la rotation locale de Cuff. La couche l'écrit déjà dans Cuff ; le tissu la compose avec son battement. */
 poignet:[Quat,Quat]
}
export type Corps={
 /** Faux pour un modèle sans clavicules (ancien players.glb) : la couche ne fait rien. */
 actif:boolean
 racine:GraphNode
 os:Record<string,GraphNode>
 pose:Pose
 /** Demandes du jeu pour le tronc, remises à zéro par `reprendre`. `foulee` : ce que stride.ts a déjà donné
  * à Body pour la foulée (lacet et roulis du bassin en degrés, vitesse lissée en m/s), `connue` s'il a posé l'image ;
  * `frein` et `elan` : trace de la vitesse perdue et gagnée, 1 pour un arrêt ou un départ à pleine vitesse. */
 demande:{buste:Quat,foulee:{connue:boolean,lacet:number,roulis:number,vitesse:number,frein:number,elan:number,
  /** Demi-tour (stride.ts, VOLTE) : poids de 0 à 1, sens (+1 : vers la gauche), avancée du pivot de 0 à 1, et
   * écart en radians entre le cap voulu et celui du corps. */
  volte:number,sens:number,pivot:number,retard:number}}
 /** Réglages durables du personnage, recopiés dans `pose` avant les points d'extension. `torsion` : 1 répartit la
  * torsion sur les os de torsion, 0 la laisse dans Arm et Forearm. `etages` à faux : tronc, épaules, secondaire et
  * gardien ne sont pas appelés et la torsion n'est pas répartie, la couche rend la pose d'avant la 0.10. */
 reglages:{torsion:number,etages:boolean}
 /** Positions de repos lues sur le modèle, repère du parent sauf mention. Lecture seule. */
 repos:{colonne:Vec3,buste:Vec3,cou:Vec3,tete:Vec3,
  bras:Array<{clavicule:Vec3,/** Clavicle dans le repère de Body. */ancrage:Vec3,/** Arm dans le repère de Body. */epaule:Vec3,coude:Vec3,poignet:Vec3}>}
 /** États propres aux points d'extension. */
 memoire:{tronc:ReturnType<typeof tronc.memoire>,epaules:ReturnType<typeof epaules.memoire>,
  secondaire:ReturnType<typeof secondaire.memoire>,gardien:ReturnType<typeof gardien.memoire>}
 /** Vrai entre `reprendre` et `appliquer`. */
 jeu:boolean
 /** Exagération des gestes selon la distance à la caméra : 1 de près, jusqu'à EXAGERATION.max de loin. Calculée à
  * chaque application ; stride.ts lit la valeur de l'image précédente. */
 exageration:number
 /** Nombre d'applications : deux poses de suite ont des numéros qui se suivent. */
 image:number
 reprendre():void
 appliquer(dt:number,ctx:Entree):void
}

const registre=new WeakMap<GraphNode,Corps>()
/** Couche du personnage dont `racine` est la racine (P0 à P7), si elle existe. */
export const corpsDe=(racine:GraphNode)=>registre.get(racine)

const repos:Etat={gardien:false,plongeon:0,tientBallon:false,touche:0,frappe:0,charge:0,tacle:0,duel:false,
 penalty:false,celebration:false,ramassage:false,porteur:false,ballon:null,prise:false,fete:1}
const membre=():Bras=>({p:new Vec3(),q:new Quat(),s:new Vec3(1,1,1),avant:{q:new Quat(),s:new Vec3(1,1,1)},main:new Quat()})
function copier(a:Bras,b:Bras){
 a.p.copy(b.p);a.q.copy(b.q);a.s.copy(b.s);a.avant.q.copy(b.avant.q);a.avant.s.copy(b.avant.s);a.main.copy(b.main)
}
const qC=new Quat(),tC=new Vec3(),qN=new Quat(),tN=new Vec3(),qK=new Quat(),tK=new Vec3(),qL=new Quat(),tL=new Vec3()
const qA=new Quat(),qB=new Quat(),vA=new Vec3(),axe=new Vec3(),angles=new Vec3()

/** Crée la couche d'un personnage et le met en phase de jeu. */
export function creerCorps(racine:GraphNode):Corps{
 const trouver=(nom:string)=>racine.findByName(nom) as GraphNode|null
 const noms=['Body','Pelvis','Spine','Chest','Neck','ClavicleL','ClavicleR','ArmL','ArmR','ArmTwistL','ArmTwistR',
  'ForearmL','ForearmR','ForearmTwist1L','ForearmTwist1R','ForearmTwist2L','ForearmTwist2R','HandL','HandR','SleeveL','SleeveR','CuffL','CuffR']
 const os=Object.fromEntries(noms.map(n=>[n,trouver(n)])) as Record<string,GraphNode>
 os.Head=(trouver(racine.name+'_Head')??trouver('Head'))!
 const pose:Pose={
  ecrit:{bras:[membre(),membre()],tete:{p:new Vec3(),q:new Quat()}},
  bras:[membre(),membre()],tete:{p:new Vec3(),q:new Quat()},
  bassin:{p:new Vec3(),q:new Quat()},colonne:new Quat(),buste:new Quat(),cou:new Quat(),
  clavicules:[new Quat(),new Quat()],suivi:{bras:0,tete:0},attache:{tete:0},torsion:0,detorsion:[new Quat(),new Quat()],poignet:[new Quat(),new Quat()]
 }
 const c:Corps={actif:!!os.ClavicleL&&!!os.Pelvis,racine,os,pose,
  demande:{buste:new Quat(),foulee:{connue:false,lacet:0,roulis:0,vitesse:0,frein:0,elan:0,volte:0,sens:1,pivot:0,retard:0}},reglages:{torsion:1,etages:true},exageration:1,
  repos:{colonne:new Vec3(),buste:new Vec3(),cou:new Vec3(),tete:new Vec3(),bras:[]},
  memoire:{tronc:tronc.memoire(),epaules:epaules.memoire(),secondaire:secondaire.memoire(),gardien:gardien.memoire()},
  jeu:false,image:0,reprendre(){},appliquer(){}}
 registre.set(racine,c)
 if(!c.actif)return c
 const cotes=['L','R'] as const
 // Positions au repos, lues une fois sur le modèle chargé.
 const tSpine=os.Spine.getLocalPosition().clone(),tChest=os.Chest.getLocalPosition().clone()
 const tNeck=os.Neck.getLocalPosition().clone(),tHead=os.Head.getLocalPosition().clone()
 const buste=tSpine.clone().add(tChest),neckBody=buste.clone().add(tNeck)
 const rabat=buste.clone().mulScalar(-1)
 const bras=cotes.map(s=>{
  const clavicule=os['Clavicle'+s],haut=os['Arm'+s],bas=os['Forearm'+s],main=os['Hand'+s],manche=os['Sleeve'+s]
  const tClav=clavicule.getLocalPosition().clone()
  return {clavicule,haut,bas,main,manche,tClav,clavBody:buste.clone().add(tClav),
   retenue:os['ArmTwist'+s],tiers:[os['ForearmTwist1'+s],os['ForearmTwist2'+s]],revers:os['Cuff'+s] as GraphNode|null,
   coude:bas.getLocalPosition().clone(),poignet:main.getLocalPosition().clone(),tManche:manche.getLocalPosition().clone()}
 })
 c.repos.colonne.copy(tSpine);c.repos.buste.copy(tChest);c.repos.cou.copy(tNeck);c.repos.tete.copy(tHead)
 c.repos.bras=bras.map(b=>({clavicule:b.tClav,ancrage:b.clavBody,epaule:b.clavBody.clone().add(b.haut.getLocalPosition()),coude:b.coude,poignet:b.poignet}))
 // Pose de repos, telle que le jeu l'aurait écrite.
 for(const [k,b] of bras.entries()){
  const e=pose.ecrit.bras[k]
  e.p.add2(b.clavBody,b.haut.getLocalPosition());e.q.copy(b.haut.getLocalRotation());e.s.copy(b.haut.getLocalScale())
  e.avant.q.copy(b.bas.getLocalRotation());e.avant.s.copy(b.bas.getLocalScale());e.main.copy(b.main.getLocalRotation())
 }
 pose.ecrit.tete.q.copy(os.Head.getLocalRotation())
 pose.ecrit.tete.p.add2(neckBody,tHead)
 const cou=nuque()
 const vitesse={x:0,z:0,connue:false},acceleration={x:0,z:0},etat:Etat={...repos}

 c.reprendre=()=>{
  if(c.jeu)return
  c.jeu=true
  c.demande.buste.set(0,0,0,1)
  const f=c.demande.foulee
  f.connue=false;f.lacet=f.roulis=f.vitesse=f.frein=f.elan=f.volte=f.pivot=f.retard=0
  os.Pelvis.setLocalPosition(0,0,0);os.Pelvis.setLocalRotation(Quat.IDENTITY)
  os.Spine.setLocalRotation(Quat.IDENTITY);os.Chest.setLocalRotation(Quat.IDENTITY)
  os.Neck.setLocalPosition(tNeck);os.Neck.setLocalRotation(Quat.IDENTITY)
  os.Head.setLocalPosition(tHead);os.Head.setLocalRotation(pose.ecrit.tete.q)
  for(let k=0;k<2;k++){const b=bras[k]
   const e=pose.ecrit.bras[k]
   b.clavicule.setLocalPosition(rabat);b.clavicule.setLocalRotation(Quat.IDENTITY)
   b.haut.setLocalPosition(e.p);b.haut.setLocalRotation(e.q);b.haut.setLocalScale(e.s)
   b.bas.setLocalRotation(e.avant.q);b.bas.setLocalScale(e.avant.s)
   b.main.setLocalRotation(e.main)
  }
 }

 c.appliquer=(dt,entree)=>{
  if(!c.jeu)return
  c.image++
  const ctx=entree as unknown as Contexte
  ctx.dt=dt
  // Sans allocation : l'état et l'accélération sont des objets du personnage, remplis à chaque image.
  etat.gardien=false;etat.plongeon=0;etat.tientBallon=false;etat.touche=0;etat.frappe=0;etat.charge=0;etat.tacle=0;etat.duel=false
  etat.penalty=false;etat.celebration=false;etat.ramassage=false;etat.porteur=false;etat.ballon=null;etat.prise=false;etat.fete=1
  ctx.etat=entree.etat?Object.assign(etat,entree.etat):etat
  ctx.coupure=!!entree.coupure
  c.exageration=exageration(ctx.loin)
  const stable=dt>0&&dt<=.12&&vitesse.connue&&!ctx.coupure
  acceleration.x=stable?(ctx.vitesse.x-vitesse.x)/dt:0;acceleration.z=stable?(ctx.vitesse.z-vitesse.z)/dt:0
  ctx.acceleration=acceleration
  vitesse.x=ctx.vitesse.x;vitesse.z=ctx.vitesse.z;vitesse.connue=true
  // 1. Lire la pose écrite par le jeu, dans le repère de Body.
  for(let k=0;k<2;k++){const b=bras[k]
   const e=pose.ecrit.bras[k]
   e.p.copy(b.haut.getLocalPosition());e.q.copy(b.haut.getLocalRotation());e.s.copy(b.haut.getLocalScale())
   e.avant.q.copy(b.bas.getLocalRotation());e.avant.s.copy(b.bas.getLocalScale());e.main.copy(b.main.getLocalRotation())
   copier(pose.bras[k],e)
  }
  pose.ecrit.tete.q.copy(os.Head.getLocalRotation())
  pose.ecrit.tete.p.add2(neckBody,os.Head.getLocalPosition())
  pose.tete.p.copy(pose.ecrit.tete.p);pose.tete.q.copy(pose.ecrit.tete.q)
  // 2. Comportement d'avant la 0.10 : la nuque et la colonne suivent la
  // tête, le buste joue la piste de locomotion pendant les gestes libres.
  pose.ecrit.tete.q.getEulerAngles(angles)
  // Étages actifs, tronc.ts réécrit cou, colonne et buste : seule la mémoire de la nuque avance.
  const n=cou(dt,angles.x,angles.y,angles.z),etages=c.reglages.etages
  if(!etages){
   pose.cou.setFromEulerAngles(n.x,n.y,n.z)
   pose.colonne.setFromEulerAngles(0,n.colonne,0)
   if(ctx.libre)pose.buste.copy(c.demande.buste);else pose.buste.set(0,0,0,1)
  }
  pose.bassin.p.set(0,0,0);pose.bassin.q.set(0,0,0,1)
  pose.clavicules[0].set(0,0,0,1);pose.clavicules[1].set(0,0,0,1)
  // 3. Points d'extension, avant l'écriture. Étages coupés, la torsion reste entière dans Arm et Forearm.
  pose.suivi.bras=pose.suivi.tete=pose.attache.tete=0;pose.torsion=etages?c.reglages.torsion:0
  if(etages){tronc.poser(c,ctx);epaules.poser(c,ctx);secondaire.poser(c,ctx);gardien.poser(c,ctx)}
  // 4. Écriture : tronc, puis cou et tête, puis clavicules et bras.
  os.Pelvis.setLocalPosition(pose.bassin.p);os.Pelvis.setLocalRotation(pose.bassin.q)
  os.Spine.setLocalRotation(pose.colonne);os.Chest.setLocalRotation(pose.buste)
  composer(pose.colonne,tSpine,pose.buste,tChest,qC,tC)
  exprimer(qC,tC,pose.cou,neckBody,qL,tL)
  if(pose.suivi.tete>0){qL.slerp(qL,pose.cou,pose.suivi.tete);tL.lerp(tL,tNeck,pose.suivi.tete)}
  if(pose.attache.tete>0)tL.lerp(tL,tNeck,pose.attache.tete)
  os.Neck.setLocalRotation(qL);os.Neck.setLocalPosition(tL)
  composer(qC,tC,qL,tL,qN,tN)
  exprimer(qN,tN,pose.tete.q,pose.tete.p,qL,tL)
  if(pose.suivi.tete>0){
   // Portée : la tête au bout du cou, orientée par rapport au buste.
   qA.copy(pose.cou).conjugate().mul(pose.tete.q)
   qL.slerp(qL,qA,pose.suivi.tete);tL.lerp(tL,tHead,pose.suivi.tete)
  }
  if(pose.attache.tete>0)tL.lerp(tL,vA.sub2(pose.tete.p,neckBody),pose.attache.tete)
  os.Head.setLocalRotation(qL);os.Head.setLocalPosition(tL)
  const g=Math.max(0,Math.min(1,pose.torsion))
  for(let k=0;k<2;k++){const b=bras[k]
   const m=pose.bras[k]
   b.clavicule.setLocalPosition(b.tClav);b.clavicule.setLocalRotation(pose.clavicules[k])
   composer(qC,tC,pose.clavicules[k],b.tClav,qK,tK)
   exprimer(qK,tK,m.q,m.p,qL,tL)
   if(pose.suivi.bras>0){qL.slerp(qL,m.q,pose.suivi.bras);tL.lerp(tL,vA.sub2(m.p,b.clavBody),pose.suivi.bras)}
   b.haut.setLocalRotation(qL);b.haut.setLocalPosition(tL);b.haut.setLocalScale(m.s)
   b.bas.setLocalScale(m.avant.s)
   // Torsion du bras : la calotte de l'épaule n'en reçoit qu'une part, la manche aucune.
   axe.copy(b.coude).mul(m.s).normalize()
   // Mesurée contre la pose de flexion-abduction de même direction (rotations.ts), pas contre le plus court chemin.
   const humerus=g?torsionBras(qL,axe)*g:0
   b.retenue.setLocalRotation(autour(axe,-(1-TORSION.bras)*humerus,qA))
   autour(axe,-humerus,pose.detorsion[k]).transformVector(b.tManche,vA)
   b.manche.setLocalPosition(vA)
   // Pronation : Forearm ne garde que le balancement, la torsion va aux
   // deux os de torsion puis à la main, par tiers.
   axe.copy(b.poignet).mul(m.avant.s).normalize()
   if(g){
    const pronation=separer(m.avant.q,axe,qA,qB)*g
    b.bas.setLocalRotation(qA.mul(autour(axe,pronation/g-pronation,qB)))
    b.main.setLocalRotation(autour(axe,pronation,qB).mul(m.main))
    for(let i=0;i<2;i++)b.tiers[i].setLocalRotation(autour(axe,TORSION.avantBras[i]*pronation,qB))
   }else{
    b.bas.setLocalRotation(m.avant.q);b.main.setLocalRotation(m.main)
    for(const t of b.tiers)t.setLocalRotation(Quat.IDENTITY)
   }
  }
  c.jeu=false
  // 5. Points d'extension, après l'écriture.
  if(etages){tronc.finir(c,ctx);epaules.finir(c,ctx);secondaire.finir(c,ctx);gardien.finir(c,ctx)}
  // Le poignet de la manche longue suit le dernier os de torsion, quel que soit l'étage qui l'a écrit (les
  // mains posées du gardien le réécrivent) : l'avant-bras n'est pas sur l'axe de son os (5 cm devant au
  // poignet), et sans la pronation la peau et le gant sortaient de la manche.
  for(let k=0;k<2;k++){const b=bras[k]
   pose.poignet[k].copy(b.tiers[1].getLocalRotation())
   b.revers?.setLocalRotation(pose.poignet[k])
  }
 }
 c.jeu=false
 c.reprendre()
 return c
}
