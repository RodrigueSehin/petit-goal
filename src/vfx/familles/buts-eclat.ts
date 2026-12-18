// L'éclatement du but, dans l'espace de la cage. Tout naît derrière le
// ballon vu de la caméra de filet (le long du rayon caméra → ballon) ou
// sur le filet : le ballon reste lisible au centre. Quatre paliers, dont
// chacun ajoute une pièce que le précédent n'a pas :
//   ordinaire  étoile d'impact, onde sur le filet, gerbe vers l'arrière
//   spéciale   + couronne de rayons et étoiles à la couleur de la signature
//   équipe     + ronde du motif du club et seconde onde
//   décisif    + sacre : onde d'or et étoiles à cinq branches
import { effet,type At } from '../catalogue.ts'
import { FACE,STRETCH,AXIS,PLANE,GLOW,KEY,NORMAL } from '../pool.ts'
import { HALO,ANNEAU,ONDE,TRAIT_VITESSE,GRAIN,ETOILE } from '../formes.ts'
import { IMPACT,ETOILE5,MOTIF,MOTIFS } from './buts-formes.ts'
import { SPECIALE,EQUIPE,DECISIF } from './buts-regles.ts'
import { R,tire } from './buts-hasard.ts'

const TAU=Math.PI*2
/** Blanc cassé des impacts (docs/effets.md) et or du but décisif. */
export const CREME=[1,.968,.878] as const,OR=[1,.8,.2] as const
/** Recul minimal, le long de X, de ce qui naît derrière le ballon : plus que la poche du filet. */
export const RECUL=.95
// Taille de l'éclatement par palier.
const TAILLE=[1,1.14,1.28,1.46]
// Repère du plan du but (normale le long de X) : les couronnes s'y
// ouvrent autour d'un centre pris sur le rayon caméra → ballon. Aucune
// pièce ne naît donc plus près du terrain que ce centre, lui-même
// derrière le ballon.
const v=new Float32Array([0,0,1,0,1,0])
function plan(_at:At){}
// Le rayon s'éloigne d'autant plus qu'il est oblique : `metres` est compté le long de X.
const CAP=.45

/**
 * Étoile d'impact évidée, puis sa retombée teintée qui rétrécit. L'arrêt
 * sur image du but (cinq images) tient déjà l'étoile blanche à l'écran :
 * sa propre vie est courte, comme celle de l'éclair, pour qu'ils ne
 * restent pas plus d'un dixième de seconde après lui.
 */
effet('buts.impact',(ctx,at)=>{
  const p=ctx.pool,k=at.scale,b=RECUL/Math.max(CAP,Math.abs(at.dx))
  tire(1)
  let d=p.draft()
  d.x=at.x+at.dx*b;d.y=at.y+at.dy*b;d.z=at.z+at.dz*b
  d.cell=IMPACT;d.mode=FACE;d.size=2.2*k;d.grow=2.9*k;d.life=.07;d.step=24;d.fadeOut=0
  d.rot=TAU*R[0];d.r=CREME[0];d.g=CREME[1];d.b=CREME[2];d.priority=KEY
  p.add()
  d=p.last
  d.delay=.07;d.life=.18;d.size=2.6*k;d.grow=1.1*k;d.rot+=.28;d.spin=1.4;d.step=24
  d.r=at.r2;d.g=at.g2;d.b=at.b2
  p.add()
  // Seul éclair du but : un cœur additif d'un dixième de seconde, derrière le ballon.
  // Sa taille suit le plafond de surface additive de la qualité, pour ne pas être écarté.
  if(ctx.feel.flash()){
    d=p.draft()
    const h=.6/Math.max(CAP,Math.abs(at.dx)),size=(ctx.budget.additive>=.15?1.35:.9)*Math.min(1,k)
    d.x=at.x+at.dx*h;d.y=at.y+at.dy*h;d.z=at.z+at.dz*h
    d.cell=HALO;d.blend=GLOW;d.size=size*.7;d.grow=size;d.life=.05;d.alpha=.95;d.fadeOut=.5
    d.r=1;d.g=.93;d.b=.72;d.priority=KEY
    p.add()
  }
})

