import {Vec3,Quat,type GraphNode} from 'playcanvas'
import type {Match,Player} from './match.ts'
import {BALL_RADIUS,diveTime,keeperAt,type Spot} from './shootout/physics.ts'
import {handOffset} from './throw.ts'
import {corpsDe} from './corps/index.ts'
import {noter} from './corps/gardien.ts'
import {LAND,RISE,recoverPosition} from './keeperRecovery.ts'

type Limb={leg:GraphNode,shin:GraphNode,upper:GraphNode,lower:GraphNode}
type Rig={entity:GraphNode,body:GraphNode,head:GraphNode,limbs:Limb[];grip?:(hand:number,w:number)=>void}
const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v))
const ramp=(t:number)=>{const x=clamp(t);return x*x*(3-2*x)}
const mix=(a:number,b:number,w:number)=>a+(b-a)*w
const deg=180/Math.PI
const vec=(x:number,y:number,z:number)=>new Vec3(x,y,z)

// Le départ du ballon est l’unique signal d’appel. Une fenêtre de contact
// à 120 Hz est déjà en l’air au premier affichage, même à 30 Hz.
export function splitStep(seconds:number){
  return seconds>=0&&seconds<.148?.049*Math.sin(Math.PI*(seconds+.013)/.161):0
}

export function distribution(lift:number,height:number,distance:number){
  if(height<.43)return 'volée'
  return lift>3?'épaule':distance>7?'latéral':'roulé'
}

// Pose en lecture seule. Le lieu de l’arrêt vient du ballon, le choix du
// côté de la simulation. Aucune lecture de la cible secrète d'un penalty.
export function keeperFrame(m:Match,p:Player,clock:number){
  const b=m.ball,dir=p.team===0?1:-1,spot=m.penaltyActive||m.shootout
  const held=m.owner===p.id?m.catchPose:0,age=m.duoPose.age
  const ahead=(b.x-p.x)*dir,speed=-dir*b.vx
  const loose=m.owner<0&&(m.lastKicker<0||m.players[m.lastKicker]?.team!==p.team)
  const incoming=loose&&speed>1&&ahead>=-.06&&(spot||m.receiver<0)
  const parry=p.recovery>0&&m.lastKicker===p.id&&m.owner<0
  const miss=spot&&m.missTime>0&&Math.abs(ahead)<.22&&Math.abs(b.z-p.z)<.67*(m.goalHalfWidth-.18)/1.62
  const eta=incoming?Math.max(0,(ahead-(spot?.22:.4))/speed):0
  const time=clamp(eta,0,.28)
  // Après la déviation, revenir au lieu de contact puis relâcher les bras.
  const since=miss?1.05-m.missTime:parry?Math.min(.31,age):0
  const history=parry?-Math.min(.15,since):time
  const x=b.x+history*b.vx,z=b.z+history*b.vz
  const y=Math.max(spot?.13:.2115,b.y+b.vy*history-4.905*history**2-(spot?.05:0))
  const side=(p.z-z)*dir
  const dive=spot?-dir*clamp(p.vz*.19,-1,1):-dir*m.keeperDive(p.id)
  const correct=spot&&Math.abs(dive)>.22&&side*dive<0?0:1
  const duel=incoming&&Math.hypot(b.x-p.x,b.z-p.z)+Math.hypot(b.vx,b.vz)*age<7
  const progress=incoming?ramp((.27-eta)/.225)*ramp((age-.128)/.065):0
  const contact=held?1-ramp(age/.29):parry||miss?1-ramp((since-.06)/.25):progress
  const glove=held?held:contact*correct*ramp((1.35-Math.abs(side))/.27)*ramp((2.12-y)/.28)
  const target=clamp(side,-1.08,1.08)
  const reach=mix(dive*.81,target,glove)*contact
  const low=ramp((1.015-y)/.76)*contact
  const high=ramp((y-1.19)/.55)*contact
  const block=Number(duel)*ramp((.239-eta)/.131)*(1-glove)
  const settle=(parry||miss)?ramp(since/.08)*(1-ramp((since-.13)/.18)):0
  const velocity=Math.hypot(p.vx,p.vz),motion=ramp(velocity/1.3)
  const hop=incoming?splitStep(age):0
  const crossed=incoming&&Math.abs(z-p.z)>1.8&&motion>.25&&eta>.15
  const waiting=held?(1-contact)*held:0
  const falling=clamp(Math.abs(reach)*1.18)
  const spread=mix(.182,.326,clamp(motion*.38+contact+block+hop*20))
  const tilt=mix(15+low*38-high*9+block*7,7,waiting)
  const roll=-reach*(49+23*low-34*high+settle*9)
  const pelvis=mix(.789+hop+.004*Math.sin(clock*2.65+p.id)-.083*motion*(1-contact)
    -.328*low+.186*high-(.104+.086*settle)*falling-.053*block,.881,waiting)
  const action=held&&waiting>.98?'poitrine':parry||miss?since>.085?'relevé':high>.5?'claquette':'parade':
    hop>0?'appel':block>.25?'bloc':contact>.15?low>.69?'ramassage':y<1.1?'corbeille':'W':
    crossed?'croisé':motion>.12?'chassé':'garde'
  return {action,age,hop,spread,glove,held,waiting,x,y,z,reach,contact,low,high,block,motion,
    tilt,roll,pelvis,crossed,falling,spot}
}
type Frame=ReturnType<typeof keeperFrame>

