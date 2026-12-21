import test from 'node:test'
import assert from 'node:assert/strict'
import * as pc from 'playcanvas'
import {squads} from '../src/squads.ts'
import {createCoach} from '../src/cup/coach.ts'

function withApp(check){
  const canvas={width:640,height:360}
  const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
  try{check(app)}finally{app.destroy()}
}

test('Autocar • essieux sans glissement et ouverture libre au-dessus des trois marches',()=>withApp(app=>{
  const {root,pose,destroy}=createCoach(app,app.root,squads[11])
  const wheels=root.children.filter(e=>e.name==='Essieu')
  const doors=root.children.filter(e=>e.name==='Battant')
  assert.equal(wheels.length,2)
  assert.equal(doors.length,2)
  const gap=()=>doors[1].render.meshInstances[0].aabb.getMin().x-doors[0].render.meshInstances[0].aabb.getMax().x
  assert.ok(Math.abs(gap())<.01)
  let last=gap()
  for(let i=0;i<=60;i++){
    const x=8.4*(1-(1-i/60)**2)
    root.setLocalPosition(x,0,0)
    pose(x,0)
    for(const wheel of wheels){
      const angle=-x/wheel.getPosition().y
      assert.ok(Math.abs(wheel.right.x-Math.cos(angle))<1e-5)
      assert.ok(Math.abs(wheel.right.y-Math.sin(angle))<1e-5)
    }
  }
  root.setLocalPosition(0,0,0)
  for(let i=0;i<=60;i++){
    pose(8.4,i/60)
    assert.ok(gap()>=last-1e-5)
    last=gap()
  }
  assert.ok(gap()>=1.2)
  const points=[]
  root.findByName('Carrosserie').render.meshInstances[0].mesh.getPositions(points)
  for(const [y,z] of [[.28,1.26],[.49,.87],[.70,.48],[.91,.09]]){
    assert.ok(points.some((n,i)=>i%3===1&&Math.abs(n-y)<1e-5&&Math.abs(points[i+1]-z)<1e-5))
  }
  pose(0,0)
  assert.ok(Math.abs(gap())<.01)
  destroy()
}))

test('Autocar • géométrie bornée et retrait complet pour les seize livrées',()=>withApp(app=>{
  const baseline=app.root.children.length
  for(const team of squads){
    const {root,destroy}=createCoach(app,app.root,team)
    const meshes=root.findComponents('render').flatMap(r=>r.meshInstances.map(i=>i.mesh))
    const triangles=meshes.reduce((total,m)=>total+m.primitive[0].count/3,0)
    assert.ok(meshes.length<=7&&triangles>0&&triangles<=4200)
    assert.ok(root.name.includes(team.name))
    destroy()
    assert.equal(app.root.children.length,baseline)
    assert.ok(meshes.every(m=>m.refCount===0))
  }
}))
