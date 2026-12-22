import {Entity,Quat,Vec3} from 'playcanvas'
import type { Match } from './match'
import { placeShoe, stridePose } from './stride.ts'

// Temps de pose dans la séquence complète de 3,55 s, ralenti du but compris.
export const celebrationVariants=[
  {name:'Glissade',time:1.95},
  {name:'Poing levé',time:1.28},
  {name:'Avion',time:2.10},
  {name:'Pas croisés',time:2.42},
  {name:'En cadence',time:2.83},
  {name:'Coupé-décalé',time:2.4},
] as const
type Model={
  entity:Entity, body:Entity, head:Entity, hair:Entity,
  limbs:Array<{leg:Entity,shin:Entity,upper:Entity,lower:Entity}>
  mood:(time:number,smile:number,focus:number)=>void
}
const {sin,cos,PI}=Math
const sat=(x:number)=>Math.min(1,Math.max(0,x))
const ease=(x:number)=>{const y=sat(x);return y*y*(3-2*y)}
// t est le temps depuis le but, incluant les 0,69 s du filet. Morph 0 du
// nœud Forearm. Les paumes s'ouvrent avant de se rejoindre sur les frappés.
export function celebrationGrip(variant:number,t:number,arm:number,hero:boolean){
  const time=Math.max(0,t-.69)
  const wave=.5+.5*cos(7*time+arm*.72)
  if(variant===5)return .2+.62*wave*(1-ease((time-2.2)/.3))+.2*ease((time-2.2)/.3)
  if(variant===4)return .12+.66*ease((time-2.12)/.43)+.18*wave*(1-ease((time-.32)/.28))
  if(!hero)return variant===2?.09:variant===3?.10:.14+.65*wave
  if(variant===1)return .56+.44*ease((time-.08)/.27)
  if(variant===2)return .08+.29*(1-ease(time/.5))
  if(variant===3)return .14+.41*wave+.35*ease((time-2.18)/.4)
  return .26+.68*ease(time/.24)-.81*ease((time-.78)/.52)+.14*wave*ease((time-1.47)/.4)
}
const vec=new Vec3(),point=new Vec3()
// Points extrêmes de la semelle et de la rotule dans le repère du tibia.
const samples=[[0,-.067,0],[0,-.02,.065],[-.06,-.475,.02],[.06,-.475,.02],
  [0,-.452,.19],[0,-.405,.203],[0,-.461,-.097],[-.046,-.468,.138],[.046,-.468,.138]]
function ground(model:Model,x:number,z:number,lift:number){
  let lowest=Infinity
  for(const {shin} of model.limbs){
    const matrix=shin.getWorldTransform()
    for(const [a,b,c] of samples){
      matrix.transformPoint(vec.set(a,b,c),point)
      lowest=Math.min(lowest,point.y)
    }
  }
  model.entity.setPosition(x,lift-lowest,z)
}
const quat=(x:number,y:number,z:number)=>new Quat().setFromEulerAngles(x,y,z)

type Plan={x:number,z:number,drop:number,glide:number,eye:number,focus:number,
  distance:number,azimuth:number,side:number}

