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
import { famille,effet,type Ctx,type At } from '../catalogue.ts'
import { STRETCH,AXIS,PLANE,GLOW,AMBIENT,KEY } from '../pool.ts'
import type { Ribbons,Ribbon } from '../ribbons.ts'
import { HALO,ANNEAU,ANNEAU_FIN,ECLAT,TRAIT_VITESSE,BOUFFEE,ETOILE,POUSSIERE } from '../formes.ts'
import { SON } from '../sons.ts'
import { chargeAt } from '../../specials/visual.ts'
import { rays,particleCount } from '../../specials/rays.ts'
import { EFFETS,rangDe,TIR,PASSE,DRIBBLE,DEFENSE,PARADE,FEINTE,RELANCE,
  FUSE,CHUTE,PORTE,SOL,FLOTTE,REBOND,HELICE,RECUL,CROISE,PLUIE,TERRE,type Effet } from './speciales-table.ts'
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
const MAX=16
const age=new Float32Array(MAX).fill(-1)   // secondes depuis le départ du joueur, -1 : rien
const pose=new Float32Array(MAX)           // horloge de pose de la préparation
const vue=new Float32Array(MAX)            // dernière charge lue
const tours=new Int32Array(MAX)            // rang de la pose en cours
const depuis=new Float32Array(MAX).fill(99) // secondes depuis le dernier départ du joueur
const S=new Float64Array(20)
const WAIT=0,TRAV=1,BORNE=2,PX=3,PY=4,PZ=5,VYP=6,T_GOAL=7,T_POST=8,T_SAVE=9,T_TACKLE=10,HX=11,HZ=12,VXP=13,VZP=14,RX=15,RY=16,RZ=17,LAT=18
const I=new Int32Array(8)
const PENDING=0,CUR=1,SERIAL=2,EMIS=3,FLY=4,BORNES=5,FED=6
function reset(){
  age.fill(-1);pose.fill(0);vue.fill(0);tours.fill(0);depuis.fill(99);S.fill(0);I.fill(0)
  S[T_GOAL]=S[T_POST]=S[T_SAVE]=S[T_TACKLE]=9
  I[CUR]=-1
  gardeReset()
}
reset()

/** Rang de l'effet du joueur `id`, -1 s'il n'en a pas. */
const rang=(m:Match,id:number)=>{
  const s=m.techniques[id]
  return s?rangDe(s.id):-1
}
/**
 * Recharge spéciale d'un camp, en secondes. Lecture seule d'un champ que
 * l'instantané réseau remplit aussi ; `m.duoPose` créerait un objet par image.
 */
const recharge=(m:Match,team:number)=>team?(m as unknown as {awayCooldown:number}).awayCooldown:m.boostCooldown
/** Qui a réellement frappé : le relais d'un gardien d'origine porte la signature de son appui. */
function frappeur(m:Match,id:number){
  const p=m.players[id]
  if(p.kick>0)return id
  let best=id,most=0
  for(let i=0;i<m.players.length;i++){
    const q=m.players[i]
    if(q.team===p.team&&q.kick>most){most=q.kick;best=i}
  }
  return best
}

/**
 * Avance la tête d'un ruban par pas d'un point : à 30 m/s le ballon
 * parcourt un demi-mètre par image, et le motif ne doit pas s'étirer.
 */