/**
 * Onde du but. `power` = rang (0 la première, 3 celle du sacre).
 * Au rang 0, un anneau épais claque autour du ballon. Puis une couronne
 * d'arcs s'écarte dans le plan du but (normale le long de X), centrée sur
 * le ballon vu de la caméra de filet : de petites pièces, car un seul
 * grand anneau serait étiré et flou. Ce plan est derrière le fond de la
 * poche du filet, comme l'étoile : même quand le filet emmène le ballon
 * plus profond, l'onde reste derrière lui.
 */
effet('buts.onde',(ctx,at)=>{
  const sign=at.dx<0?-1:1,k=at.scale,rank=at.power,p=ctx.pool
  if(rank===0){
    const d=p.draft(),b=(RECUL-.04)/Math.max(CAP,Math.abs(at.dx))
    d.x=at.x+at.dx*b;d.y=at.y+at.dy*b;d.z=at.z+at.dz*b
    d.cell=ANNEAU;d.size=.9*k;d.grow=2*k;d.life=.16;d.step=24;d.fadeOut=.15;d.priority=KEY
    d.r=at.r;d.g=at.g;d.b=at.b
    p.add()
  }
  const b=(RECUL+.02+.02*rank)/Math.max(CAP,Math.abs(at.dx)),cx=at.x+at.dx*b,cy=at.y+at.dy*b,cz=at.z+at.dz*b
  const n=Math.max(6,ctx.n(rank===3?12:rank?8:10)),turn=rank*.31,late=rank===3?.2:.03+.09*rank
  for(let i=0;i<n;i++){
    // Dans le plan de normale (sign,0,0), build.ts prend t = (0,−sign,0) et s = −Z.
    const a=turn+i*TAU/n,c=Math.cos(a),sn=Math.sin(a)
    const y=-sign*c,z=-sn
    const d=p.draft(),r0=(.7+.12*rank)*k,speed=(5.2+.5*rank)*k
    d.x=cx;d.y=cy+y*r0;d.z=cz+z*r0
    d.vy=y*speed;d.vz=z*speed;d.drag=3.4
    d.mode=PLANE;d.ax=sign;d.ay=0;d.az=0;d.rot=a-Math.PI/2
    d.cell=ONDE;d.delay=late;d.size=(.66+.07*rank)*k;d.grow=d.size*1.35;d.life=.4+.04*rank;d.step=24;d.fadeOut=.18
    d.r=at.r;d.g=at.g;d.b=at.b;d.priority=rank===0&&i%2===0?KEY:NORMAL
    p.add()
  }
})

/** Gerbe : éclats qui partent en éventail derrière le filet, vers l'arrière, et retombent. */
effet('buts.gerbe',(ctx,at)=>{
  const p=ctx.pool,k=at.scale
  const n=ctx.n(10+2*at.power),b=RECUL/Math.max(CAP,Math.abs(at.dx))
  tire(1)
  const turn=TAU*R[0]
  plan(at)
  for(let i=0;i<n;i++){
    tire(6)
    // Direction : en couronne dans le plan de l'image, poussée vers le fond.
    const a=turn+(i-.3+.6*R[0])*TAU/n,c=Math.cos(a),sn=Math.sin(a)
    const x=v[0]*c+v[3]*sn,y=v[1]*c+v[4]*sn,z=v[2]*c+v[5]*sn
    const d=p.draft(),out=(5+4.5*R[1])*(.6+.4*k),deep=2+3*R[2],grain=i%3===2
    d.x=at.x+at.dx*b+x*.9*k;d.y=at.y+at.dy*b+y*.9*k;d.z=at.z+at.dz*b+z*.9*k
    d.vx=x*out+at.dx*deep;d.vy=y*out+at.dy*deep+1.5;d.vz=z*out+at.dz*deep
    d.gravity=-11;d.drag=3
    d.cell=grain?GRAIN:TRAIT_VITESSE;d.mode=grain?FACE:STRETCH;d.long=grain?1:2.2
    d.size=(grain?.3+.14*R[3]:.4+.16*R[3])*k;d.grow=d.size*.45;d.life=.34+.18*R[4];d.step=24;d.fadeOut=.15
    d.spin=grain?-9+18*R[5]:0
    if(i%3===0){d.r=CREME[0];d.g=CREME[1];d.b=CREME[2]}
    else if(i%3===1){d.r=at.r;d.g=at.g;d.b=at.b}
    else{d.r=at.r2;d.g=at.g2;d.b=at.b2}
    d.priority=i<4?KEY:NORMAL
    p.add()
  }
})

