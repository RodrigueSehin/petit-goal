import {GraphNode,Vec3,Quat,VertexIterator,SEMANTIC_POSITION,SEMANTIC_BLENDWEIGHT,SEMANTIC_BLENDINDICES,
 type Entity} from 'playcanvas'
import {FootLock} from './grounding.ts'
type Motion={vx:number,vz:number}
type Stance={x:number,z:number,yaw:number,planted:boolean,phase:number,braking:boolean,pivot?:boolean}
export type Height=(x:number,z:number)=>number
export const planted=new WeakMap<GraphNode,Stance>()
export const steps=new WeakSet<object>()
export const prints=new WeakMap<object,{x:number,z:number,yaw:number}>()

export function footprint(height:number){
 const fraction=Math.min(1,Math.max(0,height/.25))
 return {width:.212+.131*fraction,length:.369+.178*fraction,opacity:.47*(1-fraction)**2}
}
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
const rad=Math.PI/180
const axis=new Vec3(),pole=new Vec3(),target=new Vec3(),forward=new Vec3()
const twist=new Quat(),align=new Quat()
function rotate(bone:GraphNode,from:Vec3,to:Vec3){
 twist.setFromDirections(from.normalize(),to.normalize())
 align.mul2(twist,bone.getRotation())
 bone.setRotation(align)
}
// Conserver la direction de flexion du genou et la longueur de la cuisse.
// Le dernier millimètre se corrige dans le repère de la cheville après l’IK.
function reach(shin:GraphNode,foot:GraphNode,ankle:Vec3){
 const leg=shin.parent!,hip=leg.getPosition(),pivot=shin.getPosition()
 const dist=axis.sub2(ankle,hip).length()
 if(dist<.04)return
 const a=pivot.distance(hip),b=foot.getPosition().distance(pivot)
 axis.mulScalar(1/dist)
 const t=clamp((dist*dist+a*a-b*b)/(2*dist),-.9999*a,.9999*a)
 pole.sub2(pivot,hip)
 pole.addScaled(axis,-pole.dot(axis))
 if(pole.lengthSq()<1e-7)pole.copy(Vec3.BACK)
 target.copy(axis).mulScalar(t).addScaled(pole.normalize(),Math.sqrt(a*a-t*t))
 rotate(leg,forward.sub2(pivot,hip),target)
 const knee=shin.getPosition()
 rotate(shin,forward.sub2(foot.getPosition(),knee),target.sub2(ankle,knee))
 foot.setPosition(ankle)
}

