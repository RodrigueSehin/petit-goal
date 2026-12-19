// État partagé des effets de spéciales. À chaque image, la famille
// recopie ici ce qu'elle lit du match et du contexte, en nombres. Tout le
// reste (préparation, départ, vol, arrivée, parades) ne lit plus que ces
// tableaux : ce code, rare, peut alors être mis à chaud une fois au
// chargement, sur un état factice, et ne plus rien allouer quand une
// vraie spéciale part. Sans cela V8 l'exécute en interprété pendant le
// vol et y alloue chaque nombre flottant.
import type { Pool } from '../pool.ts'
import type { Ribbons } from '../ribbons.ts'
import type { Feel } from '../feel.ts'
import type { Rng } from '../rng.ts'
import type { At } from '../catalogue.ts'

export const MAX=16
/** Par joueur : position, vitesse, regard, élan de frappe, camp, charge, durée du geste. */
export const NJ=10
export const J=new Float64Array(MAX*NJ)
export const JX=0,JZ=1,JVX=2,JVZ=3,JFX=4,JFZ=5,JKICK=6,JTEAM=7,JLOAD=8,JDUR=9
/** Rang de l'effet de chaque joueur, -1 s'il n'en a pas. */
export const RANG=new Int32Array(MAX).fill(-1)
/** Ballon : x y z vx vy vz. */
export const B=new Float64Array(6)
/** Image courante. */
export const E=new Float64Array(16)
export const DT=0,DENS=1,LIVE=2,BOOSTED=3,BOOSTER=4,OWNER=5,GOAL=6,HALF=7,GOALW=8,BAR=9,TOP=10,COUNT=11,CD0=12,CD1=13
/** Outils du moteur pour l'image courante. */
export const K={pool:null as unknown as Pool,ribbons:null as unknown as Ribbons,feel:null as unknown as Feel,rng:null as unknown as Rng}
/** Brouillon de position de la famille : même forme que celui du moteur, mais à elle. */
export const A:At={x:0,y:0,z:0,dx:0,dy:0,dz:0,r:1,g:1,b:1,r2:1,g2:1,b2:1,power:1,scale:1,id:-1}
export function at(){
  A.x=A.y=A.z=A.dx=A.dy=A.dz=0;A.r=A.g=A.b=A.r2=A.g2=A.b2=1;A.power=A.scale=1;A.id=-1
  return A
}
/** Nombre de formes après réglage de qualité (au moins 1 si count>0). */
export const combien=(count:number)=>count<=0?0:Math.max(1,Math.round(count*E[DENS]))
