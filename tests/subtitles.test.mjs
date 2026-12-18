import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Sound} from '../src/sound.ts'
import {Match} from '../src/match.ts'
import {CHANTS} from '../src/stadiumAudio.ts'
test('Silence • aucune bulle de joueur, tribune du buteur, délai suspendu en pause',()=>{
  const sound=new Sound(()=>assert.fail('chargement en mode silence'))
  const m=new Match()
  sound.enable(false)
  sound.start(m)
  for(const action of ['pass','tackle','penalty','boost','out']){
    m.events.splice(0,m.events.length,action)
    sound.update(m,.05)
    m.events.length=0
    for(let i=0;i<120;i++)sound.update(m,.05)
    assert.equal(sound.speech,null)
    assert.equal(sound.caption,null)
  }
  m.scorer=0;m.events.push('goal')
  sound.update(m,.01)
  m.events.length=0
  assert.equal(sound.speech,null)
  sound.pause(true)
  for(let i=0;i<60;i++)sound.update(m,.05)
  assert.equal(sound.speech,null)
  sound.pause(false)
  for(let i=0;i<12;i++)sound.update(m,.05)
  assert.ok(CHANTS.biyem.lines.score.includes(sound.speech.text))
  assert.equal(sound.speech.actor,-1)
  assert.ok(sound.speech.x<0)
  sound.stop()
  assert.equal(sound.speech,null)
})
