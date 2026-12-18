// Hasard propre aux effets. Il ne lit ni le générateur du match ni
// Math.random : deux appareils qui reçoivent les mêmes événements
// dessinent donc les mêmes éclats.
export type Rng={seed:(a:number,b?:number,c?:number)=>void;next:()=>number;range:(a:number,b:number)=>number;sign:()=>number;pick:(n:number)=>number}
export function makeRng(start=1):Rng{
  let s=start>>>0||1
  const next=()=>{
    s=s+0x6D2B79F5|0
    let t=Math.imul(s^s>>>15,1|s)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
  return {
    seed(a,b=0,c=0){s=(Math.imul(a|0,73856093)^Math.imul(b|0,19349663)^Math.imul(c|0,83492791))>>>0||1},
    next,range:(a,b)=>a+(b-a)*next(),sign:()=>next()<.5?-1:1,pick:n=>Math.floor(next()*n)
  }
}
