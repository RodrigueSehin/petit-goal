import {Mat4,Quat,Vec3,type GraphNode} from 'playcanvas'
import type {Corps,Contexte} from './index.ts'
import {bras as chaineBras,jambe as chaineJambe,atteindre,type Chaine} from './ik.ts'
import {autour,separer,Spring} from './rotations.ts'
import type {Match,Player} from '../match.ts'
import type {keeperFrame,penaltyClip} from '../keeperPose.ts'

// Corps du gardien : garde, plongeon, réception, relevé, prise et relance.
//
// Les décisions de jeu et les cibles des mains restent dans src/keeperPose.ts,
// qui laisse à chaque image une note (`noter`) : sa lecture du tir, la cible
// des gants, le ballon tenu. Ce fichier ne change ni la position simulée ni
// l'instant d'un contact. Il règle le corps qui exécute la pose, et il
// prolonge le plongeon après la fenêtre de la simulation (envol, réception
// sur le flanc, relevé) tant que la simulation ne demande pas autre chose :
// un nouveau tir, une prise à relancer ou un déplacement pressent le relevé.
// Appelé après tronc, épaules et secondaire : il a le dernier mot.

type Garde=ReturnType<typeof keeperFrame>
type Clip=ReturnType<typeof penaltyClip>
export type Note=
 {genre:'jeu',m:Match,p:Player,f:Garde,cible:Vec3,tenu:Vec3}|
 {genre:'penalty',f:Clip,u:number,point:Vec3,gant:number,proche:number,pris:boolean}|
 {genre:'relance',type:string,t:number,p:Player}

const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v))
const ramp=(t:number)=>{const x=clamp(t);return x*x*(3-2*x)}
const mix=(a:number,b:number,w:number)=>a+(b-a)*w
const eul=(x:number,y:number,z:number)=>new Quat().setFromEulerAngles(x,y,z)
/** Courbe par points (u, valeur), raccords lisses. */
function cle(u:number,points:number[][]){
 if(u<=points[0][0])return points[0][1]
 for(let i=1;i<points.length;i++)if(u<=points[i][0]){
  const [a,x]=points[i-1],[b,y]=points[i]
  return mix(x,y,ramp((u-a)/(b-a)))
 }
 return points.at(-1)![1]
}
const HAUT=Vec3.UP
/** Rayon du ballon affiché en jeu courant (src/scene.ts) et au penalty. */
export const RAYON={jeu:.2115,penalty:.11}
/** Hauteur du bassin couché sur le flanc, mesurée sur le maillage (tests/gardien.test.mjs). */
export const FLANC=.225
/** Hauteur du bassin au-dessus de FLANC quand la jambe touche le sol : la hanche se pose ensuite. */
const POSE=.05
/** Écart maximal entre le corps affiché et la position simulée, en mètres. */
export const LAISSE=1.2

// ───────────────────────────── outils du squelette ─────────────────────────────
type Membre={cote:number,haut:GraphNode,bas:GraphNode,main:GraphNode,chaine:Chaine,clavicule:GraphNode,
 retenue:GraphNode,tiers:GraphNode[],manche:GraphNode,coude:Vec3,poignet:Vec3}
type Jambe={cote:number,cuisse:GraphNode,tibia:GraphNode,chaine:Chaine}
type Outils={entite:GraphNode,corps:GraphNode,buste:GraphNode,cou:GraphNode,tete:GraphNode,bras:Membre[],jambes:Jambe[]}
function outiller(c:Corps):Outils{
 const os=c.os,trouver=(nom:string)=>(c.racine.findByName(nom)??c.racine.findByName(c.racine.name+'_'+nom)) as GraphNode
 const bras=['L','R'].map((s,k):Membre=>{
  const cote=k?-1:1,haut=os['Arm'+s],bas=os['Forearm'+s],main=os['Hand'+s]
  return {cote,haut,bas,main,chaine:chaineBras(haut,bas,cote),clavicule:os['Clavicle'+s],retenue:os['ArmTwist'+s],
   tiers:[os['ForearmTwist1'+s],os['ForearmTwist2'+s]],manche:os['Sleeve'+s],
   coude:bas.getLocalPosition().clone(),poignet:main.getLocalPosition().clone()}
 })
 const jambes=['L','R'].map((s,k):Jambe=>{
  const cuisse=trouver('Thigh'+s),tibia=trouver('Shin'+s)
  return {cote:k?-1:1,cuisse,tibia,chaine:chaineJambe(cuisse,tibia)}
 })
 return {entite:c.racine,corps:os.Body,buste:os.Chest,cou:os.Neck,tete:os.Head,bras,jambes}
}

