// Repères de jeu posés au sol : anneau du receveur, flèche de une-deux,
// lien des petits combos, visée de touche, ballon sorti, engagement,
// coup de sifflet final. Ce sont des décalcomanies dans le plan du
// terrain : un joueur placé devant les cache. Module pur.
import { PLANE,KEY,NORMAL } from '../pool.ts'
import { glyph,CLAIR } from '../atlas.ts'
import { ANNEAU_FIN,CHEVRON,DISQUE,ONDE,inked,flat } from '../formes.ts'
import { effet,type Ctx } from '../catalogue.ts'
import { CREME,teintes,rangDuClub,FIXES,F_OR,F_PALE,F_TOUCHE } from './jeu-teintes.ts'
import { seme } from './jeu-sol.ts'

const TAU=Math.PI*2
/** Tiret de la visée de touche. */
export const TIRET=glyph('jeu-tiret',c=>{
  c.beginPath();c.roundRect(-.82,-.26,1.64,.52,.24);inked(c,undefined,.12)
  c.beginPath();c.roundRect(-.6,-.14,.9,.14,.07);flat(c,CLAIR)
})
/**
 * Prépare une forme à plat pour une seule image (dessin immédiat) : elle
 * suit un joueur sans garder d'état. L'appelant règle place, taille et
 * teinte sur le brouillon rendu, puis `ctx.pool.add()`. Aucun flottant
 * ne passe en argument : ce code tourne à chaque image. À n'appeler que
 * si le temps avance (`ctx.dt>0`), sinon les formes s'empileraient.
 */
export function plat(ctx:Ctx,cell:number){
  const d=ctx.pool.draft()
  d.cell=cell;d.mode=PLANE;d.y=.04;d.life=ctx.dt*1.5;d.fadeOut=0;d.priority=KEY
  return d
}
/** Angle qui couche l'axe d'une forme à plat le long de (dx,dz). */
export const cap=(dx:number,dz:number)=>Math.atan2(-dz,dx)

type Point={x:number;z:number}
/**
 * Suite de formes en marche du joueur a au joueur b, à plat, teinte
 * prise en `o` dans `table`. `genre` : 0 lien, 1 lien armé, 2 visée de
 * touche. Rend le nombre de formes posées.
 */
export function file(ctx:Ctx,cell:number,a:Point,b:Point,table:Float32Array,o:number,genre:number){
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.sqrt(dx*dx+dz*dz)
  const marge=genre===2?.6:.72,size=genre===2?.46:genre===1?.32:.26
  // À qualité réduite, le pas s'allonge : le lien reste entier avec moins de formes.
  const step=(genre===2?.7:.78)/ctx.budget.density,room=len-marge*2
  if(room<step)return 0
  const ux=dx/len,uz=dz/len,rot=Math.atan2(-uz,ux)
  const phase=(ctx.time*1.7)%1
  const count=Math.min(12,Math.floor(room/step)+1)
  let posed=0
  for(let i=0;i<count;i++){
    const at=(i+phase)*step
    if(at>room)break
    // La première et la dernière forme entrent et sortent en douceur.
    const edge=Math.min(1,at/step,(room-at)/step*2+.25)
    const d=plat(ctx,cell)
    d.x=a.x+ux*(marge+at);d.z=a.z+uz*(marge+at);d.size=d.grow=size;d.rot=rot;d.alpha=.92*Math.max(.2,edge)
    d.r=table[o];d.g=table[o+1];d.b=table[o+2]
    ctx.pool.add()
    posed++
  }
  return posed
}

/** Anneau du receveur : un anneau fixe aux pieds, un second qui se referme avec le ballon. */
export function receveur(ctx:Ctx){
  const m=ctx.m,link=m.link
  if(!link||m.rush||m.receiver<0)return
  const q=m.players[m.receiver]
  if(!q)return
  const ball=m.ball,dx=ball.x-q.x,dz=ball.z-q.z
  const part=1-Math.min(1,Math.sqrt(dx*dx+dz*dz)/Math.max(1,link.length))
  const c=link.queued?F_OR:F_PALE
  let d=plat(ctx,ANNEAU_FIN)
  d.x=q.x;d.z=q.z;d.size=d.grow=1.05;d.alpha=.95;d.r=FIXES[c];d.g=FIXES[c+1];d.b=FIXES[c+2]
  ctx.pool.add()
  if(part<.96){
    d=plat(ctx,ANNEAU_FIN)
    d.x=q.x;d.y=.042;d.z=q.z;d.size=d.grow=1.05+.85*(1-part);d.alpha=.28+.5*part;d.r=FIXES[c];d.g=FIXES[c+1];d.b=FIXES[c+2]
    ctx.pool.add()
  }
  if(link.kind==='return'&&!link.returning){
    // Trois chevrons devant celui qui attend le retour, vers le but adverse.
    const runner=m.players[link.source],dir=runner.team?-1:1
    for(let k=0;k<3;k++){
      d=plat(ctx,CHEVRON)
      d.x=runner.x+dir*(1.05+.62*k);d.y=.045;d.z=runner.z;d.size=d.grow=.5;d.rot=dir>0?0:Math.PI
      d.alpha=.4+.55*Math.max(0,Math.sin(ctx.time*9-k*1.25));d.r=FIXES[c];d.g=FIXES[c+1];d.b=FIXES[c+2]
      ctx.pool.add()
    }
  }
}
/**
 * Lien d'un petit combo : pointillés du passeur au receveur, aux
 * couleurs du club. Marqueur réservé au palier 2 : il n'existe que pour
 * une une-deux demandée ou un enchaînement commandé (`queued`).
 */
