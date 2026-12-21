import assert from 'node:assert/strict'
import test from 'node:test'
import { Match } from '../src/match.ts'
import { Charge } from '../src/charge.ts'
import { chargeAt } from '../src/specials/visual.ts'
import { decodePacket, framePacket, idle, Playback } from '../src/duoProtocol.ts'

const create=(duo='versus')=>new Match({duo,rule:'timed',control:'team',difficulty:1})
const holding={...idle(),shoot:true,shootHeld:true}

test('la charge adverse traverse la trame, même après inversion et perte de la trame intermédiaire',()=>{
  for(const flipped of [false,true]){
    const host=create(),guest=create(),charge=new Charge(),local=new Charge()
    host.restart(+flipped)
    const player=host.owner,viewer=new Playback(guest,9)
    const packet=seq=>framePacket(host,seq,5,.1,9,flipped)
    const dt=host.techniques[player].charge
    charge.apply(host,holding,dt*.179,flipped)
    const bytes=packet(1)
    assert.equal(bytes.byteLength,160)
    assert.ok(viewer.push(bytes,100))
    const draw=now=>viewer.draw(guest,now,.01,idle(),flipped?1:2)
    draw(200)
    local.apply(guest,idle(),.01,!flipped)
    assert.ok(chargeAt(guest,player,0)>0&&chargeAt(guest,player,0)<=.18)
    charge.apply(host,{...holding,shoot:false},dt*.01,flipped)
    assert.ok(viewer.push(packet(2),215))
    draw(315)
    assert.ok(chargeAt(guest,player,0)>.18)
    charge.apply(host,{...holding,shoot:false},dt*.53,flipped)
    assert.ok(viewer.push(packet(4),350))
    draw(450)
    assert.ok(Math.abs(chargeAt(guest,player,0)-charge.value)<.02)
    assert.equal(local.value,0)
    assert.equal(guest.preparation,undefined)
    assert.equal(guest.boosted,false)
    assert.equal(guest.owner,player)
    assert.equal(charge.apply(host,idle(),.01,flipped).shoot,true)
    assert.ok(viewer.push(packet(5),465))
    draw(565)
    assert.equal(chargeAt(guest,player,0),0)
  }
})

test('en coopération, seule l’intensité du geste de l’IA accompagne son identité',()=>{
  const m=create('coop'),g=create('coop')
  m.restart(1)
  m.preparation={id:m.owner,load:.79,aim:1,target:4}
  const a=framePacket(m,1,0)
  m.preparation.aim=-1
  m.preparation.target=5
  assert.deepEqual(framePacket(m,1,0),a)
  decodePacket(g,a)
  assert.ok(Math.abs(chargeAt(g,m.owner,0)-.79)<.02)
  assert.equal(g.preparation,undefined)
})

test('le tir de penalty reste masqué jusqu’à l’indice corporel',()=>{
  const m=create(),g=create()
  m.penalty(0)
  assert.ok(m.spot.strike<0)
  m.penaltyAim=-1.5
  const left=framePacket(m,4,3)
  m.penaltyAim=1.5
  assert.deepEqual(framePacket(m,4,3),left)
  decodePacket(g,left)
  assert.equal(g.penaltyAim,0)
  m.spot.strike=m.spot.tick+60
  assert.deepEqual(framePacket(m,4,3),left)
  m.spot.committed=true
  decodePacket(g,framePacket(m,5,3))
  assert.equal(g.penaltyAim,1.5)
})

test('Réseau • seconde période, prolongation et horloge au maximum, aucune prédiction pendant la pause',()=>{
  const host=create(),guest=create()
  host.secondHalf=true;host.extraTime=true;host.interval=2.5
  host.time=510
  const view=new Playback(guest)
  const bytes=framePacket(host,1,0)
  assert.ok(view.push(bytes,100))
  view.draw(guest,230,.02,{...idle(),x:1},2)
  assert.deepEqual([guest.time,guest.interval,guest.secondHalf,guest.extraTime],[510,2.5,true,true])
  const p=guest.players[guest.secondActive],expected=host.players[host.secondActive]
  assert.ok(Math.abs(p.x-expected.x)<.001)
  host.interval=0
  assert.ok(decodePacket(guest,framePacket(host,2,0)))
  assert.equal(guest.interval,0)
})