// Gant, repère de l'os Hand (mesuré sur le maillage Surface, main gauche ;
// la droite est son miroir en X) : doigts vers (0 ; −0,82 ; 0,58), paume vers
// l'intérieur (−X), point de contact au milieu de la paume.
const DOIGTS=new Vec3(0,-.817,.577)
const paume=(cote:number,out:Vec3)=>out.set(-.014*cote,-.066,.09)
const TORSION={bras:.25,avantBras:[1/3,2/3]}
const m3=new Mat4(),qa=new Quat(),qb=new Quat(),qc=new Quat(),qd=new Quat(),qe=new Quat(),qf=new Quat(),qg=new Quat()
const va=new Vec3(),vb=new Vec3(),vc=new Vec3(),vd=new Vec3(),ve=new Vec3(),vf=new Vec3()
// Rotation qui amène le repère orthonormé (a1, a2) sur (b1, b2).
function base(a1:Vec3,a2:Vec3,b1:Vec3,b2:Vec3,out:Quat){
 const a3=va.cross(a1,a2)
 m3.set([a1.x,a1.y,a1.z,0,a2.x,a2.y,a2.z,0,a3.x,a3.y,a3.z,0,0,0,0,1])
 qa.setFromMat4(m3)
 const u=vb.copy(b1).normalize()
 const v=vc.copy(b2).sub(vd.copy(u).mulScalar(b2.dot(u)))
 if(v.lengthSq()<1e-8)v.cross(u,Math.abs(u.y)<.9?HAUT:Vec3.RIGHT)
 v.normalize()
 const w=vd.cross(u,v)
 m3.set([u.x,u.y,u.z,0,v.x,v.y,v.z,0,w.x,w.y,w.z,0,0,0,0,1])
 return out.setFromMat4(m3).mul(qa.conjugate())
}
const loc=new Vec3(),contact=new Vec3(),poignet=new Vec3(),axe=new Vec3(),a1=new Vec3(),a2=new Vec3()
const voulue=new Quat(),avantQ=new Quat(),mainQ=new Quat(),hautQ=new Quat(),visee=new Vec3(),cote=new Vec3()
/** Pose une main : le milieu de la paume sur `point`, la paume tournée vers
 * `vers` (direction monde, vers l'objet touché), les doigts vers `doigts`.
 * Le coude part du côté de `pole`. La torsion va à l'avant-bras et, quand la
 * couche la répartit (`pose.torsion`), à ses os de torsion puis à la main.
 * Renvoie l'écart restant entre la paume et `point`, en mètres. */
export function poserMain(c:Corps,b:Membre,point:Vec3,vers:Vec3,doigts:Vec3,pole:Vec3,poids=1){
 if(poids<=0)return 0
 const g=clamp(c.pose.torsion)
 avantQ.copy(b.bas.getLocalRotation());mainQ.copy(b.main.getLocalRotation());hautQ.copy(b.haut.getLocalRotation())
 base(a1.set(-b.cote,0,0),a2.copy(DOIGTS),vers,doigts,voulue)
 voulue.transformVector(paume(b.cote,loc),contact)
 axe.copy(b.poignet).normalize()
 visee.copy(point);cote.copy(pole)
 // Passes de reprise : le poignet bute (on vise la paume avec la main telle
 // qu'elle est), le gant ou le coude passerait sous le sol (on remonte).
 for(let passe=0;passe<6;passe++){
  poignet.sub2(visee,contact)
  atteindre(b.chaine,poignet,cote)
  // Torsion voulue de la main par rapport à l'avant-bras, autour de son axe :
  // main = torsion · balancement, la torsion remonte dans l'avant-bras.
  qb.copy(b.bas.getRotation()).conjugate().mul(voulue)
  const angle=-separer(qc.copy(qb).conjugate(),axe,qd,qa)
  const balancement=qd.conjugate()
  // Poignet : 70° de flexion au plus.
  const flexion=2*Math.acos(clamp(Math.abs(balancement.w),0,1)),bute=flexion>1.22
  if(bute)balancement.slerp(Quat.IDENTITY,balancement,1.22/flexion)
  b.bas.setLocalRotation(qc.copy(b.bas.getLocalRotation()).mul(autour(axe,angle*(1-g),qa)))
  for(const [i,part] of TORSION.avantBras.entries())b.tiers[i].setLocalRotation(autour(axe,part*angle*g,qa))
  b.main.setLocalRotation(qc.copy(autour(axe,angle*g,qa)).mul(balancement))
  const main=b.main.getRotation()
  if(bute&&passe<3){main.transformVector(paume(b.cote,loc),contact);continue}
  // Gant : boîte de 18 × 15 × 8 cm autour de la paume, au-dessus du sol.
  main.transformVector(DOIGTS,va);main.transformVector(a1.set(0,.577,.817),vb);main.transformVector(Vec3.RIGHT,vc)
  b.main.getWorldTransform().transformPoint(paume(b.cote,loc),vd)
  const dessous=vd.y-.09*Math.abs(va.y)-.075*Math.abs(vb.y)-.04*Math.abs(vc.y)-.006
  if(dessous<-.001&&passe<5){visee.y-=dessous;main.transformVector(paume(b.cote,loc),contact);continue}
  if(b.bas.getPosition().y<.06&&passe<5){cote.y+=1.2;continue}
  break
 }
 if(poids<1){
  const haut=qe.copy(b.haut.getLocalRotation()),bas=qf.copy(b.bas.getLocalRotation()),main=qg.copy(b.main.getLocalRotation())
  b.haut.setLocalRotation(qc.slerp(hautQ,haut,poids))
  b.bas.setLocalRotation(qc.slerp(avantQ,bas,poids))
  b.main.setLocalRotation(qc.slerp(mainQ,main,poids))
  // La pose de départ peut avoir le gant sous le sol (ballon rasant) : la pose résolue l'emporte alors.
  const monde=b.main.getRotation()
  monde.transformVector(DOIGTS,va);monde.transformVector(a1.set(0,.577,.817),vb);monde.transformVector(Vec3.RIGHT,vc)
  b.main.getWorldTransform().transformPoint(paume(b.cote,loc),vd)
  if(vd.y-.09*Math.abs(va.y)-.075*Math.abs(vb.y)-.04*Math.abs(vc.y)<.004||b.bas.getPosition().y<.05){
   b.haut.setLocalRotation(haut);b.bas.setLocalRotation(bas);b.main.setLocalRotation(main)
  }
 }
 // Calotte de l'épaule et manche : même partage qu'à l'écriture de la couche.
 if(g){
  axe.copy(b.coude).normalize()
  const ancienne=c.pose.detorsion[b.cote>0?0:1]
  qa.copy(ancienne).conjugate().transformVector(b.manche.getLocalPosition(),va)
  const humerus=separer(b.haut.getLocalRotation(),axe,qc,qd)*g
  b.retenue.setLocalRotation(autour(axe,-(1-TORSION.bras)*humerus,qc))
  autour(axe,-humerus,ancienne).transformVector(va,vb)
  b.manche.setLocalPosition(vb)
 }
 b.main.getWorldTransform().transformPoint(paume(b.cote,loc),contact)
 return contact.distance(point)
}
/** Milieu de la paume en repère monde. */
export function paumeMonde(c:Corps,k:number,out=new Vec3()){
 const cote=k?-1:1
 return c.os['Hand'+(k?'R':'L')].getWorldTransform().transformPoint(paume(cote,loc),out)
}

