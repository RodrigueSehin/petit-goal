import { Quat, Vec3, type GraphNode } from 'playcanvas'
import {planted,ecarterGenou,roulis as roulisPied} from './sole.ts'
import {corpsDe} from './corps/index.ts'
import {lacetBassin,TORSION_LOIN} from './corps/tronc.ts'
import type { Player } from './match'

type Limb = {leg: GraphNode, shin: GraphNode, upper: GraphNode, lower: GraphNode}
type Motion = Pick<Player, 'id'|'x'|'z'|'vx'|'vz'>
type Ball = Readonly<{x:number,y:number,z:number}>
type Rig = {
  entity: GraphNode, body: GraphNode, head: GraphNode, limbs: Limb[], stride: number, run: number
}
const tau = 2 * Math.PI, deg = 180 / Math.PI
const clamp = (a: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, a))
const smooth = (x: number) => x * x * (3 - 2 * x)
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

// Profil convexe (hauteur, profondeur), en mètres depuis le pivot du tibia.
// Les deux chaussures du GLB ont la même semelle. Aucun pivot de cheville.
// H = distance verticale du genou au sol. Dans un roulement sans glissement,
// le déplacement longitudinal du genou par radian est précisément H.
const sole = [
  [.461,-.108], [.47,-.099], [.47163,-.08842], [.47412,-.05829],
  [.47496,-.01319], [.475,.04], [.47438,.09319], [.46775,.13829],
  [.45387,.16842], [.446,.179], [.437,.19]
]
const zero = 160, count = 481, increment = 1 / 200
const height = new Float64Array(count), roll = new Float64Array(count)
for (let k=0; k<count; k++) {
  const a = (k-zero)*increment
  height[k] = Math.max(...sole.map(([h,z]) => h*Math.cos(a)+z*Math.sin(a)))
  if (k) roll[k] = roll[k-1] + (height[k]+height[k-1])*.5*increment
}
const datum = roll[zero]
for (let k=0; k<count; k++) roll[k] -= datum

// Intersection du cercle de la cuisse avec la trajectoire du genou.
// En partant du talon relevé, on trouve la solution genou vers l'avant.
function solve(lengthSq:number, up:number, forward:number) {
  const error = (k:number) => (up-height[k])**2+(forward+roll[k])**2-lengthSq
  let hi = count-1, lo = hi
  while (lo>0 && error(lo)>0) {
    hi=lo
    lo=Math.max(0,lo-12)
  }
  // Quand un virage ou une accélération épuisent l'extension du genou,
  // conserver le point le plus proche de l'arc. Le talon se libère au lieu
  // d'inverser brutalement la jambe vers l'autre branche de la solution.
  if(lo===0&&error(lo)>0){
    hi=count-1
    while(hi-lo>2){
      const step=Math.floor((hi-lo)/3)
      if(error(lo+step)<error(hi-step))hi-=step
      else lo+=step
    }
    return (lo+hi)*.5
  }
  while (hi-lo>1) {
    const m=(hi+lo)>>1
    if (error(m)>0) hi=m
    else lo=m
  }
  const e=error(lo)
  return hi===lo ? lo : lo + clamp(-e/(error(hi)-e||1),0,1)
}

function foot() {
  return {x:0,z:0,yaw:0,locked:false,dx:0,dz:0,twist:0}
}
function state(r:Rig,p:Motion,clock:number) {
  return {
    player:p, phase:(r.stride/tau%1+1)%1, speed:Math.hypot(p.vx,p.vz),
    clock, x:p.x, z:p.z, feet:[foot(),foot()], cap:undefined as number|undefined, lean:0, drive:0, possession:0,
    headTurn:0, chest:0, touch:0,ballAcross:0,ballAlong:0,
    // Vitesse de l'image d'avant, puis mémoire de la vitesse perdue (frein) et gagnée (élan).
    raw:Math.hypot(p.vx,p.vz), frein:0, elan:0,
    // Demi-tour en cours (VOLTE), poids de sa pose dans le corps, pied qui quitte l'appui du demi-tour.
    volte:null as null|Volte, garde:-1, duty:.4, distance:1, touche:0, poids:0, sens:1, pivot:0, reprise:null as null|Reprise
  }
}
/** Demi-tour et changement de direction franc. La simulation inverse la vitesse en 0,13 s et scene.ts tourne le
 * cap en 0,3 s, dès le début du freinage : le corps pivotait pendant qu'il glissait encore vers l'avant. Ici le
 * pied qui est en l'air se plante devant, au point où le joueur s'arrêtera, pointe tournée vers le côté du
 * virage ; le corps ne tourne que d'un tiers pendant le freinage, puis pivote sur ce pied quand la vitesse
 * s'inverse ; l'autre pied passe autour et se pose dans la nouvelle direction ; le pied d'appui part en
 * dernier, en poussée.
 * `freinage` m/s² et `ecart` rad déclenchent (la simulation freine à 34 à 44 m/s², un arrêt sans virage ne
 * déclenche pas), `decel` prévoit le point d'arrêt, `lateral` et `avance` placent l'appui (m), `pied` ouvre sa
 * pointe (degrés), `avant` : rotation pendant le freinage (degrés), `pivot` : durée du pivot (s), `lache` :
 * distance bassin-appui au lâcher (m), `suit` : part de la rotation que le pied d'appui suit sur l'avant-pied. */
