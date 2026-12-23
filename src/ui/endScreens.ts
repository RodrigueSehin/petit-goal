import {lookBook} from '../wardrobe.ts'
import type {Match,Side} from '../match.ts'
import {EXTRA_SECONDS} from '../matchRules.ts'
import {verdict} from '../shootout/series.ts'
import {badge} from '../badges.ts'
import {club,member,sideOf,matchShirts,playingNations} from '../squads.ts'
import {result} from './report.ts'
import {endText as copy} from './endText.ts'
import {bi,english} from '../i18n.ts'

type Hooks={
  rematch:(pointer:boolean)=>void
  /** Bloc de progression du joueur (XP, défis) affiché sous le résultat, s'il y en a un. */
  career?:(m:Match)=>string
  share?:()=>void
  change:()=>void
  menu:()=>void
  skip:()=>void
  reorder:(team:Side,from:number,to:number)=>void
}
type View={
  elapsed:number
  side:Side
  canSkip:boolean
  waiting:boolean
  local:boolean
  reduced?:boolean
}

const teams=[0,1] as const
let careerBlock:((m:Match)=>string)|undefined
const icons={
  rematch:'M20 11a8 8 0 1 0-2.2 6.4 M20 4v7h-7',
  next:'M4 12h15M13 6l6 6-6 6',
  change:'M3 8h18l-5-5M21 16H3l5 5',
  home:'M3 5h18M3 12h18M3 19h18',
  skip:'m4 5 10 7-10 7ZM19 5v14',
  check:'m4 12 5 5L20 6',
  cross:'M5 5l14 14M19 5 5 19',
  star:'M12 2l3 6.5 7 1-5.2 5 .9 7-5.7-3.2-6 3.2 1.1-7-5-5 7-1Z',
  pending:'M12 4a8 8 0 1 1-.1 0Z',
  bolt:'M13 2 4 14h7l-1 8 10-13h-7Z',
  grip:'M3 8h18M3 15h18'
}
const icon=(name:keyof typeof icons)=>`<svg class="pgIcon" aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[name]}"/></svg>`
const player=(id:number)=>member(id).name
export function stageOf(m:Match,elapsed:number){
  if(m.phase==='end'){
    if(elapsed<1.5)return m.shootout&&m.series.early?'early':'whistle'
    return 'results'
  }
  if(!m.shootout)return 'hidden'
  if(!m.series.intro)return 'board'
  if(m.series.clock<1.5)return 'whistle'
  return m.series.clock<2.7?'draw':'lineup'
}

type Step=ReturnType<typeof stageOf>
function score(m:Match){
  const [a,b]=m.score
  return `<div class="pgFigures"><b>${a}</b><span>${copy.versus}</span><b>${b}</b></div>`
}

// Pastilles du tableau. Elles s'ajoutent par paire dès le passage en mort
// subite et sont renseignées uniquement quand le tir est jugé.
export function shotRows(m:Match){
  const history=m.series.history
  // Un tir en vol figure déjà dans penaltyShots. Seules les paires
  // terminées permettent de décider si une nouvelle paire sera jouée.
  const pairs=history.length/2
  const next=pairs>=3&&Number.isInteger(pairs)&&!verdict(m.penaltyScore,[pairs,pairs],m.options.cupRound!==undefined).over
  const columns=Math.max(3,Math.ceil(pairs)+Number(next))
  const count=Math.min(10,columns),offset=columns-count
  const rows=teams.map(side=>{
    const results=history.filter(s=>s.team===side)
    const dots=Array.from({length:count},(_,i)=>{
      const attempt=results[offset+i]
      const desc=attempt?player(attempt.player)+copy.split+copy.names[attempt.result]:copy.pending
      return `<span role="img" class="pgDot ${attempt?.result??'pending'}" aria-label="${copy.kick(offset+i+1)+copy.split+desc}" title="${desc}">${icon(attempt?attempt.result==='goal'?'check':'cross':'pending')}</span>`
    }).join('')
    return `<div class="pgKickRow">${badge(club(side))}<b>${club(side).short}</b>
      <strong>${m.penaltyScore[side]}</strong>${dots}</div>`
  }).join('')
  return `<div class="pgKickRows" aria-live="polite" aria-label="${copy.shootout}">${history.length>=6&&count>3?'<div class="pgSudden">'+copy.death+'</div>':''}${rows}</div>`
}

