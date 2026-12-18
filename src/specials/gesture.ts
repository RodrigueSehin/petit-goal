import { progress } from './visual.ts'
import {Quat,type GraphNode} from 'playcanvas'
import type { Match } from '../match.ts'
type Rig={entity:GraphNode,body:GraphNode,head:GraphNode,limbs:{leg:GraphNode,shin:GraphNode,upper:GraphNode,lower:GraphNode}[]}
const previous=new Quat(),adjust=new Quat(),local=new Quat()
const saturate=(x:number)=>Math.max(0,Math.min(1,x))

// Surcouche sur le geste déjà résolu. Compenser exactement l'orientation
// des jambes avant de modifier le pied libre et les bras.
export function signaturePose(r:Rig,m:Match,id:number,strain:number){
  if(m.phase!=='play'||m.shootout||m.penaltyActive)return
  const p=m.players[id],s=m.techniques[id]
  const t=progress(m,id)
  const launch=m.boostPlayer===id&&m.boosted?p.kick/.32:0
  if(!strain&&!t&&!launch||m.owner===id&&m.catchPose>0)return
  const [pitch,yaw,roll,arm,leg]=s.pose
  const load=saturate(strain), weight=Math.max(load,launch,Math.sin(Math.PI*t))
  const swing=launch?1-2*launch:1
  previous.copy(r.body.getLocalRotation())
  r.body.rotateLocal(pitch*weight*.64,yaw*weight*swing,roll*weight)
  adjust.copy(r.body.getLocalRotation()).invert().mul(previous)
  for(const [j,l] of r.limbs.entries()){
    const sign=j===0?1:-1
    l.leg.setLocalRotation(local.mul2(adjust,l.leg.getLocalRotation()))
    l.upper.rotateLocal(sign*arm*.5*weight,0,sign*Math.abs(arm)*.54*weight)
    l.lower.rotateLocal(-Math.abs(leg)*.8*weight,0,sign*yaw*weight*.44)
    if(j===(id===1||id===4?0:1)&&load)l.leg.rotateLocal(leg*load,0,-yaw*.22*load)
  }
  r.head.rotateLocal(-pitch*.45*weight,(s.id==='blind'?-63:-yaw*.48)*weight,-roll*.56*weight)
  const u=1-launch
  const foot=r.limbs[1]
  switch(s.id){
    case 'bike':{
      const h=launch?Math.sin(Math.PI*Math.min(1,u*.84+.16)):0
      r.entity.translateLocal(0,.67*h,0)
      r.body.rotateLocal(-79*h,0,-26*h)
      foot.leg.rotateLocal(-68*h,0,0)
      foot.shin.rotateLocal(-25*h,0,0)
      r.limbs[0].leg.rotateLocal(21*h,0,0)
      break
    }
    case 'cross':foot.leg.rotateLocal(21*load,-28*weight,31*load);break
    case 'heel':foot.leg.rotateLocal(49*launch,0,-12*launch);break
    case 'turn':if(t)r.entity.rotateLocal(0,360*t,0);break
    case 'sole':if(t)foot.shin.rotateLocal(38*weight,0,0);break
    case 'cut':case 'zig':case 'flip':
      r.body.rotateLocal(0,12*weight,19*Math.sin((s.id==='zig'?4:2)*Math.PI*t));break
    case 'rush':r.entity.translateLocal(0,-.49*weight,0);r.body.rotateLocal(52*weight,0,16*weight);break
    case 'punch':case 'bowl':r.limbs[0].upper.rotateLocal(-72*weight,0,0);break
  }
}
