// Partitions de la famille « buts ». Un but pose plusieurs centaines de
// particules en trois images ; or les émetteurs ne tournent que quelques
// fois par partie, V8 les laisse interprétés, et un code interprété
// emballe chaque nombre flottant qu'il calcule (40 Ko par volée).
// Chaque effet est donc composé une seule fois par clé (palier, stade,
// taille de cage, qualité…) dans une réserve d'atelier, à l'origine du
// repère, puis gardé en nombres : sa « partition ». En jeu, on la rejoue
// par simple copie, déplacée, retournée et teintée. La boucle qui rejoue
// tourne à chaque image sur une partition factice : elle reste compilée,
// et rejouer ne crée plus rien. Module pur.
import type { Ctx } from '../catalogue.ts'
import { techniqueClub } from '../../squads.ts'
import { createPool,F,STRIDE,PLANE,GLOW,AMBIENT,type Pool } from '../pool.ts'
import { createFeel } from '../feel.ts'
import { MOTIF } from './buts-formes.ts'

/** Demandes par image, nombres par demande, teintes par demande. */
const REQUESTS=6,FIELDS=10,TINTS=8
const OX=0,OY=1,OZ=2,MX=3,DELAY=4,DRIFT=5,GRAND=6,CLUB=7,FLASH=8
// La dernière case sert à la partition factice.
const q=new Float64Array((REQUESTS+1)*FIELDS),pal=new Float32Array((REQUESTS+1)*TINTS*3)
const state=new Int32Array(2),COUNT=0,TICK=1
const cache=new Map<number,Float32Array>()
/** Réserve et `feel` d'atelier : on y compose les partitions et on y garde la boucle chaude. Rien n'en est dessiné. */
const atelier=createPool(),calme=createFeel()
let seeded:Pool|null=null

/**
 * Teintes de la prochaine demande, par marqueur : une recette composée
 * avec `r = -1` reçoit la première, `-2` la deuxième, etc.
 * 0 teinte de l'éclatement, 1 son appoint, 2 à 4 les trois teintes du
 * camp en tribune, 5 à 7 celles de la fête.
 */
export const palette=new Float32Array(TINTS*3)
/** Marqueur à mettre dans `r` pour la teinte de rang `i` de la palette. */
export const marque=(i:number)=>-1-i

/** Partition déjà composée pour cette clé, sinon `undefined`. */
export const partition=(key:number)=>cache.get(key)
/** Nombre de partitions gardées (tests). */
export const partitions=()=>cache.size
/**
 * Prépare la composition d'une partition : jusqu'à `fin`, `ctx.pool` et
 * `ctx.feel` sont ceux de l'atelier. À n'appeler qu'au premier usage d'une clé.
 */
const held:{pool:Pool|null;feel:Ctx['feel']|null}={pool:null,feel:null}
export function compose(ctx:Ctx){
  held.pool=ctx.pool;held.feel=ctx.feel
  atelier.clear();calme.reset()
  // Avant le premier éclair accordé, l'horloge d'atelier doit avoir dépassé une seconde.
  calme.update(2)
  ctx.pool=atelier;ctx.feel=calme
}
/** Fin de composition : garde ce que l'atelier contient sous `key` et rend au contexte sa réserve. */
export function fin(ctx:Ctx,key:number){
  ctx.pool=held.pool!;ctx.feel=held.feel!
  const rows=atelier.data.slice(0,atelier.count*STRIDE)
  atelier.clear()
  cache.set(key,rows)
  return rows
}

/**
 * Demande de rejouer une partition à la prochaine image de la famille
 * (la même, si la demande vient d'un moment). `mx` = -1 retourne tout le
 * long de X ; `delay` s'ajoute au retard de chaque pièce ; `drift` déplace
 * les pièces en z de tant de mètres par seconde de retard ; `grand`
 * multiplie les tailles ; `club` choisit le motif ; `flash` faux écarte
 * les pièces additives. Les teintes sont celles de `palette` à cet instant.
 */
export function rejoue(rows:Float32Array,ox:number,oy:number,oz:number,mx:number,delay:number,drift:number,grand:number,club:number,flash:boolean){
  const i=state[COUNT]
  if(i>=REQUESTS)return false
  const o=i*FIELDS
  q[o+OX]=ox;q[o+OY]=oy;q[o+OZ]=oz;q[o+MX]=mx;q[o+DELAY]=delay;q[o+DRIFT]=drift;q[o+GRAND]=grand;q[o+CLUB]=techniqueClub(club);q[o+FLASH]=flash?1:0
  for(let k=0;k<TINTS*3;k++)pal[i*TINTS*3+k]=palette[k]
  parts[i]=rows
  state[COUNT]=i+1
  return true
}

