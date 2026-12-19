// Teintes de la famille « jeu ». Les couleurs des clubs sont lues une
// fois au chargement : l'accent et la couleur principale du maillot,
// ou la seconde couleur quand l'une des deux est trop sombre pour se
// lire sur un terrain de nuit. Module pur.
import { squads,club } from '../../squads.ts'
import { tint } from '../pool.ts'
import type { At } from '../catalogue.ts'

/** Blanc cassé des impacts neutres (poteau, barre). */ export const CREME=tint('#fff7e0')
/** Repère armé (combo commandé). */ export const OR=tint('#ffdf59')
/** Repère de passe. */ export const PALE=tint('#f5fff3')
/** Visée de touche. */ export const TOUCHE=tint('#ffea72')

const clarte=(c:number[])=>.3*c[0]+.59*c[1]+.11*c[2]
const vivacite=(c:number[])=>{const hi=Math.max(...c),lo=Math.min(...c);return hi?(hi-lo)/hi:0}
// Par club : teinte vive, puis teinte d'appui. L'accent s'il est clair et
// coloré ; sinon la plus vive des deux couleurs du maillot assez claires
// (le rose de Tokyo, l'orange de Londres, le bleu de Naples).
const P=new Float32Array(squads.length*6)
for(const s of squads){
  const primary=tint(s.primary),accent=tint(s.accent),secondary=tint(s.secondary)
  const choix=[primary,secondary].filter(c=>clarte(c)>=.3).sort((a,b)=>vivacite(b)-vivacite(a))
  const vive=clarte(accent)>=.4&&vivacite(accent)>=.25?accent:choix[0]??accent
  const reste=[accent,primary,secondary].filter(c=>c!==vive&&clarte(c)>=.3).sort((a,b)=>clarte(b)-clarte(a))
  P.set(vive,s.id*6);P.set(reste[0]??vive,s.id*6+3)
}
/** Rang du club du camp `team` (0 ou 1) dans `squads`. */
export const rangDuClub=(team:number)=>club(team).id
/** Écrit les deux teintes du club dans le brouillon de position. */
export function auClub(at:At,rang:number){
  const o=rang*6
  at.r=P[o];at.g=P[o+1];at.b=P[o+2];at.r2=P[o+3];at.g2=P[o+4];at.b2=P[o+5]
}
export const teintes=P
/** Teintes fixes dans un tableau typé, pour le dessin à chaque image : rang × 3. */
export const FIXES=new Float32Array([...CREME,...OR,...PALE,...TOUCHE])
export const F_CREME=0,F_OR=3,F_PALE=6,F_TOUCHE=9
/** Écrit dans un brouillon de particule la teinte rangée en `o` dans `table`. */
export function peint(d:{r:number;g:number;b:number},table:Float32Array,o:number){
  d.r=table[o];d.g=table[o+1];d.b=table[o+2]
}
