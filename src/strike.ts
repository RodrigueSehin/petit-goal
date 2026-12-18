import { Quat, type GraphNode } from 'playcanvas'
type Bones={
  body:GraphNode; head:GraphNode
  limbs:{leg:GraphNode;shin:GraphNode;upper:GraphNode;lower:GraphNode}[]
}
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const smooth=(x:number)=>clamp(x)**2*(3-2*clamp(x))
const target=new Quat(), out=new Quat()
function pose(node:GraphNode,weight:number,x:number,y:number,z:number){
  target.setFromEulerAngles(x,y,z)
  node.setLocalRotation(out.slerp(node.getLocalRotation(),target,weight))
}

// La jambe d'appui garde la rotation calculée par stridePose. Seules la jambe
// de frappe et les épaules se détachent progressivement de la course.
export function strikePose(r:Bones,id:number,kick:number,charge:number,special:boolean,pace:number){
  const t=clamp(1-kick/.32)
  const hit=kick>0?1-smooth((t-.43)/.57):0
  const load=kick>0?0:smooth(charge)
  if(!hit&&!load)return
  const swing=Math.sin(Math.PI*smooth(t))
  const arm=Math.max(load*.68,hit)
  const leftFoot=id===1||id===4
  const side=leftFoot?1:-1
  const leg=r.limbs[leftFoot?0:1]
  const curve=special?(id===1?19:id===0?10:id===4?-9:0):0
  const rise=special?(id===4||id===5?16:id===2?0:8):2
  const wind=load*(1-.55*pace)
  const reach=Math.max(wind,hit)
  const follow=kick>0?smooth(t*2.5):0
  const hip=kick>0?-55-23*swing-rise:5+14*load
  pose(leg.leg,reach,hip,side*(6+curve*follow),side*(7+6*follow))
  pose(leg.shin,reach,kick>0?12+18*smooth((t-.3)*2.5):51+load*12,0,side*2)
  // Le bras opposé s'ouvre tandis que celui du pied de frappe revient vers le flanc.
  for(let i=0;i<2;i++){
    const s=i===0?1:-1
    const opposite=s!==side
    const extension=opposite?44+23*swing:22+17*load
    pose(r.limbs[i].upper,arm,opposite?-11-18*load+27*follow:18-32*follow,s*8,s*extension)
    pose(r.limbs[i].lower,arm,-27-12*load-13*swing,-s*14,s*6)
  }
  r.head.rotateLocal(-4*load,side*(load*12-hit*13*follow),side*5*(load-swing))
}