function order(m:Match,v:View,side:Side){
  const ids=m.series.order[side]
  const edit=v.side===side||(m.options.duo==='versus'&&v.local)
  const row=ids.map((id,i)=>{
    const tag=edit?'button':'span'
    const attrs=edit?` data-seat="${side}" data-place="${i}" aria-label="${copy.move(player(id),i+1)}"`:''
    return `<${tag}${attrs}><b>${i===3?copy.death:copy.position(i+1)}</b>${player(id)}${edit?icon('grip'):''}</${tag}>`
  }).join('')
  return `<div class="pgRanks" style="--team:${matchShirts()[side]}"><div>${badge(club(side))}<strong>${club(side).name}</strong></div><div>${row}</div></div>`
}

export function intro(m:Match,v:View,step:Step){
  const other=step==='lineup'
  const side=m.series.first
  const coin=`<div class="pgToss" style="--age:${Math.max(0,m.series.clock-2.7)}s"><span>${copy.coin}</span><i>${icon('star')}</i>
    <b>${copy.first+copy.split+club(side).short}</b></div>`
  return `<div class="pgSetup">
    <div class="pgRoundLabel"><strong>${other?copy.shootout:copy.draw}</strong>${score(m)}</div>
    <div class="pgGridOrder">${order(m,v,0)}${order(m,v,1)}</div>
    <div class="pgSetupTail">${other?coin:`<b>${copy.shuffle}</b>`}${shotRows(m)}</div>
    ${v.canSkip?`<button id="pgSkip">${copy.skip}${icon('skip')}</button>`:''}
  </div>`
}

function summary(r:ReturnType<typeof result>){
  return `<div class="pgFacts"><h4>${r.attempts.length?copy.total:copy.summary}</h4>${r.stats.map(([a,b],i)=>{
    const unit=i===2?'%':''
    const left=a+b?100*a/(a+b):50
    return `<div><b>${a}${unit}</b><span>${copy.statNames[i]}</span><b>${b}${unit}</b><i class="${a+b?'':'pgNeutral'}" style="--left:${left}%"></i></div>`
  }).join('')}</div>`
}

function timeline(m:Match,r:ReturnType<typeof result>){
  const moments=r.moments.map(e=>{
    const who=player(e.player)
    const goal=e.kind==='goal'
    const note=goal?[
      sideOf(e.player)!==e.team?copy.own:e.special?m.techniques[e.player].name:'',
      e.assist!==undefined?copy.assist+' '+player(e.assist):''
    ].filter(Boolean).join(copy.split):m.techniques[e.player].name
    return `<li class="pgMoment" data-kind="${e.kind}"><time>${copy.minute(e.minute)}</time>${badge(club(e.team))}<b>${who}</b>
      ${e.kind==='special'||e.special?icon('bolt'):''}<span>${note}</span></li>`
  }).join('')
  const attempts=r.attempts.map((s,i)=>`<li class="pgMoment" data-kind="penalty"><time>${copy.position(1+Math.floor(i/2))}</time>
    ${badge(club(s.team))}<b>${player(s.player)}</b>
    <span>${s.result==='save'?copy.keeper(player(s.keeper)):copy.names[s.result]}</span>${icon(s.result==='goal'?'check':'cross')}</li>`).join('')
  return `<div class="pgTimeline"><h4>${copy.highlights}${attempts?'<span aria-hidden="true">⌄</span>':''}</h4>
    <div tabindex="0" role="region" aria-label="${copy.highlights}">${moments?' <ol>'+moments+'</ol>':''}${!moments&&!attempts?`<p>${copy.noMoments}</p>`:''}
    ${attempts?`<h5>${copy.shootout}</h5><ol>${attempts}</ol>`:''}</div></div>`
}

