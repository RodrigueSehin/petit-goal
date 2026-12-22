import {english,onLanguageChange} from './i18n.ts'
import type {Match} from './match.ts'

export const TOP=1
const cameraLabels=()=>english?['Three-quarter view','Overhead view','Side view']:['Vue trois quarts','Vue de dessus','Vue de côté']
export const viewNames=cameraLabels()
onLanguageChange(()=>Object.assign(viewNames,cameraLabels()))
export function cameraChoice(store?:Pick<Storage,'getItem'>){
  try{
    const n=store?.getItem('pg.camera')
    if(store?.getItem('pg.camera.chosen')==='1'&&n&&/^[012]$/.test(n))return Number(n)
  }catch{}
  return TOP
}
export function keepCamera(view:number,store?:Pick<Storage,'setItem'>){
  try{
    store?.setItem('pg.camera',String(view))
    store?.setItem('pg.camera.chosen','1')
  }catch{}
}

type Point={x:number;z:number;y?:number}
const angle=47*Math.PI/180,sin=Math.sin(angle),cos=Math.cos(angle)
// L'axe de visée reste parallèle à la ligne de touche en x. Calculer
// la profondeur de chaque point dans le repère incliné de la caméra.
export function overhead(m:Match,aspect:number,previous?:{x:number;z:number;distance:number},smooth=1){
  const a=m.players[m.active],b=m.ball,duo=m.players[m.secondActive]
  // Le moteur conserve les coordonnées relatives à chaque camp. En deuxième
  // période, la profondeur et le champ visible se calculent sur l'autre axe.
  const facing=m.secondHalf?-1:1
  const x0=.62*b.x+.38*a.x
  const z0=.62*b.z+.38*a.z
  const x=previous?previous.x+(x0-previous.x)*smooth:x0
  const z=previous?previous.z+(z0-previous.z)*smooth:z0
  const fov=Math.min(76,Math.max(40,58/Math.sqrt(aspect)))
  const tangent=Math.tan(fov*Math.PI/360)
  // À douze sur 44 × 22 m, le cadre s'élargit d'un cinquième pour garder les partenaires de passe en vue.
  const spread=m.maracana?1.2:1
  const base=Math.min(25*spread,18.9/tangent*.54*spread)
  let distance=previous?previous.distance+(base-previous.distance)*smooth:base
  distance=Math.max(distance,base)
  const contain=(p:Point,h=0)=>{
    const y=h||p.y||0,dz=(p.z-z)*facing
    const width=(Math.abs(p.x-x)+.82)/aspect
    const height=Math.abs(y*cos-dz*sin)+.85
    distance=Math.max(distance,dz*cos+y*sin+Math.max(width/.87,height/.73)/tangent)
  }
  contain(a);contain(a,2.45);contain(b)
  if(duo){contain(duo);contain(duo,2.45)}
  if(m.restartPlayer>=0&&m.players[m.restartPlayer])contain(m.players[m.restartPlayer],2.7)
  if(m.retrieval?.original)contain(m.retrieval.original)
  if(m.retrieval&&m.attendants[m.retrieval.child])contain(m.attendants[m.retrieval.child],1.75)
  return {x,z,distance,fov,facing,eye:distance*sin,offset:distance*cos*facing}
}
export function projectTop(lens:ReturnType<typeof overhead>,aspect:number,p:Point){
  const y=p.y??0,dz=(p.z-lens.z)*lens.facing
  const half=(lens.distance-dz*cos-y*sin)*Math.tan(lens.fov*Math.PI/360)
  return {x:.5+.5*(p.x-lens.x)*lens.facing/(half*aspect),y:.5-.5*(y*cos-dz*sin)/half}
}
