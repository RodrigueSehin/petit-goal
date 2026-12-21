import type {Match} from './match.ts'
import {Quat,Vec3,type Entity} from 'playcanvas'

const fade=(t:number)=>{const x=Math.min(1,Math.max(0,t));return x*x*(3-2*x)}
export function returnLens(m:Match,ratio:number){
  const r=m.retrieval
  if(!r)return null
  const child=m.attendants[r.child],server=m.attendants[r.server],taker=m.players[m.restartPlayer]
  const pass=fade(r.flight),second=r.spare?fade((r.elapsed-.15)/.52):0
  const x=r.self?taker.x:child.x+(server.x-child.x)*second
  const z=r.self?taker.z:child.z+(server.z-child.z)*second
  const weight=fade(r.elapsed/.41)*fade((r.duration-r.elapsed)/(r.skipped?.31:.38))
  const portrait=ratio<.98
  // À la prise, garder l'enfant et la balle au centre. Ouvrir le cadre en vol.
  const b=r.original&&second<.5?r.original:m.ball
  const gap=Math.hypot(x-taker.x,z-taker.z)
  const separation=Math.hypot(b.x-x,b.z-z)
  const widen=Math.min(7,(1-pass)*separation*.5+gap*pass*(1-pass))
  return {
    x:(x+(taker.x-x)*pass)*.65+b.x*.35,
    z:(z+(taker.z-z)*pass)*.65+b.z*.35,
    height:2.68+widen*.56,distance:(portrait?5.9:4.45)+widen*(portrait?1.85:1.1),
    fov:portrait?53:39,weight
  }
}

export function followReturn(cam:Entity,m:Match,ratio:number){
  const lens=returnLens(m,ratio)
  if(!lens)return
  const {x,z,height,distance,fov,weight}=lens
  const eye=cam.getPosition().clone(),angle=cam.getRotation().clone()
  cam.camera!.fov+=(fov-cam.camera!.fov)*weight
  // Trois quarts côté ligne pour séparer les mains de l’enfant de celles du lanceur.
  const lateral=m.restartKind==='throw'?fade((m.retrieval!.elapsed-.68)/.68):0
  const offset=1.6+(distance*.85-1.6)*lateral
  const along=distance*(1-.54*lateral)
  const facing=m.secondHalf?-1:1
  cam.setPosition(x+facing*offset,height-.21*lateral,z+facing*along)
  cam.lookAt(x,.79,z)
  cam.setPosition(new Vec3().lerp(eye,cam.getPosition(),weight))
  cam.setRotation(new Quat().slerp(angle,cam.getRotation(),weight))
}