export function finalMarkup(m:Match,v:View){
  const r=result(m),colors=matchShirts()
  const tone=(side:Side)=>r.winner===null?copy.drawResult:r.winner===side?copy.won:copy.lost
  const team=(side:Side)=>`<div class="pgFinalTeam ${r.winner===side?'pgWon':''}" style="--team:${colors[side]}"><section class="pgLook">${badge(club(side))}${lookBook(club(side),side)}</section>
    <div><span>${tone(side)}</span><strong>${club(side).name}</strong></div></div>`
  const p=member(r.best)
  const cup=m.options.cupRound!==undefined
  const message=cup?(r.winner===0?bi('Qualification !','Through!'):bi('Élimination','Knocked out')):r.winner===null?copy.draw:m.options.duo&&!v.local?(r.winner===v.side?copy.youWon:copy.youLost):copy.finish
  return `<section class="pgFinal" role="dialog" aria-modal="true" aria-labelledby="pgResultTitle" style="--home:${colors[0]};--away:${colors[1]}">
    <div class="pgCap"><span>${m.stadium.name+copy.split+m.stadium.city}</span><strong id="pgResultTitle">${message}</strong><span></span></div>
    <div class="pgPodium">${team(0)}
      <div>${score(m)}${r.penalties?`<b>${copy.tabScore(...r.penalties)}</b>`:''}</div>${team(1)}
    </div>
    <div class="pgReport">
      <div class="pgBest" style="--team:${colors[sideOf(r.best)]}">
        <div>${icon('star')}<strong>${p.gender==='F'?copy.femalePlayer:copy.player}</strong></div>
        <canvas width="360" height="340" aria-label="${p.name}"></canvas>
        <div>${badge(club(sideOf(r.best)))}<strong>${p.name}</strong><span>${copy.points(r.points)}</span></div>
      </div>
      ${summary(r)}${timeline(m,r)}
    </div>
    ${careerBlock?.(m)??''}
    <div class="pgButtons">
      ${cup?`<button id="pgAgain">${bi("Tableau de la coupe","Cup bracket")}</button>`:
      // Coupe du Monde de Maracana : « Suivant » ramène aux matchs et résultats.
      playingNations()?`<button id="pgAgain">${icon('next')}${bi('Suivant','Next')}</button>`:`<button id="pgAgain" ${v.waiting&&!v.local?'disabled':''}>${icon('rematch')}${v.waiting?copy.waiting:copy.rematch}</button>
      <button id="pgChange">${icon('change')}${copy.change}</button>`}
      <button id="pgHome">${icon('home')}${copy.home}</button>
    </div>
  </section>`
}

function banner(m:Match,step:Step){
  const end=m.rules.seconds+(m.extraTime?EXTRA_SECONDS:0)
  const isTimed=end>0&&m.time>=end&&(!m.rules.goals||Math.max(...m.score)<m.rules.goals)
  const text=step==='early'?copy.early:isTimed&&!m.series.history.length?copy.whistle:copy.finish
  return `<div role="status" class="pgFinalWhistle"><span>${text}</span>${m.shootout&&!m.series.intro?shotRows(m):''}</div>`
}