// ───────────────────────────── mémoire ─────────────────────────────
type Vol={
 /** Côté du plongeon dans le repère du gardien (1 : sa gauche), membres du dessous et du dessus. */
 s:number,kb:number,kt:number
 /** Temps écoulé depuis l'engagement, et durées des phases : envol, glissade, sol, relevé. */
 t:number,tv:number,ts:number,tg:number,tr:number
 /** Départ : position monde, direction du plongeon, avant du gardien, vitesse latérale. */
 depart:Vec3,dir:Vec3,avant:Vec3,carre:Quat,vitesse:number
 /** Bassin, roulis et tangage à l'engagement. */
 y0:number,vy:number,roulis0:number,tangage0:number
 /** Hauteur du ballon lue à l'engagement, de 0 (au sol) à 1 (lucarne). */
 hauteur:number
 /** Ballon capté pendant le plongeon. */
 tenu:boolean,agePrise:number,prise:Vec3
 /** Ancres monde posées au fil des phases. */
 sol:Vec3|null,piedHaut:Vec3|null,piedBas:Vec3|null,mainHaut:Vec3|null,mainBas:Vec3|null
 /** Cheville de la jambe du dessous à l'engagement : elle pousse dessus jusqu'à l'extension complète. */
 appel:Vec3
 /** Poids du plongeon sur la pose du jeu, de 0 à 1. */
 poids:number
 /** Valeurs de l'image, calculées par `poser` et écrites par `finir`. */
 x:number,y:number,roulis:number,contre:number,tangage:number,phase:'envol'|'réception'|'sol'|'relevé',u:number
}
/** État propre à ce fichier, un par personnage. */
export const memoire=()=>({
 /** Faux : l'étage ne fait rien (banc de parité du squelette). */
 actif:true,
 note:null as Note|null,
 /** Note de l'image en cours, entre `poser` et `finir`. */
 image:null as Note|null,
 outils:null as Outils|null,
 /** Chevilles et genoux posés par le jeu, repère monde : les appuis ne bougent pas quand le bassin bouge. */
 appuis:[new Vec3(),new Vec3(),new Vec3(),new Vec3()],
 vol:null as Vol|null,
 /** Match et position simulée de l'image précédente. */
 match:null as Match|null,lieu:{x:0,z:0},
 /** Amorti du saut d'appel et balancement de la garde. */
 amorti:new Spring(.07),appel:0,
 /** Mesures de la dernière image, pour les tests : écart paume-ballon par main (m), phase du plongeon. */
 mesure:{mains:[0,0],prise:0,phase:'' as string,ecart:0}
})
type Memoire=ReturnType<typeof memoire>

/** Laisse la lecture du jeu au corps du gardien. Appelé par keeperPose à chaque image posée. */
export function noter(c:Corps|undefined,note:Note){
 if(c?.actif&&c.memoire.gardien.actif)c.memoire.gardien.note=note
}
/** Durée restante du plongeon affiché, 0 hors plongeon. */
export const duree=(v:Vol)=>v.tv+v.ts+v.tg+v.tr

