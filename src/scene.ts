import * as pc from 'playcanvas'
import { animateNeighborhood } from './neighborhood'
import { createEffects } from './effects'
import type { Caption } from './sound'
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
  const face=get('_Head').render?.meshInstances[0]?.morphInstance
  function mood(clock:number,smile:number,focus:number){
    if(!face)return
    const blink=(clock+id*.619)%(3.3+id*.14)
    face.setWeight(0,smile);face.setWeight(1,Math.max(0,1-13*Math.abs(blink-.08)));face.setWeight(2,focus)
  }
  return {mood,entity:get(''),body:get('_Body'),head:get('_Head'),hair:get('_Hair'),loft:0,sway:0,loftSpeed:0,swaySpeed:0,limbs,stride:id*2,angle:id<3?Math.PI/2:-Math.PI/2,run:0}
}
export async function createScene(canvas:HTMLCanvasElement,stage:(percent:number,text:string)=>void) {
  stage(8,"On trace les lignes…")
  const app=new pc.Application(canvas,{graphicsDeviceOptions:{antialias:true,alpha:false,preserveDrawingBuffer:false}})
  const mobile=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0
  const resize=()=>{
    const scale=Math.min(devicePixelRatio,mobile?1.42:1.75,Math.sqrt((mobile?1170000:2380000)/(innerWidth*innerHeight)))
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
  sun.addComponent('light',{type:'directional',color:new pc.Color(1,.88,.7),intensity:1.67,castShadows:true,shadowIntensity:.78,shadowResolution:mobile?1024:2048,shadowDistance:45,shadowBias:.14,normalOffsetBias:.04,shadowType:pc.SHADOW_PCF3_32F})
  sun.setLocalEulerAngles(48,-42,0)
  app.root.addChild(sun)
  const rim=new pc.Entity('Ciel')
  rim.addComponent('light',{type:'directional',color:new pc.Color(.87,.93,1),intensity:.41})
  rim.setLocalEulerAngles(-52,-35,0);app.root.addChild(rim)
  const {ball,shadows,ring,netMotion,frames}=makePitch(app)
  stage(26,'Les équipes arrivent…')
  let pct=26
  const [players,neighborhood]=await Promise.all([
    glb(app,'players.glb').then(p=>{stage(pct+=34,pct===60?'On ouvre le quartier…':'On place le ballon…');return p}),
    glb(app,'neighborhood.glb').then(n=>{stage(pct+=34,pct===60?'Les équipes se préparent…':'On place le ballon…');return n})])
  const animate=animateNeighborhood(neighborhood)
  const effects=createEffects(cam.camera!)
  const rigs=Array.from({length:6},(_,i)=>rig(players,i))
  const tip=document.querySelector<HTMLElement>('#pointer')!
  const pos=new pc.Vec3(),projected=new pc.Vec3()
  let spotClock=0, lensTime=0, hero=0, trackX=0,trackZ=0,clock=0,wasMenu=true,hitY=0, start:Match|null=null, lastRestart:string|null=null
  app.start()
  function frame(m:Match,dt:number,menu:boolean,wide=false,speech:Caption|null=null,charge=0) {
    clock+=dt
    animate(clock,!menu && m.phase==='goal')
    const ratio=innerWidth/innerHeight
    const portrait=ratio<.98
    const b=m.ball
    if(menu){
      frames.enabled=true
      players.enabled=ball.enabled=ring.enabled=false;shadows.forEach(s=>s.enabled=false)
      cam.camera!.fov=portrait?57:39
      cam.setPosition(4.7+.29*Math.sin(.6*clock),2.21,5.9)
      cam.lookAt(4.1,1.64,-10)
      app.autoRender=false; app.renderNextFrame=true
      wasMenu=true
      return
    }
    app.autoRender=true
    players.enabled=ball.enabled=ring.enabled=true
    const goal=m.phase==='goal', sign=m.scorer===0?1:-1
    const a=m.players[m.active]
    const first=wasMenu||start!==m||(!goal&&lensTime>0)||!!(m.restartKind&&lastRestart!==m.restartKind)
    if(goal&&lensTime===0){
      const team=m.players.filter(p=>p.team===m.scorer)
      hero=m.goalPlayer>=0&&m.players[m.goalPlayer]?.team===m.scorer?m.goalPlayer:
        team.sort((u,v)=>Math.hypot(u.x-b.x,u.z-b.z)-Math.hypot(v.x-b.x,v.z-b.z))[0].id
      hitY=Math.max(.22,b.y)
    }
    start=m;lastRestart=m.restartKind
    lensTime=goal?lensTime+dt:0
    const close=lensTime>.69
    frames.enabled=!close
    const wave=netMotion(m.goalHalfWidth,m.crossbar,lensTime,sign,b.y,b.z)
    const penalty=m.shootout||m.penaltyActive
    ring.enabled=!goal&&!penalty
    tip.hidden=goal||penalty
    const focus=first?1:1-Math.exp(-6.7*dt)
    wasMenu=false
    const maxTrack=portrait?12.55:10.65
    const dx=clamp(.79*b.x+.21*a.x+.14*b.vx,-maxTrack,maxTrack)
    trackX=follow(trackX,dx,focus)
    trackZ=follow(trackZ,clamp(.67*b.z+.33*a.z,-6.4,6.4),focus)
    // La même touche reste au premier plan. Le recul suit le ballon et le porteur.
    const low=!wide&&!portrait
    const height=low?4.08:portrait?(wide?17.5:10.8):11.6
    const z=low?14.3:15.6
    cam.camera!.fov=portrait?clamp(69/Math.sqrt(ratio/.65),63,88):clamp(68/ratio,39,57)
    cam.setPosition(trackX*.88,height,z+trackZ*.74)
    cam.lookAt(trackX,low?1.33:0,trackZ*.83-.5)
    if(!penalty||goal||m.restartKind)spotClock=0
    else spotClock+=dt
    if(penalty&&!goal){
      // Derrière chaque tireur. Le repère du gardien suit celui de l'écran.
      const side=Math.sign(b.x)
      cam.camera!.fov=portrait?clamp(26/ratio,36,70):30
      cam.setPosition(side*3.38,4.15,side*.14)
      cam.lookAt(side*11.5,.64,0)
    }
    if(goal&&!close){
      cam.camera!.fov=portrait?54:35
      cam.setPosition(sign*(10.1+.58*lensTime),1.42,b.z*.47+2.3)
      cam.lookAt(sign*14.7,.67,b.z*.75)
    }
    if(close){
      const h=m.players[hero],t=lensTime-.69
      cam.camera!.fov=portrait?44:36
      cam.setPosition(h.x-sign*(1.52-1.17*t),1.37+.15*Math.sin(t*2),h.z+4.32-.46*t)
      cam.lookAt(h.x,1.21,h.z)
    }
    for(const [i,p] of m.players.entries()){
      const r=rigs[i],v=Math.hypot(p.vx,p.vz)
      r.run=first?0:follow(r.run,Math.min(1,v/4.65),Math.min(1,dt*14))
      const run=i===m.keeper?0:r.run, win=goal&&m.scorer===p.team, dance=(hero+m.score[0]+m.score[1])%3
      const beat=Math.sin(7.8*lensTime+i*.4), bounce=Math.cos(6.4*lensTime)
      const cheer=win?Math.max(0,1-((lensTime-(i===hero?1.36:1.55))/.38)**2)*(dance===1?.48:.21):0
      const keep=m.keeper===i, hold=m.restartPlayer===i&&m.restartKind==='throw', toss=m.thrower===i?m.throwTime/.34:0
      r.stride+=dt*(5+v*1.77)
      const stride=Math.sin(r.stride)*run
      const turn=(win?.22*beat:Math.atan2(p.fx,p.fz))-r.angle
      r.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*(first?1:Math.min(1,dt*16))
      const strain=i===m.active?charge:0
      const strike=p.kick>0?Math.sin(p.kick/.32*Math.PI):0
      const bend=clamp(p.lunge*9,0,1)
      const breath=Math.sin(clock*2.65+i)
      const stance=keep?1:win||hold?0:.32+.14*breath
      const reach=keep&&spotClock>0?Math.sin(Math.min(1,spotClock/.48)*Math.PI)*clamp(p.vz*.19,-1,1)*Math.sign(b.x):0
      const lift=win?cheer-.02+.022*beat:hold?0:-.105*stance-.07*bend-.063*stride*stride+.028*run
      const leanIn=penalty&&!goal&&p.kick>0?Math.max(0,1-spotClock/.1)**2*Math.sign(p.x):0
      r.entity.setLocalPosition(p.x-.23*leanIn,lift-.07*Math.abs(reach),p.z-.45*leanIn)
      r.entity.setLocalEulerAngles(0,r.angle*180/Math.PI,0)
      const tilt=win?(dance===0?9:-4+beat*6):hold?-9:toss>0?14*toss:5+run*14+13*bend+9*stance+8*strain
      const bank=win?beat*(dance===0?17:7):keep?24*reach+p.vz*Math.sign(b.x)*1.15:4*stride-8*strike+Math.sin(turn)*run*8
      r.body.setLocalEulerAngles(tilt,win?14*bounce:9*stride-11*strain+16*strike,bank)
      r.head.setLocalEulerAngles(win?-10+beat*6:-tilt*.58+1.8*breath,-6*stride,-bank*.58)
      r.mood(clock,win?1:0,win?0:Math.min(1,run*.6+strike+strain+stance*.4))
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
        const side=k===0?1:-1, step=stride*side
        const knee=run*Math.max(0,Math.cos(r.stride)*side)
        const volley=k?strike*64+45*bend-33*strain:-9*strike
        const flex=7+stance*38
        let thigh=-tilt-flex*.51+step*40-9*run-20*knee-volley
        let calf=flex+57*knee+11*run+11*strike+strain*(k?41:0)
        let arm=-2-43*step-7*run, elbow=-24-43*run-11*breath
        let spread=4+run*8+strike*37+strain*23
        if(keep){arm=-26+5*breath;spread=28+Math.abs(p.vz)*4+Math.abs(reach)*34;elbow=-31+15*Math.abs(reach)}
        if(win){
          const high=dance===1&&k
          thigh=-tilt-11+9*side*beat-(high?cheer*148:0)
          calf=17+cheer*(high?118:57)
          arm=dance===0?4:dance===1?-23:-25+30*beat*side
          elbow=dance===0?-8:dance===1?-49:-68+26*bounce
          spread=dance===0?74+7*bounce:dance===1?(k?132:46)+10*beat:69+54*beat*side
        }
        if(hold||toss>0){
          arm=hold?-154:-38-80*toss;elbow=hold?-48:-16-23*toss;spread=-10
        }
        leg.setLocalEulerAngles(thigh,-side*4,side*(keep?16:6)-bank*.63)
        shin.setLocalEulerAngles(calf,0,0)
        upper.setLocalEulerAngles(arm,-side*7,side*spread)
        lower.setLocalEulerAngles(elbow,side*8,0)
      })
      const featured=m.players[hero]
      const crossesCamera=(penalty&&!goal&&Math.abs(p.x)<9)||goal&&(close?(p.z>featured.z+.2&&Math.abs(p.x-featured.x)<1.4):true)
      r.entity.enabled=!crossesCamera
      shadows[i].enabled=!crossesCamera;shadows[i].setPosition(p.x,.012,p.z)
    }
    ball.enabled=!close
    const bx=goal?sign*(14.42+Math.min(1,lensTime/.065)*.36+wave-Math.max(0,lensTime-.23)*.75):b.x
    const by=goal?Math.max(.21,hitY-2.1*Math.max(0,lensTime-.15)**2):m.restartKind==='throw'?1.99:Math.max(.21,b.y)
    ball.setPosition(bx,by,b.z)
    ball.rotate(b.vz*dt*245,0,-b.vx*dt*245)
    shadows[6].enabled=!close;shadows[6].setPosition(bx,.016,b.z)
    ring.setPosition(a.x,.034,a.z)
    pos.set(a.x,2.29,a.z)
    cam.camera!.worldToScreen(pos,projected)
    effects(m,dt,speech,charge,clock,lensTime,first)
    tip.style.transform='translate('+Math.round(projected.x)+'px,'+Math.round(projected.y)+'px)'
  }
  // La galerie utilise les vrais maillages du match, à un mètre du centre.
  function showcase(id:number,dt:number){
    app.autoRender=true
    clock+=dt;animate(clock,false)
    frames.enabled=players.enabled=ball.enabled=true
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
    r.mood(clock,.46+.2*idle,0)
    r.entity.setPosition(x,-.018,z)
    r.entity.setLocalEulerAngles(0,(id%2?1:-1)*14+9*idle,0)
    r.body.setLocalEulerAngles(5+2.2*swing,5*idle,3*swing)
    r.head.setLocalEulerAngles(-3+2.8*idle,-11*idle,3*swing)
    r.hair?.setLocalEulerAngles(3.3*Math.sin(clock*2.25+.45+id),2*swing,1.85*idle)
    for(const [i,l] of r.limbs.entries()){
      const side=i?1:-1
      l.leg.setLocalEulerAngles(-13+side*11,0,-side*8)
      l.shin.setLocalEulerAngles(14-side*8,0,0)
      l.upper.setLocalEulerAngles(2+12*side*swing,0,-side*(10+1.5*idle))
      l.lower.setLocalEulerAngles(-32-14*idle,0,0)
    }
    wasMenu=true
  }
  return {app,frame,showcase}
}
