// Le mouvement hors du terrain suit la même horloge que les relances (120 Hz).
// Seuls la simulation de l'hôte et le rendu lisent ces personnages, jamais les collisions.
import {planPickup,collect,type Method,type Pickup} from './pickup.ts'
import type {Match, Pitch, Player} from './match.ts'

type Point={x:number,z:number}
type Sphere=Point & {y:number}
type Position=Point & {fx:number,fz:number}
export const phases=['idle','run','pickup','throw','return'] as const
export type Attendant=Position & {
  id:number,phase:typeof phases[number],home:number,place:number,
  speed:number,bend:number,raise:number,stride:number
}
export type Retrieval={
  child:number,server:number,elapsed:number,duration:number,spare:boolean,skipped:boolean,
  catch:number,flight:number,original:Sphere|null,
  self:boolean,method:Method|null,childDuration:number,bend:number
}
const step=1/120
const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x))
const smooth=(x:number)=>clamp(x)**2*(3-2*clamp(x))
const lerp=(a:number,b:number,u:number)=>a+(b-a)*u
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
const margin=1.35
const runOff=(p:Pitch)=>p.goalHalfWidth>1.25?3.52:1.75
const norm=(u:number,length:number)=>(u%length+length)%length
function loop(p:Pitch){return 4*(p.halfLength+p.halfWidth+margin+runOff(p))}
function delta(p:Pitch,to:number,from:number){
  const n=loop(p)
  return norm(to-from+n/2,n)-n/2
}
// Abscisse sur les quatre bords, en partant du coin opposé à gauche.
// Un départ derrière le filet ne coupe jamais en diagonale à travers le jeu.
function border(p:Pitch,s:number){
  const a=p.halfLength+runOff(p),b=p.halfWidth+margin
  s=norm(s,loop(p))
  if(s<2*a)return {x:s-a,z:-b,fx:0,fz:1}
  s-=2*a
  if(s<2*b)return {x:a,z:s-b,fx:-1,fz:0}
  s-=2*b
  if(s<2*a)return {x:a-s,z:b,fx:0,fz:-1}
  return {x:-a,z:b-(s-2*a),fx:1,fz:0}
}
function locate(p:Pitch,pt:Point){
  const a=p.halfLength+runOff(p),b=p.halfWidth+margin
  if(Math.abs(pt.z)-b>Math.abs(pt.x)-a)
    return pt.z<0?a+pt.x:3*a+2*b-pt.x
  return pt.x>0?2*a+b+pt.z:4*a+3*b-pt.z
}
function face(p:Position,other:Point){
  const d=dist(p,other)
  if(d>.001){p.fx=(other.x-p.x)/d;p.fz=(other.z-p.z)/d}
}
export function attendants(p:Pitch):Attendant[]{
  const a=p.halfLength+runOff(p),b=p.halfWidth+margin
  return [.5*a,1.5*a,2*a+b,2.5*a+2*b,3.5*a+2*b,4*a+3*b].map((s,id)=>({
    id,home:s,place:s,...border(p,s),phase:'idle',speed:0,bend:0,raise:0,stride:0
  }))
}
function run(p:Pitch,c:Attendant,at:number){
  const previous={x:c.x,z:c.z}
  const d=Math.abs(delta(p,at,c.place))
  const next=border(p,at)
  c.x=next.x;c.z=next.z;c.place=at
  c.speed=d/step
  c.stride=norm(c.stride+d*3.76,Math.PI*2)
  if(d>1e-6){
    const span=dist(c,previous)
    c.fx=(c.x-previous.x)/span;c.fz=(c.z-previous.z)/span
  }
}
export function returnHome(m:Match){
  for(const c of m.attendants){
    if(c.phase!=='return')continue
    c.bend=Math.max(0,c.bend-5*step);c.raise=Math.max(0,c.raise-5*step)
    const d=delta(m.pitch,c.home,c.place)
    const speed=Math.min(4.5,c.speed+22*step,Math.sqrt(28*Math.abs(d)))
    if(Math.abs(d)<=speed*step+.0001){
      Object.assign(c,border(m.pitch,c.home),{speed:0,phase:'idle',place:c.home,raise:0,bend:0})
    }else run(m.pitch,c,c.place+Math.sign(d)*speed*step)
  }
}

