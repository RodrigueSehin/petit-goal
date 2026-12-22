import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.ts'
import { DEFAULT, PETIT_GOAL, modes } from '../src/shootout/modes.ts'
import { Room, incompatible } from '../src/duoRoom.ts'
import { idle, Events, GAME_VERSION, PROTOCOL, validSetup } from '../src/duoProtocol.ts'
import { STADIUMS } from '../src/stadiums.ts'

globalThis.window=globalThis
const fixture={home:1,away:6,ground:3}
const options=(rule=DEFAULT)=>({mode:'versus',level:1,flipped:false,rule,fixture})
const linked='{"kind":"linked"}',lost='{"kind":"lost"}'
const noop=()=>{}
test('Wi-Fi • les deux règles acceptent les seize terrains et les seize clubs',()=>{
  for(const rule of [DEFAULT,PETIT_GOAL]){
    const accepts=(ground,home=11,away=12)=>validSetup({...options(rule),fixture:{home,away,ground}})
    for(const [i,stadium] of STADIUMS.entries())assert.ok(accepts(i),stadium.name)
    for(const bad of [-1,1.5,STADIUMS.length])assert.equal(accepts(bad),false)
    for(let id=0;id<16;id++)assert.ok(accepts(11,id,(id+1)%16))
    for(const bad of [-1,1.5,16])assert.equal(accepts(11,bad),false)
    assert.equal(accepts(11,11,11),false)
  }
})
function actor(role,rule){
  const state={events:[],status:'',paused:false,starts:0}
  state.pipe=new Room(role,{
    status:text=>state.status=text,
    start:setup=>{
      state.starts++
      state.setup=setup
      return state.game=new Match({rule:modes[setup.rule][0],control:'team',difficulty:setup.level,duo:setup.mode,seed:7})
    },
    pause:stop=>state.paused=stop,
    end:message=>state.end=message,
  },role==='host'?options(rule):undefined)
  return state
}
function duo(t,rule){
  const a=actor('host',rule),b=actor('guest')
  t.after(()=>{a.pipe.close(false);b.pipe.close(false)})
  return [a,b]
}
function join(a,b){
  a.pipe.attach({send:b.pipe.receive,close:noop})
  b.pipe.attach({send:a.pipe.receive,close:noop})
  a.pipe.receive(linked);b.pipe.receive(linked)
}

test('mêmes réglages chez les deux joueurs, pause et revanche à côtés inversés',t=>{
  const [a,b]=duo(t)
  join(a,b)
  assert.deepEqual(b.setup,options())
  const weather=a.game.weatherSeed
  assert.equal(weather,b.game.weatherSeed)
  assert.equal(a.starts,1)
  b.pipe.visible(false)
  assert.equal(a.paused,true)
  assert.equal(b.paused,true)
  assert.equal(a.pipe.canResume(),false)
  b.pipe.visible(true)
  assert.equal(a.pipe.canResume(),true)
  a.pipe.pause(false)
  assert.equal(b.paused,false)
  a.game.phase='end'
  b.pipe.restart(true)
  assert.equal(a.starts,1)
  assert.ok(b.pipe.waitingRematch)
  a.pipe.restart(true)
  assert.equal(a.starts,2)
  assert.equal(b.starts,2)
  assert.ok(a.setup.flipped&&b.setup.flipped)
  assert.notEqual(a.game.weatherSeed,weather)
  assert.equal(a.game.weatherSeed,b.game.weatherSeed)
  assert.deepEqual(a.setup.fixture,b.setup.fixture)
  a.pipe.close()
  assert.match(b.end,/quitté/)
})

for(const [rule,code,keepers] of [[DEFAULT,'timed',true],[PETIT_GOAL,'mini',false]]){
  test(modes[rule][1]+' • les deux appareils appliquent la même règle en cas de nul à 3 min',t=>{
    const [host,guest]=duo(t,rule)
    join(host,guest)
    host.game.elapsed=180*120-1
    host.game.score=[2,2]
    host.game.update(1/120,{...idle(),x:1})
    host.pipe.publish(.05,0)
    guest.pipe.show(1/120,idle(),2,performance.now())
    for(const {game} of [host,guest]){
      assert.equal(game.options.rule,code)
      assert.equal(game.hasKeepers,keepers)
      assert.equal(game.time,180)
      assert.deepEqual(game.score,[2,2])
      assert.equal(game.phase,keepers?'play':'end')
      assert.equal(game.shootout,keepers)
      assert.equal(game.series.intro,keepers)
    }
  })
}

test('Petit Poto • le troisième but termine la rencontre sur les deux appareils avant 3 min',t=>{
  const [host,guest]=duo(t,PETIT_GOAL)
  join(host,guest)
  const m=host.game
  Object.assign(m,{score:[2,2],owner:-1,lastKick:3,kickoffPending:false,age:.36})
  Object.assign(m.ball,{x:-(m.pitch.halfLength+.15),z:0,y:.35,vx:-20,vz:0,vy:0})
  m.update(1/120)
  assert.equal(m.phase,'goal')
  m.celebration=0
  m.update(1/120)
  host.pipe.publish(.05,0)
  guest.pipe.show(1/120,idle(),2,performance.now())
  for(const {game} of [host,guest]){
    assert.deepEqual(game.score,[2,3])
    assert.ok(game.time<180)
    assert.equal(game.phase,'end')
    assert.equal(game.shootout,false)
  }
})

for(const protocol of [5,6,7,8,PROTOCOL+1])test('les deux appareils refusent le protocole incompatible '+protocol,t=>{
  const [a,b]=duo(t)
  a.pipe.attach({send:b.pipe.receive,close:noop})
  b.pipe.attach({send:a.pipe.receive,close:noop})
  a.pipe.receive(JSON.stringify({kind:'hello',version:GAME_VERSION,protocol}))
  assert.equal(a.end,incompatible)
  assert.equal(b.end,incompatible)
  assert.equal(a.starts,0)
})

