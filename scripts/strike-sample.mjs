import {rig} from './rig-sample.mjs'
import {Vec3} from 'playcanvas'
import {Match} from '../src/match.ts'
import {Charge} from '../src/charge.ts'
import {stridePose} from '../src/stride.ts'
import {strikePose,displayContact} from '../src/strike.ts'

export function shots(rate=60,sync=true) {
 const stats=[]
 for(let n=0;n<90;n++){
    const m=new Match({rule:'timed',difficulty:1,control:'team',seed:n})
    m.training=true; m.trainingSpeed.fill(0);m.trainingSpeed[0]=1
    const r=rig(0),p=m.players[0],power=new Charge(),dt=1/rate
    let angle=Math.PI/2,run=0
    const direction=(n%9-4)*.065,move=n%3!==0,hold=n%2===0
    const start=Math.round((.18+(n%4)*.04)*rate)
    for(let i=0;i<rate*1.4;i++){
      const input={x:move?1:0,z:move?direction:0,shoot:i===start,shootHeld:hold&&i>=start,pass:false,swap:false,sprint:n%4===2}
      m.update(dt,power.apply(m,input,dt))
      const b=m.ball,turn=Math.atan2(p.fx,p.fz)-angle
      angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*16)
      r.entity.setLocalPosition(p.x,0,p.z);r.entity.setLocalEulerAngles(0,angle*180/Math.PI,0)
      const v=Math.hypot(p.vx,p.vz)
      run+=(Math.min(1,v/4.65)-run)*Math.min(1,dt*14)
      stridePose(r,p,turn,i*dt,dt,m.owner===0,undefined,m.owner===0?b:undefined,m.dribblePhase)
      strikePose(r,0,p.kick,power.value,m.boosted,run,b,dt,sync)
      if(!m.events.includes('kick'))continue
      const vBall=sync?displayContact(r,b,p.kick,dt)??b:b
      const center=new Vec3(vBall.x,Math.max(.2115,vBall.y),vBall.z)
      const dist=Math.min(...r.limbs.flatMap(l=>l.shin.points.map(v=>l.shin.getWorldTransform().transformPoint(v).distance(center))))
      stats.push({n,dist,gap:Math.max(0,dist-.2115),hold})
      break
    }
 }
 return stats
}
