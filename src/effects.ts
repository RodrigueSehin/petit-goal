import * as pc from 'playcanvas'
import { crowd } from './neighborhood'
import type { Match } from './match'
import type { Caption } from './sound'

type Point=[number,number,number]
type Particle={at:Point,dx:number,dy:number,t:number,bright:boolean}
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
export function createEffects(cam:pc.CameraComponent){
  const c=(document.getElementById('effects') as HTMLCanvasElement).getContext('2d')!
  const world=new pc.Vec3(),screen=new pc.Vec3()
  const project=([x,y,z]:Point)=>{
    cam.worldToScreen(world.set(x,y,z),screen)
    return {x:screen.x,y:screen.y}
  }
  let fan=-1, prior:Caption|null=null, dust:Particle[]=[],trail:Point[]=[], left=0
  const colors=['#ffcf20','#f55336','#d6ffdd','#1fc8a4']
  return (m:Match,dt:number,speech:Caption|null,charge:number,time:number,goal:number,reset:boolean)=>{
    const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,1.5), k=clamp(h/740,.63,1.4)
    if(c.canvas.width!==Math.floor(w*dpr)||c.canvas.height!==Math.floor(h*dpr)){
      c.canvas.width=Math.floor(w*dpr);c.canvas.height=Math.floor(h*dpr)
    }
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
    if(reset||m.restartKind){dust=[];trail=[];left=0}
    const b=m.ball, p=m.players[m.active]
    if(!goal){
      if(m.boosted)left=.19
      else left=Math.max(0,left-dt)
      if(left){
        if(m.boosted)trail.push([b.x,b.y,b.z])
        else trail.shift()
        if(trail.length>14)trail.shift()
        const path=trail.map(project)
        c.save();c.lineCap='round';c.globalCompositeOperation='lighter'
        for(let j=-1;j<=1;j++)for(let n=1;n<path.length;n++){
          const f=n/path.length
          const y=(i:number)=>path[i].y+j*17*k*Math.sin(i*.42+time*20)*(1-f)
          c.globalAlpha=f*left*3.3;c.lineWidth=(j?4:13)*k*f
          c.strokeStyle=j===1?'#ffc323':'#26eaff';c.beginPath()
          c.moveTo(path[n-1].x,y(n-1));c.lineTo(path[n].x,y(n));c.stroke()
        }
        c.restore()
      }
      if(charge){
        const at=project([b.x,.22,b.z])
        c.save();c.translate(at.x,at.y);c.rotate(time*9)
        for(let j=0;j<3;j++){
          c.strokeStyle=['#ffde38','#caffe9','#14e2d9'][j]
          c.lineWidth=(2+charge*3)*k;c.beginPath()
          c.arc(0,0,(12+charge*23+j*3)*k,j*2,j*2+1.45);c.stroke()
        }
        c.restore()
      }
      if(m.restartKind==='penalty'&&m.restartTeam===0){
        const at=project([14,m.crossbar*.43,m.penaltyAim])
        c.save();c.strokeStyle='#ffe131';c.lineWidth=2.7;c.shadowColor='#121313';c.shadowBlur=3
        c.beginPath();c.arc(at.x,at.y,11*k,0,Math.PI*2);c.stroke();c.fillStyle='#fff';c.fillRect(at.x-2,at.y-2,4,4)
        c.restore()
      }
      for(const q of m.players)if(Math.hypot(q.vx,q.vz)>3.8&&Math.random()<dt*9)
        dust.push({at:[q.x,.07,q.z],dx:Math.random()*22-11,dy:Math.random()*23+10,t:0,bright:false})
      if(m.events.includes('kick')||m.events.includes('post')){
        for(let i=0;i<(m.boosted?27:8);i++)dust.push({at:[b.x,b.y,b.z],dx:Math.random()*180-90,dy:Math.random()*110-18,t:0,bright:true})
      }
      for(const part of dust){
        part.t+=dt
        const {x,y}=project(part.at), t=part.t,s=part.bright
        c.globalAlpha=Math.max(0,1-t*2.4)*(s?.89:.23);c.fillStyle=s?'#ffffab':'#ffdaa1'
        c.beginPath();c.ellipse(x+t*part.dx*k,y-t*part.dy*k,(s?2:6+t*28)*k,(s?3:3+t*13)*k,0,0,Math.PI*2);c.fill()
      }
      c.globalAlpha=1;dust=dust.filter(d=>d.t<.41)
    }else if(goal>.68){
      for(let i=0;i<50;i++){
        c.save()
        c.translate((w*(i*.387%1)+Math.sin(i+goal*3)*32),h*((goal-.74)*(.45+i%8*.036)-i%9*.074))
        c.rotate(i+goal*5);c.fillStyle=colors[i%4]
        c.fillRect(0,0,5*k*Math.cos(goal*5+i),12*k);c.restore()
      }
    }
    if(!speech)return
    const fanLine=speech.actor<0
    let at
    if(fanLine){
      const visible=goal||m.penaltyActive?[]:crowd.map((v,i)=>({...project(v),i})).filter(o=>o.x>35&&o.x<w-35&&o.y>33&&o.y<h*.84)
      const near=visible.sort((a,b)=>Math.abs(crowd[a.i][0]-speech.x)-Math.abs(crowd[b.i][0]-speech.x))[0]
      at=prior===speech?visible.find(o=>o.i===fan)??near:near
      fan=at?.i??-1
    }else{
      const q=m.players[speech.actor]
      at=project([q.x,q.id===p.id?2.47:2.16,q.z])
    }
    prior=speech
    const offset=!at||at.x<0||at.x>w||at.y<20||at.y>h
    const label=offset?(fanLine?'Public  ·  ':'Équipe  ·  ')+speech.text:speech.text
    const size=clamp(h*.023,14,22)
    c.save();c.font='700 '+size+'px "Barlow Condensed",sans-serif'
    const width=c.measureText(label).width+23,height=size*1.65
    const x=offset?w*.5:clamp(at!.x,width*.5+8,w-width*.5-8)
    let y=offset?h*.29:Math.max(height+10,at!.y-14)
    if(y<78+height&&Math.abs(x-w/2)<152)y=82+height
    c.translate(x,y);c.rotate(-.045)
    c.fillStyle=fanLine?'#fff1b9':'#fffdf0';c.strokeStyle='#102e2c';c.lineWidth=2
    c.beginPath();c.roundRect(-width/2,-height,width,height,8);c.stroke();c.fill()
    if(!offset){
      c.beginPath();c.moveTo(-8,-1);c.lineTo(clamp(at!.x-x,-width*.43,width*.43),11);c.lineTo(6,-1)
      c.stroke();c.fill()
    }
    c.fillStyle='#0c3933';c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,-height/2)
    c.restore()
  }
}
