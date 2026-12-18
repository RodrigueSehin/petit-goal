import {club,member,sideOf} from './squads.ts'
import {palette} from './contrast.ts'
const ivory='#fff7e4'
export function kitFor(id:number,keeper:boolean){
  const side=sideOf(id), c=club(side), motif=c.id
  const shirt=palette(club(0),club(1))[side+(keeper?2:0)]
  const trim=keeper?(['#512caf','#101b30','#90272b','#4361fe','#197643','#161019','#870077','#786510'].includes(shirt)?ivory:'#101931'):
    shirt!==c.primary?c.primary:motif===0?ivory:motif===1?'#671731':c.secondary
  const shorts=keeper?'#182337':[ivory,ivory,ivory,c.primary,trim,'#26383e',trim,trim,ivory,c.primary,ivory][motif]
  const socks=keeper?shirt:[3,5,9].includes(motif)?trim:shirt
  return {shirt,trim,shorts,socks,stripe:[2,10].includes(motif)?2:1,number:keeper?1:member(id).number,motif}
}