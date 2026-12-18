// Hasard groupé de la famille « buts ». Même générateur que rng.ts
// (mulberry32), mais l'état vit dans un tableau typé et les nombres sont
// tirés d'un coup dans `R` : un appel qui rend un flottant coûte une
// allocation tant que V8 ne l'a pas compilé en ligne, et une volée de
// confettis en tire des centaines. Semé par la famille avec des données
// du match (rang du but, camp) : identique sur les deux appareils.
// Ni Math.random, ni le générateur du match.
const state=new Int32Array([1])
/** Nombres de 0 à 1 du dernier tirage. */
export const R=new Float32Array(24)
export function seme(a:number,b=0,c=0){
  state[0]=(Math.imul(a|0,73856093)^Math.imul(b|0,19349663)^Math.imul(c|0,83492791))|0||1
}
/** Tire `n` nombres (24 au plus) dans `R`. */
export function tire(n:number){
  let s=state[0]
  for(let i=0;i<n;i++){
    s=s+0x6D2B79F5|0
    let t=Math.imul(s^s>>>15,1|s)
    t=t+Math.imul(t^t>>>7,61|t)^t
    R[i]=((t^t>>>14)>>>0)/4294967296
  }
  state[0]=s
}
