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
  async suspend(){}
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

function puddle(t,stadium='douala'){
  const paths=[],s=audio(t,paths),m=new Match({stadium})
  s.start(m)
  const runner=m.players[m.active],b=m.ball,loaded=paths.length
  const tick=(dt=.016)=>{
    s.context.currentTime+=dt
    s.update(m,dt)
    assert.equal(paths.length,loaded)
    return [...s.sources].filter(node=>s.splashClip&&node.buffer===s.splashClip)
  }
  return {s,m,runner,b,tick}
}
test('Flaques • appui du pied, projection latérale, vitesse et budget du bus effets',t=>{
  const {s,m,runner:p,tick}=puddle(t)
  t.after(()=>{appuis.rig=false;oublie()})
  appuis.rig=true
  Object.assign(p,{x:-9.1,z:-3.68,vx:1.1})
  depose(p.id,-9.1,-3.69,0)
  steps.add(p)
  assert.equal(tick().length,0)
  depose(p.id,-9.1,-3.85,0)
  steps.add(p)
  const [slow]=tick(.15)
  assert.ok(slow.to.to.pan.value<0)
  assert.equal(slow.to.to.to,s.buses.effects)
  const data=slow.buffer.getChannelData(0)
  assert.ok(data.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
  assert.ok(data.some(v=>Math.abs(v)>.22))
  assert.ok(slow.buffer.duration/slow.playbackRate.value<.22)
  assert.equal(tick(.15).length,1)
  p.vx=6.5
  for(const q of m.players){
    q.vx=6.5
    steps.add(q)
    depose(q.id,4.7,-6.9,0)
  }
  const hits=tick()
  assert.equal(hits.length,2)
  assert.ok(hits[1].to.gain.value>slow.to.gain.value)
  assert.ok(hits[1].to.to.pan.value>0)
  assert.equal(hits[1].buffer,slow.buffer)
  steps.add(p)
  assert.equal(tick(.05).length,2)
  assert.equal(tick(.2).length,2)
})
test('Flaques • une gerbe par entrée du ballon au sol, aucune en vol ou à l’arrêt',t=>{
  const {s,b,tick}=puddle(t)
  Object.assign(b,{x:-9.1,z:-4.6})
  assert.equal(tick().length,0)
  Object.assign(b,{y:1,vx:3})
  assert.equal(tick().length,0)
  b.y=.18
  const [slow]=tick()
  assert.equal(slow.to.to.to,s.buses.effects)
  for(let i=0;i<60;i++)assert.equal(tick().length,1)
  b.z=0
  assert.equal(tick().length,1)
  b.z=-4.5;b.vx=16
  const hits=tick()
  assert.equal(hits.length,2)
  assert.ok(hits[1].to.gain.value>slow.to.gain.value)
  assert.ok(hits[1].to.gain.value<=.26)
})
test('Flaques • silence hors de Douala, à sec, en saut, en pause et en sourdine',t=>{
  const {s,m,runner:p,b,tick}=puddle(t)
  Object.assign(p,{x:-9.1,z:-4.6})
  const contact=()=>{
    steps.add(p)
    assert.equal(tick(.15).length,0)
  }
  contact()
  p.vx=4
  prints.set(p,{x:0,z:0,yaw:0})
  contact()
  prints.delete(p)
  p.jump=true;p.dodge=.2
  contact()
  p.jump=false;p.dodge=0
  Object.assign(b,{x:4.7,z:-6.9,vx:6})
  s.pause(true);contact()
  s.pause(false);assert.equal(tick().length,0)
  b.z=0;tick()
  b.z=-6.9
  s.setMix({effects:0});contact()
  s.setMix({effects:.8});assert.equal(tick().length,0)
  b.z=0;tick()
  b.z=-6.9
  s.enable(false);contact()
  m.options.stadium='biyem'
  s.enable(true)
  m.ball.z=0
  s.start(m)
  s.context.currentTime+=.2
  steps.add(p)
  b.z=-6.9
  s.update(m,.2)
  assert.equal(s.splashClip,undefined)
})
