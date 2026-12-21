import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DURATION,Match} from '../src/match.ts'
import {stageOf,finalMarkup,intro,shotRows} from '../src/ui/endScreens.ts'
import {MatchReport,result,validReport} from '../src/ui/report.ts'
import {member,club,setSquads} from '../src/squads.ts'
import {endText} from '../src/ui/endText.ts'

const idle={x:0,z:0,pass:false,shoot:false,sprint:false,swap:false}
const view={elapsed:2,side:0,canSkip:false,waiting:false,local:false}
const match=(seed,opts={})=>new Match({rule:'timed',difficulty:seed%3,control:'team',seed,...opts})

// Jouer les fins de match au pas réel. Raccourcir les temps morts entre les buts,
// jamais le franchissement de la ligne, la fin du chrono ou la transition.
function endAt(m,a,b){
  const goals=[]
  for(const side of [0,1])for(let j=0;j<(side?b:a);j++){
    const id=(side?[3,4,m.hasKeepers?7:5]:[0,1,m.hasKeepers?6:2])[j%3]
    const dir=side?-1:1
    m.elapsed=Math.floor((goals.length+1)*DURATION*120/(a+b+1))
    m.owner=-1
    m.lastKick=id
    m.kickoffPending=false
    m.age=.36
    Object.assign(m.ball,{x:dir*(m.pitch.halfLength+.15),z:((j%3)-1)*m.goalHalfWidth/2,y:m.crossbar/2,vx:dir*20,vz:0,vy:0})
    m.update(1/120,idle)
    assert.equal(m.phase,'goal')
    assert.equal(m.goalPlayer,id)
    goals.push(id)
    m.celebration=0
    m.update(1/120,idle)
  }
  if(m.phase!=='end'){
    m.elapsed=120*DURATION-1
    m.kickoffPending=false
    m.update(1/120,idle)
  }
  assert.deepEqual(m.score,[a,b])
  return goals
}

test('7.2.1 • 200 nuls, écran du nul puis tirage et ordre avant le premier tir dans La Santé',()=>{
  const toss=[0,0]
  for(let seed=0;seed<200;seed++){
    const m=match(seed)
    endAt(m,seed%5,seed%5)
    assert.equal(m.series.intro,true)
    assert.equal(stageOf(m,0),'whistle')
    const steps=[]
    for(let i=0;i<=252;i++){
      const step=stageOf(m,0)
      if(step!==steps.at(-1)){
        steps.push(step)
        if(step==='lineup'||step==='draw'){
          const html=intro(m,view,step)
          assert.ok(html.includes(step==='draw'?endText.draw:endText.shootout))
          assert.equal((html.match(/data-place=/g)??[]).length,4)
          assert.ok(!html.includes('pgSkip'))
          assert.ok(intro(m,{...view,canSkip:true},step).includes('pgSkip'))
        }
      }
      if(i===252)break
      assert.equal(m.restartKind,null)
      assert.deepEqual(m.penaltyShots,[0,0])
      m.update(1/60,idle)
    }
    assert.deepEqual(steps,['whistle','draw','lineup','board'])
    assert.equal(m.restartKind,'penalty')
    assert.equal(m.restartTeam,m.series.first)
    assert.equal(m.restartPlayer,m.series.order[m.restartTeam][0])
    toss[m.series.first]++
  }
  assert.ok(toss.every(n=>n>0))
})

test('7.2.2 • 200 victoires, score, gagnant, 1 à 6 buteurs et perspective du second joueur',()=>{
  try{
    for(let seed=0;seed<200;seed++){
      setSquads(seed%11,(seed+1)%11)
      const m=match(seed,{duo:'versus'})
      const winner=seed%2,lo=Math.floor(seed/2)%5,hi=lo+1+Math.floor(seed/12)%4
      const goals=endAt(m,winner?lo:hi,winner?hi:lo)
      assert.equal(m.phase,'end')
      assert.equal(stageOf(m,0),'whistle')
      assert.equal(stageOf(m,1.499),'whistle')
      assert.equal(stageOf(m,1.5),'results')
      assert.equal(stageOf(m,3600),'results')
      const r=result(m),html=finalMarkup(m,{...view,side:winner})
      assert.equal(r.winner,winner)
      assert.deepEqual(r.score,winner?[lo,hi]:[hi,lo])
      assert.deepEqual(r.moments.map(e=>e.player),goals.slice(0,6))
      assert.equal((html.match(/data-kind="goal"/g)??[]).length,Math.min(6,goals.length))
      assert.ok(html.includes(club(winner).name))
      assert.ok(html.includes(endText.youWon))
      assert.ok(finalMarkup(m,{...view,side:1-winner}).includes(endText.youLost))
      for(const e of r.moments)assert.ok(html.includes(member(e.player).name))
      assert.equal((html.match(/<button /g)??[]).length,3)
      assert.ok(validReport(m.report.data))
      assert.ok(JSON.stringify(m.report.data).length<2100)
    }
  }finally{setSquads(0,1)}
})

