import {trickFrame,type Trick} from './gestes.ts'
import {placeShoe} from './stride.ts'
import type {GraphNode} from 'playcanvas'

type Rig={body:GraphNode;entity:GraphNode;head:GraphNode;limbs:Parameters<typeof placeShoe>[1][]}
export function trickPose(r:Rig,p:{x:number;z:number},trick:Trick){
  const f=trickFrame(trick),k=trick.kind,hand=trick.hand
  const bank=(k==='step'?Math.sin(f.a*Math.PI*2):f.w)*hand
  r.entity.setLocalEulerAngles(0,Math.atan2(f.fx,f.fz)*180/Math.PI,0)
  r.body.rotateLocal(9*f.w,k==='fake'?-37*bank:12*bank,bank*(k==='bridge'?19:-14))
  r.head.rotateLocal(-6*f.w,-18*bank,8*bank)
  r.entity.setPosition(p.x,-.09-.07*f.w,p.z)
  for(const [j,l] of r.limbs.entries()){
    const side=j?-1:1,play=side===hand
    const step=k==='step'?Math.sin(f.a*2*Math.PI)*.24:0
    const extra=k==='fake'?-.37*f.w:k==='bridge'?.34*f.w:k==='spin'?.16*Math.sin(f.a*2*Math.PI):.15*f.w
    placeShoe(r.body,l,.82-.07*f.w,.16*side+(play?step:0),play?.1+extra:-.09+.08*f.w,play?.065*f.w:0)
    l.upper.rotateLocal(play?36*f.w:-28*f.w,0,side*26*f.w)
  }
}
