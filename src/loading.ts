import {bi,english,onLanguageChange} from './i18n.ts'
import type {Stadium} from './stadiums'
const element=(id:string)=>document.getElementById(id)!
const still=matchMedia('(prefers-reduced-motion:reduce)')
const hintsEn=['Play a first-time pass to surprise the defence.', 'The whole neighbourhood is behind you!',
  'Try a through ball behind the defence.', 'Even the keeper can dribble upfield.',
  'Every player has a special move. Try them in the gallery.',
  'Win the TCHIN-TCHIN Cup to fill your trophy cabinet.','Score, then watch the team dance: coupé-décalé is in the mix.']
const hintsFr=['Joue en une touche pour surprendre la défense.','On est ensemble, le quartier est là !',
  'Essaie une passe en profondeur dans le dos de la défense.','Même le gardien peut monter balle au pied.',
  'La spéciale change avec le joueur. Passe par la galerie pour les essayer.',
  'Gagne la Coupe TCHIN-TCHIN pour remplir ton palmarès.','Marque, puis regarde l’équipe danser : le coupé-décalé est de la partie.']
type Label=string|(()=>string)
const text=(label:Label)=>typeof label==='function'?label():label
let next=0,handle=0,progress=0
let caption:Label=()=>bi('On trace les lignes…','Marking out the pitch…')
let description:Label|undefined
function hint(){
  element('hint').textContent=description===undefined?(english?hintsEn:hintsFr)[next]:text(description)
}
function cycle(){
  clearInterval(handle)
  if(!still.matches)handle=window.setInterval(()=>{
    description=undefined
    next=(next+1)%hintsFr.length
    hint()
  },5000)
}
still.addEventListener('change',()=>{if(document.body.classList.contains('boot'))cycle()})
export function stage(percent:number,label:Label){
  progress=percent
  caption=label
  element('progress').parentElement!.setAttribute('aria-valuenow',String(percent))
  element('percent').textContent=percent+(english?'%':' %')
  element('progress').style.width=percent+'%'
  element('stage').textContent=text(label)
}
// Le titre et le conseil peuvent dépendre des modes et des niveaux.
// Les relire une fois que tous les libellés du menu sont à jour.
onLanguageChange(()=>queueMicrotask(()=>{
  element('loader').setAttribute('aria-label',bi('Chargement de Petit Poto','Loading Petit Poto'))
  element('progress').parentElement!.setAttribute('aria-label',bi('Chargement du terrain','Loading pitch'))
  stage(progress,caption)
  hint()
}))
export function reveal(){
  clearInterval(handle)
  document.body.classList.remove('boot')
}
export function spin(title:Label,desc:Label,stadium:Stadium){
  element('loaderCity').textContent=stadium.city+'  ★  '+stadium.name
  document.body.classList.add('boot','fixture')
  stage(100,title)
  description=desc
  hint()
  cycle()
}
cycle()
