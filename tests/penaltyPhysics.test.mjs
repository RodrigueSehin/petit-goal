import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PITCH,Match} from '../src/match.ts'
import {arrows,projection,stickAim,swipePower} from '../src/shootout/aim.ts'
import {autoDive,autoShot,cleanShot,trajectory,newSpot,fly,BALL_RADIUS,RUNUP} from '../src/shootout/physics.ts'
const step=1/120
const roll=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const pct=(a,n)=>+(100*a/n).toFixed(2)
const within=(n,min,max)=>assert.ok(n>=min&&n<=max,n+' hors de ['+min+', '+max+']')
const shot=(u,v,power=.65,type='placed')=>({u,v,power,type,delayAfterWhistle:1})
const neutral={x:0,z:0,shoot:false,pass:false,swap:false,sprint:false}
const create=(seed=6,extra={})=>new Match({seed,difficulty:1,rule:'timed',control:'team',...extra})

function noKeeper(kick,rng){
  const a=trajectory(kick,PITCH,.6+.4*rng(),rng)
  const s=newSpot(0,0,5)
  s.strike=s.tick=120;s.shot=kick;s.spin=a.spin
  const b={x:PITCH.spot,y:BALL_RADIUS,z:0,vx:a.vx,vy:a.vy,vz:a.vz}
  let crossing
  for(let i=0;i<180;i++){
    const {x,y,z}=b
    s.tick++
    const result=fly(s,PITCH,b,false)
    if(!crossing&&x<PITCH.halfLength&&b.x>=PITCH.halfLength){
      const t=(PITCH.halfLength-x)/(b.x-x)
      crossing={z:z+(b.z-z)*t,y:y+(b.y-y)*t}
    }
    if(result)return {result,crossing,aim:a,post:s.post>=0}
  }
  assert.fail('frappe sans verdict')
}

test('P05 — les neuf secteurs au clavier, au stick et au doigt depuis un écran 812 × 375',()=>{
  const lens=projection(812,375,PITCH.goalHalfWidth,PITCH.crossbar)
  const errors=[]
  for(const u of [-.72,0,.72])for(const h of [-.72,0,.72]){
    const v=(h+1)/2
    const key=arrows({u:0,v:.5},u/.72,-h/.72,.216)
    const stick=.15+.85*Math.max(Math.abs(u),Math.abs(h))
    const len=Math.hypot(u,h)||1
    const pad=stickAim({x:u/len*stick,z:-h/len*stick})
    const {x,y}=lens.screen({u,v})
    const touch=lens.aim(x,y)
    const p=swipePower(x-406,y-310,375,Math.hypot(x-406,y-310)*370/375/.65)
    for(const [i,aim] of [key,pad,touch].entries()){
      assert.ok(Math.abs(aim.u-u)+Math.abs(aim.v-v)<1e-8)
      const ball=noKeeper(shot(aim.u,aim.v,i===2?p:.65),roll(170+errors.length))
      assert.equal(ball.result,'goal')
      const error=Math.hypot(ball.crossing.z-u*2.9,ball.crossing.y-v*2.6)
      errors.push(error);within(error,0,.25)
    }
  }
  console.log('P05',errors.length,'frappes, écart maximal',Math.max(...errors))
})

test('P06 — 5 000 visées uniformes sur le cadre, de 40 à 100 %',()=>{
  const rng=roll(458)
  let out=0,post=0
  for(let i=0;i<5000;i++){
    const {aim,result}=noKeeper(shot(2*rng()-1,rng(),.4+.6*rng()),rng)
    // Compter les trajectoires dont le centre rate le cadre. Une frappe cadrée
    // renvoyée par la face interne du poteau est comptabilisée séparément.
    if(Math.abs(aim.z)>PITCH.goalHalfWidth||aim.y>PITCH.crossbar)out++
    else if(result==='miss')post++
  }
  console.log('P06',out,'hors cadre,',post,'cadrés repoussés par le cadre')
  within(pct(out,5000),4,8)
})

