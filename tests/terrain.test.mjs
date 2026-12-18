import test from 'node:test'
import assert from 'node:assert/strict'
import * as pc from 'playcanvas'
import { breeze, makeGrass, verge } from '../src/grass.ts'

test('terrain • la brise incline les brins sans déplacer les racines',()=>{
  const root=new pc.Entity(),branch=new pc.Entity()
  root.addChild(branch)
  for(const k of [-.15,0,.15]){
    breeze(root,branch,k)
    for(const y of [0,.25]){
      const p=branch.getWorldTransform().transformPoint(new pc.Vec3(13,y,-8.7))
      assert.ok(p.distance(new pc.Vec3(13+k*y,y,-8.7))<1e-5)
    }
  }
})

test('terrain • les angles verdissent et la bouche des buts reste dégagée',()=>{
  assert.equal(verge(0,0),0)
  for(const side of [-1,1]){
    assert.ok(verge(18*side,10)>.6)
    assert.ok(verge(19*side,0)<.05)
  }
})

for(const mobile of [true,false])test('terrain • quatre groupes hors jeu '+(mobile?'tactile':'ordinateur'),()=>{
  const old=globalThis.matchMedia
  globalThis.matchMedia=()=>({matches:mobile})
  const canvas={id:'terrain',width:100,height:100}
  const app=new pc.Application(canvas,{graphicsDevice:new pc.NullGraphicsDevice(canvas)})
  try{
    const update=makeGrass(app)
    update(2.82)
    assert.equal(app.root.children.length,4)
    let total=0
    for(const group of app.root.children){
      const grass=group.children[0]
      const mesh=grass.render.meshInstances[0].mesh
      total+=mesh.primitive[0].count/3
      const p=[]
      assert.ok(mesh.getPositions(p)<65535)
      for(let i=0;i<p.length;i+=3){
        // Marge conservatrice à l'inclinaison maximale du vent.
        assert.ok(Math.abs(p[i])-Math.abs(p[i+1])*.15>18.08||Math.abs(p[i+2])>10.08)
      }
    }
    assert.ok(total>20000&&total<(mobile?30000:65000))
  }finally{
    app.destroy()
    if(old)globalThis.matchMedia=old
    else delete globalThis.matchMedia
  }
})
