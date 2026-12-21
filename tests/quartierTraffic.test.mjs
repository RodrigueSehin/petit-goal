import test from 'node:test'
import assert from 'node:assert/strict'
import * as pc from 'playcanvas'
import {localPeople} from '../src/extras.ts'
import {buildTown} from '../src/stadiumTown.ts'
import {stadiumById} from '../src/stadiums.ts'
import {audience,paletteWidth,poseFan,poseState,streetActor} from '../src/supporters.ts'
import {routesFor,locateTraffic,streetClock} from '../src/traffic.ts'
import {streetOffset} from '../src/routes/quartier.ts'
import {Match} from '../src/match.ts'
import {Sound} from '../src/sound.ts'
import {spatialPan} from '../src/terrace.ts'

function piste(run){
  const canvas={width:800,height:450}
  const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
  try{
    for(const small of [true,false]){
      const town=buildTown(app,stadiumById('quartier'),small)
      const match=new Match({stadium:'quartier',rule:small?'mini':'timed',control:'team',difficulty:1,seed:25})
      try{
        town.update(73,0,0,match) // Un détour par le menu ne doit pas repousser le premier passage.
        run(town.root,t=>town.update(73+t,0,0,match),small,match)
      }finally{town.destroy()}
    }
  }finally{app.destroy()}
}

test('Quartier • les motos se croisent, les roues roulent et les pilotes tiennent leur guidon',()=>piste((root,tick,small)=>{
  const riders=localPeople(root).filter(a=>a.role==='rider')
  const motos=routesFor('quartier',small).filter(r=>r.kind==='moto')
  assert.equal(riders.length,2)
  assert.equal(motos.length,2)
  assert.notEqual(motos[0].reverse,motos[1].reverse)
  assert.ok(Math.min(...motos.map(r=>r.delay))<=3)
  const seats=audience('quartier',small)
  for(const [i,route] of motos.entries()){
    const bike=root.findByName(route.label),wheels=bike.children.filter(e=>e.name==='Roue')
    const dir=route.reverse?-1:1
    const rider=streetActor(riders[i],i,seats),pose=poseState()
    const data=new Float32Array((rider.id+1)*4*paletteWidth)
    assert.equal(wheels.length,2)
    for(let frame=0;frame<=120;frame++){
      const t=route.delay+frame/120
      tick(t)
      const {x,y,z}=locateTraffic(route,t)
      assert.ok(Math.abs(bike.getPosition().x-x)<1e-5)
      const shade=root.children.find(e=>e.name==='Ombre sur la piste'&&Math.abs(e.getPosition().z-z)<1e-5)
      assert.ok(Math.abs(shade.getPosition().x-x)<1e-5&&shade.getPosition().y<.02)
      for(const wheel of wheels){
        const {x:wx,y:wy,z:wz}=wheel.getPosition()
        assert.ok(Math.abs(Math.abs(wx-x)-.63)<1e-5&&Math.abs(wy-y-.34)<1e-5&&Math.abs(wz-z)<1e-5)
        // La direction du rayon repère est celle du déplacement sans glissement.
        const angle=-dir*x/.34,spoke=wheel.right
        assert.ok(Math.abs(spoke.x-dir*Math.cos(angle))<1e-5&&Math.abs(spoke.y-Math.sin(angle))<1e-5)
      }
      poseFan(data,rider,pose,t,1/120,0,0,0)
      for(const hand of [5,8]){
        const n=rider.id*4*paletteWidth+12*hand
        assert.ok(Math.hypot(data[n+3]-(x+dir*.4),data[n+7]-(y+1.255))<.06)
        assert.ok(Math.abs(Math.abs(data[n+11]-z)-.23)<.03)
      }
    }
  }
}))

test('Quartier • plusieurs chiens se relaient sur le bas-côté, regard mobile et ombre au sol',()=>piste((root,tick,small)=>{
  const route=routesFor('quartier',small).find(r=>r.kind==='dog')
  const dogs=root.children.filter(e=>e.findByName('Museau'))
  assert.ok(dogs.length>=2&&route.delay<=6)
  const passages=new Set(),yaw=[],wag=[]
  for(let frame=0;frame<route.period*24;frame++){
    const t=frame/24
    tick(t)
    const visible=dogs.filter(e=>Math.abs(e.getPosition().x)<18)
    assert.ok(visible.length<=1)
    for(const dog of visible){
      const {x,y,z}=dog.getPosition()
      assert.ok(Math.abs(z-route.path)<1e-5&&z>=-15.6+streetOffset(small)&&z<=-12.4+streetOffset(small))
      const shade=root.children.find(e=>e.name==='Ombre sur la piste'&&Math.abs(e.getPosition().x-x)<1e-5&&Math.abs(e.getPosition().z-z)<1e-5)
      assert.ok(shade&&shade.getPosition().y<.02&&Math.abs(shade.getPosition().y-y)<.02)
      if(Math.abs(x)<.1)passages.add(dog)
      yaw.push(dog.findByName('Museau').getLocalEulerAngles().y)
      wag.push(dog.findByName('Queue en panache').getLocalEulerAngles().y)
    }
  }
  assert.equal(passages.size,dogs.length)
  assert.ok(Math.max(...yaw)-Math.min(...yaw)>16&&Math.max(...wag)-Math.min(...wag)>45)
}))

