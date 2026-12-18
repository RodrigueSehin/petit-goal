import type {PenaltyShot} from './physics.ts'
import type {PadAim} from '../controls.ts'
import {penaltyLens} from '../penalty.ts'

export type Sight=Pick<PenaltyShot,'u'|'v'>
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
export const bound=(u:number,v:number)=>({u:clamp(u,-1.15,1.15),v:clamp(v,0,1.15)})
export const powerAt=(seconds:number)=>1-Math.abs(1-seconds/.9%2)
export function arrows(aim:Sight,x:number,z:number,seconds:number){
  return bound(aim.u+x*seconds/.3,aim.v-z*seconds/.6)
}
// Déployer le disque du stick sur tout le cadre, y compris les quatre coins.
export function stickAim({x,z}:Pick<PadAim,'x'|'z'>){
  const r=Math.hypot(x,z)
  const a=r<=.15?0:Math.min(1,(r-.15)/.85)/Math.max(Math.abs(x),Math.abs(z))
  return bound(x*a,.5-.5*z*a)
}
// Inverse exacte de la projection de la face du but. u est toujours orienté vers
// la droite de l'écran, quel que soit le camp qui tire.
export function projection(width:number,height:number,half:number,bar:number){
  const {distance,eye,target,fov}=penaltyLens(width/height)
  const f=.5/Math.tan(fov*Math.PI/360), t=(eye-target)/distance
  const k=height*f*Math.hypot(1,t)
  return {
    screen({u,v}:Sight,back=0){
      const h=eye-bar*v,d=distance-back,depth=d+h*t
      return {x:width*.5+u*half*k/depth,y:height*(.5+(h-t*d)*f/depth),scale:k/depth}
    },
    aim(x:number,y:number){
      const q=(y/height-.5)/f,h=distance*(q+t)/(1-q*t)
      return bound((x-width*.5)*(distance+h*t)/(k*half),(eye-h)/bar)
    }
  }
}
export function swipePower(dx:number,dy:number,height:number,ms:number){
  return clamp(Math.hypot(dx,dy)*370/height/Math.max(ms,45),.05,1)
}
export const sector=(v:number)=>Math.abs(v)<.32?0:Math.sign(v)
