import { Vec3 } from 'playcanvas'
import type { PlayerRig } from './scene.ts'
import { placeShoe } from './stride.ts'
import { reachPalm } from './throw.ts'
import { atteindre, bras } from './corps/ik.ts'

const {sin,cos}=Math
const palm=new Vec3()
const pole=new Vec3(),target=new Vec3()

// Le poignet décrit un arc autour de l'épaule. Le coude reste ouvert
// vers l'extérieur et légèrement en arrière, le pli dans sa charnière.
// Le buste porte ensuite les deux bras et soulève les clavicules.
export function victoryArm(r:PlayerRig,k:number,up:number,raised:boolean,wave=0){
  const {upper,lower}=r.limbs[k],side=k?-1:1
  const x=raised?.218+.026*up+.052*wave:.038+.046*up
  const y=raised?.263+.136*up:-.275+.088*up
  const z=raised?.189-.054*up:.279+.047*up
  const root=r.body.getRotation()
  root.transformVector(target.set(side*x,y,z),target).add(upper.getPosition())
  root.transformVector(pole.set(.79*side,-.58,-.46),pole)
  atteindre(bras(upper,lower,side),target,pole)
  r.wrists[k]?.setLocalEulerAngles(-6,0,side*(4+14*wave))
}

// Le groupe reste en place derrière le bilan. Chaque joueur suit sa propre
// mesure et regarde de temps en temps son voisin. Le buste de célébration
// ajoute déjà le balancement des épaules après cette pose.
export function resultPose(r:PlayerRig,slot:number,t:number,x:number,z:number,yaw:number,won:boolean){
  const phase=t*(3.9+.41*slot)+1.8*slot
  const cheer=won?.5+.5*sin(phase):0
  const breath=sin(2.2*t+slot)
  const glance=sin(1.43*t+2*slot)
  const hip=.857+.004*breath+(won?.032*cheer:0)
  r.entity.setPosition(x,hip-.91,z)
  r.entity.setEulerAngles(0,yaw,0)
  r.body.setLocalEulerAngles(4-4*cheer+breath,4*glance,1.5*breath)
  r.head.setLocalEulerAngles(2-11*cheer+2*breath,12*glance,-2*breath)
  r.mood(t,won?.8+.2*cheer:.21,0)
  for(const [k,l] of r.limbs.entries()){
    const side=k?-1:1
    placeShoe(r.body,l,hip,.172*side,.053*side,0)
    l.upper.setLocalPosition(.205*side,.404,0)
    l.upper.setLocalScale(1,1,1)
    l.lower.setLocalScale(1,1,1)
    r.wrists[k]?.setLocalEulerAngles(0,0,0)
    if(!won){
      l.upper.setLocalEulerAngles(-4+3*breath,0,side*(3+glance))
      l.lower.setLocalEulerAngles(-16-3*breath,0,0)
      r.grip(k,.17)
    }else if(slot===2){
      // Les paumes se rejoignent devant le torse deux fois par seconde.
      const spread=.104+.14*(.5-.5*cos(12.6*t))
      r.body.getWorldTransform().transformPoint(palm.set(side*spread,.247+.033*breath,.393),palm)
      reachPalm(l.upper,l.lower,side,palm,r.body.getRotation())
      r.grip(k,.08)
    }else if(slot===0||slot===1&&k===0||slot===3&&k===1){
      // Deux poings en l'air, un poing levé ou un salut de la main.
      const wave=slot===3
      const up=.5+.5*sin(phase+.32*side)
      victoryArm(r,k,wave?.8+.12*glance:up,true,wave?sin(t*7):0)
      r.grip(k,wave?.06:.91)
    }else{
      victoryArm(r,k,cheer,false)
      r.grip(k,.61)
    }
  }
}
