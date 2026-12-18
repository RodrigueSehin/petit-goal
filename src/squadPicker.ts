import {lookBook} from './wardrobe.ts'
import { getSquads, setSquads, squads, shirts, type Club } from './squads.ts'
import { STADIUMS, type StadiumId } from './stadiums.ts'
import { badge, postcard } from './badges.ts'

const grounds=[...STADIUMS,{id:'random',name:'Surprise',city:'Au hasard',country:'10 terrains',
  description:'Un nouveau tirage à chaque rencontre.',color:'#7442a7',surface:'Toutes surfaces'} as const]
let field:StadiumId|'random'='biyem'
export const selectedStadium=()=>field
export function setStadium(id:StadiumId|'random'){
  if(!grounds.some(g=>g.id===id))return false
  field=id
  return true
}

// Un brouillon garde les choix isolés du match tant que le joueur hésite.
export function fixtureDraft(){
  const sides=getSquads()
  let ground=grounds.findIndex(g=>g.id===field)
  const move=(row:number,delta:number)=>{
    if(row===2)ground=(ground+grounds.length+delta)%grounds.length
    else if(row===0||row===1){
      let next=(sides[row]+squads.length+delta)%squads.length
      if(next===sides[1-row])next=(next+squads.length+delta)%squads.length
      sides[row]=next
    }
  }
  function swap(){sides.reverse()}
  return {sides,move,swap,get ground(){return grounds[ground]},
    commit(){return setSquads(...sides)&&setStadium(grounds[ground].id)}}
}

type Input={navX:number;navY:number;confirm:boolean;pause:boolean;back:boolean}
const arrow=(row:number,dir:number,what:string)=>`<button class="pgArrow" data-row="${row}" data-delta="${dir}" aria-label="${what} ${dir<0?'avant':'après'}">
  <svg viewBox="0 0 24 24"><path d="${dir<0?'M15 4l-8 8 8 8':'M9 4l8 8-8 8'}"/></svg></button>`
function clubPanel(team:Club,idx:number,shirt:string){
  const which=idx?'Adversaire':'Ton équipe'
  const strip=team.primary===shirt?team.secondary:team.primary
  return `<article class="pgSide" style="--kit:${shirt};--trim:${strip}">
    <h3>${which} <b>${String(team.id+1).padStart(2,'0')} / 11</b></h3>
    <div class="pgCarousel">${arrow(idx,-1,which)}<div class="pgLook">${badge(team)}${lookBook(team,idx)}</div>${arrow(idx,1,which)}</div>
    <strong>${team.name}</strong>
    <p>${team.city} <i title="${shirt===team.primary?'Maillot':'Maillot de rechange'}"></i></p>
    <ul>${team.players.map(m=>`<li><em>${m.role}</em>${m.name}</li>`).join('')}</ul>
  </article>`
}

