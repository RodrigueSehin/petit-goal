import test from 'node:test'
import assert from 'node:assert/strict'
import {createQuality,renderScale} from '../src/vfx/quality.ts'

const entry={mobile:true,cores:4,memory:3}
const mid={mobile:true,cores:8,memory:6}
function frames(q,count,ms){
  for(let i=0;i<count;i++)q.sample(ms)
}

test('Résolution mobile • un appareil modeste conserve tous ses pixels tant que le débit tient',()=>{
  for(const [device,tier] of [[entry,'low'],[mid,'high']]){
    const q=createQuality('auto',device)
    frames(q,360,16.7)
    assert.equal(q.tier,tier)
    assert.equal(q.lowerResolution,false)
    frames(q,90,30)
    frames(q,90,16.7)
    frames(q,179,30)
    frames(q,30,800) // onglet en arrière-plan
    assert.equal(q.lowerResolution,false)
    q.sample(30)
    assert.equal(q.lowerResolution,true)
    assert.equal(q.tier,'low')
    frames(q,1079,16.7)
    assert.equal(q.lowerResolution,true)
    q.sample(16.7)
    assert.equal(q.lowerResolution,false)
    assert.equal(q.tier,tier,'la remontée respecte le budget initial de cet appareil')
  }
})

test('Résolution mobile • deux remontées au plus, priorité aux choix manuels, aucun changement sur ordinateur',()=>{
  const q=createQuality('auto',entry)
  for(let cycle=0;cycle<3;cycle++){
    frames(q,180,30)
    assert.equal(q.lowerResolution,true)
    frames(q,1080,16.7)
    assert.equal(q.lowerResolution,cycle===2)
  }
  for(const level of ['high','low']){
    q.set(level)
    frames(q,500,33)
    assert.equal(q.lowerResolution,false)
    assert.equal(q.tier,level)
  }
  const desktop=createQuality('auto',{...mid,mobile:false})
  frames(desktop,360,33)
  assert.equal(desktop.tier,'low')
  assert.equal(desktop.lowerResolution,false)
})

test('Résolution mobile • moins de pixels 3D dans les deux orientations, sans descendre sous la taille CSS',()=>{
  for(const [w,h] of [[844,390],[390,844],[640,360]]){
    const pixels=ratio=>Math.floor(w*ratio)*Math.floor(h*ratio)
    const full=renderScale(w,h,3,true,false)
    const low=renderScale(w,h,3,true,true)
    assert.equal(full,1.42)
    assert.ok(low>=1)
    assert.ok(pixels(low)/pixels(full)<.73)
    assert.equal(renderScale(w,h,1,true,true),1)
    assert.equal(renderScale(w,h,3,false,true),1.75)
  }
  // Le plafond de surface préexistant prime si le tampon est déjà sous 1x.
  assert.equal(renderScale(1920,1080,3,true,true),renderScale(1920,1080,3,true,false))
})
