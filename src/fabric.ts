import { FootLock } from './grounding.ts'
import { Vec3,type Entity } from 'playcanvas'
type Body={x:number,z:number,vx:number,vz:number}
const limit=(v:number,r:number)=>Math.max(-r,Math.min(r,v))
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
 const front=node('HemFront'),back=node('HemBack'),chest=node('Chest')
 const legs=['L','R'].map(s=>({lock:new FootLock(),sleeve:node('Sleeve'+s),short:node('Short'+s),foot:node('Foot'+s),toe:node('Toe'+s),
   shin:node('Shin'+s),a:new Spring(.044),b:new Spring(.058)}))
 const hem=new Spring(.057),lean=new Spring(.044),direction=new Vec3()
 let vx=0,vz=0,active=false
 return (p:Body,dt:number,cycle:number,playing:boolean,free:boolean)=>{
   const t=Math.min(.07,dt)
   const ax=active&&playing?(p.vx-vx)/Math.max(dt,.005):0
   const az=active&&playing?(p.vz-vz)/Math.max(dt,.005):0
   vx=p.vx;vz=p.vz;active=playing
   entity.getLocalRotation().transformVector(Vec3.BACK,direction)
   const drive=limit((ax*direction.x+az*direction.z)*.46,15)
   const bank=lean.follow(limit((ax*direction.z-az*direction.x)*.16,7),t)
   const run=playing?Math.min(1,Math.hypot(vx,vz)/5.8):0
   const flap=hem.follow(drive+run*(6+Math.sin(cycle*2)*5),t)
   // Deux pans indépendants, toujours vers l’extérieur du bassin.
   front.setLocalEulerAngles(-Math.max(0,-flap),0,bank)
   back.setLocalEulerAngles(Math.max(0,flap),0,bank)
   if(!free)chest.setLocalEulerAngles(0,0,0)
   for(let i=0;i<2;i++){
    const l=legs[i],side=i===0?1:-1
    const wave=run*Math.cos(cycle+.52)*side
    l.sleeve.setLocalEulerAngles(l.a.follow(13*wave+drive*.42,t),0,side*run*2+bank*.42)
    l.short.setLocalEulerAngles(l.b.follow(-11*wave+drive*.5,t),0,side*Math.abs(wave)*2)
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
