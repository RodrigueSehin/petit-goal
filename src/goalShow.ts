// Tirage indépendant du générateur du match. Le but précédent est exclu
// sans répéter le tirage, même si la source de hasard rend toujours zéro.
export function nextCelebration(previous:number,count:number,random=Math.random){
  if(count<=1)return 0
  const skip=previous>=0&&previous<count
  const pick=Math.floor(random()*(skip?count-1:count))
  return skip&&pick>=previous?pick+1:pick
}
/** Ce que le tirage lit du match : tout est dans l'instantané réseau, figé pendant le but. */
type Shared={score:readonly number[];scorer:number;goalPlayer:number;time:number}
/**
 * Nombre de 0 à 1 déduit de l'état partagé du match au moment du but :
 * rang du but, buteur, camp et instant (au 1/120 s, comme le réseau le
 * transmet). L'hôte et l'invité du Wi-Fi obtiennent le même.
 */
export function sharedDraw(m:Shared){
  let h=Math.imul(m.score[0]+m.score[1]+1,73856093)^Math.imul(m.goalPlayer+2,19349663)^
    Math.imul(m.scorer+2,83492791)^Math.imul(Math.round(m.time*120)+1,2654435761)
  h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909)
  return ((h^h>>>16)>>>0)/4294967296
}
/**
 * Variante de célébration d'un but, identique sur les deux appareils.
 * `previous` est la variante du but précédent vu par cet appareil ; au
 * premier but du match elle est ignorée, pour que les deux écrans
 * partent du même point quel que soit le match joué avant.
 */
export function matchCelebration(previous:number,count:number,m:Shared){
  const draw=sharedDraw(m)
  return nextCelebration(m.score[0]+m.score[1]<=1?-1:previous,count,()=>draw)
}
