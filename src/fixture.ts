import { STADIUMS,chooseStadium } from './stadiums.ts'
import { getSquads,setSquads,squads } from './squads.ts'
import { selectedStadium,setStadium } from './squadPicker.ts'

export type Fixture={home:number,away:number,ground:number}
export function selectedFixture():Fixture{
 const [home,away]=getSquads()
 const pick=chooseStadium(selectedStadium())
 if(selectedStadium()==='random')setStadium(pick)
 return {home,away,ground:STADIUMS.findIndex(s=>s.id===pick)}
}
export function applyFixture({home,away,ground}:Fixture){
 if(![home,away,ground].every(Number.isInteger)||!squads[home]||!squads[away]||home===away||!STADIUMS[ground])return false
 setSquads(home,away)
 setStadium(STADIUMS[ground].id)
 return true
}
