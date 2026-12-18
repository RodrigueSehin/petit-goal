import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.ts'
import { Room, incompatible } from '../src/duoRoom.ts'
import { idle, Events, GAME_VERSION, PROTOCOL } from '../src/duoProtocol.ts'
import { launcherRole, packOffer, unpackOffer } from '../src/duoLink.ts'

globalThis.window=globalThis
const fixture={home:1,away:6,ground:3}
const options=()=>({mode:'versus',level:1,flipped:false,rule:2,fixture})
const linked='{"kind":"linked"}',lost='{"kind":"lost"}'
const noop=()=>{}
function actor(role){
  const state={events:[],status:'',paused:false,starts:0}
  state.pipe=new Room(role,{
    status:text=>state.status=text,
    start:setup=>{
      state.starts++
      state.setup=setup
      return state.game=new Match({rule:'timed',control:'team',difficulty:setup.level,duo:setup.mode,seed:7})
    },
    pause:stop=>state.paused=stop,
    end:message=>state.end=message,
  },role==='host'?options():undefined)
  return state
}
function duo(t){
  const a=actor('host'),b=actor('guest')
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
  assert.deepEqual(a.setup.fixture,b.setup.fixture)
  a.pipe.close()
  assert.match(b.end,/quitté/)
})

test('les deux appareils interrompent la poignée de main en cas de version différente',t=>{
  const [a,b]=duo(t)
  a.pipe.attach({send:b.pipe.receive,close:noop})
  b.pipe.attach({send:a.pipe.receive,close:noop})
  a.pipe.receive(JSON.stringify({kind:'hello',version:GAME_VERSION,protocol:PROTOCOL+1}))
  assert.equal(a.end,incompatible)
  assert.equal(b.end,incompatible)
  assert.equal(a.starts,0)
})

test('retour de l’invité avant 30 s, dernier score et positions rétablis, puis expiration',t=>{
  const [a,b]=duo(t)
  join(a,b)
  a.game.score[0]=2
  a.game.players[2].z=.8
  const then=performance.now()
  a.pipe.receive(lost,then);b.pipe.receive(lost,then)
  assert.ok(a.paused&&b.paused)
  assert.equal(a.pipe.canResume(),false)
  b.pipe.receive(linked,then+19500)
  assert.equal(a.pipe.canResume(),true)
  assert.deepEqual(b.game.score,[2,0])
  assert.equal(b.game.players[2].z,.8)
  a.pipe.receive(lost,then+20500)
  a.pipe.check(then+50501)
  assert.match(a.end,/30 s/)
})

test('aucune expiration tant que les deux QR ne sont pas échangés',t=>{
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

test('codes WebRTC compacts, IPv4 privée et mDNS, exclusion des relais',()=>{
  const raw=['a=setup:actpass','a=mid:0','a=ice-ufrag:AB12','a=ice-pwd:'+'j'.repeat(22),
    'a=fingerprint:sha-256 '+Array(32).fill('F6').join(':'),
    'a=candidate:3423 1 udp 2122250001 192.168.4.5 51234 typ host',
    'a=candidate:3424 1 udp 2122250000 test.local 51235 typ host',
    'a=candidate:3425 1 udp 2122250001 17.0.0.12 50445 typ srflx'].join('\r\n')
  const qr=packOffer(raw,'host')
  assert.ok(qr.length<130)
  assert.equal(unpackOffer(qr,'guest').type,'offer')
  const {sdp}=unpackOffer(qr,'guest')
  assert.match(sdp,/192\.168\.4\.5 51234 typ host/)
  assert.match(sdp,/test\.local 51235 typ host/)
  assert.doesNotMatch(sdp,/srflx|17\.0\.0\.12/)
  assert.throws(()=>unpackOffer(qr,'host'))
  assert.throws(()=>unpackOffer(qr.replace('192.168.4.5','17.0.0.12'),'guest'))
  assert.equal(unpackOffer(packOffer(raw.replace('actpass','passive'),'guest'),'host').type,'answer')
  assert.equal(launcherRole(new URL('https://site.invalid/#duo-host')),null)
  const path='/p/'+'x'.repeat(24)
  assert.equal(launcherRole(new URL('http://127.0.0.1:41117'+path+'#duo-host')),'host')
  assert.equal(launcherRole(new URL('http://192.168.1.4:41117'+path+'#duo-guest')),'guest')
})
