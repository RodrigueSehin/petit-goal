// Famille « spéciales » : les 44 signatures, en quatre temps lisibles.
//   préparation : au sol autour du joueur, grandit avec la charge ;
//   départ      : impact au pied à l'événement `boost` ;
//   vol         : sillage propre à la signature, derrière le ballon ;
//   arrivée     : but, montant, gardien, partenaire ou sol.
// Tout se déduit de ce que l'invité du Wi-Fi reçoit aussi : événements,
// `boosted`, `boostPlayer`, positions, recharge d'équipe, charge
// transmise. Aucune forme ne dépend de la phase fine d'un geste : les
// horloges partent du départ. L'état est module : un seul moteur à la fois.
// Les onze gardiens ont leur famille dans speciales-gardien.ts.
import type { Match } from '../../match.ts'
import type { Moment } from '../moments.ts'
import { famille,effet,cue,cues,type Ctx,type At } from '../catalogue.ts'
import { STRETCH,AXIS,PLANE,GLOW,AMBIENT,KEY,createPool } from '../pool.ts'
import { createRibbons,type Ribbons,type Ribbon } from '../ribbons.ts'
import { build,makeBatch,makeView } from '../build.ts'
import { uv } from '../atlas.ts'
import { BUDGETS } from '../quality.ts'
import { createFeel } from '../feel.ts'
import { makeRng } from '../rng.ts'
import { ANNEAU,ANNEAU_FIN,ECLAT,TRAIT_VITESSE,BOUFFEE,ETOILE,POUSSIERE } from '../formes.ts'
import { SON } from '../sons.ts'
import { chargeAt } from '../../specials/visual.ts'
import { compte,oublier,particleCount } from '../../specials/rays.ts'
import { EFFETS,rangDe,TIR,PASSE,DRIBBLE,DEFENSE,PARADE,FEINTE,RELANCE,
  FUSE,CHUTE,PORTE,SOL,FLOTTE,REBOND,HELICE,RECUL,CROISE,PLUIE,TERRE,type Effet } from './speciales-table.ts'
import { MAX,NJ,J,JX,JZ,JVX,JVZ,JFX,JFZ,JKICK,JTEAM,JLOAD,JDUR,RANG,B,E,DT,DENS,LIVE,BOOSTED,BOOSTER,OWNER,GOAL,HALF,GOALW,BAR,TOP,COUNT,CD0,CD1,
  K,A,at as brouillon,combien } from './speciales-etat.ts'
import { gardePrepare,gardeDepart,gardeTenue,gardeBalise,gardeArret,gardeFin,gardeReset } from './speciales-gardien.ts'

/** Retrait de la tête du sillage derrière le centre du ballon, en mètres. */
export const RETRAIT=.46
/** Clé des rubans de la famille : 64 + joueur. */
export const CLE=64
/** Recharge d'équipe au départ d'une spéciale : `BOOST_COOLDOWN` de match.ts (vérifié par les tests). */
export const RECHARGE=12
/** Cadence des poses de la préparation : huit par seconde, comme un dessin animé « sur trois ». */
export const POSE=1/8
/** Distance de la marque au sol derrière les talons : la même de la charge au départ. */
const RECUL_MARQUE=1.25
/** Crème commune des rehauts (blanc cassé de la direction). */
const CR=1,CG=.968,CB=.878
const TAU=Math.PI*2
const sqrt=Math.sqrt

// État, tout en tableaux typés : rien n'est alloué en jeu.
const age=new Float32Array(MAX).fill(-1)   // secondes depuis le départ du joueur, -1 : rien
const pose=new Float32Array(MAX)           // horloge de pose de la préparation
const vue=new Float32Array(MAX)            // dernière charge lue
const tours=new Int32Array(MAX)            // rang de la pose en cours
const depuis=new Float32Array(MAX).fill(99) // secondes depuis le dernier départ du joueur
const S=new Float64Array(24)
const WAIT=0,TRAV=1,BORNE=2,PX=3,PY=4,PZ=5,VYP=6,T_GOAL=7,T_POST=8,T_SAVE=9,T_TACKLE=10,HX=11,HZ=12,VXP=13,VZP=14,RX=15,RY=16,RZ=17,LAT=18,NX=19,NY=20,NZ=21,COUPE=22
const I=new Int32Array(8)
const PENDING=0,CUR=1,SERIAL=2,EMIS=3,FLY=4,BORNES=5,FED=6
// Passages par les cas rares, comptés pour vérifier que la mise à chaud les a tous joués.
const VU=new Int32Array(32)
const V_REBOND=0,V_PLAT=1,V_EXPIRE=2,V_RECHARGE=3,V_RETARD=4,V_ARRIVEE=5,V_SEMIS=13,V_TIR=24,V_GESTE=25,V_GARDIEN=26,V_RELANCE=27,V_DRESSE=28,V_COUPE=29,V_ARRET=30,V_LENT=31
function reset(){
  age.fill(-1);pose.fill(0);vue.fill(0);tours.fill(0);depuis.fill(99);S.fill(0);I.fill(0)
  S[T_GOAL]=S[T_POST]=S[T_SAVE]=S[T_TACKLE]=9
  I[CUR]=-1
  gardeReset()
}
reset()

/** Qui a réellement frappé : le relais d'un gardien d'origine porte la signature de son appui. */
function frappeur(id:number){
  if(J[id*NJ+JKICK]>0)return id
  const team=J[id*NJ+JTEAM],count=E[COUNT]
  let best=id,most=0
  for(let i=0;i<count;i++){
    const k=J[i*NJ+JKICK]
    if(J[i*NJ+JTEAM]===team&&k>most){most=k;best=i}
  }
  return best
}

/**
 * Avance la tête d'un ruban jusqu'à S[NX], S[NY], S[NZ], par pas d'un
 * point : à 30 m/s le ballon parcourt un demi-mètre par image, et le
 * motif ne doit pas s'étirer. La cible passe par le tableau d'état : un
 * flottant passé en argument serait alloué à chaque appel.
 */
function nourrir(ribbons:Ribbons,r:Ribbon){
  const x=S[NX],y=S[NY],z=S[NZ]
  if(I[FED]===1){
    const ax=S[RX],ay=S[RY],az=S[RZ]
    const l=sqrt((x-ax)*(x-ax)+(y-ay)*(y-ay)+(z-az)*(z-az))
    const steps=Math.min(14,Math.floor(l/r.spacing))
    for(let k=1;k<=steps;k++){
      const u=k*r.spacing/l
      ribbons.feed(r,ax+(x-ax)*u,ay+(y-ay)*u,az+(z-az)*u)
    }
  }
  ribbons.feed(r,x,y,z)
  S[RX]=x;S[RY]=y;S[RZ]=z;I[FED]=1
}

