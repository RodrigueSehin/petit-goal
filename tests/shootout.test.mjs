import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../src/match.ts'
import {verdict} from '../src/shootout/series.ts'
import {Cinema,trace} from '../src/shootout/cinema.ts'
import {DEFAULT,PETIT_GOAL,initial,modes} from '../src/shootout/modes.ts'
import {stageOf} from '../src/ui/endScreens.ts'
import {Room} from '../src/duoRoom.ts'
import {idle} from '../src/duoProtocol.ts'

const game=(seed,rule='timed',duo)=>new Match({seed,rule,control:'team',difficulty:1,duo})
test('P03 — accès direct, tirage puis première frappe dans La Santé',()=>{
  const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
  assert.match(main,/quick=params.get\('penos'\)===['"]1['"]/)
  assert.match(main,/quick&&[^\n]+openMatch\(false,true\)/)
  for(const seed of [12,12345]){
    const m=game(seed)
    assert.ok(m.startShootoutForTesting())
    const steps=new Set()
    for(let i=0;i<504;i++){
      steps.add(stageOf(m,0))
      assert.equal(m.spot,null)
      m.update(1/120)
    }
    assert.deepEqual([...steps],['whistle','draw','lineup'])
    assert.equal(stageOf(m,0),'board')
    assert.ok(m.spot)
    assert.equal(m.spot.team,m.series.first)
    assert.equal(m.spot.player,m.series.order[m.series.first][0])
    for(let i=0;i<1200&&!m.series.history.length;i++)m.update(1/120,{...idle(),shoot:i===80})
    assert.equal(m.series.history.length,1)
  }
})

test('P04 — 128 séries, au premier instant où toutes les suites ont le même vainqueur',()=>{
  for(const first of [0,1])for(let seq=0;seq<64;seq++){
    const score=[0,0],taken=[0,0]
    for(let i=0;i<6;i++){
      const side=(first+i)%2
      taken[side]++
      score[side]+=seq>>i&1
      const outcomes=new Set()
      for(let tail=0;tail<2**(5-i);tail++){
        const end=score.slice()
        for(let j=i+1;j<6;j++)end[(first+j)%2]+=tail>>(j-i-1)&1
        outcomes.add(Math.sign(end[0]-end[1]))
      }
      const sure=outcomes.size===1&&!outcomes.has(0)
      assert.deepEqual(verdict(score,taken),{over:sure,early:sure&&i<5})
      if(sure)break
    }
  }
  assert.equal(verdict([4,3],[4,3]).over,false)
  assert.equal(verdict([4,3],[4,4]).over,true)
  assert.equal(verdict([8,8],[10,10]).over,true)
})

function command(m,side,seed){
  const input=idle(),s=m.spot,n=m.series.history.length
  if(!s||s.result)return input
  if(s.team===side&&s.strike<0&&s.tick>=60&&s.tick<66)input.shot={
    u:[-.78,0,.78,1.12,-.36][(seed+n*3)%5],v:[.14,.53,.82][(seed+n)%3],
    power:.65,type:'placed',delayAfterWhistle:.5
  }
  if(s.team!==side&&!s.dive&&s.tick>=78&&s.tick<84)input.dive={u:(seed+n)%3-1,v:(seed+n*2)%3-1,tick:s.tick}
  return input
}
function movie(seed,reduced){
  const m=game(seed,'timed','versus'),movie=new Cinema()
  m.startShootoutForTesting()
  let frozen=false,replay=false,count=0
  for(let i=0;i<2600&&m.phase!=='end';i++){
    m.update(.05,command(m,0,seed),command(m,1,seed))
    const view=movie.show(m,.05,reduced)
    frozen||=view.freeze>0
    replay||=view.replay
    if(count<m.series.history.length){
      assert.equal(trace(m,m.spot,m.strikeSeed).outcome,m.series.history[count++].result)
    }
  }
  assert.equal(m.phase,'end')
  return {frozen,replay,log:m.series.history,score:m.penaltyScore,seed:m.seed}
}
test('P14 — les effets et les relectures ne modifient aucun tir ni le générateur',()=>{
  let frozen=false,replay=false
  for(let seed=1;seed<=20;seed++){
    const a=movie(seed,false),b=movie(seed,true)
    frozen||=a.frozen
    replay||=a.replay
    assert.equal(b.frozen,false)
    assert.deepEqual({...a,frozen:false},b)
  }
  assert.ok(frozen&&replay)
})

function session(seed){
  let now=0,pending=[],shots=0,dives=0,sent=0
  const flipped=seed%4>=2
  function seat(role){
    const state={count:0}
    state.pipe=new Room(role,{
      status(){},pause(){},end:msg=>assert.fail(msg),
      start:setup=>{
        const m=state.m=game(role==='host'?seed:seed+500,modes[setup.rule][0],setup.mode)
        assert.ok(m.startShootoutForTesting())
        return m
      }
    },role==='host'?{mode:'versus',level:1,flipped,rule:DEFAULT,fixture:{home:1,away:6,ground:3}}:undefined)
    return state
  }
  const a=seat('host'),b=seat('guest')
  function attach(from,to){
    from.pipe.attach({send:packet=>pending.push({due:now+150,packet,to}),close(){}})
    from.pipe.receive('{"kind":"linked"}',now)
  }
  try{
    attach(a,b);attach(b,a)
    for(;now<140000;now+=50){
      while(pending[0]?.due<=now){
        const {packet,to}=pending.shift()
        if(typeof packet==='string'&&to===b){
          const kick=JSON.parse(packet).data?.kick
          if(kick?.shot){
            assert.ok(kick.strike>=0&&kick.committed)
            sent++
          }
        }
        to.pipe.receive(packet,now)
      }
      if(!a.m||!b.m)continue
      const h=command(a.m,+flipped,seed),v=command(b.m,+!flipped,seed)
      if(h.shot||v.shot)shots++
      if(h.dive||v.dive)dives++
      const remote=a.pipe.input(now)
      a.m.update(.05,flipped?remote:h,flipped?h:remote)
      a.pipe.publish(.05,0)
      b.pipe.show(.05,v,flipped?1:2,now)
      for(const side of [a,b]){
        const m=side.m
        if(m.series.history.length===side.count)continue
        const event=m.series.history[side.count]
        assert.deepEqual(event,a.m.series.history[side.count])
        assert.equal(trace(m,m.spot,m.strikeSeed).outcome,event.result)
        assert.ok(m.spot.strike<240,'la commande doit arriver bien avant le délai automatique')
        side.count++
      }
      if(b.m.phase==='end')break
    }
    assert.equal(b.m.phase,'end')
    assert.ok(a.count>=4)
    assert.equal(sent,a.count)
    assert.equal(shots,a.count)
    assert.equal(dives,a.count)
    assert.equal(b.count,a.count)
    assert.deepEqual(b.m.penaltyScore,a.m.penaltyScore)
    assert.deepEqual(b.m.series.history,a.m.series.history)
    assert.equal(b.m.series.early,a.m.series.early)
    return a.count
  }finally{a.pipe.close(false);b.pipe.close(false)}
}
test('P15 — 50 séances sur deux instances, retard de 150 ms dans chaque sens',t=>{
  globalThis.window=globalThis
  let total=0
  for(let i=1;i<=50;i++)total+=session(i)
  t.diagnostic(total+' tirs comparés en réseau')
})
test('P16 — La Santé en 3+1, migration et choix explicite',()=>{
  const params=new URLSearchParams()
  const legacy=new Map([['pg.rule','mini']])
  const storage={getItem:key=>legacy.get(key)??null,setItem:(key,val)=>legacy.set(key,val)}
  for(const index of [initial(params),initial(params,storage)]){
    const m=game(20,modes[index][0])
    assert.equal(m.options.rule,'timed')
    for(const team of [0,1]){
      assert.equal(m.players.filter(p=>p.team===team&&!m.isKeeper(p.id)).length,3)
      assert.equal(m.players.filter(p=>p.team===team&&m.isKeeper(p.id)).length,1)
    }
  }
  assert.equal(legacy.get('pg.rule'),'timed')
  assert.equal(initial(new URLSearchParams('mode=mini&penos=1')),DEFAULT)
})

test('Deux modes dans le menu, les anciens liens pointent vers leur nouveau format',()=>{
  assert.deepEqual(modes.map(([key,title])=>[key,title]),[['timed','La Santé'],['mini','Petit Poto']])
  assert.equal(DEFAULT,0)
  assert.equal(PETIT_GOAL,1)
  for(const key of ['timed','sunday','inconnu'])assert.equal(initial(new URLSearchParams({mode:key})),DEFAULT)
  for(const key of ['three','mini']){
    const index=initial(new URLSearchParams({mode:key}))
    assert.equal(index,PETIT_GOAL)
    const m=game(24,modes[index][0])
    assert.equal(m.players.length,6)
    assert.equal(m.goalHalfWidth*2,1.65)
    assert.equal(m.hasKeepers,false)
    assert.equal(m.startShootoutForTesting(),false)
    assert.equal(initial(new URLSearchParams({mode:key,penos:'1'})),DEFAULT)
  }
})

test('Le contrôle individuel reste sur LN sans empêcher ses partenaires de tirer',()=>{
  const m=new Match({seed:42,rule:'timed',difficulty:1,control:'solo'})
  m.startShootoutForTesting()
  m.series.first=0
  assert.ok(m.series.arrange(0,[6,2,0,1]))
  m.series.skip()
  m.update(1/120)
  assert.equal(m.spot.player,6)
  assert.equal(m.active,0)
  for(let step=0;step<2600&&m.phase!=='end';step++){
    m.update(.05,command(m,0,2))
    assert.equal(m.active,0)
  }
  assert.equal(m.phase,'end')
  assert.deepEqual(m.series.history.filter(s=>!s.team).slice(0,2).map(s=>s.player),[6,2])
})
