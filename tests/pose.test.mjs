import {GraphNode,Vec3} from 'playcanvas'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {grip,handOffset,throwPose} from '../src/throw.ts'

test('les deux paumes suivent le ballon pendant 121 poses sur chaque ligne',()=>{
  for(const direction of [0,180])for(const side of [1,-1]){
    const base=new GraphNode(),chest=new GraphNode(),arm=new GraphNode(),forearm=new GraphNode()
    base.addChild(chest);chest.addChild(arm);arm.addChild(forearm)
    base.setLocalPosition(7,0,-8)
    base.setLocalEulerAngles(0,direction,0)
    chest.setLocalPosition(0,.91,0);arm.setLocalPosition(.205*side,.449,0)
    forearm.setLocalPosition(.099*side,-.269,.001)
    for(let i=0;i<=120;i++){
      const pose=throwPose(i/120,0,0)
      const center=base.getWorldTransform().transformPoint(new Vec3(0,pose.height,pose.depth))
      chest.setLocalEulerAngles(pose.tilt,0,0)
      grip(arm,forearm,side,center,base.getRotation())
      const point=forearm.getWorldTransform().transformPoint(handOffset(side))
      assert.ok(Math.abs(point.distance(center)-.2115)<.01)
      assert.ok(arm.getLocalScale().y<1.25)
      assert.ok(forearm.getLocalScale().y<1.31)
    }
  }
})

test('prise de face, les deux paumes referment le ballon contre le buste',()=>{
  for(const direction of [-90,90])for(const side of [-1,1]){
    const base=new GraphNode(),chest=new GraphNode(),arm=new GraphNode(),forearm=new GraphNode()
    base.addChild(chest);chest.addChild(arm);arm.addChild(forearm)
    base.setLocalEulerAngles(0,direction,0)
    chest.setLocalPosition(0,.91,0);arm.setLocalPosition(.205*side,.404,0)
    forearm.setLocalPosition(.099*side,-.269,.001)
    for(const breath of [-1,0,1]){
      const center=base.getWorldTransform().transformPoint(new Vec3(0,1.18+.02*breath,.407))
      chest.setLocalEulerAngles(5+9*(.32+.14*breath),0,0)
      grip(arm,forearm,side,center,base.getRotation())
      const point=forearm.getWorldTransform().transformPoint(handOffset(side))
      assert.ok(Math.abs(point.distance(center)-.2115)<.01)
      assert.ok(arm.getLocalScale().y<1.1&&forearm.getLocalScale().y<1.1)
    }
  }
})
