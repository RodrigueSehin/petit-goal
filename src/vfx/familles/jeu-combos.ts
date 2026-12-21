// Paliers 2 et 4 : réussite des quatre petits combos, et mise en scène
// des onze combos d'équipe (marques sous les trois joueurs, sillage du
// ballon au motif du club, relais, frappe finale). Module pur.
import { FACE,PLANE,KEY,NORMAL } from '../pool.ts'
import { strip,ENCRE,FOND,CLAIR } from '../atlas.ts'
import { ANNEAU,ANNEAU_FIN,CHEVRON,LOSANGE,ECLAIR,ONDE,TRAIT_VITESSE,BOUFFEE,GOUTTE,CONFETTI,PETALE,ECLAT,CROIX,
  BANDE,VAGUES,RAILS,CHEVRONS,ZIGZAG,inked,flat,poly,cloud } from '../formes.ts'
import { effet,type Ctx } from '../catalogue.ts'
import type { Ribbon } from '../ribbons.ts'
import { teintes } from './jeu-teintes.ts'
import { techniqueClub } from '../../squads.ts'
import { seme } from './jeu-sol.ts'
import { plat,cap } from './jeu-reperes.ts'
import { T,rang,entre } from './jeu-hasard.ts'
import { impact } from './jeu-contacts.ts'
import { MOTIF } from './buts-formes.ts'

const TAU=Math.PI*2
// Cinq motifs de ruban manquaient au vocabulaire commun. Le sillage avance vers la droite.
/** Éclair : un éclair plein par période (le Zigzag de Tokyo, lui, est un trait continu). */
const R_ECLAIR=strip('jeu-eclair',c=>{
  poly(c,[-.92,-.5,-.05,-.62,-.3,-.04,.92,-.3,.1,.74,.26,.14,-.6,.44]);inked(c)
  poly(c,[-.6,-.34,-.3,-.4,-.5,.1,.4,-.1,-.3,.26]);flat(c,CLAIR)
})
/** Ondes : deux arcs de choc en travers de la course. */
const R_ONDES=strip('jeu-ondes',c=>{
  for(const x of [-.5,.5]){
    c.beginPath();c.arc(x-.55,0,.7,-1.05,1.05)
    c.strokeStyle=ENCRE;c.lineWidth=.38;c.stroke();c.strokeStyle=FOND;c.lineWidth=.22;c.stroke()
    c.beginPath();c.arc(x-.55,0,.7,-.8,-.1);c.strokeStyle=CLAIR;c.lineWidth=.07;c.stroke()
  }
})
/** Sillage : une lame d'eau au centre, deux filets d'écume sur les bords. */
const R_SILLAGE=strip('jeu-sillage',c=>{
  c.beginPath();c.moveTo(-.95,0);c.quadraticCurveTo(.2,-.36,.95,0);c.quadraticCurveTo(.2,.36,-.95,0);c.closePath();inked(c)
  c.beginPath();c.moveTo(-.4,-.02);c.quadraticCurveTo(.3,-.16,.8,0);c.quadraticCurveTo(.3,.02,-.4,-.02);flat(c,CLAIR)
  for(const y of [-.68,.68]){
    c.beginPath();c.moveTo(-.5,y);c.lineTo(.4,y)
    c.strokeStyle=ENCRE;c.lineWidth=.24;c.stroke();c.strokeStyle=FOND;c.lineWidth=.1;c.stroke()
  }
})
/** Brume : une bande de lobes de nuage, sans bord droit. */
const R_BRUME=strip('jeu-brume',c=>{
  const b=[-1,.12,.44,-.5,-.12,.48,0,.14,.46,.5,-.1,.48,1,.12,.44]
  cloud(c,b)
  for(let i=0;i<b.length;i+=3){c.beginPath();c.ellipse(b[i]-.12,b[i+1]-.2,.16,.08,-.4,0,TAU);flat(c,CLAIR)}
})
/** Soleil : un disque et ses huit rayons par période. */
const R_SOLEIL=strip('jeu-soleil',c=>{
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    c.beginPath();c.moveTo(.5*Math.cos(a),.5*Math.sin(a));c.lineTo(.82*Math.cos(a),.82*Math.sin(a))
    c.strokeStyle=ENCRE;c.lineWidth=.26;c.stroke();c.strokeStyle=FOND;c.lineWidth=.12;c.stroke()
  }
  c.beginPath();c.arc(0,0,.36,0,TAU);inked(c)
  c.beginPath();c.ellipse(-.1,-.12,.14,.08,-.5,0,TAU);flat(c,CLAIR)
})

