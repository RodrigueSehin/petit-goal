import test from 'node:test'
import assert from 'node:assert/strict'
import * as pc from 'playcanvas'
import {buildTown} from '../src/stadiumTown.ts'
import {stadiumById} from '../src/stadiums.ts'
import {routes,locateTraffic} from '../src/traffic.ts'

test('Chez LN • au trot, chaque diagonale prend appui sans glisser et reste dans sa voie',()=>{
  const canvas={width:800,height:450}
  const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
  const town=buildTown(app,stadiumById('chezln'),false)
  try{
    const dogs=routes.chezln.filter(r=>r.kind==='dog')
    assert.ok(dogs.length)
    for(const route of dogs){
      const dog=town.root.findByName(route.label)
      const feet=dog.children.filter(e=>e.name==='Pieds')
      assert.equal(feet.length,2)
      const tail=dog.findByName('Queue en panache'),angles=[]
      const parts=dog.findComponents('render').map(({entity,meshInstances:[{mesh}]})=>{
        const xyz=[]
        mesh.getPositions(xyz)
        return {entity,xyz,bytes:mesh.vertexBuffer.numBytes+mesh.indexBuffer[0].numBytes}
      })
      assert.ok(parts.reduce((total,p)=>total+p.bytes,0)<64000)
      const last=[],contacts=[0,0],lift=[0,0],point=new pc.Vec3()
      for(let frame=0;frame<=90;frame++){
        const time=route.delay+frame/90
        town.update(time,10,0)
        const {x,y,z}=locateTraffic(route,time)
        angles.push(tail.getLocalEulerAngles().y)
        for(const [i,pair] of feet.entries()){
          const p=pair.getPosition()
          lift[i]=Math.max(lift[i],p.y-y)
          if(p.y-y<1e-6&&last[i]?.y-y<1e-6){
            assert.ok(Math.abs(p.x-last[i].x)<1e-5)
            contacts[i]++
          }
          last[i]=p.clone()
        }
        for(const {entity,xyz} of parts){
          const world=entity.getWorldTransform()
          for(let i=0;i<xyz.length;i+=3){
            world.transformPoint(point.set(xyz[i],xyz[i+1],xyz[i+2]),point)
            assert.ok(Math.abs(point.x-x)<route.length&&Math.abs(point.z-z)<route.radius)
            assert.ok(point.y>=y-1e-5&&point.y<y+route.height)
          }
        }
      }
      assert.ok(contacts.every(n=>n>15)&&lift.every(h=>h>.07))
      assert.ok(Math.max(...angles)-Math.min(...angles)>40)
    }
  }finally{town.destroy();app.destroy()}
})
