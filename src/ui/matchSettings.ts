import {bi} from '../i18n.ts'
import {matchRules,minutes,MIN_SECONDS,MAX_SECONDS,MAX_GOALS,type MatchRules,type Rule} from '../matchRules.ts'
import type {ControlsState} from '../controls.ts'

export const rulesIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M9.6 2h4.8l.6 2.6 1.7.9 2.5-.8 2.3 4-1.9 1.9v2.8l1.9 1.9-2.3 4-2.5-.8-1.7.9-.6 2.6H9.6L9 19.4l-1.7-.9-2.5.8-2.3-4 1.9-1.9v-2.8L2.5 8.7l2.3-4 2.5.8 1.7-.9z"/><circle cx="12" cy="12" r="3.4"/></svg>'
type Apply=(mode:Rule,rules:MatchRules)=>void
type Toggle='halves'|'extra'|'penalties'
type Limit='seconds'|'goals'
const toggleIds={halves:'msHalves',extra:'msExtra',penalties:'msPenalties'} as const
const limits={seconds:'msSeconds',goals:'msGoals'} as const
const $=(id:string)=>document.getElementById(id)!

export function ruleSummary(r:MatchRules){
  const parts=[]
  if(r.seconds)parts.push(r.halves?'2 × '+minutes(r.seconds/2):minutes(r.seconds))
  if(r.goals)parts.push(r.goals+bi(' buts',' goals'))
  if(r.extra)parts.push('+30 s')
  if(r.penalties&&r.seconds)parts.push(bi('Pénos','Pens'))
  return parts.join(' · ')
}

