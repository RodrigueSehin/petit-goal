import {lookBook} from './wardrobe.ts'
import { getSquads, setSquads, squads, defaultSquads, shirts, roleLabel, type Club } from './squads.ts'
import type { MatchOptions } from './match.ts'
import { HOME_STADIUM, MINI_STADIUM, STADIUMS, surfaceLabel, stadiumById, type StadiumId } from './stadiums.ts'
import { badge, postcard } from './badges.ts'
import { bi, onLanguageChange } from './i18n.ts'
import type { Period } from './ui/daylight.ts'

type Rule=MatchOptions['rule']
const grounds=[HOME_STADIUM,...STADIUMS.filter(s=>s!==HOME_STADIUM),{id:'random',name:'Surprise',color:'#7442a7',
  get city(){return bi('Au hasard','Random')},get country(){return STADIUMS.length+bi(' terrains',' pitches')},
  get description(){return bi('Un nouveau tirage à chaque rencontre.','A new draw for every match.')},
  get surface(){return bi('Toutes surfaces','All surfaces')}
} as const]
let field:StadiumId|'random'=HOME_STADIUM.id
export const selectedStadium=()=>field
export function setStadium(id:StadiumId|'random'){
  if(!grounds.some(g=>g.id===id))return false
  field=id
  return true
}

// Un changement de mode rétablit l’affiche complète. La difficulté et la langue la conservent.
const defaultGround=(rule:Rule)=>rule==='mini'?MINI_STADIUM:HOME_STADIUM
export function enterRule(rule:Rule){
  field=defaultGround(rule).id
  setSquads(...defaultSquads(rule))
}

// Un brouillon garde les choix isolés du match tant que le joueur hésite.
export function fixtureDraft(rule:Rule='timed'){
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
  function reset(){[sides[0],sides[1]]=defaultSquads(rule);ground=grounds.indexOf(defaultGround(rule))}
  function atHome(side:0|1){
    ground=grounds.findIndex(v=>v.id===squads[sides[side]].home)
  }
  return {sides,move,swap,reset,atHome,get ground(){return grounds[ground]},
    commit(){return setSquads(...sides)&&setStadium(grounds[ground].id)}}
}

type Input={navX:number;navY:number;confirm:boolean;pause:boolean;back:boolean}
const arrow=(row:number,dir:number,what:string)=>`<button class="pgArrow" data-row="${row}" data-delta="${dir}" aria-label="${what} ${dir<0?bi('avant','· previous'):bi('après','· next')}">
  <svg viewBox="0 0 24 24"><path d="${dir<0?'M15 4l-8 8 8 8':'M9 4l8 8-8 8'}"/></svg></button>`
function clubPanel(team:Club,idx:number,shirt:string,rule:Rule,local:boolean){
  const players=rule==='mini'?team.players.slice(0,3):team.players
  const role=(m:Club['players'][number])=>rule==='mini'&&m.role==='Gardien'?bi('Défense','Defender'):roleLabel(m.role)
  const which=local?(idx?bi('J2 · Cyan','P2 · Cyan'):bi('J1 · Or','P1 · Gold')):
    idx?bi('Adversaire','Opponent'):bi('Ton équipe','Your team')
  const venue=stadiumById(team.home)
  const playHere=bi('Jouer à domicile avec ','Play at home with ')+team.name+' · '+venue.name
  const changed=idx===1&&team.primary!==shirt
  const strip=changed?team.primary:team.secondary
  const reason=bi('Tenue extérieure adaptée automatiquement pour distinguer les équipes','Away colours adjusted automatically to tell the teams apart')
  const tag=changed?`<span class="pgAutoKit" title="${reason}" aria-label="${reason}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 3-6 3-1 6 5 1v8h12v-8l5-1-1-6-6-3q-4 6-8 0Z"/></svg><span>${bi('Tenue auto','Auto kit')}</span></span>`:''
  return `<article class="pgSide" style="--kit:${shirt};--trim:${strip}">
    <h3><span>${which}</span>${tag}<b>${String(team.id+1).padStart(2,'0')} / ${squads.length}</b></h3>
    <div class="pgCarousel">${arrow(idx,-1,which)}<div class="pgLook">${badge(team)}${lookBook(team,idx)}</div>${arrow(idx,1,which)}</div>
    <strong>${team.name}</strong>
    <p>${team.city} · ${venue.country} <i title="${shirt===team.primary?bi('Maillot','Home kit'):bi('Maillot de rechange','Away kit')}"></i></p>
    <button class="pgHomePitch" data-home-pitch="${idx}" aria-label="${playHere}" title="${playHere}">
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 9l8-7 8 7M4 8v9h4v-6h4v6h4V8"/></svg><span>${venue.name}</span>
    </button>
    <ul>${players.map(m=>`<li><em>${role(m)}</em>${m.name}</li>`).join('')}</ul>
  </article>`
}

