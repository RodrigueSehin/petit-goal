import {bi,language,setLanguage} from '../i18n.ts'
import {mountMixer} from '../mixer.ts'
import type {Sound} from '../sound.ts'
import {preferences,setPreference} from '../shootout/desk.ts'
import {effectsLevel,setEffectsLevel} from '../vfx/reglages.ts'
import {LABELS,LEVELS} from '../vfx/quality.ts'
import {buttonIcon,type Device} from '../glyphs.ts'
import {periods,periodLabels,periodIcons,type Period} from './daylight.ts'
import './settings.css'

const paths={
  gamepad:'M8 6h8q4 0 5 6l1 5a2.5 2.5 0 0 1-4.4 2L15 16H9l-2.6 3A2.5 2.5 0 0 1 2 17l1-5q1-6 5-6ZM6 11h4M8 9v4m7-1h.1m2.9-2h.1',
  sliders:'M3 7h6m6 0h6M3 17h1m6 0h11M15 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM10 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  world:'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0ZM2 12h20M12 2q-8 10 0 20 8-10 0-20Z',
  sound:'M3 9h4l5-5v16l-5-5H3zM16 9q3 3 0 6M19 6q6 6 0 12',
  aim:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 1v5m0 12v5M1 12h5m12 0h5M12 11v2',
  spark:'M13 2 4 14h7l-1 8 10-13h-8z',
  camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  touch:'M9 13V5a2 2 0 0 1 4 0v5l6 2q2 1 1 4l-2 5H9l-5-7q-1-3 2-2l3 3'
}
function icon(key:keyof typeof paths){
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'
}
function heading(key:keyof typeof paths,title:string){
  return '<h3>'+icon(key)+title+'</h3>'
}
function toggle(id:string,label:string){
  return '<button class="pgToggle" id="'+id+'"><span>'+label+'</span><i aria-hidden="true"></i></button>'
}

// Des choix courts, visibles ensemble et accessibles sans ouvrir un menu.
function options<T extends string>(row:HTMLElement,values:readonly T[],labels:Record<T,string>,active:T,select:(v:T)=>void){
  for(const value of values){
    const button=document.createElement('button')
    button.id=row.id+'-'+value
    button.textContent=labels[value]
    button.setAttribute('aria-pressed',String(value===active))
    button.onclick=()=>{
      for(const child of row.children)child.setAttribute('aria-pressed',String(child===button))
      select(value)
    }
    row.append(button)
  }
}

type DisplaySettings={
  camera:number;changeCamera:(view:number)=>void;period:Period;changePeriod:(value:Period)=>void
  showInputs:boolean;changeInputs:(show:boolean)=>void
}
export function mountSettings(host:HTMLElement,audio:Sound,enabled:boolean,toggleSound:()=>boolean,display:DisplaySettings){
  const lang=bi('Langue','Language'),quality=bi('Qualité des effets','Effects quality')
  const camera=bi('Caméra','Camera'),light=bi('Moment de la journée','Time of day')
  host.innerHTML=`
    <h2 id="settingsHeading">${icon('sliders')}${bi('Réglages','Settings')}</h2>
    <div class="pgSettingsBody">
      <section class="pgLanguage">
        ${heading('world',lang)}
        <div class="pgSegments" role="group" aria-label="${lang}" id="language"></div>
      </section>
      <section class="pgInputSetting">
        ${heading('gamepad',bi('Commandes en direct','Live inputs'))}
        ${toggle('showInputs',bi('Afficher la manette ou le clavier en jeu','Show controller or keyboard in play'))}
      </section>
      <section class="fieldMixer">
        <div class="pgSoundRow">${heading('sound',bi('Ambiance sonore','Audio'))}
          ${toggle('masterSound',bi('Son','Sound'))}</div>
      </section>
      <section class="pgSpotSettings">
        ${heading('aim',bi('Tirs au but','Penalty shootout'))}
        <p id="shotTip"></p>
        ${toggle('tapAim',bi('Visée tactile par appui','Tap to aim on touchscreens'))}
      </section>
      <section class="pgEffects">
        ${heading('spark',quality)}
        <div class="pgSegments" role="group" aria-label="${quality}" id="quality"></div>
        ${toggle('reduceMotion',bi('Réduire les effets','Reduce effects'))}
      </section>
      <section>
        ${heading('camera',camera)}
        <div class="pgSegments" role="group" aria-label="${camera}" id="viewChoice"></div>
      </section>
      <section>
        <h3><svg viewBox="0 0 24 24" aria-hidden="true">${periodIcons.afternoon}</svg>${light}</h3>
        <div class="pgSegments" role="group" aria-label="${light}" id="lightChoice"></div>
      </section>
      <section id="touchSettings" hidden>
        ${heading('touch',bi('Commandes tactiles','Touch controls'))}
        <div><span>${bi('Côté du stick','Stick side')}</span><button id="stickSide" aria-label="${bi('Stick à droite','Stick on the right')}"></button></div>
        <div><span>${bi('Taille des boutons','Button size')}</span><button id="buttonSize" aria-label="${bi('Grands boutons','Large buttons')}"></button></div>
      </section>
    </div>`
  const get=(id:string)=>host.querySelector<HTMLElement>('#'+id)!
  options(get('language'),['auto','fr','en'] as const,{auto:'Auto',fr:'Français',en:'English'},language,setLanguage)
  get('language-fr').lang='fr'
  get('language-en').lang='en'
  get('language-auto').title=bi('Suivre la langue du navigateur','Use browser language')
  options(get('quality'),LEVELS,LABELS,effectsLevel(),setEffectsLevel)
  const angles=['angle','top','side'] as const
  options(get('viewChoice'),angles,{
    angle:bi('Trois quarts','Angled'),top:bi('Dessus','Overhead'),side:bi('Côté','Side')
  },angles[display.camera],value=>display.changeCamera(angles.indexOf(value)))
  options(get('lightChoice'),periods,periodLabels(),display.period,display.changePeriod)
  const live=get('showInputs')
  live.setAttribute('aria-pressed',String(display.showInputs))
  live.onclick=()=>{
    const show=live.getAttribute('aria-pressed')!=='true'
    display.changeInputs(show)
    live.setAttribute('aria-pressed',String(show))
  }
  for(const period of periods)get('lightChoice-'+period).insertAdjacentHTML('afterbegin',
    '<svg viewBox="0 0 24 24" aria-hidden="true">'+periodIcons[period]+'</svg>')
  mountMixer(host.querySelector('.fieldMixer')!,audio)
  const sound=get('masterSound')
  sound.setAttribute('aria-pressed',String(enabled))
  sound.onclick=()=>sound.setAttribute('aria-pressed',String(toggleSound()))
  for(const key of ['aim','motion'] as const){
    const button=get(key==='aim'?'tapAim':'reduceMotion')
    button.setAttribute('aria-pressed',String(preferences[key]))
    button.onclick=()=>{
      setPreference(key,!preferences[key])
      button.setAttribute('aria-pressed',String(preferences[key]))
      if(key==='aim')updateShotTip()
    }
  }
}