// Le plan original commence par le saut avant de se poser sur les genoux.
function slide(m:Match,hero:Model,id:number,t:number,clock:number):Plan{
  const side=m.scorer===0?1:-1
  const jump=sat((t-.04)/.72)
  const air=4*jump*(1-jump)
  const drop=ease((t-.69)/.46), spread=ease((t-.74)/.64)
  const glide=1-(1-sat((t-.78)/1.45))**2
  const exhale=Math.max(0,t-1.3)
  const x=anchor(m,id)
  const z=-3.45+2.54*sat(t/.84)+2.23*glide
  const yaw=side*(13-26*ease(t/2.65))
  const roll=side*(8*air+4*sin(exhale*4)*Math.exp(-exhale))
  const pitch=4-11*air+16*Math.sin(drop*PI)-20*spread+4*sin(exhale*5)*spread
  const twist=side*(12*air-6*drop)
  hero.entity.enabled=true
  hero.entity.setPosition(x,0,z)
  hero.entity.setLocalEulerAngles(0,yaw,0)
  hero.body.setLocalEulerAngles(pitch,twist,roll)
  hero.head.setLocalEulerAngles(-6-air*6+spread*11+3*sin(t*6),-twist*.6,roll*-.6)
  hero.hair?.setLocalEulerAngles(7*sin(9*t)*Math.exp(-.62*t),4*sin(t*6),roll*.7)
  hero.mood(clock,1,0)
  // La course se transforme en saut, puis le bassin descend sur deux genoux.
  // Le haut du corps a sa propre inclinaison, indépendante des jambes.
  const pelvis=quat(pitch,twist,roll).invert()
  for(const [k,l] of hero.limbs.entries()){
    const s=k?-1:1, lead=k===id%2
    const thigh=-11-(lead?58:-16)*air+side*s*9*(1-drop)-7*drop-12*Math.sin(drop*PI)
    const outer=6+drop*22
    l.leg.setLocalRotation(pelvis.clone().mul(quat(thigh,-s*5,s*outer)))
    const lower=19+(lead?47:57)*air
    const shin=quat((1-drop)*(thigh+lower)+drop*106,-s*(4+drop*6),s*(outer*(1-drop)+drop*3))
    l.shin.setLocalRotation(quat(thigh,-s*5,s*outer).invert().mul(shin))
    const salute=air*(lead?86:140), open=1-ease((t-1.6)/1.5)
    const wide=34+8*open+4*cos(4*exhale+s*.5)
    l.upper.setLocalEulerAngles(-13-21*air+21*drop,s*(-6-16*drop),s*((1-spread)*(23+salute)+spread*wide))
    l.lower.setLocalEulerAngles(-39-6*air+26*spread,s*(5+spread*44),0)
  }
  ground(hero,x,z,air*.46)
  const settle=ease((t-.43)/1.19)
  return {x,z,drop,glide,eye:1.19-.71*settle,focus:1.24+.19*air-.44*ease((t-.58)/.74),
    distance:4.95-1.64*settle-.31*ease((t-1.28)/1.6),azimuth:side*(.36-.63*ease(t/2.86)),side}
}

// Résolution du coude dans le repère du buste. Les paumes suivent leur
// trajectoire sans allonger les avant-bras, même lorsque les mains se croisent.
function palm(limb:Model['limbs'][number],s:number,x:number,y:number,z:number){
  const {upper,lower}=limb
  const hand=new Vec3(s*.045,-.271,.097)
  const rest=lower.getLocalPosition().clone()
  const a=rest.length(),b=hand.length()
  const axis=new Vec3(x*s,y,z)
  const d=Math.max(.31,Math.min(a+b-.002,axis.length()))
  axis.normalize()
  const pole=new Vec3(s,-.56,-.68)
  pole.sub(axis.clone().mulScalar(pole.dot(axis))).normalize()
  const along=(a*a-b*b+d*d)/(2*d)
  const elbow=axis.clone().mulScalar(along).add(pole.mulScalar(Math.sqrt(a*a-along*along)))
  const rise=new Quat().setFromDirections(rest.normalize(),elbow.clone().normalize())
  upper.setLocalRotation(rise)
  const dir=rise.invert().transformVector(axis.mulScalar(d).sub(elbow)).normalize()
  lower.setLocalRotation(new Quat().setFromDirections(hand.normalize(),dir))
}

function anchor(m:Match,id:number){return Math.max(-7,Math.min(7,m.players[id].x*.49))}

