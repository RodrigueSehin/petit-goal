import {choicePanel} from './ui/choicePanel.ts'
import {bi} from './i18n.ts'
import {completed,drills,firstTeam,firstKeeper,freePlay,lessons} from './training.ts'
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
  const example=firstTeam+home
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
  picker.form.insertAdjacentHTML('beforeend',
    '<div class="pgDrillActions"><button id="startLesson">'+bi('Lancer','Start')+'</button>'+
    '<button id="practiceFree">'+lessonName(freePlay)+'</button></div>')
  pane.querySelector<HTMLButtonElement>('#startLesson')!.onclick=()=>play(groups[current].steps[exercise])
  pane.querySelector<HTMLButtonElement>('#practiceFree')!.onclick=()=>play(freePlay)
  return picker
}
