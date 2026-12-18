import { Contact,shoeVertices,type Height } from './sole.ts'
import type { Entity } from 'playcanvas'
import { tailoring,clothTargets } from './tailoring.ts'
type Body={x:number,z:number,vx:number,vz:number}
// Ressort critique à solution analytique. Le résultat ne dépend pas du nombre de sous-pas.
export class Spring {
 x=0;v=0
 readonly half:number
 constructor(half:number){this.half=half}
 follow(goal:number,dt:number){
  const w=1.67835/this.half,e=Math.exp(-dt*w)
  const a=this.x-goal,b=this.v+a*w
  this.x=goal+(a+b*dt)*e;this.v=(this.v-b*w*dt)*e
  return this.x
 }
}
export type Shadow=(position:{x:number,z:number},height:number,ground:number,yaw:number)=>void
export function fabric(entity:Entity,height:Height=()=>0,shadow?:()=>Shadow){
 const node=(id:string)=>entity.findByName(id)!
 const chest=node('Chest')
 const motion=tailoring(entity,clothTargets(entity))
 const feet=shoeVertices(entity)
 const legs=['L','R'].map((s,i)=>({lock:new Contact(feet[i]),shade:shadow?.(),foot:node('Foot'+s),toe:node('Toe'+s),shin:node('Shin'+s)}))
 return (p:Body,dt:number,cycle:number,playing:boolean,free:boolean,fixed=false)=>{
   motion(p,dt,cycle,playing)
   if(!free)chest.setLocalEulerAngles(0,0,0)
   for(const l of legs){
    l.lock.place(l.shin,l.foot,l.toe,p,dt,free,fixed,height)
    l.shade?.(l.lock.center,l.lock.height,l.lock.floor,l.lock.yaw)
   }
   return legs
 }
}