export const VOLTE={freinage:22,ecart:.15,vitesse:2.4,decel:44,lateral:.22,avance:.05,pied:70,avant:35,
  pivot:.16,lache:.4,limite:.47,suit:.35,pas:.15,hauteur:.085,croise:.05,retour:.25,reprise:.14,duree:.75}
type Appui={x:number,z:number,yaw:number}
type Pas={de:Appui,vers:Appui,debut:number,duree:number,haut:number,suivre:boolean}
type Volte={k:number,sens:number,h0:number,hv:number,hB:number,t:number,tB:number,ouvre:number,
  appuis:[Appui,Appui],pas:[Pas|null,Pas|null],tourne:boolean,yaw0:number,
  /** Les pieds sont rendus à la foulée ; le corps finit son pivot. */
  rendu:boolean,arret:Motion}
type Reprise={k:number,x:number,z:number,yaw:number,t:number}
function cap(e:GraphNode){
  e.getLocalRotation().transformVector(Vec3.FORWARD,forward)
  return Math.atan2(-forward.x,-forward.z)
}
// Appui dans la direction `h` : `lane` vers la gauche du joueur, `u` devant lui.
const devant=(p:Motion,h:number,lane:number,u:number):Appui=>
  ({x:p.x+lane*Math.cos(h)+u*Math.sin(h),z:p.z-lane*Math.sin(h)+u*Math.cos(h),yaw:h})
