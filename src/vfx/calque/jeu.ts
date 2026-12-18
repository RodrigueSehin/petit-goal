// Famille « jeu » sur le calque 2D : repères de passe et de combo,
// visée de touche, craie d'entraînement, poussière et étincelles.
import { club } from '../../squads'
import { prints } from '../../sole.ts'
import { clamp,type Layer,type Point } from './calque.ts'

type Particle={at:Point,dx:number,dy:number,t:number,bright:boolean}
export function createJeu(){
  const tracks:{x:number,z:number,yaw:number,age:number}[]=[]
  const pace=new Float32Array(8)
  let dust:Particle[]=[]
  return {
    reset(){tracks.length=0;dust=[]},
    /** Anneau du receveur, flèche de une-deux, rayons du combo d'équipe, visée de touche, craie. */
    reperes(l:Layer){
      const {c,project,m,time,goal,w,h,k,lesson,partner}=l
      const b=m.ball,p=m.players[m.active]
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
    },
    /** Poussière des appuis, traces dans le sable, étincelles de frappe, de tacle et de montant. */
    poussiere(l:Layer){
      const {c,project,m,dt,goal,k,rigs}=l
      const b=m.ball
      if(goal)return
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
    }
  }
}
