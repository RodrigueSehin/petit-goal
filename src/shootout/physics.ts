import type {Pitch,Side} from '../match.ts'

export type PenaltyShot = {
  u:number;v:number;power:number;type:'placed'|'power'|'chip';delayAfterWhistle:number
}
export type Dive = {u:number;v:number;tick?:number;feint?:boolean;line?:number}
type Vec={x:number;y:number;z:number}
type Ball=Vec&{vx:number;vy:number;vz:number}
type Random=()=>number
export const ENTRY=300, RUNUP=72
export const BALL_RADIUS=.11
const STEP=1/120,G=9.81,R=BALL_RADIUS
const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x))
const finite=(x:number,fallback=0)=>Number.isFinite(x)?x:fallback
const ramp=(t:number)=>clamp(t)**2*(3-2*clamp(t))
const vec=(x=0,y=0,z=0)=>({x,y,z})
const mix=(a:number,b:number,f:number)=>a+(b-a)*f
const between=(a:Vec,b:Vec,u:number)=>vec(mix(a.x,b.x,u),mix(a.y,b.y,u),mix(a.z,b.z,u))
const norm=Math.hypot
const distance=(a:Vec,b:Vec)=>norm(a.x-b.x,a.y-b.y,a.z-b.z)
const gaussian=(rng:Random)=>Math.sqrt(-2*Math.log(1-rng()))*Math.cos(2*Math.PI*rng())
type Hand='left'|'right'
export type Impact=Vec&{tick:number;kind:'catch'|'parry'|'tip'|'brush';hand:Hand;part:Hand|'arm'|'body'|'legs'}
export type Spot={
  team:Side;player:number;keeper:number;tick:number;strike:number;shot:PenaltyShot;dive:Dive|null
  entry?:number; ready?:PenaltyShot; skipped?:boolean; human?:boolean; choice?:Dive; line:number;feint:boolean;feintTick?:number;cue:number;left:Vec;right:Vec;contact:Impact|null
  result:null|'goal'|'save'|'miss';post:number
  spin:number;committed:boolean;fake:boolean
}
export function newSpot(team:Side,player:number,keeper:number):Spot{
  return {team,player,keeper,tick:0,strike:-1,shot:{u:0,v:.5,power:0,type:'placed',delayAfterWhistle:0},
    dive:null,line:0,feint:false,cue:0,left:vec(),right:vec(),contact:null,
    result:null,post:-1,spin:0,committed:false,fake:false}
}

export function cleanShot(s:PenaltyShot):PenaltyShot{
  return {
    u:clamp(finite(s.u),-1.15,1.15),v:clamp(finite(s.v,.5),0,1.15),
    power:clamp(finite(s.power)),type:s.type==='chip'||s.type==='power'?s.type:'placed',
    delayAfterWhistle:clamp(finite(s.delayAfterWhistle),0,6)
  }
}
export function cleanDive(d:Dive,tick:number):Dive{
  const dir=(x:number)=>Math.round(clamp(finite(x),-1,1))
  return {u:dir(d.u),v:dir(d.v),tick:clamp(Math.round(finite(d.tick??tick,tick)),Math.max(0,tick-60),tick)}
}
export function dispersion(s:PenaltyShot,calm=.8,feint=false){
  const over=Math.max(0,(s.power-.75)*4)
  return (.068+(1-calm)*.05+.355*over**2)*(s.type==='power'?2:1)*(s.delayAfterWhistle<.3?1.5:1)*(feint?1.12:1)
}
export function trajectory(s:PenaltyShot,pitch:Pitch,calm:number,rng:Random,feint=false){
  const {goalHalfWidth:w,crossbar:h,halfLength,spot}=pitch
  const sigma=dispersion(s,calm,feint)
  const dz=gaussian(rng)*sigma,dy=(gaussian(rng)+(s.power>.85?.6:0))*sigma
  // Un joueur qui vise délibérément au-delà du cadre ne sera pas sauvé par la dispersion.
  const z=Math.abs(s.u)>1?Math.sign(s.u)*(Math.abs(s.u)*w+R+.05+Math.abs(dz)):s.u*w+dz
  const y=s.v>1?s.v*h+R+.05+Math.abs(dy):Math.max(R,s.v*h+dy)
  const speed=s.type==='chip'?9+2*s.power:12+16*s.power+(s.type==='power'?3:0)
  const dx=halfLength-spot, rise=y-R
  const spin=s.type==='placed'?-s.u*1.8:0
  // Vitesse imposée et trajectoire basse. Résoudre |v0|² = vitesse²,
  // en tenant compte de la pesanteur et de la courbure latérale.
  const l2=dx*dx+z*z+rise*rise, b=speed*speed-G*rise+spin*z
  const t=Math.sqrt(2*l2/(b+Math.sqrt(Math.max(0,b*b-(G*G+spin*spin)*l2))))
  return {y,z,dy,dz,t,speed,spin,vx:dx/t,vy:rise/t+.5*G*t,vz:z/t-.5*spin*t}
}

