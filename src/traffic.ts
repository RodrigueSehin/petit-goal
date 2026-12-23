import type {StadiumId} from './stadiums.ts'
import type {Match} from './match.ts'
import biyem from './routes/biyem.ts'
import douala from './routes/douala.ts'
import dschang from './routes/dschang.ts'
import kribi from './routes/kribi.ts'
import paris from './routes/paris.ts'
import rio from './routes/rio.ts'
import naples from './routes/naples.ts'
import buenos from './routes/buenos.ts'
import london from './routes/london.ts'
import tokyo from './routes/tokyo.ts'
import chezln from './routes/chezln.ts'
import quartier,{streetOffset} from './routes/quartier.ts'
import rose from './routes/rose.ts'
import dakar from './routes/dakar.ts'
import abidjan from './routes/abidjan.ts'
import atlas from './routes/atlas.ts'
import salle from './routes/salle.ts'

const sheets={biyem,douala,dschang,kribi,paris,rio,naples,buenos,london,tokyo,chezln,quartier,rose,dakar,abidjan,atlas,salle}
type Trip=typeof sheets[StadiumId][number]
export const gate=160
export const streetClock=new WeakMap<Match,number>()

// La caméra reste à moins de 40 m du centre sur X et coupe à 100 m.
// Le convoi le plus long déborde de 14 m. Les deux extrémités restent invisibles.
export function itineraries(id:StadiumId,small=true){
  const offset=id==='quartier'?streetOffset(small):0
  return sheets[id].map(trip=>{
    const {kind,speed,gap,lane}=trip
    const rail=kind==='rail',plane=kind==='plane',bus=kind==='bus'||kind==='double'
    const walk=kind==='walk'||kind==='dog'
    const path='promenade' in trip?trip.promenade+offset:rail?(id==='paris'?-18.98:-23.1):plane?-24:
      id==='kribi'?19.5+lane*1.66:walk?25.2+(id==='paris'?lane/2:id==='rio'?(lane-1)/2:lane%2)*1.58:lane===0?20:23
    const y='promenade' in trip ? .005 : rail?(id==='paris'?5.43:.393):plane?12.6:walk?.175:.12
    const radius='radius' in trip?trip.radius:rail||bus?1.19:plane?1.35:walk?.49:.59
    const height=plane?.61:kind==='double'?3.86:rail||bus?2.73:kind==='dog'?1.02:2.17
    const length=rail?14:bus?3.7:plane?1.52:kind==='dog'?1:walk?.54:1.13
    const period=Math.max(gap,2*gate/speed)
    return {...trip,path,y,radius,height,length,period,reverse:bus||(walk||id==='quartier')&&lane%2===1}
  })
}
export type Route=ReturnType<typeof itineraries>[number]
export const routes=Object.fromEntries((Object.keys(sheets) as StadiumId[]).map(id=>[id,itineraries(id)])) as Record<StadiumId,Route[]>
// Les routes sont consultées à chaque image par le son et la vue de diagnostic.
const largeQuartier=itineraries('quartier',false)
export function routesFor(id:StadiumId,small:boolean){
  return id==='quartier'&&!small?largeQuartier:routes[id]
}
export function locateTraffic(r:Route,time:number){
  const dt=time-r.delay
  const t=dt-r.period*Math.floor(dt/r.period+.5)
  const x=(r.reverse?-1:1)*Math.max(-gate,Math.min(gate,t*r.speed))
  return {x,z:r.path,y:r.y,turn:r.reverse?-Math.PI/2:Math.PI/2,wheel:-x/(r.kind==='rail'||r.kind==='double'||r.kind==='bus'?.46:.34)}
}
export function streetNoise(kind:Trip['kind']){
  switch(kind){
    case 'rail':return [374,.021]
    case 'bus':case 'double':return [119,.016]
    case 'moto':case 'scooter':return [213,.013]
    case 'cycle':return [1550,.008]
    default:return [0,0]
  }
}
