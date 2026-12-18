// Axe de tir fixe. La visée ne déplace ni le cadre ni la ligne d'horizon.
export const DISTANCE=19.6, EYE=7.68, PITCH_TARGET=-.08
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))
export function penaltyLens(aspect:number){
  // À 16/9, la cage occupe environ 45 % de l'image. Garder de la marge
  // pour l'élan à droite sur les écrans étroits.
  const focal=Math.min(3.38,3.19*aspect)
  return {distance:DISTANCE,eye:EYE,target:PITCH_TARGET,fov:2*Math.atan(.5/focal)*180/Math.PI}
}

export function penaltyRun(phase:number,aspect:number){
  const t=clamp(phase,0,1)
  const u=t*t*(2-t)
  const wide=clamp((aspect-.72)*1.2,0,1)
  const z=.14+(.94+wide*.57)*(1-u)
  const back=.54+1.08*(1-u)
  const bank=Math.sin(t*Math.PI)
  const yaw=(1-u)*.71
  const step=Math.sin(t*2*Math.PI)
  const strike=clamp((t-.71)/.29,0,1)
  const pull=Math.sin(strike*Math.PI)
  return {z,back,bank,yaw,step,strike,pull}
}