const lane=(u:number)=>Math.abs(u)<1/3?0:Math.sign(u)
const level=(v:number)=>lane(2*v-1)
export function autoShot(difficulty:number,calm:number,rng:Random,last?:PenaltyShot):PenaltyShot{
  const coin=rng()
  let u=coin<.32?-1:coin<.61?0:1
  const v=rng()<.25?.669+rng()*.331:.065+rng()*.58
  if(difficulty===2&&last&&lane(last.u)===u&&level(last.v)===level(v))
    u=u?-u:rng()<.5?-1:1
  return {u:u?u*(.385+rng()*.615):rng()*.64-.32,v,
    type:'placed',power:clamp(.65+.12*(1.8-calm)*gaussian(rng)),delayAfterWhistle:1.2+rng()*1.2}
}
export function autoDive(rng:Random,read:number,shot:PenaltyShot,when:number,history:PenaltyShot[]=[]):Dive{
  const notes=history.filter(s=>s.type==='chip')
  const bias=history.reduce((sum,s)=>sum+lane(s.u),0)
  const center=.065+(notes.length?.18:0)
  const left=.527*(1-center)+(Math.abs(bias)>=2?-.15*Math.sign(bias):0)
  const side=rng(),seen=rng()<read
  return {u:seen?lane(shot.u):side<left?-1:side<left+center?0:1,
    v:seen?level(shot.v):Math.sign(Math.round((rng()-.5)*1.46)),tick:when+Math.floor(rng()*31)-18}
}