// Par club, dans l'ordre de `plays` : Éclair, Ondes, Sillage, Brume, Vague,
// Rails, Ruban, Soleil, Spirale, Chevrons, Zigzag.
/** Motif du ruban. */
export const RUBANS=[R_ECLAIR,R_ONDES,R_SILLAGE,R_BRUME,VAGUES,RAILS,BANDE,R_SOLEIL,BANDE,CHEVRONS,ZIGZAG]
/** Forme semée dans le sillage et posée autour des joueurs. */
export const MOTIFS=[ECLAIR,ONDE,TRAIT_VITESSE,BOUFFEE,GOUTTE,CONFETTI,PETALE,ECLAT,ANNEAU,CHEVRON,CROIX]
// largeur, période, ondulation, élévation (spirale), avance par point, vitesse de l'ondulation,
// nombre de formes autour du joueur, vitesse de la ronde (0 : elle respire au lieu de tourner).
const N=8
const REGLES=new Float32Array([
  .5,3,0,0,.8,0,3,2.2,
  .5,3,0,0,.8,0,4,0,
  .42,4,0,0,.8,0,2,1.2,
  .56,4,.05,0,.6,2,3,.6,
  .5,4,.14,0,.7,5,3,1.5,
  .46,4,0,0,.8,0,4,0,
  .4,4,.24,0,.5,4,2,-1.8,
  .5,3,0,0,.8,0,6,.9,
  .22,4,.3,.3,.85,9,5,3.2,
  .5,3,0,0,.8,0,3,2.2,
  .46,2,.06,0,.9,0,4,-2.6
])
export const CLUBS=REGLES.length/N

/** Ouvre (ou reprend) le ruban du combo d'équipe et le règle au motif du club. */
export function ruban(ctx:Ctx,key:number,club:number):Ribbon|null{
  const r=ctx.ribbons.open(key)
  if(!r)return null
  const style=techniqueClub(club)
  const o=style*N,t=club*6,b=ctx.m.ball,speed=Math.sqrt(b.vx*b.vx+b.vy*b.vy+b.vz*b.vz)
  r.cell=RUBANS[style];r.width=REGLES[o];r.period=REGLES[o+1];r.wave=REGLES[o+2];r.lift=REGLES[o+3];r.pitch=REGLES[o+4];r.swirl=REGLES[o+5]
  r.r=teintes[t];r.g=teintes[t+1];r.b=teintes[t+2];r.alpha=1
  // Trois mètres au plus derrière le ballon, quelle que soit sa vitesse.
  r.spacing=.2;r.life=Math.max(.12,Math.min(.34,3/Math.max(1,speed)));r.tail=.7;r.nose=.18
  return r
}
/** Une forme du club lâchée dans le sillage, derrière le ballon. Tout est lu dans le match : aucun flottant en argument. */
export function semis(ctx:Ctx,club:number){
  const b=ctx.m.ball,speed=Math.sqrt(b.vx*b.vx+b.vy*b.vy+b.vz*b.vz)
  if(speed<1)return
  const ux=b.vx/speed,uy=b.vy/speed,uz=b.vz/speed
  const side=T[rang()]*2-1,t=club*6+(T[rang()]<.5?0:3)
  const d=ctx.pool.draft()
  d.cell=MOTIFS[techniqueClub(club)];d.mode=FACE;d.x=b.x-ux*.8-uz*side*.3;d.y=Math.max(.16,b.y-uy*.8);d.z=b.z-uz*.8+ux*side*.3
  d.vx=-ux*1.4-uz*side*1.3;d.vz=-uz*1.4+ux*side*1.3;d.vy=.2+.7*T[rang()];d.drag=3
  d.size=.36;d.grow=.12;d.life=.32;d.step=24;d.fadeOut=.2;d.rot=T[rang()]*TAU;d.spin=T[rang()]*10-5;d.priority=NORMAL
  d.r=teintes[t];d.g=teintes[t+1];d.b=teintes[t+2]
  ctx.pool.add()
}
/**
 * Marques au sol sous les trois joueurs du combo, à chaque image :
 * un anneau chacun, et la ronde du motif du club autour de celui qui
 * doit jouer le prochain ballon.
 */
