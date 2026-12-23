import './localizeMenu'
import {TOP,cameraChoice,keepCamera,viewNames} from './camera'
import {bi,english,onLanguageChange} from './i18n.ts'
import {pauseMarkup,selectPlayer,freezeFrame} from './pause'
import {wardrobe} from './wardrobe'
import {endScreens} from './ui/endScreens'
import {homeItems,navigateHome,type HomeItem} from './ui/homeNavigation'
import './ui/endScreens.css'
import './shootout/desk.css'
import {PenaltyDesk,preferences} from './shootout/desk'
import {benchmark} from './shootout/benchmark'
import {Cinema} from './shootout/cinema'
import {DEFAULT,PETIT_GOAL,modes,initial} from './shootout/modes'
import './style.css'
import './horizon.css'
import './squadPicker.css'
import {squadPicker,selectedStadium,enterRule} from './squadPicker'
import {club,getSquads,setSquads} from './squads'
import {teamInstruction,smallInstruction,plays} from './combos'
import {chooseHomeBackdrop,chooseStadium,STADIUMS} from './stadiums'
import './arcade.css'
import './street.css'
import './matchday.css'
import './signboard.css'
import './pauseRoster.css'
import './course.css'
import {matchRules,sameRules,type EngineRule,type MatchRules,type Rule} from './matchRules'
import {MatchSettings,ruleSummary,rulesIcon} from './ui/matchSettings'
import './ui/matchSettings.css'
import { matchBoard, pauseActions, matchClock, type Source } from './signboard'
import { Practice, ComboPractice, drills, lessons, freePlay } from './training'
import { DefencePractice } from './defence'
import { course, mountPicker } from './course'
import { guidePage, devices } from './guide'
import { buttonIcon, glyph, hints, touchLabels, type Device } from './glyphs'
import { setupFullscreen } from './fullscreen'
import { enableAnalytics } from './analytics'
import { enableMetrics, measure, measureVisit, metricsEnabled, type MetricMode } from './audience.ts'
import { refreshPresenceText, setPlace, startPresence } from './presence.ts'
import { CareerDesk } from './career/profile.ts'
import { loadCareer, recordMatch, saveCareer, type Reward } from './career/store.ts'
import { localDay, type MatchSummary } from './career/progress.ts'
import { shareCard, whatsappLink } from './career/resultImage.ts'
import { reportMatch } from './career/online.ts'
import { unlockLabel } from './career/unlocks.ts'
import { SIGNATURES } from './signatures'
import { roster, playerCard, impact, names as players } from './roster'
import { stage, reveal, spin } from './loading'
import { Match, RUSH_RATE, type MatchOptions } from './match'
import { Showcase } from './showcase'
import { workshop } from './workshop'
import { Approach } from './approach'
import { mountSettings,settingsDevice,settingsNav } from './ui/settings'
import {lightLevel,nextPeriod,periods,readPeriod,showPeriod,type Period} from './ui/daylight'
import { annonceEquipe, jauge } from './vfx/ecran.ts'
import { Charge } from './charge'
import { Controls } from './controls'
import { LiveInputs } from './ui/liveInputs'
import './ui/liveInputs.css'
import { selectedFixture,applyFixture } from './fixture'
import { Duo } from './duo'
import { createScene } from './scene'
import { localAsset } from './streams'
import { Sound } from './sound'
import { CupDesk,stageName } from './cup/desk'
import { CompetitionChoice } from './ui/competitions.ts'
import { applyNames } from './customNames.ts'
import { applyLooks } from './maracana/looks.ts'
import { MaracanaMenu } from './maracana/menu.ts'
import { MaracanaPick } from './maracana/pick.ts'
import { matchPair, squadOf } from './maracana/squads.ts'
import { NATIONS } from './maracana/nations.ts'
import { MaracanaGroups } from './maracana/groups.ts'
import { WorldVictory } from './maracana/victory.ts'
import { Bench } from './maracana/bench.ts'
import { benchInfo, benchMarkup } from './maracana/benchPane.ts'
import { addGoals } from './maracana/records.ts'
import { loadPrefs as maracanaPrefs } from './maracana/store.ts'
import type { WorldCup } from './maracana/competition.ts'
import { playNations, member } from './squads.ts'
import { createGradeBanner } from './ui/gradeBanner.ts'
import { cupStage,cupStadium,currentGame } from './cup/competition'
import { Victory } from './cup/victory'
import { CupIntro } from './cup/intro'
import './ui/buttons.css'

enableAnalytics(import.meta.env.PROD,location.origin,'__pg' in window)
enableMetrics(import.meta.env.PROD,location.origin,'__pg' in window)
measureVisit()
// Matchs lancés et terminés, pour la mesure anonyme (plan produit, phase 0).
const started=new WeakMap<Match,MetricMode>(),ended=new WeakSet<Match>()
// Progression du joueur (plan produit, phase 1) : combos comptés pendant le match, récompense du dernier match.
const combos=new WeakMap<Match,number>()
let lastReward:{game:Match,reward:Reward,index:number}|undefined
const career=new CareerDesk(document.querySelector('#setup .brand'),()=>duo.openOnline())
// Compteur de joueurs en ligne sous le profil, sur le site de production seulement.
startPresence(metricsEnabled(),document.getElementById('careerStrip'))
/** Résumé du match pour la carrière, vu de l'équipe du joueur (premier camp). */
// Équipe du joueur de cet appareil : la 0, sauf à deux sur deux appareils où
// l'invité peut tenir la 1. À deux sur le même écran, personne n'est seul
// propriétaire du match : -1, pas de carrière.
function careerSide():number{
  if(!duo.mode)return 0
  return duo.ranked?duo.ranked.side:-1
}
function summary(m:Match,mode:MetricMode,side=0):MatchSummary{
  const other=1-side
  const pick=(pair:readonly number[])=>[pair[side],pair[other]] as [number,number]
  const [a,b]=pick(m.shootout?m.penaltyScore:m.score)
  const name=(team:number)=>club(team).flag?club(team).name:club(team).short
  return {mode,result:a>b?'win':a<b?'loss':'draw',goals:m.score[side],conceded:m.score[other],
    assists:m.players.filter(p=>p.team===side).reduce((n,p)=>n+(m.report.assists[p.id]??0),0),combos:combos.get(m)??0,
    day:localDay(),teams:[name(side),name(other)],penalties:m.shootout?pick(m.penaltyScore):null}
}
function careerBlock(m:Match){
  if(!lastReward||lastReward.game!==m)return ''
  const r=lastReward.reward
  return `<div class="pgCareer"><div><strong>+${r.xp} XP</strong><span>+${r.coins} POTO COINS</span>${r.after>r.before?`<em>${bi('Niveau','Level')} ${r.after} !</em>`:''}</div>
    <small>${r.parts.map(([label,xp])=>label+' +'+xp).join(' · ')}${r.capped?' · '+bi('plafond du jour atteint','daily cap reached'):''}</small>
    ${r.completed.map(c=>`<b>✓ ${c.label} · +${c.xp} XP</b>`).join('')}
    ${r.unlocks.map(id=>`<b class="pgUnlock">🔓 ${bi('Débloqué','Unlocked')} · ${unlockLabel(id)}</b>`).join('')}
    <p><button id="pgShare">${bi('Partager mon résultat','Share my result')}</button><a href="${whatsappLink(loadCareer().history[lastReward.index]??loadCareer().history[0])}" target="_blank" rel="noopener">WhatsApp</a></p></div>`
}
function metricMode():MetricMode{
  return worldMatch?'worldcup':ticket?'cup':duo.mode?'duo':practice?'training':game.options.rule
}
const el=(id:string)=>document.getElementById(id)!
const set=(id:string,s:string)=>{if(el(id).textContent!==s)el(id).textContent=s}
// Un seul tirage par chargement, indépendant du terrain choisi pour le match.
const homeBackdrop=chooseHomeBackdrop(Math.random())
set('loaderCity',homeBackdrop.city+'  ★  '+homeBackdrop.name)
// Ces fragments ne proviennent que des libellés du jeu et des pictogrammes locaux.
const fragments=new Map<string,string>()
function promptHtml(id:string,html:string){
  if(fragments.get(id)===html)return
  fragments.set(id,html)
  el(id).innerHTML=html
}
if(import.meta.env.DEV)window.addEventListener('keydown',e=>{
  if(e.code==='F8'&&!e.repeat)document.body.toggleAttribute('data-routes')
})
const localDev=import.meta.env.DEV&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)
const params=new URLSearchParams(location.search)
const quick=params.get('penos')==='1'
const levels=()=>english?['Beginner','Intermediate','Expert']:['Débutant','Confirmé','Expert']
const yard=()=>bi('La cour de Tantie Adjoua','Tantie Adjoua’s yard')
const restartNames=()=>english?{throw:'Throw-in',corner:'Corner',goalKick:'Goal kick',penalty:'Penalty'}:
  {throw:'Touche',corner:'Corner',goalKick:'Six mètres',penalty:'Péno'}