// ───────────────────────────── plongeon : engagement et horloge ─────────────────────────────
function engager(c:Corps,mem:Memoire,n:Extract<Note,{genre:'jeu'}>){
 const {f,p,m}=n
 if(f.spot||f.held||f.block>.3||Math.abs(f.reach)<.5)return
 const b=m.ball,sens=p.team===0?1:-1
 const venue=-sens*b.vx,devant=(b.x-p.x)*sens
 const pare=p.recovery>0&&m.lastKicker===p.id&&m.owner<0
 // Écart latéral prévu à l'arrivée du ballon : sous 0,64 m la simulation
 // capte debout, le gardien reste sur ses appuis.
 const eta=venue>1?clamp((devant-.4)/venue,0,.4):0
 // Le gardien simulé peut encore accélérer : on lui prête sa pleine vitesse de pas chassés.
 const ecart=pare?Math.abs(f.reach):Math.max(0,Math.abs(b.z+b.vz*eta-p.z)-Math.max(Math.abs(p.vz),3.4)*eta)
 if(pare?f.age>.085||ecart<.62:f.contact<.75||ecart<.64||venue<=1||devant< -.06)return
 const o=mem.outils!,s=Math.sign(f.reach)||1
 // Le plongeon part le long de la ligne de but, épaules face au terrain,
 // quel que soit l'angle que le regard du gardien avait pris vers le ballon.
 const dir=new Vec3(0,0,-s*sens),avant=new Vec3(sens,0,0)
 const ampleur=clamp((ecart-.5)/.4,.5,1)
 const y0=f.pelvis,tv=clamp(.25+.36*(y0-.4),.21,.44)
 mem.vol={s,kb:s>0?0:1,kt:s>0?1:0,t:0,tv,ts:.2,tg:.1,tr:.7,
  depart:o.entite.getPosition().clone(),dir,avant,carre:eul(0,90*sens,0),vitesse:clamp(Math.abs(p.vz),2.3,3.5)*(.72+.28*ampleur),
  y0,vy:(FLANC+POSE-y0+4.905*tv*tv)/tv,roulis0:Math.abs(f.roll),tangage0:f.tilt,hauteur:clamp((f.y-.3)/1.3),
  tenu:false,agePrise:0,prise:new Vec3(),sol:null,piedHaut:null,piedBas:null,mainHaut:null,mainBas:null,
  appel:mem.appuis[s>0?0:2].clone(),poids:0,
  x:0,y:y0,roulis:0,contre:0,tangage:0,phase:'envol',u:0}
}
// Distance latérale parcourue depuis l'engagement : vitesse tenue en l'air,
// puis glissade freinée.
const course=(v:Vol,t:number)=>{
 const u=clamp((t-v.tv)/v.ts)
 return v.vitesse*(Math.min(t,v.tv)+.62*v.ts*(u-.5*u*u))
}
function avancer(mem:Memoire,dt:number,n:Extract<Note,{genre:'jeu'}>){
 const v=mem.vol!,{f,p,m}=n
 const o=mem.outils!
 if(f.held&&!v.tenu){v.tenu=true;v.agePrise=v.t;v.prise.copy(n.cible)}
 let hate=1
 const reste=duree(v)-v.t
 if(v.tenu){
  // La simulation pose le ballon au pied 0,74 s après une prise autonome
  // (3 s pour un gardien dirigé) : le relevé doit être fini avant.
  const fin=(m.owner===m.active||m.owner===m.secondActive?3:.74)-.08-f.age
  if(fin<reste)hate=clamp(reste/Math.max(.04,fin),1,5)
 }
 const pare=p.recovery>0&&m.lastKicker===p.id&&m.owner<0
 if(v.t>v.tv){
  // Nouveau tir pendant que le corps est au sol : la simulation peut arrêter, le corps se presse.
  if(f.hop>0||f.contact>.2&&!pare&&!f.held)hate=Math.max(hate,3.2)
  const jeu=o.entite.getPosition()
  const loin=v.sol?Math.hypot(v.sol.x-jeu.x,v.sol.z-jeu.z):0
  if(loin>.9)hate=Math.max(hate,1+2.5*(loin-.9))
  // La simulation repart en pas chassés : le relevé ne traîne pas.
  if(v.phase!=='envol'&&!pare)hate=Math.max(hate,1+.22*Math.min(3.5,Math.hypot(p.vx,p.vz)))
 }
 v.t+=dt*hate
 if(v.t>=duree(v))mem.vol=null
}

