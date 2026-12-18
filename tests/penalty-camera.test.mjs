import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PITCH } from '../src/match.ts'
const runup=PITCH.halfLength-PITCH.spot
import { penaltyLens, penaltyRun, penaltyCaption } from '../src/penalty.ts'

function project(aspect,back,z,y=0) {
  const {distance,eye,target,fov}=penaltyLens(aspect)
  const f=.5/Math.tan(fov*Math.PI/360), t=(eye-target)/distance
  const h=eye-y, d=distance-back, depth=d+h*t
  return [.5+z*f*Math.hypot(1,t)/(depth*aspect),.5+(h-t*d)*f/depth]
}
test('cage, ballon et tireur à droite avec sept mètres entre le point de tir et la ligne',()=>{
  const ratio=16/9
  assert.equal(runup,7)
  const [x,y]=project(ratio,0,2.9,2.6)
  assert.ok(x>.67 && x<.70 && y>.135 && y<.21)
  const [cx,cy]=project(ratio,runup,0,.13)
  assert.ok(cx===.5 && cy>.66 && cy<.72)
  const pose=penaltyRun(0,ratio)
  const [sx,sy]=project(ratio,runup+pose.back,pose.z)
  assert.ok(sx>.67 && sx<.74 && sy>.81 && sy<.90)
})
test('les deux poteaux et le tireur restent dans le cadre du portrait au panoramique',()=>{
  for (const ratio of [9/21,9/16,1,4/3,16/9,21/9]){
    assert.ok(project(ratio,0,-2.9)[0]>.08 && project(ratio,0,2.9)[0]<.92)
    for(let j=0;j<=100;j++){
      const pose=penaltyRun(j/100,ratio)
      const [x,y]=project(ratio,runup+pose.back,pose.z+.47)
      assert.ok(x<.94 && y<.91)
    }
  }
})

test('les bulles de penalty dégagent le gardien, le cadre et le ballon',()=>{
  for (const [w,h] of [[320,568],[390,844],[430,932],[580,320],[740,340],[844,390],[1024,768],[1280,720],[1920,1080]]){
    const ratio=w/h
    const roof=project(ratio,0,0,2.65)[1]*h
    const base=project(ratio,0,0,0)[1]*h
    const ball=project(ratio,runup,0,.26)[1]*h
    for (const width of [106,180,245]){
      const height=Math.max(14,Math.min(22,h*.023))*1.65
      const {x,y}=penaltyCaption(w,h,project(ratio,0,0,2.6)[1]*h,width,height)
      assert.ok(x>width/2&&x<w-width/2)
      assert.ok(y-height-width*.024>0&&y+width*.024<ball)
      assert.ok(y+width*.024<roof||y-height-width*.024>base)
    }
  }
})
