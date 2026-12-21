import {badge} from '../badges.ts'
import type {ControlsState} from '../controls.ts'
import {buttonIcon,type Device} from '../glyphs.ts'
import {bi} from '../i18n.ts'
import type {Match} from '../match.ts'
import type {createScene} from '../scene.ts'
import type {Sound} from '../sound.ts'
import {club} from '../squads.ts'
import {preludeFor,runningTime,shotAt,type Prelude,type Shot} from './entrance.ts'
import './intro.css'

type Stage=Awaited<ReturnType<typeof createScene>>

// Dialogue modal transparent sur le vrai terrain. La boucle de jeu reste
// en amont du décompte, même lors d'un saut depuis la toute première image.
export class CupIntro{
  private root=document.createElement('dialog')
  private button=document.createElement('button')
  private caption=document.createElement('div')
  private motion=matchMedia('(prefers-reduced-motion: reduce)')
  private stage?:Prelude
  private still=false
  private elapsed=0
  private skip=false
  private shot?:Shot['shot']
  private device?:Device
  constructor(){
    this.root.id='cupIntro'
    this.caption.className='arrivalCaption'
    this.button.id='cupSkip'
    this.button.onclick=()=>{this.skip=true}
    this.root.oncancel=e=>{e.preventDefault();this.skip=true}
    this.root.append(this.caption,this.button)
    document.body.append(this.root)
    window.addEventListener('keydown',e=>{
      if(!this.active||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return
      if(e.key.length!==1&&!['Escape','Enter','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key))return
      e.preventDefault()
      e.stopImmediatePropagation()
      if(!e.repeat)this.skip=true
    },true)
  }
  get active(){return this.root.open}
  start(m:Match,reduced:boolean,device:Device){
    const stage=preludeFor(m.options.cupRound)
    if(!stage)return false
    this.stage=stage
    this.still=reduced||this.motion.matches
    this.elapsed=0
    this.skip=false
    this.shot=undefined
    this.root.dataset.stage=stage
    this.root.setAttribute('aria-label',stage==='opening'?bi('Cérémonie d’ouverture','Opening ceremony'):bi('Avant-match de la finale','Cup final ceremony'))
    this.prompt(device)
    this.root.showModal()
    return true
  }
  private prompt(device:Device){
    this.device=device
    const label=bi('Passer','Skip')
    this.button.setAttribute('aria-label',label)
    this.button.innerHTML=(device==='touch'?'':buttonIcon(device,device==='ps'?'cross':'X'))+label+
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 5l8 7-8 7M13 5l8 7-8 7"/></svg>'
  }
  private title(shot:Shot['shot'],m:Match){
    const final=this.stage==='final'
    const name=bi('Coupe des Quartiers','Neighbourhood Cup')
    const opening=bi('Cérémonie d’ouverture','Opening ceremony')
    const show=final?bi('Finale','Final'):opening
    const teams=shot==='home'||shot==='away'
    const team=club(shot==='away'?1:0)
    const top=teams?team.city:shot==='convoy'?m.stadium.name+' · '+m.stadium.city:name
    const line=teams?team.name:shot==='teams'?club(0).short+'  –  '+club(1).short:shot==='trophy'?bi('Le trophée','The trophy'):show
    this.caption.innerHTML=(teams?badge(team):'')+'<div><small>'+top+'</small><strong>'+line+'</strong></div>'
  }
  frame(scene:Stage,m:Match,input:ControlsState,dt:number,device:Device,audio:Sound){
    const stage=this.stage!
    if(device!==this.device)this.prompt(device)
    if(this.skip||input.confirm||input.lob||input.pause||input.back||this.elapsed>=runningTime(stage,this.still)){
      this.root.close()
      this.caption.replaceChildren()
      this.stage=undefined
      audio.stop()
      return
    }
    const shot=shotAt(stage,this.elapsed,this.still)
    const cut=shot.shot!==this.shot
    if(cut){
      this.title(shot.shot,m)
      this.root.dataset.shot=shot.shot
      this.shot=shot.shot
    }
    const next=this.elapsed+dt
    if(!document.hidden){
      if(cut)audio.arrival(m,shot.shot,this.still)
      if(!this.still&&this.elapsed<1.93&&next>=1.93)audio.arrival(m,'brakes',false)
      this.elapsed=next
    }
    scene.arrival(m,shot,cut,this.still?0:dt,this.still)
  }
}
