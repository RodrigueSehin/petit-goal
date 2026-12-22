import assert from 'node:assert/strict'
import test from 'node:test'
import {CELEBRATION,Match,PITCH,SMALL_PITCH} from '../src/match.ts'
import {EXTRA_SECONDS,matchRules} from '../src/matchRules.ts'
import {decodePacket,framePacket} from '../src/duoProtocol.ts'
import {Cinema} from '../src/shootout/cinema.ts'
import {applySituation,orderChange,situation} from '../src/shootout/link.ts'
import {intro} from '../src/ui/endScreens.ts'
import {result,validReport} from '../src/ui/report.ts'
import {decisif} from '../src/vfx/familles/buts-regles.ts'

const dt=1/120
const idle={x:0,z:0,pass:false,shoot:false,sprint:false,swap:false}
const create=(rule,rules,options)=>new Match({rule,difficulty:1,control:'team',duo:'versus',seed:52,rules,...options})

// Avancer l'horloge jusqu'au dernier pas physique sans fabriquer le coup de
// sifflet, les buts, les changements de période ou les décisions du gardien.
function boundary(m,second,scorer){
  m.kickoffPending=false
  m.elapsed=second*120-1
  if(scorer!==undefined){
    const dir=scorer?-1:1
    m.owner=-1
    m.lastKick=scorer?3:0
    Object.assign(m.ball,{x:dir*(m.pitch.halfLength+.15),y:m.crossbar/2,z:0,vx:dir*20,vz:0,vy:0})
  }
  m.update(dt)
  assert.equal(m.time,second)
  if(scorer!==undefined){
    assert.equal(m.phase,'goal')
    assert.deepEqual(m.events,['goal'])
    for(let i=0;i<Math.round(CELEBRATION/dt);i++)m.update(dt)
  }
}

function resume(m,team){
  assert.equal(m.interval,3)
  assert.equal(m.owner,-1)
  assert.equal(m.restartKind,null)
  assert.ok(m.players.every(p=>!p.vx&&!p.vz&&!p.kick))
  const positions=structuredClone(m.players),time=m.time,stats=structuredClone(m.report.data)
  const keys={...idle,x:1,shoot:true,sprint:true}
  for(let i=0;i<11;i++)m.update(.25,keys,keys)
  assert.ok(Math.abs(m.interval-.25)<1e-8)
  assert.deepEqual(m.players,positions)
  m.update(.25,keys,keys)
  assert.equal(m.interval,0)
  assert.equal(m.time,time)
  assert.deepEqual(m.report.data,stats)
  assert.equal(m.owner,team*3)
  assert.equal(m.ball.x,0)
  assert.equal(m.ball.z,0)
  assert.equal(m.awaitingKickoff,m.options.duo==='versus'||team===0)
}

test('Règles • valeurs historiques, normalisation et personnalisation indépendante des deux terrains',()=>{
  assert.deepEqual(create('timed').rules,{seconds:180,goals:0,halves:false,extra:false,penalties:true})
  assert.deepEqual(create('mini').rules,{seconds:180,goals:3,halves:false,extra:false,penalties:false})
  const bad={seconds:91,goals:-5,halves:'oui',extra:1,penalties:'non'}
  assert.deepEqual(create('timed',bad).rules,matchRules('timed'))
  const rules={seconds:480,goals:10,halves:true,extra:true,penalties:false}
  const m=create('timed',rules)
  assert.deepEqual(m.rules,rules)
  rules.goals=2
  assert.equal(m.rules.goals,10)
  assert.equal(m.options.rules.goals,10)
  assert.ok(create('mini',rules,{cupRound:0}).rules.penalties)
  const free=create('timed',{seconds:0,goals:0,halves:true,extra:true,penalties:true})
  assert.deepEqual(free.rules,{seconds:0,goals:3,halves:false,extra:false,penalties:false})
})

test('Règles • sans limite de temps, seule la cible de buts termine le match',()=>{
  for(const rule of ['mini','timed']){
    const m=create(rule,{seconds:0,goals:4})
    m.score[0]=2
    boundary(m,180,0)
    assert.equal(m.phase,'play')
    assert.equal(m.shootout,false)
    assert.equal(decisif(m),false)
    boundary(m,610,0)
    assert.equal(m.phase,'end')
    assert.ok(decisif(m))
    assert.deepEqual(m.score,[4,0])
  }
})

