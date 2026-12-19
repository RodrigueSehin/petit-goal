// Calque 2D des effets : ce qui appartient à l'écran (bulles, consignes)
// et ce qui n'a pas encore rejoint l'espace du terrain. Chaque famille
// possède son fichier ; effects.ts les appelle dans l'ordre.
import type * as pc from 'playcanvas'
import type { Match } from '../../match.ts'
import type { Caption } from '../../sound'

export type Point=[number,number,number]
/** Ce que le calque 2D partage entre ses familles pour une image. */
export type Layer={c:CanvasRenderingContext2D;project:(p:Point)=>{x:number;y:number};m:Match;dt:number;time:number
  /** Âge du but affiché, 0 hors but. */ goal:number
  charge:number;w:number;h:number;k:number
  rigs:{entity:pc.Entity;head:pc.Entity}[]
  slide?:{x:number;z:number;drop:number;glide:number};contact?:Point;lesson?:number;partner:number;speech:Caption|null}
export const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
