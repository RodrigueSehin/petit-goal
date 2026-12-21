import {keeperAt,type Spot} from './shootout/physics.ts'
import type {Pitch} from './match.ts'
import type {Vec3} from 'playcanvas'

// Même horloge en direct et au ralenti. Au sol le joueur ne doit pas
// glisser avec la capsule de collision qui revient vers le centre du but.
export const LAND=.78,RISE=.8
const ease=(u:number)=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
export function recovery(t:number){
  const u=(t-LAND)/RISE
  // Poids au-dessus du pied d'appui, redressement, puis second pas.
  // Les distances sont exprimées depuis la hanche à la réception.
  const forward=.21*ease(u/.56)-.105*ease((u-.56)/.44)
  const across=.035*ease(u/.11)-.435*ease((u-.10)/.86)
  return {u,forward,across,under:ease((u-.11)/.43),over:ease((u-.55)/.34)}
}
export function recoverPosition(root:Vec3,s:Spot,pitch:Pitch,t:number){
  if(!s.dive?.u||t<LAND)return
  // À cette date la correction du plongeon tardif est déjà terminée.
  const landing=keeperAt(s,pitch,s.tick-120*(t-LAND)).hip
  const sign=s.team?-1:1,{forward,across}=recovery(t)
  root.x=landing.x-sign*forward
  root.z=landing.z+sign*s.dive.u*across
}