/** Copie une partition dans une réserve, avec la transformation de la demande `slot`. */
function joue(pool:Pool,rows:Float32Array,slot:number){
  const o=slot*FIELDS,p=slot*TINTS*3,n=rows.length/STRIDE
  const ox=q[o+OX],oy=q[o+OY],oz=q[o+OZ],mx=q[o+MX],late=q[o+DELAY],drift=q[o+DRIFT],grand=q[o+GRAND],club=q[o+CLUB],flash=q[o+FLASH]>0
  for(let i=0;i<n;i++){
    const k=i*STRIDE,blend=rows[k+F.BLEND]
    // Un éclair refusé par `feel` : la pièce additive n'est pas posée.
    if(blend===GLOW&&!flash)continue
    const d=pool.draft(),mode=rows[k+F.MODE],delay=-rows[k+F.AGE]
    d.x=ox+mx*rows[k+F.X];d.y=oy+rows[k+F.Y];d.z=oz+rows[k+F.Z]+drift*delay
    d.vx=mx*rows[k+F.VX];d.vy=rows[k+F.VY];d.vz=rows[k+F.VZ]
    d.delay=late+delay;d.life=rows[k+F.LIFE];d.size=rows[k+F.S0]*grand;d.grow=rows[k+F.S1]*grand
    // Une pièce posée dans un plan retourné tourne dans l'autre sens (build.ts en déduit son repère).
    d.rot=mx<0&&mode===PLANE?-rows[k+F.ROT]:rows[k+F.ROT];d.spin=rows[k+F.SPIN]
    d.gravity=rows[k+F.GRAV];d.drag=rows[k+F.DRAG];d.alpha=rows[k+F.ALPHA];d.fadeIn=rows[k+F.IN];d.fadeOut=rows[k+F.OUT];d.long=rows[k+F.LONG]
    const r=rows[k+F.R]
    if(r<0){
      const c=p+(-1-r)*3
      d.r=pal[c];d.g=pal[c+1];d.b=pal[c+2]
    }else{d.r=r;d.g=rows[k+F.G];d.b=rows[k+F.B]}
    const cell=rows[k+F.CELL]
    d.cell=cell===MOTIF?cell+club:cell
    d.frames=rows[k+F.FRAMES];d.mode=mode;d.blend=blend;d.step=rows[k+F.STEP];d.priority=rows[k+F.PRIO]
    d.floor=rows[k+F.FLOOR];d.bounce=rows[k+F.BOUNCE]
    d.ax=mx*rows[k+F.AX];d.ay=rows[k+F.AY];d.az=rows[k+F.AZ]
    pool.add()
  }
}

// Partition factice : une pièce de chaque sorte (face, plan, additive, motif, teinte marquée), pour que
// la boucle garde ses habitudes de compilation. Elle va dans l'atelier, jamais à l'écran.
const factice=new Float32Array(4*STRIDE)
for(let i=0;i<4;i++){
  const k=i*STRIDE
  factice[k+F.X]=.5+i;factice[k+F.Y]=.25;factice[k+F.VX]=1.5;factice[k+F.AGE]=-.125*i;factice[k+F.LIFE]=.5;factice[k+F.S0]=.5;factice[k+F.S1]=.75
  factice[k+F.ROT]=.5;factice[k+F.ALPHA]=1;factice[k+F.OUT]=.25;factice[k+F.LONG]=1.5;factice[k+F.R]=i%2?marque(i):.5;factice[k+F.G]=.25;factice[k+F.B]=.75
  factice[k+F.CELL]=i===3?MOTIF:i;factice[k+F.FRAMES]=1;factice[k+F.MODE]=i===1?PLANE:0;factice[k+F.BLEND]=i===2?GLOW:0
  factice[k+F.PRIO]=AMBIENT;factice[k+F.FLOOR]=-1;factice[k+F.AX]=1;factice[k+F.BOUNCE]=.35
}
// Une partition par demande en attente ; la liste a sa taille dès le chargement.
const parts:Float32Array[]=[]
for(let i=0;i<REQUESTS;i++)parts.push(factice)
// Une pièce invisible et sans durée, pour présenter une fois la vraie réserve à la boucle.
const amorce=new Float32Array(STRIDE)
amorce[F.LIFE]=.001;amorce[F.FRAMES]=1;amorce[F.PRIO]=AMBIENT;amorce[F.FLOOR]=-1;amorce[F.AY]=1;amorce[F.LONG]=1

/** À appeler à chaque image : joue les demandes en attente dans la réserve du jeu. */
export function partitionsFrame(ctx:Ctx){
  const dummy=REQUESTS*FIELDS,tick=state[TICK]++
  q[dummy+OX]=tick&7;q[dummy+OY]=.5;q[dummy+OZ]=1.5;q[dummy+MX]=tick&1?-1:1;q[dummy+DELAY]=.25;q[dummy+DRIFT]=.5;q[dummy+GRAND]=1.25
  q[dummy+CLUB]=tick%11;q[dummy+FLASH]=tick&2?1:0
  joue(atelier,factice,REQUESTS)
  atelier.clear()
  if(ctx.pool!==seeded){
    seeded=ctx.pool
    // Sans taille ni retard : elle disparaît à la première mise à jour de la réserve.
    q[dummy+GRAND]=0;q[dummy+DELAY]=0;q[dummy+OY]=-1
    joue(ctx.pool,amorce,REQUESTS)
  }
  const n=state[COUNT]
  for(let i=0;i<n;i++)joue(ctx.pool,parts[i],i)
  state[COUNT]=0
}
/** Oublie les demandes en attente (nouveau match). Les partitions restent : elles ne dépendent pas du match. */
export function resetPartitions(){state[COUNT]=0}
