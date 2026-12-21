import type {ControlsState} from '../controls.ts'
import {bi,english,onLanguageChange} from '../i18n.ts'
import type {Match, Side} from '../match.ts'
import {buttonIcon,touchLabels,type Device} from '../glyphs.ts'
import {dispersion} from './physics.ts'
import type {Dive,PenaltyShot} from './physics.ts'
import {arrows,projection,powerAt,stickAim,sector,swipePower,type Sight} from './aim.ts'
import {composure} from './series.ts'
import {names} from '../roster.ts'

type Gesture={id:number;x:number;y:number;t:number;mode:'swipe'|'dive'|'line'|'hold'|'target'}
type Pad=Pick<ControlsState,'aimPad'|'chipKey'|'x'|'z'|'shootHeld'|'shoot'|'sprint'|'lob'|'confirm'|'swap'|'pass'>
const keys={aim:'pg.penalty.tap',motion:'pg.effects.reduced'}
function read(k:string,base=false){
  try{return (localStorage.getItem(k)??String(base))==='true'}catch{return base}
}
export const preferences={aim:read(keys.aim),motion:read(keys.motion,matchMedia('(prefers-reduced-motion:reduce)').matches)}
export function setPreference(key:keyof typeof keys,value:boolean){
  preferences[key]=value
  try{localStorage.setItem(keys[key],String(value))}catch{}
}
function localBinding(device:Device,second:boolean){
  const keyboard=device==='keyboard'
  const aim=keyboard?(second?bi('ZQSD','WASD'):'arrows'):'stick'
  const shot=keyboard?(second?'G':'K'):device==='ps'?'cross':'A'
  return buttonIcon(device,aim)+' + '+buttonIcon(device,shot)
}
function help(attack:boolean,d:Device,share:boolean,partner:Device){
  if(share&&d!=='touch'){
    return bi('J1 ','P1 ')+localBinding(d,false)+bi(' · J2 ',' · P2 ')+localBinding(partner,true)+
      bi(' · Vise ou plonge',' · Aim or dive')
  }
  if(d==='touch'){
    if(share)return bi('Vise le but · Glisse à droite pour plonger','Aim at goal · Swipe on the right to dive')
    if(!attack)return bi('Déplace-toi à gauche · Glisse à droite pour plonger','Move on the left · Swipe on the right to dive')
    return preferences.aim?bi('Touche la cible puis maintiens Tir','Tap to aim, then hold Shoot'):
      bi('Glisse le ballon vers le but · Double tap pour piquer','Swipe the ball at goal · Double-tap to chip')
  }
  const key=(id:string)=>buttonIcon(d,id)
  const keyboard=d==='keyboard'
  const aim=key(keyboard?'arrows':'stick')
  const movement=keyboard?key(bi('ZQSD','WASD')):''
  if(attack){
    const shoot=key(keyboard?'space':d==='ps'?'cross':'A')
    return aim+' '+bi('Vise','Aim')+bi(' · Maintiens ',' · Hold ')+shoot+bi(' puis relâche',', then release')
  }
  const move=key(keyboard?'shift':d==='ps'?'R2':'RT')
  const fake=key(keyboard?'L':d==='ps'?'square':'X')
  const dive=keyboard?aim+' / '+movement:aim
  return dive+bi(' Plonge · ',' Dive · ')+move+bi(' Décale-toi · ',' Move · ')+fake+bi(' Feinte',' Feint')
}
const cap=(n:number)=>Math.min(1,Math.max(-1,n))
const label={
  get placed(){return bi('Placé','Placed')},
  get power(){return bi('Puissant','Power')},
  get chip(){return bi('Piqué','Chip')}
}
const directions={en:['Left','Centre','Right'],fr:['Gauche','Centre','Droite']}
export class PenaltyDesk {
  root=document.createElement('section')
  private pending?:PenaltyShot
  private choice?:Dive
  private selected?:Dive
  private aim:Sight={u:0,v:.5}
  private power=0
  private kind:PenaltyShot['type']='placed'
  private gesture?:Gesture
  private fired=false
  private mouse=false
  private queued=false
  private held=false
  private seconds=0
  private tapped=-1000
  private attack=true
  private shared=false
  private device:Device='keyboard'
  private partner:Device='keyboard'
  private tapAim=preferences.aim
  private readyFor=''
  private fake=false
  private line=0
  private tick=0
  private game?:Match
  private projection=projection(innerWidth,innerHeight,2.9,2.6)
  private target:HTMLElement
  private control:HTMLElement
  private button:HTMLButtonElement
  private badge:HTMLElement
  private note:HTMLElement
  private meter:HTMLElement
  private value:HTMLElement
  private timer:HTMLElement
  private skip:HTMLButtonElement
  private skipRequested=false
  private alt:HTMLButtonElement
  constructor(){
    const root=this.root
    root.id='spotDesk';root.hidden=true
    root.innerHTML='<div class="spotTarget" aria-hidden="true"><i></i></div><div class="spotPad"><b></b><em></em><strong></strong><div class="spotMeter"><i></i></div></div><div class="spotHelp"></div>'+
      '<button class="spotFire"></button><button class="spotAlt"></button><button class="spotSkip"></button>'
    this.target=root.querySelector('.spotTarget')!
    this.control=root.querySelector('.spotPad')!
    this.badge=this.control.querySelector('b')!
    this.value=this.control.querySelector('strong')!
    this.timer=this.control.querySelector('em')!
    this.meter=this.control.querySelector('.spotMeter')!
    this.note=root.querySelector('.spotHelp')!
    this.button=root.querySelector('.spotFire')!
    this.alt=root.querySelector('.spotAlt')!
    this.skip=root.querySelector('.spotSkip')!
    const translate=()=>{
      this.button.textContent=touchLabels.shoot
      this.alt.textContent=bi('Feinte','Feint')
      this.skip.textContent=bi('Passer l’entrée','Skip intro')+' ›'
      if(this.game&&!root.hidden){
        this.updateHelp()
        this.draw(this.game)
      }
    }
    translate()
    onLanguageChange(translate)
    document.body.append(root)
    root.oncontextmenu=e=>e.preventDefault()
    root.onpointerdown=e=>{
      if(e.target===this.skip){this.skipRequested=true;return}
      if(e.button!==0||this.gesture||!this.game?.spot||this.fired&&!this.shared)return
      const x=e.clientX,y=e.clientY
      const mode=e.pointerType==='mouse'
      if(e.target===this.alt){this.fake=true;return}
      const defending=this.shared?x>innerWidth*.76:!this.attack
      let cmd:Gesture['mode']
      if(defending){
        cmd=x>innerWidth*.5?'dive':'line'
        if(cmd==='line')this.line=cap(x/innerWidth*4-1)
      }else{
        if(e.target===this.button||mode)cmd='hold'
        else if(preferences.aim)cmd='target'
        else cmd='swipe'
        if(cmd==='target'||mode)this.aim=this.projection.aim(x,y)
        if(cmd==='swipe'){
          const ball=this.projection.screen({u:0,v:.13/this.game.crossbar},7)
          if(Math.hypot(ball.x-x,ball.y-y)>Math.max(48,innerHeight*.16))return
          if(e.timeStamp-this.tapped<330){
            this.pending={u:0,v:.5,power:.66,type:'chip',delayAfterWhistle:this.tick/120}
            this.tapped=-1000;return
          }
          this.tapped=e.timeStamp
        }
        if(cmd==='hold'){this.mouse=true;this.queued=true}
      }
      root.setPointerCapture(e.pointerId)
      this.gesture={id:e.pointerId,x,y,t:e.timeStamp,mode:cmd}
      e.preventDefault()
    }
    root.onpointermove=e=>this.move(e,false)
    root.onpointerup=e=>this.move(e,true)
    root.onpointercancel=()=>this.reset()
    root.onlostpointercapture=e=>{if(this.gesture?.id===e.pointerId)this.reset()}
  }
  private updateHelp(){
    this.tapAim=preferences.aim
    // Uniquement les pictogrammes locaux et les consignes du jeu.
    this.note.innerHTML=help(this.attack,this.device,this.shared,this.partner)
  }
  private move(e:PointerEvent,end:boolean){
    const g=this.gesture
    const {clientX:x,clientY:y}=e
    if(!g){
      if(e.pointerType==='mouse'&&this.attack&&!end)this.aim=this.projection.aim(x,y)
      return
    }
    if(e.pointerId!==g.id)return
    const dx=x-g.x,dy=y-g.y
    if(g.mode==='hold'){
      if(e.pointerType==='mouse')this.aim=this.projection.aim(x,y)
      this.mouse=!end
    }else if(g.mode==='line')this.line=cap(x/innerWidth*4-1)
    else if(g.mode==='dive'){
      if(end)this.choice={u:sector(dx/55),v:sector(-dy/55),tick:this.tick}
    }else if(g.mode==='target')this.aim=this.projection.aim(x,y)
    else if(Math.hypot(dx,dy)>13){
      this.aim=this.projection.aim(x,y)
      this.power=swipePower(dx,dy,innerHeight,e.timeStamp-g.t)
      if(end)this.pending={...this.aim,power:this.power,type:'placed',delayAfterWhistle:this.tick/120}
    }
    if(end)this.gesture=undefined
  }
  private reset(){
    this.pending=this.gesture=this.choice=this.selected=undefined
    this.fired=this.fake=this.held=this.mouse=this.queued=false
    this.line=this.seconds=this.power=0
    this.skipRequested=false
    this.aim={u:0,v:.5}
    this.kind='placed'
    this.tapped=-1000
  }
  hide(){
    if(!this.root.hidden)this.root.hidden=true
    document.body.classList.remove('spotInput')
    this.readyFor=''
    this.reset()
  }
  prepare(m:Match,side:Side,d:Device,shared:boolean,partner:Device='keyboard'){
    const s=m.spot
    if(!s||m.phase!=='play'||m.series.intro||m.missTime||m.restartKind!=='penalty'&&!m.duoPose.flight){
      if(this.readyFor)this.hide()
      return
    }
    const key=s.team+'-'+m.penaltyShots.join('.')+'-'+s.player
    if(m!==this.game||key!==this.readyFor&&s.strike===-1){
      this.reset();this.game=m;this.readyFor=key
    }
    this.tick=s.tick
    const attack=s.team===side||shared
    if(this.root.hidden||this.attack!==attack||this.shared!==shared||this.device!==d||this.partner!==partner||this.tapAim!==preferences.aim){
      this.attack=attack
      this.shared=shared
      this.device=d
      this.partner=partner
      this.updateHelp()
    }
    this.projection=projection(innerWidth,innerHeight,m.goalHalfWidth,m.crossbar)
    this.root.hidden=false
    this.root.dataset.role=this.attack?'shoot':'guard'
    document.body.classList.add('spotInput')
    this.root.style.pointerEvents=(!this.attack||shared||s.strike<0)?'auto':'none'
    this.button.hidden=d!=='touch'||!preferences.aim||!this.attack
    this.alt.hidden=d!=='touch'||(this.attack&&!shared)
    this.skip.hidden=!s.entry||!m.series.history.length
  }
  read(m:Match,side:Side,k:Pad,dt:number){
    const s=m.spot
    if(!s||m.series.intro||this.root.hidden||s.result)return k
    if(s.entry&&m.series.history.length&&(k.pass||this.skipRequested)){
      this.skipRequested=false
      return {...k,pass:false,shoot:false,skipEntry:true}
    }
    const pad=k.aimPad
    const press=k.shoot||k.confirm||this.queued
    const held=k.shootHeld||!!pad?.down||this.mouse
    const input={...k,shoot:false,pass:false,boost:false,swap:false,lob:false,through:false}
    if(s.team!==side){
      if(k.sprint)this.line=cap(this.line+k.x*dt*2.3)
      const right=pad&&Math.hypot(pad.rx,pad.rz)>.4
      const x=right?pad!.rx:k.x,z=right?pad!.rz:k.z
      const pointed=Math.hypot(x,z)>.38||k.shoot||k.confirm
      // Une direction prépare le geste. La frappe est le signal de départ.
      let dive=this.choice??(!k.sprint&&pointed?{u:sector(x),v:z<-.31?1:-1,tick:s.tick}:undefined)
      if(dive){
        dive.v=dive.v>0?1:-1
        if(s.dive||dive.u===this.selected?.u&&dive.v===this.selected.v)dive=undefined
        else this.selected=dive
      }
      const feint=k.swap||k.lob||this.fake
      this.fake=false;this.choice=undefined
      // L'axe du monde reste celui du tireur. Retourner une seule fois
      // les entrées vues de derrière le gardien.
      const axis=this.shared?1:-1
      return {...input,x:axis*this.line,line:axis*this.line,feint,dive:dive?{...dive,u:axis*dive.u}:undefined}
    }
    if(s.strike>=0||this.fired)return input
    if(pad&&!this.mouse&&!this.gesture)this.aim=stickAim(pad)
    else if(k.x||k.z)this.aim=arrows(this.aim,k.x,k.z,dt)
    if(!this.held&&(press||held)){this.seconds=0;this.held=true}
    if(this.held)this.power=powerAt(this.seconds+=dt)
    this.kind=k.chipKey||pad?.chip?'chip':k.sprint||pad?.power?'power':'placed'
    const sight={...this.aim,power:this.power,type:this.kind}
    this.queued=false
    const shot=this.pending??(this.held&&!held?{...sight,delayAfterWhistle:s.tick/120}:undefined)
    if(shot){
      this.aim={u:shot.u,v:shot.v};this.power=shot.power;this.kind=shot.type
      this.fired=true;this.pending=undefined;this.held=false
    }
    return {...input,sight,shot}
  }
  draw(m:Match){
    const s=m.spot
    if(!s||this.root.hidden)return
    const locked=s.strike>=0
    const aim=s.committed?s.shot:this.aim
    const p=s.committed?s.shot.power:this.power
    const type=s.committed?s.shot.type:this.kind
    const {x,y,scale}=this.projection.screen(aim)
    this.target.hidden=!this.attack||locked&&(m.options.difficulty===2||s.tick>=s.strike)||this.shared&&locked
    this.target.style.left=x+'px';this.target.style.top=y+'px'
    this.target.style.width=Math.max(23,2*scale*dispersion({...aim,power:p,type,delayAfterWhistle:s.tick/120},composure(s.player)))+'px'
    this.target.classList.toggle('out',Math.abs(aim.u)>1||aim.v>1||p>.85)
    this.badge.textContent=names[this.attack?s.player:s.keeper]
    this.timer.textContent=s.entry?s.entry>210?bi('Pose','Set ball'):s.entry>70?bi('Recul','Step back'):bi('Regard','Look up'):
      locked?(s.tick<s.strike?bi('Élan','Run-up'):''):(Math.max(0,m.restartTime).toFixed(1).replace('.',bi(',','.'))+' s')
    const chosen=this.selected
    const direction=english?directions.en:directions.fr
    const hint=chosen?direction[chosen.u+1]+(chosen.v>0?bi(' ↑ Haut',' ↑ High'):bi(' ↓ Bas',' ↓ Low')):bi('Gardien','Keeper')
    this.value.textContent=this.attack?label[type]+'  ·  '+Math.round(p*100)+bi(' %','%'):hint
    this.meter.hidden=!this.attack
    this.meter.style.setProperty('--p',p*100+'%')
    this.control.classList.toggle('armed',p>=.55&&p<=.75)
    this.note.hidden=locked&&s.tick>=s.strike
  }
}