test('Règles • cible prioritaire sur la pause et le temps, zéro désactive la cible historique',()=>{
  for(const t of [45,90]){
    const m=create('timed',{seconds:90,goals:2,halves:true,extra:true})
    m.score[1]=1
    boundary(m,t,1)
    assert.equal(m.phase,'end')
    assert.equal(m.interval,0)
    assert.ok(!m.shootout&&!m.extraTime)
    assert.deepEqual(m.score,[0,2])
  }
  const m=create('mini',{seconds:120,goals:0,penalties:false})
  m.score[0]=2
  boundary(m,75,0)
  assert.equal(m.phase,'play')
  assert.equal(decisif(m),false)
  boundary(m,120)
  assert.equal(m.phase,'end')
})

test('Règles • mi-temps, reprise adverse, prolongation unique puis nul ou tirs au but',()=>{
  for(const rule of ['mini','timed'])for(const penalties of [false,true]){
    const m=create(rule,{seconds:90,halves:true,extra:true,penalties,goals:0})
    boundary(m,45)
    assert.ok(m.secondHalf&&!m.extraTime)
    resume(m,1)
    m.update(.25,{...idle,x:1},idle)
    assert.equal(m.time,45)
    m.update(dt,idle,{...idle,x:-1})
    assert.ok(m.time>45)
    boundary(m,90)
    assert.ok(m.secondHalf&&m.extraTime&&!m.shootout)
    resume(m,0)
    boundary(m,90+EXTRA_SECONDS-1)
    assert.equal(m.phase,'play')
    boundary(m,90+EXTRA_SECONDS)
    assert.equal(m.extraTime,true)
    assert.equal(m.interval,0)
    assert.equal(m.shootout,penalties)
    assert.equal(m.series.intro,penalties)
    assert.equal(m.phase,penalties?'play':'end')
  }
})

test('Règles • égalisation au dernier instant, prolongation sans mi-temps, victoire après prolongation',()=>{
  const m=create('timed',{seconds:120,extra:true},{duo:undefined})
  m.score[0]=1
  boundary(m,120,1)
  assert.ok(m.extraTime&&!m.secondHalf)
  resume(m,1)
  boundary(m,125,0)
  assert.ok(decisif(m))
  assert.equal(m.phase,'play')
  boundary(m,150)
  assert.equal(m.phase,'end')
  assert.equal(m.shootout,false)
  assert.deepEqual(m.score,[2,1])
  const leading=create('timed',{seconds:90,extra:true})
  boundary(leading,90,1)
  assert.ok(!leading.extraTime&&!leading.shootout)
  assert.equal(leading.phase,'end')
})

test('Règles • la pause annule une passe en cours et ne crée pas de passe décisive à la reprise',()=>{
  const m=create('timed',{seconds:90,halves:true})
  m.kickoffPending=false
  m.owner=-1
  m.lastKick=4
  m.events.push('pass')
  m.report.record(m,0,dt)
  boundary(m,45)
  resume(m,1)
  m.update(dt,idle,{...idle,x:-1})
  boundary(m,52,1)
  assert.equal(m.report.assists[4],0)
  assert.equal(m.report.goals[3],1)
  assert.deepEqual(m.score,[0,1])
})

