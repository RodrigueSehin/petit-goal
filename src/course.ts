import {choicePanel} from './ui/choicePanel.ts'
import {bi} from './i18n.ts'
import {completed,drills,firstTeam,firstKeeper,freePlay,lessons} from './training.ts'
import {techniqueClub} from './squads.ts'
import {defenceNames} from './defence.ts'

const range=(start:number,end:number)=>Array.from({length:end-start},(_,i)=>i+start)
export const chapters=[
  {get name(){return bi('Les bases','Basics')},steps:range(0,freePlay)},
  {name:'Combos',steps:range(drills.length,firstTeam)},
  {get name(){return bi('Défense','Defence')},steps:defenceNames.map((_,i)=>lessons.length+i)},
  {get name(){return bi('Attaques des clubs','Club attacks')},steps:range(firstTeam,firstKeeper)},
  {get name(){return bi('Spéciales des gardiens','Keeper specials')},steps:range(firstKeeper,lessons.length)}
]
const lessonName=(step:number)=>lessons[step]??defenceNames[step-lessons.length]

export function course(home:number){
  // Les équipes ont des animations propres. Un exemple suffit pour enseigner
  // la commande commune. Les autres variantes restent accessibles à la carte.
  const example=firstTeam+techniqueClub(home)
  const path=[...chapters[0].steps,...chapters[1].steps,example,...chapters[2].steps]
  const next=(step:number)=>{
    const i=path.indexOf(step)
    return step===freePlay?0:i<0?freePlay:path[i+1]??freePlay
  }
  const title=(step:number)=>step===example?bi('Attaque d’équipe','Team attack'):lessonName(step)
  const caption=(step:number)=>{
    const i=path.indexOf(step)
    if(i<0)return lessonName(step)
    const section=step===example?chapters[1]:chapters.find(c=>c.steps.includes(step))!
    return section.name+'  ·  '+String(i+1).padStart(2,'0')+' / '+path.length+'  ·  '+title(step)
  }
  return {path,next,title,caption,example}
}

export function mountPicker(pane:HTMLElement,step:number,home:number,play:(step:number)=>void){
  const plan=course(home)
  const groups=chapters.map((c,i)=>i===1?{...c,steps:[...c.steps,plan.example]}:c)
  let current=Math.max(0,groups.findIndex(c=>c.steps.includes(step)))
  const picker=choicePanel(pane)
  const entries=()=>groups[current].steps.map(n=>({
    text:current===1?plan.title(n):lessonName(n),done:completed(n)
  }))
  const initial=()=>Math.max(0,groups[current].steps.indexOf(step))
  let exercise=initial()
  picker.add('chapterPick',bi('Chapitre','Chapter'),groups.map(c=>({text:c.name})),current,i=>{
    current=i
    updateDrills(entries(),initial())
  })
  const updateDrills=picker.add('drillPick',bi('Exercice','Drill'),entries(),exercise,i=>{exercise=i})
  picker.form.insertAdjacentHTML('beforeend',`
    <div class="pgDrillActions">
      <button id="startLesson">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 3 21 12 5 21Z"/></svg>
        ${bi('Lancer','Start')}
      </button>
      <button id="practiceFree">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10.5"/>
          <path fill="currentColor" d="m12 7 5 3.6-2 5.9H9l-2-5.9z"/>
          <path d="M12 7V4l-3-2m3 2 3-2M7 10.6 4 9.5 1.5 12M4 9.5V5.7m13 4.9 3-1.1 2.5 2.5M20 9.5V5.7M9 16.5 7 19l1 2.5M7 19H4.2M15 16.5l2 2.5-1 2.5M17 19h2.8"/>
        </svg>
        ${lessonName(freePlay)}
      </button>
    </div>`)
  pane.querySelector<HTMLButtonElement>('#startLesson')!.onclick=()=>play(groups[current].steps[exercise])
  pane.querySelector<HTMLButtonElement>('#practiceFree')!.onclick=()=>play(freePlay)
  return picker
}
