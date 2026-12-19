// Hasard propre aux effets. Il ne lit ni le générateur du match ni
// Math.random : deux appareils qui reçoivent les mêmes événements
// dessinent donc les mêmes éclats.
export type Rng={seed:(a:number,b?:number,c?:number)=>void;next:()=>number;range:(a:number,b:number)=>number;sign:()=>number;pick:(n:number)=>number}
export function makeRng(start=1):Rng{
  // État dans un tableau typé : un entier de fermeture au-delà de 2^30
  // serait alloué à chaque tirage.
  const s=new Uint32Array(2)
  s[0]=start>>>0||1
  const next=()=>{
    s[0]+=0x6D2B79F5
    let t=Math.imul(s[0]^s[0]>>>15,1|s[0])
    t=t+Math.imul(t^t>>>7,61|t)^t
    // 2^-24 près : rester dans les petits entiers évite toute allocation.
    return ((t^t>>>14)>>>8)/16777216
  }
  return {
    seed(a,b=0,c=0){s[0]=(Math.imul(a|0,73856093)^Math.imul(b|0,19349663)^Math.imul(c|0,83492791))>>>0||1},
    next,range:(a,b)=>a+(b-a)*next(),sign:()=>next()<.5?-1:1,pick:n=>Math.floor(next()*n)
  }
}
