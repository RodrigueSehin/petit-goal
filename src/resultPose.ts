import { Vec3 } from 'playcanvas'
import type { PlayerRig } from './scene.ts'
import { placeShoe } from './stride.ts'
import { reachPalm } from './throw.ts'

const {sin,cos}=Math
const palm=new Vec3()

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
      const roll=wave?118+10*glance:slot===0?106+15*up:78+42*up
      l.upper.setLocalEulerAngles(-19+10*up,0,side*roll)
      l.lower.setLocalEulerAngles(-27+14*up,0,side*(wave?22+20*sin(t*7):40-14*up))
      r.grip(k,wave?.06:.91)
    }else{
      l.upper.setLocalEulerAngles(-8-8*cheer,-side*16,side*4)
      l.lower.setLocalEulerAngles(-53-18*cheer,0,0)
      r.grip(k,.61)
    }
  }
}
