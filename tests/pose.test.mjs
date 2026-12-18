import {GraphNode,Vec3,StandardMaterial,SHADERLANGUAGE_GLSL} from 'playcanvas'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {grip,handOffset,throwPose} from '../src/throw.ts'
import {makeInk} from '../src/ink.ts'
import {drawTrail} from '../src/trail.ts'
import {SIGNATURES} from '../src/signatures.ts'

test('tenues • les maillots de garde suivent le format et le duel, sans teinter les autres joueurs',()=>{
  const original=new StandardMaterial()
  const parts=Array.from({length:8},(_,id)=>['Body','ArmL','ArmR','Head','ForearmL'].map(piece=>({
    id,piece,entity:{name:'P'+id+'_'+piece},meshInstances:[{material:original}]
  }))).flat()
  const dress=makeInk({findComponents:()=>parts})
  for(const [green,red] of [[2,5],[-1,-1],[-1,5],[0,-1],[2,5],[-1,-1]]){
    dress(green,red)
    for(const {id,piece,meshInstances} of parts){
      const chunks=meshInstances[0].material.getShaderChunks(SHADERLANGUAGE_GLSL)
      assert.equal(chunks.has('combinePS'),true)
      assert.equal(chunks.has('diffusePS'),[green,red].includes(id)&&['Body','ArmL','ArmR'].includes(piece))
    }
  }
  assert.equal(original.getShaderChunks(SHADERLANGUAGE_GLSL).has('diffusePS'),false)
})

test('les huit techniques conservent un tracé distinct avec une caméra oblique',()=>{
  const points=Array.from({length:13},(_,i)=>({x:20+8*i,y:135-i*i*.6}))
  const paths=new Set()
  assert.equal(SIGNATURES.length,8)
  for(const [id,skill] of SIGNATURES.entries()){
    let depth=0
    const segments=[]
    const record=(...v)=>{assert.ok(v.every(Number.isFinite));segments.push(v)}
    const context={
      save(){depth++},restore(){depth--},beginPath(){},fill(){},
      translate:record,rotate:record,moveTo:record,lineTo:record,ellipse:record,
      stroke(){assert.ok(this.globalAlpha>=0&&this.globalAlpha<=1)}
    }
    drawTrail(context,points,id,1.52,1.17,.89)
    assert.equal(context.shadowColor,skill.color)
    assert.equal(depth,0)
    paths.add(JSON.stringify(segments))
  }
  assert.equal(paths.size,8)
})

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
