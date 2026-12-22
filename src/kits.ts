import {layout} from './layout.ts'
import {club,member,sideOf,tone} from './squads.ts'
import {palette} from './contrast.ts'
import {ivory,outfits,type Clothes} from './outfits.ts'

export function kitFor(id:number,keeper:boolean){
  const side=sideOf(id), c=club(side), motif=c.id
  const slot=c.key?(layout.size>3?id%layout.size%3:id<6?id%3:3):0
  const colors=palette(club(0),club(1))
  const shirt=keeper?colors.keepers[side]:colors.field[side].tops[slot]
  const number=keeper?1:member(id).number
  const shorts=colors.field[side].bottoms[slot]
  if(c.key){
    const outfit=outfits[c.key][slot]
    const clothes:Clothes=keeper?{...outfit,top:'plain'}:outfit
    const trim=tone(shirt,clothes.top==='tank'?1.28:.79)
    const socks=clothes.socks??shorts
    return {shirt,trim,shorts,socks,stripe:0,number,motif,clothes}
  }
  const trim=keeper?(['#512caf','#101b30','#90272b','#4361fe','#197643','#161019','#870077','#786510'].includes(shirt)?ivory:'#101931'):
    shirt!==c.primary?c.primary:motif===0?ivory:motif===1?'#671731':c.secondary
  const socks=keeper?shirt:[3,5,9].includes(motif)?trim:shirt
  return {shirt,trim,shorts:keeper?'#182337':shorts,socks,stripe:[2,10].includes(motif)?2:1,number,motif,clothes:undefined}
}
