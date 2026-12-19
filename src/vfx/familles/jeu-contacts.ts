// Palier 1 : frappe puissante, montants, arrêt, tacles, interception,
// duel, gestes techniques. Marqueur du palier : l'étoile d'impact,
// petite et tenue six images au plus. Rien ici n'ouvre de sillage à
// motif ni ne resserre le champ. Module pur.
import { FACE,AXIS,PLANE,KEY,NORMAL } from '../pool.ts'
import { glyph,cell,ENCRE,FOND,CLAIR } from '../atlas.ts'
import { ECLAT,TRAIT_VITESSE,ONDE,CROIX,LOSANGE,CHEVRON,ANNEAU_FIN,ANNEAU,GRAIN,inked,flat,poly,star } from '../formes.ts'
import { effet,type Ctx } from '../catalogue.ts'
import { CREME } from './jeu-teintes.ts'
import { seme } from './jeu-sol.ts'
import { cap } from './jeu-reperes.ts'
import { entre } from './jeu-hasard.ts'

type C=CanvasRenderingContext2D
const TAU=Math.PI*2
/**
 * Étoile d'impact du palier 1 : cinq branches charnues, lisible à
 * quinze pixels. L'étoile fine du vocabulaire commun disparaît à
 * l'échelle du terrain vu de dessus.
 */
export const IMPACT=cell('jeu-impact',c=>{
  star(c,5,.95,.46,.08);inked(c)
  star(c,5,.58,.26,.08);flat(c,CLAIR)
})
// Trait dessiné : encre large puis aplat, pour les gestes.
function trace(c:C,width=.28){
  c.strokeStyle=ENCRE;c.lineWidth=width+.17;c.stroke()
  c.strokeStyle=FOND;c.lineWidth=width;c.stroke()
}
function pointe(c:C,x:number,y:number,angle:number,size=.3){
  c.save();c.translate(x,y);c.rotate(angle)
  poly(c,[size,0,-size*.7,-size*.8,-size*.7,size*.8]);inked(c,CLAIR,.09)
  c.restore()
}
// Une forme par geste, lisible sans la couleur. Le joueur avance vers +x.
/** Crochet : la course se casse en équerre. */
export const CROCHET=glyph('jeu-crochet',c=>{
  c.beginPath();c.moveTo(-.8,.5);c.lineTo(.1,.5);c.quadraticCurveTo(.5,.5,.5,.1);c.lineTo(.5,-.3);trace(c)
  pointe(c,.5,-.56,-Math.PI/2)
})
/** Passement de jambes : deux arcs qui se croisent. */
export const PASSEMENT=glyph('jeu-passement',c=>{
  c.beginPath();c.arc(-.1,.62,.86,-2.3,-.6);trace(c,.24)
  c.beginPath();c.arc(-.1,-.62,.86,.6,2.3);trace(c,.24)
  pointe(c,.68,.02,0,.22)
})
/** Roulette : un tour presque complet. */
export const ROULETTE=glyph('jeu-roulette',c=>{
  c.beginPath();c.arc(0,0,.56,-.9,4.3);trace(c)
  pointe(c,.42,-.54,-.25,.3)
})
/** Petit pont : le ballon file entre deux appuis. */
export const PONT=glyph('jeu-pont',c=>{
  for(const y of [-.62,.62]){c.beginPath();c.ellipse(-.05,y,.34,.17,0,0,TAU);inked(c,undefined,.1)}
  c.beginPath();c.moveTo(-.8,0);c.lineTo(.3,0);trace(c,.22)
  pointe(c,.6,0,0,.27)
})
/** Feinte de frappe : un contour en pointillés, puis le vrai départ. */
export const FEINTE=glyph('jeu-feinte',c=>{
  c.setLineDash([.24,.2])
  c.beginPath();c.arc(-.2,0,.56,0,TAU);trace(c,.2)
  c.setLineDash([])
  c.beginPath();c.moveTo(-.2,0);c.lineTo(.4,0);trace(c,.22)
  pointe(c,.7,0,0,.25)
})
export const GESTES=[CROCHET,PASSEMENT,ROULETTE,PONT,FEINTE]

function etoile(ctx:Ctx,cell:number,x:number,y:number,z:number,from:number,to:number,life:number,delay=0){
  const d=ctx.pool.draft()
  d.cell=cell;d.mode=FACE;d.x=x;d.y=y;d.z=z;d.size=from;d.grow=to;d.life=life;d.delay=delay;d.step=24;d.fadeOut=.3
  d.rot=entre(-.5,.5);d.priority=KEY;d.r=CREME[0];d.g=CREME[1];d.b=CREME[2]
  ctx.pool.add()
}
/**
 * Étoile d'impact dessinée à plat sur le sol, tenue six images : les joueurs et le ballon
 * passent devant elle, ses branches dépassent autour de leurs pieds.
 * Une étoile dressée entre deux joueurs serait cachée par leurs corps.
 */
