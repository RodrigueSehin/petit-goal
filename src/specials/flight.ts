import type { Match,Player } from '../match.ts'
import type { Signature } from './catalog.ts'

const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))
const dt=1/120
// Durée sous traînée linéaire du moteur. La passe en cloche inverse
// cette équation pour arriver au point choisi malgré le freinage.
const airtime=(length:number,speed:number)=>clamp(-Math.log(Math.max(.1,1-.11*length/speed))/.11,.09,3.6)
type Point={x:number,z:number}
type Ball=Match['ball']
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
export type Flight={
  id:Signature['id'],x:number,z:number,speed:number,lift:number,
  time:number,bend:number,bounced:boolean,through:number,gravity:number,from:number
}
function flight(s:Signature,x:number,z:number,speed:number,time:number):Flight{
  return {id:s.id,x,z,speed,time,lift:s.lift,bend:s.bend,bounced:false,through:-1,gravity:0,from:0}
}

export function shotFlight(m:Match,p:Player,s:Signature,aim:number) {
  const dir=p.team?-1:1, b=m.ball, x=dir*(m.pitch.halfLength+.22), roof=m.crossbar-m.pitch.radius
  const keeper=m.players[p.team?2:5]
  const corner=(m.goalHalfWidth-m.pitch.radius)
  const outer=Math.sign(b.z||dir)
  let z=aim
  if(s.id==='top')z=-Math.sign(keeper?.z||-aim||1)*corner*.82+aim*.04
  if(s.id==='float')z=aim+Math.sign(aim)*corner*.145
  if(s.id==='cross')z=-Math.sign(p.fz||-aim||outer)*Math.max(corner*.3,Math.abs(aim))
  if(s.id==='spiral'&&Math.abs(b.z)>m.goalHalfWidth)z=-outer*(corner*.65+.18*Math.abs(aim))
  const d=dist(b,{x,z}),t=airtime(d,s.speed)
  const f=flight(s,x,z,s.speed,t)
  const reach=(y:number)=>(y-b.y)/t+4.905*(t+dt)
  const scale=clamp(d/9,.24,1.25)
  f.bend*=scale*Math.sign(z-b.z||1)
  switch(s.id){
    case 'skip':{
      const rebound=t*.82
      f.lift=(m.pitch.radius-b.y)/rebound+4.905*rebound
      break
    }
    case 'float': f.lift=reach(roof*.44); f.bend=s.bend; break
    case 'fall':{
      // Le lift tardif ferme la parabole dans les cinq derniers mètres.
      const tail=Math.min(t*.76,5/s.speed)
      f.from=t-tail
      f.gravity=2*s.lift/(tail*(tail+dt))
      f.lift=reach(roof*.69+s.lift)
      break
    }
    case 'top': f.lift=reach(roof*.89);break
    case 'cross': f.lift=reach(roof*.35);f.bend*=-.58;break
    case 'bike': f.lift=reach(roof*.25);break
    case 'spiral': f.lift=reach(roof*.47);break
    case 'spoon':
      // Petite cloche qui retombe derrière un gardien avancé.
      f.gravity=Math.max(0,8*(roof*.87-b.y*.55)/t**2-9.81)
      f.lift=reach(roof*.35)+f.gravity*(t+dt)*.5
      break
    case 'half':f.lift=reach(roof*.46);break
    case 'outside': f.lift=reach(roof*.7);break
  }
  return f
}

