import {bi} from './i18n.ts'
import type {Club} from './squads.ts'
export function lookBook(team:Club,side:number){
  const label=team.key?bi(', vêtements de face et de dos',', front and back of outfit'):
    bi(', maillots de face et de dos, numéro ', ', front and back of kit, number ')+team.players[1].number
  return `<canvas class="pgKit" width="264" height="320" data-team="${side}" aria-label="${team.name}${label}"></canvas>`
}
// Les deux équipes partagent le contexte graphique du match. Une vue à la fois.
export function wardrobe(paint:(side:number,destination:HTMLCanvasElement,draft?:[number,number])=>void){
  let next=0,index=0
  const still=matchMedia('(prefers-reduced-motion:reduce)')
  return (draft:[number,number])=>{
    const time=performance.now()
    if(time<next)return
    const frames=document.querySelectorAll<HTMLCanvasElement>('#pgFixture[open] .pgKit')
    if(frames.length!==2)return
    const side=index++%2,view=frames[side]
    if(still.matches&&view.classList.contains('shown'))return
    next=time+55
    paint(side,view,draft)
  }
}
