// Axe de tir fixe. La visée ne déplace ni le cadre ni la ligne d'horizon.
export const DISTANCE=24, EYE=5.98, PITCH_TARGET=-.44
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))
export function penaltyLens(aspect:number){
  // À 16/9, la cage occupe environ 37 % de l'image. Garder de la marge
  // pour l'élan à droite sur les écrans étroits.
  const focal=Math.min(2.81,2.76*aspect)
  return {distance:DISTANCE,eye:EYE,target:PITCH_TARGET,fov:2*Math.atan(.5/focal)*180/Math.PI}
}

export function penaltyRun(phase:number,aspect:number){
  const t=clamp(phase,0,1)
  const u=t*t*(2-t)
  const wide=clamp((aspect-.72)*1.2,0,1)
  const z=.14+(.93+wide*.69)*(1-u)
  const back=.54+1.5*(1-u)
  const bank=Math.sin(t*Math.PI)
  const yaw=(1-u)*.71
  const step=Math.sin(t*2*Math.PI)
  const strike=clamp((t-.71)/.29,0,1)
  const pull=Math.sin(strike*Math.PI)
  return {z,back,bank,yaw,step,strike,pull}
}

// Coordonnées du milieu de la base d'une bulle. Le tir reste lisible même
// quand la zone entre le score et les outils ne suffit pas en paysage.
export function penaltyCaption(w:number,h:number,barY:number,width:number,height:number){
  const border=6+width*.024
  const underBar=barY-14-border
  const safeTop=w>h&&w-width>650?12:Math.max(125,h*.15)
  if(underBar-height-border>=safeTop)
    return {x:w*.5,y:Math.min(underBar,safeTop+height+border+12)}
  // Dans ce cadre le ballon est à 70 % et le tireur sur la droite.
  // Le texte reste côté gauche, entre la cage et le ballon.
  return {x:Math.max(width*.5+10,w*.31),y:h*(w<=h?.557:.61)}
}

// La tribune est à plus de 6,5 m. Rester entre elle et la cage, assez haut
// pour que le point de penalty soit visible au-dessus de la transversale.
export function guardLens(aspect:number){
  return {distance:-5.45,eye:5.5,target:1.08,
    fov:2*Math.atan(Math.max(.44,.55/aspect))*180/Math.PI}
}
export function penaltyEntry(ticks:number){
  const elapsed=(300-ticks)/120
  const ease=(u:number)=>{const f=clamp(u,0,1);return f*f*(3-2*f)}
  const retreat=ease((elapsed-.68)/1.22)
  return {retreat,step:Math.sin(retreat*Math.PI*4)*Math.sin(Math.PI*retreat),
    bend:ease(elapsed/.48)*(1-ease((elapsed-.51)/.45)),
    ball:.81*(1-ease(elapsed/.56)),look:ease((elapsed-1.37)/.53)*(1-ease((elapsed-2.08)/.42))}
}