export function impact(ctx:Ctx,x:number,z:number,from:number,to:number,life:number,r:number,g:number,b:number){
  const rot=entre(0,TAU)
  // Deux étoiles : celle du club déborde sous la blanche et dit qui agit.
  for(let k=0;k<2;k++){
    const d=ctx.pool.draft(),s=k?1:1.3
    d.cell=IMPACT;d.mode=PLANE;d.x=x;d.y=k?.052:.046;d.z=z;d.size=from*s;d.grow=Math.min(1.8,to*s);d.life=life;d.step=24;d.fadeOut=.3
    d.rot=rot+(k?0:.63);d.priority=KEY
    // Dessous, la teinte du club assombrie : l'étoile claire ressort même sur un sol pâle.
    if(k){d.r=CREME[0];d.g=CREME[1];d.b=CREME[2]}else{d.r=r*.42;d.g=g*.42;d.b=b*.42}
    ctx.pool.add()
  }
}
/** Trait de vitesse couché le long de (ux,uy,uz) : `long` mètres, il rétrécit au lieu de fondre. */
function trait(ctx:Ctx,x:number,y:number,z:number,ux:number,uy:number,uz:number,long:number,life:number,delay:number,
  r:number,g:number,b:number){
  const d=ctx.pool.draft()
  d.cell=TRAIT_VITESSE;d.mode=AXIS;d.ax=ux;d.ay=uy;d.az=uz;d.x=x;d.y=y;d.z=z
  d.size=.5;d.grow=.18;d.long=long/.5;d.life=life;d.delay=delay;d.step=24;d.fadeOut=.3;d.priority=NORMAL
  d.r=r;d.g=g;d.b=b
  ctx.pool.add()
}
/** Arc de choc à plat, à la hauteur y, dos tourné vers (ux,uz), qui s'éloigne. */
function arc(ctx:Ctx,x:number,y:number,z:number,ux:number,uz:number,size:number,life:number,delay:number,speed:number,
  r:number,g:number,b:number){
  const d=ctx.pool.draft()
  d.cell=ONDE;d.mode=PLANE;d.x=x;d.y=y;d.z=z;d.rot=Math.atan2(-ux,-uz);d.vx=ux*speed;d.vz=uz*speed;d.drag=3
  d.size=size*.6;d.grow=size;d.life=life;d.delay=delay;d.step=24;d.fadeOut=.3;d.priority=NORMAL
  d.r=r;d.g=g;d.b=b
  ctx.pool.add()
}
/** Petits éclats qui volent : `cell` au choix, vers (ux,uz) dans un cône. */
function eclats(ctx:Ctx,cell:number,n:number,x:number,y:number,z:number,ux:number,uz:number,speed:number,up:number,size:number,
  r:number,g:number,b:number){
  for(let i=0;i<n;i++){
    const a=entre(-1.1,1.1),c=Math.cos(a),s=Math.sin(a),v=speed*entre(.6,1.2)
    const d=ctx.pool.draft()
    d.cell=cell;d.mode=FACE;d.x=x;d.y=y;d.z=z;d.vx=(ux*c-uz*s)*v;d.vz=(ux*s+uz*c)*v;d.vy=up*entre(.4,1.2)
    d.gravity=-11;d.drag=1.5;d.size=size;d.grow=size*.5;d.life=entre(.24,.32);d.step=24;d.fadeOut=.2
    d.rot=entre(0,TAU);d.spin=entre(-10,10);d.priority=NORMAL;d.r=r;d.g=g;d.b=b
    ctx.pool.add()
  }
}

/**
 * Frappe puissante ordinaire. `at` : le ballon au départ, `dx,dy,dz` sa
 * direction, teintes du club, `id` le sol. Étoile au pied, deux traits
 * de vitesse de part et d'autre de la course, deux éclats du sol. Le
 * sillage court (FILET) est nourri par la famille pendant 0,15 s.
 */
