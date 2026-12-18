import { Quat, Vec3, type GraphNode } from 'playcanvas'
import { aimToe, placeShoe } from './stride.ts'

type Bones={
  entity:GraphNode; body:GraphNode; head:GraphNode
  limbs:{leg:GraphNode;shin:GraphNode;upper:GraphNode;lower:GraphNode}[]
}
type Ball=Readonly<{x:number,y:number,z:number,vx?:number,vz?:number}>
const clamp=(x:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x))
const smooth=(x:number)=>clamp(x)**2*(3-2*clamp(x))
const deg=180/Math.PI
const target=new Quat(),out=new Quat(),inv=new Quat(),turn=new Quat(),rotation=new Quat()
const lastThigh=new Quat(),lastCalf=new Quat()
const direction=new Vec3(),hip=new Vec3(),knee=new Vec3(),point=new Vec3()
function pose(node:GraphNode,weight:number,x:number,y:number,z:number){
  target.setFromEulerAngles(x,y,z)
  node.setLocalRotation(out.slerp(node.getLocalRotation(),target,weight))
}
function state(){
  return {remaining:0,loaded:0,foot:0,x:0,z:0,y:0,angle:0,plantX:0,plantZ:0,thigh:new Quat(),calf:new Quat(),
    upper:[new Quat(),new Quat()],lower:[new Quat(),new Quat()]}
}
const memory=new WeakMap<GraphNode,ReturnType<typeof state>>()

// Deux poses dégagées du sol peuvent néanmoins le traverser pendant leur
// interpolation. Relever le genou sans modifier l'orientation de la chaussure.
function clearance(limb:Bones['limbs'][number],body:GraphNode,pelvis:number){
  const {leg,shin}=limb
  const torso=body.getLocalRotation()
  torso.transformVector(leg.getLocalPosition(),hip)
  rotation.mul2(torso,leg.getLocalRotation())
  rotation.transformVector(shin.getLocalPosition(),knee)
  const top=pelvis+hip.y+knee.y
  if(top>.50)return
  const foot=target.mul2(rotation,shin.getLocalRotation())
  const tilt=Math.abs(foot.transformVector(Vec3.RIGHT,direction).y)
  const slope=-foot.transformVector(Vec3.BACK,point).y
  const up=foot.transformVector(Vec3.UP,point).y
  const rise=Math.max(.475*up+.093*slope,.468*up+.139*slope,.455*up+.17*slope,
    .438*up+.191*slope,.475*up-.059*slope,.471*up-.1*slope)+.057*tilt-top
  if(rise<=.00001)return
  const pitch=Math.atan2(-knee.z,-knee.y)
  const next=Math.acos(clamp((-knee.y-rise)/Math.hypot(knee.y,knee.z),-1,1))
  turn.setFromAxisAngle(Vec3.RIGHT,((pitch>0?next:-next)-pitch)*deg)
  rotation.mul2(turn,rotation)
  leg.setLocalRotation(out.copy(torso).invert().mul(rotation))
  shin.setLocalRotation(out.copy(rotation).invert().mul(foot))
}