// Flexion, impulsion sur les deux pieds, genou et main opposée, réception.
// Le mouvement vertical du bassin en vol est indépendant du repli des genoux.
function salute(m:Match,hero:Model,id:number,t:number,clock:number):Plan {
  const side=m.scorer===0?1:-1
  const x=anchor(m,id),z=-.94
  const airT=sat((t-.25)/.68),air=4*airT*(1-airT)
  const crouch=sin(PI*sat(t/.25))+.84*sin(PI*sat((t-.93)/.3))
  const thrust=ease((t-.2)/.31)-ease((t-.77)/.3)
  const pump=ease((t-1.15)/.34)-ease((t-1.55)/.25)+ease((t-1.86)/.36)
  const punch=thrust+.92*pump
  const opposite=ease((t-1.95)/.45)
  const pitch=4+22*crouch-11*punch
  const bank=side*(7*thrust+4*pump)
  const yaw=side*(-17+32*ease((t-.24)/.62)-21*ease((t-1.22)/1.3))
  const twist=side*(11*thrust-8*pump)
  hero.entity.setPosition(x,0,z)
  hero.entity.setLocalEulerAngles(0,yaw,0)
  hero.body.setLocalEulerAngles(pitch,twist,bank)
  hero.head.setLocalEulerAngles(-pitch*.7-8*punch,-twist*.54,-bank*.86)
  hero.hair?.setLocalEulerAngles(8*sin(t*11)*(air+crouch),6*thrust,-bank*.54)
  hero.mood(clock,1,0)
  const pelvis=hero.body.getLocalRotation().clone().invert()
  for(const [k,l] of hero.limbs.entries()){
    const s=k?-1:1, lead=s!==side
    const thigh=-11-27*crouch+(lead?-56:22)*air
    const shin=13+25*crouch+(lead?33:70)*air
    const q=quat(thigh,s*5,s*(9+5*air))
    l.leg.setLocalRotation(pelvis.clone().mul(q))
    l.shin.setLocalRotation(q.invert().mul(quat(shin,s*4,s*7)))
    const high=lead?opposite*.86:punch
    palm(l,s,.065+.09*high+.05*crouch,-.21-.15*crouch+.74*high,
      .28+.10*air-.21*high-.22*crouch)
  }
  ground(hero,x,z,0)
  const floor=hero.entity.getPosition().y
  if(air>0)hero.entity.setPosition(x,Math.max(floor,-.045+.535*air),z)
  const close=ease((t-1.2)/1.45)
  return {x,z,side,drop:0,glide:0,eye:1.12-.42*air-.24*close,
    focus:1.08+air*.41-.14*crouch+.027*close,distance:4.61-.41*close,
    azimuth:side*(-.37+.63*ease(t/2.86))}
}

// Virage continu. La caméra précède le joueur et les épaules s'ouvrent
// progressivement en ailes, puis s'inclinent de part et d'autre.
function airplane(m:Match,hero:Model,id:number,t:number,clock:number):Plan {
  const side=m.scorer===0?1:-1
  const arc=t*1.58-.6
  const x=anchor(m,id)+side*1.27*sin(arc)
  const z=-4.42+3.12*t
  const yaw=Math.atan2(side*2.0066*cos(arc),3.12)
  const spread=ease((t-.03)/.47)
  const roll=side*sin(arc)*spread
  const speed=Math.hypot(2.0066*cos(arc),3.12)
  hero.entity.setPosition(x,0,z)
  hero.entity.setLocalEulerAngles(0,yaw*180/PI,0)
  stridePose({...hero,stride:0,run:1},{id,x,z,vx:speed*sin(yaw),vz:speed*cos(yaw)},
    -.9*roll,t,0,false,1.61*t+.04*sin(2*arc))
  hero.head.setLocalEulerAngles(-10,side*12*sin(arc),-roll*7)
  hero.hair?.setLocalEulerAngles(6+4*sin(19*t),5*sin(arc),-roll*6)
  hero.mood(clock,1,0)
  for(const [k,{upper,lower}] of hero.limbs.entries()){
    const s=k?-1:1
    const envelope=spread*(1-.12*ease((t-2.4)/.4))
    upper.setLocalRotation(new Quat().slerp(upper.getLocalRotation(),quat(8,s*4,
      s*(68+4*sin(t*4+s)) + roll*6),envelope))
    lower.setLocalRotation(new Quat().slerp(lower.getLocalRotation(),
      quat(-13+s*4*sin(t*4),s*2,s*15),envelope))
  }
  return {x,z,side,drop:0,glide:0,eye:1.26-.52*ease(t/1.66),focus:1.01+.056*sin(2*arc),
    distance:4.36-.24*ease(t/2),azimuth:yaw*.54+side*(.49-.86*ease(t/2.84))}
}

