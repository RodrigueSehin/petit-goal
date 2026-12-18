import { Quat, Vec3, type GraphNode } from 'playcanvas'
import { aimToe, placeShoe } from './stride.ts'
import type { Player } from './match'
type Limb={leg:GraphNode,shin:GraphNode,upper:GraphNode,lower:GraphNode}
type Rig={entity:GraphNode,body:GraphNode,limbs:Limb[]}
const hip=new Vec3(),knee=new Vec3(),forward=new Vec3(),a=new Quat(),b=new Quat(),c=new Quat()
const saturate=(v:number)=>Math.max(0,Math.min(1,v))
const smooth=(t:number)=>saturate(t)**2*(3-2*saturate(t))
const rad=180/Math.PI
function rotate(node:GraphNode,weight:number,x:number,y:number,z:number){
 node.setLocalRotation(c.slerp(node.getLocalRotation(),a.setFromEulerAngles(x,y,z),weight))
}
// Le bout de la chaussure remonte lorsque la jambe se tend à plat.
// Pivoter autour de la hanche conserve les longueurs des deux segments.
function clearGrass(l:Limb){
  const mat=l.shin.getWorldTransform(),m=mat.data
  let low=Infinity
  for(const z of [-.104,.018,.173])for(const x of [-.055,.055])for(const y of [-.47,-.364]){
    const level=m[1]*x+m[5]*y+m[9]*z+m[13]
    if(level<low){low=level;mat.transformPoint(hip.set(x,y,z),knee)}
  }
  if(low>=.011)return
  knee.sub(l.leg.getPosition())
  forward.copy(knee);forward.y+=.011-low
  a.setFromDirections(knee.normalize(),forward.normalize())
  l.leg.setRotation(b.mul2(a,l.leg.getRotation()))
}
export function duelPose(r:Rig,p:Player,ball:{x:number,y:number,z:number}){
 const time=p.slide||0,fall=p.stumble||0,slide=time>0
 if(p.dodge){
   const w=Math.sin(Math.PI*p.dodge/.36)
   const jump=!!p.jump
   r.entity.setLocalPosition(p.x,(jump?.33:-.065)*w,p.z)
   rotate(r.body,w,jump?21:14,17,jump?0:19)
   r.limbs.forEach(({leg,shin,upper,lower},i)=>{
     rotate(leg,w,jump?(i?-65:-97):i?-48:-15,0,i?15:-18)
     rotate(shin,w,jump?94:32,0,0)
     rotate(upper,w,i?35:-55,0,i?57:-57);rotate(lower,w,-46,0,0)
   })
   return true
 }
 if(!fall&&!slide&&!p.lunge&&!p.tackleFoot)return false
 const side=p.tackleFoot===1?1:-1
 if(fall){
   const down=fall>.36
   const k=down?smooth((.64-fall)*7):Math.sin(Math.PI*fall/.36)
   r.entity.setLocalPosition(p.x,(down?-.35:.094)*k,p.z)
   rotate(r.body,k,down?51:32,12,side*18)
   r.limbs.forEach(({leg,shin,upper,lower},i)=>{
     rotate(leg,k,i?-44:-87,0,i?12:-6);rotate(shin,k,i?90:73,0,0)
     rotate(upper,k,-82,0,i?64:-64);rotate(lower,k,-31,0,0)
   })
   return true
 }
 const weight=slide?smooth((1-time)*8)*smooth(time*3.6):smooth(p.kick/.12)
 if(!weight)return false
 const striking=side===1?0:1
 const low=(slide?.76:.18)*weight
 const torso=r.body.getLocalRotation()
 rotate(r.body,weight,slide?-18:19,side*10,side*(slide?17:11))
 r.entity.getLocalRotation().transformVector(Vec3.BACK,forward)
 const x=ball.x-p.x,z=ball.z-p.z,along=x*forward.x+z*forward.z
 const push=weight*Math.min(.27,Math.max(0,along-(slide?1.06:.85)))
 r.entity.setLocalPosition(p.x+forward.x*push,-low,p.z+forward.z*push)
 const pelvis=.91-low
 const support=r.limbs[1-striking],leg=r.limbs[striking]
 if(!slide)placeShoe(r.body,support,pelvis,-side*.17,-.12,0)
 else {
   rotate(support.leg,weight,-79,-side*24,-side*41)
   rotate(support.shin,weight,106,side*20,side*65)
 }
 torso.transformVector(leg.leg.getLocalPosition(),hip)
 const rest=leg.shin.getLocalPosition()
 const across=Math.max(-.3,Math.min(.3,forward.z*x-forward.x*z-hip.x))
 const reach=Math.max(.32,Math.min(.94,along-hip.z-push-.13))
 const target=aimToe(rest,across,pelvis+hip.y-.14,reach,knee)
 a.setFromDirections(forward.copy(rest).normalize(),knee.normalize())
 b.copy(torso).invert().mul(a)
 leg.leg.setLocalRotation(c.slerp(leg.leg.getLocalRotation(),b,weight))
 b.setFromAxisAngle(Vec3.RIGHT,target);b.mul2(a.invert(),b)
 leg.shin.setLocalRotation(c.slerp(leg.shin.getLocalRotation(),b,weight))
 if(slide){clearGrass(leg);clearGrass(support)}
 for(const [i,l] of r.limbs.entries()){
   rotate(l.upper,weight,i===striking?43:-37,0,(i?-1:1)*(slide?64:47))
   rotate(l.lower,weight,slide?-18:-45,0,0)
 }
 return true
}
