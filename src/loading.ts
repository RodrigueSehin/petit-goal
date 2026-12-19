import {english} from './i18n.ts'
import type {Stadium} from './stadiums'
const element=(id:string)=>document.getElementById(id)!
const still=matchMedia('(prefers-reduced-motion:reduce)')
const hints=english?['Play a first-time pass to surprise the defence.', 'The whole neighbourhood is behind you!',
  'Try a through ball behind the defence.', 'Even the keeper can dribble upfield.',
  'Every player has a special move. Try them in the gallery.']:['Joue en une touche pour surprendre la défense.','On est ensemble, le quartier est là !',
  'Essaie une passe en profondeur dans le dos de la défense.','Même le gardien peut monter balle au pied.',
  'La spéciale change avec le joueur. Passe par la galerie pour les essayer.']
let next=0,handle=0
function cycle(){
  clearInterval(handle)
  if(!still.matches)handle=window.setInterval(()=>{
    next=(next+1)%hints.length
    element('hint').textContent=hints[next]
  },5000)
}
still.addEventListener('change',()=>{if(document.body.classList.contains('boot'))cycle()})
export function stage(percent:number,text:string){
  element('progress').parentElement!.setAttribute('aria-valuenow',String(percent))
  element('percent').textContent=percent+(english?'%':' %')
  element('progress').style.width=percent+'%'
  element('stage').textContent=text
}
export function reveal(){
  clearInterval(handle)
  document.body.classList.remove('boot')
}
export function spin(title:string,desc:string,stadium:Stadium){
  element('loaderCity').textContent=stadium.city+'  ★  '+stadium.name
  document.body.classList.add('boot','fixture')
  stage(100,title)
  element('hint').textContent=desc
  cycle()
}
cycle()
