import { test } from 'node:test'
import assert from 'node:assert/strict'
import { penaltyLens, penaltyRun } from '../src/penalty.ts'

function project(aspect,back,z,y=0) {
  const {distance,eye,target,fov}=penaltyLens(aspect)
  const f=.5/Math.tan(fov*Math.PI/360), t=(eye-target)/distance
  const h=eye-y, d=distance-back, depth=d+h*t
  return [.5+z*f*Math.hypot(1,t)/(depth*aspect),.5+(h-t*d)*f/depth]
}
test('cage, ballon et tireur à droite aux proportions du plan de référence',()=>{
  const ratio=16/9
  const [x,y]=project(ratio,0,2.4,1.9)
  assert.ok(x>.70 && x<.75 && y>.15 && y<.24)
  const [cx,cy]=project(ratio,3.30,0,.13)
  assert.ok(cx===.5 && cy>.66 && cy<.72)
  const pose=penaltyRun(0,ratio)
  const [sx,sy]=project(ratio,3.3+pose.back,pose.z)
  assert.ok(sx>.67 && sx<.74 && sy>.81 && sy<.90)
})
test('les deux poteaux et le tireur restent dans le cadre du portrait au panoramique',()=>{
  for (const ratio of [9/21,9/16,1,4/3,16/9,21/9]){
    assert.ok(project(ratio,0,-2.4)[0]>.08 && project(ratio,0,2.4)[0]<.92)
    for(let j=0;j<=100;j++){
      const pose=penaltyRun(j/100,ratio)
      const [x,y]=project(ratio,3.3+pose.back,pose.z+.47)
      assert.ok(x<.94 && y<.91)
    }
  }
})