/** Couronne de rayons d'un but sur spéciale, à la couleur de la signature. */
effet('buts.rayons',(ctx,at)=>{
  const p=ctx.pool,k=at.scale,b=(RECUL+.2)/Math.max(CAP,Math.abs(at.dx)),sign=at.dx<0?-1:1
  const n=Math.max(6,ctx.n(12))
  tire(1)
  const turn=TAU*R[0]
  plan(at)
  for(let i=0;i<n;i++){
    const a=turn+i*TAU/n,c=Math.cos(a),s=Math.sin(a)
    const x=v[0]*c+v[3]*s,y=v[1]*c+v[4]*s,z=v[2]*c+v[5]*s
    const d=p.draft(),r0=(1.5+.2*(i%2))*k
    d.x=at.x+at.dx*b+x*r0;d.y=at.y+at.dy*b+y*r0;d.z=at.z+at.dz*b+z*r0
    d.mode=AXIS;d.ax=x;d.ay=y;d.az=z;d.cell=TRAIT_VITESSE;d.long=2.6+.6*(i%2)
    const speed=(3.2+1.2*(i%2))*k
    d.vx=x*speed;d.vy=y*speed;d.vz=z*speed;d.drag=6
    d.delay=.03+.012*(i%3);d.size=.62*k;d.grow=.16*k;d.life=.34+.04*(i%3);d.step=24;d.fadeOut=.12
    d.r=at.r;d.g=at.g;d.b=at.b;d.priority=i%2?NORMAL:KEY
    p.add()
  }
  // Quatre étoiles de signature qui s'attardent derrière le filet.
  const stars=ctx.n(4)
  for(let i=0;i<stars;i++){
    tire(5)
    const d=p.draft(),a=TAU*R[0],r=(.9+.7*R[1])*k,c=Math.cos(a),s=Math.sin(a)
    d.x=at.x+at.dx*b+(v[0]*c+v[3]*s)*r
    d.y=Math.max(.2,at.y+at.dy*b+v[4]*s*r)
    d.z=at.z+at.dz*b+(v[2]*c+v[5]*s)*r
    d.vx=sign*(.6+R[2]);d.vy=.4+R[3]
    d.cell=ETOILE;d.delay=.12+.06*i;d.size=.5*k;d.grow=.1;d.life=.5;d.step=12;d.spin=R[4]<.5?-3:3;d.fadeOut=.1
    d.r=at.r;d.g=at.g;d.b=at.b
    p.add()
  }
})

/** Ronde du motif du club (`id` = club), qui s'écarte autour de l'impact. */
effet('buts.motif',(ctx,at)=>{
  const p=ctx.pool,k=at.scale,b=(RECUL+.1)/Math.max(CAP,Math.abs(at.dx))
  const n=Math.max(5,ctx.n(8)),club=at.id>=0&&at.id<MOTIFS?at.id:0
  tire(1)
  const turn=TAU*R[0]
  plan(at)
  for(let i=0;i<n;i++){
    const a=turn+i*TAU/n,c=Math.cos(a),s=Math.sin(a)
    const x=v[0]*c+v[3]*s,y=v[1]*c+v[4]*s,z=v[2]*c+v[5]*s
    const d=p.draft(),r0=1.05*k
    d.x=at.x+at.dx*b+x*r0;d.y=at.y+at.dy*b+y*r0;d.z=at.z+at.dz*b+z*r0
    d.vx=x*2.9*k;d.vy=y*2.9*k;d.vz=z*2.9*k;d.drag=2.6
    d.cell=MOTIF+club;d.mode=FACE;d.delay=.06;d.size=.34*k;d.grow=.62*k;d.life=.92;d.step=12;d.fadeOut=.14
    d.rot=(i%2?.2:-.2)
    if(i%2){d.r=at.r;d.g=at.g;d.b=at.b}else{d.r=at.r2;d.g=at.g2;d.b=at.b2}
    d.priority=NORMAL
    p.add()
  }
})

