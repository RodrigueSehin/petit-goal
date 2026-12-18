import { Quat, Vec3, type GraphNode } from 'playcanvas'
import {planted} from './sole.ts'
import {corpsDe} from './corps/index.ts'
import {lacetBassin} from './corps/tronc.ts'
import type { Player } from './match'

type Limb = {leg: GraphNode, shin: GraphNode, upper: GraphNode, lower: GraphNode}
type Motion = Pick<Player, 'id'|'x'|'z'|'vx'|'vz'>
type Ball = Readonly<{x:number,y:number,z:number}>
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
  // Quand un virage ou une accélération épuisent l'extension du genou,
  // conserver le point le plus proche de l'arc. Le talon se libère au lieu
  // d'inverser brutalement la jambe vers l'autre branche de la solution.
  if(lo===0&&error(lo)>0){
    hi=count-1
    while(hi-lo>2){
      const step=Math.floor((hi-lo)/3)
      if(error(lo+step)<error(hi-step))hi-=step
      else lo+=step
    }
    return (lo+hi)*.5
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
    clock, x:p.x, z:p.z, feet:[foot(),foot()], lean:0, drive:0, possession:0,
    headTurn:0, chest:0, touch:0,ballAcross:0,ballAlong:0,
    // Vitesse de l'image d'avant, puis mémoire de la vitesse perdue (frein) et gagnée (élan).
    raw:Math.hypot(p.vx,p.vz), frein:0, elan:0
  }
}
// Trajectoires de la jambe libre dans le plan de course. Les angles absolus
// évitent de cumuler la flexion du bassin et du genou. Un huitième du retour
// sépare chaque pose. La réception revient sur la semelle calculée ci-dessus.
const thighArc=[17,28,14,-15,-49,-73,-61,-39,-32]
const calfArc=[49,52,85,104,80,41,9,-13,-5]
// Amplitude, retard du coude, ouverture des bras. Ces écarts sont conservés
// entre deux matchs pour rendre les silhouettes reconnaissables en mouvement.
const style=[
  [1.02,.08,0],[.95,-.06,-1],[1.03,.14,2],
  [1.05,-.04,1],[.98,.05,-2],[.96,.16,3],
  [1.04,.02,1],[.95,-.08,-1]
]
const ramp=(v:number)=>smooth(clamp(v,0,1))
function keyframe(values:number[],t:number){
  const u=8*t,i=Math.min(7,Math.floor(u)),s=u-i
  const a=values[Math.max(0,i-1)],b=values[i],c=values[i+1],d=values[Math.min(8,i+2)]
  return b+.5*s*((c-a)+s*((2*a-5*b+4*c-d)+s*(3*(b-c)+d-a)))
}
/** Suite du mouvement après un arrêt et un départ : durée de la trace en secondes, vitesse qui vaut 1, effets en mètres et en degrés. */
export const FREIN={duree:.36,vitesse:5.5,bassin:.065,dos:9}
export const ELAN={duree:.3,vitesse:5.5,bassin:.035,dos:6}
const memory = new WeakMap<GraphNode, ReturnType<typeof state>>()
// Réutilisés pendant l'appel synchrone uniquement. Les GraphNode copient les valeurs.
const hip = new Vec3(), forward = new Vec3(), rest = new Vec3(), knee = new Vec3()
const bodyInv = new Quat(), swing = new Quat(), orient = new Quat(), local = new Quat()

// Cible commune à la petite touche et au tir. La pointe remplace la
// cheville absente du modèle. La loi des cosinus fournit les deux angles
// absolus dans le plan de la chaussure. La cuisse fléchit vers l'avant.
const toeLength=Math.hypot(.407,.19),toeOffset=Math.atan2(.19,.407)
export function aimToe(rest:Vec3,lateral:number,down:number,z:number,out:Vec3,weight=1){
  const across=clamp(lateral,-.31,.31)
  const a=Math.sqrt(rest.lengthSq()-across*across),b=toeLength
  const d=clamp(Math.hypot(down,z),Math.abs(a-b)+.008,a+b-.004)
  const axis=Math.atan2(-z,down)
  let thigh=axis-Math.acos(clamp((d*d+a*a-b*b)/(2*a*d),-1,1))
  if(weight<1){
    const start=Math.atan2(-out.z,-out.y)
    thigh=start+(thigh-start)*weight
  }
  out.set(across,-Math.cos(thigh)*a,-Math.sin(thigh)*a)
  return (axis+Math.acos(clamp((d*d+b*b-a*a)/(2*b*d),-1,1))+toeOffset)*deg
}

