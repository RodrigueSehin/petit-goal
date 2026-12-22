import biyem from './fonds/biyem.ts'
import douala from './fonds/douala.ts'
import dschang from './fonds/dschang.ts'
import kribi from './fonds/kribi.ts'
import paris from './fonds/paris.ts'
import rio from './fonds/rio.ts'
import naples from './fonds/naples.ts'
import buenos from './fonds/buenos.ts'
import london from './fonds/london.ts'
import tokyo from './fonds/tokyo.ts'
import rose from './fonds/rose.ts'
import dakar from './fonds/dakar.ts'
import abidjan from './fonds/abidjan.ts'
import atlas from './fonds/atlas.ts'
import quartier from './fonds/quartier.ts'
import chezln from './fonds/chezln.ts'
import salle from './fonds/salle.ts'
import type {StadiumId} from './stadiums.ts'
import type {Scenery} from './scenery.ts'

export const margins={biyem,douala,dschang,kribi,paris,rio,naples,buenos,london,tokyo,chezln,quartier,rose,dakar,abidjan,atlas,salle}
export const limitX=(id:StadiumId,X:number)=>X+margins[id].setback

// Le premier contact se fait sur la face interne de la bordure.
// Penser aux tiroirs de caméra au ras du sol, d'où le dégagement central bas.
export function endLine(g:Scenery,id:StadiumId,X:number,Z:number){
  const {edge,tone,feature}=margins[id],edgeX=limitX(id,X)
  for(const s of [-1,1]){
    const x=s*(edgeX+.12)
    g.box(x,.079,0,.24,.158,2*Z,tone)
    for(let i=-2;i<=2;i++){
      const z=i*4.7
      g.box(x,.163,z,.248,.021,3.86,edge)
      if(!i)continue
      if(feature==='banc'){
        for(const a of [-1,1])g.box(x+s*.13,.231,z+a,.25,.46,.14,edge)
        g.box(x+s*.14,.461,z,.48,.045,2.56,tone)
        g.box(x+s*.34,.652,z,.09,.35,2.56,edge)
      }else if(feature==='jardiniere'){
        g.box(x+s*.23,.258,z,.59,.516,2.64,tone)
        for(let j=-2;j<=2;j++){
          const t=z+j*.482
          g.oval(x+s*.24,.61+.04*Math.sin(t),t,.26,.29,.34,j%2?0x43883c:0x638c37,3)
          g.box(x+s*.1,.84,t,.104,.106,.11,j%2?0xff887d:0xffd450)
        }
      }else if(feature==='muret'){
        g.box(x,.385,z,.235,.75,4.6,tone)
        g.box(x,.77,z,.24,.06,4.6,edge)
      }else{
        for(const k of [-2.16,2.16])g.box(x,.62,z+k,.074,1.24,.074,tone)
        for(const y of [.53,1.19])g.box(x,y,z,.048,.045,4.4,edge)
        if(feature==='filet')for(let j=-5;j<=5;j++)g.panel(x,.63,z+j*.4,.024,1.13,edge)
      }
    }
  }
}