test('Feuille de match • une passe décisive, un tir cadré et la possession survivent au transfert',()=>{
  const m=match(69)
  m.kickoffPending=false
  const record=(events,fields={})=>{
    Object.assign(m,fields)
    m.events.splice(0,m.events.length,...events)
    m.report.record(m,0,1/120)
  }
  record(['pass'],{owner:-1,lastKick:1})
  record([],{owner:0,lastKick:-1})
  record(['kick','boost'],{owner:-1,lastKick:0,boostPlayer:0})
  record(['goal'],{goalPlayer:0,scorer:0,time:61})
  record(['tackle'],{owner:3,lastKick:-1})
  const d=m.report.data
  assert.deepEqual(d.points.slice(0,5),[3,2,0,1,0])
  assert.equal(d.moments[0].assist,1)
  assert.equal(d.moments[0].special,true)
  assert.equal(d.moments[0].minute,2)
  assert.deepEqual(d.shots,[1,0])
  assert.deepEqual(d.target,[1,0])
  assert.deepEqual(result(m).stats[2],[50,50])
  assert.deepEqual(d.tackles,[0,1])
  const guest=new MatchReport()
  guest.data=JSON.parse(JSON.stringify(d))
  guest.data={...d,moments:[{kind:'goal',player:999}]}
  assert.deepEqual(guest.data,d)
})

