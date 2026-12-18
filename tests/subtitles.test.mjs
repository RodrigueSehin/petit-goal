import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Sound} from '../src/sound.ts'
import {Match} from '../src/match.ts'
test('bulles muettes, public, but et pause sans créer de contexte audio',()=>{
  const sound=new Sound(()=>{throw new Error('fichier audio demandé en mode silence')})
  const m=new Match()
  sound.enable(false)
  sound.start(m)
  for(let i=0;i<5;i++)sound.update(m,.05)
  assert.equal(sound.speech.text,'C’est parti !')
  assert.equal(sound.speech.actor,-1)
  sound.pause(true)
  for(let i=0;i<60;i++)sound.update(m,.05)
  assert.equal(sound.speech.text,'C’est parti !')
  sound.pause(false)
  for(let i=0;i<60;i++)sound.update(m,.05)
  m.events.push('goal')
  sound.update(m,.01)
  m.events.length=0
  sound.update(m,.09)
  assert.match(sound.speech.text,/but|dedans/i)
  sound.stop()
  assert.equal(sound.speech,null)
})
