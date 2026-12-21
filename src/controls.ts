import {Stroke,type Flick} from './gestes.ts'
import type { Input,Match } from './match'

type Axis = -1 | 0 | 1
type Vector = { x: number; z: number }
type Trigger = 'team' | 'keeper' | 'through' | 'lob' | 'camera' | 'timeOfDay' | 'pass' | 'shoot' | 'swap' | 'pause'
type Touch = { element: HTMLElement; action: 'team' | 'gesture' | 'through' | 'lob' | 'stick' | 'pass' | 'shoot' | 'swap' | 'sprint' }
type Pad = 'ps' | 'xbox'

export type PadAim={x:number;z:number;rx:number;rz:number;down:boolean;power:boolean;chip:boolean;fake:boolean}
export type ControlsState = Input & {
  aimPad?:PadAim; chipKey?:boolean; retrySearch:boolean
  camera: boolean; timeOfDay: boolean; watchDemo:boolean; shootHeld:boolean; pause: boolean; confirm: boolean; back: boolean; navX: Axis; navY: Axis
}

export const trigger: Partial<Record<string, Trigger>> = {
  KeyO:'team', KeyP:'keeper', KeyI: 'through', KeyU: 'lob', KeyV: 'camera', KeyN: 'timeOfDay', KeyJ: 'pass', KeyK: 'shoot', Space: 'shoot', KeyL: 'swap', Escape: 'pause',
}
export const secondTrigger: Partial<Record<string,Trigger>> = {
  KeyM:'team', KeyB:'keeper', KeyF:'pass', KeyG:'shoot', KeyH:'swap', KeyR:'lob', KeyT:'through',
}
const firstMotion = new Set(['KeyC','KeyE','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftRight'])
const secondMotion = new Set(['KeyX','KeyY','KeyW','KeyA','KeyZ','KeyQ','KeyS','KeyD','ShiftLeft'])
const motion = new Set([...firstMotion,...secondMotion])
const neutral = { x: 0, z: 0 }
const strength = (v: Vector) => Math.hypot(v.x, v.z)
const emptyEdges = () => ({ team:false, keeper:false, through: false, lob: false, camera: false, timeOfDay: false, pass: false, shoot: false, swap: false, pause: false })

function vector(x: number, z: number, dead = 0): Vector {
  const length = Math.hypot(x, z)
  if (!Number.isFinite(length) || length <= dead) return neutral
  const gain = Math.min(1, (length - dead) / (1 - dead))
  return { x: (x / length) * gain, z: (z / length) * gain }
}

function nameOfPad(id: string): Pad | undefined {
  if (/x[ -]?box|xinput|045e/i.test(id)) return 'xbox'
  if (/dual[ -]?(sense|shock)|playstation|sony|054c|\b(?:ps[45]|ds4)\b/i.test(id)) return 'ps'
}

// Même jeu de pictogrammes dans la fiche du duel et en match.
export function padLabel(id:string,known=nameOfPad(id)):Pad{
  return known??(/^wireless controller/i.test(id)?'ps':'xbox')
}

export function pads() {
  // Le navigateur peut interdire cette API dans une iframe ou en contexte non sécurisé.
  try {
    const list = navigator.getGamepads?.() ?? []
    return Array.from(list).filter((p): p is Gamepad =>
      !!p && p.connected !== false && p.mapping === 'standard').sort((a,b)=>a.index-b.index)
  } catch {
    return []
  }
}

function sample(g: Gamepad) {
  const button = (index: number, threshold = 0.5) =>
    !!g.buttons[index]?.pressed || g.buttons[index]?.value > threshold
  const horizontal = Number(button(15)) - Number(button(14))
  const vertical = Number(button(13)) - Number(button(12))
  const dpad=horizontal!==0 || vertical!==0
  const x=dpad?horizontal:g.axes[0]||0, z=dpad?vertical:g.axes[1]||0
  const stick=vector(x,z,dpad?0:.18)
  const aimPad:PadAim={x,z,rx:g.axes[2]||0,rz:g.axes[3]||0,
    down:button(0),power:button(5),chip:button(4),fake:button(2)}
  const pass = button(0)
  const shoot = button(1)
  const through = button(3)
  const lob = button(2)
  const camera = button(5)
  const swap = button(4)
  const watchDemo = button(6, 0.65)
  const leftStickClick = button(10)
  const sprint = button(7, 0.27)
  const keeper=button(11)
  const pad = nameOfPad(g.id)
  // Une icône de secours ne garantit pas la fonction des boutons supplémentaires.
  const label=padLabel(g.id,pad)
  // Sur DualShock 4 et DualSense, 8 sert au partage. Le clic tactile (17) est optionnel.
  const timeOfDay = pad === 'ps' ? button(17) : pad === 'xbox' && button(8)
  const pause = button(9)
  return {
    source:g, key: g.index + '/' + g.id, label, keeper,watchDemo,stick, aimPad, pass, shoot, through, lob, camera, timeOfDay, swap, sprint, pause,
    leftStickClick,
    engaged: !!(pass || shoot || through || lob || camera || timeOfDay || swap || sprint || pause || strength(stick) > 0),
  }
}