// Les deux pieds alternent les appuis. Un pas devant la jambe opposée,
// une ouverture, puis le retour au centre. Les deux derniers temps inversent
// l'ordre des pieds. Chaque pose est évaluable seule depuis l'atelier.
const danceFeet=[
  [.18,0,-.18,0],[-.115,.36,-.18,0],[-.115,.36,-.41,.02],
  [.18,0,-.41,.02],[.18,0,-.18,0],[.18,0,.115,.36],
  [.41,.02,.115,.36],[.41,.02,-.18,0],[.18,0,-.18,0]
]
const danceHips=[0,-.17,-.25,-.11,0,.17,.25,.11,0]
function dance(m:Match,hero:Model,id:number,t:number,clock:number):Plan{
  const side=m.scorer===0?1:-1
  const beat=Math.min(7.999,t/.342),i=Math.floor(beat)
  const u=beat-i,k=ease(u)
  const step=sin(PI*u)**2
  const shift=danceHips[i]*(1-k)+danceHips[i+1]*k
  const x=anchor(m,id)+shift,z=-.7
  const twist=sin(beat*PI*.5)
  const roll=cos(beat*PI)
  const pelvis=.756+.051*step+.047*ease((beat-6.8)/1.2)
  const finish=ease((beat-6.76)/1.2)
  hero.entity.setPosition(x,pelvis-.91,z)
  hero.entity.setLocalEulerAngles(0,0,0)
  hero.body.setLocalEulerAngles(9+5*roll-13*finish,side*(12*twist+9*finish),-6*roll)
  hero.head.setLocalEulerAngles(-5+2*roll,-side*(18*twist+8*finish),4*roll)
  hero.hair?.setLocalEulerAngles(4*sin(beat*2*PI),twist*3,roll*5)
  hero.mood(clock,1,0)
  for(const [j,l] of hero.limbs.entries()){
    const s=j?-1:1
    const a=danceFeet[i], b=danceFeet[i+1], moving=a[2*j]!==b[2*j]
    const lane=a[2*j]*(1-k)+b[2*j]*k
    const forward=a[2*j+1]*(1-k)+b[2*j+1]*k
    placeShoe(hero.body,l,pelvis,lane-shift,forward,moving?(.135+.034*twist)*step:0)
    const open=.5+.5*roll
    palm(l,s,(-.31+.68*open)*(1-finish)-.34*finish,
      -.035-.12*open+s*(.108*twist+.07*finish),.32+s*.067*(1-open))
  }
  const focus=.991+.036*finish
  return {x,z,side,drop:0,glide:0,eye:1.19-.51*ease(t/2.85),focus,
    distance:4.14-.25*ease(t/2.1),azimuth:side*(.39-.62*ease(t/2.86))}
}

