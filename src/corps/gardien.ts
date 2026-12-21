import {Mat4,Quat,Vec3,type GraphNode} from 'playcanvas'
import type {Corps,Contexte} from './index.ts'
import {bras as chaineBras,jambe as chaineJambe,atteindre,type Chaine} from './ik.ts'
import {autour,separer,torsionBras,Spring} from './rotations.ts'
import type {Match,Player} from '../match.ts'
import type {keeperFrame,penaltyClip} from '../keeperPose.ts'
import {LAND,recovery} from '../keeperRecovery.ts'
import {guided} from '../sole.ts'
import {progress} from '../specials/visual.ts'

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
 {genre:'penalty',f:Clip,gant:number,proche:number,lateral?:{ball:Vec3,weight:number},axial?:{ball:Vec3,tuck:number,held:boolean}}|
 {genre:'relance',type:string,t:number,m:Match}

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
const POSE=.08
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
const g1=new Vec3(),g2=new Vec3(),g3=new Vec3(),g4=new Vec3()
/** Hauteur du point le plus bas du gant : boîte de 18 × 15 × 7 cm, la paume sur une face. */
function dessousGant(b:Membre){
 const monde=b.main.getRotation()
 monde.transformVector(DOIGTS,g1);monde.transformVector(g2.set(0,.577,.817),g2);monde.transformVector(Vec3.RIGHT,g3)
 b.main.getWorldTransform().transformPoint(paume(b.cote,g4),g4)
 return g4.y+.03*b.cote*g3.y-.09*Math.abs(g1.y)-.075*Math.abs(g2.y)-.035*Math.abs(g3.y)
}
const voulue=new Quat(),avantQ=new Quat(),mainQ=new Quat(),hautQ=new Quat(),visee=new Vec3(),cote=new Vec3()
/** Pose une main : le milieu de la paume sur `point`, la paume tournée vers
 * `vers` (direction monde, vers l'objet touché), les doigts vers `doigts`.
 * Le coude part du côté de `pole`. La torsion va à l'avant-bras et, quand la
 * couche la répartit (`pose.torsion`), à ses os de torsion puis à la main.
 * `etirement` : allongement maximal des os quand la cible est hors de portée (1 = aucun).
 * `butee` : flexion maximale du poignet en radians.
 * Renvoie l'écart restant entre la paume et `point`, en mètres. */
