import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../src/match.ts'
import {Sound} from '../src/sound.ts'
import {STADIUMS} from '../src/stadiums.ts'
import {CHANTS,Highlights,LocalCrowd,phrase} from '../src/stadiumAudio.ts'

const game=stadium=>new Match({stadium,difficulty:1,control:'team',rule:'timed',seed:110})
test('Ambiance • huit réactions dans chaque tribune et aucun fichier demandé en silence',()=>{
  for(const {id} of STADIUMS){
    const m=game(id)
    assert.ok(CHANTS[id].lines.length===8&&CHANTS[id].lines.every(s=>s.length>1))
    const s=new Sound(()=>assert.fail('chargement pendant le silence'))
    s.start(m)
    for(let k=0;k<20;k++)s.update(m,.12)
    m.events.push('goal')
    s.update(m,.09);m.events.length=0;s.update(m,.08)
    assert.equal(s.speech.text,phrase(id,'goal'))
    assert.equal(s.speech.actor,-1)
    s.stop()
    assert.equal(s.speech,null)
  }
})

test('Ambiance • priorité au but et à l’esquive, puis au tacle et au cadre',()=>{
  const h=new Highlights(),m=game('london')
  for(const [event,result] of [['post','near'],['miss','near'],['save','save'],['tackle','tackle'],['dodge','dodge'],['goal','goal']]){
    m.events.push(event)
    assert.equal(h.reaction(m),result)
    m.events.length=0
  }
  m.shootout=true
  m.events.push('penalty')
  assert.equal(h.reaction(m),undefined)
  m.events.length=0
  m.events.push('post','goal')
  assert.equal(h.reaction(m),'goal')
  assert.equal(phrase('london','goal'),'Worldie !')
})

test('Ambiance • pont et ballon aérien au franchissement, aucun effet sur la simulation',()=>{
  for(const [height,offset,key] of [[.18,0,'bridge'],[2.35,.19,'over'],[.18,.19,undefined],[1.1,.19,undefined],[2.35,.5,undefined]]){
    const h=new Highlights(),m=game('rio')
    m.receiver=1;m.owner=-1
    Object.assign(m.players[3],{x:2,z:offset})
    Object.assign(m.ball,{x:1.84,z:0,y:height})
    h.reaction(m)
    m.ball.x=2.11
    const before=JSON.stringify(m)
    assert.equal(h.reaction(m),key)
    assert.equal(JSON.stringify(m),before)
  }
})

test('Ambiance • ne jamais employer une voix distante ou une langue non installée',()=>{
  const spoken=[]
  globalThis.window={speechSynthesis:{
    getVoices:()=>[{localService:false,lang:'en-GB'},{localService:true,lang:'en_US'},{localService:true,lang:'en_GB'}],
    speak:value=>spoken.push(value),
    cancel:()=>spoken.push('stop')
  }}
  globalThis.SpeechSynthesisUtterance=class {constructor(text){this.text=text}}
  try{
    const local=new LocalCrowd()
    local.say('Tire !','fr-CM',.5)
    local.say('Well in !','en-GB',0)
    assert.equal(spoken.length,0)
    local.say('Worldie !','en-GB',.88)
    assert.ok(spoken[0].voice.localService)
    assert.equal(spoken[0].voice.lang,'en_GB')
    assert.ok(spoken[0].volume<=.22)
    local.stop()
    assert.equal(spoken[1],'stop')
    local.say('Go !','en-CM',.7,true)
    assert.ok(spoken[2].voice.localService)
    local.say('Allez !','fr-CM',.7,true)
    assert.equal(spoken.length,3)
  }finally{delete globalThis.window;delete globalThis.SpeechSynthesisUtterance}
})

test('Ambiance • les trois pistes sont indépendantes et le volume borné',()=>{
  const s=new Sound(String)
  s.setMix({music:.1,crowd:.6,effects:.98})
  s.setMix({music:4,crowd:-1,effects:NaN})
  assert.deepEqual(s.mix,{music:1,crowd:0,effects:.98})
  s.setMix({crowd:.3})
  assert.equal(s.mix.effects,.98)
})