// Un pas de côté par demi-cycle. Pendant l’appui le point de contact est
// constant dans le repère du terrain. La jambe libre le dépasse en cloche.
export function shuffle(distance:number,side:number,crossed:boolean){
  const stride=crossed?1.17:.80
  const phase=((distance/stride+(side>0?.5:0))%1+1)%1
  const weight=crossed?.255:.39
  const flight=clamp((phase-weight)/(1-weight))
  const arc=Math.sin(Math.PI*flight)**2
  return {planted:phase<=weight,offset:stride*(weight*.5-phase+ramp(flight)),arc}
}

type Feet={x:number,z:number,clock:number,travel:number,heldAt:number,release:string}
const tracks=new WeakMap<GraphNode,Feet>()

// Le point de la semelle où s'applique la contrainte dépend du roulis
// talon-pointe. Profil réduit à partir de la même semelle que stride.ts.
const toe=[[.461,-.108],[.47,-.099],[.47163,-.08842],[.47412,-.05829],[.47496,-.01319],
  [.475,.04],[.47438,.09319],[.46775,.13829],[.45387,.16842],[.446,.179],[.437,.19]]
function stance(l:Limb,foot:Vec3,yaw:Quat){
  const local=yaw.clone().invert().transformVector(foot.clone().sub(l.leg.getPosition()))
  const thigh=l.shin.getLocalPosition()
  const need=Math.max(.09,Math.hypot(local.y,local.z)-.475)
  const xLimit=Math.min(.36,Math.sqrt(Math.max(0,thigh.lengthSq()-need*need)))
  local.x=clamp(local.x,-xLimit,xLimit)
  const span=Math.sqrt(Math.max(.001,thigh.lengthSq()-local.x**2))
  let pitch=0,knee=0,lift=0
  const tip=toe.at(-1)!
  for(let loop=0;loop<3;loop++){
    const dist=Math.hypot(local.y+lift,local.z)||.0001
    const axis=Math.atan2(-local.z,-(local.y+lift))
    const length=Math.hypot(...tip)
    const cosine=clamp((dist*dist+length*length-span*span)/(2*dist*length),-1,1)
    pitch=axis+Math.acos(cosine)+Math.atan2(tip[1],tip[0])
    knee=axis-Math.acos(clamp((dist*dist+span*span-length*length)/(2*dist*span),-1,1))
    if(loop===2)break
    lift=0
    for(const v of toe){
      const below=(v[0]-tip[0])*Math.cos(pitch)+(v[1]-tip[1])*Math.sin(pitch)
      lift=Math.max(lift,below)
    }
  }
  // À pleine extension la solution analytique peut laisser la pointe
  // quelques millimètres trop bas. Le talon décolle alors en premier.
  const clearance=l.leg.getPosition().y-Math.cos(knee)*span
  for(const [down,front] of toe){
    const radius=Math.hypot(down,front)
    if(radius>clearance&&Math.cos(pitch)*down+Math.sin(pitch)*front>clearance+.0004){
      pitch=Math.atan2(front,down)+Math.acos(clamp(clearance/radius,-1,1))
    }
  }
  const segment=vec(local.x,-Math.cos(knee)*span,-Math.sin(knee)*span)
  const angle=new Quat().setFromDirections(thigh.clone().normalize(),segment.normalize())
  l.leg.setRotation(yaw.clone().mul(angle))
  l.shin.setRotation(yaw.clone().mul(new Quat().setFromEulerAngles(pitch*deg,0,0)))
}