// Le ballon de la simulation est déjà parti au premier échantillon du tir.
// Retrouver sa position à la libération puis figer le point de frappe. Le
// pied traverse cette cible et revient vers la foulée qui continue en dessous.
export function strikePose(r:Bones,id:number,kick:number,charge:number,special:boolean,
  pace:number,ball?:Ball,dt=1/60,sync=false){
  let s=memory.get(r.body)
  if(!s){s=state();memory.set(r.body,s)}
  if(!kick&&!charge){s.remaining=s.loaded=0;return}
  const t=clamp(.32-kick,0,.32)
  const hit=kick>0?1-smooth((t-.113)/.207):0
  const load=kick>0?0:smooth(charge)
  const pos=r.entity.getLocalPosition()
  const pelvis=pos.y+.91
  const forward=r.entity.getLocalRotation().transformVector(Vec3.BACK,direction)
  if(!kick||kick>s.remaining){
    s.foot=id===1||id===4?0:1
    const delay=Math.min(t,Math.max(dt,.025))
    const x=ball?ball.x-pos.x-(ball.vx??0)*delay:0
    const z=ball?ball.z-pos.z-(ball.vz??0)*delay:.61
    const along=forward.x*x+forward.z*z
    const across=forward.z*x-forward.x*z
    // Sans armé préalable, utiliser la jambe libre si elle est nettement
    // en avance sur l'autre, y compris lors d'une passe en pleine course.
    if(kick&&s.loaded<.1&&pace>.2){
      const lead=point.sub2(r.limbs[0].shin.getPosition(),r.limbs[1].shin.getPosition()).dot(forward)
      if(Math.abs(lead)>.09)s.foot=lead>0?0:1
    }
    s.x=clamp(across,-.14,.14)
    s.z=clamp(along-.202,.25,.56)
    s.y=clamp((ball?.y??.18)-.055,.14,.26)
    s.angle=ball?clamp(Math.atan2((ball.vx??0)*forward.z-(ball.vz??0)*forward.x,
      (ball.vx??0)*forward.x+(ball.vz??0)*forward.z),-.46,.46):0
    const lateral=s.foot?.148:-.148
    const ahead=.148-clamp(pace)*delay*4.65
    s.plantX=pos.x+forward.x*ahead+forward.z*lateral
    s.plantZ=pos.z+forward.z*ahead-forward.x*lateral
    if(kick&&s.loaded<.1){
      s.thigh.copy(r.limbs[s.foot].leg.getLocalRotation())
      s.calf.copy(r.limbs[s.foot].shin.getLocalRotation())
      for(let k=0;k<2;k++){
        s.upper[k].copy(r.limbs[k].upper.getLocalRotation())
        s.lower[k].copy(r.limbs[k].lower.getLocalRotation())
      }
    }
  }
  s.remaining=kick
  const leg=r.limbs[s.foot],side=s.foot?-1:1
  const support=r.limbs[1-s.foot]
  const enter=sync&&kick>0?1:smooth((t+.009)/.044)
  const through=smooth((t-.026)/.094)
  const rebound=smooth((t-.125)/.136)
  const sweep=through*(1-rebound)
  const wind=load*(1-.82*clamp(pace))
  const push=hit*enter
  const strength=wind+push
  // Aïcha frappe du gauche, Grâce du droit. Leurs enroulés se reflètent
  // grâce au signe du pied appliqué à l'azimut. Nono finit près du sol.
  const curve=special?(id===1||id===7?19:id===0?10:id===4?-9:0):0
  const rise=special?(id===4||id===5?.2:id===6?-.08:id===2?.02:.12):0
  const twist=side*(13*load+push*(6-25*through))
  inv.copy(r.body.getLocalRotation())
  r.body.rotateLocal(5*load+push*(3-8*through),twist,side*(8*load+push*(11-9*through)))
  inv.mul2(turn.copy(r.body.getLocalRotation()).invert(),inv)
  // Garder la direction des jambes dans le repère du terrain pendant la
  // rotation du torse. Le pied d'appui reste sous le poids du corps.
  for(const l of r.limbs)l.leg.setLocalRotation(out.mul2(inv,l.leg.getLocalRotation()))
  const brace=wind*(1-.65*clamp(pace))+enter*(1-smooth((t-.12)/.084))
  if(brace>0){
    const a=lastThigh.copy(support.leg.getLocalRotation()),b=lastCalf.copy(support.shin.getLocalRotation())
    const dx=s.plantX-pos.x,dz=s.plantZ-pos.z
    const across=clamp(dx*forward.z-dz*forward.x,-.25,.25)
    const ahead=clamp(dx*forward.x+dz*forward.z,-.37,.24)
    placeShoe(r.body,support,pelvis,across,ahead,0)
    support.leg.setLocalRotation(out.slerp(a,support.leg.getLocalRotation(),brace))
    support.shin.setLocalRotation(out.slerp(b,support.shin.getLocalRotation(),brace))
  }
  if(kick&&enter<1){
    leg.leg.setLocalRotation(s.thigh)
    leg.shin.setLocalRotation(s.calf)
  }
  // Deux segments, genou en avant. La pointe est déportée par rapport à
  // l'axe du tibia. L'armé replie le talon puis la frappe ouvre le genou.
  const torso=r.body.getLocalRotation()
  torso.transformVector(leg.leg.getLocalPosition(),hip)
  const release=sync&&!kick?smooth((load-.69)/.31):0
  const reach=kick?s.z+(.839-s.z)*sweep-.14*rebound:-.29-.17*load+.67*release
  const high=kick?s.y+(.285+rise)*sweep+.068*rebound:.22+.18*load-.26*release
  const lane=kick?s.x+side*(.036+.15*sweep)+s.angle*.36:side*.196
  const azimuth=kick?s.angle*.48+side*curve*sweep/deg:side*.055
  const sn=Math.sin(azimuth),cs=Math.cos(azimuth)
  const x=(lane-hip.x)*cs-(reach-hip.z)*sn
  const z=(reach-hip.z)*cs+(lane-hip.x)*sn
  const rest=leg.shin.getLocalPosition()
  const shin=aimToe(rest,x,pelvis+hip.y-high,z,knee)
  turn.setFromDirections(point.copy(rest).normalize(),knee.normalize())
  rotation.setFromAxisAngle(Vec3.UP,azimuth*deg)
  target.copy(torso).invert().mul(rotation).mul(turn)
  leg.leg.setLocalRotation(out.slerp(leg.leg.getLocalRotation(),target,strength))
  target.setFromAxisAngle(Vec3.RIGHT,shin)
  target.mul2(turn.invert(),target)
  leg.shin.setLocalRotation(out.slerp(leg.shin.getLocalRotation(),target,strength))
  clearance(leg,r.body,pelvis)
  clearance(support,r.body,pelvis)

  // Le bras opposé s'écarte avant l'impact puis traverse le torse avec
  // un léger retard. Les coudes reviennent après le bassin.
  const arm=kick?hit*smooth((t+.012)/.075):load*.8
  for(let i=0;i<2;i++){
    const sign=i?-1:1,l=r.limbs[i],opposite=i!==s.foot
    if(kick&&t<.062){l.upper.setLocalRotation(s.upper[i]);l.lower.setLocalRotation(s.lower[i])}
    const wide=opposite?55+11*load-36*through:21+14*load+16*sweep
    pose(l.upper,arm,opposite?-28+63*through:30-61*through,sign*(5-17*sweep),sign*wide)
    pose(l.lower,arm,opposite?-32-23*load-12*sweep:-56-24*sweep,-sign*(9+11*through),sign*6)
    if(!kick){s.upper[i].copy(l.upper.getLocalRotation());s.lower[i].copy(l.lower.getLocalRotation())}
  }
  if(!kick){s.thigh.copy(leg.leg.getLocalRotation());s.calf.copy(leg.shin.getLocalRotation());s.loaded=load}
  r.head.rotateLocal(4*load-6*push,-twist*.76,-side*(load*5+push*6))
}


// Le pas physique a déjà avancé la balle. Au premier rendu, accrocher
// uniquement sa représentation à la chaussure puis rattraper sa trajectoire.
// Aucune écriture dans le ballon, aucune latence de commande supplémentaire.
const boot=new Vec3(0,-.407,.19),pointOfContact=new Vec3()
export function displayContact(r:Bones,b:Ball,kick:number,dt:number){
  const state=memory.get(r.body)
  if(!state||kick<=.22)return null
  const speed=Math.hypot(b.vx??0,b.vz??0)
  if(speed<2)return null
  const u=smooth((.32-kick-Math.min(.067,dt))/.066)
  r.limbs[state.foot].shin.getWorldTransform().transformPoint(boot,pointOfContact)
  const x=pointOfContact.x+.202*(b.vx??0)/speed
  const z=pointOfContact.z+.202*(b.vz??0)/speed
  // Ne pas rappeler un tir détourné, un autre ballon ou un ballon sorti.
  if(Math.hypot(x-b.x,z-b.z)>.47+speed*(.332-kick))return null
  return {x:x+(b.x-x)*u,z:z+(b.z-z)*u,y:Math.max(.2115,pointOfContact.y+.063+(b.y-pointOfContact.y-.063)*u)}
}
