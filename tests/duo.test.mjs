import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/match.ts'
import { idle, PeerKeys, framePacket, decodePacket, inputPacket, Playback, validSetup } from '../src/duoProtocol.ts'
import { Controls } from '../src/controls.ts'

const keys=(fields={})=>({...idle(),...fields})
const game=(duo='versus',rule='timed')=>new Match({duo,rule,control:'team',difficulty:1})
const step=1/120

test('or et cyan engagent à tour de rôle, l’autre joueur attend',()=>{
  for(const rule of ['mini','timed']){
    const m=game('versus',rule)
    for(const team of [0,1]){
      m.restart(team)
      assert.equal(m.owner,team?m.secondActive:m.active)
      assert.equal(m.awaitingKickoff,true)
      const before=m.time
      const run=keys({x:team?-1:1,sprint:true})
      m.update(.12,team?run:idle(),team?idle():run)
      assert.equal(m.time,before)
      for(let i=0;i<30;i++)m.update(step,team?idle():run,team?run:idle())
      assert.equal(m.awaitingKickoff,false)
      assert.ok(m.time>before)
      assert.ok(m.players[m.owner].vx*run.x>0)
    }
  }
})

test('J2 peut changer de joueur, passer, armer sa spéciale et tirer un penalty',()=>{
  const m=game()
  m.secondActive=4
  m.update(.02,keys({x:1}),keys({swap:true}))
  assert.equal(m.secondActive,3)
  m.restart(1)
  const target=m.passPreview(-1,0,true)
  assert.ok(m.players[target].team===1)
  m.update(step,idle(),keys({pass:true,x:-1}))
  assert.ok(m.events.includes('pass'))
  assert.equal(m.receiver,target)
  assert.equal(m.secondActive,target)
  m.restart(1)
  assert.equal(m.secondBoost,true)
  m.update(step,idle(),keys({shoot:true,boost:true,z:.55}))
  assert.ok(m.events.includes('boost'))
  assert.ok(m.ball.vx<0)
  assert.ok(m.duoPose.away>0)
  m.penalty(1)
  assert.equal(m.secondActive,m.restartPlayer)
  m.update(step,keys({shoot:true}))
  assert.equal(m.restartKind,'penalty')
  m.update(step,idle(),keys({shoot:true,x:.6}))
  assert.equal(m.restartKind,null)
  assert.ok(m.ball.vx<0)
})

test('remises de J2, sortie et relance manuelle du gardien adverse',()=>{
  const m=game()
  m.out('throw',1)
  m.update(.05,keys({pass:true}))
  assert.ok(m.restartTime>3.9)
  m.update(.05,idle(),keys({pass:true}))
  assert.ok(m.throwWindup>0)
  m.out('goalKick',1)
  assert.equal(m.secondActive,5)
  m.update(.05,idle(),keys({pass:true}))
  assert.equal(m.players[m.receiver].team,1)
  m.out('goalKick',1)
  m.update(.05,idle(),keys({swap:true}))
  assert.ok(m.keeperRoaming(5))
  m.update(.1,idle(),keys({x:-1}))
  assert.ok(m.players[5].vx<0)
})

test('ensemble, les deux humains restent distincts en passe et en défense',()=>{
  for(const rule of ['mini','timed']){
    const m=game('coop',rule)
    assert.equal(m.secondActive,1)
    m.update(.04,keys({x:1}),keys({z:-1}))
    assert.ok(m.players[1].vz<0)
    m.take(m.players[1])
    m.update(step,keys({shoot:true}),keys({x:1}))
    assert.equal(m.owner,1)
    assert.notEqual(m.active,m.secondActive)
    m.update(step,idle(),keys({pass:true}))
    assert.ok(m.events.includes('pass'))
    for(let i=0;i<1300;i++){
      m.update(step,keys({x:1,swap:i%50===0}),keys({z:.75,swap:i%42===0}))
      assert.notEqual(m.active,m.secondActive)
      assert.equal(m.players[m.active].team,0)
      if(m.secondActive>=0)assert.equal(m.players[m.secondActive].team,0)
    }
  }
})