// IK à deux segments, sans étirer les bras. Le coude pointe vers l’extérieur
// du buste et le pouce se retourne entre une prise haute et une corbeille.
function reachPalm(l:Limb,side:number,ball:Vec3,yaw:Quat,f:Pick<Frame,'spot'|'glove'>,point?:Vec3){
  const upper=l.upper,lower=l.lower
  const low=ramp((1.19-ball.y)/.41)
  const radius=f.spot?.125:.163
  const touch=point?.clone()??yaw.transformVector(vec(side*.83,-.13-.27*low,-.52).normalize().mulScalar(radius)).add(ball)
  const arm=lower.getLocalPosition().clone(),palm=handOffset(side)
  const axis=touch.sub(upper.getPosition()),a=arm.length(),b=palm.length()
  const dist=clamp(axis.length(),Math.abs(a-b)+.006,a+b-.001)
  axis.normalize()
  const along=(a*a-b*b+dist*dist)/(2*dist)
  const pole=yaw.transformVector(vec(side*.68,point?mix(.54,-.76,ramp((upper.getPosition().y-.27)/.19)):-.76,.15))
  pole.sub(axis.clone().mulScalar(pole.dot(axis))).normalize()
  const elbow=axis.clone().mulScalar(along).addScaled(pole,Math.sqrt(Math.max(0,a*a-along*along)))
  const fore=axis.mulScalar(dist).sub(elbow).normalize()
  const aRot=upper.getRotation().clone(),bRot=lower.getRotation().clone()
  const inv=yaw.clone().invert()
  const upperTarget=yaw.clone().mul(new Quat().setFromDirections(arm.normalize(),inv.transformVector(elbow).normalize()))
  const lowerTarget=yaw.clone().mul(new Quat().setFromDirections(palm.normalize(),inv.transformVector(fore)))
  const twist=new Quat().setFromAxisAngle(fore,side*(38-82*low))
  upper.setRotation(new Quat().slerp(aRot,upperTarget,f.glove))
  lower.setRotation(new Quat().slerp(bRot,twist.mul(lowerTarget),f.glove))
}

function release(r:Rig,m:Match,p:Player,kind:string){
  const t=clamp(1-p.kick/.32),follow=Math.sin(Math.PI*t)
  const side=kind==='latéral',high=kind==='épaule'
  const yaw=r.entity.getRotation().clone()
  r.entity.setPosition(p.x,-.067-.054*follow,p.z)
  r.body.setLocalEulerAngles((high?6:side?15:27)+9*follow,21*follow,side?11:4)
  r.head.setLocalEulerAngles(-5-8*follow,-16*follow,side?-6:0)
  for(const [k,l] of r.limbs.entries()){
    const step=yaw.transformVector(vec(k?-.16:.16,k?.051*follow:0,k?-.042:.23))
    step.x+=p.x;step.z+=p.z
    stance(l,step,yaw)
    l.upper.setLocalEulerAngles(k?mix(high?-146:side?-87:-53,-29,t):-27+19*follow,
      k&&side?-47*follow:0,(k?-1:1)*(k&&side?58:25))
    l.lower.setLocalEulerAngles(k?-9-23*t:-41,0,0)
  }
  noter(corpsDe(r.entity),{genre:'relance',type:kind,t,m})
}

