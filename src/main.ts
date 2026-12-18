import './style.css'
import { Match, type MatchOptions } from './match'
import { Controls } from './controls'
import { createScene, localAsset } from './scene'
import { Sound } from './sound'

const el=(id:string)=>document.getElementById(id)!
const set=(id:string,s:string)=>{if(el(id).textContent!==s)el(id).textContent=s}
const rules=[
  ['three','Petit Goal','La première équipe à 3 buts gagne.'],
  ['sunday','2-0 du dimanche','À 2-0, c’est fini. Sinon, 3 min de jeu.'],
  ['timed','La Santé','3 minutes au chrono. En cas de nul, 30 s au but en or.']
] as const
const levels=['Débutant','Confirmé','Expert']
const controls=new Controls()
const audio=new Sound(localAsset)
const play=el('start') as HTMLButtonElement
const modal=el('overlay')
const tips=el('tips')
const pref=(key:string)=>{try{return localStorage.getItem('pg.'+key)}catch{return null}}
function save(k:string,v:string|number){try{localStorage.setItem('pg.'+k,String(v))}catch{}}
const pick=(k:string,d:number)=>{const n=Number(pref(k)??d);return [0,1,2].includes(n)?n:d}
let index=pick('mode',0),difficulty=pick('level',1),enabled=pref('audio')!=='0'
let portrait=1
const names=['Junior','Aïcha','Yvan','Loïc','Mélissa','Brice']
let game=new Match(), state:'lineup'|'home'|'play'|'pause'|'end'|'guide'='home',count=0
let lastPad:Controls['pad']=null,previous='',choice=2,showFocus=false,ready=false
const touch=matchMedia('(pointer:coarse), (hover:none)').matches
let menuDirty=true
function change(row:number,delta:number){
  if(row===0)index=(index+delta+3)%3
  if(row===1)difficulty=(difficulty+delta+3)%3
  set('rule',rules[index][1]);set('desc',rules[index][2]);set('level',levels[difficulty])
  document.querySelectorAll('.bars i').forEach((e,i)=>e.classList.toggle('on',i<=difficulty))
  save('mode',index);save('level',difficulty)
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
  el('tools').inert=!modal.hidden;el('home').inert=!modal.hidden
  controls.clear();(document.activeElement as HTMLElement)?.blur()
  if(!modal.hidden)el('continue').focus({preventScroll:true})
  highlight();menuDirty=true
}
function openMatch(){
  if(!ready)return
  audio.stop();audio.enable(enabled)
  game=new Match({difficulty:difficulty as MatchOptions['difficulty'],rule:rules[index][0],control:'team'})
  count=2.35
  previous='';mode('play');hud()
}
function home(){audio.stop();mode('home')}
function sound(){
  el('sound').querySelector('use')!.setAttribute('href',enabled?'#speaker':'#silent')
  el('sound').setAttribute('aria-label',enabled?'Couper le son':'Activer le son')
}
sound()
el('sound').onclick=()=>{enabled=!enabled;audio.enable(enabled);save('audio',Number(enabled));sound()}
el('guide').onclick=()=>panel('guide')
play.onclick=openMatch
el('fullscreen').hidden=!document.fullscreenEnabled
el('fullscreen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{el('fullscreen').hidden=true}
}
function panel(s:'guide'|'end'|'pause'){
  const [a,b]=game.score
  if(s==='pause')audio.pause(true)
  set('title',s==='guide'?'Commandes':s==='pause'?'Pause':a>b?'Victoire !':a<b?'Défaite':'Match nul')
  el('details').innerHTML=s==='guide'?
    '<p>Tu joues en vert et tu attaques vers la droite. Le cercle indique ton joueur. Une passe transfère le contrôle.</p>'+
    [['Déplacement','Flèches / ZQSD / Stick G'],['Passe ou pressing','J · ✕ / A'],['Tir ou tacle','K ou Espace · ◯ / B'],['Changer','L · L1 / LB'],['Accélérer','Maj · R2 / RT'],['Pause','Échap · Options / Menu']].map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')+
    '<p>PS5 ou Xbox en USB ou Bluetooth. Appuie sur une touche pour activer la manette. Au tactile, combine le stick et les boutons.</p>':
    '<div>Verts (toi) <strong>'+a+' &nbsp; – &nbsp; '+b+'</strong> Rouges</div><p>'+rules[index][1]+' · '+levels[difficulty]+'</p>'+(s==='pause'?'<p>'+rules[index][2]+'</p>':'')
  set('continue',s==='guide'?'Retour':s==='end'?'Revanche':'Reprendre')
  el('retry').hidden=s!=='pause';el('leave').hidden=s==='guide'
  mode(s)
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
el('pause').onclick=()=>panel('pause')
function pause(){if(state==='play')panel('pause')}
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('resize',()=>{menuDirty=true})
function hud(){
  const [a,b]=game.score
  set('us',''+a);set('them',''+b)
  const t=game.time,extra=t>=180, time=Math.max(0,Math.ceil((extra?210:180)-t))
  set('timer',index===0?'Premier à 3':(extra?'But en or':rules[index][1])+'  ·  '+Math.floor(time/60)+':'+String(time%60).padStart(2,'0'))
  set('cue',count>0?count>1.52?'3':count>.82?'2':count>.18?'1':'Go !':game.phase==='goal'?(game.scorer===0?'BUUUT !':'But adverse'):'')
  el('hud').classList.toggle('celebrate',game.phase==='goal')
  const defence=game.owner>2
  const sig=String(controls.pad)+defence
  if(previous===sig)return
  previous=sig
  const keys=controls.pad==='ps'?['Stick G','✕','◯','L1','R2']:controls.pad==='xbox'?['Stick G','A','B','LB','RT']:['ZQSD / ↑↓←→','J','K','L','Maj']
  const names=['Bouger',defence?'Presser':'Passe',defence?'Tacle':'Tir','Changer','Sprint']
  tips.innerHTML=keys.map((k,i)=>'<span><kbd>'+k+'</kbd> '+names[i]+'</span>').join('')
  document.querySelector('[data-action="pass"]')!.textContent=names[1]
  document.querySelector('[data-action="shoot"]')!.textContent=names[2]
}
function device(){
  set('device',controls.pad?('MANETTE '+(controls.pad==='ps'?'PLAYSTATION':'XBOX')+' CONNECTÉE'):touch?'COMMANDES TACTILES':'CLAVIER   /   MANETTE')
}
device()
createScene(el('pitch') as HTMLCanvasElement).then(scene=>{
  ready=true;(el('roster') as HTMLButtonElement).disabled=false;play.disabled=false;play.querySelector('span')!.textContent='Jouer'
  scene.app.on('update',(delta:number)=>{
    const dt=Math.min(.08,delta)
    const input=controls.read()
    if(controls.pad!==lastPad){
      if(lastPad&&!controls.pad)pause()
      lastPad=controls.pad;device()
    }
    if(state==='play'){
      if(input.pause){pause();return}
      if(count>0){
        count=Math.max(0,count-dt)
        if(!count)audio.start(game)
      }else{
        game.update(dt,input);audio.update(game,dt)
        if(game.phase==='end')panel('end')
      }
      hud();scene.frame(game,dt,false)
    }else{
      if(input.back||input.pause){
        if(state==='end')home();else resume()
      }else if(input.navX||input.navY||input.confirm)nav(input.navX,input.navY,input.confirm)
      if(state==='lineup')scene.showcase(portrait,dt)
      if(menuDirty&&(state==='home'||state==='guide')){
        scene.frame(game,0,true);menuDirty=false
      }
    }
  })
}).catch(e=>{
  console.error(e)
  play.querySelector('span')!.textContent='Chargement interrompu'
  set('error','Vérifie que WebGL 2 est activé, puis recharge la page. '+String(e))
  el('error').hidden=false
})