export function poserMain(c:Corps,b:Membre,point:Vec3,vers:Vec3,doigts:Vec3,pole:Vec3,poids=1,etirement=1,butee=1.22){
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
  atteindre(b.chaine,poignet,cote,{etirement})
  // Torsion voulue de la main par rapport à l'avant-bras, autour de son axe :
  // main = torsion · balancement, la torsion remonte dans l'avant-bras.
  qb.copy(b.bas.getRotation()).conjugate().mul(voulue)
  const angle=-separer(qc.copy(qb).conjugate(),axe,qd,qa)
  const balancement=qd.conjugate()
  // Poignet : 70° de flexion au plus, 86° pour une main en appui au sol.
  const flexion=2*Math.acos(clamp(Math.abs(balancement.w),0,1)),bute=flexion>butee
  if(bute)balancement.slerp(Quat.IDENTITY,balancement,butee/flexion)
  b.bas.setLocalRotation(qc.copy(b.bas.getLocalRotation()).mul(autour(axe,angle*(1-g),qa)))
  for(const [i,part] of TORSION.avantBras.entries())b.tiers[i].setLocalRotation(autour(axe,part*angle*g,qa))
  b.main.setLocalRotation(qc.copy(autour(axe,angle*g,qa)).mul(balancement))
  const main=b.main.getRotation()
  if(bute&&passe<3){main.transformVector(paume(b.cote,loc),contact);continue}
  // Le gant reste au-dessus du sol.
  const dessous=dessousGant(b)-.005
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
  if(dessousGant(b)<.003||b.bas.getPosition().y<.05){
   b.haut.setLocalRotation(haut);b.bas.setLocalRotation(bas);b.main.setLocalRotation(main)
  }
 }
 // Calotte de l'épaule et manche : même partage qu'à l'écriture de la couche.
 if(g){
  axe.copy(b.coude).normalize()
  const ancienne=c.pose.detorsion[b.cote>0?0:1]
  qa.copy(ancienne).conjugate().transformVector(b.manche.getLocalPosition(),va)
  const humerus=torsionBras(b.haut.getLocalRotation(),axe)*g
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
 /** Dernière note de jeu, et plongeon orphelin : keeperPose ne pose plus le gardien (il a le ballon au pied, il sort) alors que le corps est encore à terre. */
 derniere:null as Extract<Note,{genre:'jeu'}>|null,orphelin:false,
 /** Raccord : bras de la dernière image de relance, fondus dans la garde qui suit. */
 raccord:{t:9,q:[new Quat(),new Quat(),new Quat(),new Quat(),new Quat(),new Quat()]},
 /** Match et position simulée de l'image précédente. */
 match:null as Match|null,lieu:{x:0,z:0},
 /** Amorti du saut d'appel et balancement de la garde. */
 amorti:new Spring(.07),appel:0,
 /** Poids du geste de spéciale en cours, de 0 à 1. */
 geste:0,
 /** Poids de la garde à cette image (0 : bras pris par le jeu), et rebond des appuis. */
 garde:0,
 /** Écartement des appuis en garde arrêtée, de 0 à 1. */
 ecarte:0,
 /** Ballon tenu depuis (s), et armé du bras de relance, de 0 à 1. */
 tenuDepuis:0,armer:0,
 /** Hauteur du bassin écrite par le jeu à cette image. */
 bassinJeu:.79,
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
 const y0=f.pelvis,tv=clamp(.29+.36*(y0-.4),.25,.48)
 mem.vol={s,kb:s>0?0:1,kt:s>0?1:0,t:0,tv,ts:.2,tg:.1,tr:.95,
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
 if(mem.orphelin){
  v.t+=dt*3.6
  if(v.t>=duree(v))mem.vol=null
  return
 }
 if(f.held&&!v.tenu){v.tenu=true;v.agePrise=v.t;v.prise.copy(n.cible)}
 let hate=1,tenue=1
 const reste=duree(v)-v.t
 if(v.tenu){
  // La simulation pose le ballon au pied 0,74 s après une prise autonome
  // (3 s pour un gardien dirigé) : le relevé doit être fini avant.
  const fin=(m.owner===m.active||m.owner===m.secondActive?3:.74)-.08-f.age
  if(fin<reste)hate=tenue=clamp(reste/Math.max(.04,fin),1,5)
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
 // Relevé lisible : quand la simulation repart, le relevé ne va pas plus de
 // 1,25 fois plus vite (0,56 s) ; seuls un nouveau tir (3,2) ou un ballon
 // tenu à poser au pied le pressent davantage.
 if(v.phase==='relevé'&&!(f.hop>0||f.contact>.2&&!pare&&!f.held))hate=Math.min(hate,Math.max(1.25,tenue))
 v.t+=dt*hate
 if(v.t>=duree(v))mem.vol=null
}

// ───────────────────────────── avant l'écriture des os ─────────────────────────────
const tronc=new Quat()
/** Avant l'écriture des os : bassin, colonne, buste, clavicules et bras de garde. */
export function poser(c:Corps,ctx:Contexte){
 const mem=c.memoire.gardien
 let n=mem.note
 mem.note=null
 // Plongeon en cours et plus de note : le jeu a repris le gardien (ballon au
 // pied, sortie). Le corps finit de se relever trois fois plus vite vers
 // la pose que le jeu écrit, au lieu de sauter du sol à la station debout.
 mem.orphelin=!n&&!!mem.vol&&!!mem.derniere&&mem.actif&&!ctx.coupure&&!ctx.etat.celebration&&!ctx.etat.penalty&&!ctx.etat.duel
 if(mem.orphelin)n=mem.derniere
 mem.image=mem.actif?n:null
 mem.mesure.phase=''
 if(!n||!mem.actif||ctx.coupure){mem.vol=null;if(!n||!mem.actif)return}
 const o=mem.outils??=outiller(c)
 if(n.genre!=='jeu'){
  mem.vol=null
  if(n.genre==='penalty')poserPenalty(c,n);else{
   // Appuis posés par keeperPose : le bassin bouge, les chevilles restent.
   for(const [k,j] of o.jambes.entries()){
    j.tibia.getWorldTransform().transformPoint(j.chaine.bout,mem.appuis[2*k])
    mem.appuis[2*k+1].copy(j.tibia.getPosition())
   }
   poserRelance(c,n)
  }
  return
 }
 mem.raccord.t+=ctx.dt
 mem.derniere=n
 const {f}=n,pose=c.pose
 mem.bassinJeu=o.entite.getPosition().y+.91
 // Autre match, ou gardien replacé d'un coup : le plongeon en cours n'a plus lieu d'être.
 if(mem.match!==n.m||Math.hypot(n.p.x-mem.lieu.x,n.p.z-mem.lieu.z)>1)mem.vol=null
 mem.match=n.m;mem.lieu.x=n.p.x;mem.lieu.z=n.p.z
 for(const [k,j] of o.jambes.entries()){
  j.tibia.getWorldTransform().transformPoint(j.chaine.bout,mem.appuis[2*k])
  mem.appuis[2*k+1].copy(j.tibia.getPosition())
 }
 // Spéciale de gardien en cours (src/specials/gesture.ts) : son geste passe
 // devant, le corps n'engage pas de plongeon et laisse les bras.
 const geste=mem.geste=Math.sin(Math.PI*clamp(progress(n.m,n.p.id)))
 if(mem.vol)avancer(mem,ctx.dt,n);else if(geste<.25)engager(c,mem,n)
 const v=mem.vol
 if(mem.orphelin){
  if(!v)return
  evaluer(v,mem.bassinJeu,8)
  mem.mesure.phase=v.phase
  troncVol(c,v)
  return
 }
 // Garde : dos rond, épaules en avant, coudes fléchis, mains à la taille.
 const libreMains=(1-f.glove)*(1-f.held)
 const garde=libreMains*(1-f.block)*(1-clamp(f.falling))*(1-geste)
 // Amorti du saut d'appel : le bassin plonge à la retombée puis remonte.
 const retombe=mem.appel>0&&f.hop<=0?1:0
 mem.appel=f.hop
 if(retombe)mem.amorti.v-=2
 const creux=clamp(mem.amorti.follow(0,ctx.dt),-.05,.02)
 const pas=f.motion*(1-f.contact)
 const souffle=Math.sin(ctx.horloge*2.65+ctx.id)
 const penche=clamp(f.roll/60,-1,1)
 // Ballon chez l'adversaire à moins de 16 m : le gardien sautille sur ses
 // appuis (1,2 cm à 0,9 Hz), les genoux travaillent, les semelles restent au sol.
 const b=n.m.ball,menace=n.m.owner>=0&&n.m.players[n.m.owner].team!==n.p.team?clamp((16-Math.hypot(b.x-n.p.x,b.z-n.p.z))/6):0
 const sautille=.5+.5*Math.sin(ctx.horloge*11.9+ctx.id)
 mem.garde=garde;mem.ecarte+=(garde*(1-pas)*(1-pas)-mem.ecarte)*Math.min(1,ctx.dt*3)
 // Ballon en main depuis 0,25 s : le gardien arme sa relance. Le ballon passe
 // sur la hanche droite, le buste tourne et recule, le poids passe derrière.
 mem.tenuDepuis=f.held>.9&&!v?mem.tenuDepuis+ctx.dt:0
 const armer=mem.armer=ramp((mem.tenuDepuis-.25)/.3)
 if(armer>0){
  // Poids sur la jambe arrière : le bassin recule de 6 cm et descend de 3 cm.
  pose.bassin.p.z-=.06*armer;pose.bassin.p.y-=.03*armer
  pose.bassin.q.mul(eul(-4*armer,-18*armer,0))
  pose.colonne.mul(eul(-6*armer,-20*armer,0));pose.buste.mul(eul(-7*armer,-26*armer,6*armer))
 }
 // Garde basse : le bassin descend de 5 cm, genoux pliés ; sous la menace il
 // rebondit de 3 cm sur l'avant des pieds, à 1,9 Hz.
 pose.bassin.p.y+=creux-(.1+.04*(1-pas)+.03*sautille*menace)*garde*(1-.6*pas)
 pose.bassin.p.x+=.012*Math.sin(ctx.horloge*1.1+ctx.id*2)*garde*(1-pas)
 // Le buste penche vers le ballon (poids vers l'avant), le bassin retient : la jambe d'appui reste sous le corps.
 const dos=5+16*garde-6*f.high*f.contact+60*-creux
 pose.bassin.q.mul(eul(10*garde,0,-7*penche))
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
  m.avant.q.mul(eul((-36+3*souffle+5*sautille*menace*(1-pas))*garde,0,0)).mul(autour(axe,cote*.95*garde,qa))
 }
 if(!v)return
 evaluer(v,mem.bassinJeu,f.tilt)
 mem.mesure.phase=v.phase
 troncVol(c,v)
}
// Tronc du plongeon : corps en ligne en l'air, épaules relevées du sol à la réception.
function troncVol(c:Corps,v:Vol){
 const pose=c.pose
 const w=v.poids,flanc=v.s*volFlanc(v),flex=volFlexion(v)
 pose.suivi.bras=pose.suivi.tete=1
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
const ENVOL=64
/** Hauteur ajoutée au bassin au milieu de l'envol, en mètres. */
const ENVOL_HAUT=.12
// Valeurs de l'image : phase, position latérale, hauteur du bassin, roulis, tangage, poids.
function evaluer(v:Vol,bassin:number,tangage:number){
 const t=v.t,a=v.tv,b=a+v.ts,c=b+v.tg
 v.x=course(v,t)
 if(t<a){
  v.phase='envol';v.u=t/a
  // Vraie phase en l'air : le bassin monte de 12 cm de plus au milieu de l'envol.
  v.y=Math.max(FLANC+POSE,v.y0+v.vy*t-4.905*t*t+ENVOL_HAUT*Math.sin(Math.PI*v.u))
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
  v.y=cle(v.u,[[0,FLANC],[.3,.37],[.56,.62],[.8,Math.min(.77,bassin)],[1,bassin]])
  v.roulis=cle(v.u,[[0,COUCHE.roulis],[.26,50],[.55,12],[.8,0]])
  v.contre=cle(v.u,[[0,COUCHE.pente],[.26,0]])
  v.tangage=cle(v.u,[[0,5],[.4,17],[.8,14],[1,tangage]])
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
 if(n.genre==='penalty')finirPenalty(c,ctx,mem.outils,n)
 if(n.genre==='relance')finirRelance(c,ctx,mem,n)
 if(n.genre!=='jeu')return
 const o=mem.outils,v=mem.vol,{f}=n
 mem.mesure.mains[0]=mem.mesure.mains[1]=mem.mesure.prise=0
 if(mem.orphelin){
  if(v){voler(c,ctx,mem,n,v);degager(c,o);regarder(o,ctx,v.poids,v);visage(c,o,n.m.ball,RAYON.jeu)}
  return
 }
 if(v)voler(c,ctx,mem,n,v)
 // Hors plongeon, le bassin a bougé (balancement, amorti, retenue) : les
 // chevilles reviennent où le jeu les a posées, le genou du même côté.
 // En garde arrêtée, les pieds s'écartent de 7 cm chacun et les genoux s'ouvrent.
 if(!v){
  o.entite.getRotation().transformVector(Vec3.RIGHT,droite)
  for(const [k,j] of o.jambes.entries()){
   pied.copy(mem.appuis[2*k]).addScaled(droite,j.cote*.07*mem.ecarte)
   pole.sub2(mem.appuis[2*k+1],j.cuisse.getPosition()).addScaled(droite,j.cote*.3*mem.ecarte)
   atteindre(j.chaine,pied,pole,{portee:.9995})
  }
 }
 if(!v&&mem.garde>.01)garder(c,o,n,mem.garde)
 if(!v&&mem.armer>0){
  const lacet=o.entite.getRotation()
  lacet.transformVector(Vec3.RIGHT,droite);lacet.transformVector(Vec3.BACK,devant)
  p3.copy(o.corps.getPosition()).addScaled(droite,-.34).addScaled(devant,-.12).addScaled(HAUT,.14)
  n.tenu.lerp(n.tenu,p3,mem.armer);n.cible.copy(n.tenu)
 }
 // Mains sur le ballon : la cible reste celle de keeperPose.
 // En plongeon, la cible de la parade reste en arrière du corps qui vole :
 // sitôt le ballon touché, les bras reprennent l'axe du plongeon.
 const pare=n.p.recovery>0&&n.m.lastKicker===n.p.id&&n.m.owner<0
 const prise=Math.max(f.glove,f.held)*(v&&pare?1-ramp(f.age/.09):1)*(1-.85*mem.geste)
 if(prise>.02&&!(v&&v.tenu))saisir(c,o,n.cible,prise,f,f.waiting,mem,!!v)
 // Après une relance, les bras reviennent à la garde en 0,26 s au lieu de sauter.
 const suite=1-ramp(mem.raccord.t/.26)
 if(suite>0&&!v)for(const [k,b] of o.bras.entries()){
  b.haut.setLocalRotation(q0.slerp(b.haut.getLocalRotation(),mem.raccord.q[3*k],suite))
  b.bas.setLocalRotation(q0.slerp(b.bas.getLocalRotation(),mem.raccord.q[3*k+1],suite))
  b.main.setLocalRotation(q0.slerp(b.main.getLocalRotation(),mem.raccord.q[3*k+2],suite))
 }
 degager(c,o)
 regarder(o,ctx,v?v.poids:0,v)
 visage(c,o,n.m.ball,RAYON.jeu)
}

// Garde : coudes bas et écartés, mains devant le corps entre la taille et
// la poitrine, paumes vers le ballon, qu'elles suivent de 25° au plus.
const versBallon=new Vec3()
function garder(c:Corps,o:Outils,n:Extract<Note,{genre:'jeu'}>,poids:number){
 const lacet=o.entite.getRotation()
 lacet.transformVector(Vec3.RIGHT,droite);lacet.transformVector(Vec3.BACK,devant)
 const bassin=o.corps.getPosition(),b=n.m.ball
 versBallon.set(b.x-bassin.x,0,b.z-bassin.z)
 const loin=versBallon.length()
 const lateral=loin>.3?clamp(versBallon.dot(droite)/loin,-.42,.42):0
 const haut=loin>.3?clamp((b.y-.9)/Math.max(2,loin)*1.5,-.06,.14):0
 for(const b2 of o.bras){
  const avant=p2.copy(devant).addScaled(droite,lateral).normalize()
  cibleMain.copy(bassin).addScaled(avant,.47).addScaled(droite,b2.cote*.4).addScaled(HAUT,.13+haut)
  normale.copy(avant).addScaled(droite,-b2.cote*.2).addScaled(HAUT,.05).normalize()
  doigts.copy(HAUT).addScaled(avant,.12).addScaled(droite,b2.cote*.3)
  pole.copy(droite).mulScalar(b2.cote).addScaled(HAUT,-.8).addScaled(avant,-.25)
  poserMain(c,b2,cibleMain,normale,doigts,pole,poids,1,1.4)
 }
}

// Dernier filet : un gant que la pose du jeu laisse sous le sol (ballon
// rasant, buste très penché) remonte à sa hauteur, sans changer d'orientation.
function degager(c:Corps,o:Outils){
 for(const b of o.bras){
  const dessous=dessousGant(b)-.005
  if(dessous>=0&&b.bas.getPosition().y>=.05)continue
  const monde=b.main.getRotation()
  monde.transformVector(DOIGTS,doigts)
  monde.transformVector(Vec3.RIGHT,normale).mulScalar(-b.cote)
  b.main.getWorldTransform().transformPoint(paume(b.cote,loc),touche)
  touche.y-=Math.min(0,dessous)
  pole.sub2(b.bas.getPosition(),b.haut.getPosition()).add(HAUT)
  poserMain(c,b,touche,normale,doigts,pole)
 }
}

// Mains en W au-dessus de la poitrine, en corbeille en dessous, de part et
// d'autre du ballon quand il est hors de portée de la seconde main.
const centre=new Vec3(),normale=new Vec3(),doigts=new Vec3(),pole=new Vec3(),droite=new Vec3(),devant=new Vec3(),touche=new Vec3()
/** Flexion du poignet d'une main en appui au sol, en radians. */
const APPUI=1.5
/** Portée d'une paume depuis l'épaule, bras presque tendu, en mètres. */
const PORTEE_PAUME=.565
const appoint=new Vec3()
function saisir(c:Corps,o:Outils,ballon:Vec3,poids:number,f:Garde,serre:number,mem:Memoire,enVol=false){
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
 // En plongeon les jambes ne sont plus reprises après ce déplacement : le corps ne descend pas.
 if(enVol&&appoint.y<0)appoint.y=0
 const pas=appoint.length()
 if(pas>1e-4){
  appoint.mulScalar(Math.min(pas,.14)/pas*poids)
  o.entite.setPosition(p1.add2(o.entite.getPosition(),appoint))
 }
 // Parade en vol : seul le bras le plus proche va au ballon ; l'autre, qui
 // devrait passer devant le visage, reste tendu dans l'axe du plongeon.
 const ecarts=o.bras.map(b=>b.haut.getPosition().distance(ballon))
 for(const [k,b] of o.bras.entries()){
  const loin=enVol&&serre<=0?ramp((ecarts[k]-ecarts[1-k])/.1):0
  if(loin>=.99){mem.mesure.mains[k]=0;continue}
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
  const libre=poserMain(c,b,touche,normale,doigts,pole,poids*(1-loin))
  mem.mesure.mains[k]=loin>0?0:libre
 }
 mem.mesure.prise=poids
}

// Visage dégagé. Repère de l'os Head (mesuré sur le maillage Skin) : visage
// vers +Z, front du visage à z = 0,22, menton à y = 0, haut du front à 0,36 ; la
// boîte compte la demi-longueur du gant (9 cm) et le menton.
// Un gant dans la boîte devant le visage le masque vu du terrain.
const VISAGE={demiLargeur:.32,bas:-.08,haut:.48,devant:-.05,loin:.7}
const inverseTete=new Mat4(),repereTete=new Vec3()
/** Vrai si la paume de la main k est devant le visage. */
export function masque(c:Corps,k:number){
 const t=c.os.Head
 inverseTete.copy(t.getWorldTransform()).invert()
 inverseTete.transformPoint(paumeMonde(c,k,repereTete),repereTete)
 const l=repereTete
 return l.z>VISAGE.devant&&l.z<VISAGE.loin&&Math.abs(l.x)<VISAGE.demiLargeur&&l.y>VISAGE.bas&&l.y<VISAGE.haut
}
/** Dernière passe : une main devant le visage s'écarte sur le côté (de son
 * propre côté), orientation gardée, sauf si elle touche le ballon. */
const essais=[new Vec3(),new Vec3(),new Vec3(),new Vec3()]
function visage(c:Corps,o:Outils,ballon:{x:number,y:number,z:number}|null,rayon:number){
 for(const [k,b] of o.bras.entries()){
  if(!masque(c,k))continue
  if(ballon&&paumeMonde(c,k,touche).distance(p0.set(ballon.x,ballon.y,ballon.z))<rayon+.08)continue
  // Sorties possibles de la boîte : sur le côté (le plus proche, puis le sien), au-dessus du front, sous le menton.
  const l=repereTete,cote=Math.sign(l.x)||b.cote,marge=.08
  essais[0].set(cote*(VISAGE.demiLargeur+marge),l.y,l.z)
  essais[1].set(l.x,VISAGE.haut+marge,l.z)
  essais[2].set(-cote*(VISAGE.demiLargeur+marge),l.y,l.z)
  essais[3].set(l.x,VISAGE.bas-marge,l.z)
  const ordre=[0,1,2,3].sort((a,z)=>essais[a].distance(l)-essais[z].distance(l))
  const monde=b.main.getRotation()
  monde.transformVector(DOIGTS,doigts)
  monde.transformVector(Vec3.RIGHT,normale).mulScalar(-b.cote)
  pole.sub2(b.bas.getPosition(),b.haut.getPosition()).addScaled(HAUT,.5)
  const depart=[b.haut.getLocalRotation().clone(),b.bas.getLocalRotation().clone(),b.main.getLocalRotation().clone()]
  for(const e of ordre){
   o.tete.getWorldTransform().transformPoint(essais[e],touche)
   poserMain(c,b,touche,normale,doigts,pole,1,1.04)
   if(!masque(c,k))break
   b.haut.setLocalRotation(depart[0]);b.bas.setLocalRotation(depart[1]);b.main.setLocalRotation(depart[2])
  }
 }
 crane(c,o,ballon,rayon)
}

// Crâne et coiffure : sphère de 0,205 m autour de (0 ; 0,21 ; 0) dans le
// repère de l'os Head, plus 8,5 cm pour les coiffures hautes (vanilles). Le gant (7 cm autour
// du milieu de la paume), le poignet (5 cm) et le milieu de l'avant-bras
// (4,5 cm) restent dehors.
const CRANE={centre:new Vec3(0,.22,0),rayon:.29}
const centreCrane=new Vec3(),pointBras=new Vec3()
/** Enfoncement le plus fort de la main k (gant, poignet, avant-bras) dans le crâne, en mètres ; ≤ 0 : dehors. */
export function dansTete(c:Corps,k:number){
 const s=k?'R':'L',main=c.os['Hand'+s],avant=c.os['Forearm'+s]
 c.os.Head.getWorldTransform().transformPoint(CRANE.centre,centreCrane)
 let pire=-9
 pire=Math.max(pire,CRANE.rayon+.07-paumeMonde(c,k,pointBras).distance(centreCrane))
 pire=Math.max(pire,CRANE.rayon+.05-main.getPosition().distance(centreCrane))
 pointBras.add2(main.getPosition(),avant.getPosition()).mulScalar(.5)
 pire=Math.max(pire,CRANE.rayon+.045-pointBras.distance(centreCrane))
 return pire
}
const sortie=new Vec3()
/** La main qui entre dans le crâne en ressort : la paume s'éloigne du centre
 * de la tête, puis passe au-dessus ou à côté ; orientation gardée. */
function crane(c:Corps,o:Outils,ballon:{x:number,y:number,z:number}|null,rayon:number){
 for(const [k,b] of o.bras.entries()){
  if(dansTete(c,k)<=0)continue
  const monde=b.main.getRotation()
  monde.transformVector(DOIGTS,doigts)
  monde.transformVector(Vec3.RIGHT,normale).mulScalar(-b.cote)
  pole.sub2(b.bas.getPosition(),b.haut.getPosition()).addScaled(HAUT,.5)
  const depart=[b.haut.getLocalRotation().clone(),b.bas.getLocalRotation().clone(),b.main.getLocalRotation().clone()]
  const tete=o.tete.getWorldTransform()
  tete.transformPoint(CRANE.centre,centreCrane)
  // Essais : dans le prolongement de la paume, puis au-dessus de la tête de son côté, puis sur son côté.
  paumeMonde(c,k,sortie).sub(centreCrane)
  if(sortie.lengthSq()<1e-6)tete.transformVector(Vec3.UP,sortie)
  sortie.normalize()
  const essaisCrane=[sortie.clone(),new Vec3(),new Vec3()]
  tete.transformVector(p1.set(.45*b.cote,1,0),essaisCrane[1]).normalize()
  tete.transformVector(p1.set(b.cote,.2,.1),essaisCrane[2]).normalize()
  // Coude : d'abord là où il est, puis à l'opposé de la tête (l'avant-bras ne traverse plus le crâne).
  const poles=[pole.clone(),new Vec3().sub2(b.bas.getPosition(),centreCrane).normalize().addScaled(HAUT,.3)]
  let mieux=9,q:Quat[]|null=null
  // Premier essai : la main reste où elle est, seul le coude change de côté.

  // Main sur le ballon (contact) : elle y reste, seul le coude passe de l'autre côté.
  const surBallon=!!ballon&&paumeMonde(c,k,p2).distance(p3.set(ballon.x,ballon.y,ballon.z))<rayon+.08
  const cibles=[paumeMonde(c,k,new Vec3()),...surBallon?[]:essaisCrane.flatMap(d=>[.13,.2].map(loin=>new Vec3().copy(centreCrane).addScaled(d,CRANE.rayon+loin)))]
  essai:for(const coude of poles)for(const cible of cibles){
   poserMain(c,b,cible,normale,doigts,coude,1,1.04)
   const reste=Math.max(dansTete(c,k),masque(c,k)?.01:-9)
   if(reste<mieux){mieux=reste;q=[b.haut.getLocalRotation().clone(),b.bas.getLocalRotation().clone(),b.main.getLocalRotation().clone()]}
   if(reste<=0)break essai
   b.haut.setLocalRotation(depart[0]);b.bas.setLocalRotation(depart[1]);b.main.setLocalRotation(depart[2])
  }
  if(q){b.haut.setLocalRotation(q[0]);b.bas.setLocalRotation(q[1]);b.main.setLocalRotation(q[2])}
 }
}

const LIMITE_REGARD=.54
// Regard : la tête vise le ballon, le cou prend sa part, et le haut du crâne
// reste plus proche de la verticale que le buste couché.
function regarder(o:Outils,ctx:Contexte,poids:number,v:Vol|null){
 if(poids<=0||!ctx.regard)return
 const tete=o.tete.getPosition()
 const vers=p0.set(ctx.regard.x-tete.x,ctx.regard.y-tete.y,ctx.regard.z-tete.z)
 if(vers.lengthSq()<.04)return
 vers.normalize()
 // Corps couché, ballon au sol tout près : le visage ne plonge pas vers la terre, il reste lisible.
 if(vers.y<-.2){vers.y=-.2;vers.normalize()}
 const buste=o.buste.getRotation()
 const face=buste.transformVector(Vec3.BACK,p1),haut=buste.transformVector(HAUT,p2)
 // Pas plus de 31° hors de l'axe du buste : le visage reste tourné vers le jeu.
 const cos=clamp(vers.dot(face),-1,1)
 if(cos<Math.cos(LIMITE_REGARD)){
  const k=Math.sin(LIMITE_REGARD)/Math.sqrt(Math.max(1e-6,1-cos*cos))
  vers.sub(p3.copy(face).mulScalar(cos)).mulScalar(k).addScaled(face,Math.cos(LIMITE_REGARD)).normalize()
 }
 haut.lerp(haut,HAUT,.7).normalize()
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
  // Appui tenu en entier tant que la jambe plie : un fondu entre jambe pliée et jambe traînante passerait par le sol.
  if(tendue<1)atteindre(b.chaine,v.appel,pole,{poids:1-ramp((tendue-.6)/.4),portee:.999})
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
  atteindre(j.chaine,pied,pole,{portee:.995})
 }
 // Bras. Dessous : tendu dans l'axe du corps vers le ballon, couché au sol
 // à la réception. Dessus : tendu vers le ballon, puis posé devant la
 // poitrine, c'est lui qui pousse au relevé.
 if(v.tenu&&!mem.orphelin){tenir(c,o,n,v,mem);return}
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
  // Devant le corps et de son côté, pas au-dessus de la tête : vu du terrain le gant ne passe pas sur le visage.
  o.corps.getRotation().transformVector(Vec3.RIGHT,p3).mulScalar(dessus.cote)
  cibleMain.copy(epaule).addScaled(axeCorps,.24).addScaled(v.avant,.5).addScaled(p3,.14)
  const descente=v.phase==='envol'?.55*ramp((v.u-.7)/.3):v.phase==='réception'?.55+.45*ramp(v.u*2):1
  if(descente>0){
   const buste=o.buste.getPosition()
   if(!v.mainHaut||!releve)v.mainHaut=(v.mainHaut??new Vec3()).set(buste.x,.012,buste.z).addScaled(v.avant,.27).addScaled(v.dir,.02)
   cibleMain.lerp(cibleMain,v.mainHaut,descente)
  }
  normale.copy(v.avant).mulScalar(mix(.8,.1,descente)).addScaled(HAUT,mix(-.2,-1,descente)).normalize()
  doigts.copy(v.avant).mulScalar(mix(.2,1,descente)).addScaled(v.dir,mix(1,.35,descente)).addScaled(HAUT,mix(.5,0,descente))
  pole.copy(v.avant).mulScalar(-.2).addScaled(HAUT,.9).addScaled(v.dir,-.5)
  poserMain(c,dessus,cibleMain,normale,doigts,pole,w*(releve?1-ramp((v.u-.34)/.3):1),1,mix(1.22,APPUI,descente))
 }
 // Fin du relevé : les mains quittent le sol et remontent devant la poitrine,
 // prêtes, au lieu de pendre entre les genoux.
 const pret=releve?Math.sin(Math.PI*clamp((v.u-.4)/.6))*.85*w:0
 if(pret>.01)for(const b of o.bras){
  const buste=o.buste.getPosition()
  cibleMain.copy(buste).addScaled(v.avant,.36).addScaled(v.dir,b.cote*s*.2).addScaled(HAUT,-.2)
  normale.copy(v.avant).addScaled(HAUT,-.5).normalize()
  doigts.copy(HAUT).addScaled(v.avant,.8)
  pole.copy(v.dir).mulScalar(b.cote*s*.8).addScaled(HAUT,-.7).addScaled(v.avant,-.2)
  poserMain(c,b,cibleMain,normale,doigts,pole,pret)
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
 saisir(c,o,n.tenu,1,f,ramene*.8,mem,true)
}

// ───────────────────────────── penalty ─────────────────────────────
// La simulation du tir au but (src/shootout/physics.ts) donne déjà le bassin
// et les mains du plongeon, et keeperPose les pose : rien ne bouge de là. Le
// corps reçoit ce qui manquait : buste relevé du sol, clavicules, tête tournée
// vers le ballon, jambes en ciseau en l'air puis couchées, main du dessus en
// appui. Tout se lit sur l'horloge du tir : aucun état, les ralentis et les
// relectures rendent la même pose.
function poserPenalty(c:Corps,n:Extract<Note,{genre:'penalty'}>){
 const {f}=n,pose=c.pose,s=Math.sign(f.u)
 if(!s||f.side<=0&&f.t<LAND){
  // Garde et arrêts sur place : dos rond, épaules en avant.
  const calme=1-clamp(f.center*2)
  // Garde : dos rond, buste penché vers le tireur.
  const garde=calme*(1-ramp(f.t/.14))
  pose.colonne.mul(eul(3*calme+4*garde,0,0));pose.buste.mul(eul(4*calme+5*garde,0,0))
  for(const k of [0,1])pose.clavicules[k].mul(eul(0,(k?1:-1)*6*calme,(k?-1:1)*(3+10*f.high*f.center)))
  pose.suivi.bras=pose.suivi.tete=1
  return
 }
 const w=ramp(f.side/.6),air=1-f.fall,flanc=s*w*mix(5,2,f.fall)
 pose.colonne.mul(eul(0,0,.45*flanc));pose.buste.mul(eul(-3*w*air,0,.55*flanc))
 const kb=s>0?0:1,kt=1-kb
 pose.clavicules[kb].mul(eul(0,0,(kb?-1:1)*17*w))
 pose.clavicules[kt].mul(eul(0,(kt?1:-1)*8*w,(kt?-1:1)*6*w))
 pose.suivi.bras=pose.suivi.tete=1
}
// Au sol les deux chevilles ont leur propre trajectoire. Le pied du
// dessus porte le bassin pendant que l'autre se replie dessous, puis
// le second appui se remet en ligne. Aucune pose précédente requise.
function appuisPenalty(o:Outils,dir:Vec3,avant:Vec3,kb:number,f:Clip){
 if(!f.fall)return
 const {u,forward,across,under,over}=recovery(f.t)
 // Seulement à la réception, avancer le pied pour dégager l'autre genou.
 const place=ramp((f.fall-.62)/.38)
 const root=o.entite.getPosition()
 for(const [k,j] of o.jambes.entries()){
  const bas=k===kb,etape=bas?under:over
  const haut=Math.sin(Math.PI*etape)
  const cote=bas?mix(-.74,-.15,etape):mix(-.2-.12*place,-.61,etape)
  const axe=bas?mix(-.1,.105,etape)-.025*haut:mix(.38+.21*place,.14,etape)
  const y=bas?mix(.105,.085,etape):.085
  pied.set(root.x,y+.085*haut,root.z).addScaled(dir,cote-across).addScaled(avant,axe-forward)
  if(bas)pole.copy(avant).addScaled(dir,.32*under).addScaled(HAUT,.19*haut+.36*under*(1-over))
  else pole.copy(avant).addScaled(dir,.15-.63*ramp(u/.56)).addScaled(HAUT,.9*(1-etape))
  atteindre(j.chaine,pied,pole,{poids:f.fall,portee:.995})
  if(f.fall<1)continue
  const s=kb===0?1:-1
  const angle=bas?eul(29*(1-under),10*s*under,-80*s*(1-under)):eul(0,-10*s,0)
  guided.set(j.tibia,{rotation:angle.mul2(o.entite.getRotation(),angle),planted:etape===1||!bas&&!etape})
 }
}

// Le gardien a bloqué : garder les deux mains sur le ballon y compris
// quand le tronc bascule. Sinon, amortir sur les paumes et repousser le sol.
function gantsPenalty(c:Corps,o:Outils,n:Extract<Note,{genre:'penalty'}>,dir:Vec3,avant:Vec3,kb:number){
 const {f,lateral}=n,{u,forward,across}=recovery(f.t)
 const root=o.entite.getPosition(),bassin=o.corps.getPosition()
 for(const [k,b] of o.bras.entries()){
  const bas=k===kb,sens=bas?1:-1
  const libre=k===n.proche?1-n.gant:1
  const w=lateral?ramp((f.t-.4)/.18):ramp((f.t-.49)/.15)*libre
  if(!w)continue
  const lever=bas?ramp((u-.12)/.55):ramp((u-.19)/.53)
  cibleMain.set(root.x,.015,root.z).addScaled(dir,(bas?.85:.38)-across).addScaled(avant,(bas?.20:.30)-forward)
  const garde=p2.copy(bassin).addScaled(dir,sens*.36).addScaled(avant,.41).addScaled(HAUT,.16)
  if(f.pump){
   p1.set(root.x,k?.72:1.73+.19*Math.sin(f.pump*Math.PI),root.z).addScaled(dir,sens*(k?.36:.48)).addScaled(avant,.30)
   garde.lerp(garde,p1,f.pump)
  }
  cibleMain.lerp(cibleMain,garde,lever)
  normale.copy(avant).mulScalar(.1+.78*lever).addScaled(HAUT,lever-1).addScaled(dir,-.25*sens*lever).normalize()
  doigts.copy(avant).addScaled(dir,(bas?.88:.35)*(1-lever)).addScaled(HAUT,.7*lever)
  pole.copy(avant).mulScalar(-.25).addScaled(HAUT,mix(.8,-.74,lever)).addScaled(dir,sens*.8)
  if(lateral){
   const q=o.corps.getRotation(),a=lateral.weight
   q.transformVector(p0.set(b.cote*.83,-.24,.5),p1).normalize()
   cibleMain.lerp(cibleMain,p2.copy(lateral.ball).addScaled(p1,RAYON.penalty),a)
   normale.lerp(normale,p1.mulScalar(-1),a).normalize()
   doigts.lerp(doigts,q.transformVector(p0.set(-b.cote*.32,.2,.86),p1),a)
   pole.lerp(pole,q.transformVector(p0.set(b.cote*.92,-.69,-.2),p1),a)
  }
  poserMain(c,b,cibleMain,normale,doigts,pole,w,lateral?1:1.09-.09*lever,APPUI)
 }
}
// Tir axial. Les deux paumes encadrent le ballon, pouces vers l'intérieur.
// Prise basse en corbeille, doigts vers le haut sur une frappe haute.
// Après une parade non bloquée, les coudes retrouvent la garde en souplesse.
function gantsAxe(c:Corps,o:Outils,n:Extract<Note,{genre:'penalty'}>){
 const {ball,tuck,held}=n.axial!
 const q=o.entite.getRotation(),bassin=o.corps.getPosition()
 q.transformVector(Vec3.RIGHT,droite)
 q.transformVector(Vec3.BACK,devant)
 const bas=ramp((bassin.y+.32-ball.y)/.36)
 const largeur=Math.abs(p0.sub2(ball,bassin).dot(droite))
 const poids=1-n.f.pump
 if(!poids)return
 for(const [k,b] of o.bras.entries()){
  const cote=b.cote
  const contact=n.gant*(held||k===n.proche?1:1-ramp((largeur-.145)/.23))
  const repos=p1.copy(bassin).addScaled(devant,.425).addScaled(droite,cote*.265).addScaled(HAUT,.16)
  normale.copy(droite).mulScalar(cote*.88).addScaled(devant,mix(-.55,.34,tuck)).addScaled(HAUT,-.32*bas-.12*tuck).normalize()
  // En bout de bras, poser la paume sur la face accessible de la sphère.
  // Au sol le premier contact se fait par le dessus, puis les mains
  // enveloppent le cuir en le soulevant, sans allonger les avant-bras.
  const epaule=p2.sub2(b.haut.getPosition(),ball)
  const limite=ramp((epaule.length()-.52)/.19)*.83
  normale.lerp(normale,epaule.normalize(),limite).normalize()
  cibleMain.copy(ball).addScaled(normale,RAYON.penalty)
  cibleMain.lerp(repos,cibleMain,contact)
  normale.mulScalar(-contact).addScaled(devant,1-contact).normalize()
  doigts.copy(HAUT).mulScalar(mix(.82,mix(1,-.88,bas),contact))
   .addScaled(devant,.38+.46*bas*contact).addScaled(droite,cote*(.31-.48*tuck))
  pole.copy(droite).mulScalar(.76*cote).addScaled(HAUT,-.91).addScaled(devant,-.18)
  poserMain(c,b,cibleMain,normale,doigts,pole,poids)
 }
}

function finirPenalty(c:Corps,ctx:Contexte,o:Outils,n:Extract<Note,{genre:'penalty'}>){
 const {f}=n,s=Math.sign(f.u)
 if(s&&(f.side>0||f.t>=LAND)){
  const w=ramp(f.side/.8),kb=s>0?0:1
  const lacet=o.entite.getRotation()
  const dir=lacet.transformVector(p0.set(s,0,0),p0).clone(),avant=lacet.transformVector(Vec3.BACK,p1).clone()
  if(f.fall<1){
   // Jambes : ciseau en l'air, dessous tendue, genou du dessus monté.
   for(const [k,j] of o.jambes.entries()){
    const dessous=k===kb,e=ramp(f.loaded<.5?1:0)
    const flexion=dessous?mix(-8,8,e*f.fall):mix(26,50,e),ecartement=dessous?-3:10,genou=dessous?mix(10,24,f.fall):mix(52,84,e)
    j.cuisse.setLocalRotation(q0.slerp(j.cuisse.getLocalRotation(),eul(-flexion,0,j.cote*ecartement),w*(1-f.loaded)))
    j.tibia.setLocalRotation(q0.slerp(j.tibia.getLocalRotation(),eul(genou,0,0),w*(1-f.loaded)))
   }
  }
  appuisPenalty(o,dir,avant,kb,f)
  // Ni cheville ni genou sous le sol, à l'appel comme à la réception.
  if(f.fall<1)for(const [k,j] of o.jambes.entries()){
   j.tibia.getWorldTransform().transformPoint(j.chaine.bout,pied)
   const garde=k===kb?.105:.09,bas=pied.y<garde-.001,genou=j.tibia.getPosition().y<.095
   if(!bas&&!genou)continue
   pied.y=Math.max(pied.y,garde)
   pole.copy(genou?HAUT:avant).addScaled(avant,.35).addScaled(HAUT,.3)
   atteindre(j.chaine,pied,pole,{portee:.995})
  }
  gantsPenalty(c,o,n,dir,avant,kb)
 }
 if(n.axial)gantsAxe(c,o,n)
 else bras(c,o,n)
 degager(c,o)
 regarder(o,ctx,Math.max(.6*ramp(f.t/.1),ramp(f.side/.5))*(1-f.pump)*(1-ramp(f.standUp*1.2)*.5),null)
 // Sur une prise, le regard et les mains suivent le ballon visible.
 if(!n.lateral)visage(c,o,n.axial?.held?n.axial.ball:ctx.regard,RAYON.penalty)
}
// Bras du penalty. La simulation tient les mains à hauteur de menton, coudes
// au niveau des épaules, et les lève au-dessus de la tête pendant l'appel.
// Le corps montre une garde de gardien (coudes bas et écartés, mains devant
// la poitrine, paumes vers le tireur), puis des bras tendus dans l'axe du
// plongeon. Le gant qui va au ballon reste celui de keeperPose (n.gant).
function bras(c:Corps,o:Outils,n:Extract<Note,{genre:'penalty'}>){
 const {f}=n,s=Math.sign(f.u)
 const lacet=o.entite.getRotation()
 lacet.transformVector(Vec3.RIGHT,droite);lacet.transformVector(Vec3.BACK,devant)
 const bassin=o.corps.getPosition()
 const garde=(1-ramp(f.t/.14))*(1-f.pump)
 const vol=s?ramp(f.t/.16)*(1-ramp(f.fall/.5))*(1-f.pump):0
 o.corps.getRotation().transformVector(HAUT,axeCorps)
 for(const [k,b] of o.bras.entries()){
  const libre=k===n.proche?1-n.gant:1
  if(garde*libre>.01){
   // Mains à 16 cm au-dessus du bassin, 40 cm devant, 24 cm de l'axe ; une feinte lève les mains de la simulation, elle se garde.
   const feinte=Math.max(0,paumeMonde(c,k,p2).y-bassin.y-.3)
   cibleMain.copy(bassin).addScaled(devant,.4).addScaled(droite,b.cote*.24).addScaled(HAUT,.16+feinte)
   normale.copy(devant).addScaled(droite,-b.cote*.22).addScaled(HAUT,.1).normalize()
   doigts.copy(HAUT).mulScalar(.8).addScaled(devant,.4).addScaled(droite,b.cote*.3)
   pole.copy(droite).mulScalar(b.cote*.9).addScaled(HAUT,-.8).addScaled(devant,-.2)
   poserMain(c,b,cibleMain,normale,doigts,pole,garde*libre)
  }
  if(vol*libre>.01){
   // En l'air : bras tendus dans l'axe du corps, celui du dessous en avant.
   const dessous=s*b.cote>0,epaule=b.haut.getPosition()
   // Au départ le corps est encore droit : les bras partent vers le côté du plongeon, pas au-dessus de la tête.
   va.copy(axeCorps).addScaled(droite,s*.9*(1-f.fall)).normalize()
   // Les deux bras tendus au-delà de la tête, dans l'axe du plongeon ; celui
   // du dessus reste de son côté, au-dessus de la tête : vu du tireur, il ne
   // passe jamais devant le visage.
   o.corps.getRotation().transformVector(Vec3.RIGHT,p3).mulScalar(b.cote)
   if(dessous)cibleMain.copy(epaule).addScaled(va,.5).addScaled(devant,.14)
   else cibleMain.copy(epaule).addScaled(va,.48).addScaled(devant,.06).addScaled(p3,.16)
   normale.copy(devant).mulScalar(.8).addScaled(droite,s*.3).addScaled(HAUT,-.2).normalize()
   doigts.copy(va).addScaled(devant,.2)
   pole.copy(devant).mulScalar(-.6).addScaled(axeCorps,-.3).addScaled(HAUT,.4)
   poserMain(c,b,cibleMain,normale,doigts,pole,vol*libre)
  }
 }
}

// ───────────────────────────── relance à la main ─────────────────────────────
// keeperPose joue le geste sur 0,32 s à partir de l'instant où la simulation
// lâche le ballon : il n'y a pas d'élan possible avant. Le corps lit donc le
// lâcher puis l'accompagnement : la main est derrière le ballon à la première
// image, le bras se tend vers la cible, le buste tourne, l'épaule passe devant.
function poserRelance(c:Corps,n:Extract<Note,{genre:'relance'}>){
 const pose=c.pose,t=clamp(n.t),tour=mix(-34,34,ramp(t*1.3)),epaule=Math.sin(Math.PI*clamp(t*1.4))
 // Le buste part armé (tourné et en arrière, comme pendant la prise) et passe devant en se penchant.
 const penche=mix(-10,24,ramp(t*1.6))
 // Le poids passe de la jambe arrière à la jambe avant : le bassin avance de 15 cm et s'abaisse.
 pose.bassin.p.z+=mix(-.06,.09,ramp(t*1.5));pose.bassin.p.y-=.03+.03*Math.sin(Math.PI*t)
 pose.bassin.q.mul(eul(.3*penche,.3*tour,0))
 pose.colonne.mul(eul(3+.4*penche,.3*tour,0));pose.buste.mul(eul(4+.5*penche,.45*tour,-3*epaule))
 pose.clavicules[1].mul(eul(0,12*epaule+6,-(6+8*epaule)))
 pose.clavicules[0].mul(eul(0,4,2))
 pose.suivi.bras=pose.suivi.tete=1
}
const lancer=new Vec3(),travers=new Vec3(),depart=new Vec3(),tendu=new Vec3(),finGeste=new Vec3()
function finirRelance(c:Corps,ctx:Contexte,mem:Memoire,n:Extract<Note,{genre:'relance'}>){
 const o=mem.outils!
 for(const [k,j] of o.jambes.entries()){
  pole.sub2(mem.appuis[2*k+1],j.cuisse.getPosition())
  atteindre(j.chaine,mem.appuis[2*k],pole,{portee:.9995})
 }
 const t=clamp(n.t),b=n.m.ball,bras=o.bras[1],epaule=bras.haut.getPosition()
 const lacet=o.entite.getRotation()
 lancer.set(b.vx,0,b.vz)
 if(lancer.lengthSq()<1)lacet.transformVector(Vec3.BACK,lancer)
 lancer.normalize()
 travers.cross(HAUT,lancer)
 const haut=n.type==='épaule'?1:n.type==='latéral'?.35:-.6
 // Main derrière le ballon tant qu'il est à portée, puis bras tendu vers la cible, puis il retombe en travers.
 depart.set(b.x,b.y,b.z).addScaled(lancer,-RAYON.jeu*.95).addScaled(HAUT,.04*haut)
 if(depart.distance(epaule)>.56)depart.sub(epaule).normalize().mulScalar(.56).add(epaule)
 tendu.copy(epaule).addScaled(lancer,.57).addScaled(HAUT,.14*haut)
 finGeste.copy(epaule).addScaled(lancer,.3).addScaled(travers,.2).addScaled(HAUT,-.34)
 cibleMain.lerp(depart,tendu,ramp(t/.24))
 if(t>.42)cibleMain.lerp(tendu,finGeste,ramp((t-.42)/.58))
 normale.copy(lancer).addScaled(HAUT,-.25*ramp((t-.42)/.58)).normalize()
 doigts.copy(HAUT).mulScalar(mix(haut>0?1:-.2,-.9,ramp((t-.3)/.6))).addScaled(lancer,.5)
 pole.copy(travers).mulScalar(-.9).addScaled(HAUT,-.5).addScaled(lancer,-.3)
 poserMain(c,bras,cibleMain,normale,doigts,pole)
 // L'autre bras équilibre : devant le corps, coude fléchi, puis il redescend.
 const autre=o.bras[0],epauleG=autre.haut.getPosition()
 cibleMain.copy(epauleG).addScaled(lancer,.26).addScaled(travers,.2).addScaled(HAUT,-.22-.1*t)
 normale.copy(travers).mulScalar(-1).addScaled(HAUT,-.4).normalize()
 doigts.copy(lancer).addScaled(HAUT,-.3)
 pole.copy(travers).mulScalar(.8).addScaled(HAUT,-.6).addScaled(lancer,-.4)
 poserMain(c,autre,cibleMain,normale,doigts,pole,.8)
 for(const [k,m] of o.bras.entries()){
  mem.raccord.q[3*k].copy(m.haut.getLocalRotation());mem.raccord.q[3*k+1].copy(m.bas.getLocalRotation());mem.raccord.q[3*k+2].copy(m.main.getLocalRotation())
 }
 mem.raccord.t=0
 regarder(o,ctx,.8,null)
}