// Les appuis sont écrits dans le repère du terrain et restent en place
// pendant les transferts du poids. Un décalage au premier appel, puis les
// trois frappés de mains et la sortie se jouent à l'unisson.
const teamFeet=[
  [.16,0,-.16,0],[.47,.03,-.16,0],[.47,.03,.10,-.02],
  [.44,.34,.10,-.02],[.44,0,.10,-.02],[.44,0,-.19,0],
  [.15,0,-.19,0],[.15,0,-.34,.32],[.15,0,-.19,0]
]
const teamHips=[0,.16,.27,.19,.26,.10,0,.046,-.02]
function groove(r:Model,x:number,z:number,t:number,clock:number,side:number,partner:number){
  const lead=partner===0
  const count=Math.min(7.999,Math.max(0,(t-(lead?0:partner>0?.096:.169)*(1-ease((t-.18)/.47)))/.342))
  const i=Math.floor(count),u=count-i,v=ease(u),step=sin(PI*u)**2
  const wave=sin(PI*count*.5),echo=cos(PI*count)
  const accent=sin(PI*count*2-.63)
  const finish=ease((count-6.78)/1.14)
  const tap=(i===2||i===6)?step:0
  const shift=side*(teamHips[i]*(1-v)+teamHips[i+1]*v)
  const hip=.748+.074*step-.049*tap+.071*finish
  const bank=side*(-9*wave+3*accent-7*finish)
  const pitch=12-7*step+7*tap-19*finish
  const yaw=side*(13*echo+9*wave)-partner*9
  r.entity.setPosition(x+shift,hip-.91,z)
  r.entity.setLocalEulerAngles(0,0,0)
  r.body.setLocalEulerAngles(pitch,yaw,bank)
  r.head.setLocalEulerAngles(-pitch*.6+4*accent,-yaw*.8-10*partner+5*wave,-bank*.62)
  r.hair?.setLocalEulerAngles(6*cos(PI*count*2),3*wave,bank*.56)
  r.mood(clock,1,0)
  const clap=(1-ease((count-6.04)/.8))*ease((count-1.12)/.71)*
    (1-ease(Math.abs(count-2*Math.round(count/2))/.73))
  for(const [j,l] of r.limbs.entries()){
    const s=j?-1:1,joint=side>0?2*j:2-2*j
    const a=teamFeet[i],b=teamFeet[i+1]
    const lane=side*(a[joint]*(1-v)+b[joint]*v)
    const forward=a[joint+1]*(1-v)+b[joint+1]*v
    const move=a[joint]!==b[joint]||a[joint+1]!==b[joint+1]
    placeShoe(r.body,l,hip,lane-shift,forward,move?.127*step+.117*tap:0)
    // Épaules, coudes et paumes partent sur trois temps légèrement décalés.
    const shoulder=s*side*sin(PI*count*.5-.29)
    l.upper.setLocalPosition(s*.205,.404+.025*shoulder+.017*finish,.018*clap)
    const lift=lead?s===side?1:.16:s===partner?1:.57
    const punch=(.22+.106*shoulder+.12*echo)*(1-clap)-.173*clap
    const rise=(-.16+.18*shoulder+.089*accent)*(1-clap)+.053*clap
    const reach=.315-.084*echo+.098*clap
    palm(l,s,punch*(1-finish)+(.24-.12*lift)*finish,
      rise*(1-finish)+(.65*lift-.116)*finish,reach*(1-finish)+(.36-.24*lift)*finish)
  }
  return x+shift
}
function ensemble(m:Match,hero:Model,id:number,t:number,clock:number):Plan{
  const side=m.scorer===0?1:-1,z=-.55
  const x=groove(hero,anchor(m,id),z,t,clock,side,0)
  return {x,z,side,drop:0,glide:0,eye:1.28-.53*ease(t/2.72),focus:1.03,
    distance:4.53-.39*ease(t/1.19)+.38*ease((t-2.08)/.66),
    azimuth:side*(.22-.45*ease(t/2.85))}
}

