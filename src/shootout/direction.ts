import { Vec3, type GraphNode } from 'playcanvas'
import { fade } from './cinema.ts'
import type { Match } from '../match.ts'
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
export function plant(r:Rig,m:Match){
  const s=m.spot!
  if(s.strike<0)return
  const t=(s.tick-s.strike)/120
  if(t<-.12||t>.27)return
  const w=fade((t+.12)/.10)*(1-fade(t/.18))
  const visible=s.committed?w:0
  const read=visible*(m.options.difficulty===0?1.38:1)
  const high=s.shot.v-.5
  r.body.rotateLocal(-high*read*37,s.cue*read*17,-s.cue*read*8)
  r.head.rotateLocal(12*high*read,8*read*s.cue,0)
  if(t>=.13)return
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
  const support=fade((t+.12)/.062)*(1-fade((t-.074)/.056))
  blend(r.limbs[1],support,-.165,.22,0,s.cue*read*12)
  if(t>-.075&&t<.10){
    const lift=s.shot.type==='chip'?.034:s.shot.type==='power'?.098:.063
    // La pointe du modèle dépasse le pivot de 19 cm. La surface arrière
    // du ballon est à 11 cm de son centre. Le piqué passe légèrement dessous.
    const lead=s.shot.type==='chip'?.296:.30
    const sweep=fade((t+.075)/.05)*(1-fade((t-.035)/.065))
    blend(r.limbs[0],sweep,local.x+.035,local.z-lead+4.5*t,lift+Math.abs(t)*1.12)
  }
}
// La secousse et les éclats de l'arrêt vivent dans src/vfx : familles/penalties.ts
// les dessine en 3D et feel.ts tient la caméra (limites par seconde, vue stable).