// Neuf clips paramétrés par la décision du gardien. La phase est lue sur
// l'horloge du tir, y compris en ralenti et pendant une relecture réseau.
export function penaltyClip(s:Spot){
  const u=s.dive?.u??0,v=s.dive?.v??0
  const t=diveTime(s)
  const push=ramp(t/(s.human?.075:.1)),stretch=s.human?ramp((t-.075)/.21):ramp((t-.10)/.25)
  const fall=ramp((t-.35)/.35),stand=ramp((t-LAND)/RISE)
  const loaded=push-stretch
  const dive=stretch*(1-stand),side=Math.abs(u)*dive
  const airborne=side*(1-fall),ground=side*fall
  const standUp=Math.sin(stand*Math.PI)*Math.abs(u)
  const high=Math.max(0,v),low=Math.max(0,-v)
  // Le saut vertical s'achève avec la descente du bassin. Les jambes
  // du gardien ne restent pas suspendues pendant le relevé d'un plongeon.
  const center=(1-Math.abs(u))*dive*(1-ramp((t-.42)/.39))
  const roll=-u*(9*loaded+airborne*(67+14*low-26*high)+ground*83)
  const pump=!s.result||s.result!=='save'||s.contact?.kind==='catch'?0:
    ramp((s.tick-(s.contact?.tick??s.strike)-136)/32)
  const tilt=13+9*loaded+center*(26*low-19*high)+22*standUp-9*airborne-5*ground-17*pump
  const cast=high?'extension':low?'glissade':'mi-hauteur'
  const inPlace=high?'détente':low?'corbeille':'réflexe'
  return {u,v,t,side,high,low,center,roll,tilt,pump,loaded,fall,ground,standUp,
    action:pump?'poing':standUp>.1?'relevé':ground>.8?'réception':t>0?u?cast:inPlace:'garde'}
}

