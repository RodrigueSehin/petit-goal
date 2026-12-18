import type {Match,Player} from './match.ts'

type Point={x:number,z:number}
type Ball=Match['ball']
type Target=Point & {fx:number,fz:number}
export type Method='foot'|'hands'
export type Pickup={
  method:Method, arrival:number, duration:number, landing:Point, stop:Target, target:Target, start:Target,
  outward:Point[], home:Point[], roll:number
}

const d=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const fade=(x:number)=>clamp(x)**2*(3-2*clamp(x))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const turn=(a:number,b:number,t:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*fade(t)
const bearing=(a:Point,b:Point)=>Math.atan2(b.x-a.x,b.z-a.z)
const angle=(a:Target)=>Math.atan2(a.fx,a.fz)
const length=(path:Point[])=>path.reduce((n,q,i)=>i?n+d(path[i-1],q):0,0)

// Le couloir de la ligne de but doit contourner le poteau, même lorsque le
// gardien part du centre de sa cage.
function route(m:Match,a:Point,b:Point){
  const {halfLength:X,goalHalfWidth:W}=m.pitch
  const near=Math.abs(a.x)>Math.abs(b.x)?a:b
  const far=near===a?b:a
  const post={x:Math.sign(near.x)*(X-.55),z:Math.sign(near.z)*(W+.54)}
  return Math.abs(near.x)>X-.38 && far.z*Math.sign(near.z)<W+.4?[a,post,b]:[a,b]
}
function walk(path:Point[],t:number){
  const u=clamp(t)
  // Vitesse de croisière entre les deux rampes. Freinage sur le dernier quart.
  let left=length(path)*(u<.12?u*u/.24:u>.76?.82-(1-u)**2/.48:u-.06)/.82
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],span=d(a,b)
    if(left<=span||i===path.length-1){
      const k=clamp(left/Math.max(.00001,span))
      return {x:mix(a.x,b.x,k),z:mix(a.z,b.z,k)}
    }
    left-=span
  }
  return path[0]
}

// La simulation appelle ce calcul une seule fois, avec le véritable délai
// de l'enfant, y compris la variante où il dispose d'un ballon de réserve.
export function planPickup(m:Match,b:Ball,start:Player,childDuration:number,rail:Point):Pickup|null{
  // Figer les positions de reprise avant que Delivery ne rétablisse celles de sortie.
  const target={...m.players[m.restartPlayer]},pitch=m.pitch,goal=m.restartKind==='goalKick',line=m.restartKind==='throw'
  const {halfLength:X,halfWidth:Z,goalHalfWidth:W}=pitch
  const v=Math.hypot(b.vx,b.vz)
  if(m.stadium.fence||b.y>=1||Math.hypot(v,b.vy)>=6)return null
  // Projection freinée jusqu'à la voie du ramasseur, sans déplacer un ballon arrêté.
  const roll=Math.min(.72,v/(m.stadium.a*v+m.stadium.b),2*d(b,rail)/(v||1))
  const landing={x:b.x+b.vx*roll*.5,z:b.z+b.vz*roll*.5}
  for(const q of [b,landing]){
    const beyond=line?q.z*Math.sign(target.z)-Z:q.x*Math.sign(target.x)-X
    if(beyond<0||beyond>=2.5||q.z*target.z<0||Math.abs(q.z)>=Z+2.5||Math.abs(q.x)>=X+2.5)return null
    if(!line&&Math.abs(q.z)<W+.28)return null
  }
  const distance=d(landing,m.ball)
  if(distance>=4.5)return null
  const heading=d(start,landing)>.08?bearing(start,landing):angle(start)
  const fx=Math.sin(heading),fz=Math.cos(heading)
  // Le gardien accompagne du pied une balle qui roule encore au sol.
  // Une touche ou un ballon amorti se prennent à deux mains.
  const rolling=b.y<=pitch.radius+.04&&v>1.5
  const method=line||goal&&m.isKeeper(target.id)&&!rolling?'hands':'foot'
  const reach=method==='hands'?.46:.34
  const stop={x:landing.x-reach*fx,z:landing.z-reach*fz,fx,fz}
  const outward=route(m,start,stop),home=route(m,stop,target)
  // L'enfant peut suivre le jeu d'un petit pas, mais le joueur ne coupe
  // jamais son emplacement, même au cours du trajet retour.
  for(const path of [outward,home]){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z
      for(const c of m.attendants){
        const u=clamp(((c.x-a.x)*dx+(c.z-a.z)*dz)/(dx*dx+dz*dz||1))
        if(Math.hypot(a.x+u*dx-c.x,a.z+u*dz-c.z)<.99)return null
      }
    }
  }
  const out=length(outward),back=length(home)
  const estimate=.45+Math.max(distance*2,out+back)/4.5
  if(estimate>=Math.min(childDuration,2.6))return null
  // Employer le temps disponible pour marcher sur les petites distances.
  const pace=(n:number)=>n<2?1.72:4.5
  const a=Math.max(.24,out/pace(out)),h=Math.max(.32,back/pace(back))
  const duration=Math.min(Math.floor((Math.min(2.6,childDuration)-1e-6)*120)/120,
    Math.max(1.42,estimate,.45+a+h))
  if(duration<estimate)return null
  const arrival=(duration-.45)*a/(a+h)
  return {method,arrival,duration,landing,stop,target,start,outward,home,roll}
}