// ───────────────────────────── avant l'écriture des os ─────────────────────────────
const tronc=new Quat()
/** Avant l'écriture des os : bassin, colonne, buste, clavicules et bras de garde. */
export function poser(c:Corps,ctx:Contexte){
 const mem=c.memoire.gardien,n=mem.note
 mem.note=null
 mem.image=mem.actif?n:null
 mem.mesure.phase=''
 if(!n||!mem.actif||ctx.coupure){mem.vol=null;if(!n||!mem.actif)return}
 const o=mem.outils??=outiller(c)
 if(n.genre!=='jeu'){mem.vol=null;return}
 const {f}=n,pose=c.pose
 // Autre match, ou gardien replacé d'un coup : le plongeon en cours n'a plus lieu d'être.
 if(mem.match!==n.m||Math.hypot(n.p.x-mem.lieu.x,n.p.z-mem.lieu.z)>1)mem.vol=null
 mem.match=n.m;mem.lieu.x=n.p.x;mem.lieu.z=n.p.z
 for(const [k,j] of o.jambes.entries()){
  j.tibia.getWorldTransform().transformPoint(j.chaine.bout,mem.appuis[2*k])
  mem.appuis[2*k+1].copy(j.tibia.getPosition())
 }
 if(mem.vol)avancer(mem,ctx.dt,n);else engager(c,mem,n)
 const v=mem.vol
 // Garde : dos rond, épaules en avant, coudes fléchis, mains à la taille.
 const libreMains=(1-f.glove)*(1-f.held)
 const garde=libreMains*(1-f.block)*(1-clamp(f.falling))
 // Amorti du saut d'appel : le bassin plonge à la retombée puis remonte.
 const retombe=mem.appel>0&&f.hop<=0?1:0
 mem.appel=f.hop
 if(retombe)mem.amorti.v-=2
 const creux=clamp(mem.amorti.follow(0,ctx.dt),-.05,.02)
 const pas=f.motion*(1-f.contact)
 const souffle=Math.sin(ctx.horloge*2.65+ctx.id)
 const penche=clamp(f.roll/60,-1,1)
 pose.bassin.p.y+=creux
 pose.bassin.p.x+=.012*Math.sin(ctx.horloge*1.1+ctx.id*2)*garde*(1-pas)
 // Le buste s'incurve vers le ballon, le bassin retient : la jambe d'appui reste sous le corps.
 const dos=5+3*garde-6*f.high*f.contact+60*-creux
 pose.bassin.q.mul(eul(2*garde,0,-7*penche))
 pose.colonne.mul(eul(.45*dos,0,5*penche))
 pose.buste.mul(eul(.55*dos+1.2*souffle*garde,0,7*penche))
 tronc.copy(eul(dos*.8,0,12*penche*.8)).conjugate()
 pose.tete.q.mul2(tronc,pose.tete.q)
 pose.suivi.bras=pose.suivi.tete=1
 for(const [k,m] of pose.bras.entries()){
  const cote=k?-1:1,tend=cote*f.reach>0?clamp(Math.abs(f.reach)):0
  pose.clavicules[k].mul(eul(0,-cote*(7*garde+4*f.block),cote*(3*garde+15*tend*f.contact+9*f.high*f.contact)))
  if(garde<=0)continue
  // Avant-bras relevés, paumes vers le ballon, coudes près du corps.
  m.q.mul2(eul(9*garde,0,-cote*4*garde),m.q)
  axe.copy(o.bras[k].poignet).normalize()
  m.avant.q.mul(eul(-36*garde+3*souffle*garde,0,0)).mul(autour(axe,cote*.95*garde,qa))
 }
 if(!v)return
 evaluer(v,f)
 mem.mesure.phase=v.phase
 // Tronc du plongeon : corps en ligne en l'air, épaules relevées du sol à la réception.
 const w=v.poids,flanc=v.s*volFlanc(v),flex=volFlexion(v)
 pose.bassin.p.lerp(pose.bassin.p,Vec3.ZERO,w)
 pose.bassin.q.slerp(pose.bassin.q,eul(0,0,-v.s*v.contre),w)
 pose.colonne.slerp(pose.colonne,eul(.4*flex,0,.45*flanc),w)
 pose.buste.slerp(pose.buste,eul(.6*flex,0,.55*flanc),w)
 pose.clavicules[v.kb].slerp(pose.clavicules[v.kb],eul(0,0,(v.kb?-1:1)*17),w)
 pose.clavicules[v.kt].slerp(pose.clavicules[v.kt],eul(0,(v.kt?1:-1)*9,(v.kt?-1:1)*5),w)
}
const volFlanc=(v:Vol)=>v.phase==='envol'?mix(3,6,v.u):v.phase==='relevé'?cle(v.u,[[0,6],[.45,4],[.7,0]]):6
const volFlexion=(v:Vol)=>v.phase==='relevé'?cle(v.u,[[0,4],[.5,10],[1,8]]):v.phase==='envol'?mix(0,2,v.u):4
// Couché sur le flanc, les épaules sont plus larges que les hanches : le
// buste remonte de COUCHE.pente vers la tête et le bassin remet les jambes à plat.
const COUCHE={roulis:78,pente:12}
/** Roulis du corps en l'air, en degrés. */
const ENVOL=70
// Valeurs de l'image : phase, position latérale, hauteur du bassin, roulis, tangage, poids.
function evaluer(v:Vol,f:Garde){
 const t=v.t,a=v.tv,b=a+v.ts,c=b+v.tg
 v.x=course(v,t)
 if(t<a){
  v.phase='envol';v.u=t/a
  v.y=Math.max(FLANC+POSE,v.y0+v.vy*t-4.905*t*t)
  // Tête plus haute que les pieds : la jambe touchera avant la hanche et le flanc.
  v.roulis=mix(v.roulis0,ENVOL,ramp(t/(.6*a)))
  v.contre=0
  v.tangage=mix(v.tangage0,5,ramp(v.u))
 }else if(t<c){
  v.phase=t<b?'réception':'sol';v.u=t<b?(t-a)/v.ts:(t-b)/v.tg
  const pose=ramp((t-a)/.13)
  v.y=FLANC+POSE*(1-ramp((t-a)/.09))
  v.roulis=mix(ENVOL,COUCHE.roulis,pose)
  v.contre=COUCHE.pente*pose
  v.tangage=5
 }else{
  v.phase='relevé';v.u=clamp((t-c)/v.tr)
  v.y=cle(v.u,[[0,FLANC],[.26,.35],[.55,.62],[.8,.74],[1,f.pelvis]])
  v.roulis=cle(v.u,[[0,COUCHE.roulis],[.26,50],[.55,12],[.8,0]])
  v.contre=cle(v.u,[[0,COUCHE.pente],[.26,0]])
  v.tangage=cle(v.u,[[0,5],[.4,17],[.8,14],[1,f.tilt]])
 }
 v.poids=ramp(t/.07)*(v.phase==='relevé'?1-ramp((v.u-.86)/.14):1)
}

// ───────────────────────────── après l'écriture des os ─────────────────────────────
const p0=new Vec3(),p1=new Vec3(),p2=new Vec3(),p3=new Vec3(),axeCorps=new Vec3(),cibleMain=new Vec3()
const jeuPos=new Vec3(),jeuCorps=new Quat(),jeuJambes=[new Quat(),new Quat(),new Quat(),new Quat()]
const q0=new Quat(),q1=new Quat()
/** Après l'écriture des os : corps du plongeon, puis mains sur le ballon. */
export function finir(c:Corps,ctx:Contexte){
 const mem=c.memoire.gardien,n=mem.image
 mem.image=null
 if(!n||!mem.outils)return
 if(n.genre!=='jeu')return
 const o=mem.outils,v=mem.vol,{f}=n
 mem.mesure.mains[0]=mem.mesure.mains[1]=mem.mesure.prise=0
 if(v)voler(c,ctx,mem,n,v)
 // Hors plongeon, le bassin a bougé (balancement, amorti, retenue) : les
 // chevilles reviennent où le jeu les a posées, le genou du même côté.
 if(!v||v.poids<1)for(const [k,j] of o.jambes.entries()){
  pole.sub2(mem.appuis[2*k+1],j.cuisse.getPosition())
  atteindre(j.chaine,mem.appuis[2*k],pole,{portee:.9995,poids:v?1-v.poids:1})
 }
 // Mains sur le ballon : la cible reste celle de keeperPose.
 // En plongeon, la cible de la parade reste en arrière du corps qui vole :
 // sitôt le ballon touché, les bras reprennent l'axe du plongeon.
 const pare=n.p.recovery>0&&n.m.lastKicker===n.p.id&&n.m.owner<0
 const prise=Math.max(f.glove,f.held)*(v&&pare?1-ramp(f.age/.09):1)
 if(prise>.02&&!(v&&v.tenu))saisir(c,o,n.cible,prise,f,f.waiting,mem)
 degager(c,o)
 regarder(o,ctx,v?v.poids:0,v)
}

