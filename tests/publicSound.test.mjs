import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readdirSync} from 'node:fs'
import {Match} from '../src/match.ts'
import {Sound} from '../src/sound.ts'
import {STADIUMS} from '../src/stadiums.ts'
import {recordings} from '../src/recordings.ts'
import {CHANTS,reactions} from '../src/stadiumAudio.ts'
import {listenFrom} from '../src/terrace.ts'
import {steps,prints} from '../src/sole.ts'
import {appuis,depose,oublie} from '../src/vfx/familles/jeu-appuis.ts'

// Le graphe de test garde les horodatages, les gains et le panoramique de
// chaque source Web Audio. Aucun haut-parleur et aucun réseau nécessaires.
class Param{
  value=1
  setValueAtTime(v){this.value=v}
  setTargetAtTime(v){this.value=v}
  linearRampToValueAtTime(){}
  exponentialRampToValueAtTime(){}
  cancelScheduledValues(){}
}
class AudioNode{
  gain=new Param()
  frequency=new Param()
  Q=new Param()
  pan=new Param()
  playbackRate=new Param()
  connect(to){this.to=to;return to}
  disconnect(){}
  start(at){this.at=at}
  stop(at){this.stopped=at??0}
}
class Sample extends AudioNode{}
class Context{
  state='running'
  currentTime=0
  sampleRate=16000
  destination=new AudioNode()
  createBuffer(n,length,rate){
    const data=Array.from({length:n},()=>new Float32Array(length))
    return {getChannelData:i=>data[i],duration:length/rate}
  }
  createGain(){return new AudioNode()}
  createBufferSource(){return new Sample()}
  createOscillator(){return new AudioNode()}
  createStereoPanner(){return new AudioNode()}
  createBiquadFilter(){return new AudioNode()}
  createDynamicsCompressor(){
    const node=new AudioNode()
    for(const name of ['threshold','knee','ratio','attack','release'])node[name]=new Param()
    return node
  }
}
function audio(t,requests=[]){
  globalThis.AudioBufferSourceNode=Sample
  globalThis.AudioContext=Context
  t.after(()=>{
    delete globalThis.AudioBufferSourceNode
    delete globalThis.AudioContext
    listenFrom({x:0,z:15},{x:1,z:0})
    for(const path of requests)assert.match(path,/^tribunes\/[a-z]+-(chance|score|save|miss|special)-[012]-[a-f0-9]+\.mp3$/)
  })
  const sound=new Sound(path=>{requests.push(path);throw Error('hors ligne')})
  sound.enable(true)
  assert.ok(sound.context instanceof Context)
  return sound
}

test('Tribunes • Chez LN charge et joue les 15 prises de Biyem-Assi depuis le même cache',t=>{
  const requests=[],sound=audio(t,requests),m=new Match({stadium:'chezln'})
  assert.equal(m.stadium.id,'chezln')
  sound.start(m)
  const paths=[]
  for(const cue of reactions)for(let index=0;index<3;index++){
    const key='biyem-'+cue+'-'+index,path='tribunes/'+recordings[key]
    assert.ok(existsSync(new URL('../public/'+path,import.meta.url)),path)
    paths.push(path)
    sound.buffers.set(key,sound.context.createBuffer(1,16000,16000))
  }
  assert.equal(paths.length,15)
  assert.deepEqual(requests.sort(),paths.sort())
  for(const cue of reactions)for(let index=0;index<3;index++){
    sound.clock+=2
    sound.variants.next=()=>({index,text:CHANTS.chezln.lines[cue][index]})
    sound.reaction(m,{cue,team:0})
    assert.equal(sound.caption.text,CHANTS.biyem.lines[cue][index])
    const sample=sound.buffers.get('biyem-'+cue+'-'+index)
    assert.equal([...sound.calls].filter(c=>c.source.buffer===sample).length,3)
  }
  sound.start(new Match({stadium:'biyem'}))
  assert.equal(requests.length,15)
  sound.stop()
})