export function marques(ctx:Ctx){
  const m=ctx.m,r=m.rush
  if(!r||r.club<0||r.club>=CLUBS)return
  const o=r.club*N,t=(m.techniques?.[r.source]?.club??r.club)*6,time=ctx.time
  for(let i=0;i<3;i++){
    const p=m.players[i===0?r.source:i===1?r.relay:r.finisher]
    if(!p)continue
    const vif=r.stage===0?i===1:i===2
    const c=vif?t:t+3
    let d=plat(ctx,ANNEAU_FIN)
    d.x=p.x;d.z=p.z;d.size=d.grow=vif?1.6:1.2;d.alpha=vif?.95:.62;d.r=teintes[c];d.g=teintes[c+1];d.b=teintes[c+2]
    ctx.pool.add()
    if(!vif)continue
    const count=Math.max(2,ctx.n(REGLES[o+6])),turn=REGLES[o+7]
    const radius=turn?.86:.86+.14*Math.sin(time*7)
    for(let k=0;k<count;k++){
      const a=k*TAU/count+time*turn,ux=Math.cos(a),uz=Math.sin(a)
      // La forme regarde vers l'extérieur : rayons du Soleil, pointes des Chevrons.
      d=plat(ctx,MOTIFS[r.club])
      d.x=p.x+ux*radius;d.y=.045;d.z=p.z+uz*radius;d.size=d.grow=.4;d.rot=Math.atan2(-uz,ux);d.alpha=.95
      d.r=teintes[t];d.g=teintes[t+1];d.b=teintes[t+2]
      ctx.pool.add()
    }
  }
}

function anneau(ctx:Ctx,x:number,z:number,from:number,to:number,life:number,delay:number,r:number,g:number,b:number){
  const d=ctx.pool.draft()
  d.cell=ANNEAU;d.mode=PLANE;d.x=x;d.y=.04;d.z=z;d.size=from;d.grow=to;d.life=life;d.delay=delay;d.step=24;d.fadeOut=.3;d.priority=KEY
  d.r=r;d.g=g;d.b=b
  ctx.pool.add()
}
/** Gerbe de formes du club, vers (ux,uz) dans un cône d'ouverture `spread` (radians). */
function gerbe(ctx:Ctx,club:number,n:number,x:number,y:number,z:number,ux:number,uz:number,spread:number,speed:number,size:number,life:number){
  for(let i=0;i<n;i++){
    const a=spread>=3?i*TAU/n+entre(-.2,.2):entre(-spread,spread)
    const c=Math.cos(a),s=Math.sin(a),v=speed*entre(.7,1.15),t=club*6+(i%2?3:0)
    const dx=ux*c-uz*s,dz=ux*s+uz*c
    const d=ctx.pool.draft()
    d.cell=MOTIFS[techniqueClub(club)];d.mode=PLANE;d.x=x+dx*.4;d.y=Math.max(.06,y);d.z=z+dz*.4;d.vx=dx*v;d.vz=dz*v;d.drag=4
    d.rot=cap(dx,dz);d.size=size;d.grow=size*.4;d.life=life*entre(.8,1);d.step=24;d.fadeOut=.25;d.priority=NORMAL
    d.r=teintes[t];d.g=teintes[t+1];d.b=teintes[t+2]
    ctx.pool.add()
  }
}

/**
 * Petit combo réussi. `at` : le ballon à la frappe, `dx,dz` sa course,
 * teintes du club, `id` : 0 une-deux, 1 passe et frappe, 2 profondeur,
 * 3 talonnade. Un anneau au sol, les chevrons du combo, cinq losanges.
 */