function ouvrir(s:ReturnType<typeof state>,p:Motion,hs:number,turn:number):Volte{
  const sens=Math.sign(wrap(turn))||1,h0=s.cap??hs
  const sp=Math.max(.01,Math.hypot(p.vx,p.vz)),ux=p.vx/sp,uz=p.vz/sp
  const [a,b]=s.feet
  // Le pied en l'air se plante ; si les deux sont posés ou en l'air, le pied extérieur au virage.
  const k=a.locked!==b.locked?(a.locked?1:0):(sens>0?1:0),side=k?-1:1
  const arret=sp*sp/(2*VOLTE.decel)+VOLTE.avance
  const P:Appui={x:p.x+ux*arret+side*VOLTE.lateral*Math.cos(h0),z:p.z+uz*arret-side*VOLTE.lateral*Math.sin(h0),
    yaw:h0+sens*VOLTE.pied/deg}
  const ici=(f:typeof a):Appui=>({x:f.x,z:f.z,yaw:f.yaw})
  const d=Math.hypot(P.x-s.feet[k].x,P.z-s.feet[k].z)
  const pas:[Pas|null,Pas|null]=[null,null]
  pas[k]={de:ici(s.feet[k]),vers:P,debut:0,duree:clamp(.05+.08*d,.05,.1),haut:.05,suivre:false}
  const j=1-k
  // L'autre pied, s'il est en l'air, se pose près du point d'arrêt, un peu en arrière.
  if(!s.feet[j].locked){
    const q=devant({...p,x:p.x+ux*(arret-.1),z:p.z+uz*(arret-.1)},h0,-side*.17,0)
    pas[j]={de:ici(s.feet[j]),vers:q,debut:0,duree:pas[k]!.duree,haut:.04,suivre:false}
  }
  const ouvre=VOLTE.avant/deg
  return {k,sens,h0,hv:h0,hB:h0,t:0,tB:-1,ouvre,appuis:[ici(s.feet[0]),ici(s.feet[1])],pas,tourne:false,yaw0:P.yaw,rendu:false,
    arret:{...p,x:p.x+ux*(arret-.12),z:p.z+uz*(arret-.12)}}
}
/** Avance le demi-tour d'une image ; rend vrai quand il est fini. */
function avancer(v:Volte,s:ReturnType<typeof state>,p:Motion,hs:number,h:number){
  v.t+=h
  const along=p.vx*Math.sin(v.h0)+p.vz*Math.cos(v.h0)
  if(v.tB<0&&(along<VOLTE.retour||v.t>.3)){v.tB=0;v.hB=v.hv}
  else if(v.tB>=0)v.tB+=h
  // Cap affiché : un tiers pendant le freinage, puis le pivot.
  if(v.tB<0)v.hv=v.h0+v.sens*v.ouvre*smooth(clamp(v.t/.13,0,1))
  else v.hv=v.hB+wrap(hs-v.hB)*smooth(clamp(v.tB/VOLTE.pivot,0,1))
  if(v.rendu)return false
  const k=v.k,j=1-k
  // Les pas qui se terminent posent le pied.
  for(const i of [0,1]){
    const q=v.pas[i]
    if(q&&v.t>=q.debut+q.duree){v.appuis[i]=q.suivre?devant(p,hs,(v.k?-1:1)*VOLTE.croise,.2):{...q.vers};v.pas[i]=null;if(i===j&&q.suivre)v.tourne=true}
  }
  let P=v.appuis[k]
  // Le pied d'appui tourne sur l'avant-pied avec le corps, en partie.
  if(!v.pas[k]){
    const tour=Math.max(0,v.sens*wrap(v.hv-v.h0)-VOLTE.avant/deg)*VOLTE.suit
    // Au plus 6° par image à 60 Hz.
    const yaw=P.yaw+clamp(wrap(v.yaw0+v.sens*tour-P.yaw),-6*h/deg*60,6*h/deg*60),o=.115
    // Avant-pied fixe : la cheville tourne autour de lui.
    const bx=P.x+o*Math.sin(P.yaw),bz=P.z+o*Math.cos(P.yaw)
    P=v.appuis[k]={x:bx-o*Math.sin(yaw),z:bz-o*Math.cos(yaw),yaw}
  }
  const loin=(a:Appui)=>Math.hypot(a.x-p.x,a.z-p.z)
  // L'autre pied passe autour quand la vitesse s'inverse, ou plus tôt si la jambe n'atteint plus son appui.
  if(!v.tourne&&!v.pas[j]&&v.tB<0&&loin(v.appuis[j])>.33){
    // Pendant le freinage, un pied resté loin derrière vient d'abord se poser près du point d'arrêt.
    v.pas[j]={de:{...v.appuis[j]},vers:devant(v.arret,v.h0,(j?-1:1)*.17,0),debut:v.t,duree:.1,haut:.04,suivre:false}
  }
  if(!v.tourne&&!v.pas[j]&&v.tB>=0){
    // Il doit être posé avant que la jambe d'appui n'atteigne plus son pied.
    const reste=clamp((VOLTE.lache-loin(P))/Math.max(1,Math.hypot(p.vx,p.vz)+2),.07,VOLTE.pas)
    v.pas[j]={de:{...v.appuis[j]},vers:devant(p,hs,(k?-1:1)*VOLTE.croise,.2),debut:v.t,duree:reste,haut:VOLTE.hauteur,suivre:true}
  }
  // Jambe d'appui au bout : le pas en cours se termine à l'image suivante.
  const q=v.pas[j]
  if(q&&loin(P)>VOLTE.lache)q.duree=Math.min(q.duree,v.t-q.debut+.012)
  // Au-delà, la jambe d'appui ne suit plus : le demi-tour se termine, l'autre pied se pose où il allait.
  if(loin(P)>VOLTE.limite&&!v.pas[k]){
    const r=v.pas[j]
    if(r)v.appuis[j]=r.suivre?devant(p,hs,(k?-1:1)*VOLTE.croise,.2):{...r.vers}
    else if(!v.tourne)v.appuis[j]=devant(p,hs,(k?-1:1)*VOLTE.croise,.2)
    v.pas[j]=null;v.tourne=true
    return true
  }
  const fini=v.tourne&&!v.pas[k]&&(loin(P)>VOLTE.lache||v.tB>VOLTE.pivot+.05)
  return fini||v.t>VOLTE.duree
}
/** Pied d'un demi-tour : position, orientation, hauteur, posé ou non. */
function piedVolte(v:Volte,i:number,p:Motion,hs:number){
  const q=v.pas[i]
  if(!q)return {...v.appuis[i],lift:0,pose:true}
  const vers=q.suivre?devant(p,hs,(v.k?-1:1)*VOLTE.croise,.2):q.vers
  const u=smooth(clamp((v.t-q.debut)/q.duree,0,1))
  return {x:q.de.x+(vers.x-q.de.x)*u,z:q.de.z+(vers.z-q.de.z)*u,yaw:q.de.yaw+wrap(vers.yaw-q.de.yaw)*u,
    lift:q.haut*Math.sin(Math.PI*u),pose:false}
}
// Trajectoires de la jambe libre dans le plan de course. Les angles absolus
// évitent de cumuler la flexion du bassin et du genou. Un huitième du retour
// sépare chaque pose. La réception revient sur la semelle calculée ci-dessus.
const thighArc=[17,28,14,-15,-49,-73,-61,-39,-32]
const calfArc=[49,52,85,104,80,41,9,-13,-5]
// Amplitude, retard du coude, ouverture des bras. Ces écarts sont conservés
// entre deux matchs pour rendre les silhouettes reconnaissables en mouvement.
const style=[
  [1.02,.08,0],[.95,-.06,-1],[1.03,.14,2],
  [1.05,-.04,1],[.98,.05,-2],[.96,.16,3],
  [1.04,.02,1],[.95,-.08,-1]
]
const ramp=(v:number)=>smooth(clamp(v,0,1))
function keyframe(values:number[],t:number){
  const u=8*t,i=Math.min(7,Math.floor(u)),s=u-i
  const a=values[Math.max(0,i-1)],b=values[i],c=values[i+1],d=values[Math.min(8,i+2)]
  return b+.5*s*((c-a)+s*((2*a-5*b+4*c-d)+s*(3*(b-c)+d-a)))
}
/** Suite du mouvement après un arrêt et un départ : durée de la trace en secondes, vitesse qui vaut 1, effets en mètres et en degrés. */
export const FREIN={duree:.8,vitesse:5.5,bassin:.12,dos:16}
/** Écart des genoux vers l'extérieur (m) quand le joueur est accroupi après un arrêt ou pendant un demi-tour. */
export const GENOUX=.05
/** Rotation de la cuisse autour de son axe que suit le genou au plus, vers l'intérieur et vers l'extérieur (rad). */
export const HANCHE={dedans:35/deg,dehors:45/deg}
export const ELAN={duree:.3,vitesse:5.5,bassin:.035,dos:6}
const memory = new WeakMap<GraphNode, ReturnType<typeof state>>()
// Réutilisés pendant l'appel synchrone uniquement. Les GraphNode copient les valeurs.
const hip = new Vec3(), forward = new Vec3(), rest = new Vec3(), knee = new Vec3(), dehors = new Vec3(), axe = new Vec3(), vA = new Vec3()
const bodyInv = new Quat(), swing = new Quat(), orient = new Quat(), local = new Quat(), pitch = new Quat(), tour = new Quat()
const pieds = new WeakMap<GraphNode, GraphNode|undefined>()
const piedDe = (shin:GraphNode)=>{
  if(!pieds.has(shin))pieds.set(shin,shin.children.find(c=>c.name.startsWith('Foot')))
  return pieds.get(shin)
}, tibia = new Quat()

