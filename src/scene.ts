import * as pc from 'playcanvas'
import { makePitch } from './pitch'
import type { Match } from './match'

export function localAsset(path:string) {
  return (window as any).__pg?.[path] ?? './'+path
}
function glb(app:pc.Application,file:string){
  return new Promise<pc.Entity>((ok,fail)=>{
    app.assets.loadFromUrlAndFilename(localAsset('models/'+file),file,'container',(err,a)=>{
      if(err||!a) {fail(err ?? file);return}
      const scene=(a.resource as pc.ContainerResource).instantiateRenderEntity({castShadows:true,receiveShadows:true})
      app.root.addChild(scene)
      ok(scene)
    })
  })
}
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v))
const follow=(v:number,target:number,s:number)=>v+(target-v)*s
function rig(root:pc.Entity,id:number) {
  const name='P'+id, get=(part:string)=>root.findByName(name+part) as pc.Entity
  const limbs=['L','R'].map(side=>({
    leg:get('_Thigh'+side),shin:get('_Shin'+side),upper:get('_Arm'+side),lower:get('_Forearm'+side)
  }))
  return {entity:get(''),body:get('_Body'),head:get('_Head'),hair:get('_Hair'),loft:0,sway:0,loftSpeed:0,swaySpeed:0,limbs,stride:id*2,angle:id<3?Math.PI/2:-Math.PI/2,run:0}
}
export async function createScene(canvas:HTMLCanvasElement) {
  const app=new pc.Application(canvas,{graphicsDeviceOptions:{antialias:true,alpha:false,preserveDrawingBuffer:false}})
  const resize=()=>{
    const scale=Math.min(devicePixelRatio,1.75,Math.sqrt(2380000/(innerWidth*innerHeight)))
    app.graphicsDevice.maxPixelRatio=scale
    app.setCanvasResolution(pc.RESOLUTION_AUTO)
    app.resizeCanvas(innerWidth,innerHeight)
  }
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW)
  window.addEventListener('resize',resize)
  resize()
  const cam=new pc.Entity('Caméra terrain')
  cam.addComponent('camera',{fov:40,nearClip:.18,farClip:100,clearColor:new pc.Color(.44,.79,.98),toneMapping:pc.TONEMAP_LINEAR})
  app.root.addChild(cam)
  app.scene.ambientLight=new pc.Color(.66,.69,.78)
  const fog=app.scene.fog
  fog.color=new pc.Color(.99,.85,.68);fog.type=pc.FOG_LINEAR;fog.start=31;fog.end=78
  const sun=new pc.Entity('Fin de journée')
  sun.addComponent('light',{type:'directional',color:new pc.Color(1,.88,.7),intensity:1.67,castShadows:true,shadowIntensity:.78,shadowResolution:2048,shadowDistance:45,shadowBias:.14,normalOffsetBias:.04,shadowType:pc.SHADOW_PCF3_32F})
  sun.setLocalEulerAngles(48,-42,0)
  app.root.addChild(sun)
  const rim=new pc.Entity('Ciel')
  rim.addComponent('light',{type:'directional',color:new pc.Color(.87,.93,1),intensity:.41})
  rim.setLocalEulerAngles(-52,-35,0);app.root.addChild(rim)
  const [{ball,shadows,ring},players]=await Promise.all([Promise.resolve(makePitch(app)),glb(app,'players.glb'),glb(app,'neighborhood.glb')])
  const rigs=Array.from({length:6},(_,i)=>rig(players,i))
  const tip=document.querySelector<HTMLElement>('#pointer')!
  const pos=new pc.Vec3(),projected=new pc.Vec3()
  let lensTime=0, hero=0, trackX=0,trackZ=0,clock=0,wasMenu=true,celebrate=0
  app.start()
  function frame(m:Match,dt:number,menu:boolean) {
    const ratio=innerWidth/innerHeight
    const portrait=ratio<.98
    const b=m.ball
    if(menu){
      players.enabled=ball.enabled=ring.enabled=false;shadows.forEach(s=>s.enabled=false)
      cam.camera!.fov=portrait?57:39
      cam.setPosition(4.7,2.45,5.9)
      cam.lookAt(4.1,1.64,-10)
      app.autoRender=false; app.renderNextFrame=true
      wasMenu=true
      return
    }
    app.autoRender=true
    players.enabled=ball.enabled=ring.enabled=true
    clock+=dt
    const goal=m.phase==='goal'
    const newKickoff=!goal&&lensTime>0
    const a=m.players[m.active], first=wasMenu||newKickoff
    if(goal&&lensTime===0){
      const team=m.players.filter(p=>p.team===m.scorer)
      hero=team.sort((u,v)=>Math.hypot(u.x-b.x,u.z-b.z)-Math.hypot(v.x-b.x,v.z-b.z))[0].id
    }
    lensTime=goal?lensTime+dt:0
    const close=lensTime>.32
    ring.enabled=!goal
    tip.hidden=goal
    const focus=first?1:1-Math.exp(-5.9*dt)
    wasMenu=false
    const maxTrack=portrait?11.8:9.7
    const dx=clamp(.76*b.x+.24*a.x+.15*b.vx,-maxTrack,maxTrack)
    trackX=follow(trackX,dx,focus)
    trackZ=follow(trackZ,clamp(.72*b.z+.28*a.z,-6,6),focus)
    celebrate=follow(celebrate,goal?1:0,dt*3.4)
    const height=portrait?17.4:11.3
    const vertical=portrait?14:14.8
    cam.camera!.fov=portrait?clamp(66/Math.sqrt(ratio/.65),60,85):clamp(67/ratio,40,59)
    cam.setPosition(trackX*.91,height-celebrate*1.3,vertical+trackZ*.78)
    cam.lookAt(trackX,0,trackZ*.83-.72)
    if(close){
      const h=m.players[hero], t=Math.min(1.5,lensTime-.32)
      cam.camera!.fov=portrait?45:36
      cam.setPosition(h.x-(m.scorer===0?1:-1)*(.9-.48*t),1.35+.14*t,h.z+4.6-.68*t)
      cam.lookAt(h.x,1.2,h.z)
    }
    for(const [i,p] of m.players.entries()){
      const r=rigs[i],v=Math.hypot(p.vx,p.vz)
      r.run=follow(r.run,Math.min(1,v/4.2),Math.min(1,dt*14))
      const run=r.run, win=goal&&m.scorer===p.team, cheer=win?Math.abs(Math.sin(clock*8))*.27:0
      r.stride+=dt*(4.1+v*1.68)
      const stride=Math.sin(r.stride)*run, turn=(win?.17*Math.sin(clock*6+i):Math.atan2(p.fx,p.fz))-r.angle
      r.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*(first?1:Math.min(1,dt*19))
      r.entity.setLocalPosition(p.x,cheer-stride*stride*.065,p.z)
      r.entity.setLocalEulerAngles(0,r.angle*180/Math.PI,0)
      const strike=p.kick>0?Math.sin(p.kick/.32*Math.PI):0
      const bend=p.lunge>0?1:0
      r.body.setLocalEulerAngles(3+run*10+12*bend,7*stride,2*stride-6*strike)
      r.head.setLocalEulerAngles(-2-run*6+1.8*Math.sin(i+clock*2),-5*stride,0)
      // Petits ressorts amortis. Les mèches suivent la rotation du crâne avec retard.
      if(r.hair){
        const wave=(i%3===1?6.4:3.9), h=Math.min(dt,.05)
        const drag=clamp(Math.sin(turn)*3.5,-1,1)
        const lag=wave*(run*Math.cos(2*r.stride)*.95+strike*.7+cheer*2.4+.085*Math.sin(clock*2+i))
        const side=wave*(.48*stride+drag)
        for(let j=0;j<4;j++){
          r.loftSpeed+=((lag-r.loft)*460-24*r.loftSpeed)*h/4
          r.loft+=r.loftSpeed*h/4
          r.swaySpeed+=((side-r.sway)*325-19*r.swaySpeed)*h/4
          r.sway+=r.swaySpeed*h/4
        }
        r.hair.setLocalEulerAngles(clamp(r.loft,-8,8),r.sway*.7,clamp(r.sway,-7,7))
      }
      r.limbs.forEach(({leg,shin,upper,lower},k)=>{
        const sign=k===0?1:-1,step=stride*sign
        const knee=run*Math.max(0,Math.cos(r.stride)*sign)
        leg.setLocalEulerAngles(-4+step*41-14*run-(k?strike*52+40*bend:0),0,sign*4)
        shin.setLocalEulerAngles(6+44*knee+7*run+6*strike,0,0)
        upper.setLocalEulerAngles(7-34*step,0,sign*(win?137+cheer*100:6+run*10+strike*28))
        lower.setLocalEulerAngles(-11-44*run,0,0)
      })
      const featured=m.players[hero]
      const crossesCamera=close&&p.z>featured.z+.2&&Math.abs(p.x-featured.x)<1.22
      r.entity.enabled=!crossesCamera
      shadows[i].enabled=!crossesCamera;shadows[i].setPosition(p.x,.012,p.z)
    }
    ball.enabled=!close
    ball.setPosition(b.x,Math.max(.21,b.y),b.z)
    ball.rotate(b.vz*dt*245,0,-b.vx*dt*245)
    shadows[6].enabled=!close;shadows[6].setPosition(b.x,.016,b.z)
    ring.setPosition(a.x,.034,a.z)
    pos.set(a.x,2.29,a.z)
    cam.camera!.worldToScreen(pos,projected)
    tip.style.transform='translate('+Math.round(projected.x)+'px,'+Math.round(projected.y)+'px)'
  }
  // La galerie utilise les vrais maillages du match, à un mètre du centre.
  function showcase(id:number,dt:number){
    app.autoRender=true
    clock+=dt
    players.enabled=ball.enabled=true
    ring.enabled=false
    rigs.forEach((r,k)=>{r.entity.enabled=shadows[k].enabled=k===id})
    const r=rigs[id], swing=Math.sin(clock*2.25+id), idle=Math.cos(clock*1.55)
    const x=3.8, z=-1.1
    cam.camera!.fov=innerWidth/innerHeight<1?45:36
    cam.setPosition(x+.36*Math.sin(clock*.74),1.25,z+4.48)
    cam.lookAt(x,.78,z)
    shadows[id].setPosition(x,.012,z)
    shadows[6].enabled=true
    shadows[6].setPosition(x-.53,.015,z+.19);ball.setPosition(x-.53,.209,z+.19)
    r.entity.setPosition(x,.001,z)
    r.entity.setLocalEulerAngles(0,(id%2?1:-1)*14+9*idle,0)
    r.body.setLocalEulerAngles(2+1.6*swing,1.8*idle,0)
    r.head.setLocalEulerAngles(-3+2.8*idle,-11*idle,3*swing)
    r.hair?.setLocalEulerAngles(3.3*Math.sin(clock*2.25+.45+id),2*swing,1.85*idle)
    for(const [i,l] of r.limbs.entries()){
      const side=i?1:-1
      l.leg.setLocalEulerAngles(-3+side*5,0,-side*7)
      l.shin.setLocalEulerAngles(4,0,0)
      l.upper.setLocalEulerAngles(6+3*side*swing,0,-side*(10+1.5*idle))
      l.lower.setLocalEulerAngles(-14-4*idle,0,0)
    }
    wasMenu=true
  }
  return {app,frame,showcase}
}