// Dernier filet : un gant que la pose du jeu laisse sous le sol (ballon
// rasant, buste très penché) remonte à sa hauteur, sans changer d'orientation.
function degager(c:Corps,o:Outils){
 for(const b of o.bras){
  const monde=b.main.getRotation()
  monde.transformVector(DOIGTS,p1);monde.transformVector(p2.set(0,.577,.817),p3)
  monde.transformVector(Vec3.RIGHT,normale)
  b.main.getWorldTransform().transformPoint(paume(b.cote,loc),touche)
  const dessous=touche.y-.09*Math.abs(p1.y)-.075*Math.abs(p3.y)-.04*Math.abs(normale.y)-.006
  if(dessous>=0&&b.bas.getPosition().y>=.05)continue
  doigts.copy(p1)
  normale.mulScalar(-b.cote)
  touche.y-=Math.min(0,dessous)
  pole.sub2(b.bas.getPosition(),b.haut.getPosition()).add(HAUT)
  poserMain(c,b,touche,normale,doigts,pole)
 }
}

// Mains en W au-dessus de la poitrine, en corbeille en dessous, de part et
// d'autre du ballon quand il est hors de portée de la seconde main.
const centre=new Vec3(),normale=new Vec3(),doigts=new Vec3(),pole=new Vec3(),droite=new Vec3(),devant=new Vec3(),touche=new Vec3()
/** Portée d'une paume depuis l'épaule, bras presque tendu, en mètres. */
const PORTEE_PAUME=.565
const appoint=new Vec3()
function saisir(c:Corps,o:Outils,ballon:Vec3,poids:number,f:Garde,serre:number,mem:Memoire){
 const lacet=o.entite.getRotation()
 lacet.transformVector(Vec3.RIGHT,droite);lacet.transformVector(Vec3.BACK,devant)
 const epaules=p0.add2(o.bras[0].haut.getPosition(),o.bras[1].haut.getPosition()).mulScalar(.5)
 const bas=ramp((epaules.y-.08-ballon.y)/.42)
 const rayon=f.spot?RAYON.penalty:RAYON.jeu
 // Les épaules accompagnent les mains sur les derniers centimètres : le
 // corps avance vers le ballon de ce qui manque, 14 cm au plus, appuis tenus.
 appoint.set(0,0,0)
 for(const b of o.bras){
  const manque=p1.sub2(ballon,b.haut.getPosition())
  const loin=manque.length()-rayon*.9-PORTEE_PAUME
  if(loin>0)appoint.addScaled(manque.normalize(),loin)
 }
 const pas=appoint.length()
 if(pas>1e-4){
  appoint.mulScalar(Math.min(pas,.14)/pas*poids)
  o.entite.setPosition(p1.add2(o.entite.getPosition(),appoint))
 }
 for(const [k,b] of o.bras.entries()){
  const epaule=b.haut.getPosition()
  // Derrière le ballon, vu du gardien : le pouce vers l'autre main.
  const depuis=p1.sub2(epaule,ballon)
  depuis.y*=.35
  depuis.normalize()
  normale.copy(depuis).mulScalar(.74).addScaled(droite,b.cote*.5).addScaled(HAUT,mix(.2,-.5,bas))
  normale.normalize()
  doigts.copy(HAUT).mulScalar(mix(1,-.85,bas)).addScaled(droite,b.cote*.38).addScaled(devant,mix(.15,.55,bas))
  if(serre>0){
   // Ballon contre la poitrine : les mains passent devant et dessous.
   p2.copy(droite).mulScalar(b.cote*.74).addScaled(devant,.52).addScaled(HAUT,-.42).normalize()
   normale.lerp(normale,p2,serre).normalize()
   p2.copy(devant).mulScalar(.5).addScaled(droite,-b.cote*.75).addScaled(HAUT,.3)
   doigts.lerp(doigts,p2,serre)
  }
  // Ballon contre l'épaule ou au ras du sol : la main glisse sur le côté et
  // l'avant du ballon, là où le bras peut la poser, et reste au-dessus du sol.
  for(let essai=0;essai<5;essai++){
   touche.copy(ballon).addScaled(normale,rayon)
   const serree=touche.distance(epaule)<.31,enterree=touche.y<.075
   if(!serree&&!enterree)break
   if(serree)normale.addScaled(droite,b.cote*.5).addScaled(devant,.4)
   if(enterree)normale.y+=.45
   normale.normalize()
  }
  // Le bout des doigts et le talon du gant ne passent pas sous le sol.
  doigts.normalize()
  doigts.y=clamp(doigts.y,-(touche.y-.02)/.1,(touche.y-.02)/.08)
  normale.mulScalar(-1)
  pole.copy(droite).mulScalar(b.cote*.8).addScaled(HAUT,-.75).addScaled(devant,-.1)
  const libre=poserMain(c,b,touche,normale,doigts,pole,poids)
  mem.mesure.mains[k]=libre
 }
 mem.mesure.prise=poids
}