test('le solo ignore toutes les entrées de J2',()=>{
  const opts={difficulty:1,rule:'timed',control:'team',seed:44},one=new Match(opts),two=new Match(opts)
  for(let i=0;i<1200;i++){
    const green=keys({x:.8,z:.3,shoot:i%100===0})
    one.update(step,green)
    two.update(step,green,keys({x:-1,z:1,shoot:true,swap:true}))
  }
  assert.deepEqual(one,two)
})

test('commandes partagées et renumérotation des manettes',()=>{
  globalThis.window=new EventTarget()
  globalThis.HTMLElement=class {}
  globalThis.document=Object.assign(new EventTarget(),{querySelector:()=>null,querySelectorAll:()=>[]})
  let list=[]
  navigator.getGamepads=()=>list
  const one=new Controls(),two=new Controls(true)
  one.shared=true
  for(const code of ['KeyZ','ArrowRight','KeyF','KeyK','ShiftLeft'])
    window.dispatchEvent(Object.assign(new Event('keydown',{cancelable:true}),{code}))
  const a=one.read(),b=two.read()
  assert.ok(a.x===1&&!a.z&&a.shoot&&a.shootHeld&&!a.pass&&!a.sprint)
  assert.ok(!b.x&&b.z===-1&&b.pass&&!b.shoot&&!b.shootHeld&&b.sprint)
  one.clear();two.clear()
  const pad=(id,index,x)=>({id,index,mapping:'standard',connected:true,axes:[x,0],buttons:[]})
  list=[null,pad('DualSense',1,-1)]
  assert.equal(one.read().x,0)
  assert.equal(two.read().x,-1)
  list=[pad('Xbox',0,1),pad('DualSense',1,-1)]
  assert.equal(one.read().x,1)
  assert.equal(two.read().x,-1)
  list=[null,null,pad('Xbox',2,1)]
  assert.equal(one.read().x,0)
  assert.equal(two.read().x,1)
  one.dispose();two.dispose()
})

test('paquets compacts, impulsions sans doublons et garde-fous',()=>{
  const peer=new PeerKeys()
  const one=inputPacket(keys({x:1,z:-.58,shoot:true}),1)
  assert.equal(one.byteLength,8)
  assert.equal(peer.accept(one,0),true)
  assert.equal(peer.accept(one,0),false)
  peer.accept(inputPacket(keys({x:1}),2),5)
  assert.equal(peer.read(5).shoot,true)
  assert.equal(peer.read(10).shoot,false)
  assert.equal(peer.read(456).x,0)
  assert.equal(peer.accept(new ArrayBuffer(6),500),false)
  const m=game(),n=game()
  m.update(.08,keys({x:.4}),keys({z:1}))
  m.players[6].dodge=.23;m.players[6].jump=true;m.players[4].slide=.3;m.throwAim=1
  const bytes=framePacket(m,13,2)
  assert.ok(bytes.byteLength<=160)
  assert.deepEqual(decodePacket(n,bytes),{seq:13,ack:2,approach:0,round:0,slow:false})
  assert.equal(n.players[6].dodge,.23);assert.equal(n.players[6].jump,true)
  assert.ok(Math.abs(n.players[4].slide-.3)<.01)
  assert.equal(n.throwAim,1)
  assert.equal(n.secondActive,m.secondActive)
  assert.ok(Math.abs(n.ball.x-m.ball.x)<.001)
  assert.equal(decodePacket(n,one),null)
  const view=new Playback(n)
  assert.equal(view.push(bytes,100),true)
  assert.equal(view.push(bytes,120),false)
  assert.equal(view.push(framePacket(m,14,2,0,1),130),false)
})

test('les réglages du duo acceptent uniquement La Santé et Petit Goal avec deux clubs distincts',()=>{
  const setup={mode:'versus',level:1,flipped:false,fixture:{home:0,away:4,ground:1}}
  for(const rule of [0,1]){
    assert.equal(validSetup({...setup,rule}),true)
    assert.equal(validSetup({...setup,rule,mode:'coop'}),false)
    assert.equal(validSetup({...setup,rule,fixture:{...setup.fixture,away:0}}),false)
  }
  for(const rule of [-1,0.5,2,3,'1',null])assert.equal(validSetup({...setup,rule}),false)
})
