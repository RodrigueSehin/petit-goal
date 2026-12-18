import type { Match } from '../match.ts'
import { isBallTrail } from './visual.ts'

// Réservé au lien de mesure. La lecture compte les images où le sillage
// d'une spéciale est dessiné, y compris les tirs très courts. Aucun tir
// simulé en plus. Le dessin lui-même a rejoint le système d'effets
// (src/vfx/familles/speciales.ts) : ce module ne garde que la condition
// de vol et le compteur, sans DOM ni PlayCanvas.
const query=typeof location==='undefined'?null:new URLSearchParams(location.search)
export const measuring=query?.get('mesure')==='1'
/** Charge de la mesure : 24 formes d'ordinaire, 300 avec `particules` différent de 24. */
export const particleCount=measuring&&query?.get('particules')!=='24'?300:24
export let trailFrames=0

/** Compte une image de sillage dessinée (lien de mesure seulement). */
export function compte(){
  if(measuring)trailFrames++
}
/** Remet le compteur à zéro : la mise à chaud des effets, au chargement, ne compte pas. */
export function oublier(){
  trailFrames=0
}

/**
 * Vrai quand le ballon d'une spéciale laisse un sillage à cette image :
 * mêmes conditions que l'ancien tracé de segments, que la famille
 * « spéciales » applique sur son propre état. `quiet` coupe tout
 * (galerie, études). Compte l'image comme `compte`.
 */
export function rays(m:Match,quiet:boolean){
  if(quiet||m.phase!=='play'||m.penaltyActive||m.shootout||!m.boosted||!isBallTrail(m))return false
  const b=m.ball
  if(b.vx*b.vx+b.vy*b.vy+b.vz*b.vz<.64)return false
  compte()
  return true
}
