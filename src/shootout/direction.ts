import { Vec3, type GraphNode } from 'playcanvas'
import { fade } from './cinema.ts'
import type { Match } from '../match.ts'
import type {PenaltyShot} from './physics.ts'
import {roulis} from '../sole.ts'
import {placeShoe} from '../stride.ts'
type Rig={entity:GraphNode;body:GraphNode;head:GraphNode;limbs:{upper:GraphNode;lower:GraphNode;leg:GraphNode;shin:GraphNode}[];grip:(i:number,n:number)=>void}

export function emotion(r:Rig,won:boolean,age:number,j:number){
  const w=fade(age/.42),lift=Math.sin(age*6.8+j)*w
  r.body.rotateLocal(won?-13*w:32*w,0,lift*4)
  r.head.rotateLocal(won?-17*w:9*w,0,-lift*4)
  for(const [i,l] of r.limbs.entries()){
    const sign=i===0?1:-1
    r.grip(i,won?.82*w:0)
    l.upper.rotateLocal((won?-30:-62)*w,0,sign*((won?126:44)*w+9*lift))
    l.lower.rotateLocal((won?-18:-78)*w,0,sign*(won?15:38)*w)
  }
}

const bootLift=(type:PenaltyShot['type'])=>type==='chip'?.034:type==='power'?.098:.063
const bootLead=(type:PenaltyShot['type'])=>type==='chip'?.296:.30

// Après le contact, la pose dépend de la même horloge que le ballon, y
// compris en ralenti. Les pieds sont repérés par rapport au dernier appui
// de penaltyRun(1). Seul le personnage affiché avance, jamais le joueur simulé.
function followThrough(r:Rig,m:Match,t:number){
  const s=m.spot!,sign=s.team?-1:1
  const {type,u,v}=s.shot
  const swing=fade(t/.17)*(1-fade((t-.17)/.21))
  const impact=fade((t-.23)/.15)*(1-fade((t-.38)/.19))
  const stop=fade((t-.33)/.32)
  const travel=.27*(1-Math.max(0,1-t/.43)**2)
  const side=-.04*swing+.022*impact
  const y=-.036-.024*swing-.018*impact+.017*stop
  r.entity.setLocalPosition(sign*(m.pitch.spot-.54+travel),y,sign*(.14-side))
  r.entity.setLocalEulerAngles(0,90*sign,0)

  // Le poids passe du pied d'appui au pied de frappe. Le bassin s'abaisse
  // pour amortir la réception, puis se redresse entre les deux appuis.
  const follow=1-fade(t/.18)
  const cue=follow*(m.options.difficulty===0?1.38:1)
  const tilt=8+7*swing+6*impact-6*stop
  const bank=4*swing-3*impact
  r.body.setLocalEulerAngles(tilt,-13*swing,bank)
  r.body.rotateLocal(-(v-.5)*cue*37,s.cue*cue*17,-s.cue*cue*8)
  const pelvis=.91+y
  placeShoe(r.body,r.limbs[1],pelvis,-.165-side,.22-travel,0)
  const rise=1-Math.max(0,1-t/.20)**2
  const down=fade((t-.17)/.18)
  const lift=bootLift(type)
  const height=(lift+rise*(type==='power'?.32:type==='chip'?.19:.25))*(1-down)
  const reach=.54-bootLead(type)+.45*rise+.29*swing-.318*down
  placeShoe(r.body,r.limbs[0],pelvis,.175-.068*u*swing-side,reach-travel,height)

  // Joie et déception se lisent sur les bras et la tête, sans basculer
  // le bassin après avoir posé les deux pieds.
  const response=s.result?fade((t-(type==='chip'?1.10:.68))/.39):0
  const joy=s.result==='goal'?response:0
  r.head.setLocalEulerAngles(-tilt*.62+6*(v-.5)*cue+14*response-26*joy,8*s.cue*cue-13*u*(1-follow),-bank*.68)
  balanceArms(r,swing,stop,joy)
}

function balanceArms(r:Rig,swing:number,stop:number,joy:number){
  for(const [i,l] of r.limbs.entries()){
    const dir=i?-1:1
    const open=10+21*(1-stop)+(i?16:4)*swing+joy*(i?124:117)
    l.upper.setLocalEulerAngles(-2+dir*33*swing-19*joy,-dir*7,dir*open)
    l.lower.setLocalEulerAngles(-24-17*swing+7*stop-12*joy,dir*8,0)
    if(joy)r.grip(i,.2+.66*joy)
  }
}

export function plant(r:Rig,m:Match){
  const s=m.spot!
  if(s.strike<0)return
  const t=(s.tick-s.strike)/120
  if(t<-.12)return
  // La correction de cheville de la dernière foulée n'agit plus sur ce geste.
  for(const {shin} of r.limbs)roulis.get(shin)?.set(0,0,0,1)
  if(t>0)return followThrough(r,m,t)
  // À la frappe, l’élan vient de finir mais les bras restent ouverts.
  if(t===0)balanceArms(r,0,0,0)
  const w=fade((t+.12)/.10)
  const visible=s.committed?w:0
  const read=visible*(m.options.difficulty===0?1.38:1)
  const high=s.shot.v-.5
  r.body.rotateLocal(-high*read*37,s.cue*read*17,-s.cue*read*8)
  r.head.rotateLocal(12*high*read,8*read*s.cue,0)
  const pelvis=r.entity.getLocalPosition().y+.91
  // Le but et la balle sont exprimés dans le monde. La chaussure est résolue
  // dans l'axe réel du bassin, encore tourné à la fin de la course d'élan.
  const origin=r.entity.getPosition()
  const spot=new Vec3((s.team?-1:1)*m.pitch.spot,0,0).sub(origin)
  const local=r.entity.getRotation().clone().invert().transformVector(spot)
  function blend(l:Rig['limbs'][number],weight:number,x:number,z:number,lift:number,yaw=0){
    if(weight<=0)return
    const leg=l.leg.getLocalRotation().clone(),shin=l.shin.getLocalRotation().clone()
    placeShoe(r.body,l,pelvis,x,z,lift)
    if(yaw)l.shin.rotateLocal(0,yaw,0)
    if(weight<1){
      l.leg.setLocalRotation(leg.slerp(leg,l.leg.getLocalRotation(),weight))
      l.shin.setLocalRotation(shin.slerp(shin,l.shin.getLocalRotation(),weight))
    }
  }
  const support=fade((t+.12)/.062)
  blend(r.limbs[1],support,-.165,.22,0,s.cue*read*12)
  if(t>-.075){
    const lift=bootLift(s.shot.type)
    // La pointe du modèle dépasse le pivot de 19 cm. La surface arrière
    // du ballon est à 11 cm de son centre. Le piqué passe légèrement dessous.
    const lead=bootLead(s.shot.type)
    const sweep=fade((t+.075)/.05)
    blend(r.limbs[0],sweep,local.x+.035,local.z-lead+4.5*t,lift+Math.abs(t)*1.12)
  }
}
// La secousse et les éclats de l'arrêt vivent dans src/vfx : familles/penalties.ts
// les dessine en 3D et feel.ts tient la caméra (limites par seconde, vue stable).