effet('jeu.combo',(ctx,at)=>{
  const bx=at.x-at.dx*.3,bz=at.z-at.dz*.3
  anneau(ctx,bx,bz,.8,2,.42,0,at.r,at.g,at.b)
  // Les trois autres combos finissent par une frappe puissante, qui pose déjà son étoile.
  if(at.id===0)impact(ctx,bx,bz,.3,.72,.1,at.r2,at.g2,at.b2)
  // Les chevrons partent devant, à plat : deux en file pour l'une-deux, un seul
  // pour la frappe directe, trois pour la profondeur, deux en éventail pour la talonnade.
  const kind=at.id,count=kind===1?1:kind===2?3:2,px=-at.dz,pz=at.dx
  for(let k=0;k<count;k++){
    const fan=kind===3?(k?.5:-.5):0,c=Math.cos(fan),s=Math.sin(fan)
    const ux=at.dx*c-at.dz*s,uz=at.dx*s+at.dz*c
    const along=kind===3?1.2:1.05+.6*k,side=kind===3?(k?.4:-.4):0
    const d=ctx.pool.draft()
    d.cell=CHEVRON;d.mode=PLANE;d.x=at.x+at.dx*along+px*side;d.y=.05;d.z=at.z+at.dz*along+pz*side;d.vx=ux*2.2;d.vz=uz*2.2;d.drag=5
    d.rot=cap(ux,uz);d.size=kind===1?.6:.5;d.grow=kind===1?.9:.74;d.life=.3;d.delay=.04*k;d.step=24;d.fadeOut=.3;d.priority=NORMAL
    d.r=at.r;d.g=at.g;d.b=at.b
    ctx.pool.add()
  }
  const n=ctx.n(5)
  for(let i=0;i<n;i++){
    const a=i*TAU/n+entre(-.3,.3),v=entre(2.4,3.6)
    const d=ctx.pool.draft()
    d.cell=LOSANGE;d.mode=FACE;d.x=bx;d.y=.25;d.z=bz;d.vx=Math.cos(a)*v;d.vz=Math.sin(a)*v;d.vy=entre(1.5,2.6);d.gravity=-9;d.drag=2
    d.size=.34;d.grow=.14;d.life=.42;d.step=24;d.fadeOut=.2;d.rot=entre(0,TAU);d.spin=entre(-8,8);d.priority=NORMAL
    d.r=at.r2;d.g=at.g2;d.b=at.b2
    ctx.pool.add()
  }
  ctx.feel.punch('light')
})
/** Marque d'un des trois joueurs au départ du combo d'équipe. `scale` : diamètre final, `power` : retard. */
effet('jeu.equipe.marque',(ctx,at)=>{
  anneau(ctx,at.x,at.z,.6,at.scale,.5,at.power,at.r,at.g,at.b)
  // Le motif du club, posé au sol au centre : sans lui, l'anneau ressemblait à celui du receveur.
  const d=ctx.pool.draft()
  d.cell=MOTIF+techniqueClub(at.id);d.mode=PLANE;d.x=at.x;d.y=.05;d.z=at.z;d.size=.5;d.grow=Math.min(1.4,at.scale*.6);d.life=.55;d.delay=at.power
  d.step=12;d.fadeOut=.15;d.priority=KEY;d.r=at.r2;d.g=at.g2;d.b=at.b2
  ctx.pool.add()
})
/** Départ du combo d'équipe, sous le premier joueur : ronde du motif du club, éclats du sol, resserrement fort. `id` : club, `scale` : sol. */
effet('jeu.equipe.depart',(ctx,at)=>{
  gerbe(ctx,at.id,ctx.n(6),at.x,.06,at.z,1,0,3.2,4.2,.52,.5)
  seme(ctx,at.scale,at.x,at.z,at.dx,at.dz,ctx.n(6),1.6,NORMAL)
  ctx.feel.punch('strong')
})
/** Relais du combo d'équipe : anneau sous le relayeur et gerbe du motif vers le troisième joueur. */
effet('jeu.equipe.relais',(ctx,at)=>{
  const t=at.id*6
  anneau(ctx,at.x,at.z,.5,1.9,.4,0,teintes[t],teintes[t+1],teintes[t+2])
  const d=ctx.pool.draft()
  d.cell=MOTIF+techniqueClub(at.id);d.mode=PLANE;d.x=at.x;d.y=.05;d.z=at.z;d.size=.5;d.grow=1.3;d.life=.4;d.step=12;d.fadeOut=.15;d.priority=KEY
  d.r=teintes[t+3];d.g=teintes[t+4];d.b=teintes[t+5]
  ctx.pool.add()
  gerbe(ctx,at.id,ctx.n(5),at.x,.06,at.z,at.dx,at.dz,.7,5,.46,.4)
})
/** Frappe finale du combo d'équipe : grand anneau au sol, étoile, gerbe du motif dans l'axe du tir. */
effet('jeu.equipe.frappe',(ctx,at)=>{
  const t=at.id*6,bx=at.x-at.dx*.4,bz=at.z-at.dz*.4
  // Un seul grand anneau qui se referme vite : empilés, ils cachaient les jambes du tireur.
  anneau(ctx,bx,bz,3,1.2,.3,0,teintes[t],teintes[t+1],teintes[t+2])
  impact(ctx,bx,bz,.5,.92,.1,teintes[t+3],teintes[t+4],teintes[t+5])
  // Peu de formes et brèves : la gerbe barrait les jambes du tireur.
  gerbe(ctx,at.id,ctx.n(4),bx-at.dx*.5,.06,bz-at.dz*.5,-at.dx,-at.dz,.9,5.5,.5,.3)
  ctx.feel.shake('light')
})
