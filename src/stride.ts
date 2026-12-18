import { Quat, Vec3, type GraphNode } from 'playcanvas'
import type { Player } from './match'

type Limb = {leg: GraphNode, shin: GraphNode, upper: GraphNode, lower: GraphNode}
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
function state(r:Rig,p:Player,clock:number) {
  return {
    player:p, phase:(r.stride/tau%1+1)%1, speed:Math.hypot(p.vx,p.vz),
    clock, x:p.x, z:p.z, feet:[foot(),foot()]
  }
}
const memory = new WeakMap<GraphNode, ReturnType<typeof state>>()
// Réutilisés pendant l'appel synchrone uniquement. Les GraphNode copient les valeurs.
const hip = new Vec3(), forward = new Vec3(), rest = new Vec3(), knee = new Vec3()
const bodyInv = new Quat(), swing = new Quat(), orient = new Quat(), local = new Quat()

export function stridePose(r:Rig,p:Player,turn:number,clock:number,dt:number,owns:boolean) {
  let s=memory.get(r.entity)
  if (!s || s.player!==p || clock<s.clock || clock-s.clock>dt+.04 ||
      Math.hypot(p.x-s.x,p.z-s.z)>.18+8*dt) {
    s=state(r,p,clock)
    memory.set(r.entity,s)
  }
  const speed=Math.min(7.4,Math.hypot(p.vx,p.vz))
  const h=clamp(dt,0,.08)
  s.speed+=(speed-s.speed)*(1-Math.exp(-22*h))
  const pace=s.speed, active=smooth(clamp(pace/1.05,0,1))
  const run=smooth(clamp((pace-.55)/4.9,0,1))
  const cadence=(.825+.205*pace+(owns ? .115 : 0))*Math.sqrt(clamp(pace/.38,0,1))
  s.phase=(s.phase+h*cadence)%1
  s.clock=clock
  s.x=p.x
  s.z=p.z
  r.stride=s.phase*tau

  // Les deux pieds ont une demi-période de décalage. L'appui raccourcit
  // à mesure que la foulée s'allonge. Il reste un bref envol au sprint.
  const distance=pace/Math.max(.001,cadence)
  const span=owns ? .506 : .67
  const duty=distance<.0001 ? .58 : span*(1-Math.exp(-.58*distance/span))/distance
  const support=distance*duty
  const touch=.087-(owns ? .105 : .066)*active+support*.45
  const pulse=Math.cos(2*r.stride-tau*duty)
  const rhythm=Math.cos(r.stride+1.09)
  const breath=Math.sin(2.65*clock+p.id)
  const steering=Math.sin(turn)*active
  const bend=5+4.5*active+9*run+(owns?3:0)+1.1*breath
  const bank=-steering*(5+6*run)-rhythm*active*2.4
  const yaw=(2+6*run)*rhythm*active+5*steering
  // Le bassin reste bas pendant l'amorti, remonte entre deux appuis.
  const pelvis=.899-.041*active-.024*run-(owns ? .015*(1-active) : 0)-(.015+.019*run)*pulse*active
              +.003*breath*(1-active)
  const origin=r.entity.getLocalPosition()
  r.entity.setLocalPosition(origin.x,pelvis-.91,origin.z)
  r.body.setLocalEulerAngles(bend,yaw,bank)
  r.head.setLocalEulerAngles(-bend*.71+(owns?6:0)+breath*.9,-yaw*.73+9*steering,-bank*.71)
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
    const returnArc=sweep*(1-2*t)/(1+(owns?24:11)*sweep*smooth(t))
    const travel=t===0 ? touch-distance*phase :
      touch-support*(1-smooth(t))-(distance-support)*returnArc
    const u=travel+(.012*side+(owns&&side<0 ? .095 : 0))*(1-active)
    const lift=(.087+.218*run)*arc*arc*(1+.41*Math.cos(t*Math.PI))*active
    const lane=side*(.146-.025*run-(owns ? .024 : 0)+.016*arc)
    const x=p.x+lane*cs+u*sn, z=p.z-lane*sn+u*cs
    const toe=heading+side*(.07-.035*run-(owns ? .13 : 0))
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
    swing.setFromDirections(rest.normalize(),knee.normalize())
    orient.setFromAxisAngle(Vec3.UP,wrap(foot.yaw-heading)*deg)
    local.mul2(bodyInv,orient).mul(swing)
    leg.setLocalRotation(local)
    // La rotation globale du tibia vient du profil de la semelle.
    orient.setFromAxisAngle(Vec3.RIGHT,(j-zero)*increment*deg)
    local.mul2(swing.invert(),orient)
    shin.setLocalRotation(local)

    // Balancier du bras opposé et retour du coude sous le menton.
    const beat=side*rhythm*active
    upper.setLocalEulerAngles(-4-12*run+beat*(18+26*run),-side*7,
                              side*(3.5+5*active+3*run)-3*steering)
    lower.setLocalEulerAngles(-18-18*active-30*run+beat*10-3*breath,-side*9,side*2)
  }
}
