import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {eyelids,expression,attention} from '../src/expression.ts'
import {lipTracks} from '../src/lipTracks.ts'
import {Sound} from '../src/sound.ts'

const binary=readFileSync(new URL('../public/models/motion.glb',import.meta.url))
const model=JSON.parse(binary.subarray(20,20+binary.readUInt32LE(12)))
const faces=model.meshes.filter(m=>m.extras?.targetNames?.includes('Smile'))
function replica(names=faces[0].extras.targetNames){
  const weights={}
  const morph={targets:names.map(name=>({name}))}
  const update=expression({morph,setWeight(i,n){weights[names[i]]=n}},0)
  return {weights,update}
}

test('Parole • vingt pistes ordonnées, les onze poses de lèvres sur chaque visage du modèle',()=>{
  const files=readdirSync(new URL('../public/voices',import.meta.url)).filter(n=>n.endsWith('.mp3'))
  assert.deepEqual(Object.keys(lipTracks).map(n=>n+'.mp3').sort(),files.sort())
  assert.equal(faces.length,8)
  const keys=new Set()
  for(const track of Object.values(lipTracks)){
    assert.equal(track[0][1],'sil');assert.equal(track.at(-1)[1],'sil')
    let t=-1
    for(const [at,pose,amount] of track){
      keys.add('viseme_'+pose)
      assert.ok(at>t&&amount>0&&amount<=100)
      t=at
    }
  }
  assert.equal(keys.size,11)
  for(const face of faces)for(const key of keys)assert.ok(face.extras.targetNames?.includes(key))
})
test('Parole • fermeture de 40 ms pour p/b, y compris en plein sprint, six formes au plus',()=>{
  const {weights,update}=replica()
  let count=0
  for(const [line,track] of Object.entries(lipTracks)){
    for(let i=1;i<track.length;i++){
      if(track[i][1]==='PP'&&track[i-1][1]==='PP'){
        count++
        assert.equal(track[i][0]-track[i-1][0],40)
        for(let ms=track[i-1][0];ms<=track[i][0];ms+=10){
          update(ms*.01,0,.7,{line,actor:0,elapsed:ms/1000},1)
          assert.equal(weights.viseme_PP,1)
          assert.ok(!weights.Smile&&!weights.Focus&&!weights.Effort)
        }
      }
    }
    for(let i=0;i<200;i++){
      update(i/120,0,.7,{line,actor:0,elapsed:i/120},1)
      assert.ok(Object.values(weights).filter(n=>n>0).length<=6)
    }
  }
  assert.ok(count>=10)
})
test('Parole • le bon partenaire parle et la bouche suit le temps du son, même après interruption',()=>{
  const {weights,update}=replica()
  const cue={line:'bien',actor:0,elapsed:.04,from:1,until:2}
  update(1,0,.5,cue)
  assert.equal(weights.viseme_PP,1)
  update(1.24,0,.5,{...cue,actor:2})
  assert.equal(weights.viseme_PP,0)
  update(1.3,1,0)
  assert.ok(weights.Shout>0)
  update(1.4,0,.5)
  assert.equal(weights.Shout,0)
  const old=replica(['Smile','Blink','Focus'])
  old.update(.12,.38,.5,cue)
  assert.equal(old.weights.Focus,.5)
  const s=new Sound(String)
  s.caption=cue
  s.clock=1.25
  assert.equal(s.speech.elapsed,.25)
  s.spoken={caption:cue,at:7.8}
  s.context={currentTime:7.83}
  s.enabled=true
  assert.ok(Math.abs(s.speech.elapsed-.03)<1e-6)
  s.clock=3
  assert.equal(s.speech,null)
})
test('Regard • 10 à 20 clignements par minute et poursuite de tête amortie',()=>{
  for(let id=0;id<8;id++){
    const close=eyelids(id)
    let down=false,cycles=0
    for(let frame=0;frame<7200;frame++){
      const now=close(frame/120)>.25
      if(now&&!down)cycles++
      down=now
    }
    assert.ok(cycles>=10&&cycles<=20)
  }
  const look=attention()
  assert.equal(look(1/60,0,0,1,true),0)
  const first=look(1/60,0,1,0,false)
  assert.ok(first>0&&first<3)
  let last=0
  for(let i=0;i<90;i++)last=look(1/60,0,1,0,false)
  assert.ok(last>21&&last<=22)
})