test('Tirs au but • prolonger par paires, un arrêt compte seulement à l’issue du tir, priorité au gardien',()=>{
  const m=match(51)
  endAt(m,3,3)
  m.series.intro=false
  const dots=()=>(shotRows(m).match(/class="pgDot /g)??[]).length
  assert.equal(dots(),6)
  const shot=(team,goal)=>{
    m.series.history.push({team,player:team*3,keeper:team?2:5,result:goal?'goal':'save'})
    if(goal)m.penaltyScore[team]++
  }
  for(let i=0;i<3;i++){shot(0,i!==1);shot(1,i!==1)}
  assert.equal(dots(),8)
  shot(0,true)
  assert.equal(dots(),8)
  shot(1,false)
  assert.equal(dots(),8)
  const html=finalMarkup(m,view)
  assert.ok(html.includes(endText.tabScore(3,2)))
  assert.ok(html.includes(endText.keeper(member(2).name)))
  assert.deepEqual(result(m).stats[4],[2,1])
  assert.deepEqual(result(m).stats[0],[7,7])
  assert.deepEqual(result(m).stats[1],[7,7])
  assert.deepEqual(m.report.data.saves,[0,0])
  assert.equal(result(m).best,2)
  assert.equal(result(m).winner,0)
  assert.equal((html.match(/data-kind="penalty"/g)??[]).length,8)
  assert.equal((shotRows(m).match(/aria-label="Tir /g)??[]).length,8)
})

test('Tirs au but • à dix paires égales, seule la Coupe annonce une onzième paire',()=>{
  for(const cupRound of [undefined,0]){
    const m=match(52,{rule:'mini',rules:{penalties:true},cupRound})
    m.startShootoutForTesting()
    m.series.intro=false
    for(let i=0;i<10;i++)for(const team of [0,1]){
      m.series.history.push({team,player:team*3,keeper:team?2:5,result:'save'})
      m.penaltyShots[team]++
    }
    const label=n=>'aria-label="'+endText.kick(n)+endText.split
    const html=shotRows(m)
    assert.equal((html.match(/class="pgDot /g)??[]).length,20)
    assert.ok(html.includes(label(10)))
    assert.equal(html.includes(label(1)),cupRound===undefined)
    assert.equal(html.includes(label(11)),cupRound!==undefined)
    assert.equal((html.match(/pgDot pending/g)??[]).length,cupRound===undefined?0:2)
  }
})

test('Fin • le tableau reste disponible après une victoire au chrono ou au troisième but',()=>{
  for(const rule of ['timed','mini']){
    const m=match(33,{rule})
    endAt(m,1,0)
    assert.equal(m.phase,'end')
    assert.equal(stageOf(m,1.5),'results')
    assert.ok(finalMarkup(m,{...view,waiting:true}).includes(endText.waiting))
  }
  for(const side of [0,1]){
    const m=match(33,{rule:'mini'})
    endAt(m,side?0:3,side?3:0)
    assert.equal(m.phase,'end')
    assert.ok(m.time<DURATION)
    assert.equal(result(m).winner,side)
    assert.equal(stageOf(m,1.5),'results')
    assert.ok(finalMarkup(m,{...view,waiting:true}).includes(endText.waiting))
  }
})

test('Petit Goal • un nul à la fin du chrono reste un nul pour les deux joueurs',()=>{
  for(const duo of [undefined,'coop','versus'])for(const score of [0,1,2]){
    const m=match(19,{rule:'mini',duo})
    endAt(m,score,score)
    assert.equal(m.phase,'end')
    assert.equal(m.shootout,false)
    assert.equal(stageOf(m,0),'whistle')
    assert.equal(stageOf(m,1.5),'results')
    const r=result(m)
    assert.equal(r.winner,null)
    assert.equal(r.penalties,null)
    assert.deepEqual(r.attempts,[])
    assert.equal(r.moments.length,2*score)
    for(const side of [0,1]){
      const html=finalMarkup(m,{...view,side})
      assert.ok(html.includes(endText.draw))
      assert.equal(html.split(endText.drawResult).length-1,2)
      for(const label of ['pgWon',endText.won,endText.lost,endText.youWon,endText.youLost,endText.shootout])
        assert.ok(!html.includes(label),label)
    }
  }
})

test('Cartons et spéciales • un dribble conservé et une parade signée arrivent dans les moments clés',()=>{
  try{
    setSquads(2,3)
    const m=match(10)
    m.kickoffPending=false
    m.owner=m.boostPlayer=6
    assert.equal(m.techniques[6].kind,'dribble')
    m.events.push('boost')
    m.report.record(m,0,1/120)
    m.events.length=0
    m.time=.63
    m.report.record(m,0,1/120)
    assert.equal(m.report.data.moments.length,0)
    m.time=.65
    m.report.record(m,0,1/120)
    m.owner=-1
    m.boostPlayer=2
    assert.equal(m.techniques[2].kind,'keeper')
    m.events.splice(0,m.events.length,'boost')
    m.moves[0]={actor:2,kind:'rush'}
    m.report.record(m,0,1/120)
    m.moves[0]=null
    m.owner=2
    m.events.splice(0,m.events.length,'save')
    m.report.record(m,0,1/120)
    const html=finalMarkup(m,view)
    assert.deepEqual(result(m).moments.map(e=>e.kind),['special','special'])
    assert.ok(html.includes(m.techniques[2].name))
    assert.ok(html.includes(m.techniques[6].name))
    assert.equal(result(m).stats[4][0],1)
  }finally{setSquads(0,1)}
})

test('Pastilles et libellés • icônes distinctes, noms accessibles, bandeau anticipé et contraste de la palette',()=>{
  const m=match(7)
  m.phase='end';m.shootout=m.series.early=true
  assert.equal(stageOf(m,0),'early')
  assert.equal(stageOf(m,1.5),'results')
  m.series.history.push({team:0,player:0,keeper:5,result:'goal'},{team:1,player:3,keeper:2,result:'miss'})
  const html=shotRows(m)
  assert.ok(html.includes('Kouadio · But')&&html.includes('Konan · Manqué'))
  assert.match(html,/class="pgDot goal"[^<]*<svg[^>]*><path d="m4 12/)
  assert.match(html,/class="pgDot miss"[^<]*<svg[^>]*><path d="M5 5/)
  function luminance(hex){
    const channels=hex.match(/../g).map(v=>parseInt(v,16)/255)
    return channels.reduce((sum,c,i)=>sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0)
  }
  const pairs=['89f9d2','ffda50','fff5da','c2e7da','e9f4ee'].map(c=>[c,'145d57'])
  pairs.push(['fff5da','155853'],['ffca41','05242e'],['ff8c7c','311926'],['73f4bb','052a2b'])
  for(const [light,dark] of pairs)assert.ok((luminance(light)+.05)/(luminance(dark)+.05)>=4.5)
})