// Coordonnées locales au pied et au segment mobile de l’avant-pied.
// On lit les valeurs chargées par le moteur, y compris les crampons.
export type Point=[number,number,number,number]
export function solePoint(x:number,y:number,z:number,w:number,side:number):Point{
 return [x-side*.12236,y-.084,z-.016,w]
}
export function shoeVertices(entity:Entity){
 const surface=entity.findByName(entity.name+'_Surface') as Entity
 const mesh=surface.render!.meshInstances[0].mesh!
 const it=new VertexIterator(mesh.vertexBuffer)
 const names=mesh.skin!.boneNames,joints=it.element[SEMANTIC_BLENDINDICES]
 const p=it.element[SEMANTIC_POSITION],w=it.element[SEMANTIC_BLENDWEIGHT]
 const rows:[Point[],Point[]]=[[],[]]
 const scale=w.array instanceof Uint8Array?255:1
 const count=surface.render!.meshInstances[0].mesh!.vertexBuffer.numVertices
 for(let i=0;i<count;i++){
  const x=p.get(0),y=p.get(1),z=p.get(2)
  if(y<.082)rows[x<0?1:0].push(solePoint(x,y,z,names[joints.get(1)].startsWith('Toe')?w.get(1)/scale:0,x<0?-1:1))
  it.next()
 }
 it.end()
 return rows
}
function yOf(matrix:Float32Array,x:number,y:number,z:number){
 return matrix[1]*x+matrix[5]*y+matrix[9]*z+matrix[13]
}
export function bottom(points:Point[],foot:GraphNode,toe:GraphNode){
 const m=foot.getWorldTransform().data,n=toe.getWorldTransform().data
 let low=Infinity
 for(const q of points){
  const x=q[0],y=q[1],z=q[2],w=q[3]
  const a=yOf(m,x,y,z)
  const value=w?a+(yOf(n,x,y+.055,z-.12)-a)*w:a
  if(value<low)low=value
 }
 return low
}
export class Contact extends FootLock {
 ankle=new Vec3()
 heel=new Vec3()
 tip=new Vec3()
 center=new Vec3()
 angle=0
 height=0
 floor=0
 yaw=0
 speed=0
 justLanded=false
 private vertices:Point[]
 private pivot=new Vec3()
 private supportAngle=0
 constructor(points:Point[]){
  super()
  if(points.length<5)throw Error('Semelle absente')
  this.vertices=points
  const rear=points.filter(p=>p[2]<-.032)
  const front=points.filter(p=>p[2]>.07)
  const lowest=(a:Point,b:Point)=>a[1]<b[1]?a:b
  this.heel.set(...rear.reduce(lowest).slice(0,3) as [number,number,number])
  this.tip.set(...front.reduce(lowest).slice(0,3) as [number,number,number])
 }
 place(shin:GraphNode,foot:GraphNode,toe:GraphNode,p:Motion,dt:number,free:boolean,fixed:boolean,ground:Height){
  const pose=free?planted.get(shin):undefined
  planted.delete(shin)
  const pace=Math.hypot(p.vx,p.vz)
  foot.setLocalPosition(0,-.391,0)
  foot.setLocalEulerAngles(0,0,0);toe.setLocalEulerAngles(0,0,0)
  this.ankle.copy(foot.getPosition())
  const floor=ground(this.ankle.x,this.ankle.z)
  const raw=bottom(this.vertices,foot,toe)-floor
  const standing=fixed||free&&pace<.03&&!pose?.pivot
  const contact=standing||(pose?pose.planted:raw<.012&&raw>-.095)
  const kept=this.locked&&dt>=0&&dt<=.12
  const brake=pose?.braking||this.speed-pace>.12
  this.speed=pace
  this.angle=0
  if(contact){
    const q=shin.getRotation()
    q.transformVector(Vec3.BACK,forward)
    this.yaw=pose?pose.yaw:Math.atan2(forward.x,forward.z)
    if(pose?.planted&&!standing){
      this.ankle.x=pose.x
      this.ankle.z=pose.z
      this.angle=(brake?-1:1)*3.15*clamp((pose.phase-.5)*3,-1,1)
    }
    const same=kept&&Math.hypot(this.ankle.x-this.point.x,this.ankle.z-this.point.z)<(standing?.24:pose?.planted?.124:.072)
    if(same){
      this.ankle.x=this.point.x;this.ankle.z=this.point.z
      this.yaw=this.supportAngle
    }else{
      this.point.copy(this.ankle)
      this.supportAngle=this.yaw
    }
    this.justLanded=!same&&pace>.6&&dt>0&&dt<.12
    this.floor=ground(this.ankle.x,this.ankle.z)
    align.setFromEulerAngles(this.angle,this.yaw/rad,0)
    const heel=align.transformVector(this.heel,this.pivot).y
    const toeY=align.transformVector(this.tip,this.pivot).y
    this.ankle.y=this.floor-Math.min(heel,toeY)+.001
    reach(shin,foot,this.ankle)
    foot.setEulerAngles(this.angle,this.yaw/rad,0)
    this.slip=same&&dt>0?Math.hypot(this.ankle.x-this.previous.x,this.ankle.z-this.previous.z)/dt:0
  }else{
    this.slip=0;this.justLanded=false
    this.floor=floor
    const lift=free?clamp((shin.getPosition().y-.53)/.16,0,1)*clamp(pace/5.8,0,1):0
    foot.setLocalEulerAngles(lift*12,0,0)
    toe.setLocalEulerAngles(-lift*5,0,0)
    foot.getRotation().transformVector(Vec3.BACK,forward)
    this.yaw=Math.atan2(forward.x,forward.z)
  }
  this.locked=contact;this.state=contact?'appui':'air'
  const level=bottom(this.vertices,foot,toe)-this.floor
  if(contact||level<.0008){
    this.ankle.copy(foot.getPosition())
    this.ankle.y+=.001-level
    foot.setPosition(this.ankle)
  }
  this.height=bottom(this.vertices,foot,toe)-this.floor
  this.previous.copy(foot.getPosition())
  foot.getWorldTransform().transformPoint(this.pivot.set(0,-.082,.039),this.center)
  if(this.justLanded){
    steps.add(p)
    prints.set(p,{x:this.center.x,z:this.center.z,yaw:this.yaw})
  }
 }
}