// ---------------------------------------------------------------- préparation
/**
 * Une pose de préparation d'une spéciale de champ : anneau aux pieds,
 * marque du joueur au sol derrière lui, traits qui convergent. `at.power`
 * est la charge 0–1, `at.dx,dz` le regard du joueur, `at.id` le rang.
 */
function preparation(at:At){
  const e=EFFETS[at.id],load=at.power,x=at.x,z=at.z,fx=at.dx,fz=at.dz,vx=at.r2,vz=at.b2,k=at.scale|0
  const pool=K.pool
  let d=pool.draft()
  // Anneau au sol : il s'élargit avec la charge, le joueur reste devant lui.
  d.x=x;d.y=.05;d.z=z;d.vx=vx;d.vz=vz;d.mode=PLANE;d.cell=ANNEAU
  d.size=d.grow=1.05+.75*load;d.life=POSE+.02;d.fadeOut=0;d.alpha=.7+.3*load
  if(k%4===3){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
  d.rot=k*.4
  pool.add()
  // La marque, posée derrière les talons : jamais sous le ballon.
  d=pool.draft()
  d.x=x-fx*RECUL_MARQUE;d.y=.055;d.z=z-fz*RECUL_MARQUE;d.vx=vx;d.vz=vz;d.mode=PLANE;d.cell=e.marque
  d.size=d.grow=.85+.75*load;d.life=POSE+.02;d.fadeOut=0;d.r=e.r;d.g=e.g;d.b=e.b
  d.rot=Math.atan2(-fz,fx)
  pool.add()
  if(e.id==='top'){
    // Lucarne : la marque se pose aussi sur la lucarne visée, la plus loin du gardien adverse.
    const team=at.g2>.5?1:0
    const corner=J[(team?2:5)*NJ+JZ]>0?-1:1
    d=pool.draft()
    d.x=(team?-1:1)*E[HALF];d.y=E[BAR]*.84;d.z=corner*E[GOALW]*.8;d.cell=e.marque
    d.size=d.grow=.45+.35*load;d.life=POSE+.02;d.fadeOut=0;d.r=e.r;d.g=e.g;d.b=e.b;d.rot=k%2?.12:-.12
    pool.add()
  }
  // Traits qui convergent : plus nombreux quand la charge monte.
  const n=combien(2+Math.round(4*load))
  for(let j=0;j<n;j++){
    const a=K.rng.range(0,TAU),c=Math.cos(a),s=Math.sin(a),r0=1.25+.4*load
    d=pool.draft()
    d.x=x+c*r0;d.y=.06;d.z=z+s*r0;d.vx=vx-c*3.2;d.vz=vz-s*3.2;d.mode=PLANE;d.cell=TRAIT_VITESSE
    d.rot=Math.atan2(s,-c);d.size=.24;d.grow=.08;d.long=3;d.life=.2;d.step=24;d.fadeOut=.3
    if(j%3===2){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
    pool.add()
  }
}
/** Charge pleine : l'anneau claque une fois, la marque avec lui. */
function pret(at:At){
  const e=EFFETS[at.id],pool=K.pool
  let d=pool.draft()
  d.x=at.x;d.y=.06;d.z=at.z;d.mode=PLANE;d.cell=ANNEAU;d.size=1.5;d.grow=2.3;d.life=.16;d.step=24;d.fadeOut=.4
  d.r=CR;d.g=CG;d.b=CB;d.priority=KEY
  pool.add()
  d=pool.draft()
  d.x=at.x-at.dx*RECUL_MARQUE;d.y=.062;d.z=at.z-at.dz*RECUL_MARQUE;d.vx=at.r2;d.vz=at.b2;d.mode=PLANE;d.cell=e.marque
  d.size=1.6;d.grow=1.9;d.life=.14;d.step=24;d.fadeOut=.3;d.rot=Math.atan2(-at.dz,at.dx);d.r=CR;d.g=CG;d.b=CB;d.priority=KEY
  pool.add()
}

function preparer(){
  const count=E[COUNT],dt=E[DT]
  for(let id=0;id<count;id++){
    const load=J[id*NJ+JLOAD]
    if(load<=.02||age[id]>=0&&age[id]<.4){
      vue[id]=0;pose[id]=0
      continue
    }
    const r=RANG[id]
    if(r<0)continue
    const e=EFFETS[r],o=id*NJ,fresh=vue[id]<=0
    pose[id]-=dt
    const full=load>=.97&&vue[id]<.97&&!fresh
    vue[id]=load
    if(pose[id]>0&&!full)continue
    if(pose[id]<=0){pose[id]=POSE;tours[id]++}
    K.rng.seed(91,tours[id],id)
    const at=brouillon()
    at.x=J[o+JX];at.z=J[o+JZ];at.dx=J[o+JFX];at.dz=J[o+JFZ];at.r2=J[o+JVX];at.b2=J[o+JVZ];at.power=load;at.scale=tours[id];at.id=r
    at.g2=J[o+JTEAM]
    if(e.genre>=PARADE)gardePrepare(at)
    else{
      if(full)pret(at)
      else preparation(at)
    }
  }
}

// --------------------------------------------------------------------- départ
/**
 * Impact au pied. `at` : point d'appui, direction du ballon, rang ;
 * `at.r2,b2` : place de la marque au sol, `at.g2` son angle.
 * Douze formes au plus : étoile et anneau au sol, marque, éclair bref,
 * traits de recul.
 */
function depart(at:At){
  const e=EFFETS[at.id],x=at.x,z=at.z,dx=at.dx,dz=at.dz,strike=e.genre===TIR,ball=e.genre<=PASSE
  const pool=K.pool
  let d=pool.draft()
  if(ball){
    // Étoile d'impact à plat sous le ballon, un peu devant le pied : plus
    // grande, elle couvrait les jambes du tireur.
    d.x=x+dx*.25;d.y=.055;d.z=z+dz*.25;d.mode=PLANE;d.cell=ECLAT;d.size=strike?.8:.6;d.grow=strike?1.5:1.15;d.life=.1;d.step=24
    d.fadeOut=.25;d.rot=K.rng.range(0,TAU);d.r=CR;d.g=CG;d.b=CB;d.priority=KEY
    pool.add()
    // Pas d'éclair additif au départ : placé entre le ballon et le tireur, il couvrait le tireur.
  }
  // Anneau de choc au sol.
  d=pool.draft()
  d.x=x;d.y=.05;d.z=z;d.mode=PLANE;d.cell=ANNEAU;d.size=.8;d.grow=strike?2.4:2;d.life=.24;d.step=24;d.fadeOut=.35
  d.r=e.r;d.g=e.g;d.b=e.b;d.priority=KEY
  pool.add()
  // La marque du joueur claque là où elle était pendant la charge. Pour un
  // dribble elle n'est pas frappée : elle suit le joueur pendant tout le geste.
  if(ball){
    d=pool.draft()
    d.x=at.r2;d.y=.064;d.z=at.b2;d.mode=PLANE;d.cell=e.marque;d.size=2;d.grow=1.1;d.life=.26;d.step=24;d.fadeOut=.12
    d.rot=at.g2;d.r=e.r;d.g=e.g;d.b=e.b;d.priority=KEY
    pool.add()
  }
  // Recul : traits qui repartent vers l'arrière (en cercle pour un dribble).
  const n=combien(ball?4:4)
  for(let j=0;j<n;j++){
    const turn=ball?K.rng.range(-.85,.85):j/n*TAU+K.rng.range(-.2,.2)
    const c=Math.cos(turn),s=Math.sin(turn),bx=-(dx*c-dz*s),bz=-(dx*s+dz*c),v=K.rng.range(5,9)
    d=pool.draft()
    d.x=x+bx*.9;d.y=K.rng.range(.1,.4);d.z=z+bz*.9;d.vx=bx*v;d.vy=K.rng.range(.4,2.2);d.vz=bz*v
    d.mode=STRETCH;d.cell=TRAIT_VITESSE;d.size=.15;d.grow=.05;d.long=3.6;d.life=K.rng.range(.16,.24);d.drag=5;d.step=24
    if(j%3===1){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
    pool.add()
  }
}

// ------------------------------------------------------------------------ vol
/**
 * Un lot du semis d'une spéciale. `at` : point d'émission (déjà en
 * retrait du ballon), direction du vol, `at.scale` = rang du lot depuis
 * le départ, `at.id` = rang de l'effet.
 */
function semis(at:At){
  const e=EFFETS[at.id],x=at.x,y=at.y,z=at.z,dx=at.dx,dy=at.dy,dz=at.dz,k=at.scale|0
  const pool=K.pool,rng=K.rng
  // Repère du vol : côté à plat, puis « haut » perpendiculaire aux deux.
  let sx=-dz,sz=dx
  const sl=sqrt(sx*sx+sz*sz)
  if(sl>1e-4){sx/=sl;sz/=sl}else{sx=0;sz=1}
  const ux=-sz*dy,uy=sz*dx-sx*dz,uz=sx*dy
  const lot=combien(e.lot),heading=Math.atan2(-dz,dx)
  for(let j=0;j<lot;j++){
    const side=(k+j)%2?1:-1
    const d=pool.draft()
    d.x=x;d.y=y;d.z=z;d.cell=e.semis;d.size=d.grow=e.taille;d.life=e.vie
    if((k+j)%3===2){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
    VU[V_SEMIS+e.maniere]++
    switch(e.maniere){
      case FUSE:{
        const v=rng.range(4.5,7.5)
        d.mode=STRETCH;d.vx=sx*side*v-dx;d.vy=rng.range(-.6,2.2);d.vz=sz*side*v-dz
        d.x+=sx*side*.2;d.z+=sz*side*.2;d.long=2.4;d.grow=e.taille*.5;d.drag=7;d.step=24
        break}
      case CHUTE:
        d.vx=rng.range(-.7,.7);d.vy=rng.range(.2,1.1);d.vz=rng.range(-.7,.7);d.gravity=-5;d.drag=1.2
        d.rot=rng.range(0,TAU);d.spin=rng.range(3,7)*side;d.grow=e.taille*.7;d.fadeOut=.3
        break
      case PORTE:
        d.mode=PLANE;d.ax=dx;d.ay=dy;d.az=dz;d.grow=e.semis===ANNEAU_FIN?e.taille*1.9:e.taille
        d.rot=k*.8;d.step=24;d.fadeOut=.4
        break
      case SOL:{
        const off=e.id==='switch'?.55:e.id==='zig'?.17:e.id==='nutmeg'?rng.range(-.45,.45):0
        d.mode=PLANE;d.y=.055;d.x+=sx*side*off+(e.id==='nutmeg'?dx*rng.range(-.3,.3):0)
        d.z+=sz*side*off+(e.id==='nutmeg'?dz*rng.range(-.3,.3):0)
        // L'onde de la Pagaie s'ouvre vers l'extérieur de la trajectoire.
        d.rot=e.id==='switch'?heading+(side>0?Math.PI:0):heading
        d.grow=e.id==='zig'||e.id==='nutmeg'?e.taille:e.taille*1.6;d.step=12;d.fadeOut=.35
        break}
      case FLOTTE:
        d.vx=rng.range(-.3,.3);d.vy=rng.range(-.1,.4);d.vz=rng.range(-.3,.3)
        d.rot=rng.range(0,TAU);d.fadeOut=.35
        if(e.semis===BOUFFEE){d.frames=3;d.step=12;d.grow=e.taille*1.55;d.rot=0}
        else if(e.semis===ETOILE){d.spin=9*side;d.grow=e.taille*.5;d.step=24}
        else{d.spin=2.5*side;d.grow=e.taille*(e.id==='stop'?1:1.4)}
        break
      case REBOND:
        d.vx=sx*side*rng.range(.6,2.2);d.vy=rng.range(1.6,3.4);d.vz=sz*side*rng.range(.6,2.2);d.gravity=-13;d.floor=.05;d.bounce=.45
        d.rot=rng.range(0,TAU);d.spin=rng.range(-9,9);d.fadeOut=.2
        break
      case HELICE:{
        const a=k*.95,c=Math.cos(a)*.32,s=Math.sin(a)*.32
        d.x+=sx*c+ux*s;d.y+=uy*s;d.z+=sz*c+uz*s;d.grow=e.taille*.4;d.fadeOut=.3
        break}
      case RECUL:{
        const v=rng.range(4,6.5)
        d.mode=STRETCH;d.vx=-dx*v+sx*side*1.2;d.vy=-dy*v+rng.range(0,.8);d.vz=-dz*v+sz*side*1.2;d.long=1.5;d.drag=4;d.step=24;d.fadeOut=.3
        break}
      case CROISE:
        d.x+=sx*side*.38;d.z+=sz*side*.38;d.vx=-sx*side*3.4;d.vz=-sz*side*3.4;d.spin=7*side;d.fadeOut=.3;d.step=24
        break
      case PLUIE:
        d.mode=AXIS;d.ax=0;d.ay=1;d.az=0;d.x+=sx*side*rng.range(.1,.34);d.z+=sz*side*rng.range(.1,.34)
        d.vy=-rng.range(4,6.5);d.gravity=-12;d.size=.11;d.grow=.07;d.long=e.taille/.11;d.fadeOut=.3;d.floor=.02;d.bounce=0
        break
      case TERRE:
        d.y=.16;d.vy=.5;d.grow=e.taille*1.8;d.step=12;d.fadeOut=.4;d.rot=rng.range(-.4,.4)
        if(e.semis===POUSSIERE){d.r=d.r*.5+.45;d.g=d.g*.5+.4;d.b=d.b*.5+.33}
        break
    }
    pool.add()
  }
}
/** La marque du joueur, laissée dans le sillage, tournée dans le sens du vol. */
function marque(at:At){
  const e=EFFETS[at.id],d=K.pool.draft()
  d.x=at.x;d.y=at.y;d.z=at.z;d.mode=AXIS;d.ax=at.dx;d.ay=at.dy;d.az=at.dz;d.cell=e.marque
  d.size=.5*at.scale;d.grow=.3*at.scale;d.life=.38;d.fadeOut=.3;d.step=12;d.r=e.r;d.g=e.g;d.b=e.b
  K.pool.add()
}
/** Rebond au sol d'un ballon de spéciale : anneau, et gerbe pour celles dont c'est le geste. */
function rebond(at:At){
  VU[V_REBOND]++
  const e=EFFETS[at.id],pool=K.pool
  let d=pool.draft()
  d.x=at.x;d.y=.055;d.z=at.z;d.mode=PLANE;d.cell=ANNEAU_FIN;d.size=.5;d.grow=1.5;d.life=.24;d.step=24;d.fadeOut=.4
  d.r=e.r;d.g=e.g;d.b=e.b
  pool.add()
  if(e.id!=='skip'&&e.id!=='clear'&&e.id!=='rail'&&e.id!=='half')return
  const n=combien(7)
  for(let j=0;j<n;j++){
    const a=j/n*TAU+K.rng.range(-.3,.3),v=K.rng.range(1.4,2.6)
    d=pool.draft()
    d.x=at.x-at.dx*.5;d.y=.1;d.z=at.z-at.dz*.5;d.vx=Math.cos(a)*v-at.dx*1.5;d.vy=K.rng.range(3,5);d.vz=Math.sin(a)*v-at.dz*1.5
    d.gravity=-13;d.mode=STRETCH;d.cell=e.semis;d.size=e.taille*1.2;d.grow=e.taille*.6;d.long=1.6;d.life=.34;d.fadeOut=.3
    if(j%3===1){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
    pool.add()
  }
}

// -------------------------------------------------------------------- arrivée
export const AU_BUT=1,AU_GARDIEN=2,AU_MONTANT=3,CONTRE=4,RECU=5,AU_SOL=6,FIN_GESTE=7
/**
 * Arrivée d'une spéciale. `at.power` dit où : but, gardien, montant,
 * contre, partenaire, sol ou fin d'un dribble. Dix formes au plus.
 */
function arrivee(at:At){
  const e=EFFETS[at.id],x=at.x,y=at.y,z=at.z,where=at.power|0,pool=K.pool,rng=K.rng
  VU[V_ARRIVEE+where]++
  const hard=where===AU_GARDIEN||where===AU_MONTANT||where===CONTRE
  let d=pool.draft()
  if(where===AU_BUT){
    // Dans le filet : la marque dressée face à la caméra, derrière la ligne.
    // Un plan parallèle au but serait vu par la tranche depuis les caméras de côté.
    const nx=x<0?-1:1
    // Petite : la caméra de filet est à trois mètres, et le but garde la vedette.
    d.x=x+nx*.7;d.y=Math.max(.9,y+.45);d.z=z;d.cell=e.marque;d.size=.6;d.grow=1;d.life=.36;d.step=24;d.fadeOut=.3
    d.r=e.r;d.g=e.g;d.b=e.b;d.priority=KEY
    pool.add()
    d=pool.draft()
    d.x=x-nx*.2;d.y=.055;d.z=z;d.mode=PLANE;d.cell=ANNEAU;d.size=.7;d.grow=2.2;d.life=.26;d.step=24;d.fadeOut=.4
    d.r=CR;d.g=CG;d.b=CB;d.priority=KEY
    pool.add()
  }else{
    // Au sol sous le point d'arrivée : anneau, et la marque quand le geste a abouti.
    // Sur un montant, le ballon revient vers le terrain : l'éclat reste du côté du montant.
    const back=where===AU_MONTANT?.7:0
    d.x=x-at.dx*back;d.y=.055;d.z=z-at.dz*back;d.mode=PLANE;d.cell=hard?ECLAT:ANNEAU;d.size=hard?1:.7;d.grow=hard?2:where===AU_SOL?1.3:1.7
    d.life=hard?.1:.24;d.step=24;d.fadeOut=.35;d.rot=rng.range(0,TAU)
    if(hard){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
    d.priority=KEY
    pool.add()
    if(where!==AU_SOL){
      d=pool.draft()
      d.x=x-at.dx*.9;d.y=.06;d.z=z-at.dz*.9;d.mode=PLANE;d.cell=e.marque;d.size=where===RECU||where===FIN_GESTE?1.1:1.4
      d.grow=d.size*.62;d.life=.4;d.fadeOut=.25;d.rot=Math.atan2(-at.dz,at.dx);d.r=e.r;d.g=e.g;d.b=e.b
      pool.add()
    }
  }
  if(where===FIN_GESTE)return
  // Éclats : ils partent d'un cercle autour du ballon, jamais de son centre.
  const n=combien(where===AU_SOL||where===RECU?4:7)
  for(let j=0;j<n;j++){
    const a=j/n*TAU+rng.range(-.3,.3),c=Math.cos(a),s=Math.sin(a),v=rng.range(3.5,7)
    d=pool.draft()
    d.x=x+c*.5;d.y=Math.max(.12,y)+(where===AU_BUT?s*.5:0);d.z=z+s*.5
    d.vx=where===AU_BUT?0:c*v;d.vy=where===AU_BUT?s*v:rng.range(1,3.5);d.vz=where===AU_BUT?c*v:s*v
    d.mode=STRETCH;d.cell=TRAIT_VITESSE;d.size=.16;d.grow=.05;d.long=3.2;d.life=rng.range(.16,.26);d.drag=5;d.gravity=-6;d.step=24
    if(j%2){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
    pool.add()
  }
}

// Recettes nommées : le reste du jeu les joue avec son propre contexte.
function prise(ctx:Ctx){
  K.pool=ctx.pool;K.ribbons=ctx.ribbons;K.feel=ctx.feel;K.rng=ctx.rng;E[DENS]=ctx.budget.density
}
effet('speciales.preparation',(ctx,at)=>{prise(ctx);preparation(at)})
effet('speciales.pret',(ctx,at)=>{prise(ctx);pret(at)})
effet('speciales.depart',(ctx,at)=>{prise(ctx);depart(at)})
effet('speciales.semis',(ctx,at)=>{prise(ctx);semis(at)})
effet('speciales.marque',(ctx,at)=>{prise(ctx);marque(at)})
effet('speciales.rebond',(ctx,at)=>{prise(ctx);rebond(at)})
effet('speciales.arrivee',(ctx,at)=>{prise(ctx);arrivee(at)})
effet('gardien.preparation',(ctx,at)=>{prise(ctx);gardePrepare(at)})
effet('gardien.depart',(ctx,at)=>{prise(ctx);gardeDepart(at)})
effet('gardien.balise',(ctx,at)=>{prise(ctx);gardeBalise(at)})
effet('gardien.fin',(ctx,at)=>{prise(ctx);gardeFin(at)})

// ------------------------------------------------------------- déroulement
function lancer(id:number){
  const r=RANG[id]
  I[PENDING]=0
  // Retard de l'état sur les événements : nul chez l'hôte, un dixième de
  // seconde chez l'invité. Les événements suivants sont lus avec le même retard.
  S[LAT]=S[WAIT]
  if(S[LAT]>0)VU[V_RETARD]++
  if(E[BOOSTED]===0)VU[V_RECHARGE]++
  if(r<0)return
  const e=EFFETS[r]
  if(I[FLY])atterrir()
  I[CUR]=id;I[EMIS]=0;I[BORNES]=0;I[FED]=0
  age[id]=0;vue[id]=0;depuis[id]=0
  S[TRAV]=0;S[BORNE]=0;S[VYP]=B[4];S[VXP]=B[3];S[VZP]=B[5]
  K.rng.seed(4,I[SERIAL],id+2)
  const at=brouillon()
  at.id=r
  if(e.genre>=PARADE){
    const k=(e.genre===RELANCE?frappeur(id):id)*NJ
    at.x=J[k+JX];at.z=J[k+JZ];at.dx=B[3];at.dz=B[5];at.power=J[k+JTEAM];at.scale=id
    S[PX]=B[0];S[PY]=B[1];S[PZ]=B[2]
    I[FLY]=e.genre===RELANCE?1:0
    VU[e.genre===RELANCE?V_RELANCE:V_GARDIEN]++
    K.feel.punch('medium')
    cue(SON.gardien,at.x,1)
    gardeDepart(at)
    return
  }
  const ball=e.genre<=PASSE
  const k=(ball?frappeur(id):id)*NJ,kx=J[k+JX],kz=J[k+JZ],fx=J[k+JFX],fz=J[k+JFZ]
  let dx=ball?B[3]:J[k+JVX],dz=ball?B[5]:J[k+JVZ]
  const l=sqrt(dx*dx+dz*dz)
  if(l>.8){dx/=l;dz/=l}else{dx=fx;dz=fz}
  S[HX]=dx;S[HZ]=dz
  // Point d'impact : le ballon s'il est encore au pied (hôte), sinon l'appui du frappeur
  // (chez l'invité l'état arrive quand le ballon est déjà parti).
  const near=ball&&(B[0]-kx)*(B[0]-kx)+(B[2]-kz)*(B[2]-kz)<1.7
  at.x=near?B[0]:kx+(ball?fx*.4:0);at.z=near?B[2]:kz+(ball?fz*.4:0);at.dx=dx;at.dz=dz
  at.r2=kx-fx*RECUL_MARQUE;at.b2=kz-fz*RECUL_MARQUE;at.g2=Math.atan2(-fz,fx)
  S[PX]=ball?B[0]:kx;S[PY]=ball?B[1]:0;S[PZ]=ball?B[2]:kz
  I[FLY]=1;S[COUPE]=0
  VU[ball?V_TIR:V_GESTE]++
  K.feel.punch('medium')
  K.feel.stop('medium')
  cue(SON.depart,kx,ball?1:.7)
  depart(at)
}

function atterrir(){
  const id=I[CUR]
  I[FLY]=0
  // Le sillage s'éteint vite : un ballon qui rebondit sur un montant, un
  // gardien ou un défenseur repasse sinon sur son propre ruban.
  const tail=K.ribbons.find(CLE+id)
  if(tail)tail.life=Math.min(tail.life,.016)
  K.ribbons.release(CLE+id)
  if(id<0)return
  const r=RANG[id]
  if(r<0)return
  const e=EFFETS[r],owner=E[OWNER]
  K.rng.seed(5,I[SERIAL],id+2)
  const at=brouillon()
  at.id=r
  if(e.genre===RELANCE){
    at.x=B[0];at.z=B[2];at.power=owner>=0?1:0
    gardeFin(at)
    cue(SON.arrivee,B[0],.5)
    return
  }
  let dx=B[3],dz=B[5]
  const l=sqrt(dx*dx+dz*dz)
  if(l>.8){dx/=l;dz/=l}else{dx=S[HX];dz=S[HZ]}
  at.dx=dx;at.dz=dz
  if(e.genre>=DRIBBLE){
    at.x=J[id*NJ+JX];at.y=0;at.z=J[id*NJ+JZ];at.power=FIN_GESTE
    arrivee(at)
    return
  }
  at.x=B[0];at.y=B[1];at.z=B[2]
  const recent=.3+S[LAT]
  const goal=E[GOAL]>0||S[T_GOAL]<recent
  const where=goal?AU_BUT:S[T_POST]<recent?AU_MONTANT:S[T_SAVE]<recent?AU_GARDIEN:S[T_TACKLE]<recent?CONTRE:owner>=0?RECU:AU_SOL
  at.power=where
  if(goal){
    // Le but a sa propre secousse : la spéciale n'ajoute que sa marque.
    at.x=B[0]<0?-E[HALF]:E[HALF]
  }else if(where===RECU){
    const q=owner*NJ
    at.x=J[q+JX];at.z=J[q+JZ]
    if(J[q+JTEAM]===J[id*NJ+JTEAM])K.feel.shake('light')
  }else if(where!==AU_SOL)K.feel.shake('medium')
  else K.feel.shake('light')
  cue(SON.arrivee,B[0],where===AU_SOL||where===RECU?.6:1)
  arrivee(at)
}

/** Sillage du ballon : ruban, semis au mètre, marque, rebonds. */
function voler(id:number,e:Effet){
  const bx=B[0],by=B[1],bz=B[2],vx=B[3],vy=B[4],vz=B[5],keeper=e.genre===RELANCE
  const speed=sqrt(vx*vx+vy*vy+vz*vz)
  const moved=sqrt((bx-S[PX])*(bx-S[PX])+(by-S[PY])*(by-S[PY])+(bz-S[PZ])*(bz-S[PZ]))
  S[PX]=bx;S[PY]=by;S[PZ]=bz
  // Rebond : la vitesse verticale se retourne près du sol.
  if(S[VYP]<-1&&vy>.4&&by<.7&&!keeper){
    K.rng.seed(6,I[SERIAL],I[EMIS])
    const at=brouillon()
    at.x=bx;at.z=bz;at.dx=speed>0?vx/speed:0;at.dz=speed>0?vz/speed:0;at.id=e.rang
    rebond(at)
  }
  S[VYP]=vy
  // Mêmes conditions que l'ancien tracé : en jeu, ballon lancé à plus de 0,8 m/s.
  if(speed<.8){VU[V_LENT]++;return}
  compte()
  const dx=vx/speed,dy=vy/speed,dz=vz/speed
  if(keeper){
    // Un gardien n'a pas de sillage : des balises au sol, sous la trajectoire.
    S[TRAV]+=moved
    while(S[TRAV]>=e.cadence){
      S[TRAV]-=e.cadence
      const back=RETRAIT+S[TRAV]
      K.rng.seed(7,I[SERIAL],I[EMIS])
      const at=brouillon()
      at.x=bx-dx*back;at.y=by;at.z=bz-dz*back;at.dx=dx;at.dz=dz;at.scale=I[EMIS]++;at.id=e.rang
      at.power=(vx-S[VXP])*dz-(vz-S[VZP])*dx
      gardeBalise(at)
    }
    S[VXP]=vx;S[VZP]=vz
    return
  }
  const ribbons=K.ribbons,r=S[COUPE]?null:ribbons.open(CLE+id)
  if(r){
    const spacing=e.longueur/(ribbons.points-2)
    r.cell=e.ruban;r.width=e.largeur;r.spacing=spacing;r.period=Math.max(1,Math.round(e.largeur*e.etire/spacing))
    r.r=e.r;r.g=e.g;r.b=e.b;r.alpha=.96;r.life=.34;r.tail=.4;r.nose=.2
    r.wave=e.onde;r.pitch=TAU*spacing/e.lambda;r.swirl=e.vrille;r.lift=e.hausse
    const back=RETRAIT+e.onde
    let hx=bx-dx*back,hy=by-dy*back,hz=bz-dz*back
    if(hy<.08){
      // Ballon qui remonte d'un rebond : la tête resterait sous terre. Elle recule à plat, à la même distance.
      const flat=sqrt(dx*dx+dz*dz)
      hy=.08;VU[V_PLAT]++
      if(flat>.05){hx=bx-dx/flat*back;hz=bz-dz/flat*back}
    }
    if((hx-bx)*(hx-bx)+(hy-by)*(hy-by)+(hz-bz)*(hz-bz)>=RETRAIT*RETRAIT*.98){
      S[NX]=hx;S[NY]=hy;S[NZ]=hz
      nourrir(ribbons,r)
    }
  }
  S[TRAV]+=moved;S[BORNE]+=moved
  while(S[TRAV]>=e.cadence){
    S[TRAV]-=e.cadence
    // En retrait d'au moins 0,25 m plus la demi-taille : rien ne touche le ballon.
    const back=RETRAIT+e.taille*.8+S[TRAV]
    K.rng.seed(8,I[SERIAL],I[EMIS])
    const at=brouillon()
    at.x=bx-dx*back;at.y=Math.max(.1,by-dy*back);at.z=bz-dz*back;at.dx=dx;at.dy=dy;at.dz=dz;at.scale=I[EMIS]++;at.id=e.rang
    semis(at)
  }
  if(S[BORNE]>=1.7){
    S[BORNE]-=1.7
    const at=brouillon()
    at.x=bx-dx*1.05;at.y=Math.max(.3,by-dy*1.05+.42);at.z=bz-dz*1.05;at.dx=dx;at.dy=dy;at.dz=dz;at.scale=1;at.id=e.rang
    marque(at)
    I[BORNES]++
  }
  // Lien de mesure : charge la réserve comme les 300 segments d'autrefois.
  if(particleCount>24){
    const pool=K.pool,extra=Math.ceil((particleCount-24)*Math.min(.05,E[DT])/.25)
    for(let j=0;j<extra;j++){
      const d=pool.draft()
      const u=(j+1)/(extra+1)
      d.x=bx-dx*(RETRAIT+.2+u*2);d.y=Math.max(.1,by-dy*(RETRAIT+.2+u*2));d.z=bz-dz*(RETRAIT+.2+u*2)
      d.cell=e.semis;d.size=.09;d.grow=.03;d.life=.25;d.priority=AMBIENT;d.r=e.r;d.g=e.g;d.b=e.b
      pool.add()
    }
  }
}

/**
 * Dribble ou glissade : le sillage suit le joueur. Ruban au ras du sol
 * derrière lui, semis au sol, et sa marque tenue derrière ses talons
 * pendant tout le geste, à huit poses par seconde.
 */
function suivre(id:number,e:Effet){
  const o=id*NJ,px=J[o+JX],pz=J[o+JZ],pvx=J[o+JVX],pvz=J[o+JVZ],dt=E[DT]
  const moved=sqrt((px-S[PX])*(px-S[PX])+(pz-S[PZ])*(pz-S[PZ]))
  S[PX]=px;S[PZ]=pz
  let dx=pvx,dz=pvz
  const l=sqrt(dx*dx+dz*dz)
  if(l>.6){dx/=l;dz/=l;S[HX]=dx;S[HZ]=dz}else{dx=S[HX];dz=S[HZ]}
  compte()
  const ribbons=K.ribbons,r=ribbons.open(CLE+id)
  if(r){
    const spacing=e.longueur/(ribbons.points-2)
    r.cell=e.ruban;r.width=e.largeur;r.spacing=spacing;r.period=Math.max(1,Math.round(e.largeur*e.etire/spacing))
    r.r=e.r;r.g=e.g;r.b=e.b;r.alpha=1;r.life=.5;r.tail=.4;r.nose=.16
    r.wave=e.onde;r.pitch=TAU*spacing/e.lambda;r.swirl=e.vrille;r.lift=e.hausse
    // Assez haut pour que le bas du ruban, face à la caméra, ne passe pas sous terre.
    S[NY]=.1+e.largeur*.36
    if(e.id==='turn'){
      // Roulette : le ruban fait le tour du joueur. L'angle vient de l'horloge du départ, pas du geste.
      const a=age[id]*10.5
      S[NX]=px+Math.cos(a)*.85;S[NZ]=pz+Math.sin(a)*.85
    }else{S[NX]=px-dx*.55;S[NZ]=pz-dz*.55}
    nourrir(ribbons,r)
  }
  // Un joueur qui avance peu (glissade courte) sème quand même : plancher de 3 m/s.
  S[TRAV]+=Math.max(moved,dt*3)
  while(S[TRAV]>=e.cadence){
    S[TRAV]-=e.cadence
    K.rng.seed(8,I[SERIAL],I[EMIS])
    const at=brouillon()
    at.x=px-dx*(.6+S[TRAV]);at.y=.3;at.z=pz-dz*(.6+S[TRAV]);at.dx=dx;at.dz=dz;at.scale=I[EMIS]++;at.id=e.rang
    semis(at)
  }
  S[BORNE]-=dt
  if(S[BORNE]<=0){
    S[BORNE]=POSE
    const d=K.pool.draft(),k=I[BORNES]++
    d.x=px-dx*RECUL_MARQUE;d.y=.058;d.z=pz-dz*RECUL_MARQUE;d.vx=pvx;d.vz=pvz;d.mode=PLANE;d.cell=e.marque
    d.size=d.grow=k%2?1.3:1.22;d.life=POSE+.02;d.fadeOut=0;d.rot=Math.atan2(-dz,dx);d.r=e.r;d.g=e.g;d.b=e.b
    K.pool.add()
    // Caméra basse (trois quarts, côté) : la marque au sol s'écrase. On la dresse aussi derrière lui, deux fois par seconde.
    if(E[TOP]===0&&k%4===1){
      VU[V_DRESSE]++
      const at=brouillon()
      at.x=px-dx*1.2;at.y=.62;at.z=pz-dz*1.2;at.dx=dx;at.dz=dz;at.scale=1.2;at.id=e.rang
      marque(at)
    }
  }
}

// Types de moments notés par la famille.
const M_BOOST=1,M_GOAL=2,M_POST=3,M_SAVE=4,M_TACKLE=5
function noter(kind:number){
  if(kind===M_BOOST){I[PENDING]=1;S[WAIT]=0;I[SERIAL]++}
  else if(kind===M_GOAL)S[T_GOAL]=0
  else if(kind===M_POST){
    S[T_POST]=0
    // Le ballon revient du montant sur son propre sillage : on le coupe net.
    if(I[FLY]===1&&K.ribbons){
      const tail=K.ribbons.find(CLE+I[CUR])
      if(tail){tail.life=Math.min(tail.life,.016);K.ribbons.release(CLE+I[CUR])}
      // Plus de sillage jusqu'au prochain départ : un ruban neuf naîtrait sur le ballon.
      S[COUPE]=1
    }
  }
  else if(kind===M_SAVE)S[T_SAVE]=0
  else if(kind===M_TACKLE)S[T_TACKLE]=0
}
function on(ctx:Ctx,moment:Moment){
  const kind=moment.kind
  if(kind==='post'||kind==='bar')prise(ctx)
  if(kind==='boost')noter(M_BOOST)
  else if(kind==='goal')noter(M_GOAL)
  else if(kind==='post'||kind==='bar')noter(M_POST)
  else if(kind==='save')noter(M_SAVE)
  else if(kind==='tackle')noter(M_TACKLE)
}

/** Une image de la famille, sur l'état recopié : ni match ni contexte ici. */
function battre(){
  const dt=E[DT]
  const before=S[T_SAVE]
  S[T_GOAL]+=dt;S[T_POST]+=dt;S[T_SAVE]+=dt;S[T_TACKLE]+=dt
  // Un arrêt compte quand l'état qui le montre est arrivé.
  const saved=before<=S[LAT]&&S[T_SAVE]>S[LAT]
  const boosted=E[BOOSTED]>0,booster=E[BOOSTER]
  if(E[LIVE]===0){
    if(I[FLY]===1&&E[GOAL]>0)atterrir()
    else if(I[FLY]===1){I[FLY]=0;K.ribbons.release(CLE+I[CUR]);VU[V_COUPE]++}
    age.fill(-1);I[PENDING]=0
    return
  }
  preparer()
  // Départ : chez l'invité l'événement précède l'état d'un dixième de
  // seconde, et un tir adverse peut avoir remis `boosted` à faux entre
  // les deux. La recharge de l'équipe, repartie de douze secondes,
  // confirme que l'état du départ est arrivé. Un joueur ne repart
  // jamais deux fois en deux secondes : un état en retard ne rejoue rien.
  const count=E[COUNT]
  for(let id=0;id<count;id++)depuis[id]+=dt
  if(I[PENDING]===1){
    const id=booster
    if(id>=0&&id<count&&depuis[id]>2&&(boosted||(J[id*NJ+JTEAM]>0?E[CD1]:E[CD0])>RECHARGE-1.2))lancer(id)
    else if((S[WAIT]+=dt)>.5){I[PENDING]=0;VU[V_EXPIRE]++}
  }
  for(let id=0;id<count;id++){
    if(age[id]<0)continue
    age[id]+=dt
    const r=RANG[id]
    if(r<0){age[id]=-1;continue}
    const e=EFFETS[r]
    if(e.genre===PARADE||e.genre===FEINTE){
      // Parade : horloge propre, identique sur les deux appareils.
      if(!gardeTenue(id,e,age[id],saved))age[id]=-1
    }else if(age[id]>14)age[id]=-1
  }
  const cur=I[CUR]
  if(I[FLY]===1&&cur>=0){
    const r=RANG[cur]
    if(!boosted||booster!==cur||r<0)atterrir()
    else{
      const e=EFFETS[r]
      if(e.genre<=PASSE||e.genre===RELANCE)voler(cur,e)
      else suivre(cur,e)
    }
  }
  if(saved){VU[V_ARRET]++;gardeArret()}
}

/**
 * Recopie en nombres ce que la famille lit du match et du contexte.
 * C'est le seul endroit qui les touche : il tourne à chaque image.
 */
function copier(ctx:Ctx){
  const m=ctx.m,scene=ctx.scene,b=m.ball
  K.pool=ctx.pool;K.ribbons=ctx.ribbons;K.feel=ctx.feel;K.rng=ctx.rng
  const live=m.phase==='play'&&!m.shootout&&!m.penaltyActive&&!scene.penalty
  E[DT]=ctx.dt;E[DENS]=ctx.budget.density;E[TOP]=ctx.top?1:0;E[LIVE]=live?1:0;E[GOAL]=m.phase==='goal'?1:0
  E[BOOSTED]=m.boosted?1:0;E[BOOSTER]=m.boostPlayer;E[OWNER]=m.owner
  E[HALF]=m.pitch.halfLength;E[GOALW]=m.goalHalfWidth;E[BAR]=m.crossbar
  // Recharge des deux camps. Lecture seule d'un champ que l'instantané réseau
  // remplit aussi ; `m.duoPose` créerait un objet par image.
  E[CD0]=m.boostCooldown;E[CD1]=(m as unknown as {awayCooldown:number}).awayCooldown
  B[0]=b.x;B[1]=b.y;B[2]=b.z;B[3]=b.vx;B[4]=b.vy;B[5]=b.vz
  const players=m.players,count=Math.min(MAX,players.length),demo=scene.demo,charge=ctx.charge
  E[COUNT]=count
  for(let id=0;id<count;id++){
    const p=players[id],s=m.techniques[id],o=id*NJ
    J[o+JX]=p.x;J[o+JZ]=p.z;J[o+JVX]=p.vx;J[o+JVZ]=p.vz;J[o+JFX]=p.fx;J[o+JFZ]=p.fz;J[o+JKICK]=p.kick;J[o+JTEAM]=p.team
    RANG[id]=s?rangDe(s.id):-1
    J[o+JDUR]=s?s.duration:0
    J[o+JLOAD]=!live?0:demo>=0?(id===demo?charge:0):chargeAt(m,id,charge)
  }
}

function frame(ctx:Ctx){
  copier(ctx)
  battre()
}

famille({name:'speciales',on,frame,reset})

// --------------------------------------------------------------- mise à chaud
/**
 * Joue une fois, à vide, les quatre temps des 44 spéciales sur un état
 * factice et une réserve privée. Une spéciale part toutes les douze
 * secondes au plus : sans cela son code resterait interprété pendant
 * tout le vol, et V8 y alloue chaque nombre flottant (0,8 à 4 Ko par
 * image mesurés). Après ce passage il est compilé avec tous ses cas déjà
 * vus, et un vrai départ n'alloue plus rien. Rien ne sort d'ici : ni
 * particule, ni son, ni état.
 */
export function echauffer(passes=4){
  const view=makeView(),ink=makeBatch(),glow=makeBatch(),stats={ink:0,glow:0,additive:0,capped:0}
  const kits=[0,1].map(()=>({pool:createPool(),ribbons:createRibbons(),feel:createFeel(),rng:makeRng(3)}))
  const dt=1/60
  for(let pass=0;pass<passes;pass++)for(let r=0;r<EFFETS.length;r++){
    const e=EFFETS[r],kit=kits[(pass+r)&1],team=pass&1,keeper=e.genre>=PARADE,v=(pass*5+r)%8
    const id=keeper?(team?5:2):(team?3:0),o=id*NJ,dir=team?-1:1,ball=e.genre<=PASSE||e.genre===RELANCE
    K.pool=kit.pool;K.ribbons=kit.ribbons;K.feel=kit.feel;K.rng=kit.rng
    kit.pool.clear();kit.ribbons.clear();kit.feel.reset()
    const budget=v===2?BUDGETS.low:BUDGETS.high
    kit.pool.setLimit(budget.particles);kit.ribbons.setLimit(budget.ribbons,budget.points)
    reset()
    E.fill(0)
    E[DT]=dt;E[DENS]=v===2?.5:1;E[LIVE]=1;E[BOOSTER]=-1;E[OWNER]=id;E[HALF]=21;E[GOALW]=2.9;E[BAR]=2.6;E[TOP]=pass&1;E[COUNT]=8
    for(let i=0;i<8;i++){
      const q=i*NJ
      J[q+JX]=i*3-10;J[q+JZ]=i-4;J[q+JVX]=0;J[q+JVZ]=0;J[q+JFX]=dir;J[q+JFZ]=0;J[q+JKICK]=0;J[q+JTEAM]=i<3||i===6?0:1;J[q+JLOAD]=0;J[q+JDUR]=.72
      RANG[i]=i===7&&v===3?-1:(r+i)%EFFETS.length
    }
    RANG[id]=r;J[o+JX]=keeper?-20*dir:-2*dir;J[o+JZ]=.5;J[o+JDUR]=keeper?.6:.72
    const step=()=>{battre();kit.pool.update(dt);kit.ribbons.update(dt);kit.feel.update(dt)}
    B[0]=J[o+JX]+dir*.5;B[1]=.2;B[2]=J[o+JZ];B[3]=B[4]=B[5]=0
    // Préparation : la charge monte, retombe une fois, puis claque.
    for(let f=0;f<14;f++){J[o+JLOAD]=v===4&&f===6?0:f/13;step()}
    J[o+JLOAD]=0
    // Départ. Selon le cas l'état arrive avec l'événement (hôte), après lui
    // (invité), confirmé par la seule recharge (tir adverse entre-temps), ou jamais.
    noter(M_BOOST)
    const late=v===1?5:v===5?9:0,never=v===7&&pass===1
    E[BOOSTER]=late?-1:id;E[BOOSTED]=late||v===6||never?0:1;E[team?CD1:CD0]=never?0:RECHARGE;J[o+JKICK]=v===3?0:.3
    if(v===3)J[(id===0?1:0)*NJ+JKICK]=.2
    if(ball){
      B[1]=r%3?1.1:.2;B[3]=dir*[3,9,16,24,30,12,20,6][v];B[4]=[-4,1,5,-1][(r+pass)%4];B[5]=(r%7-3)*1.2;E[OWNER]=-1
      // Chez l'invité le ballon est déjà loin du pied quand l'état arrive.
      if(v%2)B[0]+=dir*3
    }
    J[o+JVX]=ball?0:dir*(v===4?.2:6);J[o+JVZ]=ball?0:2
    // Vol : le ballon vole, rebondit, s'arrête un instant ; le joueur court ; le gardien tient sa parade.
    for(let f=0;f<44;f++){
      if(f===late&&late){E[BOOSTER]=id;E[BOOSTED]=1}
      if(ball){
        const still=v===5&&f>20&&f<24
        B[4]-=9.81*dt
        if(!still){B[0]+=B[3]*dt;B[1]+=B[4]*dt;B[2]+=B[5]*dt}
        if(B[1]<.18){B[1]=.18;B[4]=-B[4]*.6}
        if(f%12===11)B[5]=-B[5]
        if(f===20&&v===5){S[VXP]=B[3];B[3]*=.01;B[5]*=.01;B[4]=0}
        if(f===24&&v===5){B[3]*=100;B[5]*=100}
      }else{
        J[o+JX]+=J[o+JVX]*dt;J[o+JZ]+=J[o+JVZ]*dt
        if(f%10===9)J[o+JVZ]=-J[o+JVZ]
        B[0]=J[o+JX]+dir*.5;B[2]=J[o+JZ]
        if(f===30&&keeper){B[0]=J[o+JX]+dir*(v%2?1.5:9);noter(M_SAVE)}
      }
      // Préparer aussi les sommets du sillage sur une image du premier vol.
      // Les deux tampons restent privés et servent aux 44 spéciales.
      if(pass===0&&f===10)build(kit.pool,kit.ribbons,view,uv,budget.additive,f*dt,ink,glow,stats)
      if(f===36&&v===0){E[LIVE]=0;step();E[LIVE]=1}
      step()
    }
    // Arrivée : but, montant, gardien, contre, partenaire, sol.
    const end=(pass+r)%6
    if(end===0){noter(M_GOAL);E[LIVE]=0;E[GOAL]=1}
    else if(end===1)noter(M_POST)
    else if(end===2)noter(M_SAVE)
    else if(end===3)noter(M_TACKLE)
    else if(end===4)E[OWNER]=id===0?1:0
    else if(end===5&&pass%2)E[OWNER]=4
    if(v===2){B[3]=B[5]=0}
    E[BOOSTED]=0
    for(let f=0;f<8;f++)step()
    cues.count=0
  }
  reset()
  K.pool=K.ribbons=K.feel=K.rng=null as never
  E.fill(0);J.fill(0);B.fill(0);RANG.fill(-1)
  cues.count=0
  oublier()
}
echauffer()

/** Passages par les cas rares depuis le chargement (mise à chaud comprise). */
export const passages=()=>VU
/** État lisible par les tests : joueur en vol, départs vus, lots semés. */
export const etat=()=>({joueur:I[CUR],vol:I[FLY]===1,departs:I[SERIAL],lots:I[EMIS],attente:I[PENDING]===1})
