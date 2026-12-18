// Tirages de la famille « jeu ». Le générateur commun garde son état
// dans une variable de fermeture : chaque tirage y range un entier hors
// de la plage des petits entiers, donc alloué. Ici l'état vit dans la
// fonction et les tirages sont rangés d'avance dans un tableau typé :
// la poussière d'un appui, émise hors de tout moment, n'alloue rien.
// Même hachage que rng.ts (mulberry32). Module pur.
const N=64
/** Tirages 0–1 du dernier appel à `tire`. */
export const T=new Float32Array(N)
const K=new Int32Array(1)
/** Range 64 tirages à partir de trois entiers et remet le curseur à zéro. */
export function tire(a:number,b:number,c:number){
  let s=(Math.imul(a|0,73856093)^Math.imul(b|0,19349663)^Math.imul(c|0,83492791))|0
  for(let i=0;i<N;i++){
    s=s+0x6D2B79F5|0
    let t=Math.imul(s^s>>>15,1|s)
    t=t+Math.imul(t^t>>>7,61|t)^t
    T[i]=((t^t>>>14)>>>0)/4294967296
  }
  K[0]=0
}
/** Rang du prochain tirage dans `T` : `T[rang()]`. Le curseur boucle. */
export function rang(){
  const k=K[0]
  K[0]=k+1&N-1
  return k
}
/** Tirage entre a et b. Pour le code des moments : dans une boucle par image, lire `T[rang()]`. */
export const entre=(a:number,b:number)=>a+(b-a)*T[rang()]