export function origins(m:Match){
  return {ball:{...m.ball},players:m.players.map(p=>({...p}))}
}

function settle(p:Player,start:Position,end:Position,t:number){
  const x=lerp(start.x,end.x,t),z=lerp(start.z,end.z,t)
  p.vx=(x-p.x)/step;p.vz=(z-p.z)/step
  p.x=x;p.z=z
  if(t<.92 && dist(start,end)>.2)face(p,end)
  else {p.fx=end.fx;p.fz=end.fz}
}
function palm(c:Attendant,y:number){
  return {x:c.x+.36*c.fx,y,z:c.z+.36*c.fz}
}
function between(a:Sphere,b:Sphere,t:number,arc:number){
  return {x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)+4*arc*t*(1-t),z:lerp(a.z,b.z,t)}
}

export class Delivery {
  readonly view:Retrieval
  private from:ReturnType<typeof origins>
  private end:ReturnType<typeof origins>
  private start:number
  private path:number
  private pickup:Sphere
  private durationRun:number
  private release:number
  private destination:Sphere
  private self:Pickup|null
  private quick?:{time:number,from:ReturnType<typeof origins>,progress:number}
  constructor(m:Match,from:ReturnType<typeof origins>){
    const {pitch,attendants,ball}=m
    const b=from.ball, to=m.players[m.restartPlayer]
    this.from=from
    this.end=origins(m)
    const closest=attendants.slice().sort((a,c)=>dist(a,b)-dist(c,b))[0]
    const landing=locate(pitch,b)
    this.start=closest.place
    // Le ballon continue de rouler après le franchissement de la ligne.
    // Une déviation sur la bordure rapproche les ballons très éloignés.
    const aim=delta(pitch,landing,this.start)
    this.path=clamp(aim,-9.2,9.2)
    const catchAt=border(pitch,this.start+this.path)
    this.pickup={x:catchAt.x+.36*catchAt.fx,y:pitch.radius,z:catchAt.z+.36*catchAt.fz}
    const far=b.y>3.3 || Math.hypot(b.vx,b.vz)>18 || Math.abs(aim)>12.5
    const server=far?attendants.filter(c=>c!==closest).sort((a,c)=>dist(a,to)-dist(c,to))[0]:closest
    this.destination=m.restartKind==='throw'?{x:to.x,y:1.35,z:to.z+to.fz*.47}:{...ball}
    this.durationRun=clamp(Math.abs(this.path)/7+.17,.36,1.46)
    if(far)this.durationRun=Math.min(1.24,this.durationRun)
    this.release=far?.69:this.durationRun+.61
    const flight=clamp(dist(far?server:catchAt,to)/14,.44,.72)
    const duration=clamp(this.release+flight+.19,1.55,2.98)
    // Le pivot se déroule dans le temps de la remise d’origine, sans modifier le pas de reprise.
    if(m.restartKind==='throw')this.release-=.09
    const rail=border(pitch,landing)
    this.self=planPickup(m,b,from.players[to.id],duration,{x:rail.x+.36*rail.fx,z:rail.z+.36*rail.fz})
    const self=!!this.self
    this.view={child:closest.id,server:self?closest.id:server.id,elapsed:0,duration:this.self?.duration??duration,
      spare:far&&!self,skipped:false,self,method:this.self?.method??null,childDuration:duration,bend:0,
      catch:0,flight:0,original:far&&!self?{...b}:null}
    closest.phase='run'
    closest.bend=closest.raise=0
    if(far&&!self){
      server.phase='throw';server.speed=0;server.bend=0;server.raise=0
      face(server,to)
    }
    // Remettre les poses d'entrée. Le jeu n'affiche les places de reprise
    // qu'après y avoir conduit chaque personnage par une course continue.
    for(const p of m.players){
      const {x,z,vx,vz,fx,fz}=from.players[p.id]
      Object.assign(p,{x,z,vx,vz,fx,fz})
    }
    Object.assign(ball,b)
  }