// Coupé-décalé : dix temps de 286 ms, appuis sur place, hanches qui balancent
// d'un côté puis de l'autre et bras qui partent à tour de rôle. Chorégraphie
// générique, sans geste signature d'une personne réelle.
function shake(r:Model,x:number,z:number,t:number,clock:number,side:number,partner:number){
  const lead=partner===0
  const beat=Math.min(9.999,Math.max(0,(t-(lead?0:partner>0?.08:.15)*(1-ease((t-.2)/.4)))/.286))
  const i=Math.floor(beat),u=beat-i
  const bounce=sin(PI*u)**2
  const sway=sin(PI*beat),echo=cos(PI*beat)
  const finish=ease((beat-8.5)/1.3)
  const hip=.746-.058*bounce+.05*finish
  const shift=side*.15*sway*(1-finish)
  r.entity.setPosition(x+shift,hip-.91,z)
  r.entity.setLocalEulerAngles(0,0,0)
  r.body.setLocalEulerAngles(11+7*bounce-14*finish,side*(17*sway+partner*6)*(1-finish),-10*sway*(1-finish))
  r.head.setLocalEulerAngles(-6+3*bounce,-side*13*sway*(1-finish),5*sway)
  r.hair?.setLocalEulerAngles(5*sin(PI*beat*2),4*echo,6*sway)
  r.mood(clock,1,0)
  for(const [j,l] of r.limbs.entries()){
    const s=j?-1:1,mine=(i+j)%2===0
    const lane=(j?-.2:.2)+(mine?.03*sway:0)
    placeShoe(r.body,l,hip,lane-shift,.02*(mine?1:-1),mine?.12*bounce:0)
    const throwing=ease(sin(PI*u)*.9+.1)*(mine?1:.25)*(1-finish)
    const rest=.35*finish
    palm(l,s,.12+.34*throwing-.12*finish,-.27+.78*throwing+.95*rest-.05*echo*s,
      .27+.1*throwing-.17*finish)
  }
  return x+shift
}
function decale(m:Match,hero:Model,id:number,t:number,clock:number):Plan{
  const side=m.scorer===0?1:-1,z=-.55
  const x=shake(hero,anchor(m,id),z,t,clock,side,0)
  return {x,z,side,drop:0,glide:0,eye:1.26-.5*ease(t/2.7),focus:1.02,
    distance:4.5-.4*ease(t/1.2)+.34*ease((t-2.1)/.66),
    azimuth:side*(.2-.42*ease(t/2.85))}
}

// Les partenaires entrent depuis le fond à quelques dixièmes d'écart.
// Leurs pas suivent la distance, même pendant la décélération du dernier mètre.
function partners(m:Match,rigs:Model[],shadows:Entity[],id:number,t:number,
  clock:number,kind:number,plan:Plan){
  let number=0
  for(const p of m.players){
    if(p.id===id||p.team!==m.scorer||m.isKeeper(p.id))continue
    const r=rigs[p.id]
    const s=number++===1?-1:1,offset=plan.side*s
    const lane=offset
    if(kind===4||kind===5){
      const z=plan.z-.73
      const x=(kind===5?shake:groove)(r,anchor(m,id)+lane*1.36,z,t,clock,plan.side,offset)
      shadows[p.id].setPosition(x,.012,z)
      continue
    }
    const u=sat((t-(s===1?.06:.18))/2.72),flying=kind===2
    const arrive=flying?u*(.84+.16*u):u*(2-u)
    const rate=(flying?.84+.32*u:2*(1-u))/2.72
    // Laisser un couloir autour du buteur, même à la sortie de la courbe.
    const start=offset*2.86+plan.side*(kind===1?1.53:-1.28)
    const dx=lane*1.39-start
    const arc=t*1.54-1.205
    const dz=flying?9.37:kind===0?6.87:4.94
    const formation=flying&&m.players.length>6
    const x=formation?plan.x+lane*1.54:anchor(m,id)+(flying?lane*1.66+plan.side*1.84*sin(arc):start+dx*arrive)
    const z=formation?plan.z-1.34:-6.65+dz*arrive
    const vx=formation?plan.side*2.0066*cos(t*1.58-.6):flying?plan.side*2.8336*cos(arc):rate*dx
    const vz=formation?3.12:rate*dz
    const yaw=(flying?Math.atan2(vx,vz):Math.atan2(dx,dz))-offset*.17*ease((u-.59)/.41)
    const run=Math.hypot(vx,vz)
    r.entity.setPosition(x,0,z)
    r.entity.setLocalEulerAngles(0,yaw*180/PI,0)
    stridePose({...r,stride:0,run:1},{id:p.id,x,z,vx:run*sin(yaw),vz:run*cos(yaw)},
      0,t,0,false,(flying?1.87*t:2.17*u+.216*Math.hypot(dx,dz)*arrive)+p.id*.263)
    r.head.setLocalEulerAngles(-6+3*sin(t*11+s),-offset*(8+9*arrive),3*sin(t*5+s))
    r.hair?.setLocalEulerAngles(3*sin(12*t+s),0,0)
    r.mood(clock,1,0)
    const salute=ease((u-.25-.07*s)/.41)
    for(const [k,l] of r.limbs.entries()){
      const sign=k?-1:1
      const wave=sin(t*7+s+sign*.34)
      if(kind===3){
        const a=l.upper.getLocalRotation().clone(),b=l.lower.getLocalRotation().clone()
        const clap=1-ease(Math.abs(sin((t-.08*s)*PI/.684))/.93)
        palm(l,sign,.21-.385*clap,.075+.084*wave+.081*clap,.24+.118*clap)
        l.upper.setLocalRotation(new Quat().slerp(a,l.upper.getLocalRotation(),salute))
        l.lower.setLocalRotation(new Quat().slerp(b,l.lower.getLocalRotation(),salute))
        continue
      }
      const high=flying?68+6*wave:s===1?119+22*wave:sign===offset?132+19*wave:36+13*wave
      l.upper.setLocalRotation(new Quat().slerp(l.upper.getLocalRotation(),
        quat(-5,sign*3,sign*high),salute))
      l.lower.setLocalRotation(new Quat().slerp(l.lower.getLocalRotation(),
        quat(flying?-12:-32,sign*5,sign*(flying?14:4)),salute))
    }
    shadows[p.id].setPosition(x,.012,z)
  }
}

