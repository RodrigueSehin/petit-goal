import {Quat,Vec3,type GraphNode} from 'playcanvas'
import type {Corps,Contexte} from './index.ts'
import {Spring,fraction,separer} from './rotations.ts'

// Mouvement secondaire : l'avant-bras arrive un peu après le bras, la main
// un peu après l'avant-bras (chevauchement). Les deux retards sont des
// suivis sans dépassement : rien ne rebondit.
//
// L'avant-bras est suivi par son angle absolu dans le plan du bras : quand le
// bras part vers l'avant, le coude s'ouvre un instant, puis l'avant-bras le
// rejoint. Le coude ne passe jamais sous `PLI_MIN` de flexion.

const deg=180/Math.PI
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
const tour=(a:number)=>a-360*Math.round(a/360)

/** Flexion minimale du coude en degrés : jamais d'hyperextension. */
export const PLI_MIN=5
/** Retard de l'avant-bras : part de la durée du cycle, bornes en secondes. */
export const RETARD={cycle:.035,min:.012,max:.03,ecartMax:10}
/** Main : degrés de flexion du poignet par degré par seconde de l'avant-bras, plafond, demi-vie. */
export const MAIN={gain:.012,plafond:11,demiVie:.035}

/** Forme corrective du coude (`CoudeL`, `CoudeR` de la peau, scripts/motion-glb.mjs) : flexion de calage en degrés,
 * poids maximal, pas de quantification du poids. */
export const COUDE={calage:90,plafond:1.6,pas:.02}
/** Poids de la forme pour une flexion en degrés depuis la pose de repos. L'anneau du coude perd 1 − cos(θ/2) de son
 * rayon : le poids suit la même loi, 1 à la flexion de calage. */
export function poidsCoude(flexion:number){
 const perte=(t:number)=>1-Math.cos(t*Math.PI/360)
 return clamp(perte(clamp(flexion,0,170))/perte(COUDE.calage),0,COUDE.plafond)
}
type Formes={regler:((i:number,v:number)=>void)|null,index:number[],poids:number[],leger:GraphNode[]}
type Cote={absolu:number,cible:number,connu:boolean,main:Spring}
/** État propre à ce fichier, un par personnage. */
export const memoire=()=>({cotes:[0,1].map(():Cote=>({absolu:0,cible:0,connu:false,main:new Spring(MAIN.demiVie)})),formes:null as Formes|null})

const dir=new Vec3(),bas=new Vec3(),q=new Quat(),qB=new Quat(),charniere=new Vec3(-1,0,0)
// Formes de la peau du personnage, et vêtements du niveau de détail léger (affichés au loin et sur petit téléphone).
function formes(c:Corps):Formes{
 const nom=c.racine.name,peau=c.racine.findByName(nom+'_Skin') as any
 const instance=peau?.render?.meshInstances?.[0]?.morphInstance
 const noms:string[]=instance?.morph?.targets?.map((t:{name:string})=>t.name)??[]
 const index=['CoudeL','CoudeR'].map(n=>noms.indexOf(n))
 const leger=['JerseyLow','KeeperLow'].map(n=>c.racine.findByName(nom+'_'+n)).filter(Boolean) as GraphNode[]
 return {regler:instance&&index.every(i=>i>=0)?(i,v)=>instance.setWeight(i,v):null,index,poids:[0,0],leger}
}

/** Avant l'écriture des os : `pose.bras` est déjà dans le repère de Body (epaules.ts). */
export function poser(c:Corps,ctx:Contexte){
 const {pose}=c,m=c.memoire.secondaire,e=ctx.etat,dt=ctx.dt
 const neuf=ctx.coupure||dt<=0||dt>.15
 const tenue=e.tientBallon||e.touche>0||e.gardien||e.penalty||e.ramassage||e.celebration||!!e.prise
 const v=Math.hypot(ctx.vitesse.x,ctx.vitesse.z)
 // Durée du cycle de foulée : 0,85 s en marche, 0,41 s au sprint.
 const tau=clamp(RETARD.cycle*2*Math.PI/(5+1.77*v),RETARD.min,RETARD.max)
 for(let k=0;k<2;k++){
  const b=pose.bras[k],r=c.repos.bras[k],s=m.cotes[k]
  // Avant-bras dans le repère du bras, puis dans celui de Body.
  b.avant.q.transformVector(bas.copy(r.poignet).normalize(),bas)
  const pli=Math.acos(clamp(bas.dot(dir.copy(r.coude).normalize()),-1,1))*deg
  b.q.transformVector(bas,bas)
  // Angle dans le plan sagittal de Body : 0 vers le bas, positif vers l'avant. Hors de ce plan, l'angle ne veut plus rien dire.
  const absolu=Math.atan2(bas.z,-bas.y)*deg,plan=clamp((bas.y*bas.y+bas.z*bas.z-.35)/.4,0,1)
  if(neuf||tenue||!s.connu){s.absolu=s.cible=absolu;s.connu=true;s.main.x=s.main.v=0;continue}
  // Suivi du premier ordre, exact pour une cible qui avance à vitesse constante pendant l'image : le retard
  // vaut vitesse × tau quelle que soit la cadence d'affichage.
  const avant=s.absolu,course=tour(absolu-s.cible)*tau/dt
  const ecart=-course+(tour(s.absolu-s.cible)+course)*(1-fraction(dt,tau))
  s.absolu=absolu+clamp(ecart,-RETARD.ecartMax,RETARD.ecartMax);s.cible=absolu
  // L'écart est rendu au coude : négatif, il l'ouvre, jamais au-delà de PLI_MIN.
  // Le retard n'ouvre que : refermé plus que la pose écrite, l'avant-bras entrerait dans la manche.
  const ouvre=Math.max(Math.min(0,tour(s.absolu-absolu)*plan),Math.min(0,PLI_MIN-pli))
  // Flexion = rotation négative autour de X.
  if(Math.abs(ouvre)>1e-3)b.avant.q.mul(q.setFromEulerAngles(-ouvre,0,0))
  // La main traîne derrière l'avant-bras.
  const traine=s.main.follow(clamp(MAIN.gain*tour(s.absolu-avant)/dt,-MAIN.plafond,MAIN.plafond)*plan,dt)
  if(Math.abs(traine)>1e-3)b.main.mul(q.setFromEulerAngles(traine,0,0))
 }
}

/** Après l'écriture des os : la forme du coude suit la flexion écrite dans `Forearm`. Au niveau de détail léger
 * elle reste à zéro. */
export function finir(c:Corps,_ctx:Contexte){
 const f=c.memoire.secondaire.formes??=formes(c)
 if(!f.regler)return
 const leger=f.leger.some(n=>n.enabled)
 for(let k=0;k<2;k++){
  // Angle de la charnière : la part de la rotation de Forearm autour de −X.
  const flexion=leger?0:separer(c.os['Forearm'+'LR'[k]].getLocalRotation(),charniere,q,qB)*deg
  const poids=Math.round(poidsCoude(flexion)/COUDE.pas)*COUDE.pas
  if(poids!==f.poids[k]){f.poids[k]=poids;f.regler(f.index[k],poids)}
 }
}
