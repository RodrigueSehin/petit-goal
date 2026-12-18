import {Entity,Quat,Vec3} from 'playcanvas'
import type { Match } from './match'
type Model={
  entity:Entity, body:Entity, head:Entity, hair:Entity,
  limbs:Array<{leg:Entity,shin:Entity,upper:Entity,lower:Entity}>
  mood:(time:number,smile:number,focus:number)=>void
}
const {sin,cos,PI}=Math
const sat=(x:number)=>Math.min(1,Math.max(0,x))
const ease=(x:number)=>{const y=sat(x);return y*y*(3-2*y)}
const vec=new Vec3(),point=new Vec3()
// Points extrêmes de la semelle et de la rotule dans le repère du tibia.
const samples=[[0,-.067,0],[0,-.02,.065],[-.06,-.475,.02],[.06,-.475,.02],
  [0,-.452,.19],[0,-.405,.203],[0,-.461,-.097]]
function ground(model:Model,x:number,z:number,lift:number){
  let lowest=Infinity
  for(const {shin} of model.limbs){
    const matrix=shin.getWorldTransform()
    for(const [a,b,c] of samples){
      matrix.transformPoint(vec.set(a,b,c),point)
      lowest=Math.min(lowest,point.y)
    }
  }
  model.entity.setPosition(x,lift-lowest,z)
}
const quat=(x:number,y:number,z:number)=>new Quat().setFromEulerAngles(x,y,z)

// Coupe après le ralenti du filet. Les joueurs sont placés pour le plan de
// célébration uniquement. Les positions du moteur, le score et l'horloge restent intacts.
export function celebrate(m:Match,rigs:Model[],shadows:Entity[],cam:Entity,id:number,time:number,clock:number){
  const t=Math.max(0,time-.69), hero=rigs[id], side=m.scorer===0?1:-1
  const jump=sat((t-.04)/.72)
  const air=4*jump*(1-jump)
  const drop=ease((t-.69)/.46), spread=ease((t-.74)/.64)
  const glide=1-(1-sat((t-.78)/1.45))**2
  const exhale=Math.max(0,t-1.3)
  const x=Math.max(-6,Math.min(6,m.players[id].x*.57))
  const z=-3.45+2.54*sat(t/.84)+2.23*glide
  const yaw=side*(13-26*ease(t/2.65))
  const roll=side*(8*air+4*sin(exhale*4)*Math.exp(-exhale))
  const pitch=4-11*air+16*Math.sin(drop*PI)-20*spread+4*sin(exhale*5)*spread
  const twist=side*(12*air-6*drop)
  hero.entity.enabled=true
  hero.entity.setPosition(x,0,z)
  hero.entity.setLocalEulerAngles(0,yaw,0)
  hero.body.setLocalEulerAngles(pitch,twist,roll)
  hero.head.setLocalEulerAngles(-6-air*6+spread*11+3*sin(t*6),-twist*.6,roll*-.6)
  hero.hair?.setLocalEulerAngles(7*sin(9*t)*Math.exp(-.62*t),4*sin(t*6),roll*.7)
  hero.mood(clock,1,0)
  // La course se transforme en saut, puis le bassin descend sur deux genoux.
  // Le haut du corps a sa propre inclinaison, indépendante des jambes.
  const pelvis=quat(pitch,twist,roll).invert()
  for(const [k,l] of hero.limbs.entries()){
    const s=k?-1:1, lead=k===id%2
    const thigh=-11-(lead?58:-16)*air+side*s*9*(1-drop)-7*drop-12*Math.sin(drop*PI)
    const outer=6+drop*22
    l.leg.setLocalRotation(pelvis.clone().mul(quat(thigh,-s*5,s*outer)))
    const lower=19+(lead?47:57)*air
    const shin=quat((1-drop)*(thigh+lower)+drop*106,-s*(4+drop*6),s*(outer*(1-drop)+drop*3))
    l.shin.setLocalRotation(quat(thigh,-s*5,s*outer).invert().mul(shin))
    const salute=air*(lead?86:140), open=1-ease((t-1.6)/1.5)
    const wide=34+8*open+4*cos(4*exhale+s*.5)
    l.upper.setLocalEulerAngles(-13-21*air+21*drop,s*(-6-16*drop),s*((1-spread)*(23+salute)+spread*wide))
    l.lower.setLocalEulerAngles(-39-6*air+26*spread,s*(5+spread*44),0)
  }
  ground(hero,x,z,air*.46)
  shadows[id].enabled=true;shadows[id].setPosition(x,.012,z)
  let number=0
  for(const p of m.players){
    if(p.id===id)continue
    const r=rigs[p.id], mate=p.team===m.scorer
    r.entity.enabled=shadows[p.id].enabled=mate
    if(!mate)continue
    const s=number++?-1:1, offset=side*s
    const u=sat((t-(s>0?.11:.31))/2.67)
    const approach=1-(1-u)**1.6,run=1-ease((u-.58)/.42)
    const tx=x+offset*(3.7-2.35*approach),tz=z-5.9+4.85*approach
    const cycle=16*u+offset,step=sin(cycle)*run
    r.entity.setPosition(tx,0,tz);r.entity.setLocalEulerAngles(0,-offset*24,0)
    r.body.setLocalEulerAngles(6+8*run,7*step,-5*step)
    r.head.setLocalEulerAngles(-2,-offset*12,0)
    r.hair?.setLocalEulerAngles(5*step,0,0);r.mood(clock,1,0)
    for(const [k,l] of r.limbs.entries()){
      const sign=k?-1:1
      l.leg.setLocalEulerAngles(-16-12*run+38*step*sign,0,sign*7)
      l.shin.setLocalEulerAngles(16+51*Math.max(0,cos(cycle)*sign)*run,0,0)
      l.upper.setLocalEulerAngles(-16-36*step*sign,0,sign*(11+approach*(s===1?109:62)))
      l.lower.setLocalEulerAngles(-40-10*run,0,0)
    }
    ground(r,tx,tz,.048*step*step)
    shadows[p.id].setPosition(tx,.012,tz)
  }
  const mobile=innerWidth/innerHeight<1
  cam.camera!.fov=mobile?44:36
  const settle=ease((t-.43)/1.19)
  const azimuth=side*(.36-.63*ease(t/2.86)),dist=4.95-1.64*settle-.31*ease((t-1.28)/1.6)
  cam.setPosition(x+sin(azimuth)*dist,1.19-.71*settle,z+cos(azimuth)*dist)
  cam.lookAt(x,1.24+.19*air-.44*ease((t-.58)/.74),z)
  return {x,z,drop,glide}
}