export function squadPicker(onDone:()=>void){
  const panel=document.createElement('dialog')
  panel.id='pgFixture'
  panel.setAttribute('aria-labelledby','pgFixtureTitle')
  document.body.appendChild(panel)
  const label=document.querySelector<HTMLElement>('#clubs')
  let draft=fixtureDraft(),row=0
  function title(){
    const [h,a]=getSquads()
    const ground=grounds.find(g=>g.id===field)!
    const text=squads[h].name+' · '+squads[a].name+' / '+ground.name
    if(label){label.title=text;label.setAttribute('aria-label','Affiche · '+text)}
  }
  try{
    const value=JSON.parse(localStorage.getItem('pg.fixture')??'null')
    if(Array.isArray(value)&&value.length===3&&grounds.some(g=>g.id===value[2])
      &&setSquads(value[0],value[1]))setStadium(value[2])
  }catch{/* Revenir au terrain de départ si le stockage est indisponible. */}
  title()
  function select(i:number){
    row=(i+4)%4
    panel.querySelectorAll('.pgSide,.pgGround,.pgValidate').forEach((item,j)=>item.classList.toggle('pgFocus',row===j))
  }
  function render(){
    const [a,b]=draft.sides.map(i=>squads[i])
    const [home,away]=shirts(a,b)
    const g=draft.ground
    panel.innerHTML=`<div class="pgBanner"><h2 id="pgFixtureTitle">À l’affiche</h2>
      <button aria-label="Annuler" data-close><svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg></button></div>
      <section aria-live="polite" class="pgDuel">${clubPanel(a,0,home)}${clubPanel(b,1,away)}
        <button aria-label="Échanger les équipes" title="Échanger les équipes" data-swap>
          <svg viewBox="0 0 24 24"><path d="M4 8h16l-4-4M20 16H4l4 4"/></svg>
        </button>
      </section>
      <section class="pgGround" style="--venue:${g.color}" aria-live="polite">${arrow(2,-1,'Terrain')}
        <figure class="lookIn">${postcard(g.id)}${g.id==='random'?'':'<canvas width="612" height="306" aria-label="Aperçu 3D de '+g.name+'"></canvas>'}</figure><div><em>${g.city} · ${g.country}</em><strong>${g.name}</strong>
        <p>${g.surface} · ${g.description}</p></div>${arrow(2,1,'Terrain')}</section>
      <div class="pgBottom">
        <button data-reset>Par défaut</button>
        <button class="pgValidate" data-save>Valider <svg viewBox="0 0 24 24"><path d="M5 12h14m-7-7 7 7-7 7"/></svg></button>
      </div>`
    select(row)
  }
  function finish(save=false){
    if(save&&draft.commit()){
      try{localStorage.setItem('pg.fixture',JSON.stringify([...draft.sides,field]))}catch{}
      title()
    }
    panel.close()
    if(save)onDone()
  }
  function move(i:number,delta:number){
    row=i;draft.move(i,delta);render()
    panel.querySelector<HTMLButtonElement>(`button[data-row="${row}"][data-delta="${delta}"]`)?.focus({preventScroll:true})
  }
  panel.onclick=e=>{
    const el=(e.target as Element).closest('button')
    if(!el)return
    const d=el.dataset
    if(d.row!=null)move(+d.row,Number(d.delta))
    else if('close' in d)finish()
    else if('save' in d)finish(true)
    else if('swap' in d){draft.swap();render()}
    else if('reset' in d){
      draft.sides[0]=0;draft.sides[1]=1
      while(draft.ground.id!=='biyem')draft.move(2,-1)
      row=0;render()
    }
  }
  panel.oncancel=e=>{e.preventDefault();finish()}
  function input(s:Input){
    if(!panel.open)return
    if(s.back||s.pause)return finish()
    if(s.navY)select(row+s.navY)
    if(s.navX&&row!==3)move(row,s.navX)
    if(s.confirm){if(row===3)finish(true);else select(row+1)}
  }
  window.addEventListener('keydown',e=>{
    if(!panel.open||e.metaKey||e.altKey||e.ctrlKey)return
    e.stopImmediatePropagation()
    if(e.key==='Tab')return
    if(e.key==='Enter'||e.key===' '){
      if(!(document.activeElement instanceof HTMLButtonElement)){
        e.preventDefault()
        if(!e.repeat)finish(true)
      }
      return
    }
    if(e.key==='Escape'){e.preventDefault();return finish()}
    if(!e.key.startsWith('Arrow'))return
    e.preventDefault()
    if(e.key==='ArrowUp'||e.key==='ArrowDown'){
      select(row+(e.key==='ArrowUp'?-1:1))
      panel.querySelector<HTMLButtonElement>(row===3?'[data-save]':`button[data-row="${row}"][data-delta="1"]`)?.focus({preventScroll:true})
    }else if(row!==3)move(row,e.key==='ArrowRight'?1:-1)
  },true)
  return {get active(){return panel.open},get ground(){return draft.ground.id},
    get sides(){return draft.sides},get preview(){return panel.querySelector<HTMLCanvasElement>('.lookIn canvas')},input,open(){
    draft=fixtureDraft();row=0;render();panel.showModal()
    panel.querySelector<HTMLButtonElement>('[data-row="0"][data-delta="1"]')?.focus({preventScroll:true})
  }}
}
