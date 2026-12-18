// Spéciales des onze gardiens : une famille défensive. Tout vit au sol
// devant la cage, sur un panneau dressé derrière le gardien ou autour de
// ses mains. Rien n'est emprunté aux frappes : ni ruban, ni étoile de
// départ, ni éclair. Les parades durent leur temps de jeu (`duration`)
// sur une horloge partie du départ : l'invité du Wi-Fi, qui ne reçoit
// pas `m.moves`, voit la même chose. Les relances ne laissent pas de
// sillage mais des balises au sol, sous la trajectoire.
import { effet,type Ctx,type At } from '../catalogue.ts'
import { PLANE,STRETCH,KEY } from '../pool.ts'
import { ANNEAU,ANNEAU_FIN,ONDE,DISQUE,GOUTTE,BRIN,TRAIT_VITESSE,GRAIN } from '../formes.ts'
import { SON } from '../sons.ts'
import { EFFETS,rangDe,PARADE,type Effet } from './speciales-table.ts'
import { G_OEIL } from './speciales-formes.ts'

const CR=1,CG=.968,CB=.878
const TAU=Math.PI*2,HALF=Math.PI/2
const sqrt=Math.sqrt
/** Cadence des poses tenues : huit par seconde. */
const POSE=1/8
// Panneau de garde : dressé, tourné vers les caméras (côté +z) et un peu vers le terrain.
const NX=.5,NZ=.866

const MAX=16
const horloge=new Float32Array(MAX)   // prochaine pose
const tour=new Int32Array(MAX)        // rang de la pose
const tenu=new Uint8Array(MAX)        // parade en cours
const ox=new Float32Array(MAX),oz=new Float32Array(MAX)   // position du départ (leurre)
const lx=new Float32Array(MAX),lz=new Float32Array(MAX)   // dernière position (distance parcourue)
const chemin=new Float32Array(MAX)
const fronts=new Int32Array(MAX)       // rang du front de vague ou de l'onde
export function gardeReset(){horloge.fill(0);tour.fill(0);tenu.fill(0);chemin.fill(0);fronts.fill(0)}

// Un style par signature, lu une fois.
const RUSH=1,REACH=2,GRIP=3,PUNCH=4,MAGNET=5,READ=6,FAKE=7
const styles:Record<string,number>={rush:RUSH,reach:REACH,grip:GRIP,punch:PUNCH,magnet:MAGNET,read:READ,fake:FAKE}
const STYLE=new Int8Array(EFFETS.length)
for(const e of EFFETS)STYLE[e.rang]=styles[e.id]??0

/** Pose debout sur le panneau de garde. `flip` retourne la case de gauche à droite. */
function debout(d:{mode:number;ax:number;ay:number;az:number;rot:number},dir:number,flip:boolean){
  const s=flip?-1:1
  d.mode=PLANE;d.ax=dir*NX*s;d.ay=0;d.az=NZ*s;d.rot=d.ax>0?HALF:-HALF
}

/**
 * Préparation d'un gardien : une ligne de garde au sol devant lui, sa
 * marque posée côté terrain, deux anneaux à hauteur de mains.
 * `at` comme pour la préparation de champ ; `at.g2` est le camp (0 ou 1).
 */
