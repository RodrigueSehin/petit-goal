import { SIGNATURES } from './signatures'
import { portraits } from './portraits'
import type { Match } from './match'

export const names=['LN','Aïcha','Yvan','Loïc','Mélissa','Brice']
const el=(id:string)=>document.getElementById(id)!

export function roster(select:(index:number)=>void) {
  const team=el('team')
  for(const [i,id] of ['greens','reds'].entries()){
    el(id).innerHTML=portraits.slice(3*i,3*i+3).map(face=>'<i>'+face+'</i>').join('')
  }
  const buttons=names.map((name,i)=>{
    const button=document.createElement('button')
    button.className='portrait'
    button.innerHTML=portraits[i]
    button.setAttribute('aria-label',name)
    button.onclick=()=>select(i)
    team.appendChild(button)
    return button
  })
  return (id:number)=>{
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===id)))
    el('club').textContent=(id<3?'LES VERTS':'LES ROUGES')+'   /   0'+(id+1)+' SUR 06'
    el('name').textContent=names[id]
    const skill=SIGNATURES[id]
    el('technique').textContent=skill.name
    el('moveDesc').textContent=skill.effect
    el('study').innerHTML=portraits[id]
    el('lineup').style.setProperty('--accent',skill.color)
    el('lineup').classList.toggle('red',id>2)
  }
}

let active=-1,keeper=false
let hide=0
export function playerCard(game:Match,spot:boolean){
  const id=game.active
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
  rush.querySelector('small')!.textContent=names[id]
  rush.classList.toggle('away',id>2)
  rush.hidden=false
  clearTimeout(hide)
  hide=window.setTimeout(()=>{rush.hidden=true},820)
}