test('Quartier • aux deux formats la piste évite les ramasseurs et le panoramique suit chaque moto',()=>piste((root,tick,small,match)=>{
  const sound=new Sound(path=>path)
  const heard=[]
  sound.tone=(pan,delay)=>heard.push({pan,delay})
  sound.hiss=()=>{}
  const limit=Math.min(...match.attendants.map(a=>a.z))
  for(const route of routesFor('quartier',small)){
    assert.ok(route.path+route.radius<limit-.45)
    if(route.kind!=='moto')continue
    const trigger=route.delay-5/route.speed
    heard.length=0
    for(const t of [trigger-.05,trigger+.05]){
      tick(t)
      sound.passing(match)
    }
    assert.equal(heard.length,5)
    const bike=root.findByName(route.label).getPosition()
    for(const {pan,delay} of heard){
      const now=streetClock.get(match)
      const {x}=locateTraffic(route,now+delay)
      assert.ok(Math.abs(pan-spatialPan(x,bike.z))<1e-6)
    }
  }
}))

test('Les quatre nouvelles rues séparent les trajets des véhicules, des piétons et des chiens',()=>{
  const canvas={width:800,height:450}
  const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
  try{
    for(const id of ['rose','dakar','abidjan','atlas'])for(const small of [true,false]){
      const town=buildTown(app,stadiumById(id),small)
      try{
        const match=new Match({stadium:id,rule:small?'mini':'timed',control:'team',difficulty:1,seed:37})
        const routes=routesFor(id,small)
        const actors=localPeople(town.root)
        const vehicles=routes.filter(r=>['moto','cycle','bus','scooter'].includes(r.kind))
        assert.equal(vehicles.length,2)
        assert.equal(actors.filter(a=>['driver','rider'].includes(a.role)).length,2)
        const start=id==='atlas'?0:89
        town.update(start,0,0,match)
        for(const route of vehicles){
          assert.ok(route.path>=20&&route.path<=23)
          const vehicle=town.root.findByName(route.kind)
          const rider=actors.find(a=>['driver','rider'].includes(a.role)&&Math.abs(a.z-route.path)<.5)
          assert.ok(vehicle&&rider)
          town.update(start+route.delay,0,0,match)
          assert.ok(Math.abs(vehicle.getPosition().x)<1e-5)
          assert.ok(Math.abs(vehicle.getPosition().z-route.path)<1e-5)
          assert.ok(Math.abs(rider.x)<route.length)
        }
        const walkers=routes.filter(r=>r.kind==='walk')
        assert.ok(walkers.length>0&&walkers.every(r=>r.path-r.radius>24.1))
        const seats=audience(id,small)
        for(const route of walkers){
          const index=actors.findIndex(a=>a.role==='passer'&&a.z===route.path)
          assert.ok(index>=0)
          const passer=streetActor(actors[index],index,seats)
          assert.equal(passer.colors[2],route.color)
          assert.equal(passer.colors[1],seats.find(a=>a.model===7).colors[1])
        }
        const dog=routes.find(r=>r.kind==='dog')
        if(id==='atlas'){
          assert.equal(dog,undefined)
          continue
        }
        const animal=town.root.findByName(dog.label)
        const shade=town.root.findByName('Ombre sur la piste')
        assert.ok(animal?.findByName('Museau')&&animal.findByName('Queue en panache')&&shade)
        assert.equal(dog.path,-15.4)
        assert.ok(dog.delay<=5)
        for(const fan of seats.filter(a=>!a.child)){
          assert.ok(dog.path+dog.radius<fan.z-.4)
        }
        for(const attendant of match.attendants)assert.ok(dog.path+dog.radius<attendant.z-.45)
        for(const t of [dog.delay,dog.delay+1,dog.delay+dog.period]){
          town.update(start+t,0,0,match)
          const p=animal.getPosition(),s=shade.getPosition(),trip=locateTraffic(dog,t)
          assert.ok(Math.abs(p.x-trip.x)<1e-5&&Math.abs(p.z-trip.z)<1e-5)
          assert.ok(Math.abs(p.x-s.x)<1e-5&&Math.abs(p.z-s.z)<1e-5&&s.y<.02)
        }
      }finally{town.destroy()}
    }
  }finally{app.destroy()}
})