// Cible commune à la petite touche et au tir. La pointe remplace la
// cheville absente du modèle. La loi des cosinus fournit les deux angles
// absolus dans le plan de la chaussure. La cuisse fléchit vers l'avant.
const toeLength=Math.hypot(.407,.19),toeOffset=Math.atan2(.19,.407)
export function aimToe(rest:Vec3,lateral:number,down:number,z:number,out:Vec3,weight=1){
  const across=clamp(lateral,-.31,.31)
  const a=Math.sqrt(rest.lengthSq()-across*across),b=toeLength
  const d=clamp(Math.hypot(down,z),Math.abs(a-b)+.008,a+b-.004)
  const axis=Math.atan2(-z,down)
  let thigh=axis-Math.acos(clamp((d*d+a*a-b*b)/(2*a*d),-1,1))
  if(weight<1){
    const start=Math.atan2(-out.z,-out.y)
    thigh=start+(thigh-start)*weight
  }
  out.set(across,-Math.cos(thigh)*a,-Math.sin(thigh)*a)
  return (axis+Math.acos(clamp((d*d+b*b-a*a)/(2*b*d),-1,1))+toeOffset)*deg
}

export function stridePose(r:Rig,p:Motion,turn:number,clock:number,dt:number,owns:boolean,
  phase?:number,ball?:Ball,dribblePhase?:number) {
  let s=memory.get(r.entity)
  if (phase!==undefined || !s || s.player!==p || clock<s.clock || clock-s.clock>dt+.04 ||
      Math.hypot(p.x-s.x,p.z-s.z)>.18+8*dt) {
    s=state(r,p,clock)
    s.possession=Number(owns)
    // Une pose échantillonnée en célébration ne touche pas à l'appui du match.
    if(phase!==undefined){
      s.phase=(phase%1+1)%1
      s.lean=clamp(turn,-1,1)
    }else memory.set(r.entity,s)
  }
  const speed=Math.min(7.4,Math.hypot(p.vx,p.vz))
  const h=clamp(dt,0,.08)
  // Un départ bas, puis le redressement au freinage. La rotation du corps
  // commence par le regard et se dissipe sur plusieurs appuis après le virage.
  const effort=clamp((speed-s.speed)/.84,-1,1)
  s.drive+=(effort-s.drive)*(1-Math.exp(-15*h))
  // Demi-tour : déclenché par un freinage franc pendant que le cap voulu s'écarte de la course.
  const hs=cap(r.entity),freine=h>0?(s.raw-speed)/h:0
  if(!s.volte&&phase===undefined&&freine>VOLTE.freinage&&Math.abs(wrap(turn))>VOLTE.ecart&&s.speed>VOLTE.vitesse){
    s.volte=ouvrir(s,p,hs,turn);s.reprise=null;s.garde=-1
  }
  let volte=s.volte
  if(volte&&avancer(volte,s,p,hs,h)){
    volte.rendu=true
    // Fin : l'autre pied vient de se poser, le pied d'appui part en poussée. La foulée reprend là.
    const k=volte.k,j=1-k,a=volte.appuis
    // Le pied posé reprend son appui là où il en est (sa place devant le bassin), le pied d'appui part en l'air.
    const h1=volte.hv,u=(a[j].x-p.x)*Math.sin(h1)+(a[j].z-p.z)*Math.cos(h1)
    const pj=clamp((s.touche-u)/Math.max(.05,s.distance),Math.max(0,s.duty-.48),Math.max(0,s.duty-.03))
    s.phase=((pj-.5*j)%1+1)%1
    Object.assign(s.feet[j],{...a[j],locked:true,dx:0,dz:0,twist:0})
    Object.assign(s.feet[k],{...a[k],locked:false,dx:0,dz:0,twist:0})
    s.reprise={k,...a[k],t:0}
    // Le pied qui vient de se poser reste où il est, même hors de son couloir, jusqu'à ce qu'il reparte.
    s.garde=j
  }
  if(volte?.rendu&&volte.tB>=VOLTE.pivot)s.volte=volte=null
  const pieds=volte&&!volte.rendu?volte:null
  s.poids+=((volte?1:0)-s.poids)*(1-Math.exp(-h/(volte?.03:.08)))
  if(volte){s.sens=volte.sens;s.pivot=volte.tB<0?0:smooth(clamp(volte.tB/VOLTE.pivot,0,1))}
  // Pendant le demi-tour le corps penche un peu vers l'intérieur, sans l'écart de bras d'un virage en course.
  s.lean+=(clamp((volte?.35*volte.sens:wrap(turn))*1.7,-1,1)-s.lean)*(1-Math.exp(-17*h))
  s.chest+=(s.lean-s.chest)*(1-Math.exp(-11*h))
  s.headTurn+=(clamp(wrap(turn)*2.3,-1,1)-s.headTurn)*(1-Math.exp(-30*h))
  s.possession+=(Number(owns)-s.possession)*(1-Math.exp(-18*h))
  s.speed+=(speed-s.speed)*(1-Math.exp(-23*h))
  // La simulation arrête ou lance un joueur en un dixième de seconde. Le corps, lui, garde la trace de la
  // vitesse perdue ou gagnée pendant quelques dixièmes : 1 pour un arrêt ou un départ à pleine vitesse.
  const dv=speed-s.raw
  s.raw=speed
  s.frein=clamp(s.frein*Math.exp(-h/FREIN.duree)+Math.max(0,-dv)/FREIN.vitesse,0,1.15)
  s.elan=clamp(s.elan*Math.exp(-h/ELAN.duree)+Math.max(0,dv)/ELAN.vitesse,0,1.15)
  const pace=s.speed, active=smooth(clamp(pace/1.05,0,1))
  const run=smooth(clamp((pace-.55)/4.9,0,1))
  const control=s.possession
  const sprint=ramp((pace-1.34)/3.48)
  const walk=active*(1-run)
  const [power,lag,width]=style[p.id]??style[0]
  let cadence=(.79+.21*pace-.051*Math.max(0,pace-5.8)+.16*run+.165*control+.09*Math.abs(s.lean))*Math.sqrt(clamp(pace/.38,0,1))
  // À pleine vitesse recaler progressivement la touche sur le creux de
  // l'aller-retour du ballon. Le pied le plus proche du geste prend la main.
  if(owns&&ball&&dribblePhase!==undefined){
    const freq=pace*2.3/tau
    const gap=dribblePhase/tau+.835-s.phase-h*freq
    const delta=gap-.5*Math.round(gap*2)
    cadence+=(freq+clamp(delta*5,-.28,.34)-cadence)*ramp((pace-3.2)/1.7)*control
  }
  if(!pieds)s.phase=(s.phase+h*cadence)%1
  s.clock=clock
  s.x=p.x
  s.z=p.z
  r.stride=s.phase*tau

  // Les deux pieds ont une demi-période de décalage. L'appui raccourcit
  // à mesure que la foulée s'allonge. Il reste un bref envol au sprint.
  const distance=pace/Math.max(.001,cadence)
  const span=.686-.18*control-.05*Math.abs(s.lean)+.076*sprint
  const duty=distance<.0001 ? .58 : span*(1-Math.exp(-.58*distance/span))/distance
  const support=distance*duty
  s.duty=duty;s.distance=distance
  const touch=.087-(.066+.039*control)*active+support*.45-.036*walk-.044*s.drive*active-.043*sprint
  s.touche=touch
  const pulse=Math.cos(2*r.stride-tau*duty)
  const rhythm=Math.cos(r.stride+1.47)
  const breath=Math.sin(2.65*clock+p.id)
  const steering=s.lean*active
  const drive=s.drive*active
  const sway=Math.sin(r.stride-.54)
  // Avec la couche corps, Body porte le bassin : la hanche avance avec sa jambe, et le thorax tourne à
  // l'opposé dans src/corps/tronc.ts. Sans elle (ancien modèle, étages coupés), rien ne change.
  const corps=corpsDe(r.entity),vivant=!!corps?.actif&&corps.reglages.etages
  const frein=vivant?s.frein:0,elan=vivant?s.elan:0
  // De loin (couche corps, EXAGERATION) : buste, genoux et bras plus amples.
  const E=vivant?corps!.exageration:1
  // À l'arrêt le bassin s'assoit et le dos se cabre, au départ le corps plonge.
  const bend=4.8+3*active+(13*run+12*drive-FREIN.dos*frein+ELAN.dos*elan)+2.7*control+1.2*breath-2.25*pulse*active
  // Lacet de Body : celui du bassin avec la couche corps, celui de tout le tronc sans elle.
  const roulis=sway*active*(3.3+1.1*run)
  const lacet=vivant?(1+(E-1)*TORSION_LOIN)*lacetBassin(pace,r.stride):(5.8+6*run)*Math.cos(r.stride+1.21)*active
  if(vivant){
    const f=corps!.demande.foulee
    f.connue=true;f.lacet=lacet;f.roulis=roulis;f.vitesse=pace;f.frein=frein;f.elan=elan
    f.volte=s.poids;f.sens=s.sens;f.pivot=s.pivot;f.retard=volte?wrap(hs-volte.hv):0
  }
  const bank=-(.7*steering+.3*s.chest*active)*(9+10*run)+roulis
  const yaw=lacet+8*s.chest*active+1.4*breath*(1-active)
  // Le bassin reste bas pendant l'amorti, remonte entre deux appuis.
  const pelvis=.899-.042*active-.025*run-.015*control*(1-active)-(.015+.018*run)*pulse*active
              +.003*breath*(1-active)-.027*Math.abs(steering)-.027*Math.abs(drive)
              +.023*walk*(1-control)-(FREIN.bassin*Math.min(1,frein)+ELAN.bassin*Math.min(1,elan))
  const origin=r.entity.getLocalPosition()
  r.entity.setLocalPosition(origin.x,pelvis-.91,origin.z)
  r.body.setLocalEulerAngles(bend,yaw,bank)
  const torso=r.body.getLocalRotation()
  bodyInv.copy(torso).invert()
  // PlayCanvas définit FORWARD sur -Z. Le GLB regarde vers +Z. Pendant un demi-tour, le corps a son propre cap.
  if(volte)r.entity.setLocalEulerAngles(0,volte.hv*deg,0)
  const heading=volte?volte.hv:hs
  s.cap=heading
  const sn=Math.sin(heading),cs=Math.cos(heading)
  // Conserver le dernier contact en coordonnées locales quelques centièmes
  // de seconde. Le changement de propriétaire ne tire pas la jambe en arrière.
  if(ball&&owns){
    s.ballAcross=(ball.x-p.x)*cs-(ball.z-p.z)*sn
    s.ballAlong=(ball.x-p.x)*sn+(ball.z-p.z)*cs
  }
  const {ballAcross,ballAlong}=s
  const near=owns&&ball?ramp((ballAlong-.24)/.18)*ramp((.9-ballAlong)/.18)*
    ramp((.42-Math.abs(ballAcross))/.22)*ramp((.42-ball.y)/.18):0
  s.touch+=(near-s.touch)*(1-Math.exp(-28*h))
  const look=s.touch*(.6+.4*Math.sin(4.8*clock+p.id))
  r.head.setLocalEulerAngles(-bend*.78+4*control+5*look+breath*.9+1.25*active*Math.sin(2*r.stride),
    -yaw*.81+16*s.headTurn+20*look*ballAcross+3.8*(1-active)*Math.sin(clock*.94+p.id),-bank*.74)
  for(let k=0;k<2;k++) {
    const {leg,shin,upper,lower}=r.limbs[k]
    const side=k===0?1:-1, phase=(s.phase+k*.5)%1
    const foot=s.feet[k]
    const pv=pieds?piedVolte(pieds,k,p,hs):null
    const t=pv?0:clamp((phase-duty)/(1-duty),0,1)
    const arc=Math.sin(Math.PI*t)
    // Le pied libre revient sous la hanche, puis se déplie vers l'avant.
    // Le polynôme donne une vitesse tangentielle nulle au sol aux deux extrémités.
    const sweep=t*(1-t)
    const returnArc=sweep*(1-2*t)/(1+(11+13*control)*sweep*smooth(t))
    const travel=t===0 ? touch-distance*phase :
      touch-support*(1-smooth(t))-(distance-support)*returnArc
    const u=travel+(.012*side+(side<0 ? .144*control : 0))*(1-active)
    let lift=pv?pv.lift:(.061+.244*run)*arc*arc*(1+.41*Math.cos(t*Math.PI))*active
    const tap=active*control*s.touch*ramp((t-.51)/.22)*ramp((1-t)/.125)
    let lane=side*(.136-.015*run-.024*control+.016*arc+.061*Math.abs(steering))
    lane+=clamp(ballAcross+side*.054-lane,-.085,.085)*tap
    const x=p.x+lane*cs+u*sn, z=p.z-lane*sn+u*cs
    const toe=heading+side*(.07-.035*run-.13*control)
    const stance=pv?pv.pose:t===0 && speed>.012
    if(pv){
      Object.assign(foot,{x:pv.x,z:pv.z,yaw:pv.yaw,dx:0,dz:0,twist:0})
    }else{
    if (foot.locked && !stance) {
      // Libérer progressivement l'écart accumulé en tournant sur ce pied.
      foot.dx=foot.x-x
      foot.dz=foot.z-z
      foot.twist=wrap(foot.yaw-toe)
    }
    if (!foot.locked || !stance) {
      const carry=stance ? 0 : (1-smooth(clamp(t*5,0,1)))*active
      foot.x=x+foot.dx*carry
      foot.z=z+foot.dz*carry
      foot.yaw=toe+foot.twist*carry
    }
    // Une collision ou un demi-tour peut rendre l'ancien appui inaccessible.
    const drift=Math.hypot(foot.x-x,foot.z-z)
    const margin=.065*clamp(pace/.15,0,1)
    if(s.garde===k&&(!stance||Math.hypot(foot.x-p.x,foot.z-p.z)>.42))s.garde=-1
    if(drift>margin && drift>0 && s.garde!==k) {
      foot.x=x+(foot.x-x)*margin/drift
      foot.z=z+(foot.z-z)*margin/drift
    }
    foot.yaw=toe+clamp(wrap(foot.yaw-toe),-.34,.34)
    // Le pied d'appui du demi-tour quitte le sol sans sauter : il part de l'appui et rejoint la foulée.
    const rp=s.reprise
    if(rp&&rp.k===k){
      const w=1-smooth(clamp(rp.t/VOLTE.reprise,0,1))
      foot.x+=(rp.x-foot.x)*w;foot.z+=(rp.z-foot.z)*w;foot.yaw+=wrap(rp.yaw-foot.yaw)*w
      lift*=1-w
    }
    }
    foot.locked=stance
    planted.set(shin,{x:foot.x,z:foot.z,yaw:foot.yaw,planted:stance,phase:pv?.5:phase/duty,braking:pv?true:s.drive<-.09,
      pivot:!!pv||undefined,suivi:!!pv&&k===pieds!.k||undefined})

    torso.transformVector(leg.getLocalPosition(),hip)
    const dx=foot.x-(p.x+hip.x*cs+hip.z*sn)
    const dz=foot.z-(p.z-hip.x*sn+hip.z*cs)
    const a=Math.sin(foot.yaw), b=Math.cos(foot.yaw)
    const lateral=dx*b-dz*a, longitudinal=dx*a+dz*b
    const up=pelvis+hip.y-lift
    rest.copy(shin.getLocalPosition())
    const j=solve(rest.lengthSq()-lateral*lateral,up,longitudinal)
    const i=Math.min(count-2,Math.floor(j)), f=j-i
    knee.set(lateral,height[i]+f*(height[i+1]-height[i])-up,
             longitudinal+roll[i]+f*(roll[i+1]-roll[i]))
    let shinAngle=(j-zero)*increment*deg
    if (t>0 && (sprint>0||walk>0)) {
      // Après la poussée, la cuisse part derrière, le talon remonte en premier.
      // Le genou mène ensuite le retour, puis le pied s'ouvre pour poser le talon.
      const extension=.32*walk*ramp((.37-t)/.22)
      const weight=(sprint+(1-sprint)*extension)*ramp(t/.185)*ramp((.885-t)/.24)
      const angle=Math.atan2(-knee.z,-knee.y)
      const target=(keyframe(thighArc,t)+control*(ramp((t-.36)*4)*7-3))/deg
      const thigh=angle+(target-angle)*weight
      const reach=Math.sqrt(Math.max(0,rest.lengthSq()-lateral*lateral))
      knee.set(lateral,-Math.cos(thigh)*reach,-Math.sin(thigh)*reach)
      const shinTarget=keyframe(calfArc,t)+control*(4-8*ramp((.5-t)*5))
      shinAngle+=(shinTarget-shinAngle)*weight
      // Au premier instant du retour, un bassin bas en sortie de virage
      // peut ramener la pointe dans la terre. Relever le talon juste assez
      // pour dégager la semelle en conservant le genou et la longueur du tibia.
      if(t<.33 && shinAngle>23 && shinAngle<90){
        const clearance=pelvis+hip.y+knee.y-.012*arc*arc
        let lo=Math.floor(zero+shinAngle/(deg*increment)),hi=count-1
        if(clearance<height[lo]-(height[lo]-height[lo+1])*(zero+shinAngle/(deg*increment)-lo)){
          while(hi-lo>1){
            const m=(hi+lo)>>1
            if(height[m]>clearance)lo=m
            else hi=m
          }
          shinAngle=(lo-zero+(height[lo]-clearance)/(height[lo]-height[hi]))*increment*deg
        }
      }
    }
    if(tap>.0001){
      // Pointe de la chaussure au bord de la sphère. La cible est relevée
      // pendant le retour puis redescend avant que le pied ne se verrouille.
      const y=.112+.065*ramp((.89-t)/.23)
      const bx=ballAcross*cs+ballAlong*sn,bz=ballAlong*cs-ballAcross*sn
      const along=bx*a+bz*b
      const across=(bx+p.x-foot.x)*b-(bz+p.z-foot.z)*a
      const front=along-Math.sqrt(Math.max(.01,.217**2-across**2-(.2115-y)**2))
      const hipOffset=(foot.x-p.x)*a+(foot.z-p.z)*b-longitudinal
      const z=clamp(front-hipOffset,.18,.51)
      const shinTarget=aimToe(rest,lateral,pelvis+hip.y-y,z,knee,tap)
      shinAngle+=(shinTarget-shinAngle)*tap
    }
    // Accroupi à l'arrêt ou au demi-tour : les genoux s'ouvrent dans l'axe des pieds au lieu de rentrer.
    const ouvre=Math.min(1,frein+(pieds?1:0))*GENOUX
    if(ouvre>0)knee.x+=side*ouvre
    // Le genou reste de son côté (sole.ts), mesuré dans le repère de Body : la jambe tourne autour de l'axe
    // hanche-cheville, tibia compris, et le pied garde son orientation (rotation rendue au pied par `roulis`).
    orient.setFromAxisAngle(Vec3.UP,wrap(foot.yaw-heading)*deg)
    local.mul2(bodyInv,orient).invert().transformVector(Vec3.RIGHT,dehors).mulScalar(side)
    knee.normalize().mulScalar(rest.length())
    // Sans os de pied (ancien modèle, chaussure portée par le tibia), la jambe garde sa pose.
    const pied=piedDe(shin)
    pitch.setFromAxisAngle(Vec3.RIGHT,shinAngle)
    let ecarte=0
    if(pied){
      pitch.transformVector(pied.getLocalPosition(),axe).add(knee)
      // Torsion de la hanche bornée : un pied tourné au-delà (pivot du demi-tour) ne fait plus tourner la cuisse ni
      // le short avec lui ; la jambe revient autour de l'axe hanche-cheville, le pied garde son cap.
      const vers=side*wrap(foot.yaw-heading),exces=side*(vers-clamp(vers,-HANCHE.dedans,HANCHE.dehors))
      if(exces){
        // L'axe descend : tourner de +exces autour de lui ramène le genou de −exces autour de la verticale.
        tour.setFromAxisAngle(vA.copy(axe).normalize(),exces*deg).transformVector(knee,knee)
        ecarte=exces
      }
      ecarte+=ecarterGenou(knee,axe,dehors,side*leg.getLocalPosition().x)
    }
    swing.setFromDirections(rest.normalize(),knee.normalize())
    local.mul2(bodyInv,orient).mul(swing)
    leg.setLocalRotation(local)
    // La rotation globale du tibia vient du profil de la semelle.
    let compense=roulisPied.get(shin)
    if(!compense)roulisPied.set(shin,compense=new Quat())
    if(ecarte){
      tour.setFromAxisAngle(axe.normalize(),ecarte*deg)
      // Pied : orientation d'avant la rotation, exprimée dans le repère du tibia tourné.
      compense.copy(pitch).invert().mul(tour.invert()).mul(pitch)
      tour.invert()
      orient.mul2(tour,pitch)
    }else{
      compense.set(0,0,0,1)
      orient.copy(pitch)
    }
    local.mul2(swing.invert(),orient)
    shin.setLocalRotation(local)
    pied?.setLocalRotation(compense)

    // Le coude recule franchement en poussée. Sur le retour, l'avant-bras
    // se replie plus tard et la main remonte devant la poitrine, vers l'axe.
    const beat=side*(rhythm-.064*Math.sin(3*r.stride))*active
    const delayed=side*Math.cos(r.stride+.99-lag)*active
    const inward=Math.max(0,-beat)
    const pump=(17+45*run+7*Math.abs(drive)-4*control)*power
    const flare=2+width+1.5*active+6*control+13*Math.abs(s.chest)+5*inward
    const shrug=side*Math.sin(r.stride+.77)*active
    upper.setLocalPosition(side*.205,.404+.004*breath+.012*shrug+.006*drive,
      -(.015-.004*walk)*beat+.008*steering*side)
    upper.setLocalEulerAngles(-4+11*walk+beat*pump+16*Math.max(0,beat)*run+2*breath*(1-active),
      -side*(4+7*inward+6*run)-6*steering,side*flare-9*steering)
    // Le coude se ferme avec la vitesse et ne se rouvre que peu derrière : 64 à 96° en course.
    lower.setLocalEulerAngles(-19-7*active-58*run+3*walk+(8+4*run)*delayed+48*Math.max(0,beat)*run-4*breath*(1-active),
      -side*(6+8*inward+5*delayed),-side*(1+4*run+4*shrug))
  }
  if(s.reprise&&(s.reprise.t+=h)>VOLTE.reprise)s.reprise=null
}


