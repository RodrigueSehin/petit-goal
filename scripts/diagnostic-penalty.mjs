// node --experimental-strip-types scripts/diagnostic-penalty.mjs [nom.csv]
import {writeFileSync} from 'node:fs'
import {Match} from '../src/match.ts'
import {keeperAt} from '../src/shootout/physics.ts'
function el(){return {style:{},dataset:{},setPointerCapture(){},append(){},querySelector:el,classList:{add(){},remove(){}}}}
Object.assign(globalThis,{document:{body:el(),createElement:el},matchMedia:()=>({matches:false}),innerWidth:812,innerHeight:375})
const {PenaltyDesk}=await import('../src/shootout/desk.ts')
const rows=['n,seed,support,u,v,power,choix_x,choix_y,choix_ms,depart_ms,ligne_ms,main_g_x,main_g_y,main_g_z,main_d_x,main_d_y,main_d_z,min_m,contact,resultat']
function dist(b,a,c=a){
  const d=[c.x-a.x,c.y-a.y,c.z-a.z]
  const t=Math.max(0,Math.min(1,((b.x-a.x)*d[0]+(b.y-a.y)*d[1]+(b.z-a.z)*d[2])/(d[0]**2+d[1]**2+d[2]**2||1)))
  return Math.hypot(b.x-a.x-t*d[0],b.y-a.y-t*d[1],b.z-a.z-t*d[2])
}
const neutral={x:0,z:0,shoot:false,pass:false,swap:false,sprint:false}
const records={}
const coord=({x,y,z})=>[x,y,z]
for(let i=0;i<200;i++){
  const seed=(1017+i*151231)>>>0
  const g=new Match({difficulty:1,control:'team',rule:'timed',seed})
  g.penalty(1)
  const desk=new PenaltyDesk()
  const s=g.spot
  const {u,v,power}=s.shot,dx=Math.abs(u)<1/3?0:-Math.sign(u),dy=v>=.5?1:-1
  const device=['keyboard','xbox','touch'][i%3]
  let shortest=Infinity,cross,tap,when
  const ms=t=>Math.round(1000*t/120)
  for(let j=0;j<1200&&!s.result;j++){
    desk.prepare(g,0,device,false)
    let inputs=neutral
    if(s.strike>0&&s.tick===s.strike-10){
      tap=s.tick
      if(device==='touch'){
        const e={clientX:600,clientY:180,button:0,pointerType:'touch',pointerId:1,timeStamp:j,preventDefault(){}}
        desk.root.onpointerdown(e)
        desk.root.onpointerup({...e,clientX:600+dx*65,clientY:180-dy*65})
      }else if(device==='xbox')inputs={...neutral,x:dx,z:-dy,aimPad:{x:dx,z:-dy,rx:0,rz:0},confirm:true}
      else inputs={...neutral,x:dx,z:-dy,shoot:true}
    }
    g.update(1/120,desk.read(g,0,inputs,1/120))
    if(s.strike<0||s.tick<s.strike)continue
    const {left,right,neck,hip,foot}=keeperAt(s,g.pitch)
    const b=g.ball
    if(s.tick===s.strike)when=s.strike+120*(g.pitch.halfLength-g.pitch.spot)/Math.abs(b.vx)
    if(s.tick+1>=when&&!cross)cross=keeperAt(s,g.pitch,when)
    shortest=Math.min(shortest,dist(b,left),dist(b,right),dist(b,left,neck),dist(b,right,neck),dist(b,neck,hip),dist(b,hip,foot))
  }
  if(!s.result||!Number.isFinite(when))throw new Error('verdict manquant')
  cross??=keeperAt(s,g.pitch,when)
  const count=records[device]??={goal:0,miss:0,save:0,contact:0,skip:0}
  count[s.result]++
  if(s.contact)count.contact++
  if(!s.contact&&shortest<.11)count.skip++
  rows.push([i+1,seed,device,u,v,power,dx,dy,ms(tap-s.strike),s.dive?ms(s.dive.tick-s.strike):'',ms(when-s.strike),...coord(cross.left),...coord(cross.right),shortest,s.contact?.kind??'',s.result].map(x=>Number.isFinite(x)?+x.toFixed(4):x).join(','))
}
console.log(records)
writeFileSync('docs/'+(process.argv[2]??'penalty-apres.csv'),rows.join('\n')+'\n')