// Le repère est celui de l'écran. Les coordonnées renvoyées sont mondiales.
// Les bras conduisent le mouvement, les jambes suivent et glissent à la réception.
// Le gardien prépare son appui dès la frappe. Pendant les 18 premiers pas,
// raccourcir l'extension restante sans jamais déplacer le corps avant le choix.
export function diveTime(s:Spot,tick=s.tick){
  const start=s.dive?.tick??tick
  const t=Math.max(0,(tick-start)*STEP)
  if(!s.human||start<=s.strike||start>s.strike+18)return t
  return t+(start-s.strike)*STEP*ramp(t/(.29-(start-s.strike)*STEP))
}
export function keeperAt(s:Spot,pitch:Pitch,tick=s.tick){
  const sign=s.team?-1:1,d=s.dive
  const t=diveTime(s,tick)
  const w=pitch.goalHalfWidth,range=.78*w
  const u=d?.u??0,v=d?.v??0
  const push=ramp(t/(s.human?.075:.1)),extend=s.human?ramp((t-.075)/.21):ramp((t-.1)/.25)
  const fall=ramp((t-.35)/.35),rise=ramp((t-.78)/.8)
  const reach=(.14*push+.86*extend)*(1-rise)
  const drift=.43*ramp((t-.53)/.36)
  const z=s.line*sign
  const x=pitch.halfLength-.34
  const world=(forward:number,y:number,dz:number)=>vec((x-forward)*sign,y,(z+dz)*sign)
  const slide=u*drift
  const arm=Math.max(.16,range-.22)
  const low=Math.max(0,-v),high=Math.max(0,v)
  const drive=u*reach*(s.human?w*(.81-.037*high):arm*(1-.30*high-.105*low))
  const down=Math.abs(u)*fall*(1-rise)
  const hipY=.89-.085*(push-extend)+(.21*high-.13*low+.02*Math.abs(u))*reach*(1-fall)-.58*down
  const hip=world(0,hipY,(s.human?.55:.48)*drive+slide)
  const neck=world(.02,hipY+.49-(.28*Math.abs(u)+low*.21)*reach-.14*down,.72*drive+slide)
  const foot=world(-.07,.27+.71*Math.abs(u)*reach*(1-fall),.13*drive+slide)
  if(s.human&&!u&&low){
    foot.y-=.14*reach
    foot.z+=sign*reach*clamp(s.shot.u*w,-.44,.44)
  }
  let handY=mix(1.04,1.28+v*(s.human?.46:.70),reach)
  handY=mix(handY,.22,down)
  const correction=(tick-s.strike)*STEP
  if(s.human&&s.strike>=0){
    const target=s.shot.v*pitch.crossbar
    handY+=clamp(target-handY,-.42,.42)*ramp((correction-.17)/.095)*(1-fall)
  }else if(correction>.245&&s.strike>=0&&!s.contact){
    const target=clamp(s.shot.v*pitch.crossbar,.73,pitch.crossbar)
    handY+=clamp(target-handY,-.42,.42)*ramp((correction-.245)/.065)*(1-fall)
  }
  const catchCenter=!u&&s.shot.type==='chip'&&s.strike>=0?ramp(((tick-s.strike)*STEP-.29)/.28):0
  const flex=catchCenter*clamp((s.shot.v-.46)*1.5,-.8,.64)
  function palm(side:number){
    const close=s.human&&!u&&s.shot.type!=='chip'?1:1-Math.max(catchCenter,reach*(1-Math.abs(u)))
    const since=tick-(s.entry??0)-(s.feintTick??0)
    const raise=s.feint&&since>=0&&since<60?.38*Math.sin(Math.PI*since/60):0
    return world(.18,Math.max(.13,handY+reach*u*side*.167+flex+raise),drive+slide+side*(.105+.152*close))
  }
  return {left:palm(-1),right:palm(1),hip,neck,foot}
}

