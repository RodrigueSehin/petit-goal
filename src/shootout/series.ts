import type {Side,MatchOptions} from '../match.ts'
import {member} from '../squads.ts'

export const timedModes:ReadonlyArray<MatchOptions['rule']>=['timed','sunday']
export const SETUP_TICKS=504
export const SIDE_CHANGE=2.7
export type Attempt={team:Side;player:number;keeper:number;result:'goal'|'save'|'miss'}
export function composure(id:number){
  const code=Array.from(member(id).name).reduce((s,c)=>(s*31+c.codePointAt(0)!)>>>0,7)
  return .6+(code%41)/100
}
const roster=[[0,1,6,2],[3,4,7,5]]
function ranking(team:number){
  const sorted=roster[team].slice().sort((a,b)=>composure(b)-composure(a))
  return [sorted[0],sorted[2],sorted[1],sorted[3]]
}
export function verdict([a,b]:number[],[x,y]:number[]){
  const early=a>b+Math.max(0,3-y)||b>a+Math.max(0,3-x)
  const initial=x<=3&&y<=3
  if(initial&&early)return {over:true,early:x+y<6}
  return {over:x===y&&x>=3&&(a!==b||x>=10),early:false}
}
export class Series{
  first:Side=0
  order:[number[],number[]]=[ranking(0),ranking(1)]
  history:Attempt[]=[]
  early=false
  intro=false
  ticks=0
  get clock(){return this.ticks/120}
  begin(coin:number){
    this.first=coin<.5?0:1
    this.intro=true
    this.ticks=0
    this.early=false
    this.history.length=0
  }
  arrange(side:Side,ids:number[]){
    if(!this.intro||!Array.isArray(ids)||ids.length!==4||!roster[side]?.every(id=>ids.includes(id)))return false
    this.order[side]=ids.slice()
    return true
  }
  tick(){
    if(!this.intro||++this.ticks<SETUP_TICKS)return false
    this.intro=false
    return true
  }
  skip(){if(this.intro)this.ticks=SETUP_TICKS-1}
  next(shots:number[]):Side{return shots[0]===shots[1]?this.first:1-this.first as Side}
}
