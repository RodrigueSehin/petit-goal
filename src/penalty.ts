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
