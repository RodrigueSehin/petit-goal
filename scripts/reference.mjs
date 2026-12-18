// Produit un témoin déterministe pour la simulation solo et les décisions de tacle.
import {Match} from '../src/match.ts'
export function reference(seed,disableLunges=false,classicPenalties=false){
 const m=new Match({rule:'timed',control:'team',difficulty:seed%3,seed,classicPenalties})
 if(disableLunges)m.tackle=()=>{}
 const log=[]
 const kickoff={x:1,z:0,shoot:false,pass:false,sprint:false,swap:false}
 for(let f=0;f<60*360&&m.phase!=='end';f++){
   const input=m.awaitingKickoff?kickoff:m.keeperRelease>0&&m.keeperRelease<2.2?{...kickoff,pass:true}:undefined
   m.update(1/60,input)
   if(m.events.length)log.push([f,...m.events])
 }
 return {seed,score:m.score,log}
}
if(import.meta.url===new URL(process.argv[1],'file:').href)
 console.log(JSON.stringify(Array.from({length:24},(_,i)=>reference(1000+i,process.argv.includes("--neutral")))))