test('P07 — viser à 65 cm des deux montants, 2 000 tirs par puissance',()=>{
  for(const power of [1,.65]){
    const rng=roll(306)
    let out=0
    for(let i=0;i<2000;i++){
      const k=shot((i%2?1:-1)*(1-.65/2.9),1-.65/2.6,power)
      if(noKeeper(k,rng).result==='miss')out++
    }
    console.log('P07',power,out)
    if(power===1)within(pct(out,2000),25,40)
    else assert.ok(out<160)
  }
})

test('P08 — erreur moyenne strictement croissante sur dix paliers au-dessus de 75 %',()=>{
  let previous=0
  const errors=[]
  for(let i=1;i<=10;i++){
    const rng=roll(158)
    let sum=0
    for(let k=0;k<1000;k++){
      const aim=trajectory(shot(.6,.5,.75+i*.025),PITCH,.8,rng)
      sum+=Math.hypot(aim.dy,aim.dz)
    }
    assert.ok(sum>previous);previous=sum
    errors.push(+(sum/1000).toFixed(4))
  }
  console.log('P08',errors.join(' '))
})

function resolve(m,kick,dive){
  m.penalty(0)
  const s=m.spot
  m.update(step,{...neutral,shot:kick})
  let glove
  for(let i=0;i<260&&!s.result;i++){
    const command=dive&&s.tick===s.strike-12?{...neutral,dive:{...dive,tick:s.tick}}:neutral
    m.update(step,neutral,command)
    if(s.contact?.tick===s.tick){
      const hand=s[s.contact.hand],ball=m.ball
      glove=Math.hypot(hand.x-ball.x,hand.y-ball.y,hand.z-ball.z)
    }
  }
  assert.ok(s.result)
  return {s,glove}
}

test('P09 — piqués centrés contre trois gardiens humains simulés',()=>{
  for(const side of [-1,0,1]){
    let goals=0,catches=0
    for(let i=1;i<=400;i++){
      const {s}=resolve(create(i,{duo:'versus'}),shot(0,.5,.65,'chip'),{u:side,v:0})
      if(s.result==='goal')goals++
      if(s.contact?.kind==='catch')catches++
    }
    console.log('P09',side,goals,'buts',catches,'prises')
    if(side)assert.ok(goals>340)
    else {assert.ok(goals<60);assert.ok(catches>0)}
  }
})

test('P10, P11, P13 — 10 000 duels complets contre le gardien normal, contrôle de 500 arrêts',()=>{
  const rng=roll(709)
  const tally={goal:0,save:0,miss:0}
  const heights=Array.from({length:4},()=>[0,0])
  const gestures={catch:0,parry:0,tip:0,brush:0}
  const gloves=[]
  for(let i=0;i<10000;i++){
    const kick=autoShot(1,.6+.4*rng(),rng)
    const {s,glove}=resolve(create(Math.floor(rng()*2**32)),kick)
    tally[s.result]++
    if(s.contact)gestures[s.contact.kind]++
    const groups=[Math.floor(3*kick.v)]
    if(kick.v>2/3&&Math.abs(kick.u)>2/3)groups.push(3)
    for(const j of groups){
      heights[j][0]++
      if(s.result==='save')heights[j][1]++
    }
    if(s.result==='save'&&['left','right'].includes(s.contact?.part)&&gloves.length<500)
      gloves.push(glove)
  }
  const [low,mid,high,corners]=heights.map(([n,k])=>pct(k,n))
  console.log('P10/11',tally,gestures,{low,mid,high,corners})
  console.log('P13',gloves.length,'arrêts au gant, écart maximal',Math.max(...gloves))
  within(tally.goal,7200,8200);within(tally.save,1400,2200);within(tally.miss,400,800)
  assert.ok(mid>low&&mid>high&&corners<12)
  assert.equal(gloves.length,500);assert.ok(Math.max(...gloves)<.05)
  assert.ok(gestures.tip>0&&gestures.brush>0&&gestures.parry>0)
})

test('P12 — les choix du gardien sans indice ni mémoire',()=>{
  const rng=roll(883),zones=[0,0,0]
  for(let i=0;i<10000;i++){
    const dive=autoDive(rng,0,shot(0,.5),90)
    zones[dive.u+1]++
    within(dive.tick,90-18,90+12)
  }
  console.log('P12',zones)
  within(zones[0],4000,5200);within(zones[1],400,1000);within(zones[2],4000,5200)
})