// Les deux joueurs lisent la même image, même en cas de branchement entre les
// lectures. Le port distingue deux modèles identiques, le nom seul ne suffit pas.
class LocalPads {
  first?:ReturnType<typeof sample>
  second?:ReturnType<typeof sample>
  private firstKey?:string
  private secondKey?:string
  count=0
  lost=false
  poll(){
    const list=pads().map(sample)
    this.count=list.length
    let a=list.find(p=>p.key===this.firstKey)
    let b=list.find(p=>p.key===this.secondKey)
    this.lost=!!(this.first&&!a||this.second&&!b)
    // Une seule manette au départ est pour J2. Ensuite, seul le siège libre
    // est réattribué, même si le navigateur réutilise un port plus petit.
    if(!a&&!b&&list.length===1)b=list[0]
    a??=list.find(p=>p!==b)
    b??=list.find(p=>p!==a)
    this.first=a
    this.second=b
    if(a)this.firstKey=a.key
    if(b)this.secondKey=b.key
  }
}

/** Un seul lecteur d’entrées pour le match et les menus. Appeler read une fois par image. */
export class Controls {
  pad: Pad | null = null
  // La connexion est indépendante du dernier périphérique utilisé pour jouer.
  keyboardActive = false
  private buttons = new Set<string>()
  private taps = new Set<string>()
  private frameTaps = new Set<string>()
  private movementLabels = new Map<string,string>()
  private edges = emptyEdges()
  private pointers = new Map<number, Touch>()
  private touch = neutral
  private stroke=new Stroke()
  private origin?:Vector
  private flick?:Flick
  private shotTime=-Infinity
  private heldAttack=false
  private modifier?:{start:number;used:boolean}
  private passFinger?:{origin:number;dx:number;start?:number}
  private quick=false
  private get skillKey(){return this.second?'KeyY':'KeyE'}
  private nub: HTMLElement | null
  private second: boolean
  private pair?:LocalPads
  private get shared(){return !!this.pair}
  get lostPad(){return this.pair?.lost??false}
  get padCount(){return this.pair?.count??0}
  share(){
    const partner=new Controls(true)
    partner.pair=this.pair=new LocalPads()
    this.clear()
    partner.clear()
    return partner
  }
  unshare(){this.pair=undefined;this.clear()}
  private previous?: ReturnType<typeof sample>
  // Même port et même lecture que le jeu, avant les seuils, gestes et combinaisons.
  get physicalPad(){return this.previous?.source}
  keyOnScreen(code:string){return this.buttons.has(code)||this.frameTaps.has(code)}
  keyLabel(code:string){return this.movementLabels.get(code)??code.slice(3)}
  private heldStick?:string
  private navX: Axis = 0
  private navY: Axis = 0
  private listeners = new AbortController()