/** Sacre du but décisif : étoiles d'or à cinq branches qui jaillissent en couronne derrière le filet et rebondissent. */
effet('buts.sacre',(ctx,at)=>{
  const p=ctx.pool,k=at.scale,b=RECUL/Math.max(CAP,Math.abs(at.dx))
  const n=ctx.n(9)
  tire(1)
  const turn=TAU*R[0]
  plan(at)
  for(let i=0;i<n;i++){
    tire(9)
    const a=turn+i*TAU/n,c=Math.cos(a),sn=Math.sin(a)
    const x=v[0]*c+v[3]*sn,y=v[1]*c+v[4]*sn,z=v[2]*c+v[5]*sn
    const d=p.draft(),out=2.5+3*R[0]
    d.x=at.x+at.dx*b+x*.8*k;d.y=Math.max(.2,at.y+at.dy*b+y*.8*k);d.z=at.z+at.dz*b+z*.8*k
    d.vx=x*out+at.dx*(.5+2*R[1]);d.vy=y*out+2.5+3*R[2];d.vz=z*out+at.dz*(.5+2*R[3])
    d.gravity=-12;d.drag=.9;d.floor=.12;d.bounce=.5
    d.cell=ETOILE5;d.delay=.1+.025*i;d.size=(.4+.16*R[4])*k;d.grow=d.size*.45;d.life=.85+.25*R[5];d.step=24
    d.rot=TAU*R[6];d.spin=(R[7]<.5?-1:1)*(4+5*R[8]);d.fadeOut=.12
    d.r=OR[0];d.g=OR[1];d.b=OR[2];d.priority=i<4?KEY:NORMAL
    p.add()
  }
})

const piece:At={x:0,y:0,z:0,dx:1,dy:0,dz:0,r:1,g:1,b:1,r2:1,g2:1,b2:1,power:0,scale:1,id:0}
/**
 * L'éclatement complet. `at` : position affichée du ballon, direction
 * caméra → ballon (dx du côté du fond de la cage), teinte du club (r,g,b),
 * teinte d'appoint (r2,g2,b2 : signature du buteur ou seconde teinte du club),
 * `power` = palier 0–3, `scale` = taille de la cage, `id` = club.
 */
effet('buts.eclat',(ctx,at)=>{
  const tier=at.power
  // Les pièces reçoivent leur propre brouillon : `at` peut être celui du moteur.
  piece.x=at.x;piece.y=at.y;piece.z=at.z;piece.dx=at.dx;piece.dy=at.dy;piece.dz=at.dz
  piece.r=at.r;piece.g=at.g;piece.b=at.b;piece.r2=at.r2;piece.g2=at.g2;piece.b2=at.b2
  piece.scale=at.scale*TAILLE[tier];piece.power=tier;piece.id=at.id
  const r=at.r,g=at.g,b=at.b,r2=at.r2,g2=at.g2,b2=at.b2
  ctx.play('buts.impact',piece)
  ctx.play('buts.gerbe',piece)
  piece.power=0
  ctx.play('buts.onde',piece)
  if(tier>=SPECIALE){
    piece.r=r2;piece.g=g2;piece.b=b2
    ctx.play('buts.rayons',piece)
  }
  if(tier>=EQUIPE){
    piece.power=1
    ctx.play('buts.onde',piece)
    piece.r=r;piece.g=g;piece.b=b
    ctx.play('buts.motif',piece)
  }
  if(tier>=DECISIF){
    piece.r=OR[0];piece.g=OR[1];piece.b=OR[2];piece.power=3
    ctx.play('buts.onde',piece)
    ctx.play('buts.sacre',piece)
  }
})