function spotPose(r:Rig,m:Match,s:Spot,clock:number,held:Vec3,freeze:number){
  const f=penaltyClip(s),sim=keeperAt(s,m.pitch)
  const dir=s.team?-1:1,yaw=new Quat().setFromEulerAngles(0,-90*dir,0)
  const b=m.ball,hit=s.contact,caught=hit?.kind==='catch'
  const age=hit?(s.tick-hit.tick)/120:-1
  const volley=hit?(caught?1:1-ramp(age/.145)):0
  const time=s.strike<0?-1:(s.tick-s.strike)/120
  const hop=splitStep(time)*(1-f.side)
  const pose=vec(sim.hip.x,sim.hip.y-.91,sim.hip.z)
  // Le bassin quitte le sol dans la direction du saut bien avant le gant.
  const thrust=f.side*(1-f.fall)
  pose.z+=dir*f.u*thrust*.215
  pose.y+=.014+hop+thrust*(.176+.11*f.high-.2*f.low)-.087*(1-f.side)*(1-f.center)-.10*f.center*f.low-.07*f.standUp
  recoverPosition(pose,s,m.pitch,f.t)
  r.entity.setPosition(pose)
  r.entity.setRotation(yaw)
  r.body.setLocalEulerAngles(f.tilt,14*f.pump+f.u*13*f.ground,f.roll)
  r.head.setLocalEulerAngles(-.58*f.tilt,10*f.u*f.side-17*f.pump,-.32*f.roll)
  if(s.entry)r.head.rotateLocal(Math.sin(s.entry*.05)*3,-dir*10*ramp((180-s.entry)/90),0)
  const point=hit&&!caught?vec(hit.x,hit.y,hit.z):vec(b.x,b.y,b.z)
  if(caught)held.copy(point)
  // Préparer les bras d'après la balle en vol, sans consulter la cible secrète.
  // Dans l'axe, les mains se ferment en avant du buste. Viser le plan
  // de contact des gants dès l'approche évite un saut du bassin à l'impact.
  const remaining=(sim.hip.x-b.x-(f.u?.18:.48)*dir)/(b.vx||dir)
  const arrive=!hit&&time>=0&&remaining>=-.04&&remaining<.13
  if(arrive){
    const lead=Math.max(0,remaining)
    point.x+=b.vx*lead
    point.y+=b.vy*lead-4.905*lead*lead
    point.z+=b.vz*lead
  }
  // La collision connaît seulement le milieu des deux gants. À la prise,
  // conserver le point exact de rencontre, amortir avec les coudes puis
  // descendre la balle devant le sternum. Aucun déplacement de la simulation.
  const tuck=caught&&!f.u?ramp((age-.035)/.41):0
  if(caught&&!f.u){
    const absorb=ramp(age/.135)
    const depth=mix((pose.x-hit.x)*dir,.485,absorb)-.055*tuck
    const chest=pose.y+1.073
    held.set(pose.x-dir*depth,mix(hit.y,chest,tuck),mix(hit.z,pose.z,tuck))
    point.copy(held)
  }
  // Une balle piquée arrive parfois après la réception du plongeon. Le
  // gardien ouvre les mains à son approche et recule l'épaule pour lui
  // laisser de la place. La prévision ne lit que la vitesse du ballon.
  let lateral
  if(f.u&&f.t>.5&&!caught){
    const incoming=!hit&&dir*b.vx>0&&dir*b.vx<15
    const lead=incoming?(sim.hip.x-b.x-dir*.055)/b.vx:0
    if((hit&&f.t-age>.5&&volley)||(incoming&&lead<.22&&lead>-.145)){
      const ball=hit?point:vec(b.x+b.vx*lead,b.y+b.vy*lead-4.905*lead*lead,b.z+b.vz*lead)
      const near=Math.hypot(ball.z-pose.z-dir*f.u*.43,ball.y-.45)
      const weight=(hit?volley:ramp((.22-lead)/.18)*ramp((lead+.145)/.14))*ramp((.76-near)/.29)
      if(weight)lateral={ball,weight}
    }
  }
  // En prise latérale, ramener le ballon de son point d'impact vers le
  // maillot. Le tenir dans le repère du torse pendant toute la remontée.
  if(f.u&&caught){
    const chest=r.body.getWorldTransform().transformPoint(vec(0,.225,.34))
    held.lerp(vec(hit.x,hit.y,hit.z),chest,ramp(age/.24))
    point.copy(held)
    lateral={ball:held,weight:1}
  }
  if(lateral){
    const pivot=ramp((f.t-Math.max(0,age)-.51)/.15)*(1-ramp(age/.24))
    r.body.rotate(0,42*f.u*pivot*lateral.weight,0)
  }
  // Le bras du côté de réception passe sous celui du dessus quand la
  // ceinture scapulaire bascule. Éviter que les poignets se croisent.
  const arms=[sim.right,sim.left]
  const target=arms.map((p,i)=>vec(p.x,mix(p.y,arms[1-i].y,f.side),p.z))
  const nearest=r.limbs[0].upper.getPosition().distance(point)<r.limbs[1].upper.getPosition().distance(point)?0:1
  const attempt=f.u?target[nearest].distance(point):Math.hypot(target[nearest].y-point.y,target[nearest].z-point.z)
  const glove=hit?volley:arrive?ramp((.13-remaining)/.1)*(1-ramp((attempt-.25)/.42)):0
  // Le visage reste derrière les gants lorsque le tir arrive à hauteur du cou.
  if(!f.u&&glove&&point.y>pose.y+.94){
    const recoil=Math.max(0,.42-(pose.x-point.x)*dir)*ramp((point.y-pose.y-.94)/.21)
    pose.x+=dir*glove*recoil
    r.entity.setPosition(pose)
  }
  const limb=r.limbs[nearest]
  // L'épaule accompagne la main sur le dernier décimètre. Les longueurs
  // osseuses restent constantes, même sur une claquette en bout de course.
  if(glove){
    const axis=point.clone().sub(limb.upper.getPosition())
    const length=limb.lower.getLocalPosition().length()+handOffset(nearest?-1:1).length()
    const extra=Math.max(0,axis.length()-BALL_RADIUS-length+.003)
    if(extra>0){
      pose.addScaled(axis.normalize(),Math.min(.575,extra)*glove)
      pose.y=Math.max(.245-.91,pose.y)
      r.entity.setPosition(pose)
    }
  }
  // Pour un tir rasant, fléchir aussi les genoux afin de placer les
  // deux paumes au niveau du ballon sans tirer sur les épaules.
  if(!f.u&&glove){
    const bend=ramp((.87-point.y)/.58)*glove
    pose.y=Math.max(.245-.91,pose.y-.136*bend)
    r.entity.setPosition(pose)
  }
  for(const [j,l] of r.limbs.entries()){
    const side=j?-1:1,trail=side*f.u<0
    const foot=yaw.transformVector(vec(side*(.22+f.loaded*.08),0,trail?-.085:.175))
    foot.x+=pose.x;foot.z+=pose.z
    if(s.human&&f.loaded>0)foot.z-=f.loaded*(sim.hip.z-s.line)
    if(s.human&&f.center*f.low&&Math.sign(b.z-pose.z)===side*dir){
      foot.z+=f.center*f.low*side*dir*.16
      foot.x-=f.center*f.low*dir*.17
    }
    foot.y=(s.human&&f.u?0:hop)+.22*f.center*f.high*(1-f.fall)+f.side*(1-f.fall)*.23+.026*f.standUp
    stance(l,foot,yaw)
    if(f.side){
      // La jambe arrière reste fléchie en l'air puis glisse sur le flanc.
      const bank=-f.u*(trail?90:81)
      const thigh=yaw.clone().mul(new Quat().setFromEulerAngles(trail?-14:-29,0,bank))
      const shin=yaw.clone().mul(new Quat().setFromEulerAngles(trail?51:21,0,bank))
      const weight=ramp(f.side/.8)
      l.leg.setRotation(new Quat().slerp(l.leg.getRotation(),thigh,weight))
      l.shin.setRotation(new Quat().slerp(l.shin.getRotation(),shin,weight))
    }
    l.upper.setLocalScale(1,1,1);l.lower.setLocalScale(1,1,1)
    l.upper.setLocalEulerAngles(-31,-side*6,side*36)
    l.lower.setLocalEulerAngles(-30,side*8,0)
    const hand=target[j]
    if(glove&&(j===nearest||caught)){
      const delta=l.upper.getPosition().clone().sub(point).normalize()
      const palm=point.clone().addScaled(delta,BALL_RADIUS)
      palm.z+=.011*freeze*Math.sin(clock*135)
      hand.lerp(hand,palm,glove)
    }
    if(f.pump){
      const arm=yaw.transformVector(vec(j?-.36:.31,j?.72:1.73+.19*Math.sin(f.pump*Math.PI),.25))
      arm.x+=pose.x;arm.z+=pose.z
      hand.lerp(hand,arm,f.pump)
    }
    r.grip?.(j,f.pump)
    reachPalm(l,side,hand,yaw,{spot:true,glove:1},hand)
  }
  const axial=!f.u&&time>=0?{ball:point,tuck,held:caught}:undefined
  noter(corpsDe(r.entity),{genre:'penalty',f,gant:glove,proche:nearest,axial,lateral})
  return true
}

