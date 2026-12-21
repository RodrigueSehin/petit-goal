import { club, member, matchShirts, onSquads, tone } from './squads.ts'
import { SIGNATURES } from './signatures.ts'
import { luminance } from './contrast.ts'
import { portraitFor } from './portraits.ts'
import { side, type Match } from './match.ts'
import { bi, onLanguageChange } from './i18n.ts'
import { carte } from './vfx/ecran.ts'

export const names=Array.from({length:8},(_,i)=>member(i).name)
onSquads(()=>{
  names.forEach((_,i)=>names[i]=member(i).name)
  active=-1
})
const el=(id:string)=>document.getElementById(id)!

// Dans les deux formats, regrouper les couleurs et afficher les gardiens en dernier.
export const squadOrder=(keepers:boolean)=>keepers?[0,1,6,2,3,4,7,5]:[0,1,2,3,4,5]

export function roster(select:(index:number)=>void) {
  const team=el('team')
  const buttons=names.map((_,i)=>{
    const button=document.createElement('button')
    button.className='portrait'
    button.onclick=()=>select(i)
    return button
  })
  let order:number[]=[],displayed=-1
  function scoreColors(){
    const tees=matchShirts()
    const nodes=document.querySelectorAll?.<HTMLElement>('.score span')
    nodes?.forEach((node,i)=>{
      // Conserver l'indication « TOI » déjà dans la première case.
      if(node.firstChild?.nodeType===3)node.firstChild.nodeValue=club(i).short.toUpperCase()+' '
      const pigment=tone(tees[i],.88)
      el(i?'them':'us').style.setProperty('--md-team',pigment)
      document.body.style.setProperty('--pg-side-'+i,pigment)
      document.body.style.setProperty('--pg-text-'+i,luminance(pigment)>.2?'#041924':'#fffdf1')
    })
  }
  scoreColors()
  onSquads(()=>{
    scoreColors()
    const full=order.length===8
    if(order.length){order=[];arrange(full)}
  })
  function arrange(keepers:boolean){
    const next=squadOrder(keepers)
    if(order.length===next.length)return
    order=next
    for(const [i,b] of buttons.entries()){
      b.innerHTML=portraitFor(i,keepers&&(i===2||i===5))
      b.setAttribute('aria-label',names[i])
    }
    team.replaceChildren(...order.map(i=>buttons[i]))
    team.classList.toggle('fullSquads',keepers)
  }
  function describe(id:number){
    el('club').textContent=(club(side(id)).id<2?club(side(id)).name:club(side(id)).short).toUpperCase()+'   /   0'+(order.indexOf(id)+1)+bi(' SUR 0',' OF 0')+order.length
    el('moveDesc').textContent=SIGNATURES[id].effect
  }
  onLanguageChange(()=>{
    if(displayed>=0&&!el('lineup').hidden)describe(displayed)
    if(active>=0)activeName()
    if(rushing>=0&&!el('rush').hidden)impactLabel()
  })
  function display(id:number){
    displayed=id
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===id)))
    describe(id)
    el('name').textContent=names[id]
    const skill=SIGNATURES[id]
    el('technique').textContent=skill.name
    el('study').innerHTML=buttons[id].innerHTML
    el('lineup').style.setProperty('--accent',skill.color)
    el('lineup').classList.toggle('red',side(id)===1)
  }
  function cycle(id:number,step:number){
    const i=order.indexOf(id)
    return order[(Math.max(0,i)+step+order.length)%order.length]
  }
  return {arrange,display,cycle}
}

let active=-1,keeper=false,rushing=-1
function activeName(){
  el('activeName').textContent=(names[active]??'')+(keeper?bi('  ·  Gardien','  ·  Keeper'):'')
}
function impactLabel(){
  el('rush').querySelector('small')!.textContent=names[rushing]+' · '+SIGNATURES[rushing].sound
}
export function playerCard(game:Match,spot:boolean,id=game.active){
  const guarding=spot?id===game.keeper:game.isKeeper(id)
  el('activeCard').hidden=game.phase!=='play'||!names[id]
  if(id!==active||keeper!==guarding){
    active=id
    keeper=guarding
    el('face').innerHTML=portraitFor(id,guarding)??''
    activeName()
  }
}

// Le portrait du frappeur reste à la périphérie de l’écran et ne bloque pas le jeu.
export function impact(game:Match) {
  // La carte se ferme en temps de jeu (ralenti et pause compris), plus par minuterie.
  carte.suit(game)
  if(!game.events.includes('boost')||game.phase!=='play')return
  const rush=el('rush')
  const id=game.boostPlayer
  if(!SIGNATURES[id])return
  rush.style.setProperty('--accent',SIGNATURES[id].color)
  rush.firstElementChild!.innerHTML=portraitFor(id,game.isKeeper(id))
  rush.querySelector('b')!.textContent=SIGNATURES[id].name
  rushing=id
  impactLabel()
  carte.ouvre(game)
}
