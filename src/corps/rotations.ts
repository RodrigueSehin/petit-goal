import {Quat,Vec3} from 'playcanvas'

// Outils de rotation communs à la couche corps. Aucun état, aucune allocation
// par appel : les sorties sont fournies par l'appelant.
const part=new Vec3()
const reste=new Quat(),balance=new Quat(),tordu=new Quat()

/** Décompose q = balancement · torsion, la torsion étant la rotation autour
 * de `axe` (unitaire, repère local de l'os). Renvoie l'angle de torsion en
 * radians, dans ]−π, π]. Indéfini quand le balancement vaut 180°. */
export function separer(q:Quat,axe:Vec3,balancement:Quat,torsion:Quat){
 const d=q.x*axe.x+q.y*axe.y+q.z*axe.z
 const n=Math.hypot(d,q.w)
 if(n<1e-9)torsion.set(0,0,0,1)
 else{
  const s=q.w<0?-1/n:1/n
  torsion.set(axe.x*d*s,axe.y*d*s,axe.z*d*s,q.w*s)
 }
 // balancement = q · torsion⁻¹
 balancement.copy(torsion).conjugate()
 balancement.mul2(q,balancement)
 return 2*Math.atan2(torsion.x*axe.x+torsion.y*axe.y+torsion.z*axe.z,torsion.w)
}

/** Torsion de l'humérus, en radians : part autour de `axe` (unitaire, repère local de Arm au repos) de ce que q
 * ajoute à sa pose de flexion-abduction, c'est-à-dire à Rz·Rx tirés de ses angles d'Euler. Une rotation écrite
 * autour de X (flexion), de Z (abduction) ou des deux n'a donc aucune torsion, quelle que soit son amplitude, et
 * le reste (une rotation de l'angle d'Euler Y, petite) se sépare sans point indéfini. La séparation de q entier
 * par le plus court chemin (`separer`) trouvait une torsion dès que le bras, incliné de 20° au repos, tournait
 * autour de X : 32° à 80° de flexion, 139° bras levés à 165° (paradoxe de Codman). La manche, qui ne reçoit pas
 * la torsion, tournait d'autant autour du bras et traversait l'épaule à la touche. */
export function torsionBras(q:Quat,axe:Vec3){
 q.getEulerAngles(part)
 reste.setFromEulerAngles(part.x,0,part.z).invert().mul(q)
 return separer(reste,axe,balance,tordu)
}

/** Rotation de `angle` radians autour de `axe` unitaire. */
export function autour(axe:Vec3,angle:number,out:Quat){
 const s=Math.sin(angle/2)
 return out.set(axe.x*s,axe.y*s,axe.z*s,Math.cos(angle/2))
}

/** Transformation rigide (q, t) : composition parent · enfant. */
export function composer(qp:Quat,tp:Vec3,qe:Quat,te:Vec3,q:Quat,t:Vec3){
 qp.transformVector(te,part)
 t.add2(tp,part)
 q.mul2(qp,qe)
}

/** Exprime la transformation (q, t), donnée dans le repère de Body, dans le
 * repère du parent (qp, tp), lui aussi donné dans le repère de Body. */
export function exprimer(qp:Quat,tp:Vec3,q:Quat,t:Vec3,qLocal:Quat,tLocal:Vec3){
 qLocal.copy(qp).conjugate()
 part.sub2(t,tp)
 qLocal.transformVector(part,tLocal)
 qLocal.mul(q)
}

/** Amortisseur exact : fraction à parcourir pendant dt pour une constante de temps tau. */
export const fraction=(dt:number,tau:number)=>dt<=0?1:1-Math.exp(-dt/tau)

// Ressort critique à solution analytique, paramétré par la demi-vie de la
// réponse à un échelon. Le résultat ne dépend pas du nombre de sous-pas.
export class Spring {
 x=0;v=0
 readonly half:number
 /** Pulsation, et amortissement du dernier pas (recalculé seulement quand dt change). */
 private w:number;private dt=NaN;private e=1
 constructor(half:number){this.half=half;this.w=1.67835/half}
 follow(goal:number,dt:number){
  const w=this.w
  if(dt!==this.dt){this.dt=dt;this.e=Math.exp(-dt*w)}
  const e=this.e
  const a=this.x-goal,b=this.v+a*w
  this.x=goal+(a+b*dt)*e;this.v=(this.v-b*w*dt)*e
  return this.x
 }
}
