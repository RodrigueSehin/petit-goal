import { club, member, matchShirts, onSquads, tone } from './squads.ts'
import { SIGNATURES } from './signatures.ts'
import { portraits } from './portraits.ts'
import { side, type Match } from './match.ts'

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
  const buttons=names.map((name,i)=>{
    const button=document.createElement('button')
    button.className='portrait'
    button.innerHTML=portraits[i]
    button.setAttribute('aria-label',name)
    button.onclick=()=>select(i)
    return button
  })
  let order:number[]=[]
  onSquads(()=>{
    for(const [i,b] of buttons.entries()){
      b.innerHTML=portraits[i]
      b.setAttribute('aria-label',names[i])
    }
    const tees=matchShirts()
    const nodes=document.querySelectorAll?.<HTMLElement>('.score span')
    nodes?.forEach((node,i)=>{
      // Conserver l'indication « TOI » déjà dans la première case.
      if(node.firstChild?.nodeType===3)node.firstChild.nodeValue=club(i).short.toUpperCase()+' '
      const pigment=tone(tees[i],club(i).id===10?.58:.88)
      el(i?'them':'us').style.setProperty('--md-team',pigment)
      document.body.style.setProperty('--pg-side-'+i,pigment)
    })
    const full=order.length===8
    if(order.length){order=[];arrange(full)}
  })
  function arrange(keepers:boolean){
    const next=squadOrder(keepers)
    if(order.length===next.length)return
    order=next
    team.replaceChildren(...order.map(i=>buttons[i]))
    team.classList.toggle('fullSquads',keepers)
    for(const [i,id] of ['greens','reds'].entries()){
      const row=el(id)
      row.classList.toggle('fullSquads',keepers)
      row.innerHTML=order.filter(n=>side(n)===i).map(n=>'<i>'+portraits[n]+'</i>').join('')
    }
  }
  function display(id:number){
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===id)))
    el('club').textContent=(club(side(id)).id<2?club(side(id)).name:club(side(id)).short).toUpperCase()+'   /   0'+(order.indexOf(id)+1)+' SUR 0'+order.length
    el('name').textContent=names[id]
    const skill=SIGNATURES[id]
    el('technique').textContent=skill.name
    el('moveDesc').textContent=skill.effect
    el('study').innerHTML=portraits[id]
    el('lineup').style.setProperty('--accent',skill.color)
    el('lineup').classList.toggle('red',side(id)===1)
  }
  function cycle(id:number,step:number){
    const i=order.indexOf(id)
    return order[(Math.max(0,i)+step+order.length)%order.length]
  }
  return {arrange,display,cycle}
}

let active=-1,keeper=false
let hide=0
export function playerCard(game:Match,spot:boolean,id=game.active){
  const guarding=spot?id===game.keeper:game.isKeeper(id)
  el('activeCard').hidden=game.phase!=='play'||!names[id]
  if(id!==active||keeper!==guarding){
    active=id
    keeper=guarding
    el('face').innerHTML=portraits[id]??''
    el('activeName').textContent=(names[id]??'')+(keeper?'  ·  Gardien':'')
  }
}

// Le portrait du frappeur reste à la périphérie de l’écran et ne bloque pas le jeu.
export function impact(game:Match) {
  if(!game.events.includes('boost')||game.phase!=='play')return
  const rush=el('rush')
  const id=game.boostPlayer
  if(!SIGNATURES[id])return
  rush.style.setProperty('--accent',SIGNATURES[id].color)
  rush.firstElementChild!.innerHTML=portraits[id]
  rush.querySelector('b')!.textContent=SIGNATURES[id].name
  rush.querySelector('small')!.textContent=names[id]+' · '+SIGNATURES[id].cry
  rush.classList.toggle('away',side(id)===1)
  rush.hidden=false
  clearTimeout(hide)
  hide=window.setTimeout(()=>{rush.hidden=true},820)
}
