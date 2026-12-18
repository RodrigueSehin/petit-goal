import './style.css'
import { stage, reveal, spin } from './loading'
import { Match, type MatchOptions } from './match'
import { workshop } from './workshop'
import { Approach } from './approach'
import { Charge } from './charge'
import { Controls } from './controls'
import { createScene, localAsset } from './scene'
import { Sound } from './sound'

const el=(id:string)=>document.getElementById(id)!
const set=(id:string,s:string)=>{if(el(id).textContent!==s)el(id).textContent=s}
const localDev=import.meta.env.DEV&&['localhost','127.0.0.1','[::1]'].includes(location.hostname)
const rules:[MatchOptions['rule'],string,string][]=[
  ['three','Petit Goal','La première équipe à 3 buts gagne.'],
  ['sunday','2-0 du dimanche','À 2-0, c’est fini. Sinon, 3 min puis pénos si égalité.'],
  ['timed','La Santé','3 minutes au chrono. Égalité ? Tirs au but.'],
  ['mini','Mini Goal','Cages de 1,65 m × 85 cm. Premier à 3 buts.'],
]
if(localDev)rules.push(['timed','Test pénos · Dev','Séance directe. Trois tirs chacun, puis mort subite.'])
const levels=['Débutant','Confirmé','Expert']
const power=new Charge()
const approach=new Approach()
const controls=new Controls()
const audio=new Sound(localAsset)
const play=el('start') as HTMLButtonElement
const modal=el('overlay')
const tips=el('tips')
const pref=(key:string)=>{try{return localStorage.getItem('pg.'+key)}catch{return null}}
function save(k:string,v:string|number){try{localStorage.setItem('pg.'+k,String(v))}catch{}}
const pick=(k:string,d:number)=>{const n=Number(pref(k)??d);return Number.isInteger(n)&&n>=0&&n<(k==='mode'?rules.length:3)?n:d}
let index=pick('mode',0),difficulty=pick('level',1),enabled=false,view=0
if(localDev&&new URLSearchParams(location.search).has('penos'))index=4
const testThrow=localDev&&new URLSearchParams(location.search).get('touche')
if(testThrow)index=0
let portrait=1
const names=['Junior','Aïcha','Yvan','Loïc','Mélissa','Brice']
let game=new Match(), state:'lineup'|'home'|'play'|'pause'|'end'|'guide'='home',count=0
let lastPad:Controls['pad']=null,previous='',choice=2,showFocus=false,ready=false
const detectTouch=()=>matchMedia('(any-pointer:coarse), (hover:none)').matches||navigator.maxTouchPoints>0||innerWidth<=640
let touch=detectTouch(),forcedTouch=false
let rightStick=pref('stick')==='right',largeTouch=pref('touchSize')==='large'
function sizeControls(){
  document.body.classList.toggle('stickRight',rightStick)
  document.body.classList.toggle('largeTouch',largeTouch)
  for(const id of ['stickSide','buttonSize']){
    const button=document.getElementById(id)
    if(!button)continue
    button.textContent=id==='stickSide'?(rightStick?'Droite':'Gauche'):(largeTouch?'Grande':'Normale')
    button.setAttribute('aria-pressed',String(id==='stickSide'?rightStick:largeTouch))
  }
}
sizeControls()
function tactile() {
  document.body.classList.toggle('touch',touch)
  el('tactile').setAttribute('aria-pressed',String(touch))
  el('tactile').setAttribute('aria-label',touch?'Masquer les commandes tactiles':'Afficher les commandes tactiles')
  device()
}
tactile()
el('tactile').onclick=()=>{forcedTouch=true;touch=!touch;controls.clear();power.clear();tactile()}
function lens(){
  el('camera').setAttribute('aria-pressed',String(view!==0))
  el('camera').setAttribute('aria-label',['Vue large','Vue de côté','Vue trois quarts'][view])
}
el('camera').onclick=()=>{view=(view+1)%3;lens()}
lens()
let menuDirty=true, menuTime=0
function change(row:number,delta:number){
  if(row===0)index=(index+delta+rules.length)%rules.length
  if(row===1)difficulty=(difficulty+delta+3)%3
  set('skill','IA  ·  '+['Pressing léger','Jeu équilibré','Pressing intense'][difficulty])
  set('rule',rules[index][1]);set('desc',rules[index][2]);set('level',levels[difficulty])
  document.querySelectorAll('.bars i').forEach((e,i)=>e.classList.toggle('on',i<=difficulty))
  save('mode',index===4?0:index);save('level',difficulty)
}
change(0,0)
for(const b of document.querySelectorAll<HTMLButtonElement>('[data-step]')) b.onclick=()=>change(b.closest('#rules')?0:1,Number(b.dataset.step))
function buttons(){
  return state==='home'?['rules','levels','start','roster','guide','sound']:['continue','retry','leave'].filter(n=>!el(n).hidden)
}
function highlight(){
  document.querySelectorAll('.focused').forEach(i=>i.classList.remove('focused'))
  if(showFocus&&state!=='play'&&state!=='lineup')el(buttons()[choice])?.classList.add('focused')
}
function showPlayer(step:number){
  portrait=(portrait+step+6)%6
  set('club',(portrait<3?'LES VERTS':'LES ROUGES')+'   /   0'+(portrait+1)+' SUR 06')
  set('name',names[portrait])
}
el('roster').onclick=()=>{mode('lineup');showPlayer(0)}
el('return').onclick=home
el('prev').onclick=()=>showPlayer(-1)
el('next').onclick=()=>showPlayer(1)
function nav(x:number,y:number,confirm:boolean){
  if(state==='guide'){
    if(y||x)el('details').parentElement!.scrollBy({top:150*(y||x),behavior:'smooth'})
    if(confirm)home()
    return
  }
  if(state==='lineup'){if(confirm)home();else showPlayer(x||y);return}

  showFocus=true
  const opts=buttons()
  if(y)choice=(choice+y+opts.length)%opts.length
  if(state==='home'&&choice<2&&(x||confirm))change(choice,x||1)
  else if(confirm)el(opts[choice]).click()
  highlight()
}
window.addEventListener('pointerdown',()=>{showFocus=false;highlight()})
window.addEventListener('keydown',e=>{
  if(state==='play'||!ready||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return
  const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')
  const y=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
  if(x||y||e.key==='Enter'&&(!(document.activeElement instanceof HTMLButtonElement)||showFocus)){
    e.preventDefault();(document.activeElement as HTMLElement)?.blur();nav(x,y,e.key==='Enter')
  }
  if(e.key==='Tab'){showFocus=false;highlight()}
})
function mode(s:typeof state){
  state=s;choice=s==='home'?2:0;modal.hidden=['home','play','lineup'].includes(s)
  el('lineup').hidden=s!=='lineup'
  document.body.dataset.view=s==='guide'?'home':s
  el('tools').inert=!modal.hidden;el('home').inert=!modal.hidden;el('hud').inert=!modal.hidden
  controls.clear();power.clear();(document.activeElement as HTMLElement)?.blur()
  if(!modal.hidden)el('continue').focus({preventScroll:true})
  highlight();menuDirty=true
}
function openMatch(){
  if(!ready || document.body.classList.contains('boot'))return
  audio.stop();audio.enable(enabled)
  game=new Match({difficulty:difficulty as MatchOptions['difficulty'],rule:rules[index][0],control:'team'})
  if(localDev && index===4)game.startShootoutForTesting()
  if(testThrow&&index===0)game.startThrowForTesting(testThrow==='face'?-1:1)
  count=3.1;spin(rules[index][1]+'  ·  '+levels[difficulty],rules[index][2])
  previous='';mode('play');hud()
}
function home(){audio.stop();mode('home')}
function sound(){
  el('sound').querySelector('use')!.setAttribute('href',enabled?'#speaker':'#silent')
  el('sound').setAttribute('aria-label',enabled?'Couper le son':'Activer le son')
}
sound()
el('sound').onclick=()=>{enabled=!enabled;audio.enable(enabled);sound()}
el('guide').onclick=()=>panel('guide')
play.onclick=openMatch
el('fullscreen').hidden=!document.fullscreenEnabled
el('fullscreen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{el('fullscreen').hidden=true}
}
function panel(s:'guide'|'end'|'pause'){
  const [a,b]=game.shootout?game.penaltyScore:game.score
  if(s==='pause')audio.pause(true)
  set('title',s==='guide'?'Commandes':s==='pause'?'Pause':a>b?'Victoire !':a<b?'Défaite':'Match nul')
  el('details').innerHTML=s==='guide'?
    '<p>Tu joues en vert et tu attaques vers la droite. Le cercle indique ton joueur. Le chevron blanc indique ta cible. Une passe transfère le contrôle.</p>'+
    '<div>Stick tactile<button id="stickSide"></button></div><div>Taille des commandes<button id="buttonSize"></button></div>'+
    [['Déplacement','Flèches / ZQSD / Stick G'],['Passe ou pressing','J · ✕ / A'],['Profondeur (Percée)','I · △ / Y'],['Passe lobée','U · □ / X'],['Caméra','V · R1 / RB'],['Jour ou soir','N · Lune'],['Tir ou tacle','K ou Espace · ◯ / B'],['Tir boosté','Maintenir Tir 0,58 s'],['Changer','L · L1 / LB'],['Accélérer','Maj · R2 / RT'],['Pause','Échap · Options / Menu']].map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')+
    '<p>PS5 ou Xbox en USB ou Bluetooth. Appuie sur une touche pour activer la manette. Au tactile, combine le stick et les boutons. L’icône de main affiche ces commandes en match. Aux tirs au but, vise ou déplace le gardien avec ← →. En touche, oriente puis passe.</p>':
    (game.shootout?'<div>Match <strong>'+game.score.join(' – ')+'</strong></div><p>Tirs au but</p>':'')+'<div>Verts (toi) <strong>'+a+' &nbsp; – &nbsp; '+b+'</strong> Rouges</div><p>'+rules[index][1]+' · '+levels[difficulty]+'</p>'+(s==='pause'?'<p>'+rules[index][2]+'</p>':'')
  if(s==='guide'){
    el('stickSide').onclick=()=>{rightStick=!rightStick;save('stick',rightStick?'right':'left');sizeControls()}
    el('buttonSize').onclick=()=>{largeTouch=!largeTouch;save('touchSize',largeTouch?'large':'normal');sizeControls()}
    sizeControls()
  }
  el('details').parentElement!.scrollTop=0
  set('continue',s==='guide'?'Retour':s==='end'?'Revanche':'Reprendre')
  el('retry').hidden=s!=='pause';el('leave').hidden=s==='guide'
  mode(s)
  if(s==='guide')el('stickSide').focus({preventScroll:true})
}
function resume(){
  if(state==='lineup')home()
  else if(state==='end')openMatch()
  else if(state==='guide')home()
  else if(state==='pause'){mode('play');audio.pause(false)}
}
el('continue').onclick=resume
el('retry').onclick=openMatch
el('leave').onclick=home
el('pause').onclick=()=>{reveal();panel('pause')}
function pause(){if(state==='play'&&!el('tools').hidden){reveal();panel('pause')}}
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('resize',()=>{menuDirty=true;if(!forcedTouch){touch=detectTouch();tactile()}})
function hud(){
  const [a,b]=game.score
  set('us',''+a);set('them',''+b)
  const time=Math.max(0,Math.ceil(180-game.time))
  const {rule}=game.options
  const shootout=game.shootout, restart=game.restartKind, team=game.restartTeam
  const spot=shootout||game.penaltyActive
  set('timer',shootout?'Pénos  '+game.penaltyScore.join(' – ')+'   ·   Tir '+Math.min(10,Math.max(...game.penaltyShots)+(game.restartKind&&team===0?1:0)||1):rule==='mini'?'Mini Goal  ·  3 buts':rule==='three'?'Premier à 3':rules[index][1]+'  ·  '+Math.floor(time/60)+':'+String(time%60).padStart(2,'0'))
  const action=restart?{throw:'Touche',corner:'Corner',goalKick:'Six mètres',penalty:shootout?'Péno':'Faute grave · Péno'}[restart]:''
  const key=touch?'Tir':controls.pad==='ps'?'◯':controls.pad==='xbox'?'B':'K'
  const cmd=restart==='penalty'?(team===0?'← → Vise  ·  '+key+' pour tirer':game.keeper>=0?'← → Garde le but':'Tir adverse'):(team===0?'Oriente et passe':'Aux Rouges')
  set('restart',count>0||game.throwWindup>0||approach.progress(game)>0?'':game.missTime>0?'Tir manqué !':restart?action+'  ·  '+cmd+'  ·  '+Math.ceil(game.restartTime)+' s':'')
  const cd=game.boostCooldown
  el('power').hidden=!!(spot||restart||count>0||game.phase!=='play'||game.missTime)
  set('charge',cd>0?'Boost  ·  '+Math.ceil(cd)+' s':power.value?'Frappe !':'Boost  ·  Maintiens tir')
  el('power').style.setProperty('--load',(cd>0?1-cd/12:power.value||1)*100+'%')
  el('power').classList.toggle('loading',!!power.value)
  set('cue',count>0?count>1.52?'3':count>.82?'2':count>.18?'1':'Go !':game.phase==='goal'?(game.scorer===0?'BUT !':'But adverse'):'')
  el('hud').classList.toggle('celebrate',game.phase==='goal')
  el('camera').hidden=spot
  document.body.classList.toggle('penos',spot)
  document.body.classList.toggle('goalie',spot&&game.active===game.keeper)
  const defence=game.owner>2 && !restart
  const offer=game.owner>=0 && game.owner<3 && !restart && !spot
  document.body.classList.toggle('possession',offer)
  const sig=String(controls.pad)+offer+defence+restart+team+spot+game.keeper
  if(previous===sig)return
  previous=sig
  const keys=controls.pad==='ps'?['Stick G','✕','◯','L1','R2']:controls.pad==='xbox'?['Stick G','A','B','LB','RT']:['ZQSD / ↑↓←→','J','K','L','Maj']
  const names=['Bouger',defence?'Presser':'Passe',defence?'Tacle':'Tir','Changer','Sprint']
  if(offer){
    keys.push(...(controls.pad==='ps'?['△','□']:controls.pad==='xbox'?['Y','X']:['I','U']))
    names.push('Percée','Lob')
  }
  if(spot)tips.replaceChildren()
  else tips.innerHTML=keys.map((k,i)=>'<span><kbd>'+k+'</kbd> '+names[i]+'</span>').join('')
  document.querySelector('[data-action="pass"]')!.textContent=names[1]
  document.querySelector('[data-action="shoot"]')!.textContent=names[2]
}
function device(){
  el('device').classList.toggle('connected',!!controls.pad)
  set('device',controls.pad?('MANETTE '+(controls.pad==='ps'?'PLAYSTATION':'XBOX')+' CONNECTÉE'):touch?'COMMANDES TACTILES':'CLAVIER   ·   APPUIE SUR LA MANETTE POUR LA CONNECTER')
}
device()
createScene(el('pitch') as HTMLCanvasElement,stage).then(async scene=>{
  let dusk=pref('light')==='dusk'
  function light(){
    el('dusk').setAttribute('aria-pressed',String(dusk))
    el('dusk').setAttribute('aria-label',dusk?'Jouer de jour':'Jouer le soir')
    scene.timeOfDay(dusk)
  }
  el('dusk').onclick=()=>{dusk=!dusk;save('light',dusk?'dusk':'day');light()}
  light()
  scene.frame(game,0,true)
  stage(100,'Le terrain est prêt')
  await new Promise(resolve=>setTimeout(resolve,Math.max(200,1750-performance.now())))
  reveal()
  ready=true;(el('roster') as HTMLButtonElement).disabled=false;play.disabled=false;play.querySelector('span')!.textContent='Jouer'
  if(import.meta.env.DEV&&localDev&&new URLSearchParams(location.search).has('atelier')){
    mode('play')
    el('tools').hidden=true
    el('tips').hidden=true
    const bar=document.createElement('section')
    bar.style.cssText='position:fixed;top:0;right:0;background:#062824;color:white;padding:8px;font:14px Barlow;display:flex;gap:9px;align-items:center;max-width:100%;flex-wrap:wrap'
    const poses=workshop()
    let draw=poses[0],dirty=true
    const show=(pose:typeof draw)=>{
      draw=pose
      game=pose.create()
      hud()
      dirty=true
    }
    for(const pose of poses){
      const button=document.createElement('button')
      button.textContent=pose.name
      button.onclick=()=>show(pose)
      bar.appendChild(button)
    }
    const exit=document.createElement('button')
    exit.textContent='Retour'
    exit.onclick=()=>{location.search=''}
    bar.appendChild(exit);document.body.appendChild(bar)
    show(draw)
    window.addEventListener('resize',()=>{dirty=true})
    scene.app.on('update',()=>{
      if(!dirty)return
      scene.frame(game,0,false,0,null,0,draw.preview,game.passPreview(0,0),draw.stepIn)
      scene.app.autoRender=false;scene.app.renderNextFrame=true;dirty=false
    })
    return
  }
  scene.app.on('update',(delta:number)=>{
    const dt=Math.min(.08,delta)
    const input=controls.read()
    if(controls.pad!==lastPad){
      // L’appui qui fait apparaître une manette ne doit pas démarrer une partie.
      if(!lastPad&&controls.pad&&state==='home')input.confirm=false
      if(lastPad&&!controls.pad)pause()
      lastPad=controls.pad;device()
    }
    if(controls.pad&&!document.hasFocus()){
      // Un autre onglet peut être utilisé pour jouer sur le même Mac.
      input.navX=input.navY=0;input.back=input.pause=input.confirm=false
    }
    if(state==='play'){
      if(input.camera&&!el('camera').hidden)el('camera').click()
      if(input.timeOfDay)el('dusk').click()
      if(input.pause){reveal();pause();return}
      if(count>0){
        count=Math.max(0,count-dt)
        if(count<2.15)reveal()
        if(!count)audio.start(game)
      }else{
        game.update(dt,approach.apply(game,power.apply(game,input,dt),dt))
        audio.update(game,dt)
        if(game.phase==='end')panel('end')
      }
      hud()
      const target=game.passPreview(input.x,input.z)
      scene.frame(game,dt,false,view,audio.speech,power.value,undefined,target,approach.progress(game))
    }else{
      if(input.back||input.pause){
        if(state==='end')home();else resume()
      }else if(input.navX||input.navY||input.confirm)nav(input.navX,input.navY,input.confirm)
      if(state==='lineup')scene.showcase(portrait,dt)
      menuTime+=dt
      if((menuDirty||menuTime>=1/24)&&(state==='home'||state==='guide')){
        scene.frame(game,menuTime,true);menuTime=0;menuDirty=false
      }
    }
  })
}).catch(e=>{
  reveal();console.error(e)
  play.querySelector('span')!.textContent='Chargement interrompu'
  set('error','Vérifie que WebGL 2 est activé, puis recharge la page. '+String(e))
  el('error').hidden=false
})
