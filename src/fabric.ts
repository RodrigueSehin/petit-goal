import { FootLock } from './grounding.ts'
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
export function fabric(entity:Entity){
 const node=(id:string)=>entity.findByName(id)!
 const chest=node('Chest')
 const motion=tailoring(entity,clothTargets(entity))
 const legs=['L','R'].map(s=>({lock:new FootLock(),foot:node('Foot'+s),toe:node('Toe'+s),shin:node('Shin'+s)}))
 return (p:Body,dt:number,cycle:number,playing:boolean,free:boolean)=>{
   motion(p,dt,cycle,playing)
   const run=playing?Math.min(1,Math.hypot(p.vx,p.vz)/5.8):0
   if(!free)chest.setLocalEulerAngles(0,0,0)
   for(const l of legs){
    // Laisser retomber la pointe quand la jambe se replie derrière le bassin.
    // La cheville se remet à plat avant le contact et reste libre pour l’IK de frappe.
    const height=l.shin.getPosition().y
    const lift=free?Math.max(0,Math.min(1,(height-.53)/.16)):0
    l.lock.sample(l.shin,l.foot,dt,free&&lift===0)
    l.foot.setLocalEulerAngles(lift*run*12,0,0)
    l.toe.setLocalEulerAngles(-lift*run*5,0,0)
   }
   return legs
 }
}