// Regard : la tête vise le ballon, le cou prend sa part, et le haut du crâne
// reste plus proche de la verticale que le buste couché.
function regarder(o:Outils,ctx:Contexte,poids:number,v:Vol|null){
 if(poids<=0||!ctx.regard)return
 const tete=o.tete.getPosition()
 const vers=p0.set(ctx.regard.x-tete.x,ctx.regard.y-tete.y,ctx.regard.z-tete.z)
 if(vers.lengthSq()<.04)return
 vers.normalize()
 const buste=o.buste.getRotation()
 const face=buste.transformVector(Vec3.BACK,p1),haut=buste.transformVector(HAUT,p2)
 // Pas plus de 55° hors de l'axe du buste.
 const cos=clamp(vers.dot(face),-1,1)
 if(cos<.57){
  const k=Math.sin(.96)/Math.sqrt(Math.max(1e-6,1-cos*cos))
  vers.sub(p3.copy(face).mulScalar(cos)).mulScalar(k).addScaled(face,Math.cos(.96)).normalize()
 }
 haut.lerp(haut,HAUT,.55).normalize()
 base(a1.set(0,0,1),a2.set(0,1,0),vers,haut,q0)
 q1.slerp(o.cou.getRotation(),q0,.4*poids)
 o.cou.setRotation(q1)
 q1.slerp(o.tete.getRotation(),q0,poids)
 o.tete.setRotation(q1)
}