export function squadPicker(onDone:()=>void,period:()=>Period,currentRule:()=>Rule){
  const panel=document.createElement('dialog')
  panel.id='pgFixture'
  panel.setAttribute('aria-labelledby','pgFixtureTitle')
  document.body.appendChild(panel)
  const label=document.querySelector<HTMLElement>('#clubs')
  let draft=fixtureDraft(currentRule()),row=0
  let local:((confirmed:boolean)=>void)|undefined
  function title(){
    const [h,a]=getSquads()
    const ground=grounds.find(g=>g.id===field)!
    const text=squads[h].name+' · '+squads[a].name+' / '+ground.name
    if(label){label.title=text;label.setAttribute('aria-label',bi('Affiche · ','Match setup · ')+text)}
  }
  // Le format historique pg.fixture contient uniquement l’affiche de La Santé.
  try{
    const value=JSON.parse(localStorage.getItem('pg.fixture')??'null')
    if(Array.isArray(value)&&value.length===3&&grounds.some(g=>g.id===value[2])
      &&setSquads(value[0],value[1]))setStadium(value[2])
  }catch{/* Revenir au terrain de départ si le stockage est indisponible. */}
  if(currentRule()==='mini')enterRule('mini')
  title()
  onLanguageChange(()=>{
    title()
    if(!panel.open)return
    const focus=[...panel.querySelectorAll('button')].findIndex(b=>b===document.activeElement)
    render()
    panel.querySelectorAll('button')[focus]?.focus({preventScroll:true})
  })
  function select(i:number){
    row=(i+4)%4
    panel.querySelectorAll('.pgSide,.pgGround,.pgValidate').forEach((item,j)=>{
      item.classList.toggle('pgFocus',row===j)
      if(panel.open&&row===j)item.scrollIntoView({block:'nearest'})
    })
  }
  function focusRow(i:number){
    select(i)
    const selector=row===3?'[data-save]':`button[data-row="${row}"][data-delta="1"]`
    panel.querySelector<HTMLButtonElement>(selector)?.focus({preventScroll:true})
  }
  function render(){
    const rule=currentRule(),[a,b]=draft.sides.map(i=>squads[i])
    const [home,away]=shirts(a,b)
    const g=draft.ground
    const action=local?bi('Lancer le match','Start match'):bi('Valider','Confirm')
    const swap=bi('Échanger les équipes','Swap teams'),pitch=bi('Terrain','Pitch')
    panel.innerHTML=`<div class="pgBanner"><h2 id="pgFixtureTitle">${bi('À l’affiche','Match setup')}</h2>
      <button aria-label="${bi('Annuler','Cancel')}" data-close><svg viewBox="0 0 24 24"><path d="m6 6 12 12M6 18 18 6"/></svg></button></div>
      <section aria-live="polite" class="pgDuel">${clubPanel(a,0,home,rule,!!local)}${clubPanel(b,1,away,rule,!!local)}
        <button aria-label="${swap}" title="${swap}" data-swap>
          <svg viewBox="0 0 24 24"><path d="M4 8h16l-4-4M20 16H4l4 4"/></svg>
        </button>
      </section>
      <section class="pgGround" style="--venue:${g.color}" aria-live="polite">${arrow(2,-1,pitch)}
        <figure class="lookIn">${postcard(g.id,period())}${g.id==='random'?'':'<canvas width="612" height="306" aria-label="'+bi('Aperçu 3D de ','3D preview of ')+g.name+'"></canvas>'}</figure><div><em>${g.city} · ${g.country}${g.id==='random'?'':' · '+squads.find(c=>c.home===g.id)?.short}</em><strong>${g.name}</strong>
        <p>${g.id==='random'?g.surface:surfaceLabel(g.surface)} · ${g.description}</p></div>${arrow(2,1,pitch)}</section>
      <div class="pgBottom">
        <button data-reset>${bi('Par défaut','Reset')}</button>
        <button class="pgValidate" data-save>${action} <svg viewBox="0 0 24 24"><path d="M5 12h14m-7-7 7 7-7 7"/></svg></button>
      </div>`
    select(row)
  }
  function finish(save=false){
    if(save){
      if(!draft.commit())return
      if(currentRule()==='timed')try{localStorage.setItem('pg.fixture',JSON.stringify([...draft.sides,field]))}catch{}
      title()
    }
    const done=local
    local=undefined
    panel.close()
    if(done)done(save)
    else if(save)onDone()
  }
  function move(i:number,delta:number){
    row=i;draft.move(i,delta);render()
    panel.querySelector<HTMLButtonElement>(`button[data-row="${row}"][data-delta="${delta}"]`)?.focus({preventScroll:true})
  }
  panel.addEventListener('focusin',e=>{
    if(!(e.target instanceof HTMLButtonElement))return
    const d=e.target.dataset
    if(d.row!==undefined&&+d.row!==row)select(+d.row)
    else if('save' in d&&row!==3)select(3)
  })
  panel.onclick=e=>{
    const el=(e.target as Element).closest('button')
    if(!el)return
    const d=el.dataset
    if(d.row!=null)move(+d.row,Number(d.delta))
    else if('close' in d)finish()
    else if('save' in d)finish(true)
    else if(d.homePitch!==undefined){
      const side=d.homePitch==='0'?0:1
      draft.atHome(side)
      row=2;render()
      panel.querySelector<HTMLButtonElement>('[data-home-pitch="'+side+'"]')?.focus({preventScroll:true})
    }
    else if('swap' in d){draft.swap();render()}
    else if('reset' in d){
      draft.reset()
      row=0;render()
    }
  }
  panel.oncancel=e=>{e.preventDefault();finish()}
  function input(s:Input){
    if(!panel.open)return
    if(s.back||s.pause)return finish()
    if(s.navY)focusRow(row+s.navY)
    if(s.navX&&row!==3)move(row,s.navX)
    if(s.confirm){if(row===3)finish(true);else focusRow(row+1)}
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
      focusRow(row+(e.key==='ArrowUp'?-1:1))
    }else if(row!==3)move(row,e.key==='ArrowRight'?1:-1)
  },true)
  return {title,get active(){return panel.open},get ground(){return draft.ground.id},
    get sides(){return draft.sides},get preview(){return panel.querySelector<HTMLCanvasElement>('.lookIn canvas')},input,
    open(done?:(confirmed:boolean)=>void){
      local=done
      panel.classList.toggle('pgLocal',!!done)
      draft=fixtureDraft(currentRule());row=0;render();panel.showModal()
      focusRow(0)
    }}
}
