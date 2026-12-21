import { Quat, Vec3, type Entity } from 'playcanvas'
import { atteindre, jambe } from './corps/ik.ts'
import { planted, roulis } from './sole.ts'
import { rally, type Touch, type Flight } from './rally.ts'
import type { PlayerRig } from './scene.ts'
import type { HomeBackdrop } from './stadiums.ts'
import { defaultSquads } from './squads.ts'

// Le trio de l'accueil dépend du mode, même après une affiche personnalisée.
export const courtyardSquads={timed:defaultSquads('timed'),mini:defaultSquads('mini')}

const {sin,cos,PI}=Math
const ease=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t)
const baseZ=-8.45,rad=PI/180
const trio=[
  {id:0,x:-1.14,z:0,yaw:35},
  {id:1,x:1.14,z:-.11,yaw:-34},
  {id:3,x:.07,z:-1.61,yaw:7}
]
const side=(k:number)=>k===0?1:-1
const footY=.275,footZ=.49,footX=.21
const pitch=-8
// Point de contact sur le cou-de-pied, exprimé depuis la cheville.
const shoe=new Quat().setFromEulerAngles(pitch,0,0).transformVector(new Vec3(0,.194,.25))
const local=new Vec3(),pole=new Vec3(),target=new Vec3(),tilt=new Quat()