export function gardePrepare(ctx:Ctx,at:At){
  const e=EFFETS[at.id],load=at.power,x=at.x,z=at.z,vx=at.r2,vz=at.b2,k=at.scale|0,dir=at.g2>.5?-1:1
  const pool=ctx.pool
  let d=pool.draft()
  // Ligne de garde : un arc au sol, ouvert vers le terrain.
  d.x=x+dir*(.7+.3*load);d.y=.055;d.z=z;d.vx=vx;d.vz=vz;d.mode=PLANE;d.cell=ONDE
  d.rot=dir>0?-HALF:HALF;d.size=d.grow=.8+.5*load;d.long=1.9;d.life=POSE+.02;d.fadeOut=0;d.alpha=.7+.3*load
  if(k%4===3){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
  pool.add()
  d=pool.draft()
  d.x=x+dir*2;d.y=.06;d.z=z;d.vx=vx;d.vz=vz;d.mode=PLANE;d.cell=e.marque
  d.rot=dir>0?0:Math.PI;d.size=d.grow=.85+.75*load;d.life=POSE+.02;d.fadeOut=0;d.r=e.r;d.g=e.g;d.b=e.b
  pool.add()
  // Mains : deux anneaux de part et d'autre du buste, hors de la silhouette.
  for(let j=-1;j<=1;j+=2){
    d=pool.draft()
    d.x=x+j*NZ*(.62+.12*load);d.y=1.12;d.z=z-j*dir*NX*(.62+.12*load);d.vx=vx;d.vz=vz;d.cell=ANNEAU_FIN
    d.size=d.grow=.3+.26*load;d.life=POSE+.02;d.fadeOut=0;d.r=CR;d.g=CG;d.b=CB
    pool.add()
  }
}

/**
 * Départ d'une spéciale de gardien : la cage s'ouvre au sol, la marque
 * se pose. `at.scale` est le joueur, `at.power` son camp.
 */
export function gardeDepart(ctx:Ctx,at:At){
  const e=EFFETS[at.id],x=at.x,z=at.z,dir=at.power?-1:1,pool=ctx.pool,id=at.scale|0
  ox[id]=lx[id]=x;oz[id]=lz[id]=z;chemin[id]=0;horloge[id]=0;tour[id]=0;fronts[id]=0
  tenu[id]=e.genre===PARADE||STYLE[e.rang]===FAKE?1:0
  // Deux arcs au sol qui s'écartent de la ligne : une porte, pas un impact.
  for(let j=0;j<2;j++){
    const d=pool.draft()
    d.x=x+dir*(.8+j*.5);d.y=.055;d.z=z;d.vx=dir*(2+j*1.6);d.drag=3;d.mode=PLANE;d.cell=ONDE;d.rot=dir>0?-HALF:HALF
    d.size=.8+j*.15;d.grow=1.15+j*.25;d.long=1.7;d.life=.34+j*.08;d.step=12;d.fadeOut=.35;d.priority=KEY
    if(j){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
    pool.add()
  }
  const d=pool.draft()
  d.x=STYLE[e.rang]===FAKE?x:x+dir*2;d.y=.064;d.z=z;d.mode=PLANE;d.cell=e.marque;d.rot=dir>0?0:Math.PI
  d.size=1.6;d.grow=STYLE[e.rang]===FAKE?1.1:2.1;d.life=STYLE[e.rang]===FAKE?.75:.4;d.step=12;d.fadeOut=.3;d.r=e.r;d.g=e.g;d.b=e.b;d.priority=KEY
  pool.add()
}

/**
 * Une image d'une parade tenue. Rend faux quand elle est finie.
 * `saved` : un arrêt vient d'avoir lieu (la Sortie et l'Œil s'arrêtent là).
 */
export function gardeTenue(ctx:Ctx,id:number,e:Effet,age:number,saved:boolean){
  const m=ctx.m,k=m.players[id],s=m.techniques[id],style=STYLE[e.rang]
  if(!tenu[id])return false
  const b=m.ball
  const near=(b.x-k.x)*(b.x-k.x)+(b.z-k.z)*(b.z-k.z)<16
  if(age>=s.duration){tenu[id]=0;return false}
  // La Sortie et l'Œil finissent sur l'arrêt : gardeArret les éteint après avoir joué le sien.
  if(saved&&near&&(style===RUSH||style===READ))return true
  const dir=k.team?-1:1,pool=ctx.pool
  const moved=sqrt((k.x-lx[id])*(k.x-lx[id])+(k.z-lz[id])*(k.z-lz[id]))
  lx[id]=k.x;lz[id]=k.z;chemin[id]+=moved
  horloge[id]-=ctx.dt
  const beat=horloge[id]<=0
  if(beat){horloge[id]=POSE;tour[id]++}
  const t=tour[id]
  // Ouverture en trois poses, repli sur les deux dernières.
  const left=s.duration-age
  const open=Math.min(1,t/3)*(left<POSE*2?.7:1)
  ctx.rng.seed(92,t,id)
  if(style===RUSH||style===FAKE){
    // Au mètre parcouru : fronts de vague devant lui, ondes derrière le leurre.
    while(chemin[id]>=e.cadence){
      chemin[id]-=e.cadence
      let hx=k.vx,hz=k.vz
      const l=sqrt(hx*hx+hz*hz)
      if(l>.5){hx/=l;hz/=l}else{hx=dir;hz=0}
      const d=pool.draft()
      d.y=.055;d.mode=PLANE;d.cell=e.semis;d.rot=Math.atan2(-hx,-hz);d.step=12;d.fadeOut=.35;d.life=e.vie
      d.r=e.r;d.g=e.g;d.b=e.b
      if(style===RUSH){
        d.x=k.x+hx*1.05;d.z=k.z+hz*1.05;d.vx=hx*2.6;d.vz=hz*2.6;d.size=1.05;d.grow=1.5;d.long=1.6
        if(fronts[id]++%2){d.r=CR;d.g=CG;d.b=CB}
        pool.add()
        const n=ctx.n(3)
        for(let j=0;j<n;j++){
          const g=pool.draft()
          g.x=k.x+hx*1.2;g.y=.2;g.z=k.z+hz*1.2;g.vx=hx*2+ctx.rng.range(-1.4,1.4);g.vy=ctx.rng.range(2,3.6);g.vz=hz*2+ctx.rng.range(-1.4,1.4)
          g.gravity=-12;g.mode=STRETCH;g.cell=GOUTTE;g.size=.3;g.grow=.16;g.long=1.5;g.life=.34;g.fadeOut=.3
          g.r=CR;g.g=CG;g.b=CB
          pool.add()
        }
      }else{
        d.x=k.x-hx*.7;d.z=k.z-hz*.7;d.size=.8;d.grow=1.3
        pool.add()
      }
    }
    return true
  }
  if(!beat)return true
  const x=k.x,z=k.z,vx=k.vx,vz=k.vz
  if(style===REACH){
    // Deux ailes de part et d'autre des épaules, sur le panneau de garde.
    const size=e.taille*(.5+.5*open)*(t%2?1.04:1),w=size*1.5
    for(let j=-1;j<=1;j+=2){
      const d=pool.draft()
      debout(d,dir,j<0)
      const off=j*(.36+w*.5)
      d.x=x+NZ*off;d.y=1.3;d.z=z-dir*NX*off;d.vx=vx;d.vz=vz;d.cell=e.semis;d.size=d.grow=size;d.long=1.5
      d.life=POSE+.02;d.fadeOut=0;d.r=e.r;d.g=e.g;d.b=e.b
      pool.add()
    }
    if(t%3===0){
      const d=pool.draft()
      const j=t%2?1:-1
      d.x=x+NZ*j*1.9;d.y=1.5;d.z=z-dir*NX*j*1.9;d.vy=-.4;d.gravity=-4;d.cell=BRIN;d.size=.36;d.grow=.24;d.life=.5
      d.rot=ctx.rng.range(0,TAU);d.spin=4*j;d.fadeOut=.3;d.r=CR;d.g=CG;d.b=CB
      pool.add()
    }
  }else if(style===GRIP){
    // La nappe de mailles, tendue derrière lui : le gardien reste devant.
    const d=pool.draft()
    debout(d,dir,false)
    d.x=x-dir*NX*.5;d.y=1.08;d.z=z-NZ*.5;d.vx=vx;d.vz=vz;d.cell=e.semis;d.size=d.grow=2.1*(.45+.55*open);d.long=1.15
    d.rot+=t%2?.035:-.035;d.life=POSE+.02;d.fadeOut=0;d.r=e.r;d.g=e.g;d.b=e.b
    pool.add()
  }else if(style===PUNCH){
    // Le pan de mur, dressé derrière lui.
    const d=pool.draft()
    debout(d,dir,false)
    d.x=x-dir*NX*.6;d.y=.88*(.6+.4*open);d.z=z-NZ*.6;d.vx=vx;d.vz=vz;d.cell=e.semis;d.size=d.grow=e.taille*(.5+.5*open);d.long=1.4
    d.life=POSE+.02;d.fadeOut=0;d.r=e.r;d.g=e.g;d.b=e.b
    pool.add()
    if(t%4===1){
      const g=pool.draft()
      g.x=x+ctx.rng.range(-.8,.8);g.y=.1;g.z=z-NZ*.4;g.vy=ctx.rng.range(.8,1.6);g.gravity=-6;g.floor=.05;g.cell=GRAIN
      g.size=.2;g.grow=.14;g.life=.5;g.rot=ctx.rng.range(0,TAU);g.fadeOut=.3;g.r=e.r;g.g=e.g;g.b=e.b
      pool.add()
    }
  }else if(style===MAGNET){
    // Cinq temps puis trois silences : deux aimants au sol reviennent vers les gants.
    if(t%8<5){
      for(let j=-1;j<=1;j+=2){
        const d=pool.draft()
        const sx=x+dir*3,sz=z+j*1.5
        d.x=sx;d.y=.055;d.z=sz;d.vx=(x+dir*.7-sx)/.5+vx;d.vz=(z+j*.25-sz)/.5+vz;d.mode=PLANE;d.cell=e.semis
        d.rot=dir>0?-HALF:HALF;d.size=e.taille;d.grow=e.taille*.45;d.life=.5;d.step=12;d.fadeIn=.15;d.fadeOut=.2
        if(t%8===4){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
        pool.add()
      }
    }
    const d=pool.draft()
    d.x=x;d.y=.05;d.z=z;d.vx=vx;d.vz=vz;d.mode=PLANE;d.cell=ANNEAU;d.size=d.grow=1.5+(t%8<5?.25:0);d.life=POSE+.02;d.fadeOut=0
    if(t%8<5){d.r=e.r;d.g=e.g;d.b=e.b}else{d.r=CR;d.g=CG;d.b=CB}
    pool.add()
  }else if(style===READ){
    // L'œil, au-dessus de la tête ; la pupille suit le ballon.
    let d=pool.draft()
    d.x=x;d.y=2.4;d.z=z;d.vx=vx;d.vz=vz;d.cell=G_OEIL;d.size=d.grow=e.taille*(.6+.4*open);d.long=1.55;d.life=POSE+.02;d.fadeOut=0
    d.r=e.r;d.g=e.g;d.b=e.b
    pool.add()
    const px=Math.max(-1,Math.min(1,(b.x-x)/7)),py=Math.max(-1,Math.min(1,(b.y-1.2)/3))
    d=pool.draft()
    d.x=x+px*.15;d.y=2.4+py*.07;d.z=z+.02;d.vx=vx;d.vz=vz;d.cell=DISQUE;d.size=d.grow=.24*(.6+.4*open);d.life=POSE+.02;d.fadeOut=0
    d.r=.08;d.g=.05;d.b=.1
    pool.add()
  }
  return true
}

/** Un arrêt pendant une parade tenue : le motif de la parade claque autour du gardien. */
export function gardeArret(ctx:Ctx){
  const m=ctx.m,b=m.ball,pool=ctx.pool
  for(let id=0;id<MAX&&id<m.players.length;id++){
    if(!tenu[id])continue
    const k=m.players[id]
    if((b.x-k.x)*(b.x-k.x)+(b.z-k.z)*(b.z-k.z)>16)continue
    const r=rangDe(m.techniques[id].id)
    if(r<0)continue
    const e=EFFETS[r],dir=k.team?-1:1
    ctx.rng.seed(93,tour[id],id)
    ctx.feel.shake('medium')
    ctx.cue(SON.gardien,k.x,.8)
    let d=pool.draft()
    d.x=k.x;d.y=.055;d.z=k.z;d.mode=PLANE;d.cell=ANNEAU;d.size=1;d.grow=2.4;d.life=.26;d.step=24;d.fadeOut=.35
    d.r=e.r;d.g=e.g;d.b=e.b;d.priority=KEY
    pool.add()
    d=pool.draft()
    d.x=k.x+dir*2;d.y=.06;d.z=k.z;d.mode=PLANE;d.cell=e.marque;d.rot=dir>0?0:Math.PI;d.size=1.6;d.grow=2;d.life=.36;d.step=12;d.fadeOut=.3
    d.r=e.r;d.g=e.g;d.b=e.b;d.priority=KEY
    pool.add()
    // Arcs repoussés vers le terrain : le tir est renvoyé, pas frappé.
    const n=ctx.n(3)
    for(let j=0;j<n;j++){
      d=pool.draft()
      d.x=k.x+dir*(.9+j*.35);d.y=.055;d.z=k.z;d.vx=dir*(3+j*1.5);d.drag=3;d.mode=PLANE;d.cell=ONDE;d.rot=dir>0?-HALF:HALF
      d.size=.7;d.grow=1+j*.2;d.long=1.7;d.life=.3+j*.06;d.step=12;d.fadeOut=.4
      if(j%2){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
      pool.add()
    }
    if(STYLE[r]===RUSH||STYLE[r]===READ)tenu[id]=0
  }
}

/**
 * Balise au sol d'une relance : sous la trajectoire, tournée dans le
 * sens du vol. `at.scale` = rang, `at.power` = sens de la courbe, `at.y`
 * = hauteur du ballon (l'anneau de la Cloche grandit avec elle).
 */
export function gardeBalise(ctx:Ctx,at:At){
  const e=EFFETS[at.id],d=ctx.pool.draft(),k=at.scale|0
  const heading=Math.atan2(-at.dz,at.dx)
  d.x=at.x;d.y=.055;d.z=at.z;d.mode=PLANE;d.cell=e.semis;d.life=e.vie;d.step=12;d.fadeOut=.3
  d.rot=heading;d.size=e.taille;d.grow=e.taille
  if(e.id==='bell'){d.size=.6+Math.min(.5,at.y*.14);d.grow=d.size*1.5}
  else if(e.id==='arc'){d.rot=heading+(at.power<0?HALF:-HALF);d.long=1.7;d.size=e.taille;d.grow=e.taille*1.35}
  else if(e.id==='bowl'){d.size=e.taille*(k%2?.7:1);d.grow=d.size*.6}
  else d.grow=e.taille*.75
  if(k%3===2){d.r=CR;d.g=CG;d.b=CB}else{d.r=e.r;d.g=e.g;d.b=e.b}
  ctx.pool.add()
}

/** Fin d'une relance : un anneau au sol au point de chute, la marque si un joueur l'a reçue. */
export function gardeFin(ctx:Ctx,at:At){
  const e=EFFETS[at.id],pool=ctx.pool
  let d=pool.draft()
  d.x=at.x;d.y=.055;d.z=at.z;d.mode=PLANE;d.cell=ANNEAU;d.size=.6;d.grow=1.6;d.life=.26;d.step=24;d.fadeOut=.35
  d.r=e.r;d.g=e.g;d.b=e.b;d.priority=KEY
  pool.add()
  if(!at.power)return
  d=pool.draft()
  d.x=at.x;d.y=.06;d.z=at.z+.9;d.mode=PLANE;d.cell=e.marque;d.size=1.1;d.grow=.7;d.life=.4;d.fadeOut=.25
  d.r=e.r;d.g=e.g;d.b=e.b
  pool.add()
  const n=ctx.n(4)
  for(let j=0;j<n;j++){
    const a=j/n*TAU+.4
    d=pool.draft()
    d.x=at.x+Math.cos(a)*.7;d.y=.06;d.z=at.z+Math.sin(a)*.7;d.vx=Math.cos(a)*2.4;d.vz=Math.sin(a)*2.4;d.mode=PLANE;d.cell=TRAIT_VITESSE
    d.rot=Math.atan2(-Math.sin(a),Math.cos(a));d.size=.13;d.grow=.05;d.long=3;d.life=.2;d.step=24;d.fadeOut=.3
    d.r=CR;d.g=CG;d.b=CB
    pool.add()
  }
}

effet('gardien.preparation',gardePrepare)
effet('gardien.depart',gardeDepart)
effet('gardien.balise',gardeBalise)
effet('gardien.fin',gardeFin)
