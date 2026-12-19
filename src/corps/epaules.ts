import {GraphNode,Mat4,Quat,Vec3} from 'playcanvas'
import type {Corps,Contexte} from './index.ts'
import {Spring,fraction,separer} from './rotations.ts'
import {REPOS} from './tronc.ts'
import {bras as chaineBras,atteindre,type Chaine} from './ik.ts'

// Épaules : clavicules automatiques, bras portés par le buste, mains tenues
// sur leur cible, répartition de la torsion.
//
// Le jeu écrit les bras dans le repère de Body, épaule fixe. Ici :
// - la clavicule suit le bras (elle monte quand il se lève, avance quand il
//   part devant, recule quand il part derrière) et respire au repos ;
// - le pivot du bras est au bout de la clavicule : l'épaule monte et avance
//   pour de bon, et la rotation du buste passe dans les bras ;
// - quand les mains tiennent quelque chose (ballon de touche, prise du
//   gardien, ramassage), le poignet reste où le jeu l'a mis : le bras est
//   résolu de nouveau par IK à deux os depuis l'épaule déplacée, le coude du
//   côté où le jeu l'avait placé.
// Tout est rendu à la couche dans le repère de Body (`pose.bras`), `suivi` à 0.

const deg=180/Math.PI
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))

/** Rapports clavicule / bras (Ludewig 2009, convertis pour un seul os) et plafonds en degrés. */
export const CLAVICULE={
 /** Montée par degré d'élévation du bras au-delà du seuil. */
 montee:.15,seuil:30,plafond:18,fete:22,
 /** Avance bras devant, recul bras derrière, recul bras écarté. Grossis pour se lire en course (relecture du tour 1). */
 avance:30,recul:20,plafondRecul:14,ecart:6,
 /** Montée et descente de l'épaule avec le balancier : degrés par unité d'avance du coude (bras devant : elle monte). */
 balancier:12,
 /** Part gardée pendant la foulée, où le buste tourne déjà. */
 foulee:1,
 /** Longueur du levier sternum → épaule en mètres. */
 levier:.187
}

/** Bras à l'arrêt, en degrés pour un arrêt à pleine vitesse : écartés jusqu'à `large` au plus, coude refermé jusqu'à `pli` au plus ;
 * `retenue` : part du tangage du dos que les bras ne suivent pas. (La
 * vitesse qui s'effondre ramène les pistes vers la marche, bras presque tendu : sans cela le bras part raide). */
export const SUITE={retenue:.7,ecart:22,large:44,coude:26,pli:80}
/** Part de l'angle du bras ajoutée par unité d'exagération (index.ts, EXAGERATION). */
export const BALANCIER_LOIN=.5
/** Tacle : ouverture en degrés ajoutée au bras d'équilibre. */
export const TACLE={ecart:40,leve:24}
/** Frappe : le bras opposé à la jambe de frappe s'ouvre (degrés d'écart, d'avance), l'autre recule (degrés). */
export const FRAPPE={ecart:48,avance:18,recul:28}
/** Bras pendant un demi-tour (stride.ts, VOLTE), dans les conventions du jeu (degrés : bras, écart, coude ; bras
 * négatif devant). Au freinage les deux bras partent devant et s'écartent ; pendant le pivot, le bras du côté du
 * virage tire en arrière et l'autre passe devant, en travers. Pendant le pivot le bas du maillot tourne en retard
 * sur le buste (drape.ts) : 20 et 14° d'écart tiennent le bras hors du flanc (12 et 8° le traversaient). */
export const VOLTE_BRAS={frein:{bras:-18,ecart:16,coude:-70},dedans:{bras:30,ecart:20,coude:-84},dehors:{bras:-44,ecart:14,travers:20,coude:-86}}
type Cote={monte:Spring,avance:Spring,prise:number,lateral:number,haut:GraphNode,bas:GraphNode,chaine:Chaine}
/** Touche : les mains tournent autour du ballon, du dessous vers ses côtés et un peu vers l'arrière. `haut` : part de
 * la composante verticale gardée, `large` : gain sur la composante latérale, `recul` (m, avant normalisation),
 * `coudes` : écart des coudes vers l'extérieur et vers le haut (m), `fondu` : demi-vie en secondes. */
export const TOUCHE={haut:.1,large:1.3,recul:.1,coudes:.22,leve:.08,fondu:.06,etirement:.06}
/** État propre à ce fichier, un par personnage. */
export const memoire=()=>({ancre:null as GraphNode|null,cotes:[] as Cote[],pieds:null as GraphNode[]|null})

