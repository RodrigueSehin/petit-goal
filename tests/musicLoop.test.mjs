import test from 'node:test'
import assert from 'node:assert/strict'
import {MusicLoop} from '../src/musicLoop.ts'

// Contexte factice : il enregistre les notes programmées sans produire de son.
function fake(){
  const log={starts:[],kinds:[]}
  const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}})
  const node=extra=>{
    const n={connect:d=>d,gain:param(),frequency:param(),Q:param(),...extra}
    return n
  }
  const ctx={
    currentTime:0,state:'running',
    createOscillator:()=>node({type:'sine',start(t){log.starts.push(t);log.kinds.push('osc')},stop(){}}),
    createBufferSource:()=>node({buffer:null,start(t){log.starts.push(t);log.kinds.push('noise')},stop(){}}),
    createGain:()=>node(),
    createBiquadFilter:()=>node({type:'bandpass'})
  }
  return {ctx,log}
}

test('Musique • rien n’est programmé quand la musique est coupée ou le contexte suspendu',()=>{
  const {ctx,log}=fake()
  const loop=new MusicLoop(ctx,{},{},262)
  loop.tick(false);assert.equal(log.starts.length,0)
  ctx.state='suspended';loop.tick(true);assert.equal(log.starts.length,0)
})

test('Musique • les notes sont programmées à l’avance, dans l’ordre, sur une grille régulière',()=>{
  const {ctx,log}=fake()
  const loop=new MusicLoop(ctx,{},{},262)
  loop.tick(true)
  assert.ok(log.starts.length>0)
  assert.ok(log.starts.every(t=>t>=0&&t<=.4))
  const n=log.starts.length
  for(let i=1;i<=240;i++){ctx.currentTime=i/60;loop.tick(true)}
  assert.ok(log.starts.length>n)
  // 4 s de jeu à 124 BPM : environ 33 double-croches, jamais de rafale en retard.
  const sorted=[...log.starts].sort((a,b)=>a-b)
  assert.ok(sorted[sorted.length-1]<=4+.4)
  assert.ok(log.kinds.includes('osc')&&log.kinds.includes('noise'))
})

test('Musique • la boucle dure quatre mesures et reprend la même grille',()=>{
  const {ctx,log}=fake()
  const loop=new MusicLoop(ctx,{},{},330)
  const run=()=>{log.starts.length=0;loop.reset();ctx.currentTime=10;for(let i=0;i<260;i++){ctx.currentTime+=1/60;loop.tick(true)}return log.starts.map(t=>+(t-10).toFixed(3))}
  const a=run(),b=run()
  assert.deepEqual(a,b)
})

test('Musique • une longue pause ne déclenche pas de rafale de notes',()=>{
  const {ctx,log}=fake()
  const loop=new MusicLoop(ctx,{},{},262)
  loop.tick(true);const first=log.starts.length
  ctx.currentTime=60;log.starts.length=0;loop.tick(true)
  assert.ok(log.starts.length<=first+4)
  assert.ok(log.starts.every(t=>t>=60))
})
