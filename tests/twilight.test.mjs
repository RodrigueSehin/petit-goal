import {test} from 'node:test'
import assert from 'node:assert/strict'
import {SKY_SECONDS,Twilight,lightAt} from '../src/twilight.ts'

test('Lumière • le réglage mémorisé démarre sans transition et ne travaille pas au repos',()=>{
  for(const desired of [true,false]){
    const frames=[],clock=new Twilight(s=>frames.push(s))
    clock.select(desired)
    clock.select(desired)
    clock.update(1/30)
    assert.deepEqual(frames,[lightAt(Number(desired))])
  }
})

test('Crépuscule • mêmes teintes à 30, 60 et 120 Hz, lucioles après les lampes',()=>{
  for(const hz of [30,60,120]){
    let last
    const clock=new Twilight(s=>{last=s})
    clock.select(false)
    clock.select(true)
    assert.equal(last.night,0)
    for(let i=1;i<=SKY_SECONDS*hz;i++){
      const before=last
      clock.update(1/hz)
      assert.ok(last.night>before.night && last.night-before.night<.5/hz)
      assert.ok(last.lamps>=last.insects)
      if(i===SKY_SECONDS*hz/2){
        assert.ok(Math.abs(last.night-.5)<1e-7)
        assert.ok(last.amber>.999 && last.lamps>0 && last.insects===0)
      }
    }
    assert.deepEqual(last,{night:1,amber:0,lamps:1,insects:1})
  }
})

test('Aube • inversion continue en cours de transition, y compris après des appuis rapprochés',()=>{
  let sample
  const clock=new Twilight(s=>{sample=s})
  clock.select(true)
  clock.select(false)
  for(let i=0;i<80;i++)clock.update(1/60)
  const from=sample
  clock.select(true)
  assert.equal(sample,from)
  clock.update(1/60)
  assert.ok(sample.night>from.night && sample.night-from.night<.01)
  clock.select(false)
  clock.update(1/60)
  assert.ok(Math.abs(sample.night-from.night)<1e-8)
  clock.update(4)
  assert.ok(sample.night>from.night-.05)
  for(let i=0;i<60;i++)clock.update(1/60,true)
  assert.deepEqual(sample,lightAt(0))
})
