import {Quat,Vec3} from 'playcanvas'
import type {PlayerRig} from '../scene.ts'
import type {Etat} from '../corps/index.ts'
import {sideOf} from '../squads.ts'
import {stridePose} from '../stride.ts'
import {jambe,atteindre} from '../corps/ik.ts'
import {planted,roulis} from '../sole.ts'
import {victoryArm} from '../resultPose.ts'
import {ease} from './entrance.ts'

export type Incarner=(r:PlayerRig,id:number,p:{vx:number,vz:number},dt:number,libre?:boolean,virage?:number,
  regard?:{x:number,y?:number,z:number}|null,etat?:Partial<Etat>,coupure?:boolean)=>void
type Walk={distance:number,speed:number,door?:number,wave?:number,cut?:boolean}
const {sin,cos,PI}=Math
const upper=new Quat(),lower=new Quat(),ahead=new Vec3(),ankle=new Vec3(),pole=new Vec3()

// Repère longitudinal à l'aplomb de la portière. La dernière marche
// précède le premier contact au sol de 42 cm. Les suivantes sont espacées
// comme les foulées de stridePose à l'allure du cortège.
const threshold=.04,step=.39,pace=.67
const depth=(n:number)=>n>=0?.22+n*pace:-.20+(n+1)*step
const level=(n:number)=>n>=0?0:.28-(n+1)*.21

function alight(r:PlayerRig,door:number,phase:number,lead:number){
  const n=Math.floor(phase),u=phase-n
  const support=(n+lead)&1
  // Le bassin absorbe le poids sur chaque appui avant de descendre.
  const position=r.entity.getPosition()
  const y=position.y+level(n)+(level(n+1)-level(n))*ease(u)-.021*(1-ease((door+.1)/.3))
  r.entity.setPosition(position.x,y,position.z)
  for(const [i,l] of r.limbs.entries()){
    if(n===0&&i===support)continue
    // Au-dessus de l'escalier on ne verrouille pas les pieds sur la pelouse.
    const contact=planted.get(l.shin)
    if(contact)contact.planted=false
    const swing=i!==support
    const z=swing?depth(n-1)+(depth(n+1)-depth(n-1))*ease(u/.94):depth(n)
    const height=swing?level(n-1)+(level(n+1)-level(n-1))*ease((u-.37)/.63)+.061*sin(PI*u):level(n)
    // Le talon se lève autour de l'avant-pied, le genou passe devant.
    const pitch=swing?23+10*ease(u/.32)-33*ease((u-.4)/.60):23*ease((u-.34)/.66)
    const a=pitch*PI/180,side=i?-1:1
    const forward=z-door+.084*sin(a)+.12*(1-cos(a))
    r.entity.getWorldTransform().transformPoint(ankle.set(side*.136,0,forward),ankle)
    ankle.y=height+.091+.0017*pitch
    r.entity.getRotation().transformVector(pole.set(side*.05,0,1),pole)
    atteindre(jambe(l.leg,l.shin),ankle,pole)
    // Comme stridePose, transmettre la correction de cheville à Contact.place.
    const foot=roulis.get(l.shin)!
    foot.copy(l.shin.getRotation()).invert().mul(r.entity.getRotation()).mul(upper.setFromEulerAngles(pitch,0,0))
  }
}

// La racine suit la trajectoire du metteur en scène. Une phase explicite
// laisse intactes les mémoires de foulée et de demi-tour de la simulation.
export function processionPose(r:PlayerRig,id:number,t:number,dt:number,walk:Walk,incarner:Incarner){
  const {distance,speed,door,wave=0,cut=false}=walk
  const {angle,run,stride}=r
  r.corps.reprendre()
  const {x,z}=r.entity.getPosition()
  r.entity.getRotation().transformVector(Vec3.BACK,ahead)
  const motion={id,x,z,vx:speed*ahead.x,vz:speed*ahead.z}
  r.angle=Math.atan2(ahead.x,ahead.z)
  r.run=Math.min(1,speed/4.65)
  const lead=id%2
  const phase=door===undefined?distance/1.29+.217*id:
    .5*((door-threshold)/(door<threshold?step:pace)+lead)
  stridePose(r,motion,0,t,0,false,phase)
  if(door!==undefined&&door<threshold+pace)alight(r,door,2*phase-lead,lead)
  const down=door===undefined?0:1-ease((door+.23)/.83)
  const salute=wave*(door===undefined?1:ease((door-.7)/.4))
  const glance=sin(t*1.72+id*2.31)
  const arm=sideOf(id),side=arm?-1:1
  r.head.rotateLocal(17*down-9*salute,glance*(12-9*down)+side*12*salute,2*glance)
  r.mood(t,.24+.09*glance+.59*salute,0)
  for(const [i,l] of r.limbs.entries()){
    l.upper.setLocalScale(1,1,1)
    l.lower.setLocalScale(1,1,1)
    r.wrists[i]?.setLocalRotation(Quat.IDENTITY)
    if(i===arm&&salute>0){
      upper.copy(l.upper.getLocalRotation())
      lower.copy(l.lower.getLocalRotation())
      victoryArm(r,i,.78+.1*glance,true,sin(8.3*t+id))
      l.upper.setLocalRotation(upper.slerp(upper,l.upper.getLocalRotation(),salute))
      l.lower.setLocalRotation(lower.slerp(lower,l.lower.getLocalRotation(),salute))
      const wrist=r.wrists[i]
      if(wrist)wrist.setLocalRotation(upper.slerp(Quat.IDENTITY,wrist.getLocalRotation(),salute))
    }
    r.grip(i,i===arm?.22-.18*salute:.21)
  }
  incarner(r,id,motion,dt,true,0,null,{},cut)
  r.cloth?.(motion,cut?.2:dt,r.stride,true,true)
  if(r.hair)r.locks(dt,.19*cos(2*r.stride)*r.run,.28*glance)
  // Une coupure, même sur une marche, ne change pas le départ du joueur.
  r.angle=angle
  r.run=run
  r.stride=stride
}
