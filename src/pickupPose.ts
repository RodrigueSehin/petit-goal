import {Vec3,type GraphNode} from 'playcanvas'
import {grip} from './throw.ts'
import {placeShoe} from './stride.ts'
import {planted} from './sole.ts'
import type {Player,Match} from './match.ts'
import type {Retrieval} from './retrieval.ts'

type Rig={entity:GraphNode,body:GraphNode,head:GraphNode,limbs:Parameters<typeof placeShoe>[1][]}
const fade=(x:number)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
const yaw=(p:Player)=>Math.atan2(p.fx,p.fz)
const foot=(p:Player,side:number)=>({x:p.x+side*p.fz*.15,z:p.z-side*p.fx*.15,yaw:yaw(p)})
const start=(p:Player)=>({p,last:0,x:p.x,z:p.z,angle:yaw(p),steps:0,feet:[foot(p,1),foot(p,-1)]})
const gait=new WeakMap<GraphNode,ReturnType<typeof start>>()

// Les pas du demi-tour comptent eux aussi. Chaque semelle garde son point
// au sol jusqu'à ce que l'autre ait retrouvé son appui.
export function pickupPose(r:Rig,p:Player,b:Match['ball'],v:Retrieval){
  let state=gait.get(r.entity)
  if(!state||state.p!==p||v.elapsed<state.last||v.elapsed-state.last>.15){
    state=start(p)
    gait.set(r.entity,state)
  }
  const speed=Math.hypot(p.vx,p.vz),angle=yaw(p),swing=angle-state.angle
  const step=Math.hypot(state.x-p.x,state.z-p.z)+.23*Math.abs(Math.atan2(Math.sin(swing),Math.cos(swing)))
  state.steps+=step/(.31+.045*Math.min(4.5,speed))
  Object.assign(state,{x:p.x,z:p.z,angle,last:v.elapsed})
  const hands=v.method==='hands'
  const clampBall=!hands&&v.flight===0?fade(v.bend/.14):0
  const contact=hands?v.catch:0,bend=v.bend
  const walking=Math.min(1,speed/2.1)
  const pelvis=.887-.304*bend-.055*walking
  r.entity.setPosition(p.x,pelvis-.91,p.z)
  r.entity.setEulerAngles(0,angle*180/Math.PI,0)
  r.body.setLocalEulerAngles(6+68*bend+8*walking-10*contact*(1-bend),0,0)
  r.head.setLocalEulerAngles(-39*bend+6*(1-contact),0,0)
  const ball=new Vec3(b.x,Math.max(.2115,b.y),b.z)
  for(const [j,l] of r.limbs.entries()){
    const side=j?-1:1,shoe=state.feet[j]
    const phase=(state.steps+j)%2
    const swing=phase<1&&(step>.00001||walking>.02)
    const under=j?clampBall:0
    const locked=!under&&(!swing||clampBall>0)
    const tap=!hands&&v.flight>0&&j===1 ? .125*Math.sin(v.flight*2*Math.PI)**2 : 0
    if(!locked){
      const at=foot(p,side),lead=.061+.022*Math.sin(Math.PI*phase)
      const weight=fade(phase)
      shoe.x+=(at.x+lead*p.vx-shoe.x)*weight
      shoe.z+=(at.z+lead*p.vz-shoe.z)*weight
      shoe.yaw=angle
    }
    const dx=shoe.x-p.x,dz=shoe.z-p.z
    const x=dx*p.fz-dz*p.fx,z=dx*p.fx+dz*p.fz
    const lift=(swing?.118*walking*Math.sin(Math.PI*phase)**2:0)*(1-under)+.388*under
    placeShoe(r.body,l,pelvis,x*(1-under),z*(1-under)+.28*under+(swing?tap:0),lift)
    planted.set(l.shin,{x:shoe.x,z:shoe.z,yaw:shoe.yaw,planted:locked,phase:phase%1,braking:false,pivot:true})
    l.upper.setLocalScale(1,1,1);l.lower.setLocalScale(1,1,1)
    l.upper.setLocalPosition(side*.205,.404,0)
    l.upper.setLocalEulerAngles(-11+side*32*walking*Math.sin(state.steps*Math.PI),0,side*(8+14*walking))
    l.lower.setLocalEulerAngles(-25-26*walking,0,0)
    if(contact){
      const top=l.upper.getLocalRotation().clone(),bottom=l.lower.getLocalRotation().clone()
      grip(l.upper,l.lower,side,ball,r.entity.getRotation())
      for(const [part,rest] of [[l.upper,top],[l.lower,bottom]] as const){
        part.setLocalRotation(rest.slerp(rest,part.getLocalRotation(),contact))
        part.setLocalScale(1,1+(part.getLocalScale().y-1)*contact,1)
      }
    }
  }
}