test('Tribunes • cinq matchs par stade, camp des buts et des arrêts, délai, aucune voix de joueur chargée',t=>{
  const sound=audio(t),stats=Object.fromEntries(reactions.map(k=>[k,[0,0]]))
  const prior=new Map()
  let games=0
  for(const {id} of STADIUMS)for(let trial=0;trial<5;trial++){
    const m=new Match({stadium:id,rule:'timed',control:'team',difficulty:trial%3,seed:712+trial})
    sound.start(m)
    let shooter
    for(let frame=0;frame<30*800&&m.phase!=='end';frame++){
      const old=sound.caption,was=m.players[m.owner]
      const take=m.awaitingKickoff||m.keeperRelease>0||m.owner===m.active
      const input=take?{x:1,z:0,sprint:true,pass:m.keeperRelease>0&&m.keeperRelease<2,
        shoot:!!was&&was.x>8,boost:true,swap:false}:undefined
      m.update(1/30,input)
      if(m.events.includes('kick'))shooter=m.spot?.team??was?.team??m.players[m.lastKicker]?.team
      sound.context.currentTime+=1/30
      sound.update(m,1/30)
      const caption=sound.caption
      if(m.events.includes('goal')){
        assert.notEqual(caption,old)
        assert.equal(caption.cue,'score')
        assert.equal(caption.team,m.scorer)
      }else if(m.events.includes('save')){
        assert.notEqual(caption,old)
        assert.equal(caption.cue,'save')
        assert.equal(caption.team,m.players[m.keeper]?.team??Number(m.ball.x>0))
      }
      if(caption===old)continue
      const {cue,team,text,index,from,x}=caption
      assert.equal(caption.actor,-1)
      assert.equal(text,CHANTS[id].lines[cue][index])
      assert.equal(Math.sign(x),team?1:-1)
      assert.ok(from-sound.clock>=.2-1e-9&&from-sound.clock<=.6)
      if(cue==='miss'&&shooter!==undefined)assert.equal(team,shooter)
      if(cue==='special')assert.equal(team,m.players[m.boostPlayer].team)
      const key=id+cue
      assert.notEqual(text,prior.get(key))
      prior.set(key,text)
      stats[cue][team]++
      assert.equal(sound.calls.size,1)
      const [{source,panner,gain}]=sound.calls
      assert.equal(source.to,gain)
      assert.equal(gain.to,panner)
      assert.equal(panner.to,sound.buses.crowd)
      assert.equal(Math.sign(panner.pan.value),team?1:-1)
      assert.ok(Math.abs((source.at-sound.context.currentTime)-(from-sound.clock))<1e-8)
      assert.ok(source.buffer.duration>0)
    }
    assert.equal(m.phase,'end',JSON.stringify({id,trial,time:m.time,pen:m.penaltyShots,owner:m.owner,goals:m.score}))
    games++
    sound.stop()
    assert.equal(sound.calls.size,0)
  }
  console.log('Matchs et réactions par camp',games,stats)
  assert.equal(games,STADIUMS.length*5)
  for(const cue of reactions)assert.ok(stats[cue].every(n=>n>0),cue)
  const legacy=new URL('../public/voices/',import.meta.url)
  if(existsSync(legacy))assert.deepEqual(readdirSync(legacy).filter(f=>!f.startsWith('.')),[])
  for(const file of ['src/lipTracks.ts','scripts/voices.py','scripts/lips.py'])
    assert.equal(existsSync(new URL('../'+file,import.meta.url)),false)
})

test('Tribunes • un but coupe la tribune adverse et suit la rotation de la caméra',t=>{
  const m=new Match(),s=audio(t)
  s.start(m)
  m.scorer=0;m.events.push('goal')
  s.update(m,1/60)
  const [a]=s.calls
  assert.ok(a.panner.pan.value<0)
  m.events.length=0
  listenFrom({x:0,z:-24},{x:-1,z:0})
  s.update(m,1/60)
  assert.ok(a.panner.pan.value>0)
  m.scorer=1;m.events.push('goal')
  s.update(m,1/60)
  const [b]=s.calls
  assert.ok(b.panner.pan.value<0)
  assert.ok(a.source.stopped<b.source.at)
  assert.equal(a.gain.gain.value,0)
  s.enable(false)
  assert.equal(s.calls.size,0)
  assert.equal(b.source.stopped,0)
})
