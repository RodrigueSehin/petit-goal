// Règles de la famille « buts » : palier d'un but, but décisif, teintes
// du club et de la signature. Tout se lit dans l'état public du match,
// identique chez l'invité du Wi-Fi (score, temps, séance, buteur).
import type { Match } from '../../match.ts'
import { squads } from '../../squads.ts'
import { verdict,timedModes } from '../../shootout/series.ts'
import { tint } from '../pool.ts'
import { SPECIAL,TEAM } from '../moments.ts'

/** Les quatre intensités d'un but, de la plus faible à la plus forte. */
export const ORDINAIRE=0,SPECIALE=1,EQUIPE=2,DECISIF=3
export const PALIERS=['ordinaire','sur spéciale','sur combo d’équipe','décisif'] as const
/** Durée d'un match chronométré (DURATION de match.ts) et fenêtre finale d'un but décisif, en secondes. */
export const DUREE=180,FINALE=30
/** Fin de vie de tous les effets d'un but, en secondes après lui : avant la reprise du jeu (3,55 s). */
export const FIN=3.45

/**
 * Un but est décisif quand il pèse sur l'issue :
 * - séance de tirs au but : le tir marqué qui clôt la séance ;
 * - match chronométré, 30 dernières secondes : le but qui égalise ou donne un but d'avance ;
 * - « 2-0 du dimanche » : le but du 2-0, qui arrête le match ;
 * - formats au score (trois buts) : le but qui termine la partie.
 * Jamais à l'entraînement. À lire après le but : le score est déjà compté.
 */
export function decisif(m:Match){
  if(m.training||m.scorer<0)return false
  if(m.shootout)return verdict(m.penaltyScore,m.penaltyShots).over
  const mine=m.score[m.scorer],other=m.score[1-m.scorer],lead=mine-other
  if(m.options.rule==='sunday'&&mine===2&&other===0)return true
  if(timedModes.includes(m.options.rule))return m.time>=DUREE-FINALE&&m.time<DUREE+1&&(lead===0||lead===1)
  return mine>=3
}
/** Palier d'un but d'après les drapeaux de son moment et l'état du match. */
export function palier(m:Match,flags:number){
  return decisif(m)?DECISIF:flags&TEAM?EQUIPE:flags&SPECIAL?SPECIALE:ORDINAIRE
}

// Teintes des onze clubs, converties une fois : primaire, secondaire, accent.
const clubs=new Float32Array(squads.length*9)
for(const c of squads){
  const p=tint(c.primary),s=tint(c.secondary),a=tint(c.accent)
  clubs.set([...p,...s,...a],c.id*9)
}
/** Indice du club d'un camp, lu sur les signatures du match (identique sur les deux appareils). */
export function clubOf(m:Match,team:number){
  // Joueurs 0 et 3 : les pointes des Verts et des Rouges.
  const t=m.techniques[team?3:0]
  return t?t.team:team
}
/** Copie une des trois teintes d'un club (0 primaire, 1 secondaire, 2 accent) dans `out` à partir de `o`. */
export function teinte(club:number,which:number,out:Float32Array,o:number){
  const k=club*9+which*3
  out[o]=clubs[k];out[o+1]=clubs[k+1];out[o+2]=clubs[k+2]
}
/** « #rrggbb » vers trois nombres, sans créer de tableau. */
export function hex(s:string,out:Float32Array,o:number){
  let n=0
  for(let i=s.length-6;i<s.length;i++){
    const c=s.charCodeAt(i)
    n=n*16+(c<58?c-48:(c|32)-87)
  }
  out[o]=(n>>16&255)/255;out[o+1]=(n>>8&255)/255;out[o+2]=(n&255)/255
}
/** Clarté perçue d'une teinte (0–1), pour choisir celle qui se détache la nuit. */
export const clarte=(c:Float32Array,o:number)=>.3*c[o]+.59*c[o+1]+.11*c[o+2]
