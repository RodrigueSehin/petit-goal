import { portraits } from './portraits'
import type { Match } from './match'

const names=['Junior','Aïcha','Yvan','Loïc','Mélissa','Brice']
const el=(id:string)=>document.getElementById(id)!

export function roster(select:(index:number)=>void) {
  const team=el('team')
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
  rush.firstElementChild!.innerHTML=portraits[game.players.reduce((p,q)=>q.kick>p.kick?q:p).id]
  rush.hidden=false
  clearTimeout(hide)
  hide=window.setTimeout(()=>{rush.hidden=true},580)
}
