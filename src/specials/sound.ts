import type { Match } from '../match.ts'
import { chargeAt } from './visual.ts'
const prepared=new WeakMap<Match,Set<number>>()
type Tone=(at:number,hz:number,end:number,level:number,tail:number)=>void
type Hiss=(at:number,hz:number,level:number,tail:number)=>void

// Utilise le bus d'effets existant. La montée commence avant l'impact
// et cède la place au bruit du ballon au relâchement.
export function cueSpecial(m:Match,charge:number,tone:Tone,hiss:Hiss){
  if(m.penaltyActive||m.shootout){prepared.delete(m);return}
  let previous=prepared.get(m)
  if(!previous)prepared.set(m,previous=new Set())
  const hit=m.events.includes('boost')?m.boostPlayer:-1
  for(const {id} of m.players){
    const s=m.techniques[id]
    if(hit!==id&&chargeAt(m,id,charge)<=.18){previous.delete(id);continue}
    if(previous.has(id))continue
    previous.add(id)
    const [a,b,noise,n]=s.note
    for(let i=0;i<n;i++){
      const f=i/n,at=.31*f
      tone(at,a*(1+f*.18),b,.044/(1+f),.31-.09*f)
      hiss(at+.016,noise*(1-.26*f),.036/(1+f),.19)
    }
  }
}
