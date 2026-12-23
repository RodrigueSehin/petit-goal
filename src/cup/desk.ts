import {badge} from '../badges.ts'
import {squads} from '../squads.ts'
import {stadiumById} from '../stadiums.ts'
import {bi,onLanguageChange} from '../i18n.ts'
import type {ControlsState} from '../controls.ts'
import type {Match,MatchOptions} from '../match.ts'
import {matchRules,type MatchRules,type Rule} from '../matchRules.ts'
import {rulesIcon,ruleSummary} from '../ui/matchSettings.ts'
import {advanceCup,awards,cupStage,cupStadium,currentGame,drawCup,loadCup,saveCup,type Cup,type CupGame} from './competition.ts'
import {localAsset} from '../streams.ts'
const trophy=localAsset('cup/trophy.webp'),spin=localAsset('cup/spin.webp')
import {NameEditor} from '../ui/nameEditor.ts'
import './desk.css'
import {mountTrophy} from '../ui/trophyStage.ts'

type Level=MatchOptions['difficulty']
type Page='pick'|'tree'|'recap'|'records'|'quit'
type Hooks={
  play:(run:Cup,away:number)=>void,reset:()=>void,reduced:()=>boolean
  settings?:(rule:Rule,rules:MatchRules,apply:(rule:Rule,rules:MatchRules)=>void)=>void
}
const title=()=>bi('Coupe TCHIN-TCHIN','TCHIN-TCHIN Cup')
const roundNames=()=>[bi('Huitièmes de finale','Round of 16'),bi('Quarts de finale','Quarter-finals'),bi('Demi-finales','Semi-finals'),bi('Finale','Final')]
export const stageName=(round:number)=>[bi('Huitième de finale','Round of 16'),bi('Quart de finale','Quarter-final'),bi('Demi-finale','Semi-final'),bi('Finale','Final')][round]
const levels=()=>[bi('Débutant','Beginner'),bi('Confirmé','Intermediate'),bi('Expert','Expert')]
const symbol=(id:string)=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`
const arrow=symbol('arrow'),pin=symbol('pin')
const back=`<span class="cupBack">${arrow}</span>`
const marker=(name:string)=>`<span class="cupTag">${name}</span>`
const heading=()=>`<h2>${bi('Coupe','TCHIN-TCHIN')} <em>${bi('TCHIN-TCHIN','Cup')}</em></h2>`
const icon=`<img src="${trophy}" alt="">`
const item=(label:string,n:number|string)=>`<div><strong>${n}</strong><small>${label}</small></div>`
const clubRow=(g:CupGame,id:number,i:number,me:number)=>{
  const mine=id===me
  return `<div class="cupSide${mine?' isMine':''}${g.winner===id?' through':g.score?' out':''}">
    ${id<0?'<i></i>':badge(squads[id])}<span>${id<0?'—':squads[id].short}</span>
    ${mine?marker(bi('Toi','You')):''}
    ${g.pens?`<small title="${bi('Tirs au but','Penalties')}">(${g.pens[i]})</small>`:''}<b>${g.score?.[i]??''}</b></div>`
}

function formatRules(rule:Rule,rules:MatchRules){
  const mode=rule==='mini'?'Petit Poto':'La Santé'
  return mode+' · '+(rules.seconds?'':bi('Sans chrono · ','No timer · '))+ruleSummary(rules)
}

function venue(c:Cup,r:number,g:CupGame){
  return stadiumById(cupStadium(c,r,g))
}
function bracket(c:Cup,draw:boolean){
  const current=currentGame(c)
  return `<div class="cupTree ${c.rounds.length===4?'cupSixteen':''} ${draw?'isDraw':''}">${c.rounds.map((round,r)=>`
    <section><h3>${roundNames()[cupStage(c,r)]}</h3>
    <div class="cupColumn">${round.map((g,i)=>{
      const ground=venue(c,r,g)
      return `<article class="cupGame ${current===g?'isNext':''}" style="--delay:${r?0:i*.14}s">
      <div class="cupVenue" title="${ground.name} · ${ground.city}">${pin}<span>${ground.name}</span></div>
      ${clubRow(g,g.a,0,c.team)}${clubRow(g,g.b,1,c.team)}
      </article>`
    }).join('')}</div></section>`).join('')}</div>`
}

function recap(c:Cup){
  const team=squads[c.team],{scorer,mvp}=awards(c)
  const goals=bi('Buts marqués','Goals for')
  const route=c.rounds.map((round,r)=>{
    const g=round.find(g=>g.a===c.team||g.b===c.team)
    if(!g?.score)return ''
    const i=Number(g.b===c.team),opp=squads[i?g.a:g.b]
    const score=(v:number[])=>v[i]+' – '+v[1-i]
    return `<div class="cupLeg"><span>${stageName(cupStage(c,r))}</span>${badge(opp)}<b>${opp.short}</b>
      <strong>${score(g.score)}${g.pens?` <small>(${score(g.pens)})</small>`:''}</strong></div>`
  }).join('')
  return `<div class="cupRoute">${route}</div>
    <div class="cupStats">${item(goals,c.gf)}${item(bi('Buts encaissés','Goals against'),c.ga)}
    ${item(bi('Meilleur buteur','Top scorer'),scorer<0?'—':team.players[scorer].name+' · '+c.goals[scorer])}
    ${item(bi('Joueur clé','MVP'),mvp<0?'—':team.players[mvp].name)}</div>`
}

// Les directions suivent la position des boutons, même après rotation de l’écran.
export function moveFocus(root:HTMLElement,x:number,y:number){
  const from=document.activeElement as HTMLElement
  const all=[...root.querySelectorAll<HTMLButtonElement>('button:enabled')].filter(node=>node.offsetWidth)
  if(!root.contains(from))return all[0]?.focus()
  const mid=(el:HTMLElement)=>{
    const box=el.getBoundingClientRect()
    return [box.left+box.width/2,box.top+box.height/2]
  }
  const [a,b]=mid(from)
  let nearest=Infinity,choice:HTMLElement|undefined
  for(const node of all){
    const [u,v]=mid(node)
    const d=x?(u-a)*x:(v-b)*y,cross=x?Math.abs(v-b):Math.abs(u-a)
    if(d<=4)continue
    const cost=d+cross*2.4
    if(cost<nearest){nearest=cost;choice=node}
  }
  choice?.focus()
}

export class CupDesk{
  private book=loadCup()
  private root=document.createElement('dialog')
  private button=document.querySelector<HTMLButtonElement>('#cup')!
  private page:Page='pick'
  private from:Page='pick'
  private team=0
  private level:Level=1
  private rule:Rule='timed'
  private rules=matchRules(this.rule,undefined,true)
  private saved=true
  // Fenêtre de modification des noms des joueurs du club choisi.
  private names=new NameEditor()
  private hooks:Hooks
  constructor(hooks:Hooks){
    this.hooks=hooks
    const root=this.root
    root.id='cupDesk'
    document.body.appendChild(root)
    root.addEventListener('cancel',e=>{e.preventDefault();this.back()})
    root.addEventListener('click',e=>{
      const btn=(e.target as Element).closest('button')
      if(btn)this.action(btn)
    })
    this.refresh()
    onLanguageChange(()=>{this.refresh();if(root.open)this.render()})
  }
  private refresh(){
    const c=this.book.cup
    const label=c&&c.champion===null?bi('Reprendre la coupe','Resume cup')+' · '+stageName(cupStage(c)):title()
    this.button.innerHTML=`${icon}<span>${label}</span>${symbol('chevron')}`
  }
  get active(){return this.root.open}
  get run(){return this.book.cup}
  get champion(){return !!this.run&&this.run.champion===this.run.team}
  private save(){
    this.saved=saveCup(this.book)
    this.refresh()
  }
  complete(g:Match){
    const cup=this.run
    if(!cup||g.options.cupRound!==cupStage(cup))return
    const ids=[0,1,2,6],read=(data:number[])=>ids.map(i=>data[i])
    const report=g.report,points=read(report.data.points)
    const shootoutSaves=g.series.history.filter(a=>a.team===1&&a.result==='save').length
    points[2]+=shootoutSaves
    this.book=advanceCup(this.book,{round:cup.round,score:[g.score[0],g.score[1]],
      pens:g.shootout?[g.penaltyScore[0],g.penaltyScore[1]]:null,
      goals:read(report.goals),assists:read(report.assists),points,saves:report.data.saves[0]+shootoutSaves})
    this.save()
  }
  open(team:number,level:number,afterMatch=false){
    if(this.saved)this.book=loadCup()
    const c=this.run
    this.team=team
    this.level=level as Level
    this.page=c&&(afterMatch||c.champion===null)?(afterMatch&&this.champion?'recap':'tree'):'pick'
    this.hooks.reset()
    this.root.showModal()
    this.render()
  }
  private close(){
    this.root.close()
    this.root.replaceChildren()
    this.hooks.reset()
  }
  private back(){
    if(this.page==='records')this.page=this.from
    else if(this.page==='quit')this.page='tree'
    else if(this.page==='recap')this.page='tree'
    else if(this.page==='tree'&&this.run?.champion!=null)this.page='pick'
    else return this.close()
    this.render()
  }
  read(input:ControlsState){
    if(this.names.active)return
    if(input.back||input.pause)this.back()
    else if(input.navX||input.navY)moveFocus(this.root,input.navX,input.navY)
    else if(input.confirm&&document.activeElement instanceof HTMLButtonElement&&this.root.contains(document.activeElement))document.activeElement.click()
  }
  key(e:KeyboardEvent){
    if(this.names.active)return
    if(e.key.startsWith('Arrow')){
      e.preventDefault()
      moveFocus(this.root,Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))
    }
    if(e.key==='Escape')e.preventDefault() // handled by Controls.read
  }
  private action(btn:HTMLButtonElement){
    const {act,team,cupLevel:level}=btn.dataset
    if(team!=null||level!=null){
      if(team!=null)this.team=team==='random'?Math.floor(Math.random()*squads.length):Number(team)
      if(level!=null)this.level=Number(level) as Level
      this.updatePick()
      return
    }
    if(act==='names'&&this.page==='pick'){
      this.names.open(this.team,()=>{btn.focus({preventScroll:true})})
      return
    }
    if(act==='settings'&&this.page==='pick'){
      this.hooks.settings?.(this.rule,{...this.rules},(rule,rules)=>{
        this.rule=rule
        this.rules=matchRules(rule,rules,true)
        this.root.querySelector('#cupRules')!.textContent=formatRules(this.rule,this.rules)
        btn.focus({preventScroll:true})
      })
      return
    }
    if(act==='prevRound'||act==='nextRound'){
      const tree=this.root.querySelector<HTMLElement>('.cupTree')!
      const [a,b]=tree.querySelectorAll('section')
      tree.scrollBy({left:(b.offsetLeft-a.offsetLeft)*(act==='prevRound'?-1:1),behavior:this.hooks.reduced()?'instant':'smooth'})
      return
    }
    if(act==='back')return this.back()
    if(act==='records'){this.from=this.page;this.page='records'}
    if(act==='tree')this.page='tree'
    if(act==='recap')this.page='recap'
    if(act==='quit')this.page='quit'
    if(act==='new'){
      if(this.page==='quit'){
        this.book={...this.book,cup:null}
        this.book.records.streak=0
        this.save()
      }
      this.page='pick'
    }
    if(act==='draw'){
      this.book=drawCup(this.book,this.team,this.level,Math.random,this.rule,this.rules)
      this.save()
      this.page='tree'
    }
    if(act==='play'&&this.run){
      const c=this.run,g=currentGame(c)
      if(!g)return
      this.close()
      this.hooks.play(c,g.a===c.team?g.b:g.a)
      return
    }
    this.render(act==='draw')
  }
  private updatePick(){
    const club=squads[this.team]
    this.root.querySelector('#cupPicked')!.textContent=club.name
    for(const el of this.root.querySelectorAll<HTMLElement>('[data-team],[data-cup-level]')){
      const on=el.dataset.team!=null?Number(el.dataset.team)===this.team:Number(el.dataset.cupLevel)===this.level
      if(el.dataset.team!=='random')el.setAttribute('aria-pressed',String(on))
    }
  }
  private pick(){
    return `<div class="cupForm">${heading()}
      <p class="cupLead">${bi('16 équipes · 4 victoires pour soulever la coupe','16 teams · 4 wins to lift the cup')}</p>
      <div class="cupPickTitle"><span>${bi('Ton équipe','Your team')}</span><b aria-live="polite" id="cupPicked"></b>
      <button data-act="names" title="${bi('Modifier les noms des joueurs','Edit player names')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>${bi('Noms','Names')}</button>
      <button data-team="random"><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="3" rx="5" width="26" height="26"/><path stroke-width="4" d="M10 10h.1M22 10h.1M16 16h.1M10 22h.1M22 22h.1"/></svg>${bi('Hasard','Random')}</button></div>
      <div class="cupClubs">${squads.map(c=>`<button data-team="${c.id}" title="${c.name} · ${c.city}" aria-label="${c.name}">${badge(c)}${c.short}</button>`).join('')}</div>
      <div class="cupLevel" role="group" aria-label="${bi('Niveau','Difficulty')}">${levels().map((l,i)=>`<button data-cup-level="${i}">${l}</button>`).join('')}</div>
      <button class="cupGo" data-act="draw">${bi('Tirage au sort','Draw teams')} ${arrow}</button>
    </div>`
  }
  private tree(c:Cup,draw:boolean){
    const next=currentGame(c),champion=c.champion
    const status=champion===null?(draw?bi('Tirage au sort','The draw'):roundNames()[cupStage(c)]):bi('Résultats','Results')
    const info=next?`<div class="cupMeeting">${badge(squads[c.team])}<b>${squads[c.team].short}</b><i>VS</i>
      ${badge(squads[next.a===c.team?next.b:next.a])}<b>${squads[next.a===c.team?next.b:next.a].short}</b></div>`:
      `<div class="cupMeeting">${icon} ${squads[champion!].name}</div>`
    const ground=next?venue(c,c.round,next):null
    return `<div class="cupBracket"><div class="cupHeadline">
      <button data-act="prevRound" aria-label="${bi('Tour précédent','Previous round')}">${symbol('chevron')}</button>
      <h2>${status}</h2><span>${title()} · ${levels()[c.difficulty]}</span>
      <button data-act="nextRound" aria-label="${bi('Tour suivant','Next round')}">${symbol('chevron')}</button></div>
      ${bracket(c,draw)}
      <div class="cupNext"><div>${info}<small>${ground?ground.name+' · '+ground.city+' <span>'+formatRules(c.rule,c.rules)+'</span>':bi('Vainqueur de la coupe','Cup winners')}</small></div>
        ${next?`<button class="cupGo" data-act="play">${bi('Jouer','Play')} ${arrow}</button>`:
        `<button class="cupGo" data-act="recap">${bi('Mon parcours','My run')} ${arrow}</button>`}
      </div></div>`
  }
  private records(){
    const r=this.book.records
    const best=r.goals.flat().reduce((best,n,i,arr)=>n>arr[best]?i:best,0)
    const leader=squads[Math.floor(best/4)].players[best%4],count=r.goals.flat()[best]
    return `<div class="cupForm"><h2>${bi('Palmarès','Trophy cabinet')}</h2>
      <div class="cupStats">${item(bi('Coupes','Titles'),r.wins)}${item(bi('Participations','Entries'),r.entries)}
        ${item(bi('Finales','Finals'),r.finals)}${item(bi('Victoires de suite','Best win streak'),r.bestStreak)}</div>
      <h3>${bi('Mes clubs titrés','My winning teams')}</h3>
      <div class="cupShelf">${squads.map((c,i)=>`<div title="${c.name}" class="${r.titles[i]?'':'empty'}">${badge(c)}<b>${r.titles[i]||'–'}</b></div>`).join('')}</div>
      <p>${count?bi('Meilleur buteur','Top scorer')+' · '+leader.name+' ('+count+')':bi('Gagne la finale et prends ton premier titre.','Win the final to take your first title.')}</p>
      ${this.run?.champion!=null?`<button class="cupGo" data-act="tree">${bi('Dernière coupe','Last cup')} ${arrow}</button>`:''}
    </div>`
  }
  private render(draw=false){
    const root=this.root,c=this.run,page=this.page
    const quiet=this.hooks.reduced()
    root.classList.toggle('quiet',quiet)
    root.dataset.page=page
    root.setAttribute('aria-label',title())
    const victory=this.champion
    const content=page==='pick'?this.pick():page==='records'?this.records():page==='tree'?this.tree(c!,draw&&!quiet):
      page==='quit'?`<div class="cupForm"><h2>${bi('Quitter la coupe ?','Leave the cup?')}</h2><p>${bi('Tu perdras le tirage et les matchs en cours. Ton palmarès restera intact.','This draw and your current progress will be lost. Your records will be kept.')}</p>
        <button class="cupGo" data-act="back">${bi('Continuer la coupe','Keep playing')}</button>
        <button class="cupLink" data-act="new">${bi('Abandonner','Withdraw')}</button></div>`:
      `<div class="cupForm"><h2>${victory?bi('Champions !','Champions!'):bi('Ton parcours','Your run')}</h2>
      <p class="cupLead">${squads[c!.team].name} · ${victory?title():bi('Élimination en ','Out in the ')+stageName(cupStage(c!)).toLowerCase()}</p>
      ${recap(c!)}<button class="cupGo" data-act="new">${bi('Nouvelle coupe','New cup')} ${arrow}</button></div>`
    const other=page==='tree'?(c?.champion===null?`<button data-act="quit">${bi('Abandonner','Withdraw')}</button>`:`<button data-act="new">${bi('Nouvelle coupe','New cup')}</button>`):''
    const label=bi('Réglages de la coupe','Cup settings')
    const settings=page==='pick'&&this.hooks.settings?
      `<button data-act="settings" aria-label="${label}" title="${label}" aria-haspopup="dialog" aria-describedby="cupRules">${rulesIcon}</button>`:''
    const top=page==='records'||page==='quit'?'':`${other}${settings}<button data-act="records">${icon} ${bi('Palmarès','Records')}</button>`
    root.innerHTML=`<div class="cupWorld" aria-hidden="true"><div class="cupGlow"></div><div class="cupHills"></div></div>
      <div class="cupWrap">
       <nav><button data-act="back">${back} ${page==='pick'||page==='tree'&&c?.champion===null?bi('Accueil','Home'):bi('Retour','Back')}</button>
        <div>${top}</div></nav>
       <div class="cupBody">${content}
       <div class="cupHero" aria-hidden="true"><div class="cupLight"></div>
        <img src="${quiet?trophy:spin}" alt="">
        <div class="cupBase"></div></div></div>
       <div class="cupFoot">${page==='pick'?`<span id="cupRules" aria-live="polite">${formatRules(this.rule,this.rules)}</span> · ${bi('Stades aléatoires','Random venues')}`:
       !this.saved?'':page==='tree'&&c?.champion===null?bi('Sauvegarde après chaque match','Saved after each match'):title()}
       ${this.saved?'':`<div role="status">${bi('Stockage indisponible · Garde cet onglet ouvert','Storage unavailable · Keep this tab open')}</div>`}</div>
      </div>`
    const hero=root.querySelector<HTMLImageElement>('.cupHero img')!
    if(!quiet)hero.onerror=()=>{hero.onerror=null;hero.src=trophy}
    // Le trophée en vrai 3D remplace l'image qui tourne ; elle reste en repli.
    mountTrophy(root.querySelector<HTMLElement>('.cupHero'),'tchin')
    if(page==='pick')this.updatePick()
    const tree=root.querySelector<HTMLElement>('.cupSixteen')
    if(tree&&c&&tree.scrollWidth>tree.clientWidth){
      const round=tree.querySelectorAll('section')[c.champion===null?c.round:c.rounds.length-1]
      tree.scrollLeft=round.offsetLeft-tree.querySelector('section')!.offsetLeft
    }
    root.scrollTop=0
    const target=page==='pick'?'[data-team][aria-pressed="true"]':'.cupGo'
    ;(root.querySelector<HTMLButtonElement>(target)??root.querySelector<HTMLButtonElement>('button')!)?.focus({preventScroll:true})
  }
}
