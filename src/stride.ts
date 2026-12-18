import { Quat, Vec3, type GraphNode } from 'playcanvas'
import type { Player } from './match'

type Limb = {leg: GraphNode, shin: GraphNode, upper: GraphNode, lower: GraphNode}
type Motion = Pick<Player, 'id'|'x'|'z'|'vx'|'vz'>
type Rig = {
  entity: GraphNode, body: GraphNode, head: GraphNode, limbs: Limb[], stride: number, run: number
}
const tau = 2 * Math.PI, deg = 180 / Math.PI
const clamp = (a: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, a))
const smooth = (x: number) => x * x * (3 - 2 * x)
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

// Profil convexe (hauteur, profondeur), en mètres depuis le pivot du tibia.
// Les deux chaussures du GLB ont la même semelle. Aucun pivot de cheville.
// H = distance verticale du genou au sol. Dans un roulement sans glissement,
// le déplacement longitudinal du genou par radian est précisément H.
const sole = [
  [.461,-.108], [.47,-.099], [.47163,-.08842], [.47412,-.05829],
  [.47496,-.01319], [.475,.04], [.47438,.09319], [.46775,.13829],
  [.45387,.16842], [.446,.179], [.437,.19]
]
const zero = 160, count = 481, increment = 1 / 200
const height = new Float64Array(count), roll = new Float64Array(count)
for (let k=0; k<count; k++) {
  const a = (k-zero)*increment
  height[k] = Math.max(...sole.map(([h,z]) => h*Math.cos(a)+z*Math.sin(a)))
  if (k) roll[k] = roll[k-1] + (height[k]+height[k-1])*.5*increment
}
const datum = roll[zero]
for (let k=0; k<count; k++) roll[k] -= datum

// Intersection du cercle de la cuisse avec la trajectoire du genou.
// En partant du talon relevé, on trouve la solution genou vers l'avant.
function solve(lengthSq:number, up:number, forward:number) {
  const error = (k:number) => (up-height[k])**2+(forward+roll[k])**2-lengthSq
  let hi = count-1, lo = hi
  while (lo>0 && error(lo)>0) {
    hi=lo
    lo=Math.max(0,lo-12)
  }
  while (hi-lo>1) {
    const m=(hi+lo)>>1
    if (error(m)>0) hi=m
    else lo=m
  }
  const e=error(lo)
  return hi===lo ? lo : lo + clamp(-e/(error(hi)-e||1),0,1)
}

function foot() {
  return {x:0,z:0,yaw:0,locked:false,dx:0,dz:0,twist:0}
}
function state(r:Rig,p:Motion,clock:number) {
  return {
    player:p, phase:(r.stride/tau%1+1)%1, speed:Math.hypot(p.vx,p.vz),
    clock, x:p.x, z:p.z, feet:[foot(),foot()], lean:0, drive:0, possession:0
  }
}
// Trajectoires de la jambe libre dans le plan de course. Les angles absolus
// évitent de cumuler la flexion du bassin et du genou. Un huitième du retour
// sépare chaque pose. La réception revient sur la semelle calculée ci-dessus.
const thighArc=[-3,13,4,-14,-49,-73,-61,-39,-32]
const calfArc=[56,60,89,105,79,41,9,-13,-5]
const ramp=(v:number)=>smooth(clamp(v,0,1))
function keyframe(values:number[],t:number){
  const u=8*t,i=Math.min(7,Math.floor(u)),s=u-i
  const a=values[Math.max(0,i-1)],b=values[i],c=values[i+1],d=values[Math.min(8,i+2)]
  return b+.5*s*((c-a)+s*((2*a-5*b+4*c-d)+s*(3*(b-c)+d-a)))
}
const memory = new WeakMap<GraphNode, ReturnType<typeof state>>()
// Réutilisés pendant l'appel synchrone uniquement. Les GraphNode copient les valeurs.
const hip = new Vec3(), forward = new Vec3(), rest = new Vec3(), knee = new Vec3()
const bodyInv = new Quat(), swing = new Quat(), orient = new Quat(), local = new Quat()