export function passFlight(m:Match,p:Player,s:Signature,mate:number){
  const dir=p.team?-1:1,b=m.ball,{halfLength:X,halfWidth:Z,radius}=m.pitch
  const friends=m.players.filter(q=>q.team===p.team&&q!==p&&!m.excluded(q.id))
  const rivals=m.players.filter(q=>q.team!==p.team&&!m.excluded(q.id))
  const front=(a:Player,b:Player)=>(a.x-b.x)*dir
  const free=(a:Player)=>Math.min(...rivals.map(r=>dist(a,r)))
  let q=m.players[mate]??friends[0]
  switch(s.id){
    case 'skid': q=friends.sort((a,b)=>free(b)-free(a))[0];break
    case 'chip': q=friends.sort((a,b)=>Math.abs(dist(a,p)-8)-Math.abs(dist(b,p)-8))[0];break
    case 'switch': q=friends.sort((a,b)=>Math.abs(b.z-p.z)-Math.abs(a.z-p.z))[0];break
    case 'arc': q=friends.sort((a,b)=>Math.abs(b.z)-Math.abs(a.z))[0];break
    case 'heel': q=friends.sort((a,b)=>(a.x-b.x)*p.fx+(a.z-b.z)*p.fz)[0];break
    case 'bowl': q=friends.sort((a,b)=>Math.abs(a.x)-Math.abs(b.x))[0];break
    case 'clear': q=friends.sort((a,b)=>front(b,a))[0];break
  }
  const ahead=(s.id==='stop'||s.id==='chip'||s.id==='arc')?.38:.12
  let x=clamp(q.x+q.vx*ahead,.7-X,X-.7),z=clamp(q.z+q.vz*ahead,.7-Z,Z-.7)
  if(s.id==='clear')x=dir*Math.max(2,Math.min(X-2,dir*x+1.8))
  if(s.id==='bowl')x=clamp(x,-4,4)
  const length=dist(b,{x,z})
  const time=s.id==='stop'?1.77:s.id==='chip'?1.21:s.id==='bowl'?1.59:airtime(length,s.speed)
  const speed=s.speed||length*.11/(1-Math.exp(-.11*time))
  const f=flight(s,x,z,speed,time)
  f.bend*=clamp(length/13,.22,1.4)*Math.sign(b.z-z||dir)
  f.lift=(.29-b.y)/time+4.905*(time+dt)
  if(s.id==='thread'){
    const near=rivals.sort((a,b)=>dist(a,p)-dist(b,p))[0]
    if(near&&dist(near,p)<3&&near.fx*p.fx+near.fz*p.fz<-.45){
      f.through=near.id
      f.x=near.x; f.z=near.z
    }
    f.lift=.1
  }
  if(s.id==='skid'){f.lift=-.3; f.speed=26}
  if(s.id==='clear'){f.bend=0;f.lift=(radius-b.y)/(time*.86)+4.905*time*.86}
  if(s.id==='rail'){
    // Réfléchir le point d'arrivée derrière la ligne pour construire
    // une incidence spéculaire. Le ballon garde sa cible au premier choc.
    f.z=2*Math.sign(b.z+z||1)*(Z-radius)-z
    f.time=airtime(dist(f,b),speed)
    f.lift=(.29-b.y)/f.time+4.905*(f.time+dt)
  }
  return {f,target:q.id,aim:{x,z}}
}

function offset(f:Flight,t:number){
  if(t<=0||t>=1)return 0
  if(f.id==='float')return f.bend*Math.sin(4*Math.PI*t)
  if(f.id==='spiral')return -f.bend*2.6*t*(1-t**3)
  return -4*f.bend*t*(1-t)
}
// Dérivée discrète de la courbe, corrigée de la traînée. Les collisions
// utilisent la position et la vitesse réelles à chaque pas de 1/120 s.
export function bendFlight(f:Flight,b:Ball,age:number){
  if(f.bend){
    const t=age/f.time,step=dt/f.time
    const current=offset(f,t-step)
    const delta=offset(f,t)-current
    const last=current-offset(f,t-2*step)
    b.vz+=(delta-last*(1-.11*dt))/dt
  }
  if(f.gravity&&age>=f.from)b.vy-=f.gravity*dt
}

export function bounceFlight(f:Flight,b:Ball,bounds:Match['pitch']){
  if(f.bounced)return
  if(f.id==='rail'&&Math.abs(b.z)>bounds.halfWidth-bounds.radius){
    b.z=2*Math.sign(b.z)*(bounds.halfWidth-bounds.radius)-b.z
    b.vz*=-.96
  }else if(b.y===bounds.radius){
    if(f.id==='skip'||f.id==='clear'){
      b.vx*=1.23;b.vz*=1.23
      b.vy=f.id==='skip'?2.9:2
    }else if(f.id==='stop'){b.vx*=.04;b.vz*=.04;b.vy=0}
    else return
  }else return
  f.bounced=true
}
