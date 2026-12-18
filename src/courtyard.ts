import { Entity, Vec3 } from 'playcanvas'
import { placeShoe } from './stride.ts'

type Rig={
  entity:Entity;body:Entity;head:Entity;hair:Entity
  limbs:{leg:Entity;shin:Entity;upper:Entity;lower:Entity}[]
  mood:(time:number,smile:number,focus:number)=>void
  grip:(side:number,value:number)=>void
}

const {sin,cos,PI}=Math
const ease=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t)
const baseX=9.9,baseZ=-8.45
const trio=[
  {id:0,x:-1.14,z:0,yaw:35},
  {id:1,x:1.14,z:-.11,yaw:-34},
  {id:3,x:.07,z:-1.61,yaw:7}
]
// Personnage, pied, durée du vol vers la touche suivante.
const beats=[
  [0,0,.94],[0,1,1.12],[1,1,.93],[1,0,1.04],
  [2,1,1.14],[0,0,1.06],[1,1,1.1],[2,0,.93],[2,1,1.21]
] as const
const period=beats.reduce((total,b)=>total+b[2],0)

export function rally(time:number){
  let t=(time%period+period)%period,i=0
  while(i<beats.length-1&&t>=beats[i][2])t-=beats[i++][2]
  const [who,foot,duration]=beats[i]
  const [next,side]=beats[(i+1)%beats.length]
  return {who,foot,next,side,t,duration}
}

// Le contact de chaque geste est échantillonné sur le vrai tibia du modèle.
// Les prises sont absolues dans le temps pour préserver l'arc à faible cadence.
export function courtyard(rigs:Rig[],shadows:Entity[],ball:Entity,cam:Entity,ballShadow:Entity){
  const socket=new Vec3(0,-.365,.156)
  const contact=trio.map(()=>[new Vec3(),new Vec3()])
  function pose(n:number,dt:number,leg:number,time:number,ballPos?:Vec3){
    const {id,x,z,yaw}=trio[n],r=rigs[id]
    const reach=ease((dt+.4)/.4)*ease((.36-dt)/.36)
    const wind=sin(PI*ease((dt+.49)/.42))
    const release=sin(PI*ease(dt/.41))
    const beat=sin(time*3.75+n*1.75)*(1-reach)
    const side=leg===0?1:-1
    const pelvis=.878-.048*wind-.029*reach+.009*beat
    const px=baseX+x-side*.073*reach, pz=baseZ+z
    r.entity.setPosition(px,pelvis-.91,pz)
    r.entity.setLocalEulerAngles(0,yaw+beat*4,0)
    r.body.setLocalEulerAngles(7-14*reach+6*wind+beat*2,beat*3+side*(9*reach-7*wind),side*7*reach+beat*3)
    if(ballPos){
      const dx=ballPos.x-px,dz=ballPos.z-pz
      const yawDelta=Math.atan2(dx,dz)-yaw*PI/180
      const gaze=Math.atan2(sin(yawDelta),cos(yawDelta))*180/PI
      const nod=Math.atan2(1.65-ballPos.y,.42+Math.hypot(dx,dz))*180/PI
      r.head.setLocalEulerAngles(nod*.61-4+7*reach,Math.max(-49,Math.min(49,gaze*.67)),beat*4-side*2)
      r.hair.setLocalEulerAngles(beat*2.8+wind*6-release*5,beat*3,2.6*beat+side*4*release)
      r.mood(time,.6-.45*reach,.18+.48*reach)
      shadows[id].setPosition(px,.013,pz)
    }
    r.limbs.forEach((l,j)=>{
      const a=j===0?1:-1,hit=j===leg
      l.upper.setLocalPosition(.205*a,.404,0)
      l.upper.setLocalScale(1,1,1);l.lower.setLocalScale(1,1,1)
      l.upper.setLocalEulerAngles(4+a*beat*10+(hit?26:-22)*reach-6*wind,7*a,
        a*(12+(hit?24:47)*reach+9*wind+4*beat))
      l.lower.setLocalEulerAngles(-24+8*beat-(hit?10:29)*reach,-a*9,a*6)
      r.grip(j,.23+.2*reach)
      placeShoe(r.body,l,pelvis,.179*a,.09*a*(n===1?-1:1),0)
      if(hit&&(reach>0||wind>0||release>0)){
        const thigh=l.leg.getLocalEulerAngles().clone()
        const shin=l.shin.getLocalEulerAngles().clone()
        const pulse=ease((dt+.49)/.12)*ease((.46-dt)/.14)
        l.leg.setLocalEulerAngles(thigh.x*(1-pulse)-58*reach-23*wind-27*release,
          -a*6*pulse+thigh.y*(1-pulse),a*(7+5*reach)*pulse+thigh.z*(1-pulse))
        l.shin.setLocalEulerAngles(shin.x*(1-pulse)+36*reach+54*wind+10*release,0,0)
      }
    })
  }
  const location=new Vec3()
  let ready=false
  return (time:number,aspect:number)=>{
    const tall=aspect<=1
    if(!ready){
      for(const [n,p] of trio.entries())for(let j=0;j<2;j++){
        pose(n,0,j,0)
        rigs[p.id].limbs[j].shin.getWorldTransform().transformPoint(socket,contact[n][j])
        contact[n][j].y+=.189
      }
      ready=true
    }
    const {t,duration,who,foot,next,side}=rally(time)
    const u=t/duration
    location.lerp(contact[who][foot],contact[next][side],u)
    location.y+=4.905*t*(duration-t)
    for(let i=0;i<rigs.length;i++){
      const n=trio.findIndex(p=>p.id===i)
      rigs[i].entity.enabled=shadows[i].enabled=n>=0
      if(n<0)continue
      const before=who===n&&t<duration/2
      pose(n,before?t:next===n?t-duration:2,before?foot:side,time,location)
    }
    ball.setLocalScale(.405,.405,.405)
    ball.setPosition(location)
    ball.setLocalEulerAngles(time*134,-time*87,time*114)
    ballShadow.enabled=true
    ballShadow.setPosition(location.x,.016,location.z)
    const blur=.5+.065*location.y
    ballShadow.setLocalScale(blur,1,blur)
    const view=tall?aspect/.55:aspect*.65
    const distance=5.7+.19*sin(time*.51)
    const height=Math.max(3.35,(tall?4.22:5.15)/view)
    cam.camera!.fov=360/PI*Math.atan(height/(2*distance))
    cam.setPosition(baseX+.48*sin(time*.41),1.09+.1*cos(time*.72),baseZ+distance)
    cam.lookAt(baseX-(tall?0:.44),tall?.97:1.14,baseZ-.38)
  }
}
