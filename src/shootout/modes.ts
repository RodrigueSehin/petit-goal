import {bi,onLanguageChange} from '../i18n.ts'
import type {MatchOptions} from '../match.ts'

export const DEFAULT=0
export const PETIT_GOAL=1
export const modes:[MatchOptions['rule'],string,string][]=[
  ['timed','La Santé',''],
  ['mini','Petit Goal',''],
]
function describe(){
  modes[DEFAULT][2]=bi('3 min au chrono. Égalité ? Pénos.','3 min on the clock. Draw? Penalties.')
  modes[PETIT_GOAL][2]=bi('Cages de 1,65 m. Premier à 3 buts ou 3 min. Nul possible.','1.65 m goals. First to 3 or 3 min. Draws stand.')
}
describe()
onLanguageChange(describe)
export function initial(params:URLSearchParams,storage?:Pick<Storage,'getItem'|'setItem'>){
  try{
    if(storage?.getItem('pg.settings.v2')===null){
      storage.setItem('pg.rule','timed')
      storage.setItem('pg.settings.v2','timed')
    }
  }catch{/* Mode privé */}
  // Les anciens liens « three » ouvrent Petit Goal, « sunday » revient à La Santé.
  const request=params.get('mode')
  return params.get('penos')!=='1'&&(request==='mini'||request==='three')?PETIT_GOAL:DEFAULT
}
