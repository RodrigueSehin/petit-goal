import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as pc from 'playcanvas'
import {Match} from '../src/match.ts'
import {createRain,rainAmount,rainWindow} from '../src/rain.ts'

test('Pluie • des matchs secs, une averse surtout à mi-match, parfois dès la 10e seconde',()=>{
  const m=new Match()
  let dry=0,early=0,middle=0
  for(let seed=0;seed<10000;seed++){
    const shower=rainWindow(seed)
    assert.deepEqual(shower,rainWindow(seed))
    if(!shower){dry++;continue}
    const {start,duration}=shower
    assert.ok(start>=10&&duration>0&&duration<=30)
    if(start<40)early++
    else{assert.ok(start>=60&&start<=100);middle++}
    m.time=9.999
    assert.equal(rainAmount(m,shower),0)
    m.time=start
    assert.equal(rainAmount(m,shower),0)
    m.time=start+duration
    assert.equal(rainAmount(m,shower),0)
  }
  assert.ok(dry>6000&&dry<7000)
  assert.ok(early>500&&early<900)
  assert.ok(middle>3*early)
})

test('Pluie • fondu aux deux extrémités, aucune goutte à l’entraînement, en célébration, aux pénos ou au bilan',()=>{
  const m=new Match(),shower=rainWindow(6)
  const {start,duration}=shower
  const level=t=>{m.time=start+t;return rainAmount(m,shower)}
  assert.equal(level(-1),0)
  assert.ok(level(.01)>0&&level(.01)<.001)
  assert.equal(level(1.75),.5)
  assert.equal(level(duration/2),1)
  assert.equal(level(duration-2),.5)
  assert.ok(level(duration-.01)>0&&level(duration-.01)<.001)
  assert.equal(level(duration+1),0)
  for(const flags of [{training:true},{phase:'goal'},{phase:'end'},{shootout:true},
    {restartKind:'penalty'},{spot:{}},{series:{intro:true}}]){
    const game=Object.assign(new Match(),flags,{time:start+5})
    assert.equal(rainAmount(game,shower),0)
  }
})

test('Pluie • un maillage fixe en profondeur, budgets mobile et réduit, deux vues sans effet sur le match',t=>{
  const canvas={id:'pluie',width:1280,height:720}
  const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
  t.after(()=>app.destroy())
  const cam=new pc.Entity('Caméra')
  app.root.addChild(cam)
  const rain=createRain(app,cam),m=new Match({seed:6}),visitor=new Match({seed:43})
  m.time=visitor.time=20
  visitor.weatherSeed=m.weatherSeed
  const snapshot=JSON.stringify(m)
  const renderer=app.root.findByName('Pluie fine').render
  assert.equal(renderer.meshInstances.length,1)
  const [mesh]=renderer.meshInstances
  const state=mesh.material.getParameter('pgShower').data
  assert.equal(mesh.visible,false)
  assert.equal(mesh.material.depthTest,true)
  assert.equal(mesh.material.depthWrite,false)
  assert.equal(renderer.castShadows,false)
  assert.equal(rain.update(m,m.weatherSeed),1)
  assert.equal(mesh.visible,true)
  const count=mesh.mesh.primitive[0].count
  assert.ok(count>0&&count<=6*900)
  const before=state[0]
  assert.equal(rain.update(visitor,visitor.weatherSeed,false,true,1/60),1)
  assert.ok(state[0]>before)
  const mobile=mesh.mesh.primitive[0].count
  assert.ok(mobile>0&&mobile<count)
  rain.update(m,m.weatherSeed,true,true)
  assert.ok(mesh.mesh.primitive[0].count<mobile)
  assert.ok(state[1]<.5)
  assert.equal(mesh.material.getParameter('pgShower').data,state)
  assert.equal(JSON.stringify(m),snapshot)
  rain.hide()
  assert.equal(mesh.visible,false)
  assert.equal(rain.update(m,m.weatherSeed),1)
  assert.equal(rain.update(m,1),0)
  assert.equal(mesh.visible,false)
})
