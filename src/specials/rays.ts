import { Color,Vec3,type Application,type CameraComponent } from 'playcanvas'
import type { Match } from '../match.ts'
import { isBallTrail } from './visual.ts'

// Réservé au lien de mesure. La lecture compte les rendus de traînée
// terminés, y compris les tirs très courts. Aucun tir simulé en plus.
const query=typeof location==='undefined'?null:new URLSearchParams(location.search)
export const measuring=query?.get('mesure')==='1'
export const particleCount=measuring&&query?.get('particules')!=='24'?300:24
export let trailFrames=0

// Un seul lot de segments 3D. Le mouvement et la durée sont calculés
// dans le repère de la balle, quelle que soit l'orientation de la caméra.
export function rays(app:Application){
  const segments=Array.from({length:2*particleCount},()=>new Vec3())
  const colors=segments.map(()=>new Color())
  const color=new Color()
  const ball=new Vec3(),up=new Vec3(),right=new Vec3(),velocity=new Vec3()
  return (m:Match,cam:CameraComponent,time:number,quiet:boolean)=>{
    if(quiet||m.phase!=='play'||m.penaltyActive||m.shootout||!m.boosted||!isBallTrail(m))return
    const id=m.boostPlayer,s=m.techniques[id],b=m.ball
    const speed=velocity.set(b.vx,b.vy,b.vz).length()
    if(speed<.8)return
    const duration=m.players[id].kick/.32
    if(!m.restartKind)cam.fov*=1-.023*Math.sin(duration*Math.PI)
    velocity.mulScalar(1/speed)
    right.cross(velocity,Vec3.UP).normalize()
    up.cross(right,velocity)
    color.fromString(s.color)
    ball.set(b.x,b.y,b.z)
    const turns=s.note[3],factor=Math.min(1,speed/18)
    for(let j=0;j<particleCount;j++){
      const u=(time*2+j*.61803398875)%1
      const a=j*2.4+u*turns*Math.PI
      const r=.124+u*.18,dx=r*Math.sin(a),dy=r*Math.cos(a)
      for(let i=0;i<2;i++){
        const n=j*2+i,back=(u*(.4+factor)+i*.16)*factor
        segments[n].copy(velocity).mulScalar(-back)
        segments[n].addScaled(right,dx).addScaled(up,dy).add(ball)
        colors[n].copy(color)
        colors[n].a=(1-u)*(i?.2:.82)
      }
    }
    app.drawLines(segments,colors,true)
    if(measuring)trailFrames++
  }
}