export function stridePose(r:Rig,p:Motion,turn:number,clock:number,dt:number,owns:boolean,phase?:number) {
  let s=memory.get(r.entity)
  if (phase!==undefined || !s || s.player!==p || clock<s.clock || clock-s.clock>dt+.04 ||
      Math.hypot(p.x-s.x,p.z-s.z)>.18+8*dt) {
    s=state(r,p,clock)
    s.possession=Number(owns)
    // Une pose échantillonnée en célébration ne touche pas à l'appui du match.
    if(phase!==undefined){
      s.phase=(phase%1+1)%1
      s.lean=clamp(turn,-1,1)
    }else memory.set(r.entity,s)
  }
  const speed=Math.min(7.4,Math.hypot(p.vx,p.vz))
  const h=clamp(dt,0,.08)
  // Un départ bas, puis le redressement au freinage. La rotation du corps
  // commence par le regard et se dissipe sur plusieurs appuis après le virage.
  const effort=clamp((speed-s.speed)/1.4,-1,1)
  s.drive+=(effort-s.drive)*(1-Math.exp(-13*h))
  s.lean+=(clamp(wrap(turn)*1.7,-1,1)-s.lean)*(1-Math.exp(-17*h))
  s.possession+=(Number(owns)-s.possession)*(1-Math.exp(-18*h))
  s.speed+=(speed-s.speed)*(1-Math.exp(-23*h))
  const pace=s.speed, active=smooth(clamp(pace/1.05,0,1))
  const run=smooth(clamp((pace-.55)/4.9,0,1))
  const control=s.possession
  const sprint=ramp((pace-1.34)/3.48)
  const cadence=(.82+.203*pace-.046*Math.max(0,pace-5.8)+.16*run+.165*control+.09*Math.abs(s.lean))*Math.sqrt(clamp(pace/.38,0,1))
  s.phase=(s.phase+h*cadence)%1
  s.clock=clock
  s.x=p.x
  s.z=p.z
  r.stride=s.phase*tau

  // Les deux pieds ont une demi-période de décalage. L'appui raccourcit
  // à mesure que la foulée s'allonge. Il reste un bref envol au sprint.
  const distance=pace/Math.max(.001,cadence)
  const span=.686-.18*control-.05*Math.abs(s.lean)
  const duty=distance<.0001 ? .58 : span*(1-Math.exp(-.58*distance/span))/distance
  const support=distance*duty
  const touch=.087-(.066+.039*control)*active+support*.45
  const pulse=Math.cos(2*r.stride-tau*duty)
  const rhythm=Math.cos(r.stride+1.47)
  const breath=Math.sin(2.65*clock+p.id)
  const steering=s.lean*active
  const drive=s.drive*active
  const bend=4.8+5*active+11*run+2.7*control+9*drive+1.2*breath-1.7*pulse*active
  const bank=-steering*(8+9*run)-rhythm*active*(2.8+1.3*run)
  const yaw=(3.3+8*run)*rhythm*active+7*steering+1.4*breath*(1-active)
  // Le bassin reste bas pendant l'amorti, remonte entre deux appuis.
  const pelvis=.899-.042*active-.025*run-.015*control*(1-active)-(.015+.018*run)*pulse*active
              +.003*breath*(1-active)-.027*Math.abs(steering)-.024*Math.abs(drive)
  const origin=r.entity.getLocalPosition()
  r.entity.setLocalPosition(origin.x,pelvis-.91,origin.z)
  r.body.setLocalEulerAngles(bend,yaw,bank)
  r.head.setLocalEulerAngles(-bend*.75+5.5*control+breath*.9+1.25*active*Math.sin(2*r.stride),
    -yaw*.81+14*steering+2.8*(1-active)*Math.sin(clock*.94+p.id),-bank*.74)
  const torso=r.body.getLocalRotation()
  bodyInv.copy(torso).invert()
  r.entity.getLocalRotation().transformVector(Vec3.FORWARD,forward)
  // PlayCanvas définit FORWARD sur -Z. Le GLB regarde vers +Z.
  const heading=Math.atan2(-forward.x,-forward.z)
  const sn=Math.sin(heading),cs=Math.cos(heading)
  for(let k=0;k<2;k++) {
    const {leg,shin,upper,lower}=r.limbs[k]
    const side=k===0?1:-1, phase=(s.phase+k*.5)%1
    const foot=s.feet[k]
    const t=clamp((phase-duty)/(1-duty),0,1)
    const arc=Math.sin(Math.PI*t)
    // Le pied libre revient sous la hanche, puis se déplie vers l'avant.
    // Le polynôme donne une vitesse tangentielle nulle au sol aux deux extrémités.
    const sweep=t*(1-t)
    const returnArc=sweep*(1-2*t)/(1+(11+13*control)*sweep*smooth(t))
    const travel=t===0 ? touch-distance*phase :
      touch-support*(1-smooth(t))-(distance-support)*returnArc
    const u=travel+(.012*side+(side<0 ? .095*control : 0))*(1-active)
    const lift=(.087+.218*run)*arc*arc*(1+.41*Math.cos(t*Math.PI))*active
    const lane=side*(.146-.025*run-.024*control+.016*arc+.061*Math.abs(steering))
    const x=p.x+lane*cs+u*sn, z=p.z-lane*sn+u*cs
    const toe=heading+side*(.07-.035*run-.13*control)
    const stance=t===0 && speed>.012
    if (foot.locked && !stance) {
      // Libérer progressivement l'écart accumulé en tournant sur ce pied.
      foot.dx=foot.x-x
      foot.dz=foot.z-z
      foot.twist=wrap(foot.yaw-toe)
    }
    if (!foot.locked || !stance) {
      const carry=stance ? 0 : (1-smooth(clamp(t*5,0,1)))*active
      foot.x=x+foot.dx*carry
      foot.z=z+foot.dz*carry
      foot.yaw=toe+foot.twist*carry
    }
    // Une collision ou un demi-tour peut rendre l'ancien appui inaccessible.
    const drift=Math.hypot(foot.x-x,foot.z-z)
    const margin=.065*clamp(pace/.15,0,1)
    if(drift>margin && drift>0) {
      foot.x=x+(foot.x-x)*margin/drift
      foot.z=z+(foot.z-z)*margin/drift
    }
    foot.yaw=toe+clamp(wrap(foot.yaw-toe),-.34,.34)
    foot.locked=stance

    torso.transformVector(leg.getLocalPosition(),hip)
    const dx=foot.x-(p.x+hip.x*cs+hip.z*sn)
    const dz=foot.z-(p.z-hip.x*sn+hip.z*cs)
    const a=Math.sin(foot.yaw), b=Math.cos(foot.yaw)
    const lateral=dx*b-dz*a, longitudinal=dx*a+dz*b
    const up=pelvis+hip.y-lift
    rest.copy(shin.getLocalPosition())
    const j=solve(rest.lengthSq()-lateral*lateral,up,longitudinal)
    const i=Math.min(count-2,Math.floor(j)), f=j-i
    knee.set(lateral,height[i]+f*(height[i+1]-height[i])-up,
             longitudinal+roll[i]+f*(roll[i+1]-roll[i]))
    let shinAngle=(j-zero)*increment*deg
    if (t>0 && sprint>0) {
      // Après la poussée, la cuisse part derrière, le talon remonte en premier.
      // Le genou mène ensuite le retour, puis le pied s'ouvre pour poser le talon.
      const weight=sprint*ramp(t/.185)*ramp((.885-t)/.24)
      const angle=Math.atan2(-knee.z,-knee.y)
      const target=(keyframe(thighArc,t)+control*(ramp((t-.36)*4)*7-3))/deg
      const thigh=angle+(target-angle)*weight
      const reach=Math.sqrt(Math.max(0,rest.lengthSq()-lateral*lateral))
      knee.set(lateral,-Math.cos(thigh)*reach,-Math.sin(thigh)*reach)
      const shinTarget=keyframe(calfArc,t)+control*(4-8*ramp((.5-t)*5))
      shinAngle+=(shinTarget-shinAngle)*weight
      // Au premier instant du retour, un bassin bas en sortie de virage
      // peut ramener la pointe dans la terre. Relever le talon juste assez
      // pour dégager la semelle en conservant le genou et la longueur du tibia.
      if(t<.33 && shinAngle>23 && shinAngle<90){
        const clearance=pelvis+hip.y+knee.y-.012*arc*arc
        let lo=Math.floor(zero+shinAngle/(deg*increment)),hi=count-1
        if(clearance<height[lo]-(height[lo]-height[lo+1])*(zero+shinAngle/(deg*increment)-lo)){
          while(hi-lo>1){
            const m=(hi+lo)>>1
            if(height[m]>clearance)lo=m
            else hi=m
          }
          shinAngle=(lo-zero+(height[lo]-clearance)/(height[lo]-height[hi]))*increment*deg
        }
      }
    }
    swing.setFromDirections(rest.normalize(),knee.normalize())
    orient.setFromAxisAngle(Vec3.UP,wrap(foot.yaw-heading)*deg)
    local.mul2(bodyInv,orient).mul(swing)
    leg.setLocalRotation(local)
    // La rotation globale du tibia vient du profil de la semelle.
    orient.setFromAxisAngle(Vec3.RIGHT,shinAngle)
    local.mul2(swing.invert(),orient)
    shin.setLocalRotation(local)

    // Le coude recule franchement en poussée. Sur le retour, l'avant-bras
    // se replie plus tard et la main remonte devant la poitrine, vers l'axe.
    const beat=side*rhythm*active
    const delayed=side*Math.cos(r.stride+1.02)*active
    const inward=Math.max(0,-beat)
    const pump=20+32*run+6*Math.abs(drive)-4*control
    const flare=3+2.5*active+6*control+11*Math.abs(steering)+4*inward
    upper.setLocalEulerAngles(-5+beat*pump+9*Math.max(0,beat)*run+2*breath*(1-active),
      -side*(5+8*inward+6*run)-6*steering,side*flare-7*steering)
    lower.setLocalEulerAngles(-19-24*active-31*run+13*delayed+7*Math.max(0,delayed)*run-4*breath*(1-active),
      -side*(7+8*inward),-side*(1+5*run))
  }
}