effet('jeu.frappe',(ctx,at)=>{
  const bx=at.x-at.dx*.34,bz=at.z-at.dz*.34
  impact(ctx,bx,bz,.7,1.38,.12,at.r,at.g,at.b)
  // Les traits naissent là où le ballon vient de passer, jamais devant lui.
  const px=-at.dz,pz=at.dx
  for(let k=-1;k<=1;k+=2)
    trait(ctx,at.x+at.dx*.7+px*.34*k,Math.max(.12,at.y+at.dy*.7),at.z+at.dz*.7+pz*.34*k,at.dx,at.dy,at.dz,1.6,.22,.04,at.r,at.g,at.b)
  seme(ctx,at.id,bx,bz,-at.dx,-at.dz,ctx.n(3),1.3,NORMAL)
  ctx.feel.shake('light')
})
/** Poteau : éclat blanc cassé sur le montant, une onde de choc vers le terrain, éclats de peinture. `dx` : vers le terrain. */
effet('jeu.poteau',(ctx,at)=>{
  const y=Math.max(.2,at.y)
  // `at.x,at.z` : le montant. L'étoile se décale du côté opposé au ballon
  // (`dy` : écart en z du ballon au montant) et vers l'arrière de la cage.
  const side=at.dy>=0?1:-1
  etoile(ctx,ECLAT,at.x-at.dx*.18,y+.2,at.z+side*.42,.5,1.15,.12)
  arc(ctx,at.x+at.dx*.6,y,at.z,at.dx,0,.9,.22,0,1.2,CREME[0],CREME[1],CREME[2])
  arc(ctx,at.x+at.dx*.6,y,at.z,at.dx,0,1.2,.26,.05,2,CREME[0],CREME[1],CREME[2])
  eclats(ctx,GRAIN,ctx.n(5),at.x+at.dx*.2,y,at.z,at.dx,0,4.5,2.2,.36,CREME[0],CREME[1],CREME[2])
  ctx.feel.stop('light');ctx.feel.shake('light')
})
/** Transversale : même éclat, la barre sonne de part et d'autre du choc (deux traits le long d'elle), éclats qui tombent. */
effet('jeu.barre',(ctx,at)=>{
  // Au-dessus de la barre, côté opposé au ballon qui retombe dessous (`dz` : hauteur de la barre moins celle du ballon).
  etoile(ctx,ECLAT,at.x-at.dx*.18,at.y+(at.dz>=0?.44:-.44),at.z,.5,1.15,.12)
  for(let s=-1;s<=1;s+=2)trait(ctx,at.x+at.dx*.16,at.y+.12,at.z+s*1.15,0,0,1,1.1,.24,.03,CREME[0],CREME[1],CREME[2])
  eclats(ctx,GRAIN,ctx.n(5),at.x+at.dx*.2,at.y,at.z,at.dx,0,2.4,-.6,.36,CREME[0],CREME[1],CREME[2])
  ctx.feel.stop('light');ctx.feel.shake('light')
})
/**
 * Arrêt du gardien en jeu : un anneau fin se referme autour du ballon
 * (la prise), petit éclat devant les gants, losanges au club. `dx` : vers le terrain.
 */