let current:Device='keyboard'
export function settingsDevice(device:Device,mobile:boolean){
  current=device
  document.getElementById('touchSettings')!.hidden=!mobile&&device!=='touch'
  updateShotTip()
}

function updateShotTip(){
  const tip=document.getElementById('shotTip')!
  const key=(id:string)=>buttonIcon(current,id)
  const kb=current==='keyboard',ps=current==='ps'
  const aim=key(kb?'arrows':'stick'),shot=key(kb?'space':ps?'cross':'A')
  const power=key(kb?'shift':ps?'R1':'RB'),chip=key(kb?'Ctrl':ps?'L1':'LB')
  if(current==='touch'){
    tip.textContent=preferences.aim?
      bi('Touche la cible. Maintiens Tir et relâche dans le vert.','Tap the target. Hold Shoot and release in the green zone.'):
      bi('Glisse le ballon vers le but. Tape deux fois pour piquer.','Swipe towards goal. Double-tap for a chip.')
    return
  }
  tip.innerHTML=bi('Vise avec ','Aim with ')+aim+bi('. Maintiens ','. Hold ')+shot+
    bi(' et relâche dans le vert (55–75 %).',' and release in the green zone (55–75%).')+'<br>'+
    power+bi(' Tir puissant',' Power shot')+' &nbsp; · &nbsp; '+chip+bi(' Ballon piqué',' Chip')
}

// Les flèches parcourent les lignes. Chaque groupe reçoit le focus sur la valeur sélectionnée.
export function settingsNav(host:HTMLElement,x:number,y:number,confirm:boolean,back:()=>void){
  const active=document.activeElement
  if(!(active instanceof HTMLElement)||!host.contains(active))return false
  const group=active.closest('.pgSegments')
  const range=active instanceof HTMLInputElement
  if(y){
    const rows=[...host.querySelectorAll<HTMLElement>('.pgSegments [aria-pressed=true],.pgToggle,input,#touchSettings button')].filter(el=>el.offsetWidth)
    const i=rows.findIndex(el=>el===active||group?.contains(el))
    rows[(i+y+rows.length)%rows.length]?.focus()
  }else if(x&&range){
    if(x>0)active.stepUp()
    else active.stepDown()
    active.dispatchEvent(new Event('input'))
  }else if(x){
    const next=x>0?active.nextElementSibling:active.previousElementSibling
    if(group&&next instanceof HTMLButtonElement)next.focus()
    else if(x<0)back()
  }else if(confirm&&!range)active.click()
  return true
}
