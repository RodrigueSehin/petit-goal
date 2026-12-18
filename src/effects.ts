import {club} from './squads'
import { isBallTrail } from './specials/visual'
import * as pc from 'playcanvas'
import { prints } from './sole.ts'
import { crowd } from './neighborhood'
import { type Match } from './match'
import { SIGNATURES } from './signatures'
import { penaltyCaption } from './penalty'
import { signal } from './specials/mark'
import { drawTrail } from './trail'
import type { Caption } from './sound'

type Point=[number,number,number]
type Particle={at:Point,dx:number,dy:number,t:number,bright:boolean}
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
export function createEffects(cam:pc.CameraComponent,rigs:{entity:pc.Entity;head:pc.Entity}[]){
  const c=(document.getElementById('effects') as HTMLCanvasElement).getContext('2d')!
  const world=new pc.Vec3(),screen=new pc.Vec3()
  const project=([x,y,z]:Point)=>{
    cam.worldToScreen(world.set(x,y,z),screen)
    return {x:screen.x,y:screen.y}
  }
  const tracks:{x:number,z:number,yaw:number,age:number}[]=[]
  const pace=new Float32Array(8)
  let stroke=-1
  let fan=-1, prior:Caption|null=null, dust:Particle[]=[],trail:Point[]=[], left=0
  return (m:Match,dt:number,speech:Caption|null,charge:number,time:number,goal:number,reset:boolean,slide?:{x:number,z:number,drop:number,glide:number},contact?:Point,lesson?:number,partner=-1)=>{
    const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,1.5), k=clamp(h/740,.63,1.4)
    if(c.canvas.width!==Math.floor(w*dpr)||c.canvas.height!==Math.floor(h*dpr)){
      c.canvas.width=Math.floor(w*dpr);c.canvas.height=Math.floor(h*dpr)
    }
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
    if(reset||m.restartKind){tracks.length=0;dust=[];trail=[];left=0;stroke=-1}
    const b=m.ball, p=m.players[m.active]
    if(!goal&&m.phase==='play'&&(m.link||m.rush)&&m.receiver>=0){
      const q=m.players[m.receiver],a=project([q.x,.055,q.z])
      const segment=m.link
      const amount=segment?1-clamp(Math.hypot(b.x-q.x,b.z-q.z)/Math.max(1,segment.length),0,1):1
      const color=segment?.queued||m.rush?'#ffdf59':'#f5fff3'
      c.save();c.strokeStyle='#052e3e';c.lineWidth=4*k;c.lineCap='round'
      c.beginPath();c.ellipse(a.x,a.y,21*k,10*k,0,0,2*Math.PI);c.stroke()
      c.strokeStyle=color;c.lineWidth=2.8*k
      c.beginPath();c.ellipse(a.x,a.y,21*k,10*k,0,-Math.PI/2,(amount*2-.5)*Math.PI);c.stroke()
      if(segment?.kind==='return'&&!segment.returning){
        const runner=m.players[segment.source]
        const r=project([runner.x,.08,runner.z]),end=project([runner.x+(runner.team?-3:3),.08,runner.z])
        c.save();c.translate(r.x,r.y);c.rotate(Math.atan2(end.y-r.y,end.x-r.x))
        const d=Math.hypot(end.y-r.y,end.x-r.x)
        c.beginPath();c.moveTo(0,0);c.lineTo(d,0);c.lineTo(d-9*k,6*k);c.moveTo(d,0);c.lineTo(d-9*k,-6*k);c.stroke()
        c.restore()
      }
      if(m.rush){
        const r=m.rush,anchor=project([b.x,b.y,b.z]),paint=club(r.team)
        c.translate(anchor.x,anchor.y);c.scale(k,k)
        c.strokeStyle=paint.accent;c.shadowColor=paint.primary;c.shadowBlur=5;c.lineWidth=2.2
        c.beginPath()
        const u=((m.playTick-r.since)%40)/40
        const ray=(n:number,draw:()=>void)=>{
          for(let i=0;i<n;i++){c.rotate(2*Math.PI/n);draw()}
        }
        c.rotate(Math.atan2(b.vz,b.vx))
        switch(r.club){
          case 0:ray(3,()=>{c.moveTo(11,0);c.lineTo(19,-3);c.lineTo(18,3);c.lineTo(29,0)});break
          case 1:
            for(const radius of [10+7*u,18+7*u]){c.moveTo(radius,0);c.arc(0,0,radius,0,Math.PI*2)}
            break
          case 2:
            for(const s of [-1,1]){c.moveTo(-6,8*s);c.lineTo(-25,5*s);c.lineTo(-39,8*s)}
            break
          case 3:
            c.globalAlpha=.72;c.shadowBlur=9;c.lineWidth=4
            for(const s of [-1,1]){c.moveTo(-24,11*s);c.bezierCurveTo(-16,0,-16,18*s,-6,10*s)}
            break
          case 4:ray(3,()=>{c.moveTo(11,2);c.bezierCurveTo(6,-15,21,-7,16,7)});break
          case 5:
            for(const s of [-1,1]){c.moveTo(-7,6*s);c.lineTo(-36,6*s)}
            for(let i=0;i<3;i++){const x=-12-8*i-7*u;c.moveTo(x,-8);c.lineTo(x,8)}
            break
          case 6:
            for(const s of [-1,1]){c.moveTo(-5,6*s);c.bezierCurveTo(-20,16*s,-23,-17*s,-41,-4*s)}
            break
          case 7:
            c.rotate(u*.32);ray(9,()=>{c.moveTo(10,0);c.lineTo(17+3*u,0)})
            break
          case 8:
            c.rotate(u*Math.PI*2)
            for(let i=0;i<=36;i++){const a=i*Math.PI/12,d=9+i*.37;c.lineTo(d*Math.cos(a),d*Math.sin(a))}
            break
          case 9:
            for(let i=0;i<3;i++){const x=-11-10*i+4*u;c.moveTo(x-5,6);c.lineTo(x,0);c.lineTo(x-5,-6)}
            break
          case 10:
            c.moveTo(-7,0)
            for(let i=1;i<=5;i++)c.lineTo(-7-i*7,(i%2?1:-1)*(4+u*3))
        }
        c.stroke()
      }
      c.restore()
    }
    if(!goal && !m.retrieval && m.restartKind==='throw' && m.throwAim>=0 && !m.throwWindup){
      const from=m.players[m.restartPlayer],to=m.players[m.throwAim]
      const a=project([from.x,.045,from.z]),b=project([to.x,.045,to.z])
      const length=Math.hypot(b.x-a.x,b.y-a.y)
      c.save()
      c.translate(a.x,a.y)
      c.rotate(Math.atan2(b.y-a.y,b.x-a.x))
      c.shadowBlur=4;c.shadowColor='#00231d';c.lineCap='round';c.lineJoin='round'
      c.strokeStyle='#ffea72';c.lineWidth=4*k;c.setLineDash([9*k,8*k]);c.lineDashOffset=-time*34
      c.beginPath();c.moveTo(13*k,0);c.lineTo(length-10*k,0);c.stroke()
      c.setLineDash([]);c.beginPath()
      c.moveTo(length-20*k,-8*k);c.lineTo(length-8*k,0);c.lineTo(length-20*k,8*k);c.stroke()
      c.restore()
    }
    if(!goal&&lesson!==undefined&&lesson<6&&!m.restartKind){
      // Craie projetée dans le plan du terrain. Le repère s'efface
      // dès que la consigne est remplie ou que le ballon est en vol.
      c.save();c.lineJoin='round';c.lineCap='round'
      c.shadowColor='#003528';c.shadowBlur=3
      const mark=(path:Point[],color:string,width:number)=>{
        c.strokeStyle=color;c.lineWidth=k*width;c.beginPath()
        for(const [i,pt] of path.entries()){
          const v=project(pt)
          if(i)c.lineTo(v.x,v.y)
          else c.moveTo(v.x,v.y)
        }
        c.stroke()
      }
      const green='#7effd9',gold='#ffe444'
      if((lesson===0||lesson===3)&&m.owner===m.active){
        const target=lesson===0?-2:0
        if(p.x<target){
          for(let i=0;i<3;i++){
            const x=p.x+1.4+i*.69
            if(x>target)break
            mark([[x,.03,p.z-.38],[x+.29,.03,p.z],[x,.03,p.z+.38]],i===1?gold:'#fff9dd',4)
          }
          if(target-p.x<8){
            c.setLineDash([9*k,6*k])
            mark([[target,.04,p.z-2.4],[target,.04,p.z+2.4]],green,5)
          }
        }
      }else if((lesson===1||lesson===2)&&m.owner===m.active){
        const receiver=m.players[lesson===1?1:partner]
        if(receiver){
          const pts:Point[]=[]
          for(let j=0;j<=48;j++){
            const a=j*Math.PI/24
            pts.push([receiver.x+.86*Math.cos(a),.05,receiver.z+.86*Math.sin(a)])
          }
          mark(pts,green,3)
        }
      }else if((lesson===4||lesson===5)&&m.players[m.owner]?.team===0){
        const x=m.pitch.halfLength
        for(const side of [-1,1]){
          const z=m.goalHalfWidth*side
          mark([[x,1.86,z],[x,2.6,z],[x,2.6,z-side*.85]],gold,5)
        }
      }
      c.restore()
    }
    if(!goal){
      signal(c,m,project,time,k,charge)
      if(m.events.includes('boost')&&stroke!==m.boostPlayer){stroke=m.boostPlayer;trail=[]}
      if(m.boosted&&isBallTrail(m)){left=.19;stroke=m.boostPlayer}
      else left=Math.max(0,left-dt)
      if(left){
        if(m.boosted&&isBallTrail(m)){
          // Échantillons espacés dans le monde pour ne pas raccourcir le
          // sillage sur les écrans rapides ou dans la galerie au ralenti.
          const prev=trail[trail.length-2]
          if(prev&&Math.hypot(b.x-prev[0],b.y-prev[1],b.z-prev[2])<.24)trail.pop()
          trail.push([b.x,b.y,b.z])
          if(trail.length>16)trail.shift()
        }else trail.shift()
        drawTrail(c,trail.map(project),stroke,time,k,left/.19)
      }
      if(charge&&m.chargeTarget()===p.id){
        const at=project([b.x,.22,b.z])
        c.save();c.translate(at.x,at.y);c.rotate(time*9)
        for(let j=0;j<3;j++){
          c.strokeStyle=[SIGNATURES[p.id].color,'#fffde6',SIGNATURES[p.id].color][j]
          c.lineWidth=(2+charge*3)*k;c.beginPath()
          c.arc(0,0,(12+charge*23+j*3)*k,j*2,j*2+1.45);c.stroke()
        }
        c.restore()
      }
      if(!m.spot&&m.restartKind==='penalty'&&m.restartTeam===0){
        // Repère au sol, dans le même plan que le point de frappe.
        c.save();c.strokeStyle='#ffae35';c.lineWidth=1.5*k;c.beginPath()
        for(let j=0;j<=48;j++){
          const theta=j*Math.PI/24
          const pt=project([b.x+.66*Math.cos(theta),.032,b.z+.66*Math.sin(theta)])
          if(j)c.lineTo(pt.x,pt.y)
          else c.moveTo(pt.x,pt.y)
        }
        c.closePath();c.stroke();c.restore()
        const at=project([m.pitch.halfLength,m.crossbar*.43,m.penaltyAim])
        c.save();c.strokeStyle='#ffe131';c.lineWidth=2.7;c.shadowColor='#121313';c.shadowBlur=3
        c.beginPath();c.arc(at.x,at.y,11*k,0,Math.PI*2);c.stroke();c.fillStyle='#fff';c.fillRect(at.x-2,at.y-2,4,4)
        c.restore()
      }
      const sand=m.stadium.id==='kribi'
      if(sand||['biyem','douala','buenos','dschang'].includes(m.stadium.id)){
        for(const q of m.players){
          const speed=Math.hypot(q.vx,q.vz),change=Math.abs(pace[q.id]-speed)
          pace[q.id]=speed
          const print=prints.get(q)
          if(print)prints.delete(q)
          if(!rigs[q.id].entity.enabled||(!print&&!(q.slide&&Math.random()<dt*13)))continue
          const pos=print??q
          if(sand&&print)tracks.push({...print,age:0})
          if(change>.12||speed>3.8||q.slide)
            for(let i=0;i<(q.slide?4:2);i++)dust.push({at:[pos.x,.045,pos.z],dx:Math.random()*22-11,dy:Math.random()*23+10,t:0,bright:false})
        }
        if(sand){
          c.save();c.fillStyle='#774031'
          for(const t of tracks){
            const pos=project([t.x,.003,t.z]),end=project([t.x+.14*Math.sin(t.yaw),.003,t.z+.14*Math.cos(t.yaw)])
            t.age+=dt;c.globalAlpha=.27*clamp(1-t.age/3,0,1)
            c.beginPath();c.ellipse(pos.x,pos.y,Math.max(1.6,Math.hypot(end.x-pos.x,end.y-pos.y)),1.5*k,
              Math.atan2(end.y-pos.y,end.x-pos.x),0,2*Math.PI);c.fill()
          }
          while(tracks[0]?.age>3||tracks.length>72)tracks.shift()
          c.restore()
        }
      }
      if(m.events.includes('tackle')||m.events.includes('kick')||m.events.includes('post')){
        for(let i=0;i<(m.boosted?27:8);i++)dust.push({at:[b.x,b.y,b.z],dx:Math.random()*180-90,dy:Math.random()*110-18,t:0,bright:true})
      }
      if(dust.length>160)dust.splice(0,dust.length-160)
      for(const part of dust){
        part.t+=dt
        const {x,y}=project(part.at), t=part.t,s=part.bright
        c.globalAlpha=Math.max(0,1-t*2.4)*(s?.89:.23);c.fillStyle=s?'#ffffab':'#ffdaa1'
        c.beginPath();c.ellipse(x+t*part.dx*k,y-t*part.dy*k,(s?2:6+t*28)*k,(s?3:3+t*13)*k,0,0,Math.PI*2);c.fill()
      }
      c.globalAlpha=1;dust=dust.filter(d=>d.t<.41)
    }else if(goal>.68){
      if(slide){
        const foot=project([slide.x,.06,slide.z])
        const scale=clamp(h/500,.6,2)
        if(slide.drop>.1)for(let i=0;i<35;i++){
          const u=(goal-1.49)-(i%9)*.052
          if(u<=0||u>1.12)continue
          const x=foot.x+(i%2?1:-1)*scale*(36+u*(90+i*4))
          const y=foot.y+scale*(14-Math.sin(u*2.79)*(17+i%7*9))
          const r=(6+u*(27+i%4*12))*scale
          const color=c.createRadialGradient(x,y,0,x,y,r)
          color.addColorStop(0,'rgba(255,207,134,'+(.42*(1-u/1.12))+')')
          color.addColorStop(1,'#e0995400')
          c.fillStyle=color;c.fillRect(x-r,y-r,r*2,r*2)
        }
        c.save();c.globalCompositeOperation='lighter'
        for(let i=0;i<47;i++){
          const x=w*((i*.347+.02*goal)%1)
          const y=h*((i*.231+1-.052*goal)%1)
          const radius=k*(1.5+i%6)
          c.globalAlpha=(.18+.16*Math.sin(i+5*goal))*(Math.abs(x-w/2)<w*.14?.25:1)
          c.fillStyle=i%3?'#ffed92':'#ffddb9'
          c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fill()
        }
        c.restore()
      }
    }
    if(goal&&goal<.62&&contact){
      const {x,y}=project(contact)
      const progress=clamp((goal-.056)/.52,0,1),radius=Math.min(w,h)
      c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
      for(let i=0;i<34;i++){
        c.rotate(2.39996)
        const size=radius*(.092+(.32+i%4*.09)*progress)
        c.globalAlpha=Math.sin(progress*Math.PI)*.71
        c.fillStyle=['#ffb92a','#fffce9','#58ecb7'][i%3]
        c.beginPath();c.moveTo(size,0)
        c.lineTo(size*(1.13+i%5*.13),-k*(2+i%3));c.lineTo(size*1.08,k)
        c.closePath();c.fill()
      }
      c.restore()
    }
    if(goal>=.86&&goal<3.48&&contact){
      c.save()
      for(let i=0;i<48;i++){
        const t=(goal-.86)*.61-(i%11)*.046
        if(t<0||t>1)continue
        const side=i%2?-1:1
        const x=w*(.5+side*(.22+.26*(i*.383%1)+.05*Math.sin(7*t+i)))
        c.fillStyle=['#f7be1a','#ff6046','#4afdc4','#fff7b7'][i%4]
        c.globalAlpha=Math.min(1,5*(1-t))
        c.save();c.translate(x,h*(1.1*t-.04));c.rotate(i+t*9)
        c.fillRect(-4*k,0,10*k,5*k*Math.cos(i+11*t));c.restore()
      }
      c.restore()
    }
    if(!speech)return
    const visible=(goal>0&&goal<.69)||m.penaltyActive?[]:crowd.map((v,i)=>({...project(v),i}))
      .filter(o=>crowd[o.i][0]*speech.x>0&&o.x>35&&o.x<w-35&&o.y>33&&o.y<h*.84)
    const near=visible.sort((a,b)=>Math.abs(crowd[a.i][0]-speech.x)-Math.abs(crowd[b.i][0]-speech.x))[0]
    const at=prior===speech?visible.find(o=>o.i===fan)??near:near
    fan=at?.i??-1
    prior=speech
    const spot=!goal&&(m.penaltyActive||m.shootout)
    const offset=spot||!at||at.x<0||at.x>w||at.y<20||at.y>h
    const label=offset?'Public  ·  '+speech.text:speech.text
    const size=clamp(h*.023,14,22)
    c.save();c.font='700 '+size+'px "Barlow Condensed",sans-serif'
    const width=c.measureText(label).width+23,height=size*1.65
    let x=offset?(goal&&w>550?w*.24:w*.5):clamp(at!.x,width*.5+8,w-width*.5-8)
    let y=offset?(goal&&w<=550?h*.2:h*.29):Math.max(height+10,at!.y-14)
    if(y<78+height&&(w<=h||x<235||x>w-230))y=82+height
    if(spot){
      const bar=project([Math.sign(b.x)*m.pitch.halfLength,m.crossbar,0])
      const anchor=penaltyCaption(w,h,bar.y,width,height)
      x=anchor.x
      y=anchor.y
    }
    c.translate(x,y);c.rotate(-.045)
    c.fillStyle='#fff1b9';c.strokeStyle='#102e2c';c.lineWidth=2
    c.beginPath();c.roundRect(-width/2,-height,width,height,8);c.stroke();c.fill()
    if(!offset){
      c.beginPath();c.moveTo(-8,-1);c.lineTo(clamp(at!.x-x,-width*.43,width*.43),11);c.lineTo(6,-1)
      c.stroke();c.fill()
    }
    c.fillStyle='#0c3933';c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,-height/2)
    c.restore()
  }
}
