import test from 'node:test'
import assert from 'node:assert/strict'
import * as pc from 'playcanvas'
import {gate,routesFor,locateTraffic} from '../src/traffic.ts'
import {STADIUMS} from '../src/stadiums.ts'
import {buildTown} from '../src/stadiumTown.ts'
import {localPeople} from '../src/extras.ts'

// Les trajets sont rectilignes. Leur capsule complète traverse tout X.
// Un recouvrement des projections YZ des triangles serait suspect, même
// entre deux échantillons temporels. Tolérance de 15 mm sur le revêtement.
test('Tous les quartiers et deux formats, balayage sur les triangles des édifices et du mobilier',()=>{
  const canvas={width:900,height:500}
  const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
  const issues=new Set()
  try{
    for(const venue of STADIUMS)for(const small of [false,true]){
      const town=buildTown(app,venue,small)
      for(const r of routesFor(venue.id,small)){
        assert.ok(Math.abs(r.path)-r.radius>12)
        for(const a of localPeople(town.root)){
          if(a.role==='wall'||a.role==='vendor'||a.y>2)
            assert.ok(Math.abs(a.z-r.path)>r.radius+.41||a.y+2<r.y)
        }
        for(const e of town.root.children){
          if(!['Quartier','Enseignes','Brise','Feuillages'].includes(e.name))continue
          const pos=[],idx=[],mesh=e.render.meshInstances[0].mesh
          mesh.getPositions(pos);mesh.getIndices(idx)
          for(let i=0;i<idx.length;i+=3){
            const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3
            if(Math.max(pos[a+1],pos[b+1],pos[c+1])<=r.y+.015||
               Math.min(pos[a+1],pos[b+1],pos[c+1])>=r.y+r.height)continue
            if(Math.max(pos[a+2],pos[b+2],pos[c+2])>r.path-r.radius&&
               Math.min(pos[a+2],pos[b+2],pos[c+2])<r.path+r.radius){
              issues.add([venue.id,r.kind,e.name,...pos.slice(a,a+3).map(n=>n.toFixed(1))].join(' '))
              break
            }
          }
        }
      }
      town.destroy()
    }
    assert.deepEqual([...issues],[])
  }finally{app.destroy()}
})
test('30 minutes par stade, 120 Hz, voies disjointes, portes au-delà du plan de coupe',()=>{
  for(const {id} of STADIUMS)for(const small of [true,false]){
    const routes=routesFor(id,small)
    for(const [i,r] of routes.entries()){
      const minVisibleDistance=gate-r.length-40
      assert.ok(minVisibleDistance>100)
      for(const other of routes.slice(0,i))assert.ok(r.y>other.y+other.height||other.y>r.y+r.height||Math.abs(r.path-other.path)>r.radius+other.radius,id+' '+r.label)
      const speed={walk:[1,1.5],cycle:[3,6],moto:[6,12],scooter:[6,12]}[r.kind]
      if(speed)assert.ok(r.speed>=speed[0]&&r.speed<=speed[1])
      let last=locateTraffic(r,0).x
      for(let n=1;n<=1800*120;n++){
        const {x}=locateTraffic(r,n/120)
        if(Math.abs(x-last)>r.speed/120+1e-6)
          assert.ok(Math.min(Math.abs(last),Math.abs(x))>140+r.length,id)
        last=x
      }
    }
  }
})