// Corps du plongeon : racine balistique puis ancrée au sol, jambes, bras.
const jeuLacet=new Quat(),pied=new Vec3(),pas=new Vec3()
function voler(c:Corps,_ctx:Contexte,mem:Memoire,n:Extract<Note,{genre:'jeu'}>,v:Vol){
 const o=mem.outils!,w=v.poids,s=v.s
 jeuPos.copy(o.entite.getPosition());jeuCorps.copy(o.corps.getLocalRotation());jeuLacet.copy(o.entite.getRotation())
 for(const [k,j] of o.jambes.entries()){jeuJambes[2*k].copy(j.cuisse.getLocalRotation());jeuJambes[2*k+1].copy(j.tibia.getLocalRotation())}
 // Racine : trajectoire monde depuis l'engagement, tenue à moins de LAISSE de la simulation.
 const lieu=p0.copy(v.depart).addScaled(v.dir,v.x)
 const ecart=Math.hypot(lieu.x-jeuPos.x,lieu.z-jeuPos.z)
 if(ecart>LAISSE){lieu.x=jeuPos.x+(lieu.x-jeuPos.x)*LAISSE/ecart;lieu.z=jeuPos.z+(lieu.z-jeuPos.z)*LAISSE/ecart}
 const releve=v.phase==='relevé'?Math.max(v.u,1e-4):0
 if(!releve||!v.sol)v.sol=(v.sol??new Vec3()).copy(lieu)
 if(releve){
  const retour=ramp((v.u-.22)/.6)
  lieu.set(mix(v.sol.x,jeuPos.x,retour),0,mix(v.sol.z,jeuPos.z,retour))
 }
 mem.mesure.ecart=Math.hypot(lieu.x-n.p.x,lieu.z-n.p.z)
 o.entite.setPosition(mix(jeuPos.x,lieu.x,w),mix(jeuPos.y,v.y-.91,w),mix(jeuPos.z,lieu.z,w))
 o.entite.setRotation(q0.slerp(jeuLacet,v.carre,w))
 o.corps.setLocalRotation(q0.slerp(jeuCorps,eul(v.tangage,0,-s*v.roulis),w))
 // 0 en l'air, 1 une fois le corps posé.
 const posee=v.phase==='envol'?0:v.phase==='réception'?ramp(v.u*1.6):1
 // Jambes en l'air. Dessous : tendue à la poussée, traînante. Dessus : genou monté.
 for(const [k,j] of o.jambes.entries()){
  const dessous=k===v.kb,e=ramp(v.u*1.5)
  const flexion=dessous?mix(-10,8,e):mix(22,48,e),ecartement=dessous?-3:mix(4,12,e),genou=dessous?mix(8,24,e):mix(48,84,e)
  j.cuisse.setLocalRotation(q0.slerp(jeuJambes[2*k],eul(-flexion,0,j.cote*ecartement),w))
  j.tibia.setLocalRotation(q0.slerp(jeuJambes[2*k+1],eul(genou,0,0),w))
 }
 const racine=o.entite.getPosition()
 // Poussée : la jambe du dessous reste sur son appui jusqu'à l'extension
 // complète, cheville en dernier, puis elle quitte le sol et traîne.
 if(!posee){
  const b=o.jambes[v.kb],hanche=b.cuisse.getPosition()
  const tendue=(hanche.distance(v.appel)-.822)/.1
  pole.copy(v.avant).addScaled(v.dir,.5)
  if(tendue<1)atteindre(b.chaine,v.appel,pole,{poids:w*(1-ramp(tendue)),portee:.999})
 }
 // En fin d'envol la cheville arrive la première : elle reste au-dessus du
 // sol et le genou plie, puis le mollet, la cuisse et la hanche se posent.
 if(posee<1)for(const [k,j] of o.jambes.entries()){
  j.tibia.getWorldTransform().transformPoint(j.chaine.bout,pied)
  const garde=k===v.kb?.105:.13
  if(pied.y>=garde)continue
  pied.y=garde
  pole.copy(v.avant).addScaled(HAUT,.3)
  atteindre(j.chaine,pied,pole,{poids:w,portee:.995})
 }
 // Jambe du dessous au sol : couchée sur le côté, genou un peu fléchi vers
 // l'avant. Au relevé le pied glisse sous le bassin et prend appui.
 if(posee>0){
  if(!v.piedBas||!releve)v.piedBas=(v.piedBas??new Vec3()).set(racine.x,.105,racine.z).addScaled(v.dir,-.74).addScaled(v.avant,-.1)
  pied.copy(v.piedBas)
  pole.copy(v.avant)
  if(releve){
   const e=ramp((v.u-.24)/.28)
   pas.set(jeuPos.x,.086,jeuPos.z).addScaled(v.dir,.19).addScaled(v.avant,.12)
   pied.lerp(pied,pas,e)
   pied.y+=.07*Math.sin(Math.PI*e)
   pole.addScaled(HAUT,2*ramp(v.u/.3)).addScaled(v.dir,.4*e)
  }
  atteindre(o.jambes[v.kb].chaine,pied,pole,{poids:w*posee,portee:.995})
 }
 // Jambe du dessus : le pied se pose devant le bassin dès la réception, à
 // plat. Il porte le relevé, puis rejoint son appui de garde d'un pas.
 if(posee>0){
  if(!v.piedHaut||!releve)v.piedHaut=(v.piedHaut??new Vec3()).set(racine.x,.086,racine.z).addScaled(v.avant,.38).addScaled(v.dir,-.2)
  pied.copy(v.piedHaut)
  pole.copy(v.avant).addScaled(HAUT,.9).addScaled(v.dir,.15)
  if(releve){
   const e=ramp((v.u-.56)/.26)
   pas.set(jeuPos.x,.086,jeuPos.z).addScaled(v.dir,-.19).addScaled(v.avant,.12)
   pied.lerp(pied,pas,e)
   pied.y+=.06*Math.sin(Math.PI*e)
  }
  atteindre(o.jambes[v.kt].chaine,pied,pole,{poids:w*posee,portee:.995})
 }
 // Aucun genou sous le sol : s'il descend trop, la jambe plie vers le haut.
 for(const j of o.jambes){
  if(j.tibia.getPosition().y>=.095)continue
  j.tibia.getWorldTransform().transformPoint(j.chaine.bout,pied)
  pied.y=Math.max(pied.y,.105)
  pole.copy(HAUT).addScaled(v.avant,.35)
  atteindre(j.chaine,pied,pole,{poids:w,portee:.995})
 }
 // Bras. Dessous : tendu dans l'axe du corps vers le ballon, couché au sol
 // à la réception. Dessus : tendu vers le ballon, puis posé devant la
 // poitrine, c'est lui qui pousse au relevé.
 if(v.tenu){tenir(c,o,n,v,mem);return}
 o.corps.getRotation().transformVector(HAUT,axeCorps)
 const dessous=o.bras[v.kb],dessus=o.bras[v.kt]
 {
  const epaule=dessous.haut.getPosition()
  cibleMain.copy(epaule).addScaled(axeCorps,.5).addScaled(v.avant,.14)
  if(posee>0){
   if(!v.mainBas||!releve)v.mainBas=(v.mainBas??new Vec3()).set(epaule.x,.012,epaule.z).addScaled(v.dir,.5).addScaled(v.avant,.16)
   cibleMain.lerp(cibleMain,v.mainBas,posee)
  }
  normale.copy(v.avant).mulScalar(mix(.8,.15,posee)).addScaled(HAUT,mix(-.2,-1,posee)).normalize()
  doigts.copy(v.dir).addScaled(v.avant,.25).addScaled(HAUT,mix(.5,0,posee))
  pole.copy(v.avant).mulScalar(-.8).addScaled(HAUT,mix(.25,.9,posee)).addScaled(v.dir,-.3)
  poserMain(c,dessous,cibleMain,normale,doigts,pole,w*(releve?1-ramp((v.u-.2)/.3):1))
 }
 {
  const epaule=dessus.haut.getPosition()
  cibleMain.copy(epaule).addScaled(axeCorps,.43).addScaled(v.avant,.2)
  const descente=v.phase==='envol'?.55*ramp((v.u-.7)/.3):v.phase==='réception'?.55+.45*ramp(v.u*2):1
  if(descente>0){
   const buste=o.buste.getPosition()
   if(!v.mainHaut||!releve)v.mainHaut=(v.mainHaut??new Vec3()).set(buste.x,.012,buste.z).addScaled(v.avant,.4).addScaled(v.dir,.02)
   cibleMain.lerp(cibleMain,v.mainHaut,descente)
  }
  normale.copy(v.avant).mulScalar(mix(.8,.1,descente)).addScaled(HAUT,mix(-.2,-1,descente)).normalize()
  doigts.copy(v.avant).mulScalar(mix(.2,1,descente)).addScaled(v.dir,mix(1,.35,descente)).addScaled(HAUT,mix(.5,0,descente))
  pole.copy(v.avant).mulScalar(-.2).addScaled(HAUT,.9).addScaled(v.dir,-.5)
  poserMain(c,dessus,cibleMain,normale,doigts,pole,w*(releve?1-ramp((v.u-.34)/.3):1))
 }
}

// Ballon capté en plongeant : serré devant la poitrine jusqu'au relevé, les
// deux mains dessus, puis rendu à la pose debout de keeperPose.
const contre=new Vec3()
function tenir(c:Corps,o:Outils,n:Extract<Note,{genre:'jeu'}>,v:Vol,mem:Memoire){
 const {f}=n
 const buste=o.buste.getWorldTransform()
 buste.transformPoint(p1.set(-v.s*.02,.0,.33),contre)
 contre.y=Math.max(RAYON.jeu+.012,contre.y)
 const ramene=ramp((v.t-v.agePrise)/.16)
 const rendu=v.phase==='relevé'?ramp((v.u-.72)/.28):0
 // n.tenu arrive rempli par keeperPose (pose debout) ; v.prise est le lieu de la prise.
 const debout=p2.copy(n.tenu)
 n.tenu.lerp(v.prise,contre,ramene)
 n.tenu.lerp(n.tenu,debout,rendu)
 saisir(c,o,n.tenu,1,f,ramene*.8,mem)
}