export function endScreens(hooks:Hooks){
  careerBlock=hooks.career
  const root=document.createElement('div')
  root.id='pgEnds'
  root.hidden=true
  document.body.appendChild(root)
  let game:Match|null=null,step:Step='hidden',cached='',cursor=0
  let renderedEnglish=english
  let face:{canvas:HTMLCanvasElement;id:number}|null=null
  let canSkip=false
  let nextRank: {team:Side;index:number}|null=null
  function hide(){
    if(root.hidden)return
    game=face=drag=nextRank=null
    root.replaceChildren()
    root.hidden=true
    root.dataset.step=step='hidden'
    cached=''
    canSkip=false
  }
  function navigate(delta:number){
    const list=root.querySelectorAll<HTMLButtonElement>('.pgButtons button')
    if(!list.length)return
    do{cursor=(cursor+Math.sign(delta||1)+list.length)%list.length}while(list[cursor].disabled)
    list[cursor].focus({preventScroll:true})
  }
  function confirm(){
    if(step==='results')root.querySelectorAll<HTMLButtonElement>('.pgButtons button')[cursor]?.click()
    else if(canSkip)hooks.skip()
  }
  root.addEventListener('focusin',e=>{
    if(e.target instanceof HTMLButtonElement)cursor=Math.max(0,Array.from(root.querySelectorAll('button')).indexOf(e.target))
  })
  let lastGrip=-Infinity
  root.addEventListener('click',e=>{
    const target=e.target as HTMLElement
    if(target.closest('.pgRanks'))return
    switch(target.closest('button')?.id){
      case 'pgAgain':hooks.rematch(e.detail>0);break
      case 'pgChange':hooks.change();break
      case 'pgHome':hooks.menu();break
      case 'pgShare':hooks.share?.();break
      default:if(canSkip&&e.timeStamp-lastGrip>200)hooks.skip()
    }
  })
  let drag:{team:Side;from:number;x:number;y:number;button:HTMLElement;id:number}|null=null
  root.addEventListener('pointerdown',e=>{
    const button=(e.target as HTMLElement).closest<HTMLElement>('button[data-place]')
    if(!button||drag)return
    e.preventDefault()
    root.setPointerCapture(e.pointerId)
    drag={team:Number(button.dataset.seat) as Side,from:Number(button.dataset.place),x:e.clientX,y:e.clientY,button,id:e.pointerId}
    button.classList.add('pgLift')
  })
  root.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return
    drag.button.style.translate=`${e.clientX-drag.x}px ${e.clientY-drag.y}px`
  })
  const release=(e:PointerEvent)=>{
    if(drag?.id!==e.pointerId)return
    lastGrip=e.timeStamp
    drag.button.style.translate=''
    drag.button.classList.remove('pgLift')
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('[data-place]')
    if(e.type==='pointerup'&&target&&Number(target.dataset.seat)===drag.team&&Number(target.dataset.place)!==drag.from){
      hooks.reorder(drag.team,drag.from,Number(target.dataset.place))
    }
    drag=null
  }
  root.addEventListener('pointerup',release)
  root.addEventListener('pointercancel',release)
  root.addEventListener('keydown',e=>{
    if(step==='results'&&(e.target as HTMLElement).matches('.pgTimeline>div')&&['ArrowDown','ArrowUp'].includes(e.key)){
      e.stopPropagation()
      return
    }
    if(step==='results'&&e.key==='Tab'){
      const targets=root.querySelectorAll<HTMLElement>('[tabindex="0"],button:enabled')
      if(e.shiftKey&&document.activeElement===targets[0]){
        e.preventDefault()
        targets[targets.length-1].focus()
      }else if(!e.shiftKey&&document.activeElement===targets[targets.length-1]){
        e.preventDefault()
        targets[0].focus()
      }
      return
    }
    const el=(e.target as HTMLElement).closest<HTMLButtonElement>('button[data-place]')
    if(!el||!['ArrowDown','ArrowUp'].includes(e.key))return
    e.preventDefault()
    if(!game)return
    const index=Number(el.dataset.place),team=Number(el.dataset.seat) as Side
    const to=Math.max(0,Math.min(game.series.order[team].length-1,index+(e.key==='ArrowDown'?1:-1)))
    if(index!==to){
      nextRank={team,index:to}
      hooks.reorder(nextRank.team,index,to)
    }
  })

  function frame(m:Match,v:View){
    const next=stageOf(m,v.elapsed)
    if(next==='hidden'){hide();return}
    canSkip=next!=='results'&&m.series.intro&&v.canSkip
    if(next==='draw'||next==='lineup'){
      // Garder la cible du glisser-déposer en place pendant le changement de titre.
      if(drag&&m===game)return
    }else drag=null
    const key=[next,m.series.history.length,...m.score,...m.penaltyScore,v.waiting,canSkip,
      next==='draw'||next==='lineup'?m.series.order.join('.'):next==='results'?JSON.stringify(m.report.data):''].join(':')
    if(game===m&&key===cached&&renderedEnglish===english)return
    const translate=game===m&&step===next&&renderedEnglish!==english
    const timeline=translate?root.querySelector<HTMLElement>('.pgTimeline>div'):null
    const scroll=timeline?.scrollTop??0
    const focus=translate&&root.contains(document.activeElement)?document.activeElement as HTMLElement:null
    if(focus?.dataset.place){
      nextRank={team:Number(focus.dataset.seat) as Side,index:Number(focus.dataset.place)}
    }
    renderedEnglish=english
    game=m
    step=next
    cached=key
    face=null
    root.dataset.step=step
    root.classList.toggle('pgReduce',!!v.reduced)
    root.hidden=false
    if(step==='board')root.innerHTML=shotRows(m)
    else if(step==='results'){
      root.innerHTML=finalMarkup(m,v)
      face={canvas:root.querySelector<HTMLCanvasElement>('.pgBest canvas')!,id:result(m).best}
      if(translate){
        const list=root.querySelector<HTMLElement>('.pgTimeline>div')!
        list.scrollTop=scroll
        if(focus===timeline)list.focus({preventScroll:true})
        else if(focus)root.querySelectorAll<HTMLButtonElement>('.pgButtons button')[cursor]?.focus({preventScroll:true})
      }else{
        cursor=0
        if(!v.waiting||v.local)root.querySelector<HTMLButtonElement>('#pgAgain')!.focus({preventScroll:true})
      }
    }else if(step==='draw'||step==='lineup'){
      root.innerHTML=intro(m,v,step)
      if(nextRank){
        root.querySelector<HTMLButtonElement>(`[data-seat="${nextRank.team}"][data-place="${nextRank.index}"]`)?.focus({preventScroll:true})
        nextRank=null
      }else if(focus?.id==='pgSkip')root.querySelector<HTMLButtonElement>('#pgSkip')?.focus({preventScroll:true})
    }else root.innerHTML=banner(m,step)
  }
  return {frame,hide,get face(){return face},get step(){return step},navigate,confirm}
}
