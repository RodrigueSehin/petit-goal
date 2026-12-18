import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,PITCH} from '../src/match.ts'
import {newSpot,keeperAt,fly,diveTime} from '../src/shootout/physics.ts'

const idle={x:0,z:0,shoot:false,pass:false,swap:false,sprint:false}
const roll=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const make=seed=>new Match({difficulty:1,control:'team',rule:'timed',seed})
function series(hz,mode){
  const rng=roll(809),choices=roll(900151),results=[]
  for(let i=0;i<1000;i++){
    const g=make(Math.floor(rng()*2**32)^580187)
    g.penalty(mode==='ia'?0:1)
    const s=g.spot
    s.shot.power=.65
    const {u,v}=s.shot
    const x=Math.abs(u)<1/3?0:Math.sign(u),h=v>.5?1:-1
    const dive={
      u:mode==='opposé'?-x||1:mode==='hasard'?Math.floor(choices()*3)-1:x,
      v:mode==='hauteur'?-h:mode==='hasard'?choices()>.5?1:-1:h
    }
    const shot={u:2*choices()-1,v:choices(),type:'placed',power:.65,delayAfterWhistle:1}
    // L'attente avant l'élan n'intervient pas dans le vol.
    g.restartTime=.01
    let sent=false
    for(let j=0;j<8*hz&&!s.result;j++){
      let input=idle
      if(mode==='ia'){
        if(!j)input={...idle,shot}
      }else if(!sent&&s.strike>0&&s.tick>=s.strike-15){
        sent=true
        input={...idle,dive}
      }
      g.update(1/hz,input)
    }
    assert.ok(s.result)
    results.push(s.result)
  }
  return results
}
for(const [mode,a,b] of [['juste',55,75],['hauteur',20,40],['opposé',0,5],['hasard',15,30],['ia',15,30]]){
  test('1 000 penalties · '+mode+' · mêmes verdicts à 60, 120 et 144 Hz',t=>{
    const list=series(120,mode)
    for(const hz of [60,144])assert.deepEqual(series(hz,mode),list)
    const pct=list.filter(x=>x==='save').length/10
    t.diagnostic(mode+' · '+pct+' %')
    assert.ok(pct>=a&&pct<=b)
  })
}
test("Signal à l'impact, dernière lecture à 150 ms et retard à 158 ms",()=>{
  for(const offset of [-35,0,18,19]){
    const g=make(11)
    g.penalty(1)
    const s=g.spot
    while(s.strike<0||s.tick<s.strike+offset)g.update(1/120)
    g.update(1/120,{...idle,dive:{u:1,v:-1,tick:s.tick}})
    while(s.tick<s.strike)g.update(1/120)
    assert.equal(s.dive.tick,s.strike+Math.max(0,offset))
    assert.equal(diveTime(s,s.strike+36)>.28,offset<=18)
  }
})
test('Balayage des deux mains et bras mobiles à 31 m/s, côtés inversés et tangences',()=>{
  for(const team of [0,1])for(const u of [-1,0,1])for(const v of [-1,1])for(const hand of ['left','right']){
    for(let i=0;i<40;i++){
      const s=newSpot(team,team*3,team?2:5)
      s.tick=180+i%20;s.strike=160;s.human=true;s.dive={tick:160,u,v}
      const pose=keeperAt(s,PITCH,s.tick-.5),q=pose[hand]
      const p=i%2?pose.neck:q,f=(i%10)/10,sign=team?-1:1
      const b={x:q.x+f*(p.x-q.x)-sign*31/240,y:q.y+f*(p.y-q.y)+.109,z:q.z+f*(p.z-q.z),vx:sign*31,vy:0,vz:0}
      fly(s,PITCH,b)
      assert.ok(s.contact)
    }
  }
})

test('Pose, recul, échange de regards et élan occupent quatre à six secondes, entrée facultative dès le deuxième tir',()=>{
  for(const team of [0,1])for(const skip of [false,true]){
    const g=make(11)
    g.shootout=true
    if(skip)g.series.history.push({team:1-team,result:'goal',player:team?0:3,keeper:team?5:2})
    g.penalty(team)
    const s=g.spot
    let n=0
    while(!g.events.includes('kick')&&n<730){
      g.update(1/120,n++===0?{...idle,skipEntry:true,shot:{u:.5,v:.6,power:.65,type:'placed',delayAfterWhistle:1}}:idle)
    }
    assert.ok(skip?n<380:n>=480&&n<=720)
  }
})