const power=new Charge()
const approach=new Approach()
const controls=new Controls()
const audio=new Sound(localAsset)
const play=el('start') as HTMLButtonElement
const desk=new PenaltyDesk()
const film=new Cinema()
const replay=document.createElement('button')
replay.id='pgFilm'
replay.textContent=bi('Ralenti   ››   Passer','Replay   ››   Skip')
replay.hidden=true
document.body.append(replay)
let practiceKicks=false
let finishAge=0,seen=false,localVotes=0
try{seen=sessionStorage.getItem('pg.seen.tab')==='1'}catch{}
const modal=el('overlay')
const tips=el('tips')
const pref=(key:string)=>{try{return localStorage.getItem('pg.'+key)}catch{return null}}
const liveInputs=new LiveInputs(el('liveInputs'))
let showInputs=pref('showInputs')==='1'
function save(k:string,v:string|number){try{localStorage.setItem('pg.'+k,String(v))}catch{}}
const pick=(k:string,d:number)=>{const n=Number(pref(k)??d);return Number.isInteger(n)&&n>=0&&n<3?n:d}
let store:Storage|undefined
try{store=localStorage}catch{}
let index=initial(params,store),difficulty=pick('level',1),enabled=pref('sound')!=='off',view=cameraChoice(store)

const testThrow=localDev&&!quick&&params.get('touche')
if(testThrow)index=PETIT_GOAL
let portrait=1
const displayPlayer=roster(id=>{portrait=id;showPlayer(0)})
let game=new Match(), state:'lineup'|'home'|'play'|'pause'|'end'|'guide'='home',count=0
let practice:Practice|null=null, guideTab=0
let picker:ReturnType<typeof mountPicker>|undefined
let practiceClubs:[number,number]|undefined
let guideFrom:Source='home'
let lastPad:Controls['pad']=null,previous='',choice=0,showFocus=false,ready=false
let homeItem:HomeItem='start'
const detectTouch=()=>matchMedia('(any-pointer:coarse), (hover:none)').matches||navigator.maxTouchPoints>0||innerWidth<=640
let touch=detectTouch(),forcedTouch=false
let rightStick=pref('stick')==='right',largeTouch=pref('touchSize')==='large'
function sizeControls(){
  document.body.classList.toggle('stickRight',rightStick)
  document.body.classList.toggle('largeTouch',largeTouch)
  for(const id of ['stickSide','buttonSize']){
    const button=document.getElementById(id)
    if(!button)continue
    button.textContent=id==='stickSide'?(rightStick?bi('Droite','Right'):bi('Gauche','Left')):
      (largeTouch?bi('Grande','Large'):bi('Normale','Normal'))
    button.setAttribute('aria-pressed',String(id==='stickSide'?rightStick:largeTouch))
  }
}
sizeControls()
function inputType():Device{
  return forcedTouch&&touch?'touch':controls.keyboardActive?'keyboard':controls.pad??(touch?'touch':'keyboard')
}
function tactile() {
  const visible=inputType()==='touch'
  document.body.classList.toggle('touch',visible)
  el('tactile').setAttribute('aria-pressed',String(visible))
  el('tactile').setAttribute('aria-label',visible?bi('Masquer les commandes tactiles','Hide touch controls'):bi('Afficher les commandes tactiles','Show touch controls'))
  device()
}
tactile()
el('tactile').onclick=()=>{touch=inputType()!=='touch';forcedTouch=true;controls.clear();power.clear();tactile()}
function lens(){
  el('camera').setAttribute('aria-pressed',String(view!==TOP))
  el('camera').setAttribute('aria-label',viewNames[view])
}
function changeCamera(next:number){view=next;keepCamera(view,store);lens()}
el('camera').onclick=()=>changeCamera((view+1)%3)
lens()
let menuDirty=true, menuTime=0
const settingsDesk=new MatchSettings()
function storedRules(rule:Rule){
  try{return matchRules(rule,JSON.parse(pref('rules.'+rule)??'{}'))}catch{return matchRules(rule)}
}
const formats={timed:storedRules('timed'),mini:storedRules('mini')}
const descriptionFor=(mode:EngineRule,rules:MatchRules)=>sameRules(rules,matchRules(mode))
  ?modes[mode==='mini'?PETIT_GOAL:DEFAULT][2]:ruleSummary(rules)