// Même profil de chaussure pour les appuis chorégraphiés, en coordonnées
// locales de la racine. Les positions transversales sont partagées entre le
// tibia et la cuisse pour laisser les genoux libres en croisant les pas.
export function placeShoe(body:GraphNode,limb:Limb,pelvis:number,x:number,z:number,lift:number) {
  const {leg,shin}=limb
  const torso=body.getLocalRotation()
  torso.transformVector(leg.getLocalPosition(),hip)
  bodyInv.copy(torso).invert()
  rest.copy(shin.getLocalPosition())
  const across=x-hip.x,along=z-hip.z,up=pelvis+hip.y-lift
  const slope=Math.atan2(across,up)
  const vertical=Math.hypot(across,up)-.049*Math.abs(Math.sin(slope))
  const j=solve(rest.lengthSq(),vertical,along)
  const i=Math.min(count-2,Math.floor(j)), f=j-i
  knee.set(0,height[i]+f*(height[i+1]-height[i])-vertical,
           along+roll[i]+f*(roll[i+1]-roll[i]))
  swing.setFromDirections(rest.normalize(),knee.normalize())
  orient.setFromAxisAngle(Vec3.BACK,slope*deg)
  local.mul2(bodyInv,orient).mul(swing)
  leg.setLocalRotation(local)
  orient.setFromAxisAngle(Vec3.RIGHT,(j-zero)*increment*deg)
  local.mul2(swing.invert(),orient)
  shin.setLocalRotation(local)
}
