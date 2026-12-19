import {Entity,Quat,Vec3,type GraphNode} from 'playcanvas'
import {placeShoe} from './stride.ts'
type Segment=Pick<Entity,'getLocalPosition'|'setLocalPosition'|'setLocalScale'|'getPosition'|'setRotation'|'getWorldTransform'|'setLocalRotation'>

const smooth=(x:number)=>x*x*(3-2*x)
export function throwPose(windup:number,follow:number,breath:number){
  const load=smooth(Math.min(1,windup/.54)),release=smooth(Math.max(0,(windup-.54)/.46))
  const u=follow>0?1-follow:0
  const angle=follow>0?1.02+u*2:.69-1.22*load+1.55*release
  const depth=.46*Math.sin(angle)
  const height=1.72+.435*Math.cos(angle)+.008*breath*(1-load)
  const tilt=follow>0?13+16*Math.sin(u*Math.PI)-6*u:-6-10*load+29*release
  const crouch=follow>0?.024*Math.sin(Math.PI*u):.01+.067*load-.077*release
  return {height,depth,tilt,crouch}
}

// La semelle roule sur un ancrage fixe. Le bassin descend durant l’armé,
// puis la poussée des deux genoux précède l’extension des bras.
export function throwFeet(body:GraphNode, limb:Parameters<typeof placeShoe>[1], side:number, crouch:number) {
  placeShoe(body,limb,.91-crouch,side*.146,side*.04,0)
}
export function handOffset(side:number){
  return new Vec3(side*.045,-.271,.097)
}

// Les deux paumes se ferment sur les bords de la balle. Le coude sort du
// plan du bras vers l'extérieur. Le bassin conserve l'appui des deux pieds.
export function grip(upper:Segment,lower:Segment,side:number,center:Vec3,yaw:Quat){
  const target=yaw.transformVector(new Vec3(.165*side,-.139,-.034)).add(center)
  reachPalm(upper,lower,side,target,yaw)
}

// La cible est le point de contact de la paume, en coordonnées du terrain.
// Cette résolution sert aussi lors de la remise de la coupe.
export function reachPalm(upper:Segment,lower:Segment,side:number,target:Vec3,yaw:Quat){
  const palm=handOffset(side)
  const start=upper.getPosition()
  const axis=target.clone().sub(start), dist=axis.length()
  axis.normalize()
  const rest=lower.getLocalPosition().clone()
  const la=rest.length(),lb=palm.length()
  const ext=Math.max(1,(dist+.012)/(la+lb))
  const a=la*ext, b=lb*ext
  const along=(a*a-b*b+dist*dist)/(2*dist)
  const off=Math.sqrt(Math.max(0,a*a-along*along))
  const pole=yaw.transformVector(new Vec3(side,.07,.25))
  pole.sub(axis.clone().mulScalar(pole.dot(axis))).normalize()
  const elbow=axis.mulScalar(along).add(pole.mulScalar(off))
  // Étendre seulement l'axe longitudinal. Calculer la paume dans le repère du
  // coude évite de réappliquer l’échelle du bras à l’avant-bras.
  const stretch=Math.sqrt(Math.max(0,a*a-rest.x**2-rest.z**2))/Math.abs(rest.y)
  upper.setLocalScale(1,stretch,1)
  rest.y*=stretch
  upper.setRotation(new Quat().setFromDirections(rest.normalize(),elbow.normalize()))
  const local=upper.getWorldTransform().clone().invert().transformPoint(target).sub(lower.getLocalPosition())
  const scale=Math.sqrt(Math.max(.001,local.lengthSq()-palm.x**2-palm.z**2))/Math.abs(palm.y)
  lower.setLocalScale(1,scale,1)
  palm.y*=scale
  const dest=local.normalize()
  const align=new Quat().setFromDirections(palm.normalize(),dest)
  // Orienter le pouce vers l’intérieur, y compris quand le bras passe au-dessus du crâne.
  const edge=align.transformVector(new Vec3(side,0,0))
  const want=upper.getWorldTransform().clone().invert().transformVector(yaw.transformVector(new Vec3(side,0,0)))
  for(const vector of [edge,want])vector.sub(dest.clone().mulScalar(vector.dot(dest))).normalize()
  const roll=Math.atan2(dest.dot(new Vec3().cross(edge,want)),edge.dot(want))*180/Math.PI
  lower.setLocalRotation(new Quat().setFromAxisAngle(dest,roll).mul(align))
}
