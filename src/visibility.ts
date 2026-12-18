import { Vec3, type CameraComponent } from 'playcanvas'
import type { Match } from './match'

type Circle={x:number,y:number,r:number}
type ScreenPoint={x:number,y:number}

/** Corps debout vu en projection, de la tête au pied. La marge couvre aussi les bras. */
export function overlapsButton(c:Circle,a:ScreenPoint,b:ScreenPoint){
  const dx=b.x-a.x,dy=b.y-a.y
  const length2=dx*dx+dy*dy
  const t=Math.min(1,Math.max(0,((c.x-a.x)*dx+(c.y-a.y)*dy)/Math.max(length2,1)))
  const gap=c.r+Math.min(22,Math.max(8,.185*Math.sqrt(length2)))
  return (a.x+t*dx-c.x)**2+(a.y+t*dy-c.y)**2 < gap*gap
}

export function protectPlay(cam:CameraComponent){
  const buttons=Array.from(document.querySelectorAll<HTMLElement>('#stick,[data-action]'),
    e=>({element:e,x:0,y:0,r:0,until:0}))
  const head=new Vec3(),foot=new Vec3(),world=new Vec3()
  // Relever les disques uniquement à la rotation, au redimensionnement ou au changement de commandes.
  let layout=''
  return (match:Match,time:number)=>{
    const key=document.body.className+'-'+innerWidth+'-'+innerHeight
    if(!document.body.classList.contains('touch')){layout='';return}
    if(layout!==key){
      layout=key
      for(const q of buttons){
        const rect=q.element.getBoundingClientRect()
        q.r=rect.width/2;q.x=rect.left+q.r;q.y=rect.top+q.r
      }
    }
    if(!match.penaltyActive && !match.shootout && match.phase==='play'){
      for(const p of match.players){
        cam.worldToScreen(world.set(p.x,.03,p.z),foot)
        if(foot.y<innerHeight*.39)continue
        cam.worldToScreen(world.set(p.x,1.82,p.z),head)
        for(const q of buttons)if(q.r && overlapsButton(q,head,foot))q.until=time+.14
      }
      const ball=match.ball
      cam.worldToScreen(world.set(ball.x,ball.y,ball.z),foot)
      for(const q of buttons)if(q.r && overlapsButton(q,foot,foot))q.until=time+.14
    }
    for(const q of buttons)q.element.classList.toggle('overPlay',time<q.until)
  }
}