export function lien(ctx:Ctx){
  const m=ctx.m,link=m.link
  if(!link||m.rush||!(link.queued||link.kind==='return'))return 0
  const a=m.players[link.source],b=m.players[link.target]
  if(!a||!b)return 0
  return file(ctx,DISQUE,a,b,teintes,rangDuClub(a.team)*6,link.queued?1:0)
}
/** Visée de touche : tirets du lanceur au partenaire choisi, pointe à l'arrivée. */
export function touche(ctx:Ctx){
  const m=ctx.m
  if(m.retrieval||m.restartKind!=='throw'||m.throwAim<0||m.throwWindup)return
  const a=m.players[m.restartPlayer],b=m.players[m.throwAim]
  if(!a||!b)return
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.sqrt(dx*dx+dz*dz)
  if(len<1.6)return
  file(ctx,TIRET,a,b,FIXES,F_TOUCHE,2)
  const d=plat(ctx,CHEVRON)
  d.x=b.x-dx/len*.78;d.y=.045;d.z=b.z-dz/len*.78;d.size=d.grow=.56;d.rot=Math.atan2(-dz,dx)
  d.r=FIXES[F_TOUCHE];d.g=FIXES[F_TOUCHE+1];d.b=FIXES[F_TOUCHE+2]
  ctx.pool.add()
}

// Recettes nommées.
/**
 * Ballon sorti : un tiret posé sur la ligne à l'endroit de la sortie et
 * un chevron vers le terrain, juste à l'intérieur — le ballon, lui, est
 * dehors et ne les cache pas. `at.dx,dz` : vers l'intérieur.
 */
effet('jeu.sortie',(ctx,at)=>{
  let d=ctx.pool.draft()
  d.cell=TIRET;d.mode=PLANE;d.x=at.x;d.y=.045;d.z=at.z;d.rot=cap(-at.dz,at.dx)
  d.size=.3;d.grow=.6;d.life=.5;d.step=24;d.fadeOut=.22;d.priority=NORMAL
  d.r=CREME[0];d.g=CREME[1];d.b=CREME[2]
  ctx.pool.add()
  d=ctx.pool.draft()
  d.cell=CHEVRON;d.mode=PLANE;d.x=at.x+at.dx*.62;d.y=.045;d.z=at.z+at.dz*.62;d.vx=at.dx*1.2;d.vz=at.dz*1.2;d.drag=4;d.rot=cap(at.dx,at.dz)
  d.size=.3;d.grow=.56;d.life=.5;d.delay=.04;d.step=24;d.fadeOut=.22;d.priority=NORMAL
  d.r=CREME[0];d.g=CREME[1];d.b=CREME[2]
  ctx.pool.add()
  seme(ctx,at.id,at.x,at.z,at.dx,at.dz,ctx.n(2),.8,NORMAL)
})
/** Engagement : six arcs au sol qui s'écartent du ballon, une fois par remise au centre. */
effet('jeu.engagement',(ctx,at)=>{
  const n=ctx.n(6)
  for(let i=0;i<n;i++){
    const a=i*TAU/n+.3,ux=Math.cos(a),uz=Math.sin(a)
    const d=ctx.pool.draft()
    d.cell=ONDE;d.mode=PLANE;d.x=at.x+ux*.62;d.y=.04;d.z=at.z+uz*.62;d.vx=ux*1.5;d.vz=uz*1.5;d.drag=3
    // Le dos de l'arc regarde vers l'extérieur.
    d.rot=Math.atan2(-ux,-uz);d.size=.42;d.grow=.6;d.life=.42;d.step=24;d.alpha=.8;d.fadeOut=.35;d.priority=NORMAL
    d.r=CREME[0];d.g=CREME[1];d.b=CREME[2]
    ctx.pool.add()
  }
})
/** Coup de sifflet final : trois anneaux fins partent du rond central. Le jeu est arrêté. */
effet('jeu.fin',(ctx,at)=>{
  for(let i=0;i<3;i++){
    const d=ctx.pool.draft()
    d.cell=ANNEAU_FIN;d.mode=PLANE;d.x=at.x;d.y=.04;d.z=at.z;d.delay=i*.2
    d.size=1.2;d.grow=4.2+i*.5;d.life=1;d.alpha=.7;d.fadeIn=.08;d.fadeOut=.5;d.priority=KEY
    d.r=CREME[0];d.g=CREME[1];d.b=CREME[2]
    ctx.pool.add()
  }
})