// Le choix est fourni par la scène et reste constant jusqu'au prochain but.
// Le plan ne modifie ni les coordonnées de la simulation, ni son horloge.
export function celebrate(m:Match,rigs:Model[],shadows:Entity[],cam:Entity,id:number,
  time:number,clock:number,variant=0){
  if(!m.players[id]||m.isKeeper(id)||m.players[id].team!==m.scorer)
    id=m.players.find(p=>p.team===m.scorer&&!m.isKeeper(p.id))!.id
  const t=Math.max(0,time-.69),hero=rigs[id]
  const kind=Number.isInteger(variant)&&variant>=0&&variant<celebrationVariants.length?variant:0
  for(const [i,r] of rigs.entries()){
    const shown=m.players[i]?.team===m.scorer&&!m.isKeeper(i)
    r.entity.enabled=shadows[i].enabled=shown
    if(!shown)continue
    for(const [k,l] of r.limbs.entries()){
      l.upper.setLocalPosition(k?-.205:.205,.404,0)
      l.upper.setLocalScale(1,1,1)
      l.lower.setLocalScale(1,1,1)
    }
  }
  const plan=[slide,salute,airplane,dance,ensemble,decale][kind](m,hero,id,t,clock)
  const {x,z,drop,glide,eye,focus,distance,azimuth}=plan
  shadows[id].setPosition(x,.012,z)
  partners(m,rigs,shadows,id,t,clock,kind,plan)
  const aspect=innerWidth/innerHeight
  const fov=aspect<1?44:36
  const center=x,orbit=m.hasKeepers&&kind<4?azimuth*.43:azimuth
  const span=kind>=4?2.22:kind===2?1.03:.92
  const tan=Math.tan(fov*PI/360)
  let dist=Math.max(distance,span/(tan*aspect))
  // Adapter le recul au trio réel, jusque dans les coins du format portrait.
  if(m.hasKeepers)for(const r of rigs)if(r.entity.enabled){
    const p=r.entity.getPosition(),a=p.x-x,b=p.z-z
    const near=a*sin(orbit)+b*cos(orbit),lateral=a*cos(orbit)-b*sin(orbit)
    dist=Math.max(dist,near+(Math.abs(lateral)+.72)/(tan*aspect),near+1.43/tan)
  }
  cam.camera!.fov=fov
  cam.setPosition(center+sin(orbit)*dist,eye,z+cos(orbit)*dist)
  cam.lookAt(center,focus,z)
  return {x,z,drop,glide}
}