function nourrir(ribbons:Ribbons,r:Ribbon,x:number,y:number,z:number){
  if(I[FED]){
    const ax=S[RX],ay=S[RY],az=S[RZ]
    const l=sqrt((x-ax)*(x-ax)+(y-ay)*(y-ay)+(z-az)*(z-az))
    const n=Math.min(14,Math.floor(l/r.spacing))
    for(let k=1;k<=n;k++){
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
function preparation(ctx:Ctx,at:At){
  const e=EFFETS[at.id],load=at.power,x=at.x,z=at.z,fx=at.dx,fz=at.dz,vx=at.r2,vz=at.b2,k=at.scale|0
  const pool=ctx.pool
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
    const m=ctx.m,team=at.g2>.5?1:0,rival=m.players[team?2:5]
    const corner=rival&&rival.z>0?-1:1
    d=pool.draft()
    d.x=(team?-1:1)*m.pitch.halfLength;d.y=m.crossbar*.84;d.z=corner*m.goalHalfWidth*.8;d.cell=e.marque
    d.size=d.grow=.45+.35*load;d.life=POSE+.02;d.fadeOut=0;d.r=e.r;d.g=e.g;d.b=e.b;d.rot=k%2?.12:-.12
    pool.add()
  }
  // Traits qui convergent : plus nombreux quand la charge monte.
  const n=ctx.n(2+Math.round(4*load))
  for(let j=0;j<n;j++){
    const a=ctx.rng.range(0,TAU),c=Math.cos(a),s=Math.sin(a),r0=1.25+.4*load
    d=pool.draft()
    d.x=x+c*r0;d.y=.06;d.z=z+s*r0;d.vx=vx-c*3.2;d.vz=vz-s*3.2;d.mode=PLANE;d.cell=TRAIT_VITESSE
    d.rot=Math.atan2(s,-c);d.size=.24;d.grow=.08;d.long=3;d.life=.2;d.step=24;d.fadeOut=.3
    if(j%3===2){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
    pool.add()
  }
}
/** Charge pleine : l'anneau claque une fois, la marque avec lui. */
function pret(ctx:Ctx,at:At){
  const e=EFFETS[at.id],pool=ctx.pool
  let d=pool.draft()
  d.x=at.x;d.y=.06;d.z=at.z;d.mode=PLANE;d.cell=ANNEAU;d.size=1.5;d.grow=2.3;d.life=.16;d.step=24;d.fadeOut=.4
  d.r=CR;d.g=CG;d.b=CB;d.priority=KEY
  pool.add()
  d=pool.draft()
  d.x=at.x-at.dx*RECUL_MARQUE;d.y=.062;d.z=at.z-at.dz*RECUL_MARQUE;d.vx=at.r2;d.vz=at.b2;d.mode=PLANE;d.cell=e.marque
  d.size=1.6;d.grow=1.9;d.life=.14;d.step=24;d.fadeOut=.3;d.rot=Math.atan2(-at.dz,at.dx);d.r=CR;d.g=CG;d.b=CB;d.priority=KEY
  pool.add()
}

function preparer(ctx:Ctx){
  const m=ctx.m,demo=ctx.scene.demo,count=Math.min(MAX,m.players.length)
  for(let id=0;id<count;id++){
    const load=demo>=0?(id===demo?ctx.charge:0):chargeAt(m,id,ctx.charge)
    if(load<=.02||age[id]>=0&&age[id]<.4){
      vue[id]=0;pose[id]=0
      continue
    }
    const r=rang(m,id)
    if(r<0)continue
    const e=EFFETS[r],p=m.players[id],fresh=vue[id]<=0
    pose[id]-=ctx.dt
    const full=load>=.97&&vue[id]<.97&&!fresh
    vue[id]=load
    if(pose[id]>0&&!full)continue
    if(pose[id]<=0){pose[id]=POSE;tours[id]++}
    ctx.rng.seed(91,tours[id],id)
    const at=ctx.at()
    at.x=p.x;at.z=p.z;at.dx=p.fx;at.dz=p.fz;at.r2=p.vx;at.b2=p.vz;at.power=load;at.scale=tours[id];at.id=r
    at.g2=p.team
    if(e.genre>=PARADE)gardePrepare(ctx,at)
    else{
      if(full)pret(ctx,at)
      else preparation(ctx,at)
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
function depart(ctx:Ctx,at:At){
  const e=EFFETS[at.id],x=at.x,z=at.z,dx=at.dx,dz=at.dz,strike=e.genre===TIR,ball=e.genre<=PASSE
  const pool=ctx.pool
  let d=pool.draft()
  if(ball){
    // Étoile d'impact à plat sous le ballon : il passe devant elle.
    d.x=x;d.y=.055;d.z=z;d.mode=PLANE;d.cell=ECLAT;d.size=strike?1.2:.9;d.grow=strike?2.2:1.6;d.life=.1;d.step=24
    d.fadeOut=.25;d.rot=ctx.rng.range(0,TAU);d.r=CR;d.g=CG;d.b=CB;d.priority=KEY
    pool.add()
    if(ctx.feel.flash()){
      d=pool.draft()
      d.x=x-dx*.3;d.y=.28;d.z=z-dz*.3;d.cell=HALO;d.blend=GLOW;d.size=.9;d.grow=strike?1.5:1.1;d.life=.085;d.fadeOut=.5
      d.r=e.r;d.g=e.g;d.b=e.b;d.priority=KEY
      pool.add()
    }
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
    d.x=at.r2;d.y=.064;d.z=at.b2;d.mode=PLANE;d.cell=e.marque;d.size=1.6;d.grow=2.1;d.life=.36;d.step=24;d.fadeOut=.3
    d.rot=at.g2;d.r=e.r;d.g=e.g;d.b=e.b;d.priority=KEY
    pool.add()
  }
  // Recul : traits qui repartent vers l'arrière (en cercle pour un dribble).
  const n=ctx.n(ball?7:6)
  for(let j=0;j<n;j++){
    const turn=ball?ctx.rng.range(-.85,.85):j/n*TAU+ctx.rng.range(-.2,.2)
    const c=Math.cos(turn),s=Math.sin(turn),bx=-(dx*c-dz*s),bz=-(dx*s+dz*c),v=ctx.rng.range(5,9)
    d=pool.draft()
    d.x=x+bx*.5;d.y=ctx.rng.range(.1,.4);d.z=z+bz*.5;d.vx=bx*v;d.vy=ctx.rng.range(.4,2.2);d.vz=bz*v
    d.mode=STRETCH;d.cell=TRAIT_VITESSE;d.size=.15;d.grow=.05;d.long=3.6;d.life=ctx.rng.range(.16,.24);d.drag=5;d.step=24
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
function semis(ctx:Ctx,at:At){
  const e=EFFETS[at.id],x=at.x,y=at.y,z=at.z,dx=at.dx,dy=at.dy,dz=at.dz,k=at.scale|0
  const pool=ctx.pool,rng=ctx.rng
  // Repère du vol : côté à plat, puis « haut » perpendiculaire aux deux.
  let sx=-dz,sz=dx
  const sl=sqrt(sx*sx+sz*sz)
  if(sl>1e-4){sx/=sl;sz/=sl}else{sx=0;sz=1}
  const ux=-sz*dy,uy=sz*dx-sx*dz,uz=sx*dy
  const lot=ctx.n(e.lot),heading=Math.atan2(-dz,dx)
  for(let j=0;j<lot;j++){
    const side=(k+j)%2?1:-1
    const d=pool.draft()
    d.x=x;d.y=y;d.z=z;d.cell=e.semis;d.size=d.grow=e.taille;d.life=e.vie
    if((k+j)%3===2){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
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
function marque(ctx:Ctx,at:At){
  const e=EFFETS[at.id],d=ctx.pool.draft()
  d.x=at.x;d.y=at.y;d.z=at.z;d.mode=AXIS;d.ax=at.dx;d.ay=at.dy;d.az=at.dz;d.cell=e.marque
  d.size=.5*at.scale;d.grow=.3*at.scale;d.life=.38;d.fadeOut=.3;d.step=12;d.r=e.r;d.g=e.g;d.b=e.b
  ctx.pool.add()
}
/** Rebond au sol d'un ballon de spéciale : anneau, et gerbe pour celles dont c'est le geste. */
function rebond(ctx:Ctx,at:At){
  const e=EFFETS[at.id],pool=ctx.pool
  let d=pool.draft()
  d.x=at.x;d.y=.055;d.z=at.z;d.mode=PLANE;d.cell=ANNEAU_FIN;d.size=.5;d.grow=1.5;d.life=.24;d.step=24;d.fadeOut=.4
  d.r=e.r;d.g=e.g;d.b=e.b
  pool.add()
  if(e.id!=='skip'&&e.id!=='clear'&&e.id!=='rail'&&e.id!=='half')return
  const n=ctx.n(7)
  for(let j=0;j<n;j++){
    const a=j/n*TAU+ctx.rng.range(-.3,.3),v=ctx.rng.range(1.4,2.6)
    d=pool.draft()
    d.x=at.x-at.dx*.5;d.y=.1;d.z=at.z-at.dz*.5;d.vx=Math.cos(a)*v-at.dx*1.5;d.vy=ctx.rng.range(3,5);d.vz=Math.sin(a)*v-at.dz*1.5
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
function arrivee(ctx:Ctx,at:At){
  const e=EFFETS[at.id],x=at.x,y=at.y,z=at.z,where=at.power|0,pool=ctx.pool,rng=ctx.rng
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
    d.x=x;d.y=.055;d.z=z;d.mode=PLANE;d.cell=hard?ECLAT:ANNEAU;d.size=hard?1:.7;d.grow=hard?2:where===AU_SOL?1.3:1.7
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
  const n=ctx.n(where===AU_SOL||where===RECU?4:7)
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

effet('speciales.preparation',preparation)
effet('speciales.pret',pret)
effet('speciales.depart',depart)
effet('speciales.semis',semis)
effet('speciales.marque',marque)
effet('speciales.rebond',rebond)
effet('speciales.arrivee',arrivee)

// ------------------------------------------------------------- déroulement
function lancer(ctx:Ctx,id:number){
  const m=ctx.m,r=rang(m,id)
  I[PENDING]=0
  // Retard de l'état sur les événements : nul chez l'hôte, un dixième de
  // seconde chez l'invité. Les événements suivants sont lus avec le même retard.
  S[LAT]=S[WAIT]
  if(r<0)return
  const e=EFFETS[r],b=m.ball
  if(I[FLY])atterrir(ctx)
  I[CUR]=id;I[EMIS]=0;I[BORNES]=0;I[FED]=0
  age[id]=0;vue[id]=0;depuis[id]=0
  S[TRAV]=0;S[BORNE]=0;S[VYP]=b.vy;S[VXP]=b.vx;S[VZP]=b.vz
  ctx.rng.seed(4,I[SERIAL],id+2)
  const at=ctx.at()
  at.id=r
  if(e.genre>=PARADE){
    const k=e.genre===RELANCE?m.players[frappeur(m,id)]:m.players[id]
    at.x=k.x;at.z=k.z;at.dx=b.vx;at.dz=b.vz;at.power=k.team;at.scale=id
    S[PX]=b.x;S[PY]=b.y;S[PZ]=b.z
    I[FLY]=e.genre===RELANCE?1:0
    ctx.feel.punch('medium')
    ctx.cue(SON.gardien,k.x,1)
    gardeDepart(ctx,at)
    return
  }
  const ball=e.genre<=PASSE
  const k=ball?m.players[frappeur(m,id)]:m.players[id]
  let dx=ball?b.vx:k.vx,dz=ball?b.vz:k.vz
  const l=sqrt(dx*dx+dz*dz)
  if(l>.8){dx/=l;dz/=l}else{dx=k.fx;dz=k.fz}
  S[HX]=dx;S[HZ]=dz
  // Point d'impact : le ballon s'il est encore au pied (hôte), sinon l'appui du frappeur
  // (chez l'invité l'état arrive quand le ballon est déjà parti).
  const near=ball&&(b.x-k.x)*(b.x-k.x)+(b.z-k.z)*(b.z-k.z)<1.7
  at.x=near?b.x:k.x+(ball?k.fx*.4:0);at.z=near?b.z:k.z+(ball?k.fz*.4:0);at.dx=dx;at.dz=dz
  at.r2=k.x-k.fx*RECUL_MARQUE;at.b2=k.z-k.fz*RECUL_MARQUE;at.g2=Math.atan2(-k.fz,k.fx)
  S[PX]=ball?b.x:k.x;S[PY]=ball?b.y:0;S[PZ]=ball?b.z:k.z
  I[FLY]=1
  ctx.feel.punch('medium')
  ctx.feel.stop('medium')
  ctx.cue(SON.depart,k.x,ball?1:.7)
  depart(ctx,at)
}

function atterrir(ctx:Ctx){
  const m=ctx.m,id=I[CUR]
  I[FLY]=0
  ctx.ribbons.release(CLE+id)
  if(id<0)return
  const r=rang(m,id)
  if(r<0)return
  const e=EFFETS[r],b=m.ball
  ctx.rng.seed(5,I[SERIAL],id+2)
  const at=ctx.at()
  at.id=r
  if(e.genre===RELANCE){
    at.x=b.x;at.z=b.z;at.power=m.owner>=0?1:0
    gardeFin(ctx,at)
    ctx.cue(SON.arrivee,b.x,.5)
    return
  }
  let dx=b.vx,dz=b.vz
  const l=sqrt(dx*dx+dz*dz)
  if(l>.8){dx/=l;dz/=l}else{dx=S[HX];dz=S[HZ]}
  at.dx=dx;at.dz=dz
  if(e.genre>=DRIBBLE){
    const p=m.players[id]
    at.x=p.x;at.y=0;at.z=p.z;at.power=FIN_GESTE
    arrivee(ctx,at)
    return
  }
  at.x=b.x;at.y=b.y;at.z=b.z
  const recent=.3+S[LAT]
  const goal=m.phase==='goal'||S[T_GOAL]<recent
  const where=goal?AU_BUT:S[T_POST]<recent?AU_MONTANT:S[T_SAVE]<recent?AU_GARDIEN:S[T_TACKLE]<recent?CONTRE:m.owner>=0?RECU:AU_SOL
  at.power=where
  if(goal){
    // Le but a sa propre secousse : la spéciale n'ajoute que sa marque.
    const X=m.pitch.halfLength
    at.x=b.x<0?-X:X
  }else if(where===RECU){
    const q=m.players[m.owner]
    at.x=q.x;at.z=q.z
    if(q.team===m.players[id].team)ctx.feel.shake('light')
  }else if(where!==AU_SOL)ctx.feel.shake('medium')
  else ctx.feel.shake('light')
  ctx.cue(SON.arrivee,b.x,where===AU_SOL||where===RECU?.6:1)
  arrivee(ctx,at)
}

/** Sillage du ballon : ruban, semis au mètre, marque, rebonds. */
function voler(ctx:Ctx,id:number,e:Effet){
  const m=ctx.m,b=m.ball,keeper=e.genre===RELANCE
  const speed=sqrt(b.vx*b.vx+b.vy*b.vy+b.vz*b.vz)
  const moved=sqrt((b.x-S[PX])*(b.x-S[PX])+(b.y-S[PY])*(b.y-S[PY])+(b.z-S[PZ])*(b.z-S[PZ]))
  S[PX]=b.x;S[PY]=b.y;S[PZ]=b.z
  // Rebond : la vitesse verticale se retourne près du sol.
  if(S[VYP]<-1&&b.vy>.4&&b.y<.7&&!keeper){
    ctx.rng.seed(6,I[SERIAL],I[EMIS])
    const at=ctx.at()
    at.x=b.x;at.z=b.z;at.dx=speed>0?b.vx/speed:0;at.dz=speed>0?b.vz/speed:0;at.id=e.rang
    rebond(ctx,at)
  }
  S[VYP]=b.vy
  if(!rays(m,false)||speed<.8)return
  const dx=b.vx/speed,dy=b.vy/speed,dz=b.vz/speed
  if(keeper){
    // Un gardien n'a pas de sillage : des balises au sol, sous la trajectoire.
    S[TRAV]+=moved
    while(S[TRAV]>=e.cadence){
      S[TRAV]-=e.cadence
      const back=RETRAIT+S[TRAV]
      ctx.rng.seed(7,I[SERIAL],I[EMIS])
      const at=ctx.at()
      at.x=b.x-dx*back;at.y=b.y;at.z=b.z-dz*back;at.dx=dx;at.dz=dz;at.scale=I[EMIS]++;at.id=e.rang
      at.power=(b.vx-S[VXP])*dz-(b.vz-S[VZP])*dx
      gardeBalise(ctx,at)
    }
    S[VXP]=b.vx;S[VZP]=b.vz
    return
  }
  const ribbons=ctx.ribbons,r=ribbons.open(CLE+id)
  if(r){
    const spacing=e.longueur/(ribbons.points-2)
    r.cell=e.ruban;r.width=e.largeur;r.spacing=spacing;r.period=Math.max(1,Math.round(e.largeur*e.etire/spacing))
    r.r=e.r;r.g=e.g;r.b=e.b;r.alpha=.96;r.life=.34;r.tail=.4;r.nose=.2
    r.wave=e.onde;r.pitch=TAU*spacing/e.lambda;r.swirl=e.vrille;r.lift=e.hausse
    const back=RETRAIT+e.onde
    let hx=b.x-dx*back,hy=b.y-dy*back,hz=b.z-dz*back
    if(hy<.08){
      // Ballon qui remonte d'un rebond : la tête resterait sous terre. Elle recule à plat, à la même distance.
      const flat=sqrt(dx*dx+dz*dz)
      hy=.08
      if(flat>.05){hx=b.x-dx/flat*back;hz=b.z-dz/flat*back}
    }
    if(hy>=.08&&(hx-b.x)*(hx-b.x)+(hy-b.y)*(hy-b.y)+(hz-b.z)*(hz-b.z)>=RETRAIT*RETRAIT*.98)nourrir(ribbons,r,hx,hy,hz)
  }
  S[TRAV]+=moved;S[BORNE]+=moved
  while(S[TRAV]>=e.cadence){
    S[TRAV]-=e.cadence
    // En retrait d'au moins 0,25 m plus la demi-taille : rien ne touche le ballon.
    const back=RETRAIT+e.taille*.8+S[TRAV]
    ctx.rng.seed(8,I[SERIAL],I[EMIS])
    const at=ctx.at()
    at.x=b.x-dx*back;at.y=Math.max(.1,b.y-dy*back);at.z=b.z-dz*back;at.dx=dx;at.dy=dy;at.dz=dz;at.scale=I[EMIS]++;at.id=e.rang
    semis(ctx,at)
  }
  if(S[BORNE]>=1.7){
    S[BORNE]-=1.7
    const at=ctx.at()
    at.x=b.x-dx*1.05;at.y=Math.max(.3,b.y-dy*1.05+.42);at.z=b.z-dz*1.05;at.dx=dx;at.dy=dy;at.dz=dz;at.scale=1;at.id=e.rang
    marque(ctx,at)
    I[BORNES]++
  }
  // Lien de mesure : charge la réserve comme les 300 segments d'autrefois.
  if(particleCount>24){
    const pool=ctx.pool,extra=Math.ceil((particleCount-24)*Math.min(.05,ctx.dt)/.25)
    for(let j=0;j<extra;j++){
      const d=pool.draft()
      const u=(j+1)/(extra+1)
      d.x=b.x-dx*(RETRAIT+.2+u*2);d.y=Math.max(.1,b.y-dy*(RETRAIT+.2+u*2));d.z=b.z-dz*(RETRAIT+.2+u*2)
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
function suivre(ctx:Ctx,id:number,e:Effet){
  const m=ctx.m,p=m.players[id]
  const moved=sqrt((p.x-S[PX])*(p.x-S[PX])+(p.z-S[PZ])*(p.z-S[PZ]))
  S[PX]=p.x;S[PZ]=p.z
  let dx=p.vx,dz=p.vz
  const l=sqrt(dx*dx+dz*dz)
  if(l>.6){dx/=l;dz/=l;S[HX]=dx;S[HZ]=dz}else{dx=S[HX];dz=S[HZ]}
  rays(m,false)
  const ribbons=ctx.ribbons,r=ribbons.open(CLE+id)
  if(r){
    const spacing=e.longueur/(ribbons.points-2)
    r.cell=e.ruban;r.width=e.largeur;r.spacing=spacing;r.period=Math.max(1,Math.round(e.largeur*e.etire/spacing))
    r.r=e.r;r.g=e.g;r.b=e.b;r.alpha=1;r.life=.5;r.tail=.4;r.nose=.16
    r.wave=e.onde;r.pitch=TAU*spacing/e.lambda;r.swirl=e.vrille;r.lift=e.hausse
    // Assez haut pour que le bas du ruban, face à la caméra, ne passe pas sous terre.
    const y=.1+e.largeur*.36
    if(e.id==='turn'){
      // Roulette : le ruban fait le tour du joueur. L'angle vient de l'horloge du départ, pas du geste.
      const a=age[id]*10.5
      nourrir(ribbons,r,p.x+Math.cos(a)*.85,y,p.z+Math.sin(a)*.85)
    }else nourrir(ribbons,r,p.x-dx*.55,y,p.z-dz*.55)
  }
  // Un joueur qui avance peu (glissade courte) sème quand même : plancher de 3 m/s.
  S[TRAV]+=Math.max(moved,ctx.dt*3)
  while(S[TRAV]>=e.cadence){
    S[TRAV]-=e.cadence
    ctx.rng.seed(8,I[SERIAL],I[EMIS])
    const at=ctx.at()
    at.x=p.x-dx*(.6+S[TRAV]);at.y=.3;at.z=p.z-dz*(.6+S[TRAV]);at.dx=dx;at.dz=dz;at.scale=I[EMIS]++;at.id=e.rang
    semis(ctx,at)
  }
  S[BORNE]-=ctx.dt
  if(S[BORNE]<=0){
    S[BORNE]=POSE
    const d=ctx.pool.draft(),k=I[BORNES]++
    d.x=p.x-dx*RECUL_MARQUE;d.y=.058;d.z=p.z-dz*RECUL_MARQUE;d.vx=p.vx;d.vz=p.vz;d.mode=PLANE;d.cell=e.marque
    d.size=d.grow=k%2?1.3:1.22;d.life=POSE+.02;d.fadeOut=0;d.rot=Math.atan2(-dz,dx);d.r=e.r;d.g=e.g;d.b=e.b
    ctx.pool.add()
    // Caméra basse (trois quarts, côté) : la marque au sol s'écrase. On la dresse aussi derrière lui, deux fois par seconde.
    if(!ctx.top&&k%4===1){
      const at=ctx.at()
      at.x=p.x-dx*1.2;at.y=.62;at.z=p.z-dz*1.2;at.dx=dx;at.dz=dz;at.scale=1.2;at.id=e.rang
      marque(ctx,at)
    }
  }
}

function on(_ctx:Ctx,moment:Moment){
  const kind=moment.kind
  if(kind==='boost'){I[PENDING]=1;S[WAIT]=0;I[SERIAL]++}
  else if(kind==='goal')S[T_GOAL]=0
  else if(kind==='post'||kind==='bar')S[T_POST]=0
  else if(kind==='save')S[T_SAVE]=0
  else if(kind==='tackle')S[T_TACKLE]=0
}

function frame(ctx:Ctx){
  const m=ctx.m,dt=ctx.dt
  const before=S[T_SAVE]
  S[T_GOAL]+=dt;S[T_POST]+=dt;S[T_SAVE]+=dt;S[T_TACKLE]+=dt
  // Un arrêt compte quand l'état qui le montre est arrivé.
  const saved=before<=S[LAT]&&S[T_SAVE]>S[LAT]
  const live=m.phase==='play'&&!m.shootout&&!m.penaltyActive&&!ctx.scene.penalty
  if(!live){
    if(I[FLY]&&m.phase==='goal')atterrir(ctx)
    else if(I[FLY]){I[FLY]=0;ctx.ribbons.release(CLE+I[CUR])}
    age.fill(-1);I[PENDING]=0
    return
  }
  preparer(ctx)
  // Départ : chez l'invité l'événement précède l'état d'un dixième de
  // seconde, et un tir adverse peut avoir remis `boosted` à faux entre
  // les deux. La recharge de l'équipe, repartie de douze secondes,
  // confirme que l'état du départ est arrivé. Un joueur ne repart
  // jamais deux fois en deux secondes : un état en retard ne rejoue rien.
  const count=Math.min(MAX,m.players.length)
  for(let id=0;id<count;id++)depuis[id]+=dt
  if(I[PENDING]){
    const id=m.boostPlayer
    if(id>=0&&id<count&&depuis[id]>2&&(m.boosted||recharge(m,m.players[id].team)>RECHARGE-1.2))lancer(ctx,id)
    else if((S[WAIT]+=dt)>.5)I[PENDING]=0
  }
  for(let id=0;id<count;id++){
    if(age[id]<0)continue
    age[id]+=dt
    const r=rang(m,id)
    if(r<0){age[id]=-1;continue}
    const e=EFFETS[r]
    if(e.genre===PARADE||e.genre===FEINTE){
      // Parade : horloge propre, identique sur les deux appareils.
      if(!gardeTenue(ctx,id,e,age[id],saved))age[id]=-1
    }else if(age[id]>14)age[id]=-1
  }
  const cur=I[CUR]
  if(I[FLY]&&cur>=0){
    const r=rang(m,cur)
    if(!m.boosted||m.boostPlayer!==cur||r<0)atterrir(ctx)
    else{
      const e=EFFETS[r]
      if(e.genre<=PASSE||e.genre===RELANCE)voler(ctx,cur,e)
      else suivre(ctx,cur,e)
    }
  }
  if(saved)gardeArret(ctx)
}

famille({name:'speciales',on,frame,reset})

/** État lisible par les tests : joueur en vol, départs vus, lots semés. */
export const etat=()=>({joueur:I[CUR],vol:I[FLY]===1,departs:I[SERIAL],lots:I[EMIS],attente:I[PENDING]===1})