  constructor(second = false) {
    this.second = second
    this.nub = document.querySelector<HTMLElement>(second ? '#duoNub' : '#nub')
    const opt = { signal: this.listeners.signal }
    window.addEventListener('keydown', e => {
      if (e.altKey || e.metaKey || e.isComposing) return
      if(e.code==='ControlLeft'||e.code==='ControlRight'){
        if(!this.shared||second===(e.code==='ControlLeft'))this.buttons.add(e.code)
        return
      }
      if(e.ctrlKey&&e.code!=='Space'&&!e.code.startsWith('Arrow')&&
        !(document.body?.classList?.contains('spotInput')&&/^Key[GK]$/.test(e.code)))return
      if (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.matches('input, textarea, select'))) return
      if (e.defaultPrevented && !second) return
      const action = (second ? secondTrigger : trigger)[e.code]
      // Filtrer dès l’appui, avant les gestes et l’affichage du périphérique actif.
      const moves=second?secondMotion:this.shared?firstMotion:motion
      if (!action && !moves.has(e.code)) return
      e.preventDefault()
      if (e.repeat || this.buttons.has(e.code)) return
      if(this.pad&&e.code!=='Escape')this.keyboardActive=true
      this.buttons.add(e.code)
      this.taps.add(e.code)
      if(/^Key[WAZQSD]$/.test(e.code)&&/^[wazqsd]$/i.test(e.key))this.movementLabels.set(e.code,e.key.toUpperCase())
      if (action) this.edges[action] = true
      if(this.buttons.has(this.skillKey)){
        const d=this.keyDirection()
        this.stroke.push(d.x,d.z)
      }
    }, opt)
    window.addEventListener('keyup', e => {
      if(e.code===this.skillKey)this.flick=this.stroke.end(true)
      this.buttons.delete(e.code)
    }, opt)
    window.addEventListener('blur', () => this.clear(), opt)
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear() }, opt)

    const stick = document.querySelector<HTMLElement>(second ? '#duoStick' : '#stick')
    if (stick) this.bind({ element: stick, action: 'stick' })
    for (const element of document.querySelectorAll<HTMLElement>(second ? '[data-second]' : '[data-action]')) {
      const action = second ? element.dataset.second : element.dataset.action
      if (action==='team' || action === 'gesture' || action === 'through' || action === 'lob' || action === 'pass' || action === 'shoot' || action === 'swap' || action === 'sprint') {
        this.bind({ element, action })
      }
    }
    window.addEventListener('pointermove', e => {
      const held = this.pointers.get(e.pointerId)
      if (held?.action==='pass'&&this.passFinger)this.passFinger.dx=e.clientX-this.passFinger.origin
      if (held?.action==='gesture'&&this.origin)this.stroke.push((e.clientX-this.origin.x)/34,(e.clientY-this.origin.z)/34)
      if (held?.action === 'stick') this.aim(e, held.element)
    }, opt)
    window.addEventListener('pointerup', e => {
      if(this.pointers.get(e.pointerId)?.action==='pass'&&this.passFinger)this.passFinger.dx=e.clientX-this.passFinger.origin
      if(this.pointers.get(e.pointerId)?.action==='gesture'&&this.origin){
        this.stroke.push((e.clientX-this.origin.x)/34,(e.clientY-this.origin.z)/34)
        this.flick=this.stroke.end()
      }
      this.release(e.pointerId)
    }, opt)
    window.addEventListener('pointercancel', e => this.release(e.pointerId), opt)
  }

  private bind(binding: Touch) {
    const { element, action } = binding
    const opt = { signal: this.listeners.signal }
    element.style.touchAction = 'none'
    element.addEventListener('contextmenu', e => e.preventDefault(), opt)
    element.addEventListener('pointerdown', e => {
      if (e.button !== 0 || this.pointers.has(e.pointerId)) return
      e.preventDefault()
      if (action === 'stick' && this.held('stick')) return
      this.pointers.set(e.pointerId, binding)
      element.classList.add('pressed')
      // Les événements remontent aussi à window si la capture n’est plus disponible.
      try { element.setPointerCapture(e.pointerId) } catch { /* contact déjà terminé */ }
      if(action==='pass')this.passFinger={origin:e.clientX,dx:0}
      if(action==='gesture'){this.origin={x:e.clientX,z:e.clientY};this.stroke.end()}
      else if (action === 'stick') this.aim(e, element)
      else if (action !== 'sprint') this.edges[action] = true
    }, opt)
    element.addEventListener('lostpointercapture', e => this.release(e.pointerId), opt)
  }

  private held(action: Touch['action']) {
    for (const held of this.pointers.values()) if (held.action === action) return true
    return false
  }

  private aim(e: PointerEvent, element: HTMLElement) {
    const box = element.getBoundingClientRect()
    const radius = Math.min(box.width, box.height) / 2
    if (radius <= 0) return
    const dx = e.clientX - box.left - box.width / 2
    const dz = e.clientY - box.top - box.height / 2
    this.touch = vector(dx / (radius * 0.72), dz / (radius * 0.72), 0.10)
    if (this.nub) {
      const travel = Math.max(0, radius - this.nub.offsetWidth / 2)
      this.nub.style.translate = this.touch.x * travel + 'px ' + this.touch.z * travel + 'px'
    }
  }

  private release(id: number) {
    const held = this.pointers.get(id)
    if (!held) return
    this.pointers.delete(id)
    if (!this.held(held.action)) held.element.classList.remove('pressed')
    if(held.action==='gesture'){this.origin=undefined;this.stroke.end()}
    if (held.action === 'stick') {
      this.touch = neutral
      if (this.nub) this.nub.style.translate = '0px 0px'
    }
    if (held.element.hasPointerCapture?.(id)) held.element.releasePointerCapture(id)
  }

  private poll(warmup=false) {
    if (this.pair) {
      if (!this.second) this.pair.poll()
      const chosen = this.second ? this.pair.second : this.pair.first
      this.pad = chosen?.label ?? null
      return chosen
    }
    const list = pads().map(sample)
    const current = list.find(p => p.key === this.previous?.key)
    const chosen = current?.engaged ? current : list.find(p => p.engaged || warmup && (p.leftStickClick || p.watchDemo)) ?? current ?? list[0]
    this.pad = chosen?.label ?? null
    return chosen
  }

  // Une diagonale ne doit déplacer la sélection que sur un axe. Conserver le
  // cap tant que sa composante reste marquée évite le rebond près de 45°.
  private navigate(stick: Vector) {
    if (strength(stick) < 0.32) {
      this.navX = this.navY = 0
    } else if (strength(stick) > 0.57 && stick.x * this.navX + stick.z * this.navY < 0.35) {
      const horizontal = Math.abs(stick.x) > Math.abs(stick.z)
      this.navX = horizontal ? Math.sign(stick.x) as Axis : 0
      this.navY = horizontal ? 0 : Math.sign(stick.z) as Axis
    }
  }

  private keyDirection(){
    const key=(s:string)=>this.buttons.has(s)
    return vector(+!!(key('ArrowRight')||key('KeyD'))-+!!(key('ArrowLeft')||key('KeyQ')||key('KeyA')),
      +!!(key('ArrowDown')||key('KeyS'))-+!!(key('ArrowUp')||key('KeyZ')||key('KeyW')))
  }
  read(game?:Match,now=performance.now(),second=this.second): ControlsState {
    // Un appui relâché entre deux images reste visible pendant celle où le jeu le traite.
    const spare=this.frameTaps
    this.frameTaps=this.taps
    this.taps=spare
    spare.clear()
    const down = (code: string) => this.buttons.has(code)
    const keys = this.keyDirection()
    const pad = this.poll(game?.warmup)
    // En duel, le bouton qui réveille une manette ne valide pas le menu de pause.
    const old = pad && this.previous?.key === pad.key ? this.previous : this.pair ? pad : undefined
    if (!old) this.navX = this.navY = 0
    this.previous = pad
    const activePad=document.hasFocus?.()===false ? undefined : pad
    if(!pad||activePad&&(!old||activePad.engaged||activePad.keeper||activePad.watchDemo||game?.warmup&&activePad.leftStickClick||
        Math.hypot(activePad.aimPad.rx,activePad.aimPad.rz)>.42))this.keyboardActive=false
    const stick = activePad?.stick ?? neutral
    if(this.heldStick!==pad?.key||strength(stick)<.2)this.heldStick=undefined
    let axis = strength(keys) > 0 ? keys : this.heldStick?neutral:stick
    if (this.held('stick')) axis = this.touch

    const confirm = !!activePad?.pass && !old?.pass
    const back = !!activePad?.shoot && !old?.shoot
    const edges = this.edges
    this.edges = emptyEdges()

    const stickR=activePad?.aimPad
    if(stickR&&Math.hypot(stickR.rx,stickR.rz)>.42)this.stroke.push(stickR.rx,stickR.rz)
    else if(!this.origin&&!this.buttons.has(this.skillKey)&&this.stroke.started)this.flick=this.stroke.end()
    const shoot=edges.shoot||back
    let pass=edges.pass||confirm,through=edges.through||!!activePad?.through&&!old?.through
    let lob=edges.lob||!!activePad?.lob&&!old?.lob
    let callRun=this.buttons.has(this.second?'KeyX':'KeyC')||!!activePad?.swap
    let swap=edges.swap,team=edges.team,heel=false
    const owns=!!game&&game.owner===(second?game.secondActive:game.active)&&game.owner>=0&&!game.restartKind&&!game.isKeeper(game.owner)
    const held=down('KeyK')||down('KeyG')||down('Space')||this.held('shoot')||!!activePad?.shoot
    if(shoot){this.shotTime=now;this.heldAttack=owns;this.quick=false}
    const fake=pass&&!shoot&&now-this.shotTime<=145&&this.heldAttack&&owns&&!this.quick
    // En possession on ne peut arbitrer entre appel et esquive qu'au relâchement.
    const chord=!!game&&!!activePad?.swap&&activePad.camera
    if(activePad?.swap&&!old?.swap){
      if(owns)this.modifier={start:now,used:false}
      else if(!chord)swap=true
    }
    if(this.modifier){
      this.modifier.used ||= pass||shoot||through||lob||chord
      if(!activePad?.swap){
        swap ||= !!activePad&&owns&&!this.modifier.used&&now-this.modifier.start<200
        this.modifier=undefined
      }
    }
    if(chord&&(!old?.swap||!old?.camera))team=true
    if(through&&callRun){through=false;lob=true}
    if(this.passFinger){
      const f=this.passFinger
      f.start??=now
      const long=now-f.start>=300
      const swipe=f.dx*(game?.players[game.owner]?.team===1?-1:1)
      if(fake||!owns)this.passFinger=undefined
      else if(!this.held('pass')||long||Math.abs(swipe)>=25){
        this.passFinger=undefined
        if(swipe>=25){pass=false;through=true}
        else if(swipe<=-25){pass=heel=true;axis={x:Math.sign(f.dx),z:0}}
        else {pass=true;callRun ||= long}
      }else pass=false
    }
    if(fake||!owns||pass)this.heldAttack=false
    const shootHeld=held||this.heldAttack&&now-this.shotTime<145
    if(!shootHeld)this.quick=true
    const flick=this.flick;this.flick=undefined
    // Écran → repère de l'équipe. La navigation et les pénaltys, filmés
    // dans l'axe du but, conservent leurs directions propres.
    const reverse=game?.secondHalf&&!game.shootout&&!game.penaltyActive
    const priorX = this.navX
    const priorY = this.navY
    this.navigate(stick)
    return {
      x: reverse?-axis.x:axis.x, z: reverse?-axis.z:axis.z,
      aimPad:strength(keys)>0?undefined:activePad?.aimPad,chipKey:this.buttons.has(this.second?'ControlLeft':'ControlRight')||!this.shared&&!this.second&&this.buttons.has('ControlLeft'),
      shootHeld,flick:shoot||pass?undefined:reverse&&flick?{...flick,x:-flick.x,z:-flick.z}:flick,gesture:fake?'fake':undefined,
      keeper:edges.keeper||!!activePad?.keeper&&!old?.keeper,
      pass:pass&&!fake,shoot,through,lob,callRun,team,heel,
      camera: edges.camera || (!chord&&!!activePad?.camera && !old?.camera),
      timeOfDay: edges.timeOfDay || (!!activePad?.timeOfDay && !old?.timeOfDay),
      watchDemo: !!activePad?.watchDemo&&!old?.watchDemo,
      retrySearch: !!game?.warmup&&!!activePad?.leftStickClick&&!old?.leftStickClick,
      swap,
      sprint: down('ShiftLeft') || down('ShiftRight') || this.held('sprint') || !!activePad?.sprint,
      pause: edges.pause || (!!activePad?.pause && !old?.pause),
      confirm, back,
      navX: this.navX === priorX ? 0 : this.navX,
      navY: this.navY === priorY ? 0 : this.navY,
    }
  }

  clear(waitForCenter=false) {
    this.stroke.end();this.flick=undefined;this.heldAttack=false;this.shotTime=-Infinity
    this.modifier=this.passFinger=undefined
    this.buttons.clear()
    this.taps.clear()
    this.frameTaps.clear()
    this.edges = emptyEdges()
    for (const id of this.pointers.keys()) this.release(id)
    // Garder en mémoire les boutons physiques maintenus pour qu’une validation
    // dans le menu ne redéclenche pas une passe à l’entrée sur le terrain.
    this.previous = this.poll()
    // Un stick encore incliné à la sortie du menu ou du dernier exercice
    // ne doit pas lancer le suivant avant le retour au centre.
    this.heldStick=waitForCenter&&this.previous&&strength(this.previous.stick)>=.2?this.previous.key:undefined
    this.navX = this.navY = 0
    this.navigate(this.previous?.stick ?? neutral)
  }

  dispose() {
    this.clear()
    this.listeners.abort()
  }
}