const editRules=el('editRules')
editRules.innerHTML=rulesIcon
editRules.onclick=e=>{
  e.stopPropagation()
  const initial=modes[index][0]
  settingsDesk.open(initial,formats[initial],false,(rule,rules)=>{
    formats[rule]=rules
    save('rules.'+rule,JSON.stringify(rules))
    change(0,rule===initial?0:1)
  },()=>{controls.clear(true);focusHome('rules')},formats)
}
function change(row:number,delta:number){
  if(row===0&&delta){
    index=(index+delta+modes.length)%modes.length
    enterRule(modes[index][0])
    menuDirty=true
    locationLabel()
  }
  if(row===1)difficulty=(difficulty+delta+3)%3
  const [rule,title]=modes[index]
  set('rule',title);set('desc',descriptionFor(rule,formats[rule]))
  editRules.title=bi('Règles du match','Match rules')
  editRules.setAttribute('aria-label',editRules.title)
  editRules.classList.toggle('custom',!sameRules(formats[rule],matchRules(rule)))
  const keepers=rule==='timed'
  displayPlayer.arrange(keepers)
  set('teamSize',keepers?bi('3 de champ + 1 gardien','3 outfield + 1 keeper'):bi('3 de champ · Sans gardien','3 outfield · No keeper'))
  el('rules').classList.toggle('compactGoal',rule==='mini')
  document.querySelectorAll('[data-level]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===difficulty)))
  el('levels').setAttribute('aria-describedby','level-'+difficulty)
  save('level',difficulty)
}
let preferredPeriod=readPeriod(pref('light')),cupLight:Period|undefined
const currentPeriod=()=>cupLight??preferredPeriod
let updateLight=()=>{}
function changePeriod(value:Period){
  if(cupLight!==undefined)cupLight=value
  else {preferredPeriod=value;save('light',value)}
  updateLight()
}
const clubs=squadPicker(()=>{change(0,0);menuDirty=true;controls.clear();locationLabel()},currentPeriod,()=>modes[index][0])
function locationLabel(){
 clubs.title()
 set('rallyPlace',homeBackdrop.id==='chezln'?bi('La terrasse de DJESS','DJESS’s terrace'):yard())
 const here=selectedStadium(),venue=STADIUMS.find(g=>g.id===here)
 const label=el('home').querySelector('.place')
 if(label){
   label.setAttribute('title',bi('Terrain du prochain match','Next match pitch'))
   label.innerHTML='<svg><use href="#pin"/></svg>'+(venue?(venue.name+' <em>·</em> '+venue.city).toUpperCase():bi('TERRAIN SURPRISE','RANDOM PITCH'))
 }
}
function pitchLabel(){
 const venue=state==='home'||state==='lineup'||state==='guide'&&guideFrom==='home'?homeBackdrop:game.stadium
 el('pitch').setAttribute('aria-label','Petit Poto, '+venue.name+bi(' à ',' in ')+venue.city)
}
change(0,0)
locationLabel()
pitchLabel()
el('clubs').onclick=()=>clubs.open()
type CupTicket={rule:Rule,rules:MatchRules,squads:[number,number],stadium:Match['stadium']['id'],level:MatchOptions['difficulty'],round:number,recorded:boolean}
let ticket:CupTicket|undefined
const cup=new CupDesk({
  settings:(mode,rules,apply)=>settingsDesk.open(mode,rules,true,apply,()=>controls.clear(true)),
  reset(){controls.clear();menuDirty=true},
  reduced:()=>preferences.motion,
  play(run,away){
    ticket={rule:run.rule,rules:run.rules,squads:getSquads(),stadium:cupStadium(run,run.round,currentGame(run)!),level:run.difficulty,round:cupStage(run),recorded:false}
    setSquads(run.team,away)
    cupLight=periods[Math.max(0,ticket.round-1)]
    updateLight()
    openMatch()
  }
})
// Match d'essai de la Coupe du Monde de Maracana, en attendant la compétition à 24 nations.
// Noms de joueurs choisis par le joueur pour les clubs TCHIN-TCHIN.
applyNames()
applyLooks()
let friendly:EngineRule|undefined,friendlyLevel:MatchOptions['difficulty']=1
// Match de la Coupe du Monde de Maracana en cours : son résultat est enregistré à la fin.
let worldMatch:{rules:MatchRules,recorded:boolean,champion?:WorldCup,bench:Bench,stadium:Match['stadium']['id'],
  weather?:MatchOptions['weather'],season:MatchOptions['season']}|undefined
// Échange en cours dans la pause : poste sur le terrain et remplaçant choisis.
const subPick={slot:-1,index:-1}
const benchLine=document.createElement('div')
benchLine.id='benchInfo'
benchLine.setAttribute('aria-live','polite')
const gradeBanner=createGradeBanner()
const maracanaName=()=>'Maracana'
const competitions=new CompetitionChoice({
  tchin:()=>cup.open(getSquads()[0],difficulty),
  maracana:()=>maracana.open(difficulty),
  resumable:()=>!!cup.run&&cup.run.champion===null
})
const maracanaPick=new MaracanaPick({
  next(nation,level){maracanaGroups.open(nation,level)},
  resume(){maracanaGroups.resume()},
  back(){maracana.open(friendlyLevel)},
  reset(){controls.clear();menuDirty=true}
})
const maracanaGroups=new MaracanaGroups({
  // Premier match de poule ; la visiteuse passe en tenue de rechange si les maillots se confondent.
  play(home,away,level,knockout,starters,barred,stadium){
    playNations(matchPair(home,away),[starters,[0,1,2,3,4,5]])
    // Paramètres de la Coupe du Monde : durée des mi-temps, moment de la journée, météo et saison.
    const prefs=maracanaPrefs()
    worldMatch={rules:matchRules('maracana',{seconds:prefs.half*120,halves:true,penalties:knockout},knockout),recorded:false,
      bench:new Bench(barred),stadium,weather:prefs.weather==='auto'?undefined:prefs.weather,season:prefs.season}
    cupLight=prefs.light;updateLight()
    friendly='maracana';friendlyLevel=level;openMatch()
  },
  back(running){if(running)maracana.open(friendlyLevel);else maracanaPick.open()},
  reset(){controls.clear();menuDirty=true}
})
const maracana=new MaracanaMenu({
  play(level){maracanaPick.open(level)},
  reset(){controls.clear();menuDirty=true}
})
el('cup').onclick=()=>competitions.open()
function backToCup(){
  home()
  cup.open(getSquads()[0],difficulty,true)
}
function backToWorldCup(){
  home()
  maracanaGroups.resume()
}
const parade=new Victory(backToCup)
const worldWin=new WorldVictory(backToWorldCup)
let worldTrophy=false
const prelude=new CupIntro()
for(const b of document.querySelectorAll<HTMLButtonElement>('[data-level]'))b.onclick=()=>change(1,Number(b.dataset.level)-difficulty)
for(const b of document.querySelectorAll<HTMLButtonElement>('#rules [data-step]'))b.onclick=()=>change(0,Number(b.dataset.step))
function homeTabOrder(active:boolean){
  // Les crédits précèdent la barre d’outils dans le DOM. En accueil, grouper
  // les actions avant les liens, puis laisser Tab sortir du jeu normalement.
  for(const id of homeItems)el(id).tabIndex=active?1:0
}
function homeTarget(target:EventTarget|null){
  if(state!=='home'||!(target instanceof Element))return
  const item=target.closest('#rules,#levels')??target.closest('button')
  return homeItems.find(id=>id===item?.id)
}
function focusHome(id:HomeItem){
  el(id).focus({preventScroll:true})
  homeItem=id;showFocus=true;highlight()
}
function buttons(){
  if(state==='guide')return ['continue']
  if(state==='end')return ['continue','leave']
  return pauseActions(!!practice).filter(id=>!ticket||id!=='retry')
}
function highlight(){
  document.querySelectorAll('.focused').forEach(i=>i.classList.remove('focused'))
  if(showFocus&&state!=='play'&&state!=='lineup'&&state!=='guide'){
    const selected=el(state==='home'?homeItem:buttons()[choice])
    selected?.classList.add('focused')
    if(!modal.hidden)selected?.scrollIntoView({block:'nearest'})
  }
}
let demo:Showcase|null=null
function demonstration(show:boolean){
  demo=show?new Showcase(portrait):null
  el('lineup').classList.toggle('replay',show)
  set('demo',show?bi('Fermer','Close'):bi('Voir le geste','Watch the move'))
}
el('demo').onclick=()=>demonstration(!demo)
function showPlayer(step:number){
  demonstration(false)
  portrait=displayPlayer.cycle(portrait,step)
  displayPlayer.display(portrait)
}
el('roster').onclick=()=>{mode('lineup');showPlayer(0)}
el('return').onclick=home
el('prev').onclick=()=>showPlayer(-1)
el('next').onclick=()=>showPlayer(1)
function nav(x:number,y:number,confirm:boolean){
  if(state==='home'){
    if(homeItem==='rules'&&confirm){editRules.click();return}
    const items=homeItems.filter(id=>!el(id).hidden&&!el(id).matches(':disabled'))
    const action=navigateHome(homeItem,x,y,confirm,items)
    if('focus' in action)focusHome(action.focus)
    else if('row' in action){change(action.row,action.delta);focusHome(homeItem)}
    else {focusHome(action.activate);el(action.activate).click()}
    return
  }
  if(state==='pause'&&practice){
    const opts=buttons()
    if(picker?.open){
      picker.navigate(opts[choice],y||x,confirm)
      return
    }
    if((x||confirm)&&picker?.navigate(opts[choice],x,confirm)){
      showFocus=true;highlight()
      return
    }
    if(x){showPlayers(x>0);return}
    if(y){
      const next=(choice+y+opts.length)%opts.length
      if((next>=4)!==playersOpen)showPlayers(next>=4)
      choice=next;showFocus=true;highlight()
      return
    }
  }else if(state==='pause'){
    if(x){showPlayers(x>0);return}
    if(playersOpen){
      const list=el('matchPlayers').querySelectorAll<HTMLElement>('article')
      if(list.length){rosterFocus=(rosterFocus+y+list.length)%list.length;list[rosterFocus].focus()}
      return
    }
  }
  if(state==='guide'){
    if(settingsNav(el('gameSettings'),x,y,confirm,()=>guideSide(false)))return
    if(x>0&&guideTab===devices.length-1)guideSide(true)
    else if(x)showGuide(guideTab+x)
    if(y)el('guideBody').scrollBy({top:125*y,behavior:'auto'})
    if(confirm){
      if(document.activeElement===el('guideCombo'))el('guideCombo').click()
      else resume()
    }
    return
  }
  if(state==='lineup'){if(confirm)demonstration(!demo);else showPlayer(x||y);return}

  showFocus=true
  const opts=buttons()
  if(y)choice=(choice+y+opts.length)%opts.length
  if(confirm)el(opts[choice]).click()
  highlight()
}
document.addEventListener('focusin',event=>{
  if(state!=='home')return
  const item=homeTarget(event.target)
  if(item)homeItem=item
  showFocus=!!item&&(event.target as Element).matches(':focus-visible')
  highlight()
})
document.addEventListener('close',event=>{
  const dialog=event.target
  if(state!=='home'||!(dialog instanceof HTMLDialogElement)||document.querySelector('dialog[open]'))return
  // « close » est différé. Une nouvelle flèche ou un Tab a pu passer entre-temps.
  if(showFocus&&document.activeElement===el(homeItem)||document.activeElement?.matches('a'))return
  if(dialog.id==='pgFixture')focusHome('clubs')
  if(dialog.id==='cupDesk'||dialog.id==='cupChoice'||dialog.id==='maracanaMenu'||dialog.id==='maracanaPick'||dialog.id==='maracanaGroups')focusHome('cup')
  if(dialog.id==='duoDesk')focusHome('duo')
},true)
let skipReturn=false
window.addEventListener('pointerdown',event=>{
  homeItem=homeTarget(event.target)??homeItem
  if(picker?.open&&!(event.target as Element).closest('#drillPicker'))picker.close(false)
  showFocus=false;highlight()
  if(state==='play' && game.retrieval && !(event.target as Element)?.closest('button,[data-action],#stick,#duoStick'))skipReturn=true
})
window.addEventListener('keydown',e=>{
  if(settingsDesk.active)return
  if(cup.active){cup.key(e);return}
  if(career.active){career.key(e);return}
  if(maracana.active){maracana.key(e);return}
  if(maracanaPick.active){maracanaPick.key(e);return}
  if(maracanaGroups.active){maracanaGroups.key(e);return}
  if(competitions.active){competitions.key(e);return}
  if(parade.active){parade.key(e);return}
  if(worldWin.active){worldWin.key(e);return}
  if(state==='play'&&ends.step==='results'&&!e.repeat){
    if(duo.shared&&e.code==='KeyF'){e.preventDefault();rematch(2);return}
    if(e.key.startsWith('Arrow')){e.preventDefault();ends.navigate(/Left|Up/.test(e.key)?-1:1)}
    if(e.key==='Enter'){e.preventDefault();ends.confirm()}
    return
  }
  if(state==='play'&&e.key==='Enter'&&!e.repeat&&(game.series.intro||film.replay)){
    e.preventDefault();advanceShow()
  }
  if(duo.openDialog||state==='play'||!ready||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
  if(state==='guide'){
    if(e.key==='Escape'&&e.target instanceof HTMLInputElement){e.preventDefault();resume();return}
    if(e.target instanceof HTMLButtonElement){
      if(e.code==='Space'){e.preventDefault();e.target.click();return}
      if(e.key==='Enter')return
    }
  }
  if(state==='pause'&&practice&&picker?.open&&e.key==='Enter'){
    e.preventDefault();nav(0,0,true);return
  }
  if(state==='pause'&&e.key==='Enter'&&e.target instanceof HTMLElement&&e.target.matches('[data-pause-player]')){
    e.preventDefault();e.target.click();return
  }
  const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
  const y=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
  if(state==='home'){
    const confirm=e.key==='Enter'||e.code==='Space'
    if((x||y||confirm)&&!document.activeElement?.matches('a')){
      e.preventDefault();nav(x,y,confirm)
    }
    return
  }
  if(x||y||e.key==='Enter'&&(!document.activeElement?.matches('button,a')||showFocus)){
    e.preventDefault()
    if(state!=='guide'&&!picker?.open)(document.activeElement as HTMLElement)?.blur()
    nav(x,y,e.key==='Enter')
  }
  if(e.key==='Tab'){showFocus=false;highlight()}
})
let freeze:()=>void=()=>{}
const rosterPane=el('matchPlayers')
let playersOpen=false,rosterFocus=0
function selectCard(event:Event){
  const row=(event.target as Element).closest<HTMLElement>('[data-pause-player]')
  if(!row)return
  selectPlayer(rosterPane,row)
  rosterFocus=Array.from(rosterPane.querySelectorAll('article')).indexOf(row)
}
rosterPane.addEventListener('focusin',selectCard)
rosterPane.addEventListener('click',selectCard)
// Remplacements de la Maracana : un joueur sur le terrain puis un remplaçant, dans un ordre ou l'autre.
rosterPane.addEventListener('click',e=>{
  const btn=(e.target as Element).closest<HTMLButtonElement>('[data-sub-field],[data-sub-bench]')
  if(!btn||!worldMatch)return
  const {subField,subBench}=btn.dataset
  if(subField!=null)subPick.slot=subPick.slot===Number(subField)?-1:Number(subField)
  if(subBench!=null)subPick.index=subPick.index===Number(subBench)?-1:Number(subBench)
  if(subPick.slot>=0&&subPick.index>=0){
    worldMatch.bench.substitute(game,0,subPick.slot,subPick.index)
    subPick.slot=subPick.index=-1
  }
  rosterPane.innerHTML=benchMarkup(game,worldMatch.bench,subPick)
  rosterPane.querySelector<HTMLButtonElement>(subField!=null?`[data-sub-field="${subField}"]`:`[data-sub-bench="${subBench}"]`)?.focus()
})
el('drillPicker').addEventListener('focusin',e=>{
  if(state!=='pause'||!practice)return
  const i=buttons().indexOf((e.target as HTMLElement).id)
  if(i>=4){choice=i;playersOpen=true;modal.classList.add('playersOpen')}
})
function showPlayers(active:boolean){
  if(!active)picker?.close(false)
  playersOpen=active
  modal.classList.toggle('playersOpen',active)
  el('tabPlayers').setAttribute('aria-pressed',String(active))
  el('tabMenu').setAttribute('aria-pressed',String(!active))
  if(practice)choice=active?4:0
  if(active&&practice)el('chapterPick').focus({preventScroll:true})
  else if(active)rosterPane.querySelector<HTMLElement>('article[aria-pressed=true]')?.focus()
  else el('continue').focus({preventScroll:true})
}
el('tabMenu').onclick=()=>showPlayers(false)
el('tabPlayers').onclick=()=>showPlayers(true)
function mode(s:typeof state){
  if(s!=='play')liveInputs.hide()
  el('rush').hidden=true
  if(s!=='pause'){picker?.close(false);picker=undefined}
  const paused=s==='pause'||s==='guide'&&guideFrom==='pause'
  if(s!=='play'&&!paused){desk.hide();ends.hide();replay.hidden=true}
  modal.classList.toggle('frozen',paused)
  modal.classList.toggle('quiet',preferences.motion)
  if(s==='pause'){
    el('drillPicker').hidden=!practice
    set('tabPlayers',practice?bi('Exercices','Drills'):worldMatch?bi('Remplacements','Substitutions'):bi('Joueurs','Players'))
    subPick.slot=subPick.index=-1
    rosterPane.innerHTML=practice?'':worldMatch?benchMarkup(game,worldMatch.bench,subPick):pauseMarkup(game,inputType(),duo.secondSeat)
    rosterPane.scrollTop=0
    showPlayers(false)
  }
  state=s;choice=0;modal.hidden=['home','play','lineup'].includes(s)
  setPlace(s==='home'||s==='guide'?'menu':'match')
  pitchLabel()
  el('lineup').hidden=s!=='lineup'
  document.body.dataset.view=s==='guide'?guideFrom:s
  el('tools').inert=!modal.hidden;el('home').inert=!modal.hidden;el('hud').inert=!modal.hidden
  controls.clear(s==='play'&&!!practice&&practice.step!==freePlay&&!(practice instanceof ComboPractice))
  if(!paused&&!(s==='play'&&modal.classList.contains('resuming')))power.clear()
  modal.classList.remove('resuming')
  ;(document.activeElement as HTMLElement)?.blur()
  homeTabOrder(s==='home')
  if(s==='home')focusHome(homeItem)
  else {
    if(!modal.hidden&&s!=='guide')el('continue').focus({preventScroll:true})
    highlight()
  }
  menuDirty=true
}
function training(step:number){
  if(!ready)return
  audio.stop();audio.enable(enabled)
  practiceClubs??=getSquads()
  const chapter=step>=drills.length&&step<lessons.length
  // Les bases mettent en scène des techniques précises d’Yvan et d’Aïcha.
  // Le reste du parcours se joue avec les équipes choisies avant la séance.
  if(step<freePlay)setSquads(0,1)
  else if(!chapter)setSquads(...practiceClubs)
  const level=difficulty as MatchOptions['difficulty']
  practice=chapter?new ComboPractice(step,level,inputType(),practiceClubs):
    step>=lessons.length?new DefencePractice(step,level,inputType()):new Practice(step,level,step===freePlay?
      {rule:modes[index][0],stadium:chooseStadium(selectedStadium())}:undefined)
  document.body.classList.toggle('inCombos',chapter)
  game=practice.match
  count=0;previous='';mode('play');audio.start(game)
  document.body.classList.add('practising')
  document.body.classList.toggle('freestyle',step===freePlay)
  set('course',step===freePlay?game.stadium.name:course(practiceClubs[0]).caption(step))
  el('free').hidden=step===freePlay
  el('practice').hidden=false
  hud()
}
function endPractice(){
  if(practiceClubs)setSquads(...practiceClubs)
  practiceClubs=undefined
  document.body.classList.remove('inCombos')
  practice=null;el('practice').hidden=true;document.body.classList.remove('practising','freestyle')
}
el('train').onclick=()=>training(0)
el('watchCombo').onclick=()=>{
  if(state!=='play'||!(practice instanceof ComboPractice)||!practice.canShowDemo)return
  practice.toggleDemo()
  power.clear()
  hud()
}
el('again').onclick=()=>training(practice!.step)
el('skip').onclick=()=>training(course(practiceClubs![0]).next(practice!.step))
el('free').onclick=()=>training(freePlay)
window.addEventListener('keydown',e=>{
  if(!practice||state!=='play'||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.code==='KeyH')el('watchCombo').click()
  if(e.code==='KeyT')el('again').click()
  if(e.code==='KeyR')el('skip').click()
})
function openMatch(rematch=false,direct=false,duoRules?:MatchRules){
  endPractice()
  if(!ready || !duo.mode&&document.body.classList.contains('boot'))return
  practiceKicks=direct||rematch&&practiceKicks
  audio.stop();audio.enable(enabled)
  desk.hide();ends.hide();finishAge=localVotes=0
  replay.hidden=true
  game=new Match({stadium:ticket?.stadium??worldMatch?.stadium??(rematch?game.stadium.id:chooseStadium(selectedStadium())),
    difficulty:ticket?.level??(friendly?friendlyLevel:difficulty as MatchOptions['difficulty']),rule:ticket?.rule??friendly??modes[index][0],
    rules:ticket?.rules??(practiceKicks?undefined:duoRules??(rematch?game.rules:friendly?worldMatch?.rules??matchRules(friendly):formats[modes[index][0]])),
    cupRound:ticket?.round,control:'team',duo:duo.mode,weather:worldMatch?.weather,season:worldMatch?.season})
  if(practiceKicks)game.startShootoutForTesting()
  started.set(game,metricMode())
  measure({name:'start',mode:started.get(game)!})
  if(!ticket&&testThrow&&index===PETIT_GOAL)game.startThrowForTesting(testThrow==='face'?-1:1)
  count=practiceKicks?0:3.1
  previous='';mode('play');hud()
  if(practiceKicks)audio.start(game)
  else if(ticket&&prelude.start(game,preferences.motion,inputType()))count=2.15
  else if(ticket)spin(()=>stageName(game.options.cupRound!)+'  ·  '+levels()[game.options.difficulty],()=>club(0).short+'  –  '+club(1).short,game.stadium)
  else spin(()=>(game.maracana?maracanaName():modes[index][1])+'  ·  '+levels()[difficulty],()=>descriptionFor(game.options.rule,game.rules),game.stadium)
}
function home(){
  if(started.has(game)&&!ended.has(game)){ended.add(game);measure({name:'left',mode:started.get(game)!})}
  friendly=undefined
  if(worldMatch){cupLight=undefined;updateLight()}
  worldMatch=undefined
  playNations(null)
  ;(document.getElementById('gradeBanner') as HTMLElement|null)?.setAttribute('hidden','')
  duo.leave();endPractice();demonstration(false);audio.stop()
  if(ticket){
    const {squads}=ticket
    ticket=undefined;cupLight=undefined
    setSquads(...squads);updateLight()
  }
  mode('home')
}
function sound(){
  el('sound').querySelector('use')!.setAttribute('href',enabled?'#speaker':'#silent')
  el('sound').setAttribute('aria-label',enabled?bi('Couper le son','Mute sound'):bi('Activer le son','Enable sound'))
}
sound()
function toggleSound(){
  enabled=!enabled
  save('sound',enabled?'on':'off')
  audio.enable(enabled)
  sound()
  return enabled
}
el('sound').onclick=toggleSound
el('guide').onclick=()=>panel('guide')
el('matchGuide').onclick=()=>panel('guide')
play.onclick=()=>{friendly=undefined;openMatch()}
setupFullscreen(document,el('fullscreen'))
function panel(s:'guide'|'end'|'pause'){
  if(s==='guide')guideFrom=state==='pause'?'pause':'home'
  if(s==='pause'&&state!=='guide'){freeze();audio.pause(true);duo.paused(true)}
  set('where',s==='guide'&&guideFrom==='home'?homeBackdrop.name:game.stadium.name)
  modal.classList.toggle('manual',s==='guide')
  el('gameSettings').hidden=el('guideTabs').hidden=el('guideCombo').hidden=s!=='guide'
  modal.classList.remove('settingsOpen')
  modal.classList.toggle('lessons',!!practice&&s!=='guide')
  modal.classList.toggle('result',s==='end')
  el('stoppage').hidden=true
  if(s==='guide'){
    renderGuide(devices.indexOf(inputType()))
  }else if(practice){
    set('title',bi('Entraînement','Training'))
    el('details').textContent=course(practiceClubs![0]).title(practice.step)
    picker=mountPicker(el('drillPicker'),practice.step,practiceClubs![0],training)
  }else{
    const owner=duo.mode?bi('Or','Gold'):undefined
    const board=matchBoard(game,s==='end',ticket?stageName(ticket.round):game.maracana?maracanaName():modes[index][1],levels()[game.options.difficulty],owner)
    const [a,b]=game.shootout?game.penaltyScore:game.score
    set('title',s==='end'&&duo.mode==='versus'&&a!==b?club(a>b?0:1).short+bi(' gagne !',' wins!'):board.title)
    set('timeLeft',board.clock)
    el('stoppage').hidden=!board.clock
    el('details').innerHTML=board.html
  }
  el('details').scrollTop=0
  el('details').parentElement!.scrollTop=0
  el('continue').querySelector('span')!.textContent=s==='guide'?(guideFrom==='pause'?bi('Retour à la pause','Back to pause menu'):bi('Retour','Back')):
    s==='end'?duo.stopped?bi('Terminer','Finish'):worldMatch?bi('Suivant','Next'):bi('Revanche','Rematch'):bi('Reprendre','Resume')
  el('retry').hidden=s!=='pause'||!!ticket
  el('matchGuide').hidden=s!=='pause'
  el('leave').hidden=s==='guide'
  el('retry').querySelector('span')!.textContent=practice?bi('Refaire l’exercice','Retry drill'):bi('Recommencer','Restart')
  mode(s)
  if(s==='guide'){
    el('input'+guideTab).focus({preventScroll:true})
    scrollToCombos(practice instanceof ComboPractice)
  }
}
function atCombos(){
  const pane=el('guideBody'),section=pane.querySelector('.comboGuide')
  return !!section&&section.getBoundingClientRect().top<=pane.getBoundingClientRect().top+4
}
function comboShortcut(){
  if(state!=='guide')return
  const up=atCombos(),shortcut=el('guideCombo')
  shortcut.classList.toggle('up',up)
  const text=up?bi('En haut','Top'):'Combos'
  const label=shortcut.querySelector('span')!
  if(label.textContent!==text)label.textContent=text
}
function scrollToCombos(open:boolean){
  const pane=el('guideBody')
  if(!open)pane.scrollTop=0
  else pane.scrollTop+=pane.querySelector('.comboGuide')!.getBoundingClientRect().top-pane.getBoundingClientRect().top-2
  comboShortcut()
}
el('guideCombo').onclick=()=>scrollToCombos(!atCombos())
function guideSide(right:boolean){
  modal.classList.toggle('settingsOpen',right)
  el('showSettings').setAttribute('aria-pressed',String(right))
  el('showControls').setAttribute('aria-pressed',String(!right))
  const first=el('language').querySelector<HTMLElement>('[aria-pressed=true]')!
  ;(right?first:el('input'+guideTab)).focus({preventScroll:true})
  if(right)first.scrollIntoView({block:'nearest'})
}
el('showSettings').onclick=()=>guideSide(true)
el('showControls').onclick=()=>guideSide(false)
el('closeGuide').onclick=resume
function renderGuide(page:number){
  set('title',bi('Commandes','Controls'))
  set('showControls',bi('Commandes','Controls'))
  set('showSettings',bi('Réglages','Settings'))
  set('closeGuide',bi('Retour','Back'))
  el('guideTabs').setAttribute('aria-label',bi('Commandes et réglages','Controls and settings'))
  mountSettings(el('gameSettings'),audio,enabled,toggleSound,{
    camera:view,changeCamera,period:currentPeriod(),changePeriod,showInputs,
    changeInputs(show){showInputs=show;save('showInputs',Number(show))}
  })
  showGuide(page)
  guideSide(modal.classList.contains('settingsOpen'))
}
function showGuide(page:number){
  const keepCombos=state==='guide'&&atCombos()
  guideTab=(page+devices.length)%devices.length
  el('details').innerHTML=guidePage(guideTab)
  el('guideBody').onscroll=comboShortcut
  settingsDevice(devices[guideTab],touch)
  for(let i=0;i<devices.length;i++)el('input'+i).onclick=()=>showGuide(i)
  el('details').scrollTop=0
  el('details').parentElement!.scrollTop=0
  scrollToCombos(keepCombos)
  el('input'+guideTab).focus({preventScroll:true})
  el('stickSide').onclick=()=>{rightStick=!rightStick;save('stick',rightStick?'right':'left');sizeControls()}
  el('buttonSize').onclick=()=>{largeTouch=!largeTouch;save('touchSize',largeTouch?'large':'normal');sizeControls()}
  sizeControls()
}
function resume(){
  if(picker?.close())return
  if(state==='lineup'){if(demo)demonstration(false);else home()}
  else if(state==='end'){if(duo.stopped)home();else if(!duo.restart(true))openMatch()}
  else if(state==='guide'){
    if(guideFrom==='pause')panel('pause')
    else home()
  }
  else if(state==='pause'&&duo.paused(false)){modal.classList.add('resuming');mode('play');audio.pause(false)}
}
el('continue').onclick=resume
el('retry').onclick=()=>{if(practice)training(practice.step);else if(!duo.restart(false))openMatch()}
el('leave').onclick=home
el('pause').onclick=()=>{reveal();panel('pause')}
function pause(){if(!game.warmup&&!prelude.active&&!parade.active&&!worldWin.active&&game.phase!=='end'&&state==='play'&&!el('tools').hidden){reveal();panel('pause')}}
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('resize',()=>{
  menuDirty=true
  if(!forcedTouch){touch=detectTouch();tactile()}
  if(state==='guide'){settingsDevice(devices[guideTab],touch);comboShortcut()}
})
let comboTip:{link:Match['link'],node:HTMLElement,caption:string}|undefined
function hud(target=-1){
  const [a,b]=game.score
  set('us',''+a);set('them',''+b)
  const {rule}=game.options
  const shootout=game.shootout, restart=game.restartKind, team=game.restartTeam
  const spot=shootout||game.penaltyActive
  const watching=duo.secondSeat&&game.secondActive>=0?game.secondActive:game.active
  const mySide=game.players[watching].team
  const title=ticket?stageName(ticket.round):game.maracana?maracanaName():modes[rule==='mini'?PETIT_GOAL:DEFAULT][1]
  set('timer',shootout?bi('Pénos  ','Pens  ')+game.penaltyScore.join(' – ')+bi('   ·   Tir ','   ·   Kick ')+
    Math.min(ticket?Infinity:10,Math.max(...game.penaltyShots)+(game.restartKind&&team===0?1:0)||1):
    title+'  ·  '+matchClock(game))
  const interval=el('matchInterval')
  interval.hidden=game.interval<=0
  if(game.interval>0){
    set('periodTitle',game.extraTime?bi('Prolongation','Extra time'):bi('Mi-temps','Half-time'))
    set('periodNote',(game.extraTime?bi('30 secondes','30 seconds'):bi('Changement de camp','Switch ends'))+'  ·  '+Math.ceil(game.interval))
  }
  const action=restart?restartNames()[restart]:''
  const device=inputType(),phone=device==='touch'
  const key=glyph(device,'shoot'),move=glyph(device,'move')
  const goalie=game.isKeeper(watching)&&!game.keeperRoaming(watching)
  const release=watching===game.active?game.keeperRelease:game.owner===watching&&game.catchPose?Math.max(0,3-game.duoPose.age):0
  const relaunch=goalie&&(release>0||restart==='goalKick'&&team===mySide)
  const releaseTo=target>=0?bi('Passe vers ','Pass to ')+players[target]:bi('Passe ou dégage','Pass or clear')
  const run=glyph(device,'sprint')
  const drop=phone?touchLabels.drop:glyph(device,'swap')
  const keeperChoices=releaseTo+'  ·  '+drop+(phone?'':' '+touchLabels.drop)
  const pass=glyph(device,'pass')
  if(practice instanceof ComboPractice||practice instanceof DefencePractice)practice.device=device
  if(practice){
    promptHtml('task',practice.hint({run,pass,drop,shoot:relaunch&&phone?touchLabels.clear:key}))
    const watch=el('watchCombo') as HTMLButtonElement
    watch.hidden=!(practice instanceof ComboPractice)
    if(practice instanceof ComboPractice){
      watch.disabled=!practice.canShowDemo
      const shortcut=phone?'':buttonIcon(device,device==='keyboard'?'H':device==='ps'?'L2':'LT')
      promptHtml('watchCombo',shortcut+(practice.stage==='demo'?'Stop':bi('Démo','Demo')))
    }
    promptHtml('again',(device==='keyboard'?glyph(device,'restart'):'')+bi('Refaire','Retry'))
    promptHtml('skip',(device==='keyboard'?glyph(device,'skip'):'')+(practice.step===freePlay?bi('Les bases','Basics'):bi('Suivant','Next')))
    el('practice').classList.toggle('won',practice.won)
  }
  const cmd=relaunch?keeperChoices:restart==='penalty'?
    (team===mySide?move+bi(' Vise  ·  ',' Aim  ·  ')+key+bi(' pour tirer',' to shoot'):
      game.keeper>=0?move+bi(' Garde le but',' Defend the goal'):bi('Tir adverse','Opponent’s shot')):
    (team===mySide?restart==='throw'?move+bi(' Vise · ',' Aim · ')+pass+bi(' Court · ',' Short · ')+key+' Long':
      move+bi(' Oriente et passe ',' Aim and pass ')+pass:bi('À ','To ')+club(team===1?1:0).short)
  const engagement=game.awaitingKickoff&&!el('tools').hidden
  promptHtml('restart',count>0||game.phase!=='play'||(practice&&practice.step!==freePlay&&release>0)||game.throwWindup>0||duo.progress(game,approach)>0?'':
    game.retrieval?action+'  ·  '+(phone?bi('Touche pour passer','Tap to skip'):pass+bi(' Passer',' Skip')):
    game.missTime>0?bi('Tir manqué !','Missed!'):
    engagement?(duo.mode?(game.owner===game.active?bi('Or','Gold'):'Cyan')+bi(' engage  ·  ',' kicks off  ·  '):
      bi('À toi d’engager  ·  ','Your kick-off  ·  '))+move+bi(' ou ',' or ')+pass:
    release>0?keeperChoices+'  ·  '+Math.ceil(release)+' s':restart?action+'  ·  '+cmd+'  ·  '+Math.ceil(game.restartTime)+' s':'')
  playerCard(game,spot,watching);duo.hud(game,players)
  const cd=mySide===1?game.duoPose.away:game.boostCooldown
  el('power').hidden=!!(game.retrieval||spot||(restart&&!relaunch)||count>0||game.phase!=='play'||game.missTime)
  const who=game.chargeTarget(duo.secondSeat),skill=SIGNATURES[who>=0?who:watching]
  const hint=cd<=0&&(skill.kind==='defence'||skill.condition==='rush'||skill.condition==='line')?
    bi('Maintiens Tacle sans ballon','Hold Tackle off the ball'):cd>0?Math.ceil(cd)+' s':power.value?bi('Charge…','Charging…'):
    game.owner!==watching?bi('Prête','Ready'):bi('Maintiens ','Hold ')+(relaunch&&phone?touchLabels.clear:key)
  promptHtml('charge',skill.name+' · '+hint)
  jauge(skill.color,cd>0?1-cd/12:power.value||1,!!power.value)
  set('cue',count>0?count>1.52?'3':count>.82?'2':count>.18?'1':bi('Go !','Go!'):
    game.phase==='goal'?(duo.mode==='versus'||game.scorer===0?bi('BUT !','GOAL!'):bi('But adverse','They scored')):'')
  el('hud').classList.toggle('celebrate',game.phase==='goal')
  el('camera').hidden=spot
  document.body.classList.toggle('penos',spot)
  document.body.classList.toggle('goalie',spot&&watching===game.keeper)
  const defence=game.players[game.owner]?.team===1-mySide && !restart
  const offer=game.players[game.owner]?.team===mySide && !restart && !spot && !goalie
  document.body.classList.toggle('possession',offer)
  document.body.classList.toggle('defending',!offer&&!relaunch&&!restart&&!spot)
  if(offer&&!practice&&!game.warmup&&!count&&game.phase==='play'&&!game.awaitingKickoff&&!pref('skillHint')){
    save('skillHint',1)
    const hint=document.createElement('span')
    hint.className='skillHint'
    hint.innerHTML=(device==='keyboard'?buttonIcon(device,'E')+' + '+glyph(device,'move'):device==='touch'?bi('Glisse sur Geste','Swipe on Skill'):buttonIcon(device,'stickR'))+
      bi(' · Côté pour feinter, arrière pour crocheter',' · Sideways to feint, back for a cutback')
    el('hud').append(hint);setTimeout(()=>hint.remove(),4200)
  }
  el('meters').hidden=!!spot||!!practice&&!(practice instanceof ComboPractice)
  for(const t of [0,1] as const){
    const bar=el('combo'+t)
    const points=game.meter[t]
    bar.style.setProperty('--meter',points/30*100+'%')
    bar.style.setProperty('--ink',points===30?'#ffda58':'var(--pg-side-'+t+')')
    set('combo'+t,game.teamUsed[t]?'✓':points+'/30')
  }
  document.querySelector<HTMLElement>('[data-action=team]')!.hidden=!!spot||game.meter[mySide]<30
  annonceEquipe(game)
  if(comboTip){
    if(!game.link||game.link!==comboTip.link||spot||game.phase!=='play'||!comboTip.node.isConnected){
      comboTip.node.remove();comboTip=undefined
    }else{
      const caption=smallInstruction(game.link.kind,device,game.link)
      if(comboTip.caption!==caption)comboTip.node.innerHTML=comboTip.caption=caption
    }
  }
  if(!practice&&!game.warmup&&!count&&!spot&&game.phase==='play'&&!game.awaitingKickoff){
    const ready=game.teamReady(mySide),link=game.link
    const lesson=ready?'teamHint':link&&game.players[link.target].team===mySide?'comboHint':''
    if(lesson&&!pref(lesson)){
      save(lesson,1)
      el('hud').querySelector('.skillHint')?.remove()
      const tip=document.createElement('span')
      tip.className='skillHint'
      const caption=ready?plays[game.techniques[mySide*3].team].name+' · '+teamInstruction(device):smallInstruction(link!.kind,device,link)
      tip.innerHTML=caption
      if(!ready)comboTip={link,node:tip,caption}
      el('hud').append(tip);setTimeout(()=>tip.remove(),3100)
    }
  }
  const sig=device+offer+defence+restart+team+spot+game.keeper+relaunch
  if(previous===sig)return
  previous=sig
  const {names,html}=hints(device,defence,relaunch,offer)
  tips.innerHTML=spot||phone?'':html
  document.querySelector('[data-action="pass"]')!.textContent=names[1]
  document.querySelector('[data-action="shoot"]')!.textContent=names[2]
  document.querySelector('[data-action="swap"]')!.textContent=names[3]
}
function device(){
  promptHtml('gestureKey',bi('Maintiens ','Hold ')+glyph(inputType(),'shoot'))
  el('device').classList.toggle('connected',!!controls.pad)
  const pad=controls.pad==='ps'?'PLAYSTATION':'XBOX'
  set('device',inputType()==='touch'?bi('COMMANDES TACTILES','TOUCH CONTROLS'):
    controls.pad?bi('MANETTE '+pad+' CONNECTÉE',pad+' CONTROLLER CONNECTED'):
    bi('CLAVIER   ·   APPUIE SUR LA MANETTE POUR LA CONNECTER','KEYBOARD   ·   PRESS A CONTROLLER BUTTON TO CONNECT'))
}
device()
const duo=new Duo(controls,{
  choices:()=>({rule:index,rules:formats[modes[index][0]],level:difficulty,fixture:selectedFixture()}),
  chooseLocal:done=>clubs.open(done),
  device:inputType,
  warmup:settings=>{
    endPractice()
    audio.stop();audio.enable(enabled)
    game=new Match({stadium:STADIUMS[settings.fixture.ground].id,
      difficulty:difficulty as MatchOptions['difficulty'],rule:modes[settings.rule][0],control:'team'})
    game.startWarmup()
    count=0;previous='';mode('play');audio.start(game);hud()
  },
  endWarmup:cpu=>{
    audio.stop()
    if(cpu)openMatch()
    else mode('home')
  },
  start:settings=>{
    index=settings.rule;difficulty=settings.level
    applyFixture(settings.fixture)
    locationLabel()
    change(0,0)
    openMatch(false,false,settings.rules)
    return game
  },
  pause:stop=>{
    if(stop)pause()
    else{
      if(state==='guide'&&guideFrom==='pause')panel('pause')
      if(state==='pause')resume()
    }
  },
  finish:()=>{
    reveal();audio.stop()
    game.phase='end';panel('end');set('title',bi('Fin du match','Full time'))
  },
})
for(const id of ['rules','levels']){
  const row=el(id)
  row.setAttribute('role','group')
  row.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight')
  row.addEventListener('click',()=>row.focus({preventScroll:true}))
  for(const button of row.querySelectorAll('button')){
    button.tabIndex=-1
    if(button.dataset.level)button.id='level-'+button.dataset.level
  }
}
el('rules').setAttribute('aria-describedby','rule desc editRules')
el('rules').setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight Enter Space')
el('rules').setAttribute('aria-haspopup','dialog')
homeTabOrder(true)
function advanceShow(){
  if(film.replay){film.skip();duo.skip(game)}
  else if(game.series.intro&&seen)duo.skip(game)
}
function rematch(seat=1){
  if(ticket){backToCup();return}
  if(worldMatch){backToWorldCup();return}
  if(duo.shared){
    localVotes|=seat
    if(localVotes!==3)return
  }
  if(!duo.restart(true))openMatch(true)
}
replay.onclick=advanceShow
const ends=endScreens({
  career:careerBlock,
  share:()=>{const data=loadCareer();if(data.history[0])void shareCard(data,data.history[0]).then(done=>{if(done!=='cancel')measure({name:'share'})})},
  rematch:source=>rematch(source&&duo.shared&&localVotes===1?2:1),menu:home,
  change:()=>{homeItem='clubs';home();clubs.open()},skip:advanceShow,
  reorder:(t,a,b)=>duo.rank(game,t,a,b)
})
createScene(el('pitch') as HTMLCanvasElement,stage,homeBackdrop).then(async scene=>{
  freeze=()=>freezeFrame(scene.app,el('pitch') as HTMLCanvasElement,el('frozenMatch') as HTMLCanvasElement)
  let touched:number|undefined
  window.addEventListener('pointerdown',e=>{
    if(prelude.active||e.pointerType!=='touch'||state!=='play'||(e.target as Element)?.closest('button,#stick,#duoStick'))return
    touched=scene.playerAt(game,e.clientX,e.clientY,duo.secondSeat?1:0)
  })
  let previousView:HTMLCanvasElement|null=null,previewTime=0,settling=false
  function light(){
    const period=currentPeriod()
    showPeriod(el('dusk'),period)
    scene.timeOfDay(lightLevel[period])
  }
  updateLight=light
  el('dusk').onclick=()=>changePeriod(nextPeriod(currentPeriod()))
  light()
  onLanguageChange(()=>{
    fragments.clear();previous=''
    refreshPresenceText()
    change(0,0);locationLabel();pitchLabel();sound();lens();tactile();light()
    replay.textContent=bi('Ralenti   ››   Passer','Replay   ››   Skip')
    if(ready)play.querySelector('span')!.textContent=bi('Jouer','Play')
    if(practice)set('course',practice.step===freePlay?game.stadium.name:course(practiceClubs![0]).caption(practice.step))
    if(state!=='guide')return
    el('hud').querySelectorAll('.skillHint').forEach(hint=>hint.remove())
    const scroll=el('guideBody').scrollTop,side=el('gameSettings').querySelector('.pgSettingsBody')!.scrollTop
    const focus=document.activeElement?.id
    renderGuide(guideTab)
    el('continue').querySelector('span')!.textContent=guideFrom==='pause'?bi('Retour à la pause','Back to pause menu'):bi('Retour','Back')
    el('guideBody').scrollTop=scroll
    comboShortcut()
    el('gameSettings').querySelector('.pgSettingsBody')!.scrollTop=side
    if(focus)el(focus)?.focus({preventScroll:true})
  })
  scene.frame(game,0,{menu:modes[index][0]})
  stage(100,()=>bi('Le terrain est prêt','The pitch is ready'))
  await new Promise(requestAnimationFrame)
  reveal()
  ready=true;(el('cup') as HTMLButtonElement).disabled=false;(el('train') as HTMLButtonElement).disabled=false;(el('roster') as HTMLButtonElement).disabled=false;play.disabled=false;play.querySelector('span')!.textContent=bi('Jouer','Play')
  duo.afterLoad()
  if(quick&&!duo.openDialog)openMatch(false,true)
  // Hors production : ?ceremony=world (side=1 : nation à l'extérieur) ou ?ceremony=cup lance la remise des
  // trophées sans jouer une coupe entière, pour la vérifier à l'écran.
  if(import.meta.env.DEV&&localDev&&params.has('ceremony')){
    if(params.get('ceremony')==='world'){
      const side=Number(params.get('side'))===1?1:0
      const [civ,bra]=[NATIONS[0],NATIONS[1]],[home,away]=side===0?[civ,bra]:[bra,civ]
      playNations(matchPair(squadOf(home),squadOf(away)),[[0,1,2,3,4,5],[0,1,2,3,4,5]])
      worldMatch={rules:matchRules('maracana',{seconds:240,halves:true,penalties:true},true),recorded:true,bench:new Bench([]),stadium:'salle',season:maracanaPrefs().season}
      friendly='maracana';openMatch();ended.add(game);reveal()
      const at=Number(params.get('at'))||0
      worldWin.start({v:1,nation:civ.id,level:1,kit:0,groups:[],stage:'final',day:0,fixtures:[],rounds:[[{a:civ.id,b:bra.id,score:[2,1],pens:null}]],champion:civ.id,out:false} as never,side)
      worldWin.seek(at)
    }else{
      openMatch();ended.add(game);reveal()
      parade.start({team:0,rounds:[[{a:0,b:1,score:[2,1],pens:null}]]} as never)
    }
  }
  const lesson=Number(params.get('atelierCombo'))
  if(localDev&&!duo.openDialog&&Number.isInteger(lesson)&&lesson>=drills.length&&lesson<lessons.length)training(lesson)
  if(import.meta.env.DEV&&localDev&&new URLSearchParams(location.search).has('atelier')){
    mode('play')
    el('tools').hidden=true
    el('tips').hidden=true
    const bar=document.createElement('section')
    bar.className='workshop'
    const poses=workshop()
    let draw=poses[0],dirty=true,playing=false,time=0
    const motion=document.createElement('button')
    const toggle=(active:boolean)=>{
      playing=active
      motion.textContent=active?bi('Arrêt','Stop'):bi('Lire','Play')
      motion.setAttribute('aria-pressed',String(active))
    }
    const show=(pose:typeof draw)=>{
      draw=pose
      time=pose.preview
      toggle(pose.runner)
      motion.hidden=!(pose.preview||pose.runner)
      game=pose.create()
      for(const btn of bar.querySelectorAll('button'))if(btn!==motion)btn.classList.toggle('current',btn.textContent===pose.name)
      hud(game.passPreview(0,0))
      dirty=true
    }
    for(const pose of poses){
      const button=document.createElement('button')
      button.textContent=pose.name
      button.onclick=()=>show(pose)
      bar.appendChild(button)
    }
    motion.onclick=()=>toggle(!playing)
    bar.appendChild(motion)
    const exit=document.createElement('button')
    exit.textContent=bi('Retour','Back')
    exit.onclick=()=>{location.search=''}
    bar.appendChild(exit);document.body.appendChild(bar)
    show(draw)
    window.addEventListener('resize',()=>{dirty=true})
    scene.app.on('update',(delta:number)=>{
      if(!dirty&&!playing)return
      const dt=playing?Math.min(delta,.065)*.72:0
      time+=dt
      if(time>=(draw.runner?2.55:3.53)){
        game=draw.create()
        time=dt
      }
      if(draw.runner&&dt>0)game.update(dt,{x:1,z:0,shoot:false,pass:false,swap:false,sprint:true})
      scene.frame(game,dt,{preview:time,partner:draw.runner?-1:game.passPreview(0,0),
        approach:draw.stepIn,previewVariant:draw.variant,runStudy:draw.runner})
      scene.app.autoRender=false;scene.app.renderNextFrame=true;dirty=false
    })
    return
  }
  const showKits=wardrobe(scene.fitting)
  function displayEnd(dt:number){
    ends.frame(game,{elapsed:finishAge,reduced:preferences.motion,side:duo.secondSeat&&duo.mode==='versus'?1:0,canSkip:seen,
      waiting:duo.waiting||localVotes>0,local:duo.shared})
    if(ends.step==='results'&&ends.face){
      desk.hide();replay.hidden=true
      scene.fullTime(game,ends.face,dt,preferences.motion)
    }
  }
  let mobileTime=0
  scene.app.on('update',(delta:number)=>{
    if(state==='pause'||state==='guide'&&guideFrom==='pause')scene.app.autoRender=false
    if(duo.mode&&state==='play'&&navigator.maxTouchPoints>0){
      mobileTime+=delta
      if(mobileTime<1/60-.00015){
        scene.app.autoRender=false
        return
      }
      delta=mobileTime
    }
    mobileTime=0
    benchmark(game,state==='play'&&count<=0)
    const dt=Math.min(.08,delta)*(game.rush&&state==='play'?RUSH_RATE:1)
    const input=controls.read(game,performance.now(),duo.primarySeat)
    input.pick=touched;touched=undefined
    if(settingsDesk.active){settingsDesk.read(input);return}
    if(cup.active){cup.read(input);return}
    if(career.active){career.read(input);return}
    if(maracana.active){maracana.read(input);return}
    if(maracanaPick.active){maracanaPick.read(input);return}
    if(maracanaGroups.active){maracanaGroups.read(input);return}
    if(competitions.active){competitions.read(input);return}
    if(prelude.active){
      prelude.frame(scene,game,input,dt,inputType(),audio)
      if(!prelude.active){
        controls.clear(true)
        power.clear()
        scene.frame(game,0,{view,quiet:preferences.motion})
      }
      return
    }
    // Le trophée de la remise se charge pendant les matchs de la Coupe du Monde, pour être prêt à la finale.
    if(worldMatch&&!worldTrophy){worldTrophy=true;scene.prepareTrophy('maracana')}
    if(worldWin.active){
      worldWin.frame(scene,game,input,dt,preferences.motion,()=>audio.liftCup(game))
      return
    }
    if(parade.active){
      parade.frame(scene,game,input,dt,preferences.motion,()=>audio.liftCup(game))
      return
    }
    if(duo.read(input,game))return
    if(clubs.active){
      clubs.input(input)
      const destination=clubs.preview,stadium=clubs.ground
      if(destination!==previousView){previousView=destination;previewTime=.065;settling=false}
      if(clubs.active&&destination&&stadium!=='random'&&(settling||previewTime>0&&(previewTime-=dt)<=0)){
        // Si le sélecteur s'ouvre pendant un fondu, reprendre la photo à la fin.
        const ready=Number(document.body.style.getPropertyValue('--twilight'))===lightLevel[currentPeriod()]
        if(!settling||ready){
          scene.scout(new Match({stadium,rule:modes[index][0],difficulty:1,control:'team'}),destination)
          menuDirty=true
        }else showKits(clubs.sides)
        settling=!ready
      }else if(clubs.active)showKits(clubs.sides)
      return
    }
    if(controls.pad!==lastPad){
      // L’appui qui fait apparaître une manette ne doit pas démarrer une partie.
      if(!lastPad&&controls.pad&&state==='home')input.confirm=false
      if(lastPad&&!controls.pad&&!duo.shared)pause()
      lastPad=controls.pad;tactile()
      if(state==='guide'&&!el('gameSettings').contains(document.activeElement))showGuide(devices.indexOf(inputType()))
    }
    if(controls.pad&&!document.hasFocus()){
      // Un autre onglet peut être utilisé pour jouer sur le même Mac.
      input.navX=input.navY=0;input.back=input.pause=input.confirm=false
    }
    if(state==='play'){
      if(game.phase==='end'&&ends.step==='results'){
        if(input.pause||input.back)home()
        else if(input.navX||input.navY)ends.navigate(input.navX||input.navY)
        else if(input.confirm)ends.confirm()
        // Les deux votes de revanche peuvent arriver sur la même image.
        if(duo.partnerConfirm&&state==='play'&&game.phase==='end')rematch(2)
        if(state==='play'&&game.phase==='end')displayEnd(dt)
        return
      }
      if((input.confirm||duo.partnerConfirm)&&(game.series.intro||film.replay)){
        advanceShow()
        input.confirm=input.pass=false
      }
      if(game.retrieval && (skipReturn||input.confirm))input.swap=true
      skipReturn=false
      if(duo.skipReplay)film.skip()
      if(input.camera&&!el('camera').hidden)el('camera').click()
      if(input.timeOfDay)el('dusk').click()
      if(input.pause){reveal();pause();return}
      if(input.watchDemo&&practice instanceof ComboPractice&&practice.canShowDemo){
        el('watchCombo').click()
        return
      }
      if(count>0){
        count=Math.max(0,count-dt)
        if(count<2.15)reveal()
        if(!count)audio.start(game)
      }else if(game.phase==='end'){
        finishAge+=dt
        if(duo.mode&&!duo.shared)duo.update(game,input,dt,power,approach,desk)
      }else{
        const side=duo.mode==='versus'&&duo.secondSeat?1:0
        if(game.series.intro&&seen)duo.seen()
        if(game.shootout&&!game.series.intro&&!seen){
          seen=true;duo.seen()
          try{sessionStorage.setItem('pg.seen.tab','1')}catch{}
        }
        const partner=duo.secondControls
        desk.prepare(game,side,inputType(),duo.shared&&duo.mode==='versus',
          partner?.keyboardActive?'keyboard':partner?.pad??'keyboard')
        if(practice instanceof ComboPractice||practice instanceof DefencePractice)practice.update(dt,input,power)
        else duo.update(game,input,dt,power,approach,desk)
        impact(game)
        audio.update(game,dt,power.value)
        gradeBanner(game,performance.now()/1000)
        if(game.events.includes('combo')&&game.lastKicker>=0&&game.players[game.lastKicker]?.team===careerSide())combos.set(game,(combos.get(game)??0)+1)
        if(worldMatch&&game.maracana){
          worldMatch.bench.update(game,dt)
          if(!benchLine.isConnected)document.querySelector('.score')?.append(benchLine)
          const line=benchInfo(game)
          if(benchLine.textContent!==line)benchLine.textContent=line
        }else if(benchLine.textContent)benchLine.textContent=''
        const next=practice?.observe(dt)
        if(practice&&next!==undefined){
          const plan=course(practiceClubs![0])
          training(practice.won?plan.next(practice.step):next)
        }
        desk.draw(game)
      }
      if(game.phase==='end'&&started.has(game)&&!ended.has(game)){
        ended.add(game)
        const [a,b]=game.shootout?game.penaltyScore:game.score
        measure({name:'end',mode:started.get(game)!,result:a>b?'win':a<b?'loss':'draw'})
        const mode=started.get(game)!
        // Match à deux sur deux appareils : chacun envoie ce qu'il a vu ; le
        // classement en ligne ne le compte que si les deux résultats concordent.
        const ranked=mode==='duo'?duo.ranked:undefined
        if(ranked)void reportMatch(ranked,[game.score[0],game.score[1]],game.shootout?[game.penaltyScore[0],game.penaltyScore[1]]:null,game.time)
        // XP pour tous les matchs, sauf l'entraînement et le duel sur un seul écran.
        const side=careerSide()
        if(mode!=='training'&&side>=0){
          const data=loadCareer(),reward=recordMatch(data,summary(game,mode,side))
          saveCareer(data);career.refresh()
          lastReward={game,reward,index:0}
        }
      }
      if(worldMatch&&game.phase==='end'&&!worldMatch.recorded){
        const cup=maracanaGroups.complete(game,[...worldMatch.bench.sentOff])
        // Buteurs du match, pour le palmarès des nations.
        for(const side of [0,1]){
          const goals:Record<string,number>={}
          for(let id=side*6;id<side*6+6;id++)if(game.report.goals[id])goals[member(id).name]=(goals[member(id).name]??0)+game.report.goals[id]
          addGoals(club(side).short.toLowerCase(),goals)
        }
        worldMatch.recorded=true
        if(cup?.champion&&cup.champion===cup.nation)worldMatch.champion=cup
      }
      if(worldMatch?.champion&&finishAge>=1.45){
        // Titre de champion du monde : la cérémonie remplace l'écran de fin.
        desk.hide();ends.hide();replay.hidden=true;controls.clear()
        // Camp de la nation victorieuse dans cette finale : le club 0 est l'équipe à domicile (ou sa tenue de rechange).
        // (l'abréviation d'un club de nation est l'identifiant de la nation en majuscules ; la tenue de rechange la garde)
        const champion=worldMatch.champion
        worldWin.start(champion,club(0).short===champion.nation.toUpperCase()?0:1)
        worldMatch.champion=undefined
        return
      }
      if(ticket&&game.phase==='end'){
        if(!ticket.recorded){
          cup.complete(game)
          ticket.recorded=true
        }
        if(cup.champion&&finishAge>=1.45){
          desk.hide();ends.hide();replay.hidden=true;controls.clear()
          parade.start(cup.run!)
          return
        }
      }
      const target=duo.passPreview(game,input)
      hud(target)
      if(showInputs&&game.phase==='play'&&!film.replay&&!game.series.intro&&count<=0){
        const pad=duo.secondControls
        if(!controls.pad&&pad?.pad&&!pad.keyboardActive)liveInputs.update(pad.pad,pad)
        else liveInputs.update(inputType(),controls)
      }else liveInputs.hide()
      displayEnd(dt)
      if(ends.step==='results')return
      const take=film.show(game,dt,preferences.motion)
      replay.hidden=!take.replay
      const freezePlay=game.phase==='end'||game.series.intro&&game.series.clock<.4
      scene.frame(take.match,freezePlay?0:take.dt,{view,guardView:!duo.shared&&(game.spot?.team??game.series.first)!==(duo.mode==='versus'&&duo.secondSeat?1:0),speech:audio.speech,charge:power.value,partner:target,approach:duo.progress(game,approach),lesson:practice&&!practice.result?practice.step:undefined,take,quiet:preferences.motion})
    }else{
      if(state==='home'&&input.timeOfDay)el('dusk').click()
      if(state==='guide'&&input.through&&!el('gameSettings').contains(document.activeElement)&&el('details').offsetWidth){
        el('guideCombo').click()
      }else if(input.back||input.pause){
        if(state==='end')home();else resume()
      }else if(input.navX||input.navY||input.confirm)nav(input.navX,input.navY,input.confirm)
      if(state==='lineup'){
        if(!demo)scene.showcase(portrait,dt)
        else {
          demo.update(dt)
          scene.frame(demo.match,dt,{charge:demo.charge,preview:demo.netTime,demo:demo.id})
          if(demo.finished)demonstration(false)
        }
      }
      if(state==='home'||(state==='guide'&&guideFrom==='home')){
        menuTime+=dt
        if(menuDirty||menuTime>=1/30){
          scene.frame(game,menuTime,{menu:modes[index][0]});menuTime=0;menuDirty=false
        }
      }
    }
  })
}).catch(e=>{
  reveal();console.error(e)
  play.querySelector('span')!.textContent=bi('Chargement interrompu','Loading failed')
  set('error',bi('Vérifie que WebGL 2 est activé, puis recharge la page. ','Make sure WebGL 2 is enabled, then reload the page. ')+String(e))
  el('error').hidden=false
})