const qC=new Quat(),qK=new Quat(),qI=new Quat(),qH=new Quat(),qA=new Quat(),qB=new Quat()
const mB=new Mat4(),qT=new Quat(),qU=new Quat(),centre=new Vec3(),de=new Vec3(),vers=new Vec3()
const tC=new Vec3(),tK=new Vec3(),dir=new Vec3(),epaule=new Vec3(),coude=new Vec3(),poignet=new Vec3(),pole=new Vec3(),axe=new Vec3(),v=new Vec3()

/** Avant l'écriture des os. */
export function poser(c:Corps,ctx:Contexte){
 const {pose}=c,m=c.memoire.epaules,t=c.memoire.tronc,e=ctx.etat,dt=ctx.dt
 const neuf=ctx.coupure||dt<=0||dt>.15
 m.pieds??=['FootL','FootR'].map(n=>c.racine.findByName(n) as GraphNode)
 if(!m.ancre){
  // Chaînes d'essai dans le repère de Body : l'IK se résout avant l'écriture des os.
  m.ancre=new GraphNode('Epaules')
  m.cotes=[0,1].map(k=>{
   const haut=new GraphNode('Arm'),bas=new GraphNode('Forearm')
   m.ancre!.addChild(haut);haut.addChild(bas)
   bas.setLocalPosition(c.repos.bras[k].coude)
   return {monte:new Spring(.04),avance:new Spring(.04),prise:0,lateral:0,haut,bas,chaine:chaineBras(haut,bas,k?-1:1)}
  })
 }
 // Buste dans le repère de Body.
 qC.mul2(pose.colonne,pose.buste)
 qI.copy(qC).conjugate()
 pose.colonne.transformVector(c.repos.buste,tC).add(c.repos.colonne)
 const tenue=e.tientBallon||e.touche>0||e.gardien||e.penalty||e.ramassage||!!e.prise
 const gain=1-(1-CLAVICULE.foulee)*t.foulee
 const libreVolte=1-c.demande.foulee.volte
 const frein=tenue?0:Math.min(1,c.demande.foulee.frein)*libreVolte
 // Coude refermé tant que dure la trace de l'arrêt ou de la relance : la vitesse des pistes s'effondre puis
 // remonte en un dixième de seconde, et le bras passerait presque tendu.
 const garde=tenue?0:Math.min(1,Math.max(c.demande.foulee.frein,.8*c.demande.foulee.elan))*libreVolte
 for(let k=0;k<2;k++){
  const side=k?-1:1,r=c.repos.bras[k],w=pose.ecrit.bras[k],b=pose.bras[k],s=m.cotes[k]
  s.prise+=((tenue?1:0)-s.prise)*(neuf?1:fraction(dt,.05))
  // Direction de l'humérus par rapport au buste. Porté, le bras garde par rapport au buste l'angle écrit par
  // rapport à Body ; tenu, il garde sa pose monde.
  w.q.transformVector(dir.copy(r.coude).normalize(),dir)
  if(s.prise>.5)qI.transformVector(dir,dir)
  // Avance mesurée depuis la pose de repos : la clavicule y est exactement à zéro.
  const sagittal=dir.z-r.coude.z/r.coude.length()
  const elevation=Math.acos(clamp(-dir.y,-1,1))*deg
  // Le jeu lève déjà l'épaule de quelques centimètres en touche : cette part est retranchée.
  const deja=Math.atan2(Math.max(0,w.p.y-r.epaule.y),CLAVICULE.levier)*deg
  const plafond=e.celebration?CLAVICULE.fete:CLAVICULE.plafond
  // Le gardien posé par keeperPose a ses propres épaules (gardien.ts les écrit par-dessus, garde, plongeon,
  // penalty, relance) : la clavicule automatique ne garde alors que la respiration. Additionnées, les deux
  // éloignaient l'épaule de 5 cm : la main d'appui au sol restait à 7,7 cm en l'air, la paume à 61 mm du ballon.
  const propre=e.gardien||e.penalty?0:1
  // L'épaule monte avec le bras qui part devant et descend avec celui qui recule.
  const balance=CLAVICULE.balancier*clamp(sagittal,-.6,1)*t.foulee
  const monte=propre*(Math.max(0,clamp(CLAVICULE.montee*(elevation-CLAVICULE.seuil),0,plafond)*gain-deja)+balance)+t.soulevement
  const avance=propre*Math.max(-CLAVICULE.plafondRecul,(sagittal>0?CLAVICULE.avance*sagittal:CLAVICULE.recul*sagittal)*gain
   -CLAVICULE.ecart*clamp(side*dir.x,0,1)*clamp((elevation-CLAVICULE.seuil)/60,0,1))
  if(neuf){s.monte.x=monte;s.monte.v=0;s.avance.x=avance;s.avance.v=0}
  else{s.monte.follow(monte,dt);s.avance.follow(avance,dt)}
  pose.clavicules[k].setFromEulerAngles(0,-side*s.avance.x,side*s.monte.x)
  // Épaule au bout de la clavicule, repère de Body.
  qK.mul2(qC,pose.clavicules[k])
  qC.transformVector(r.clavicule,tK).add(tC)
  qK.transformVector(v.sub2(w.p,r.ancrage),epaule).add(tK)
  // Bras porté par le buste. À l'arrêt et à la relance, les bras s'écartent et le coude reste fermé.
  b.p.copy(epaule)
  b.q.mul2(qC,w.q)
  // Les bras ne suivent qu'en partie le dos qui plonge au départ ou se cabre à l'arrêt : sans cela ils partent
  // à l'horizontale devant le joueur qui plonge, et derrière celui qui freine.
  if(Math.abs(t.dos)>1e-3)b.q.mul2(qA.setFromEulerAngles(-SUITE.retenue*t.dos,0,0),b.q)
  // De loin, le balancier s'amplifie : le bras tourne encore dans le plan sagittal, dans le sens où il est déjà.
  if(c.exageration>1.001&&!tenue&&t.foulee>.01){
   // Vers l'arrière seulement : amplifié devant, le bras tirait le maillot dans les cuisses (scripts/traversees-match.mjs).
   const balancier=Math.min(0,Math.atan2(dir.z,-dir.y))*deg*(c.exageration-1)*BALANCIER_LOIN*t.foulee
   b.q.mul2(qA.setFromEulerAngles(-balancier,0,0),b.q)
  }
  // Report de poids au repos : le buste penche à l'opposé de la hanche d'appui. Un bras qui pend reste à la
  // verticale au lieu de pencher avec lui (porté, son coude entrait de 2,4 cm dans le bas du maillot que la
  // hanche pousse de 2 cm), et celui du côté de l'appui s'écarte de quelques degrés pour laisser passer la hanche.
  const appui=t.appui.x
  if(Math.abs(appui)>1e-3){
   b.q.mul2(qA.setFromEulerAngles(0,0,REPOS.epaules*appui),b.q)
   const hanche=Math.max(0,side*appui)
   if(hanche>0)b.q.mul(qA.setFromEulerAngles(0,0,side*REPOS.bras*hanche))
  }
  const vb=c.demande.foulee.volte
  if(vb>1e-3&&!tenue){
   // Demi-tour : pose propre des bras, portée par le buste.
   const u=c.demande.foulee.pivot,dedans=side===Math.sign(c.demande.foulee.sens),B=VOLTE_BRAS,o=dedans?B.dedans:B.dehors
   const bras=B.frein.bras+(o.bras-B.frein.bras)*u,ecart=B.frein.ecart+(o.ecart-B.frein.ecart)*u
   const travers=dedans?0:B.dehors.travers*u,coude=B.frein.coude+(o.coude-B.frein.coude)*u
   qA.setFromEulerAngles(bras,-side*(7+travers),side*ecart)
   b.q.slerp(b.q,qB.mul2(qC,qA),vb)
   b.avant.q.slerp(b.avant.q,qA.setFromEulerAngles(coude,side*8,0),vb)
  }
  if((frein>1e-3||garde>1e-3)&&vb<.999){
   // Écart plafonné : en virage la foulée écarte déjà les bras de 40°.
   b.q.transformVector(v.copy(r.coude).normalize(),v)
   const ouvert=Math.asin(clamp(side*v.x,-1,1))*deg
   b.q.mul(qA.setFromEulerAngles(0,0,side*Math.min(SUITE.ecart*frein,Math.max(0,SUITE.large-ouvert))))
   // Jamais au-delà de SUITE.pli : plus fermé, l'avant-bras entrerait dans la manche.
   b.avant.q.transformVector(v.copy(r.poignet).normalize(),v)
   const pli=Math.acos(clamp(v.dot(dir.copy(r.coude).normalize()),-1,1))*deg
   const ferme=Math.min(SUITE.coude*garde,Math.max(0,SUITE.pli-pli))
   if(ferme>1e-3)b.avant.q.mul(qA.setFromEulerAngles(-ferme,0,0))
  }
  // Tacle : le bras le plus écarté par duels.ts s'ouvre encore et monte, bras d'équilibre.
  if(e.duel&&e.tacle>0){
   b.q.transformVector(v.copy(r.coude).normalize(),v)
   const ouvert=side*v.x
   if(ouvert>.35)b.q.mul(qA.setFromEulerAngles(-TACLE.leve*e.tacle,0,side*TACLE.ecart*e.tacle))
  }
  // Frappe : la jambe de frappe est celle dont le pied est le plus haut ; le bras opposé s'ouvre pour l'équilibre.
  if(e.frappe>.02&&!tenue&&m.pieds){
   const frappe=m.pieds[0].getPosition().y>m.pieds[1].getPosition().y?0:1,oppose=k!==frappe
   if(oppose)b.q.mul(qA.setFromEulerAngles(-FRAPPE.avance*e.frappe,0,side*FRAPPE.ecart*e.frappe))
   else b.q.mul(qA.setFromEulerAngles(FRAPPE.recul*e.frappe,0,0))
  }
  if(s.prise<1e-3)continue
  // Poignet et coude écrits par le jeu, allongement compris.
  w.q.transformVector(v.copy(r.coude).mul(w.s),coude)
  w.avant.q.transformVector(v.copy(r.poignet).mul(w.avant.s),poignet)
  w.q.transformVector(poignet.mul(w.s),poignet).add(coude).add(w.p)
  pole.copy(coude)
  qH.mul2(w.q,w.avant.q).mul(w.main)
  // Touche : la main tourne autour du centre du ballon, de dessous vers le côté, d'un bloc (poignet et orientation).
  const tient=!!e.ballon&&!e.gardien&&!e.ramassage&&!e.penalty
  s.lateral+=((tient?1:0)-s.lateral)*(neuf?(tient?1:0):fraction(dt,TOUCHE.fondu))
  if(s.lateral>1e-3&&e.ballon){
   mB.copy(c.os.Body.getWorldTransform()).invert().transformPoint(centre.set(e.ballon.x,e.ballon.y,e.ballon.z),centre)
   const r0=v.sub2(poignet,centre),l=r0.length()
   if(l>1e-4){
    de.copy(r0).mulScalar(1/l)
    vers.set(de.x*TOUCHE.large,de.y*TOUCHE.haut,de.z-TOUCHE.recul).normalize()
    qU.setFromDirections(de,vers);qT.slerp(Quat.IDENTITY,qU,s.lateral)
    qT.transformVector(r0,r0);poignet.add2(centre,r0)
    qH.mul2(qT,qH)
    pole.add(v.set(side*TOUCHE.coudes,TOUCHE.leve,0).mulScalar(s.lateral))
   }
  }
  s.haut.setLocalPosition(epaule);s.haut.setLocalRotation(b.q);s.haut.setLocalScale(w.s)
  s.bas.setLocalRotation(w.avant.q);s.bas.setLocalScale(w.avant.s)
  atteindre(s.chaine,poignet,pole,{poids:s.prise,etirement:Math.max(1,w.s.y,w.avant.s.y)+.04+TOUCHE.etirement*s.lateral})
  b.q.copy(s.haut.getLocalRotation());b.s.copy(s.haut.getLocalScale())
  b.avant.q.copy(s.bas.getLocalRotation());b.avant.s.copy(s.bas.getLocalScale())
  // La main garde son orientation monde. Sa torsion autour de l'axe de l'avant-bras passe dans `avant.q`,
  // d'où la passe de torsion la répartit sur ForearmTwist1/2.
  qA.mul2(b.q,b.avant.q).conjugate().mul(qH)
  qA.slerp(w.main,qA,s.prise)
  axe.copy(r.poignet).mul(b.avant.s).normalize()
  separer(qA.conjugate(),axe,qH,qB)
  b.avant.q.mul(qB.conjugate())
  b.main.copy(qH.conjugate())
 }
}

/** Après l'écriture des os, transformations monde à jour. */
export function finir(_c:Corps,_ctx:Contexte){}
