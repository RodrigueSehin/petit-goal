import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { Controls } from '../src/controls.ts'
import { Charge } from '../src/charge.ts'
import { Approach } from '../src/approach.ts'
import { Practice, drills, lessons, freePlay } from '../src/training.ts'
import { CELEBRATION, DURATION } from '../src/match.ts'

// Seuls les points de réception des événements clavier remplacent le navigateur.
// Ni les joueurs ni le ballon ne sont déplacés par les tests.
let controls
beforeEach(()=>{
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{querySelector:()=>null,querySelectorAll:()=>[]})
  globalThis.HTMLElement=class extends EventTarget {}
  controls=new Controls()
})
afterEach(()=>{
  controls.dispose()
  delete globalThis.window
  delete globalThis.document
  delete globalThis.HTMLElement
})

const labels={pass:'J',shoot:'K',run:'Maj'}
const emit=(type,code)=>window.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code}))

function session(step,difficulty=1,hz=60){
  controls.clear()
  const practice=new Practice(step,difficulty),m=practice.match
  const power=new Charge(),approach=new Approach(),dt=1/hz
  const events=[]
  let held=[],next,frames=0
  const tick=(...keys)=>{
    for(const code of held)if(!keys.includes(code))emit('keyup',code)
    for(const code of keys)if(!held.includes(code))emit('keydown',code)
    held=keys
    const input=controls.read()
    m.update(dt,approach.apply(m,power.apply(m,input,dt),dt))
    events.push(...m.events)
    frames++
    next=practice.observe(dt)
    if(next!==undefined)assert.notEqual(m.phase,'goal','attendre la fin de la célébration')
  }
  function run(seconds,...keys){
    for(let i=0;i<Math.ceil(seconds*hz)&&next===undefined;i++)tick(...keys)
  }
  function finish(won=true){
    run(8)
    const expected=won&&step===5?drills.length:step+Number(won)
    assert.equal(practice.won,won,drills[step]+'  '+events.join(' '))
    assert.equal(next,expected,'prochaine étape après '+drills[step])
    assert.equal(practice.hint(labels),practice.result)
    if(won)assert.ok(practice.result.includes(lessons[expected]))
    else assert.equal(practice.result,'On reprend !')
  }
  return {practice,m,tick,run,finish,events,power,get next(){return next},get elapsed(){return frames*dt}}
}

function allSettings(check){
  for(const difficulty of [0,1,2])for(const hz of [30,60,144])check(difficulty,hz)
}

test('lecture des six consignes • aucune relance automatique, aucun déplacement ni échec avant la première action',()=>{
  assert.equal(freePlay,6)
  for(let step=0;step<freePlay;step++){
    const {practice,m,run,events}=session(step)
    const initial=JSON.stringify([m.players,m.ball,m.owner,m.active])
    const message=practice.hint(labels)
    run(5)
    run(.5,'ShiftLeft')
    if(step===2){
      run(4,'ArrowRight')
      assert.equal(m.keeperRelease,3)
    }
    assert.equal(JSON.stringify([m.players,m.ball,m.owner,m.active]),initial)
    assert.equal(practice.hint(labels),message)
    assert.equal(practice.result,'')
    assert.deepEqual(events,[])
  }
})

test('01 • LN gagne cinq mètres balle au pied',()=>allSettings((level,hz)=>{
  const {practice,m,run,finish}=session(0,level,hz)
  run(.75,'ArrowRight')
  assert.match(practice.hint(labels),/[1-4] \/ 5 m/)
  run(.85,'ArrowRight')
  assert.equal(m.owner,0)
  assert.ok(m.players[0].x>=-2)
  finish()
}))

test('02 • une pression sur J atteint Aïcha, même au-dessus de la fréquence physique',()=>allSettings((level,hz)=>{
  const {practice,m,tick,run,events,finish}=session(1,level,hz)
  tick('KeyJ')
  run(.12)
  assert.equal(m.receiver,1)
  assert.equal(practice.result,'','attendre le contrôle de la passe')
  run(1)
  assert.equal(m.owner,1)
  assert.equal(m.active,1)
  assert.deepEqual(events,['pass'])
  finish()
}))

test('03 • la Flèche d’Yvan atteint chacun des trois partenaires après une longue lecture',()=>allSettings((level,hz)=>{
  for(const [aim,receiver] of [['ArrowUp',0],['ArrowDown',1],['ArrowRight',6]]){
    const {practice,m,run,events,finish,power}=session(2,level,hz)
    run(4)
    assert.equal(m.owner,2)
    assert.equal(m.catchPose,1)
    assert.equal(m.keeperRoaming(2),false)
    assert.equal(m.keeperRelease,3)
    run(.34,aim,'KeyK')
    assert.ok(power.value>.5&&power.value<1)
    assert.deepEqual(events,[])
    run(.34,aim,'KeyK')
    assert.deepEqual(events,['pass','boost'])
    assert.equal(m.boostPlayer,2)
    assert.equal(m.receiver,receiver)
    assert.equal(practice.result,'','la spéciale doit aussi être reçue')
    run(.9)
    assert.equal(m.owner,receiver)
    finish()
  }
}))

test('03 • déposer la balle avec L, puis réussir la Flèche depuis le sol',()=>allSettings((level,hz)=>{
  const {practice,m,run,events,finish}=session(2,level,hz)
  for(const drop of ['L','L1','LB','Poser']){
    assert.ok(practice.hint({...labels,drop}).includes(drop))
  }
  run(4,'ArrowUp')
  run(.05,'KeyL')
  assert.equal(m.owner,2)
  assert.equal(m.catchPose,0)
  assert.equal(m.keeperRoaming(2),true)
  assert.equal(m.keeperRelease,0)
  assert.doesNotMatch(practice.hint(labels),/poser/i)
  run(3.2)
  assert.deepEqual(events,[])
  assert.equal(practice.result,'')
  run(.7,'KeyK')
  assert.deepEqual(events,['pass','boost'])
  finish()
}))

