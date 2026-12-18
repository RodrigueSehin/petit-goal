import { Vec3, type CameraComponent, type GraphNode } from 'playcanvas'
import { fade, type Take } from './cinema.ts'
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
// Bruit de gradient à une dimension. L'angle et les translations sont
// indépendants de l'aléatoire de la simulation.
function noise(t:number){
  const n=Math.floor(t),x=t-n
  const g=(i:number)=>Math.sin(i*157.31+12.987)*1.85
  const w=x*x*x*(x*(6*x-15)+10)
  return g(n)*x*(1-w)+g(n+1)*(x-1)*w
}
export function shake(cam:GraphNode,t:Take,angle:number){
  const w=t.trauma,sec=t.age*45
  if(w<=0)return
  const metres=2*24*Math.tan(angle*Math.PI/360)*8/innerHeight
  cam.translateLocal(noise(sec)*w*metres,noise(sec+39)*w*metres,0)
  cam.rotateLocal(0,0,noise(sec+14)*w*1.5)
}
const tmp=new Vec3(),out=new Vec3()
export function flecks(c:CanvasRenderingContext2D,camera:CameraComponent,m:Match){
  const s=m.spot
  if(!s)return
  const draw=(x:number,y:number,z:number,age:number,ground=false)=>{
    if(age<0||age>.36)return
    camera.worldToScreen(tmp.set(x,y,z),out)
    c.save()
    const k=Math.min(1.35,Math.max(.58,innerHeight/630))
    const soil=m.stadium.surface.toLowerCase().includes('terre')||m.stadium.surface.toLowerCase().includes('sable')
    c.translate(out.x,out.y)
    c.globalAlpha=1-fade(age/.36)
    for(let j=0;j<17;j++){
      const t=j*2.4,velocity=k*(53+44*Math.sin(j*1.82))
      c.fillStyle=ground?(soil?'#e1a46a':j%2?'#b8d54c':'#92b34b'):(j%3?'#fffbe0':'#ffce38')
      const u=Math.cos(t)*velocity,v=Math.sin(t)*velocity
      c.beginPath()
      c.moveTo(u*age*1.38,(ground?-Math.abs(v)*1.75:v)*age+220*age*age)
      c.lineTo(u*(age+.058)*1.38,(ground?-Math.abs(v)*1.75:v)*(age+.058)+220*age*age)
      c.lineWidth=2*k;c.strokeStyle=c.fillStyle;c.stroke()
    }
    c.restore()
  }
  if(s.contact)draw(s.contact.x,s.contact.y,s.contact.z,(s.tick-s.contact.tick)/120)
  const p=m.players[s.keeper]
  if(s.dive?.u&&s.dive.tick!==undefined)draw(p.x,.1,p.z,(s.tick-s.dive.tick)/120-.62,true)
}
