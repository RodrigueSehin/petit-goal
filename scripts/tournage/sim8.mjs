import { Match } from '../../src/match.ts'
import { Charge } from '../../src/charge.ts'
import { setSquads } from '../../src/squads.ts'
import { setLanguage } from '../../src/i18n.ts'

export function simulation(shot){
  const {teams,seed,stadium,dual,actor=0,start=[0,0],state,put,keys,away,view,cupRound}=shot
  setLanguage('en')
  setSquads(...teams)
  const m=new Match({rule:'timed',control:'team',stadium,difficulty:1,seed,cupRound,...(dual?{duo:'versus'}:{})})
  if(view==='penalty')m.startShootoutForTesting()
  else{m.placeForTraining(actor,...start);m.training=false}
  Object.assign(m,structuredClone(state))
  for(const [index,pose] of Object.entries(put||{}))Object.assign(m.players[index],pose)
  const a=new Charge(),b=new Charge(),dt=1/120,events=[]
  let i=0,goalAt=-1
  function input(track,charge,second){
    const cmd={x:0,z:0,pass:false,shoot:false,shootHeld:false,swap:false,sprint:false}
    for(const [from,to,values] of track||[])if(i>=from&&i<to)Object.assign(cmd,values)
    return charge.apply(m,cmd,dt,second)
  }
  function tick(){
    m.update(dt,input(keys,a,false),dual?input(away,b,true):undefined)
    if(m.phase==='goal'&&goalAt<0)goalAt=i
    if(m.events.length)events.push([i,...m.events])
    i++
  }
  return {m,tick,events,get charge(){return a.value},get time(){return i},get goalAt(){return goalAt}}
}