export function stridePose(r:Rig,p:Motion,turn:number,clock:number,dt:number,owns:boolean,
  phase?:number,ball?:Ball,dribblePhase?:number) {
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
  const effort=clamp((speed-s.speed)/.84,-1,1)
  s.drive+=(effort-s.drive)*(1-Math.exp(-15*h))
  s.lean+=(clamp(wrap(turn)*1.7,-1,1)-s.lean)*(1-Math.exp(-17*h))
  s.chest+=(s.lean-s.chest)*(1-Math.exp(-11*h))
  s.headTurn+=(clamp(wrap(turn)*2.3,-1,1)-s.headTurn)*(1-Math.exp(-30*h))
  s.possession+=(Number(owns)-s.possession)*(1-Math.exp(-18*h))
  s.speed+=(speed-s.speed)*(1-Math.exp(-23*h))
  // La simulation arrête ou lance un joueur en un dixième de seconde. Le corps, lui, garde la trace de la
  // vitesse perdue ou gagnée pendant quelques dixièmes : 1 pour un arrêt ou un départ à pleine vitesse.
  const dv=speed-s.raw
  s.raw=speed
  s.frein=clamp(s.frein*Math.exp(-h/FREIN.duree)+Math.max(0,-dv)/FREIN.vitesse,0,1.15)
  s.elan=clamp(s.elan*Math.exp(-h/ELAN.duree)+Math.max(0,dv)/ELAN.vitesse,0,1.15)
  const pace=s.speed, active=smooth(clamp(pace/1.05,0,1))
  const run=smooth(clamp((pace-.55)/4.9,0,1))
  const control=s.possession
  const sprint=ramp((pace-1.34)/3.48)
  const walk=active*(1-run)
  const [power,lag,width]=style[p.id]??style[0]
  let cadence=(.79+.21*pace-.051*Math.max(0,pace-5.8)+.16*run+.165*control+.09*Math.abs(s.lean))*Math.sqrt(clamp(pace/.38,0,1))
  // À pleine vitesse recaler progressivement la touche sur le creux de
  // l'aller-retour du ballon. Le pied le plus proche du geste prend la main.
  if(owns&&ball&&dribblePhase!==undefined){
    const freq=pace*2.3/tau
    const gap=dribblePhase/tau+.835-s.phase-h*freq
    const delta=gap-.5*Math.round(gap*2)
    cadence+=(freq+clamp(delta*5,-.28,.34)-cadence)*ramp((pace-3.2)/1.7)*control
  }
  s.phase=(s.phase+h*cadence)%1
  s.clock=clock
  s.x=p.x
  s.z=p.z
  r.stride=s.phase*tau

  // Les deux pieds ont une demi-période de décalage. L'appui raccourcit
  // à mesure que la foulée s'allonge. Il reste un bref envol au sprint.
  const distance=pace/Math.max(.001,cadence)
  const span=.686-.18*control-.05*Math.abs(s.lean)+.076*sprint
  const duty=distance<.0001 ? .58 : span*(1-Math.exp(-.58*distance/span))/distance
  const support=distance*duty
  const touch=.087-(.066+.039*control)*active+support*.45-.036*walk-.044*s.drive*active-.043*sprint
  const pulse=Math.cos(2*r.stride-tau*duty)
  const rhythm=Math.cos(r.stride+1.47)
  const breath=Math.sin(2.65*clock+p.id)
  const steering=s.lean*active
  const drive=s.drive*active
  const sway=Math.sin(r.stride-.54)
  // Avec la couche corps, Body porte le bassin : la hanche avance avec sa jambe, et le thorax tourne à
  // l'opposé dans src/corps/tronc.ts. Sans elle (ancien modèle, étages coupés), rien ne change.
  const corps=corpsDe(r.entity),vivant=!!corps?.actif&&corps.reglages.etages
  const frein=vivant?s.frein:0,elan=vivant?s.elan:0
  // À l'arrêt le bassin s'assoit et le dos se cabre, au départ le corps plonge.
  const bend=4.8+3*active+13*run+2.7*control+12*drive+1.2*breath-2.25*pulse*active-FREIN.dos*frein+ELAN.dos*elan
  // Lacet de Body : celui du bassin avec la couche corps, celui de tout le tronc sans elle.
  const roulis=sway*active*(3.3+1.1*run)
  const lacet=vivant?lacetBassin(pace,r.stride):(5.8+6*run)*Math.cos(r.stride+1.21)*active
  if(vivant){
    const f=corps!.demande.foulee
    f.connue=true;f.lacet=lacet;f.roulis=roulis;f.vitesse=pace;f.frein=frein;f.elan=elan
  }
  const bank=-(.7*steering+.3*s.chest*active)*(9+10*run)+roulis
  const yaw=lacet+8*s.chest*active+1.4*breath*(1-active)
  // Le bassin reste bas pendant l'amorti, remonte entre deux appuis.
  const pelvis=.899-.042*active-.025*run-.015*control*(1-active)-(.015+.018*run)*pulse*active
              +.003*breath*(1-active)-.027*Math.abs(steering)-.027*Math.abs(drive)
              +.023*walk*(1-control)-FREIN.bassin*Math.min(1,frein)-ELAN.bassin*Math.min(1,elan)
  const origin=r.entity.getLocalPosition()
  r.entity.setLocalPosition(origin.x,pelvis-.91,origin.z)
  r.body.setLocalEulerAngles(bend,yaw,bank)
  const torso=r.body.getLocalRotation()
  bodyInv.copy(torso).invert()
  r.entity.getLocalRotation().transformVector(Vec3.FORWARD,forward)
  // PlayCanvas définit FORWARD sur -Z. Le GLB regarde vers +Z.
  const heading=Math.atan2(-forward.x,-forward.z)
  const sn=Math.sin(heading),cs=Math.cos(heading)
  // Conserver le dernier contact en coordonnées locales quelques centièmes
  // de seconde. Le changement de propriétaire ne tire pas la jambe en arrière.
  if(ball&&owns){
    s.ballAcross=(ball.x-p.x)*cs-(ball.z-p.z)*sn
    s.ballAlong=(ball.x-p.x)*sn+(ball.z-p.z)*cs
  }
  const {ballAcross,ballAlong}=s
  const near=owns&&ball?ramp((ballAlong-.24)/.18)*ramp((.9-ballAlong)/.18)*
    ramp((.42-Math.abs(ballAcross))/.22)*ramp((.42-ball.y)/.18):0
  s.touch+=(near-s.touch)*(1-Math.exp(-28*h))
  const look=s.touch*(.6+.4*Math.sin(4.8*clock+p.id))
  r.head.setLocalEulerAngles(-bend*.78+4*control+5*look+breath*.9+1.25*active*Math.sin(2*r.stride),
    -yaw*.81+16*s.headTurn+20*look*ballAcross+3.8*(1-active)*Math.sin(clock*.94+p.id),-bank*.74)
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
    const u=travel+(.012*side+(side<0 ? .144*control : 0))*(1-active)
    const lift=(.061+.244*run)*arc*arc*(1+.41*Math.cos(t*Math.PI))*active
    const tap=active*control*s.touch*ramp((t-.51)/.22)*ramp((1-t)/.125)
    let lane=side*(.136-.015*run-.024*control+.016*arc+.061*Math.abs(steering))
    lane+=clamp(ballAcross+side*.054-lane,-.085,.085)*tap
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
    planted.set(shin,{x:foot.x,z:foot.z,yaw:foot.yaw,planted:stance,phase:phase/duty,braking:s.drive<-.09})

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
    if (t>0 && (sprint>0||walk>0)) {
      // Après la poussée, la cuisse part derrière, le talon remonte en premier.
      // Le genou mène ensuite le retour, puis le pied s'ouvre pour poser le talon.
      const extension=.32*walk*ramp((.37-t)/.22)
      const weight=(sprint+(1-sprint)*extension)*ramp(t/.185)*ramp((.885-t)/.24)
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
    if(tap>.0001){
      // Pointe de la chaussure au bord de la sphère. La cible est relevée
      // pendant le retour puis redescend avant que le pied ne se verrouille.
      const y=.112+.065*ramp((.89-t)/.23)
      const bx=ballAcross*cs+ballAlong*sn,bz=ballAlong*cs-ballAcross*sn
      const along=bx*a+bz*b
      const across=(bx+p.x-foot.x)*b-(bz+p.z-foot.z)*a
      const front=along-Math.sqrt(Math.max(.01,.217**2-across**2-(.2115-y)**2))
      const hipOffset=(foot.x-p.x)*a+(foot.z-p.z)*b-longitudinal
      const z=clamp(front-hipOffset,.18,.51)
      const shinTarget=aimToe(rest,lateral,pelvis+hip.y-y,z,knee,tap)
      shinAngle+=(shinTarget-shinAngle)*tap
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
    const beat=side*(rhythm-.064*Math.sin(3*r.stride))*active
    const delayed=side*Math.cos(r.stride+.99-lag)*active
    const inward=Math.max(0,-beat)
    const pump=(17+37*run+7*Math.abs(drive)-4*control)*power
    const flare=2+width+1.5*active+6*control+13*Math.abs(s.chest)+5*inward
    const shrug=side*Math.sin(r.stride+.77)*active
    upper.setLocalPosition(side*.205,.404+.004*breath+.012*shrug+.006*drive,
      -(.015-.004*walk)*beat+.008*steering*side)
    upper.setLocalEulerAngles(-4+11*walk+beat*pump+16*Math.max(0,beat)*run+2*breath*(1-active),
      -side*(4+7*inward+6*run)-6*steering,side*flare-9*steering)
    // Le coude se ferme avec la vitesse et ne se rouvre que peu derrière : 64 à 96° en course.
    lower.setLocalEulerAngles(-19-7*active-58*run+3*walk+(8+4*run)*delayed+8*Math.max(0,beat)*run-4*breath*(1-active),
      -side*(6+8*inward+5*delayed),-side*(1+4*run+4*shrug))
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
