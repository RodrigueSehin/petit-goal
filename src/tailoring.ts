import {Quat,Vec3,type GraphNode,type Entity,type MorphInstance} from 'playcanvas'
import {corpsDe} from './corps/index.ts'
const step=1/120,deg=180/Math.PI
const clamp=(x:number,low=0,high=1)=>Math.max(low,Math.min(high,x))
const span=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
type Motion={vx:number,vz:number}
type Station={node:GraphNode,spring:Hinge,sin:number,cos:number}

// Hinge travaille en degrés. L’amortissement est le rapport au régime
// critique. L’intégration semi-implicite a toujours le même pas de 1/120 s.
export class Hinge {
 angle=0
 speed=0
 omega:number
 damping:number
 max:number
 constructor(frequency:number,ratio:number,angle:number){
  this.omega=Math.PI*2*frequency
  this.damping=2*ratio*this.omega
  this.max=angle
 }
 clear(){this.angle=this.speed=0}
 solve(goal:number,minimum=-this.max){
  this.speed+=step*(this.omega*this.omega*(goal-this.angle)-this.damping*this.speed)
  const next=this.angle+step*this.speed
  this.angle=clamp(next,minimum,this.max)
  if(next!==this.angle)this.speed=0
  return this.angle
 }
}

// Le ressort travaille dans le repère de son parent. Une capsule s’étend
// de a à b. Les coordonnées transversales et le rayon incluent la marge
// de 10 mm. Le ventre utilise la même projection avec a=b.
export function clearance(x:number,y:number,z:number,a:number,b:number,r:number){
 const dy=y-clamp(y,a,b)
 return Math.hypot(x,dy,z)-r
}
function barrier(clearance:number,length:number,max:number){
 return -Math.asin(clamp(clearance/length,0,Math.sin(max/deg)))*deg
}
const tilt=(bone:GraphNode,written?:Quat)=>{
 const q=written??bone.getLocalRotation()
 return Math.acos(clamp(1-2*(q.x*q.x+q.z*q.z),-1,1))*deg
}
export function tailoring(root:GraphNode,targets:MorphInstance[]=[]){
 const node=(key:string)=>root.findByName(key)!
 const body=node('Body')
 // Après la couche corps, la rotation locale de Arm est exprimée dans le
 // repère de la clavicule. Les correctifs se règlent sur la pose écrite par
 // le jeu, dans le repère de Body, et la manche ne suit pas la torsion du bras.
 const corps=corpsDe(root)
 const pose=corps?.actif?corps.pose:null
 const twisted=new Quat()
 const forward=new Vec3(),leftHem=new Vec3(),rightHem=new Vec3()
 const hems:Station[]=Array.from({length:16},(_,i)=>{
  const k=i>>1,tip=i%2===1,a=k*Math.PI/4
  return {node:node('Hem'+k+(tip?'Tip':'')),sin:Math.sin(a),cos:Math.cos(a),
    spring:new Hinge(tip?3:3.25,tip?.4:.42,25)}
 })
 const arms=['L','R'].map(s=>({upper:node('Arm'+s),leg:node('Thigh'+s),sleeve:node('Sleeve'+s),cuff:node('Cuff'+s),
  shorts:node('Short'+s),rear:node('Rear'+s),a:new Hinge(3.7,.5,20),b:new Hinge(2.8,.48,18),c:new Hinge(2.65,.47,18)}))
 const shapes=targets.flatMap(face=>face.morph.targets.map((t,i)=>({face,i,key:t.name as keyof typeof correct})))
 const correct={Overhead:0,Lean:0,KickL:0,KickR:0}
 const armLimit=barrier(clearance(0,-.178,.098,-.26,0,.066),.154,20)
 const thighLimit=barrier(clearance(0,-.321,.125,-.4,0,.084),.22,18)
 let vx=0,vz=0,acc=0,clock=0,active=false,lastCycle=0
 return (p:Motion,dt:number,cycle:number,playing:boolean)=>{
  if(dt===0&&active&&playing)return
  const skip=dt<=0||dt>.12||!active||!playing
  if(skip){
   for(const h of hems)h.spring.clear()
   for(const a of arms){a.a.clear();a.b.clear();a.c.clear()}
   vx=p.vx;vz=p.vz;lastCycle=cycle;acc=0
  }
  active=playing
  const run=playing?clamp(Math.hypot(p.vx,p.vz)/5.8):0
  const h=Math.max(dt,step)
  root.getLocalRotation().transformVector(Vec3.BACK,forward)
  const ax=(p.vx-vx)/h,az=(p.vz-vz)/h
  const drive=clamp((ax*forward.x+az*forward.z)*.65,-252,252)
  const turn=clamp((ax*forward.z-az*forward.x)*.39,-95,95)
  const breeze=clamp((p.vx*forward.x+p.vz*forward.z)/5.8,-1,1)
  const flap=3.2*clamp((run*5.8-4)/1.8)
  const delta=span(lastCycle,cycle)
  if(!skip)acc+=dt
  while(acc+1e-9>=step){
   acc-=step;clock+=step
   const phase=cycle-delta*acc/h
   for(let i=0;i<16;i+=2){
    const hem=hems[i],tip=hems[i+1]
    const gust=flap*Math.sin(clock*45.24+i)
    const swing=run*(4.5+15*Math.sin(phase+.42*i))
    const gravity=run*(-2.6*hem.cos)
    const goal=swing+gravity-(drive+7*breeze)*hem.cos-turn*hem.sin
    const x=.256*hem.sin,z=.176*hem.cos
    const gap=Math.min(clearance(x,.938,z,.893,1.04,.14),clearance(x,.938,z,1.08,1.08,.137))
    const minimum=barrier(gap,.43,25)
    const base=hem.spring.solve(goal,minimum)
    tip.spring.solve(.68*base+.32*goal+gust,minimum)
   }
   for(let i=0;i<2;i++){
    const side=i?-1:1,arm=arms[i],wave=run*Math.cos(phase+.32)*side
    arm.a.solve(19*wave-.09*drive,-20)
    arm.b.solve(14*wave+.09*drive,thighLimit)
    arm.c.solve(-14*wave-.09*drive,thighLimit)
   }
  }
  for(let i=0;i<16;i++){
   const hem=hems[i]
   const flutter=i%2?flap*Math.sin(clock*45.24+i):0
   const a=clamp(hem.spring.angle+flutter,-25,25)*(1-.91*Math.abs(hem.sin)**4)
   hem.node.setLocalEulerAngles(-a*hem.cos,0,a*hem.sin)
  }
  // À 32 cm sous la hanche, les deux bas du short s’écartent légèrement
  // quand les cuisses se rapprochent dans un changement de direction.
  arms[0].leg.getLocalRotation().transformVector(Vec3.DOWN,leftHem).mulScalar(.32).add(arms[0].leg.getLocalPosition())
  arms[1].leg.getLocalRotation().transformVector(Vec3.DOWN,rightHem).mulScalar(.32).add(arms[1].leg.getLocalPosition())
  const spread=clamp((.155-leftHem.distance(rightHem))/.2*deg,0,8)
  for(let i=0;i<2;i++){
   const arm=arms[i],side=i?-1:1
   arm.sleeve.setLocalEulerAngles(clamp(arm.a.angle,armLimit,-armLimit),0,side*run*2)
   if(pose&&pose.torsion>0)arm.sleeve.setLocalRotation(twisted.mul2(pose.detorsion[i],arm.sleeve.getLocalRotation()))
   arm.cuff.setLocalEulerAngles(clamp(arm.a.angle,-7,7),0,0)
   arm.shorts.setLocalEulerAngles(-arm.b.angle,0,side*spread)
   arm.rear.setLocalEulerAngles(arm.c.angle,0,side*spread)
  }
  const left=tilt(arms[0].leg),right=tilt(arms[1].leg)
  // En pleine flexion, la cuisse soulève encore l’ourlet une fois la
  // correction de frappe saturée. Partager la remontée avec les bras levés.
  const lift=clamp((Math.max(left,right)-94)/12)
  correct.Overhead=Math.max(lift,clamp((Math.max(tilt(arms[0].upper,pose?.ecrit.bras[0].q),tilt(arms[1].upper,pose?.ecrit.bras[1].q))-90)/33))
  correct.Lean=clamp((body.getLocalEulerAngles().x-8)/14)
  correct.KickL=clamp((left-57)/32)
  correct.KickR=clamp((right-57)/32)
  const folded=1-.63*Math.min(correct.KickL,correct.KickR)
  for(const s of shapes){
   const weight=s.key.startsWith('Kick')&&s.face.morph.targets.length===4?folded:1
   s.face.setWeight(s.i,correct[s.key]*weight)
  }
  lastCycle=cycle;vx=p.vx;vz=p.vz
 }
}
export function clothTargets(root:Entity){
 const types=['Jersey','JerseyLow','Keeper','KeeperLow','Shorts','ShortsLow']
 return types.flatMap(part=>{
  const node=root.findByName(root.name+'_'+part) as Entity|null
  const morph=node?.render?.meshInstances[0].morphInstance
  return morph?[morph]:[]
 })
}