export function collect(m:Match,plan:Pickup,b:Ball,destination:Ball,t:number){
  const {start,target,outward,home,landing,stop,arrival,duration,method}=plan
  const p=m.players[m.restartPlayer],r=m.retrieval!
  const age=t-arrival,left=duration-t,homeTime=duration-arrival-.45
  const returning=clamp((age-.45)/homeTime)
  const here=age<0?walk(outward,t/arrival):walk(home,returning)
  const heading=angle(stop),back=d(stop,target)<.3?angle(target):bearing(stop,target)
  let yaw=turn(angle(start),heading,t/Math.min(.22,arrival))
  yaw=turn(yaw,back,(age-.245)/.32)
  yaw=turn(yaw,angle(target),1-left/Math.min(.32,homeTime*.7))
  p.vx=(here.x-p.x)*120;p.vz=(here.z-p.z)*120
  Object.assign(p,here,{fx:Math.sin(yaw),fz:Math.cos(yaw)})
  const foot=method==='foot',line=m.restartKind==='throw'
  const pick=fade((age+.035)/.21),rise=fade((age-.185)/.265)
  const place=fade(1-left/Math.min(.32,homeTime*.78))
  const release=line?0:fade(1-left/.1)
  r.catch=pick*(1-release)
  r.flight=returning
  r.bend=foot?.14*pick*(1-rise):pick*(1-rise)+(!line?place*(1-release):0)
  const y=m.pitch.radius
  if(age<=.185){
    const roll=clamp(t/Math.max(.001,Math.min(arrival,plan.roll)))
    const u=1-(1-roll)**2
    return {x:mix(b.x,landing.x,u),z:mix(b.z,landing.z,u),y:mix(b.y,y,u)}
  }
  const tap=foot?.155*Math.sin(2*Math.PI*returning)**2:0
  const ahead=foot?.34+tap:.46-.075*rise
  const x=p.x+ahead*p.fx,z=p.z+ahead*p.fz
  const lift=foot?y:mix(y,1.15,rise)
  // Rejoindre exactement la première pose de throwPose(0,0,0).
  const depth=.46*Math.sin(.69)
  const end=line?{x:target.x+depth*target.fx,z:target.z+depth*target.fz,y:1.71+.435*Math.cos(.69)}:destination
  return {x:mix(x,end.x,place),z:mix(z,end.z,place),y:mix(lift,end.y,place)}
}