// Même profil de chaussure pour les appuis chorégraphiés, en coordonnées
// locales de la racine. Les positions transversales sont partagées entre le
// tibia et la cuisse pour laisser les genoux libres en croisant les pas.
export function placeShoe(body:GraphNode,limb:Limb,pelvis:number,x:number,z:number,lift:number) {
  const {leg,shin}=limb
  const torso=body.getLocalRotation()
  torso.transformVector(leg.getLocalPosition(),hip)
  bodyInv.copy(torso).invert()
  rest.copy(shin.getLocalPosition())
  const across=x-hip.x,along=z-hip.z,up=pelvis+hip.y-lift
  const slope=Math.atan2(across,up)
  const vertical=Math.hypot(across,up)-.049*Math.abs(Math.sin(slope))
  const j=solve(rest.lengthSq(),vertical,along)
  const i=Math.min(count-2,Math.floor(j)), f=j-i
  knee.set(0,height[i]+f*(height[i+1]-height[i])-vertical,
           along+roll[i]+f*(roll[i+1]-roll[i]))
  swing.setFromDirections(rest.normalize(),knee.normalize())
  orient.setFromAxisAngle(Vec3.BACK,slope*deg)
  local.mul2(bodyInv,orient).mul(swing)
  leg.setLocalRotation(local)
  orient.setFromAxisAngle(Vec3.RIGHT,(j-zero)*increment*deg)
  local.mul2(swing.invert(),orient)
  shin.setLocalRotation(local)
}