test('retour de l’invité avant 10 s, dernier score et positions rétablis, puis expiration',t=>{
  const [a,b]=duo(t)
  join(a,b)
  a.game.score[0]=2
  a.game.players[2].z=.8
  const then=performance.now()
  a.pipe.receive(lost,then);b.pipe.receive(lost,then)
  assert.ok(a.paused&&b.paused)
  assert.equal(a.pipe.canResume(),false)
  b.pipe.receive(linked,then+9500)
  assert.equal(a.pipe.canResume(),true)
  assert.deepEqual(b.game.score,[2,0])
  assert.equal(b.game.weatherSeed,a.game.weatherSeed)
  assert.equal(b.game.players[2].z,.8)
  a.pipe.receive(lost,then+10500)
  a.pipe.check(then+20501)
  assert.match(a.end,/10 s/)
})

test('pas de chronomètre de reprise avant la première connexion',t=>{
  const [a,b]=duo(t)
  a.pipe.attach({send:noop,close:noop})
  b.pipe.attach({send:noop,close:noop})
  for(const p of [a,b]){
    p.pipe.check(1000000)
    p.pipe.check(1100000)
    assert.equal(p.end,undefined)
    assert.equal(p.pipe.disconnected,false)
  }
})

test('événements rejoués dans l’ordre après une perte, sans doublons',()=>{
  const tx=new Events(),rx=new Events(),received=[]
  tx.add(['goal']);tx.add(['card']);tx.add(['end'])
  const messages=[...tx.packets()].map(p=>JSON.parse(p))
  for(const n of [2,0,0,2,1,2,0]){
    const m=messages[n]
    tx.ack(rx.receive(m.seq,m.events,events=>received.push(...events)))
  }
  assert.deepEqual(received,['goal','card','end'])
  assert.equal([...tx.packets()].length,0)
})

// Le canal SCTP de contrôle est fiable. Ici on maltraite aussi les ACK et
// les événements en plus des instantanés sans perturber la poignée de main.
for(const delay of [50,150,300])for(const percent of [0,5,20]){
  test('synchronisation à '+delay+' ms aller et '+percent+' % de pertes',t=>{
    const [host,guest]=duo(t)
    const queue=[]
    let now=0,seq=0
    const output=other=>({send(value,fast){
      const kind=typeof value==='string'?JSON.parse(value).kind:''
      if((fast||kind==='events'||kind==='ack')&&((++seq*37)%100)<percent)return
      queue.push({at:now+delay,other,value})
    },close:noop})
    host.pipe.attach(output(guest))
    guest.pipe.attach(output(host))
    host.pipe.receive(linked,0);guest.pipe.receive(linked,0)
    let steps=0,moved=false,peak=0,last
    for(;now<=7200;now+=1000/60){
      while(queue.length&&queue[0].at<=now){
        const {other,value}=queue.shift()
        other.pipe.receive(value,now)
      }
      if(!guest.game||!host.game)continue
      guest.pipe.show(1/60,{...idle(),z:steps<32?.65:0},2,now)
      const m=host.game,g=guest.game
      guest.events.push(...g.events)
      if(steps<82){
        const p=g.players[3]
        if(last!==undefined&&steps>14)peak=Math.max(peak,Math.abs(last-p.z))
        last=p.z
      }
      if(steps<95){
        m.update(1/60,{...idle(),x:1},host.pipe.input(now))
        moved||=m.players[3].vz>.5
      }else{
        m.events.length=0
        if(steps===95){m.events.push('tackle','dodge');m.players[1].dodge=.22}
        if(steps===124){m.score[0]=1;m.phase='goal';m.events.push('goal')}
        if(steps===160){m.phase='end';m.events.push('end')}
      }
      host.events.push(...m.events)
      if(steps<=160)host.pipe.publish(1/60,0)
      if(steps%30===0){host.pipe.check(now);guest.pipe.check(now)}
      steps++
    }
    assert.ok(moved)
    assert.ok(peak<.35,'écart maximal de déplacement '+peak)
    assert.deepEqual(host.game.score,guest.game.score)
    assert.deepEqual(guest.game.score,[1,0])
    assert.equal(guest.game.phase,'end')
    assert.equal(guest.game.players[1].dodge,.22)
    assert.deepEqual(guest.events,host.events)
  })
}

test('Une invitation perdue est renvoyée sans réinitialiser la sélection locale',t=>{
  const messages=[]
  let openings=0
  const host=new Room('host',{choose:()=>openings++,status:noop,end:noop,pause:noop,start:noop},options())
  t.after(()=>host.close(false))
  host.attach({send:s=>messages.push(JSON.parse(s)),close:noop})
  const hello=JSON.stringify({kind:'hello',version:GAME_VERSION,protocol:PROTOCOL})
  host.receive(hello);host.receive(hello)
  assert.equal(openings,1)
  assert.deepEqual(messages.map(p=>p.kind),['choose','choose'])
  assert.deepEqual(messages[0],messages[1])
})

test('Réseau • règles de l’hôte contrôlées avant d’ouvrir le match',()=>{
  const setup={mode:'versus',rule:1,level:1,fixture:{home:11,away:12,ground:11},flipped:false}
  const rules={seconds:480,halves:true,goals:4,extra:true,penalties:true}
  assert.ok(validSetup({...setup,rules}))
  for(const bad of [{seconds:89},{seconds:481},{goals:1},{goals:11},{seconds:0,goals:0},{extra:'yes'},{halves:1},{penalties:null}]){
    assert.equal(validSetup({...setup,rules:{...rules,...bad}}),false)
  }
})