effet('jeu.arret',(ctx,at)=>{
  const y=Math.max(.3,at.y)
  const d=ctx.pool.draft()
  // Rayon toujours au-dessus de 0,5 m : l'anneau entoure le ballon sans le couvrir.
  d.cell=ANNEAU_FIN;d.mode=FACE;d.x=at.x;d.y=y;d.z=at.z;d.size=1.2;d.grow=1.02;d.life=.24;d.step=24;d.fadeOut=.3;d.priority=KEY
  d.r=at.r;d.g=at.g;d.b=at.b
  ctx.pool.add()
  etoile(ctx,ECLAT,at.x+at.dx*.7,y,at.z,.5,1.15,.12)
  eclats(ctx,LOSANGE,ctx.n(5),at.x+at.dx*.5,y,at.z,at.dx,0,3.6,2.4,.4,at.r2,at.g2,at.b2)
  ctx.feel.stop('light')
})
/** Tacle debout réussi : étoile au sol sous le ballon, gerbe du sol vers le porteur. `dx,dz` : du tacleur vers le porteur. */
effet('jeu.tacle',(ctx,at)=>{
  // À côté du contact : sous les deux corps, l'étoile ne se voyait pas et couvrait le ballon.
  impact(ctx,at.x-at.dz*.75,at.z+at.dx*.75,.6,1.3,.12,at.r,at.g,at.b)
  seme(ctx,at.id,at.x+at.dx*.3,at.z+at.dz*.3,at.dx,at.dz,ctx.n(6),1.7,NORMAL)
  ctx.feel.shake('light')
})
/** Tacle glissé : la gerbe du sol part dans le sens de la glissade, étoile au contact. */
effet('jeu.tacle-glisse',(ctx,at)=>{
  impact(ctx,at.x-at.dz*.75,at.z+at.dx*.75,.6,1.3,.12,at.r,at.g,at.b)
  // La gerbe part devant le ballon et retombe à deux mètres : elle sort de sous les joueurs.
  seme(ctx,at.id,at.x+at.dx*.35,at.z+at.dz*.35,at.dx,at.dz,ctx.n(12),3,NORMAL)
  trait(ctx,at.x-at.dx*.9,.14,at.z-at.dz*.9,at.dx,0,at.dz,1.15,.2,0,at.r,at.g,at.b)
  ctx.feel.shake('light')
})
/** Interception : anneau au sol sous celui qui coupe, deux chevrons qui se referment sur la ligne de passe. `dx,dz` : la passe. */
effet('jeu.interception',(ctx,at)=>{
  const d=ctx.pool.draft()
  d.cell=ANNEAU;d.mode=PLANE;d.x=at.x;d.y=.04;d.z=at.z;d.size=.7;d.grow=1.2;d.life=.28;d.step=24;d.fadeOut=.3;d.priority=KEY
  d.r=at.r;d.g=at.g;d.b=at.b
  ctx.pool.add()
  const px=-at.dz,pz=at.dx
  for(let s=-1;s<=1;s+=2){
    const e=ctx.pool.draft()
    e.cell=CHEVRON;e.mode=PLANE;e.x=at.x+px*1.25*s;e.y=.05;e.z=at.z+pz*1.25*s;e.vx=-px*3*s;e.vz=-pz*3*s;e.drag=7
    e.rot=cap(-px*s,-pz*s);e.size=.7;e.grow=.5;e.life=.26;e.step=24;e.fadeOut=.25;e.priority=NORMAL
    e.r=CREME[0];e.g=CREME[1];e.b=CREME[2]
    ctx.pool.add()
  }
  impact(ctx,at.x,at.z,.3,.7,.1,at.r,at.g,at.b)
})
/** Duel gagné ou frappe contrée : petite étoile et deux arcs dos à dos. */
effet('jeu.duel',(ctx,at)=>{
  impact(ctx,at.x,at.z,.34,.8,.1,at.r,at.g,at.b)
  arc(ctx,at.x+at.dx*.2,.3,at.z+at.dz*.2,at.dx,at.dz,.82,.2,0,1.6,at.r,at.g,at.b)
  arc(ctx,at.x-at.dx*.2,.3,at.z-at.dz*.2,-at.dx,-at.dz,.82,.2,0,1.6,CREME[0],CREME[1],CREME[2])
})
/**
 * Geste technique qui passe un adversaire : la forme du geste, à plat
 * près des pieds, 0,26 s. `id` : rang du geste dans `skills`, `dx,dz` :
 * sens de course, `power` : côté (-1 ou 1), qui retourne le dessin.
 */
effet('jeu.geste',(ctx,at)=>{
  const px=-at.dz,pz=at.dx,side=at.power<0?-1:1
  const d=ctx.pool.draft()
  d.cell=GESTES[at.id]??CROCHET;d.mode=PLANE;d.x=at.x+at.dx*.5+px*.75*side;d.y=.05;d.z=at.z+at.dz*.5+pz*.75*side
  // La rotation couche le dessin le long de la course ; le côté le retourne.
  d.rot=cap(at.dx,at.dz)+(side<0?Math.PI:0);d.long=side<0?-1:1
  d.size=.9;d.grow=1.6;d.life=.28;d.step=24;d.fadeOut=.25;d.priority=KEY;d.r=at.r;d.g=at.g;d.b=at.b
  ctx.pool.add()
  eclats(ctx,CROIX,ctx.n(2),d.x,.2,d.z,at.dx,at.dz,2.4,1.6,.28,CREME[0],CREME[1],CREME[2])
})
/** Esquive d'un tacle : un arc au sol derrière le joueur et deux traits. */
effet('jeu.esquive',(ctx,at)=>{
  arc(ctx,at.x-at.dx*.5,.05,at.z-at.dz*.5,-at.dx,-at.dz,.9,.22,0,.8,at.r,at.g,at.b)
  const px=-at.dz,pz=at.dx
  trait(ctx,at.x+px*.34-at.dx*.3,.2,at.z+pz*.34-at.dz*.3,at.dx,0,at.dz,.9,.18,0,CREME[0],CREME[1],CREME[2])
  trait(ctx,at.x-px*.34-at.dx*.3,.2,at.z-pz*.34-at.dz*.3,at.dx,0,at.dz,.9,.18,.02,CREME[0],CREME[1],CREME[2])
})
/** Ballon récupéré sans duel : deux éclats du sol, rien d'autre (palier 0). */
effet('jeu.recuperation',(ctx,at)=>seme(ctx,at.id,at.x,at.z,at.dx,at.dz,ctx.n(2),.9,NORMAL))