test('04 • une direction seule permet à Yvan de franchir la médiane sans relance imposée',()=>allSettings((level,hz)=>{
  const {practice,m,run,events,finish}=session(3,level,hz)
  const start=m.players[2].x
  assert.equal(m.owner,2)
  assert.equal(m.active,2)
  assert.equal(m.catchPose,0)
  assert.equal(m.keeperRoaming(2),true)
  assert.equal(m.keeperRelease,0)
  assert.equal(practice.hint(labels),'Franchis la ligne médiane avec Yvan')
  run(.1,'ArrowRight')
  assert.ok(m.players[2].x>start)
  // Le moteur tourne déjà. Même immobile pendant plus de trois secondes,
  // Yvan reste libre de repartir au pied.
  run(4)
  assert.equal(m.owner,2)
  assert.equal(m.keeperRoaming(2),true)
  assert.equal(m.keeperRelease,0)
  assert.equal(practice.result,'')
  run(5.2,'ArrowRight')
  assert.ok(m.players[2].x>0)
  assert.equal(m.owner,2)
  assert.deepEqual(events,[])
  finish()
}))

test('04 • le sprint accélère la course sans changer la possession ni le rôle d’Yvan',()=>{
  const normal=session(3)
  normal.run(1,'ArrowRight')
  const sprint=session(3)
  sprint.run(1,'ArrowRight','ShiftLeft')
  assert.ok(sprint.m.players[2].x>normal.m.players[2].x)
  for(const {m,events} of [normal,sprint]){
    assert.equal(m.owner,2)
    assert.equal(m.keeperRoaming(2),true)
    assert.equal(m.keeperRelease,0)
    assert.deepEqual(events,[])
  }
})

test('05 • le maintien de K déclenche une seule Banane d’Aïcha et infléchit la trajectoire',()=>allSettings((level,hz)=>{
  const {practice,m,run,events,finish}=session(4,level,hz)
  run(.46,'KeyK')
  assert.equal(practice.result,'')
  run(.17,'KeyK')
  assert.equal(m.boostPlayer,1)
  assert.deepEqual(events,['kick','boost'])
  const lateral=m.ball.vz
  run(.16,'KeyK')
  assert.ok(Math.abs(m.ball.vz-lateral)>1)
  assert.equal(practice.won,true)
  finish()
  assert.equal(events.filter(e=>e==='boost').length,1)
}))

test('06 • approche et tir court pour battre Brice, puis passage direct aux combos après le but',()=>allSettings((level,hz)=>{
  const s=session(5,level,hz)
  s.run(.6,'ArrowRight')
  s.run(.08,'KeyK')
  s.run(.65)
  assert.equal(s.m.phase,'goal')
  assert.deepEqual(s.m.score,[1,0])
  assert.deepEqual(s.events,['kick','goal'])
  const goal=s.elapsed
  s.finish()
  assert.equal(s.next,drills.length)
  assert.ok(s.elapsed-goal>CELEBRATION-.5)
}))

test('une erreur relance le même atelier, y compris une charge trop courte',()=>{
  for(const [step,key] of [[0,'KeyJ'],[1,'KeyK'],[2,'KeyK'],[3,'KeyJ'],[4,'KeyK'],[5,'KeyK']]){
    const s=session(step)
    s.run(.085,key)
    s.finish(false)
    assert.ok(s.events.length>0)
    if(step===5)assert.ok(s.events.includes('save'))
    const retry=session(s.next)
    retry.run(4)
    assert.equal(retry.practice.result,'')
    assert.deepEqual(retry.events,[])
  }
})

test('Jeu libre • la règle et le terrain du menu sont réservés à la séance libre',()=>{
  const choice={rule:'mini',stadium:'quartier'}
  const free=new Practice(freePlay,1,choice)
  assert.equal(free.match.players.length,6)
  assert.equal(free.match.stadium.id,'quartier')
  assert.ok(free.match.training)
  assert.match(free.hint({}),/sans gardien|without keepers/)
  const basic=new Practice(0,1,choice)
  assert.equal(basic.match.players.length,8)
  assert.equal(basic.match.stadium.id,'biyem')
})

test('jeu libre • six joueurs de champ et deux gardiens actifs, passe, buts et reprises au-delà de la durée d’un match',()=>{
  const s=session(freePlay,1,30)
  assert.equal(s.m.players.length,8)
  assert.equal(s.m.training,true)
  assert.ok(s.m.trainingSpeed.every(speed=>speed===1))
  const positions=s.m.players.map(p=>[p.x,p.z])
  s.tick('KeyJ')
  s.run(2)
  assert.ok(s.events.includes('pass'))
  for(const id of [3,4,6,7])assert.notDeepEqual([s.m.players[id].x,s.m.players[id].z],positions[id])
  s.run(DURATION+60)
  assert.equal(s.m.time,0)
  assert.notEqual(s.m.phase,'end')
  assert.equal(s.m.shootout,false)
  assert.equal(s.practice.result,'')
  assert.equal(s.next,undefined)
  assert.ok(s.events.includes('goal'))
  assert.ok(s.events.lastIndexOf('pass')>s.events.indexOf('goal'))
})