export function courtyard(rigs:PlayerRig[],shadows:Entity[],ball:Entity,cam:Entity,ballShadow:Entity,home:HomeBackdrop,random=Math.random){
  // Cadrer le trio devant la terrasse ou la boutique, même en portrait.
  const baseX=home.id==='chezln'?.65:9.9
  const play=rally(random)
  const actors=trio.map(({id,x,z,yaw})=>{
    const r=rigs[id],rotation=new Quat().setFromEulerAngles(0,yaw,0)
    const origin=new Vec3(baseX+x,0,baseZ+z)
    const legs=r.limbs.map(({leg,shin})=>({chain:jambe(leg,shin),offset:new Quat()}))
    return {id,r,rotation,origin,yaw,legs}
  })
  // Les points de départ et d'arrivée sont fixes pendant tout le vol.
  function anchor(hit:Touch,out:Vec3){
    const {rotation,origin}=actors[hit.who],s=side(hit.foot)
    if(hit.kind==='head')local.set(0,1.93,.242)
    else if(hit.kind==='shoulder')local.set(.394*s,1.565,.118)
    else local.set(footX*s,footY+shoe.y,footZ+shoe.z)
    rotation.transformVector(local,out).add(origin)
  }
  const start=new Vec3(),end=new Vec3(),location=new Vec3(),socket=new Vec3()
  function pose(n:number,time:number,f:Flight){
    const {id,r,origin,rotation,yaw,legs}=actors[n]
    const {from,to,duration,t}=f,u=t/duration
    const loop=from.kind==='around'&&from.who===n
    const leaving=from.who===n&&(to.who!==n||u<.5)
    const hit=leaving?from:to
    const s=side(hit.foot),dt=leaving?t:t-duration
    const span=Math.min(.47,duration*(from.who===to.who?.5:.7))
    const phase=hit.who===n?Math.min(1,Math.abs(dt)/span):1
    const reach=loop?1:ease(1-phase)
    const swing=loop?sin(PI*u)**2:0
    const wind=loop?0:sin(PI*phase)**2
    const header=hit.kind==='head'?reach:0
    const shoulder=hit.kind==='shoulder'?reach:0
    const kick=reach-header-shoulder
    const beat=sin(time*3.31+n*1.75)*(1-reach)
    const pelvis=.856+.008*beat-.037*wind-.013*kick+.018*header
    // Le centre du bassin se déplace vers l'appui, jamais le repère des pieds.
    rotation.transformVector(local.set(-s*(.074*kick+.017*shoulder),pelvis-.91,0),target).add(origin)
    r.entity.setPosition(target)
    r.entity.setLocalEulerAngles(0,yaw,0)
    r.body.setLocalEulerAngles(5-13*kick-9*header+4*shoulder+6*wind+beat*2-8*swing,
      beat*3+s*(6*kick-9*shoulder),s*(6*kick+11*shoulder)+beat*2)
    const dx=location.x-origin.x,dz=location.z-origin.z
    const delta=Math.atan2(dx,dz)-yaw*rad
    const gaze=Math.atan2(sin(delta),cos(delta))/rad
    const nod=Math.atan2(1.65-location.y,.42+Math.hypot(dx,dz))/rad
    r.head.setLocalEulerAngles((nod*.56-3)*(1-reach)+13*kick-17*header-6*shoulder,
      Math.max(-44,Math.min(44,gaze*.67))*(1-reach)+s*12*shoulder,beat*3+s*(15*shoulder-3*kick))
    r.mood(time,.53-.37*reach,.16+.47*reach)
    shadows[id].setPosition(target.x,.013,target.z)
    for(const [j,l] of r.limbs.entries()){
      const a=side(j),same=j===hit.foot
      l.upper.setLocalPosition(.205*a,.404+(same?.042:0)*shoulder,0)
      l.upper.setLocalScale(1,1,1);l.lower.setLocalScale(1,1,1)
      l.upper.setLocalEulerAngles(4+a*beat*10+(same?23:-19)*kick-7*wind+(same?29:-15)*shoulder,
        7*a,a*(12+(same?17:40)*kick+7*wind+3*beat+23*header+(same?2:33)*shoulder+14*swing))
      l.lower.setLocalEulerAngles(-24+7*beat-(same?10:27)*kick-14*header,-a*9,a*6)
      r.wrists[j]?.setLocalEulerAngles(0,0,0)
      r.grip(j,.21+.19*reach)

      // Le pied quitte son repère avant d'avancer et le retrouve avant de
      // redescendre. L'IK conserve les longueurs et le sens du pli du genou.
      const active=same&&kick>0
      const lift=active?(loop?1:ease((1-phase)/.82)):0
      const advance=active?(loop?1:ease(1-phase/.78)):0
      const restZ=.062*a*(n===1?-1:1)
      local.set(a*(.174+(footX-.174)*advance),.085+(footY-.085)*lift,restZ+(footZ-restZ)*advance)
      if(active&&!loop){
        // La frappe traverse le point de contact en remontant, puis s'amortit.
        local.y+=.059*sin(PI*dt/.24)*ease(1-Math.abs(dt)/.24)
      }
      if(loop&&same){
        // Une révolution complète de la chaussure autour de la petite parabole.
        local.x+=a*.362*sin(2*PI*u)*ease(Math.min(u,1-u)/.17)
        local.y+=(.614+9.81*duration*duration/8)*swing
        local.z+=.018*swing
      }
      rotation.transformVector(local,target).add(origin)
      const turn=same?swing:0
      rotation.transformVector(local.set(a*(.23+.48*turn),.9+.67*turn,1-.89*turn),pole)
      const {chain,offset}=legs[j]
      atteindre(chain,target,pole,{portee:.998})
      // L'appui et l'orientation de la chaussure empruntent la même passe
      // que la course. L'animation de la cour décide de l'instant du contact.
      planted.set(l.shin,{x:target.x,z:target.z,yaw:yaw*rad,planted:lift<.001,phase:.5,pivot:true,braking:false})
      tilt.setFromEulerAngles(pitch*advance+22*turn,0,0)
      offset.copy(l.shin.getRotation()).invert().mul(rotation).mul(tilt)
      roulis.set(l.shin,offset)
    }
  }
  return (time:number,aspect:number,finish:(id:number)=>void)=>{
    const tall=aspect<=1
    const flight=play(time),{from,to,t,duration}=flight
    anchor(from,start);anchor(to,end)
    location.lerp(start,end,t/duration)
    location.y+=4.905*t*(duration-t)
    // Léger effet rentrant sur les diagonales pour dégager le visage du
    // jongleur au premier plan, y compris lors d'un renvoi de l'épaule.
    if(from.who!==to.who&&(from.who===2||to.who===2)){
      const bend=4*t*(duration-t)/(duration*duration)
      location.x+=side(from.who===2?to.who:from.who)*.23*bend
      location.z+=.09*bend
    }
    const view=tall?aspect/.55:aspect*.65
    const distance=5.7+.19*sin(time*.51)
    const height=Math.max(3.55,(tall?4.22:5.15)/view)
    cam.camera!.fov=360/PI*Math.atan(height/(2*distance))
    cam.setPosition(baseX+.48*sin(time*.41),1.09+.1*cos(time*.72),baseZ+distance)
    cam.lookAt(baseX-(tall?0:.44),tall?1.06:1.17,baseZ-.38)
    for(let i=0;i<rigs.length;i++)rigs[i].entity.enabled=shadows[i].enabled=trio.some(p=>p.id===i)
    for(const [n,{id,r}] of actors.entries()){
      pose(n,time,flight)
      finish(id)
      // Ne laisser aucune consigne d'appui à la galerie ou au prochain match.
      for(const l of r.limbs){planted.delete(l.shin);roulis.delete(l.shin)}
    }
    // Le souffle et les clavicules déplacent légèrement la cible haute.
    // Suivre le front ou l'épaule réellement animés au voisinage du contact.
    const past=t<duration/2,hit=past?from:to
    const weight=ease(1-(past?t:duration-t)/.16)
    if(weight>0&&(hit.kind==='head'||hit.kind==='shoulder')){
      const {r}=actors[hit.who]
      if(hit.kind==='head'){
        const d=hit.who===1?.449:.435
        r.head.getWorldTransform().transformPoint(local.set(0,d,d),socket)
      }else{
        r.body.getRotation().transformVector(local.set(side(hit.foot)*.221,.155,.01),socket)
        socket.add(r.limbs[hit.foot].upper.getPosition())
      }
      location.addScaled(socket.sub(past?start:end),weight)
    }
    ball.setLocalScale(.405,.405,.405)
    ball.setPosition(location)
    ball.setLocalEulerAngles(time*134,-time*87,time*114)
    ballShadow.enabled=true
    ballShadow.setPosition(location.x,.016,location.z)
    const blur=.5+.065*location.y
    ballShadow.setLocalScale(blur,1,blur)
    return flight
  }
}