// Seuls les nœuds de rendu sont déplacés. Les duels, la réussite,
// le départ des relances et le retour à pied restent décidés par Match.
export function poseKeeper(r:Rig,m:Match,p:Player,clock:number,heldBall:Vec3,freeze=0){
  if(m.spot?.keeper===p.id)return spotPose(r,m,m.spot,clock,heldBall,freeze)
  if((m.penaltyActive||m.shootout)?m.keeper!==p.id:!m.isKeeper(p.id)||m.keeperRoaming(p.id))return false
  let state=tracks.get(r.entity)
  if(!state||clock<state.clock||clock-state.clock>.13||Math.hypot(p.x-state.x,p.z-state.z)>1.25){
    state={x:p.x,z:p.z,clock,travel:0,heldAt:-10,release:''}
    tracks.set(r.entity,state)
  }
  const yaw=r.entity.getRotation().clone()
  const walk=vec(p.x-state.x,0,p.z-state.z)
  state.travel+=walk.length()
  state.x=p.x;state.z=p.z;state.clock=clock
  if(p.kick>0){
    if(clock-state.heldAt<.06&&m.lastKicker===p.id&&m.receiver>=0&&!state.release){
      const b=m.ball,q=m.players[m.receiver]
      state.release=distribution(b.vy+9.81*m.duoPose.age,b.y,Math.hypot(p.x-q.x,p.z-q.z))
    }
    if(!state.release||state.release==='volée')return false
    release(r,m,p,state.release)
    return true
  }
  state.release=''
  const f=keeperFrame(m,p,clock)
  const shift=yaw.transformVector(vec(f.reach*.276,0,0))
  const toward=vec(f.x-p.x,0,f.z-p.z).normalize().mulScalar(.276*Math.abs(f.reach))
  shift.lerp(shift,toward,f.glove)
  r.entity.setPosition(p.x+shift.x,f.pelvis-.91,p.z+shift.z)
  r.body.setLocalEulerAngles(f.tilt,0,f.roll)
  r.head.setLocalEulerAngles(-f.tilt*.61+f.low*13,0,-f.roll*.48)
  const target=vec(f.x,f.y,f.z)
  if(f.held){
    state.heldAt=clock
    r.entity.getWorldTransform().transformPoint(vec(0,1.18+.019*Math.sin(clock*2.65+p.id),.407),heldBall)
    heldBall.lerp(target,heldBall,1-f.contact)
    target.copy(heldBall)
  }
  const direction=(walk.lengthSq()>1e-8?walk:vec(p.vx,0,p.vz)).normalize()
  for(const [k,l] of r.limbs.entries()){
    const side=k?-1:1,step=shuffle(state.travel,side,f.crossed)
    const active=f.motion*(1-f.contact)
    const trail=side*f.reach<0
    const lane=side*(f.spread+f.block*.22)-f.reach*(trail?.13:.04)
    const ankle=yaw.transformVector(vec(lane,0,.145+step.arc*active*(f.crossed?.21:.037)-(trail?.24:.05)*f.low))
    ankle.addScaled(direction,step.offset*active).addScaled(shift,trail?.66:.16)
    ankle.x+=p.x;ankle.z+=p.z
    ankle.y=f.hop+.086*step.arc*active+(trail?.116:.021)*f.falling
    const turn=f.falling*(trail?-.33:.79)
    const footYaw=yaw.clone().mul(new Quat().setFromEulerAngles(0,side*turn*deg,0))
    stance(l,ankle,footYaw)
    l.upper.setLocalScale(1,1,1);l.lower.setLocalScale(1,1,1)
    l.upper.setLocalEulerAngles(-34-15*active-31*f.high,-side*7,side*(22+f.motion*14+f.block*36+f.falling*29))
    l.lower.setLocalEulerAngles(-30+16*f.block,side*8,0)
    if(f.glove>0)reachPalm(l,side,target,yaw,f)
  }
  // Le corps (src/corps/gardien.ts) reçoit la lecture de l'image, sans rien décider.
  noter(corpsDe(r.entity),{genre:'jeu',m,p,f,cible:target,tenu:heldBall})
  return true
}