  tick(m:Match,skip:boolean){
    const v=this.view,c=m.attendants[v.child],server=m.attendants[v.server]
    if(skip && !this.quick){
      v.skipped=true
      this.quick={time:v.elapsed,from:origins(m),progress:v.catch}
      v.duration=Math.min(v.duration,v.elapsed+.34)
    }
    v.elapsed=Math.min(v.duration,v.elapsed+step)
    const t=v.elapsed
    const u=this.quick?smooth((t-this.quick.time)/(v.duration-this.quick.time)):smooth(t/(v.duration-(m.restartKind==='throw'?.75:.37)))
    for(const p of m.players){
      if(this.self&&!this.quick&&p.id===m.restartPlayer)continue
      const source=(this.quick?.from??this.from).players[p.id]
      settle(p,source,this.end.players[p.id],u)
    }
    const receiver=this.end.players[m.restartPlayer]
    const previous={...m.ball}
    let pos:Sphere
    if(this.quick){
      v.flight=u
      v.bend*=1-u
      v.catch=lerp(this.quick.progress,1,smooth((u-.55)/.45))
      pos=between(this.quick.from.ball,this.destination,u,.32)
    }else if(this.self){
      pos=collect(m,this.self,this.from.ball,this.end.ball,t)
      const stepAside=.16*Math.sin(Math.PI*clamp(t/v.duration))**2
      run(m.pitch,c,this.start+(this.path>=0?1:-1)*stepAside)
      face(c,pos)
    }else{
      const progress=clamp(t/this.durationRun)
      // Accélération sur 14 % du parcours, freinage sur 22 %, allure stable entre les deux.
      const course=(progress<.14?progress**2/.28:progress>.78?.82-(1-progress)**2/.44:progress-.07)/.82
      run(m.pitch,c,this.start+this.path*course)
      if(t>=this.durationRun){
        c.phase='pickup'
        const age=t-this.durationRun
        c.bend=smooth(age/.23)*(v.spare?1:1-smooth((age-.28)/.26))
        c.raise=smooth((age-.24)/(m.restartKind==='throw'?.28:.37))
        face(c,this.pickup)
        if(age>=.28 && !v.spare){
          c.phase='throw'
          const a=Math.atan2(c.fz,c.fx)
          const b=Math.atan2(receiver.z-c.z,receiver.x-c.x)
          const turn=a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*smooth((age-.28)/.27)
          c.fx=Math.cos(turn);c.fz=Math.sin(turn)
        }
      }
      if(v.spare)server.raise=smooth(t/this.release)
      const initial=this.from.ball
      const runTime=clamp(t/(this.durationRun+.09))
      const rolling=between(initial,this.pickup,1-(1-runTime)**2,.06)
      if(v.spare){
        // Le premier ballon reste visible pendant le départ du second.
        v.original=between(initial,this.pickup,runTime,.4)
      }
      const throwing=m.restartKind==='throw'
      const pivot=throwing?.34:.19
      const travel=clamp((t-this.release)/(v.duration-this.release-pivot))
      v.flight=travel
      v.catch=smooth((t-(v.duration-pivot-.39))/.28)
      if(throwing){
        // Se présenter face au ramasseur, réception à deux mains puis pivot vers le jeu.
        const p=m.players[m.restartPlayer], home=this.from.players[p.id]
        const source=Math.atan2(home.fz,home.fx), target=Math.atan2(receiver.fz,receiver.fx)
        const angle=Math.atan2(server.z-receiver.z,server.x-receiver.x)
        const turn=(a:number,b:number,k:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k
        const yaw=turn(turn(source,angle,smooth(t/this.release)),target,smooth((t-v.duration+pivot)/pivot))
        p.fx=Math.cos(yaw);p.fz=Math.sin(yaw)
        this.destination={x:p.x+.46*p.fx,y:1.22,z:p.z+.46*p.fz}
      }
      if(t>=this.release)pos=between(palm(server,1.24),this.destination,travel,(throwing?.16:.38)+.41*dist(server,receiver)/10)
      else if(v.spare)pos=palm(server,.82+.42*server.raise)
      else if(t<this.durationRun+.24)pos=rolling
      else pos=palm(server,.18+1.06*server.raise)
    }
    const ball=m.ball
    Object.assign(ball,pos,{vx:(pos.x-previous.x)/step,vy:(pos.y-previous.y)/step,vz:(pos.z-previous.z)/step})
    if(t<v.duration)return false
    for(const p of m.players)Object.assign(p,this.end.players[p.id])
    Object.assign(ball,this.end.ball)
    c.phase=server.phase='return'
    return true
  }
}
