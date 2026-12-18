import { Contact,shoeVertices,type Height } from './sole.ts'
import type { Entity } from 'playcanvas'
import { tailoring,clothTargets } from './tailoring.ts'
import { corpsDe } from './corps/index.ts'
type Body={x:number,z:number,vx:number,vz:number}
export {Spring} from './corps/rotations.ts'
export type Shadow=(position:{x:number,z:number},height:number,ground:number,yaw:number)=>void
export function fabric(entity:Entity,height:Height=()=>0,shadow?:()=>Shadow){
 const node=(id:string)=>entity.findByName(id)!
 // Avec la couche corps, Spine et Chest lui appartiennent : elle met le buste
 // au repos hors des gestes libres, et le tissu lit sa pose sans l'écraser.
 const chest=corpsDe(entity)?.actif?null:node('Chest')
 const motion=tailoring(entity,clothTargets(entity))
 const feet=shoeVertices(entity)
 const legs=['L','R'].map((s,i)=>({lock:new Contact(feet[i]),shade:shadow?.(),foot:node('Foot'+s),toe:node('Toe'+s),shin:node('Shin'+s)}))
 return (p:Body,dt:number,cycle:number,playing:boolean,free:boolean,fixed=false)=>{
   motion(p,dt,cycle,playing)
   if(!free)chest?.setLocalEulerAngles(0,0,0)
   for(const l of legs){
    l.lock.place(l.shin,l.foot,l.toe,p,dt,free,fixed,height)
    l.shade?.(l.lock.center,l.lock.height,l.lock.floor,l.lock.yaw)
   }
   return legs
 }
}