test('Petit Poto • terrain réglementaire, ordre synchronisé à trois et mort subite avec les six joueurs du match',()=>{
  const m=create('mini',{seconds:90,halves:true,extra:true,penalties:false},{cupRound:1})
  const players=m.players.slice()
  assert.equal(m.pitch,SMALL_PITCH)
  assert.equal(m.hasKeepers,false)
  boundary(m,45)
  resume(m,1)
  boundary(m,90)
  resume(m,0)
  boundary(m,120)
  assert.ok(m.shootout&&m.series.intro&&m.hasKeepers)
  assert.equal(m.pitch,PITCH)
  assert.equal(m.goalHalfWidth,PITCH.goalHalfWidth)
  assert.equal(m.crossbar,PITCH.crossbar)
  assert.deepEqual(m.series.order.map(ids=>ids.slice().sort()),[[0,1,2],[3,4,5]])
  assert.equal(m.series.arrange(0,[0,1,6]),false)
  assert.equal(m.series.arrange(1,[3,4,4]),false)
  assert.ok(m.series.arrange(0,[1,0,2]))
  orderChange(m,0,2,0)
  orderChange(m,0,3,1)
  assert.deepEqual(m.series.order[0],[2,1,0])
  const markup=intro(m,{side:0,local:true},'lineup')
  assert.equal(markup.match(/data-place=/g)?.length,6)
  const remote=new Match(m.options)
  assert.ok(decodePacket(remote,framePacket(m,1,0)))
  assert.ok(remote.shootout&&remote.secondHalf&&remote.extraTime)
  assert.equal(remote.pitch,PITCH)
  const packet=structuredClone(situation(m))
  assert.ok(applySituation(remote,packet))
  assert.deepEqual(remote.series.order,m.series.order)
  assert.equal(applySituation(remote,{...packet,order:[[0,1,6],[3,4,5]]}),false)
  assert.equal(applySituation(remote,{...packet,order:[[0,1,2,6],[3,4,5,7]]}),false)
  const report=structuredClone(m.report.data),cinema=new Cinema()
  let replay=false
  m.series.skip()
  for(let i=0;i<2000&&m.phase!=='end';i++){
    const s=m.spot,a={...idle,skipEntry:true},b={...a}
    if(s&&!s.result){
      const attacker=s.team?b:a,guard=s.team?a:b
      if(s.strike<0)attacker.shot={u:s.team&&m.series.history.length>=6?.72:1.12,v:.5,power:.62}
      if(!s.dive)guard.dive={u:-1,v:0}
    }
    m.update(.05,a,b)
    const take=cinema.show(m,.05,false)
    if(take.replay){
      replay=true
      assert.ok(take.match.secondHalf&&take.match.extraTime)
      assert.equal(take.match.pitch,PITCH)
    }
  }
  assert.ok(replay)
  assert.equal(m.phase,'end')
  assert.equal(m.players.length,6)
  assert.ok(players.every((p,i)=>p===m.players[i]))
  assert.deepEqual(m.score,[0,0])
  assert.deepEqual(m.penaltyScore,[0,1])
  assert.deepEqual(m.penaltyShots,[4,4])
  assert.deepEqual(m.report.data,report)
  assert.ok(validReport(m.report.data))
  for(const team of [0,1]){
    const shots=m.series.history.filter(h=>h.team===team)
    assert.deepEqual(shots.map(h=>h.player),[...m.series.order[team],m.series.order[team][0]])
    assert.ok(shots.every(h=>h.keeper===(team?2:5)))
  }
  assert.equal(result(m).winner,1)
})

test('Petit Poto • les arrêts des deux gardiens de circonstance sont comptés une fois',()=>{
  const m=create('mini',{seconds:90,penalties:true})
  m.report.data.saves[1]=2
  assert.ok(m.startShootoutForTesting())
  m.series.skip()
  for(let i=0;i<500&&m.series.history.length<2;i++){
    const s=m.spot,a={...idle,skipEntry:true},b={...a}
    if(s&&!s.result){
      if(s.strike<0)(s.team?b:a).shot={u:0,v:.43,power:.08}
      if(!s.dive)(s.team?a:b).dive={u:0,v:0}
    }
    m.update(.05,a,b)
  }
  assert.equal(m.series.history.length,2)
  assert.ok(m.series.history.every(h=>h.result==='save'&&h.keeper===(h.team?2:5)))
  const first=result(m)
  assert.deepEqual(first.stats[4],[1,3])
  assert.deepEqual(result(m).stats,first.stats)
  assert.deepEqual(m.report.data.saves,[0,2])
  assert.ok(m.report.goals.every(n=>n===0))
  assert.ok(m.placeForTraining(0,0,0))
  assert.equal(m.pitch,SMALL_PITCH)
  assert.equal(m.hasKeepers,false)
})

test('Règles • la dernière parade compte avant la mi-temps, la prolongation et les tirs au but',()=>{
  for(const team of [0,1])for(const speed of [12,22])for(const transition of ['halves','extra','penalties']){
    const m=create('timed',{seconds:90,[transition]:true})
    const id=team?5:2,keeper=m.players[id],dir=team?-1:1
    m.owner=-1
    m.lastKick=team?0:3
    Object.assign(m.ball,{x:keeper.x+.28*dir,y:.8,z:0,vx:-speed*dir,vy:0,vz:0})
    boundary(m,transition==='halves'?45:90)
    assert.deepEqual(m.events,['save'])
    assert.ok(transition==='penalties'?m.shootout:m.interval>0)
    assert.equal(m.owner,-1)
    assert.equal(m.report.data.saves[team],1)
    assert.equal(m.report.data.points[id],1)
    assert.equal(m.report.data.target[1-team],1)
    m.update(.25)
    assert.equal(result(m).stats[4][team],1)
  }
})
