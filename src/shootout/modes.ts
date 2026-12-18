import {timedModes} from './series.ts'
import type {MatchOptions} from '../match.ts'

export const DEFAULT=2
export const modes:[MatchOptions['rule'],string,string][]=[
  ['three','Petit Goal','Le premier à 3 buts gagne.'],
  ['sunday','2-0 du dimanche','2-0 ou 3 min. Égalité ? Pénos.'],
  ['timed','La Santé','3 min au chrono. Égalité ? Pénos.'],
  ['mini','Mini Goal','Cages de 1,65 m. Premier à 3 buts.'],
]
export const timed=modes.filter(([mode])=>timedModes.includes(mode))
export function initial(params:URLSearchParams,storage?:Pick<Storage,'getItem'|'setItem'>){
  try{
    if(storage?.getItem('pg.settings.v2')===null){
      storage.setItem('pg.rule','timed')
      storage.setItem('pg.settings.v2','timed')
    }
  }catch{/* Mode privé */}
  const request=modes.findIndex(([code])=>code===params.get('mode'))
  return request<0||params.get('penos')==='1'?DEFAULT:request
}
export function launched(from:'start'|'other'|'duo',choice=DEFAULT){
  return from==='start'||!modes[choice]?DEFAULT:choice
}