function nearest(p:Vec,a:Vec,b:Vec){
  const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z
  const t=((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/(x*x+y*y+z*z||1)
  return between(a,b,clamp(t))
}
function rebound(b:Ball,center:Vec,radius:number,restitution:number){
  const m=Math.max(.0001,distance(b,center))
  const nx=(b.x-center.x)/m,ny=(b.y-center.y)/m,nz=(b.z-center.z)/m
  const v=b.vx*nx+b.vy*ny+b.vz*nz
  if(v<0){
    b.vx=(b.vx-2*v*nx)*restitution
    b.vy=(b.vy-2*v*ny)*restitution
    b.vz=(b.vz-2*v*nz)*restitution
  }
  b.x=center.x+nx*(radius+.0001)
  b.y=center.y+ny*(radius+.0001)
  b.z=center.z+nz*(radius+.0001)
}

// Balayage dans le repère mobile du membre. Le point de la capsule
// le plus proche est recalculé au passage, y compris sur un bras en rotation.
function sweep(a:Vec,b:Vec,from:Vec,to:Vec,endFrom=from,endTo=to){
  const start=nearest(a,from,endFrom),end=nearest(b,to,endTo)
  const x=a.x-start.x,y=a.y-start.y,z=a.z-start.z
  const dx=b.x-end.x-x,dy=b.y-end.y-y,dz=b.z-end.z-z
  const t=clamp(-(x*dx+y*dy+z*dz)/(dx*dx+dy*dy+dz*dz||1))
  const p=between(a,b,t)
  const center=nearest(p,between(from,to,t),between(endFrom,endTo,t))
  return {p,center,gap:distance(p,center)}
}
type Pose=ReturnType<typeof keeperAt>
function collide(s:Spot,pitch:Pitch,b:Ball,pose:Pose,before:Vec,old:Pose){
  const {neck,hip,foot,left,right}=pose
  const l=distance(b,left),r=distance(b,right)
  const hand=l<=r?'left':'right'
  const arms=[left,right].map(glove=>nearest(b,between(neck,glove,.32),glove))
  const arm=distance(b,arms[0])<=distance(b,arms[1])?arms[0]:arms[1]
  const body=nearest(b,neck,hip),legs=nearest(b,hip,foot)
  const correct=s.human&&s.dive&&s.dive.u===lane(s.shot.u)
  const glove=.21+(correct?1.72*R:0)
  let hit=Math.min(l,r)<=glove
  const chest=distance(b,body)<=.32
  let part:Impact['part']|null=hit?hand:distance(b,arm)<=.20?'arm':chest?'body':distance(b,legs)<=.25?'legs':null
  let center=hit?pose[hand]:part==='arm'?arm:part==='body'?body:legs
  if(!part){
    for(const key of ['left','right'] as const){
      const palm=sweep(before,b,old[key],pose[key])
      const line=sweep(before,b,old.neck,neck,old[key],pose[key])
      hit=palm.gap<=glove
      if(!hit&&line.gap>(s.human?.2:R))continue
      const mark=hit?palm:line
      Object.assign(b,mark.p)
      part=hit?key:'arm';center=mark.center
      break
    }
    if(!part)return
  }
  const radius=hit?glove:part==='arm'?.20:part==='body'?.32:.25
  const speed=norm(b.vx,b.vy,b.vz),vx=b.vx
  const impact:Impact={x:b.x,y:b.y,z:b.z,hand,part,kind:'parry',tick:s.tick}
  s.contact=impact
  s.spin=0
  const held=hit&&(Math.max(l,r)<.25||chest)||s.human&&(chest||hit&&!s.dive?.u&&Math.abs(b.z-s.line)<.32)
  if(speed<15&&held){
    impact.kind='catch'
    b.vx=b.vy=b.vz=0
    return
  }
  const glancing=Math.abs(b.x-center.x)/radius
  // Claquer uniquement si une rotation de 10° à 25° permet de franchir le
  // montant. Garder la norme et le sens du mouvement au lieu de téléporter la balle.
  if(hit&&glancing>.27&&glancing<.78){
    const depth=pitch.halfLength-Math.abs(b.x)
    const up=pitch.crossbar-b.y,side=pitch.goalHalfWidth-Math.abs(b.z)
    const outside=side<up,sign=outside?Math.sign(b.z):1
    const v=outside?b.vz*sign:b.vy
    const a=Math.atan2(v,Math.abs(vx)),min=Math.atan2((outside?side:up)+.31,depth)
    const angle=Math.max(10*Math.PI/180,min-a)
    if(depth>0&&angle<=25*Math.PI/180){
      impact.kind='tip'
      const speed=norm(vx,v)
      b.vx=Math.sign(vx)*speed*Math.cos(a+angle)
      if(outside)b.vz=sign*speed*Math.sin(a+angle)
      else b.vy=speed*Math.sin(a+angle)
      return
    }
  }
  if(glancing<.22){
    impact.kind='brush'
    b.vx*=.81
    b.vy+=.12*speed*Math.sign(b.y-center.y)
    b.vz+=.12*speed*Math.sign(b.z-center.z)
    return
  }
  rebound(b,center,radius,.42)
  if(b.vx*vx>0&&glancing>.42)b.vx*=-.52
  if(hit||part==='arm'){
    const past=keeperAt(s,pitch,s.tick-1)[hand]
    b.vy+=(pose[hand].y-past.y)/STEP
    b.vz+=(pose[hand].z-past.z)/STEP
  }
}

function frame(b:Ball,s:Spot,pitch:Pitch){
  const x=(s.team?-1:1)*pitch.halfLength
  const radius=R+(pitch.goalHalfWidth>1.25?.053:pitch.goalHalfWidth>1?.039:.0325)
  if(Math.abs(x-b.x)>radius)return
  const dz=Math.abs(b.z)-pitch.goalHalfWidth,dy=b.y-pitch.crossbar
  const center=Math.abs(dz)<Math.abs(dy)
    ?vec(x,Math.min(pitch.crossbar,b.y),Math.sign(b.z)*pitch.goalHalfWidth)
    :vec(x,pitch.crossbar,clamp(b.z,-pitch.goalHalfWidth,pitch.goalHalfWidth))
  if(distance(b,center)>radius)return
  rebound(b,center,radius,.8)
  s.post=s.tick
  s.spin=0
}

// Un pas de 1/120 s, trois sous-pas pour garder les montants et les gants
// plus épais que le déplacement maximal du ballon à 31 m/s.
export function fly(s:Spot,pitch:Pitch,b:Ball,guard=true){
  const sign=s.team?-1:1,X=pitch.halfLength
  const pose=keeperAt(s,pitch)
  s.left=pose.left;s.right=pose.right
  const dt=STEP/3
  for(let i=0;i<3;i++){
    if(s.contact?.kind==='catch'){
      const mid=between(pose.left,pose.right,.5)
      Object.assign(b,mid)
      return 'save'
    }
    const before=vec(b.x,b.y,b.z)
    b.x+=dt*b.vx
    b.z+=dt*(b.vz+.5*s.spin*dt)
    b.y+=dt*(b.vy-.5*G*dt)
    b.vy-=G*dt
    b.vz+=s.spin*dt
    if(b.y<=R){
      b.y=R
      b.vy=b.vy<-.9?-.48*b.vy:0
      b.vx*=.992;b.vz*=.992
    }
    if(!s.result){
      if(guard&&!s.contact&&Math.abs(b.x*sign-X)<1.05){
        const at=s.tick-1+i/3
        collide(s,pitch,b,i===2?pose:keeperAt(s,pitch,at+1/3),before,keeperAt(s,pitch,at))
        // Conserver la position de rencontre jusqu’au prochain pas. Les trois
        // sous-pas ne doivent pas doubler le glissement visible du gant.
        const mark=s.contact as Impact|null
        if(mark){
          b.x=mark.x;b.y=mark.y;b.z=mark.z
          return mark.kind==='catch'?'save':null
        }
      }
      frame(b,s,pitch)
      if(b.x*sign>=X+R){
        if(Math.abs(b.z)<pitch.goalHalfWidth&&b.y<pitch.crossbar)return 'goal'
        return s.contact?'save':'miss'
      }
      if(((s.contact||s.post>=0)&&b.vx*sign<0&&b.x*sign<X-1.3)||s.tick-s.strike>=180)
        return s.contact?'save':'miss'
    }else if(s.result==='goal'){
      if(b.x*sign>X+.65){b.x=sign*(X+.65);b.vx=-.18*b.vx}
      if(b.x*sign<X+.1){b.x=sign*(X+.1);b.vx=0}
      if(Math.abs(b.z)>pitch.goalHalfWidth-R){
        b.z=Math.sign(b.z)*(pitch.goalHalfWidth-R);b.vz*=-.22
      }
      if(b.y>pitch.crossbar-R){b.y=pitch.crossbar-R;b.vy*=-.22}
    }
  }
  return null
}