export class MatchSettings{
  private dialog=document.createElement('dialog')
  private mode:Rule='timed'
  private cup=false
  private draft=matchRules('timed')
  private choices={timed:matchRules('timed'),mini:matchRules('mini')}
  private apply?:Apply
  private back?:()=>void
  get active(){return this.dialog.open}
  constructor(){
    const d=this.dialog
    d.id='matchSettings'
    d.setAttribute('aria-labelledby','msTitle')
    document.body.append(d)
    d.oncancel=e=>{e.preventDefault();this.close()}
    d.onkeydown=e=>{
      // Laisser Tab et les touches de validation aux vrais boutons.
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();this.close()}
      else if(e.key.startsWith('Arrow')){
        e.preventDefault();e.stopPropagation()
        this.nav(Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))
      }else if(e.key==='Enter'||e.key===' ')e.stopPropagation()
    }
  }
  open(mode:Rule,rules:MatchRules,cup:boolean,apply:Apply,back?:()=>void,saved?:Record<Rule,MatchRules>){
    if(this.active)return
    this.choices={timed:matchRules('timed',saved?.timed,cup),mini:matchRules('mini',saved?.mini,cup)}
    this.choices[mode]={...rules}
    this.mode=mode;this.cup=cup;this.draft=this.choices[mode];this.apply=apply;this.back=back
    const arrow=(sign:number,title:string)=>'<button type="button" data-step="'+sign+'" aria-label="'+title+'">'+(sign<0?'−':'+')+'</button>'
    const counter=(id:string,title:string,sub:string)=>'<div class="msRow" id="'+id+'"><button class="msEnable" role="switch" aria-label="'+title+'"><span><b>'+title+'</b><small>'+sub+'</small></span></button><div class="msCount">'+
      arrow(-1,bi('Réduire','Decrease')+' · '+title)+'<output aria-live="polite"></output>'+arrow(1,bi('Augmenter','Increase')+' · '+title)+'</div></div>'
    const toggle=(id:string,title:string)=>'<button class="msRow msToggle" role="switch" id="'+id+'"><span><b>'+title+'</b><small></small></span><i aria-hidden="true"></i></button>'
    this.dialog.innerHTML=`
      <div class="msHead"><div><small>${cup?bi('Coupe des quartiers','Neighbourhood Cup'):'Petit Goal'}</small>
      <h2 id="msTitle">${bi('Règles du match','Match rules')}</h2></div>
      <button id="msClose" aria-label="${bi('Annuler','Cancel')}">×</button></div>
      <div class="msContent">
      <div id="msMode" role="group" aria-label="${bi('Mode de jeu','Game mode')}">
        <button data-value="timed">La Santé</button><button data-value="mini">Petit Goal</button>
      </div>
      ${counter('msSeconds',bi('Temps de jeu','Match length'),bi('Durée totale','Total time'))}
      ${counter('msGoals',bi('Buts pour gagner','Goals to win'),bi('Fin dès la cible atteinte','First to the target wins'))}
      ${toggle('msHalves',bi('Mi-temps','Half-time'))}
      ${toggle('msExtra',bi('Prolongation','Extra time'))}
      ${toggle('msPenalties',bi('Tirs au but','Penalties'))}
      </div>
      <div class="msFoot"><button id="msReset">${bi('Par défaut','Reset')}</button><button id="msApply">${bi('Appliquer','Apply')} <svg aria-hidden="true"><use href="#arrow"/></svg></button></div>`
    $('msClose').onclick=()=>this.close()
    $('msApply').onclick=()=>this.close(true)
    $('msReset').onclick=()=>this.reset(this.mode)
    for(const button of this.dialog.querySelectorAll<HTMLButtonElement>('[data-value]')){
      button.onclick=()=>{this.mode=button.dataset.value as Rule;this.draft=this.choices[this.mode];this.refresh()}
    }
    for(const field of Object.keys(limits) as Limit[]){
      const row=$(limits[field])
      row.querySelector<HTMLButtonElement>('.msEnable')!.onclick=()=>{
        this.setLimit(field,this.draft[field]?0:field==='seconds'?180:3)
      }
      for(const button of row.querySelectorAll<HTMLButtonElement>('[data-step]'))button.onclick=()=>this.step(field,Number(button.dataset.step))
    }
    for(const field of Object.keys(toggleIds) as Toggle[]){
      $(toggleIds[field]).onclick=()=>{this.draft[field]=!this.draft[field];this.refresh()}
    }
    this.refresh()
    this.dialog.showModal()
    this.dialog.querySelector<HTMLButtonElement>('[aria-pressed=true]')!.focus({preventScroll:true})
  }
  private close(commit=false){
    const finish=this.apply,back=this.back
    this.apply=this.back=undefined
    this.dialog.close()
    if(commit)finish?.(this.mode,matchRules(this.mode,this.draft,this.cup))
    back?.()
  }
  private reset(mode:Rule){
    this.mode=mode
    this.draft=this.choices[mode]=matchRules(mode,undefined,this.cup)
    this.refresh()
  }
  private step(field:Limit,sign:number){
    const r=this.draft
    const [min,max,step]=field==='seconds'?[MIN_SECONDS,MAX_SECONDS,30]:[2,MAX_GOALS,1]
    const old=r[field]
    const value=!old?(sign>0?min:max):old===min&&sign<0||old===max&&sign>0?0:old+sign*step
    this.setLimit(field,value)
  }
  private setLimit(field:Limit,value:number){
    const r=this.draft
    r[field]=value
    if(!r.goals&&!r.seconds){
      if(field==='seconds')r.goals=3
      else r.seconds=180
    }
    this.refresh()
  }
  private refresh(){
    const r=this.draft
    for(const button of this.dialog.querySelectorAll<HTMLButtonElement>('[data-value]'))button.setAttribute('aria-pressed',String(button.dataset.value===this.mode))
    for(const field of Object.keys(limits) as Limit[]){
      $(limits[field]).querySelector('.msEnable')!.setAttribute('aria-checked',String(!!r[field]))
    }
    $('msSeconds').querySelector('output')!.textContent=r.seconds?minutes(r.seconds):bi('Libre','Off')
    $('msGoals').querySelector('output')!.textContent=r.goals?String(r.goals):bi('Aucun','Off')
    const clock=bi('Active le chrono','Requires a timer')
    const row=(field:Toggle,note:string)=>{
      const target=$(toggleIds[field]) as HTMLButtonElement
      const fixed=field==='penalties'&&this.cup
      target.disabled=!r.seconds||fixed
      target.setAttribute('aria-checked',String(fixed||!!r.seconds&&r[field]))
      target.querySelector('small')!.textContent=!r.seconds&&!fixed?clock:note
    }
    row('halves',bi('Changement de camp','Switch ends')+(r.seconds?' · 2 × '+minutes(r.seconds/2):''))
    row('extra',bi('30 s en cas d’égalité','30 s if tied'))
    row('penalties',this.cup?bi('Obligatoires en Coupe si égalité','Required if tied in the Cup'):
      r.extra?bi('Si égalité après prolongation','If still tied after extra time'):bi('Si égalité au coup de sifflet','If tied at full time'))
    const button=$('msReset')
    button.title=this.mode==='mini'?'Petit Goal':'La Santé'
  }
  private nav(x:number,y:number){
    const active=document.activeElement as HTMLButtonElement
    const rows=Array.from(this.dialog.querySelectorAll<HTMLElement>('#msClose,#msMode,.msRow:not(:disabled),.msFoot'))
    const i=rows.findIndex(row=>row.contains(active))
    if(y){
      const row=rows[(i+y+rows.length)%rows.length]
      const target=row.matches('button')?row:row.querySelector<HTMLElement>('[aria-pressed=true],.msEnable,#msApply')!
      target.focus();return
    }
    if(!x||i<0)return
    const row=rows[i]
    if(row.id==='msSeconds'||row.id==='msGoals'){
      row.querySelector<HTMLButtonElement>('.msEnable')!.focus()
      this.step(row.id==='msSeconds'?'seconds':'goals',x)
    }else if(row.id==='msMode'){
      const button=row.querySelector<HTMLButtonElement>('[aria-pressed=false]')!
      button.focus();button.click()
    }else if(row.matches('.msFoot'))$(x>0?'msApply':'msReset').focus()
    else if(row.matches('.msToggle')&&(row.getAttribute('aria-checked')==='true')!==(x>0))row.click()
  }
  read(input:ControlsState){
    if(input.back||input.pause)this.close()
    else if(input.navX||input.navY)this.nav(input.navX,input.navY)
    else if(input.confirm&&document.activeElement instanceof HTMLButtonElement&&this.dialog.contains(document.activeElement))document.activeElement.click()
  }
}
