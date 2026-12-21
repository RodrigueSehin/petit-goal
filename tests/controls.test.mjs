import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { Controls } from '../src/controls.ts'
import { stickOffset } from '../src/ui/liveInputs.ts'

// Doubles minimaux pour exercer les vrais écouteurs sans simuler le moteur de jeu.
class Element extends EventTarget {
  constructor(action) {
    super()
    this.dataset = { action }
    this.style = {}
    this.offsetWidth = 30
    this.captures = new Set()
    this.classList = new Set()
    this.classList.remove = key => this.classList.delete(key)
  }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 } }
  setPointerCapture(id) { this.captures.add(id) }
  hasPointerCapture(id) { return this.captures.has(id) }
  releasePointerCapture(id) { this.captures.delete(id) }
}

const emit = (node, type, fields = {}) =>
  node.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), fields))
const key = (code, fields) => emit(window, 'keydown', { code, ...fields })
const up = code => emit(window, 'keyup', { code })
const pointer = (element, pointerId, clientX = 0, clientY = 0) =>
  emit(element, 'pointerdown', { button: 0, pointerId, clientX, clientY })

function gamepad(id, index = 0, buttonCount = 17) {
  return {
    id, index, connected: true, mapping: 'standard', axes: [0, 0],
    buttons: Array.from({ length: buttonCount }, () => ({ pressed: false, value: 0 })),
  }
}

let controls, stick, nub, actions, pads
beforeEach(() => {
  globalThis.window = new EventTarget()
  globalThis.HTMLElement = Element
  stick = new Element()
  nub = new Element()
  actions = Object.fromEntries(['through', 'lob', 'pass', 'shoot', 'swap', 'sprint'].map(a => [a, new Element(a)]))
  globalThis.document = Object.assign(new EventTarget(), {
    hidden: false,
    querySelector: selector => selector === '#nub' ? nub : stick,
    querySelectorAll: () => Object.values(actions),
  })
  pads = []
  navigator.getGamepads = () => pads
  controls = new Controls()
})

afterEach(() => controls.dispose())

test('incrustation • même port, vrais axes, diagonales bornées même avec la croix enfoncée',()=>{
  pads=[gamepad('Xbox'),gamepad('DualSense',1,18)]
  pads[1].axes=[.5,-.5,-1,1]
  pads[1].buttons[12].pressed=true
  const input=controls.read()
  assert.equal(input.x,0)
  assert.equal(input.z,-1)
  assert.equal(controls.physicalPad,pads[1])
  const [x,y,u,v]=controls.physicalPad.axes
  assert.equal(stickOffset(x,y),'translate(5.5 -5.5)')
  assert.equal(stickOffset(u,v),'translate(-7.8 7.8)')
  assert.equal(stickOffset(.02,-.01),'translate(0 0)')
  assert.equal(stickOffset(NaN,0),'translate(0 0)')
  pads=[]
  controls.read()
  assert.equal(controls.physicalPad,undefined)
})

test('incrustation • appui bref, disposition AZERTY, relâchement et perte de focus',()=>{
  key('KeyW',{key:'z'})
  key('KeyJ')
  up('KeyJ')
  assert.equal(controls.read().pass,true)
  assert.equal(controls.keyOnScreen('KeyJ'),true)
  assert.equal(controls.keyLabel('KeyW'),'Z')
  assert.equal(controls.read().pass,false)
  assert.equal(controls.keyOnScreen('KeyJ'),false)
  assert.equal(controls.keyOnScreen('KeyW'),true)
  emit(window,'blur')
  assert.equal(controls.keyOnScreen('KeyW'),false)
})

test('flèches, ZQSD, WASD, course et diagonales normalisées', () => {
  for (const code of ['ArrowUp', 'KeyZ', 'KeyW']) {
    key(code)
    assert.equal(controls.read().z, -1)
    up(code)
  }
  for (const code of ['KeyQ', 'KeyA', 'ArrowLeft']) {
    key(code)
    assert.equal(controls.read().x, -1)
    up(code)
  }
  key('ShiftRight')
  key('KeyS')
  key('KeyD')
  const s = controls.read()
  assert.ok(s.sprint && s.x > 0 && s.z > 0)
  assert.ok(Math.abs(Math.hypot(s.x, s.z) - 1) < 1e-6)
  assert.equal(s.navX, 0)
  assert.equal(s.navY, 0)
  emit(window, 'blur')
  assert.equal(controls.read().x, 0)
  assert.equal(controls.read().sprint, false)
})

test('tir, passe, changement et Échap sont des impulsions sans répétition', () => {
  for (const [code, action] of [['KeyJ', 'pass'], ['KeyK', 'shoot'], ['Space', 'shoot'], ['KeyL', 'swap'], ['Escape', 'pause']]) {
    key(code)
    const first = controls.read()
    assert.equal(first[action], true)
    assert.equal(first.back, false)
    assert.equal(first.confirm, false)
    key(code, { repeat: true })
    key(code)
    assert.equal(controls.read()[action], false)
    up(code)
    key(code)
    up(code)
    assert.equal(controls.read()[action], true)
  }
  key('KeyJ', { metaKey: true })
  assert.equal(controls.read().pass, false)
})

test('DualSense et Xbox, boutons standard, gâchette et déconnexion', () => {
  for (const [name, label] of [['DualSense Wireless Controller', 'ps'], ['Xbox Wireless Controller', 'xbox']]) {
    const pad = gamepad(name, 1)
    pads = [null, pad]
    pad.axes[0] = 0.12
    assert.equal(controls.read().x, 0)
    assert.equal(controls.pad, label)
    pad.axes[0] = -1
    for (const id of [0, 1, 4, 9]) pad.buttons[id].pressed = true
    pad.buttons[7].value = 0.46
    const state = controls.read()
    assert.ok(state.pass && state.confirm && state.shoot && state.back && state.pause && state.swap && state.sprint)
    assert.equal(state.x, -1)
    assert.equal(state.navX, -1)
    controls.clear()
    const next = controls.read()
    assert.ok(!next.pass && !next.confirm && !next.shoot && !next.back && !next.pause && !next.swap && next.sprint)
    assert.equal(next.navX, 0)
    pad.connected = false
    assert.equal(controls.read().sprint, false)
    assert.equal(controls.pad, null)
  }
})

test('duel · J1 au clavier, J2 sur la seule manette, y compris après changement de port',()=>{
  const pad=gamepad('DualSense',3,18)
  pads=[null,null,null,pad]
  const partner=controls.share()
  assert.deepEqual([controls.pad,partner.pad],[null,'ps'])
  key('ArrowLeft');key('KeyK');key('ShiftRight')
  let a=controls.read(),b=partner.read()
  assert.ok(a.x===-1&&a.shoot&&a.shootHeld&&a.sprint&&!a.aimPad)
  assert.ok(!b.x&&!b.shoot&&!b.shootHeld&&!b.sprint)
  assert.equal(partner.keyboardActive,false)
  assert.equal(partner.keyOnScreen('ArrowLeft'),false)
  pad.axes=[1,0,0,-1]
  pad.buttons[0].pressed=true
  a=controls.read();b=partner.read()
  assert.ok(a.x===-1&&!a.pass&&!a.confirm&&a.shootHeld)
  assert.ok(b.x===1&&b.pass&&b.confirm&&b.aimPad.down&&b.aimPad.rz===-1)
  pads=[]
  a=controls.read();b=partner.read()
  assert.ok(controls.lostPad&&a.x===-1&&!b.x&&!b.aimPad)
  const replacement=gamepad('Xbox',0)
  replacement.buttons[9].pressed=true
  pads=[replacement]
  a=controls.read();b=partner.read()
  assert.deepEqual([controls.physicalPad,partner.physicalPad],[undefined,replacement])
  assert.ok(!a.pause&&!b.pause&&!controls.lostPad)
  partner.dispose()
  controls.unshare()
})

test('duel · les touches de chaque joueur ne changent que ses propres indications',()=>{
  pads=[gamepad('DualSense',0),gamepad('Xbox',1)]
  const partner=controls.share()
  for(const [i,keys] of [['ArrowRight','ShiftRight','KeyC','KeyE','KeyJ'],['KeyZ','ShiftLeft','KeyX','KeyY','KeyF']].entries()){
    for(const code of keys){
      key(code);controls.read();partner.read()
      assert.deepEqual([controls.keyboardActive,partner.keyboardActive],[i===0,i===1],code)
      assert.deepEqual([controls.keyOnScreen(code),partner.keyOnScreen(code)],[i===0,i===1],code)
      up(code)
      pads[i].buttons[0].pressed=true
      controls.read();partner.read()
      assert.ok(!controls.keyboardActive&&!partner.keyboardActive)
      pads[i].buttons[0].pressed=false
      controls.read();partner.read()
    }
  }
  partner.dispose()
  controls.unshare()
})

test('duel · DualShock 4, DualSense, Xbox One et duos mixtes gardent leurs commandes simultanées',()=>{
  const ps='DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'
  const xbox='Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)'
  const ds4='Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)'
  const one='Xbox One Wireless Controller'
  for(const [first,second] of [[ps,ps],[xbox,xbox],[ps,xbox],[xbox,ps],[ds4,ds4],[one,one],[ds4,one],[one,ds4],[ps,ds4],[ds4,xbox],[one,ps]]){
    const playstation=id=>id===ps||id===ds4
    const a=gamepad(first,1,playstation(first)?18:17),b=gamepad(second,3,playstation(second)?18:17)
    pads=[b,null,{...gamepad('Volant'),mapping:''},a]
    const partner=controls.share()
    assert.deepEqual([controls.pad,partner.pad],[playstation(first)?'ps':'xbox',playstation(second)?'ps':'xbox'])
    a.axes=[1,0,0,-.8]
    b.axes=[-1,0,.9,0]
    a.buttons[0].pressed=a.buttons[12].pressed=b.buttons[1].pressed=true
    b.buttons[7].value=.6
    const one=controls.read()
    pads=[] // Même échantillon pour J2, jusqu’à l’image suivante.
    const two=partner.read()
    assert.deepEqual([one.x,one.z,one.aimPad.x,one.aimPad.z,one.aimPad.rz],[0,-1,0,-1,-.8])
    assert.deepEqual([two.x,two.z,two.aimPad.rx],[-1,0,.9])
    assert.ok(one.pass&&!one.shoot&&!one.sprint&&two.shoot&&!two.pass&&two.sprint)
    pads=[null,a,null,b]
    assert.equal(controls.read().pass,false)
    assert.equal(partner.read().shoot,false)
    partner.dispose()
    controls.unshare()
  }
})

test('duel · déconnexion, reconnexion sur un autre port et retour au solo',()=>{
  const a=gamepad('DualSense',1,18),b=gamepad('DualSense',2,18)
  pads=[null,a,b]
  const partner=controls.share()
  const check=(first,second,lost)=>{
    const one=controls.read(),two=partner.read()
    assert.equal(controls.physicalPad,first)
    assert.equal(partner.physicalPad,second)
    assert.equal(controls.lostPad,lost)
    assert.ok(!one.confirm&&!two.confirm&&!one.pause&&!two.pause)
  }
  const spare=gamepad('Xbox',3)
  pads.push(spare)
  check(a,b,false)
  pads.pop()
  check(a,b,false)
  b.connected=false
  check(a,undefined,true)
  check(a,undefined,false)
  const replacement=gamepad('DualSense',0,18)
  replacement.buttons[0].pressed=replacement.buttons[9].pressed=true
  pads=[replacement,a]
  check(a,replacement,false)
  pads=[replacement]
  check(undefined,replacement,true)
  pads=[replacement,null,null,spare]
  check(spare,replacement,false)
  pads=[]
  check(undefined,undefined,true)
  pads=[null,null,null,spare]
  check(spare,undefined,false)
  partner.dispose()
  controls.unshare()
  assert.equal(controls.physicalPad,spare)
  key('KeyW')
  assert.equal(controls.read().z,-1)
})

test('croix directionnelle et stick, un déplacement par impulsion de menu', () => {
  const pad = gamepad('Wireless Controller')
  pads = [pad]
  pad.buttons[12].pressed = true
  assert.equal(controls.read().navY, -1)
  assert.equal(controls.read().navY, 0)
  pad.buttons[12].pressed = false
  pad.axes = [0, 0]
  controls.read()
  pad.axes = [0.86, 0.8]
  assert.equal(controls.read().navX, 1)
  pad.axes = [0.8, 0.86]
  assert.equal(controls.read().navY, 0)
  pad.axes = [0, 1]
  assert.equal(controls.read().navY, 1)
  pad.axes = [0, -1]
  assert.equal(controls.read().navY, -1)
})

test('aucune manette active ou permission refusée, le clavier reste utilisable', () => {
  pads = [gamepad('Xbox'), gamepad('DualSense', 1)]
  pads[1].buttons[0].pressed = true
  assert.equal(controls.read().pass, true)
  assert.equal(controls.pad, 'ps')
  navigator.getGamepads = () => { throw new DOMException('blocked', 'SecurityError') }
  key('KeyJ')
  assert.equal(controls.read().pass, true)
  assert.equal(controls.pad, null)
})

test('trois contacts indépendants, annulation et perte de capture du stick', () => {
  pointer(stick, 11, 100, 50)
  pointer(actions.sprint, 12)
  pointer(actions.pass, 13)
  const s = controls.read()
  assert.ok(s.sprint && s.pass && s.x === 1 && s.z === 0)
  assert.equal(nub.style.translate, '35px 0px')
  emit(window, 'pointerup', { pointerId: 13 })
  emit(window, 'pointermove', { pointerId: 11, clientX: 50, clientY: 0 })
  assert.equal(controls.read().z, -1)
  assert.ok(controls.read().sprint && !controls.read().pass)
  emit(window, 'pointercancel', { pointerId: 12 })
  emit(stick, 'lostpointercapture', { pointerId: 11 })
  assert.equal(nub.style.translate, '0px 0px')
  assert.ok(!controls.read().sprint && !stick.classList.has('pressed'))
})

test('onglet masqué, le lecteur libère toutes les touches et tous les contacts', () => {
  pointer(actions.shoot, 3)
  pointer(actions.swap, 4)
  pointer(actions.sprint, 5)
  key('ArrowRight')
  document.hidden = true
  emit(document, 'visibilitychange')
  const state = controls.read()
  assert.ok(!state.swap && !state.shoot && !state.sprint && state.x === 0)
  assert.ok(!actions.shoot.captures.size && !actions.sprint.classList.size)
})

import {Charge} from '../src/charge.ts'
import {Match} from '../src/match.ts'
for (const source of ['clavier','DualSense','Xbox','tactile']){
  test('frappe chargée unique au maintien, '+source,()=>{
    const power=new Charge(),game=new Match()
    if(source==='clavier')key('KeyK')
    else if(source==='tactile')pointer(actions.shoot,4)
    else {
      pads=[gamepad(source)]
      pads[0].buttons[1].pressed=true
    }
    const events=[]
    for(let j=0;j<70;j++){
      const input=power.apply(game,controls.read(),1/60)
      if(input.shoot)events.push([j,input.boost])
      game.update(1/60,input)
    }
    assert.deepEqual(events,[[34,true]])
    assert.ok(game.boostCooldown>11)
  })
}
test('tir bref au relâchement, perte de ballon et tacle immédiat',()=>{
  const power=new Charge(),game=new Match()
  const read=()=>power.apply(game,controls.read(),1/60)
  key('KeyK')
  assert.equal(read().shoot,false)
  up('KeyK')
  assert.equal(read().shoot,true)
  key('Space')
  read()
  game.owner=4
  assert.equal(read().shoot,false)
  assert.equal(power.value,0)
  up('Space')
  key('Space')
  assert.equal(read().shoot,true)
})

test('la manette détectée dans un onglet en arrière-plan ne le pilote pas',()=>{
  let focus=false
  document.hasFocus=()=>focus
  const pad=gamepad('DualSense Wireless Controller')
  pads=[pad]
  pad.axes=[1,1]
  pad.buttons[0].pressed=pad.buttons[1].pressed=true
  const s=controls.read()
  assert.equal(controls.pad,'ps')
  assert.ok(!s.x&&!s.z&&!s.pass&&!s.shootHeld&&!s.confirm&&!s.back)
  focus=true
  const next=controls.read()
  assert.deepEqual([next.shoot,next.pass,next.shootHeld],[false,false,true])
})

test('profondeur, lob, vue et heure répondent une seule fois par appui', () => {
  for (const [code, action] of [['KeyU', 'lob'],['KeyI', 'through'],['KeyV', 'camera'],['KeyN', 'timeOfDay']]) {
    key(code)
    assert.equal(controls.read()[action], true)
    assert.equal(controls.read()[action], false)
    up(code)
  }
  for (const [name, light] of [['DualSense', 17], ['Xbox', 8]]) {
    const pad=gamepad(name, 0, 18)
    pads=[pad]
    controls.read()
    for (const [index,action] of [[2,'lob'],[3,'through'],[5,'camera'],[light,'timeOfDay']]) {
      pad.buttons[index].pressed=true
      const state=controls.read()
      assert.ok(state[action] && !state.pass && !state.confirm && !state.shoot)
      if(action==='timeOfDay')assert.ok(!state.keeper&&!state.camera&&!state.pause)
      assert.equal(controls.read()[action],false)
      pad.buttons[index].pressed=false
      controls.read()
    }
  }
  pointer(stick, 10, 96, 50)
  for (const action of ['through', 'lob']) {
    pointer(actions[action],11)
    const state=controls.read()
    assert.ok(state[action] && !state.pass && state.x > 0.94)
    emit(window,'pointerup',{pointerId:11})
    assert.equal(controls.read()[action],false)
  }
})

test('L3 reste libre, R3 garde sa fonction de gardien', () => {
  for (const name of ['DualSense', 'Xbox', 'Generic Gamepad']) {
    const pad=gamepad(name)
    pads=[pad]
    const idle=controls.read()
    pad.buttons[10].pressed=true
    assert.deepEqual(controls.read(),idle)
    pad.buttons[10].pressed=false
    pad.buttons[11].pressed=true
    assert.deepEqual(controls.read(),{...idle,keeper:true})
    assert.deepEqual(controls.read(),idle)
  }
})

test('Échauffement · L3 ou LS relance une recherche sur le premier appui uniquement', () => {
  for (const name of ['DualSense', 'Xbox']) {
    const pad=gamepad(name)
    pads=[pad]
    const warmup={warmup:true,owner:-1,active:0}
    controls.read(warmup)
    pad.buttons[10].pressed=true
    assert.equal(controls.read(warmup).retrySearch,true)
    assert.equal(controls.read(warmup).retrySearch,false)
    pad.buttons[10].pressed=false
    controls.read(warmup)
    pad.buttons[10].pressed=true
    assert.equal(controls.read({ ...warmup, warmup:false }).retrySearch,false)
  }
})

test('Éclairage · seul un clic du pavé tactile ou du bouton Affichage est reconnu', () => {
  for (const [name, count, light] of [
    ['Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',18,17],
    ['DualSense Wireless Controller',17,null],
    ['DUALSHOCK 4 Wireless Controller',18,17],
    ['PS4 Controller',18,17],
    ['Dual Shock 4',17,null],
    ['Xbox One Controller',17,8],
    ['Xbox Wireless Controller',17,8],
    ['XInput STANDARD GAMEPAD',18,8],
    ['Generic Gamepad',18,null],
    ['Wireless Controller',18,null],
  ]) {
    const pad=gamepad(name,0,count)
    pads=[pad]
    const idle=controls.read()
    for (const index of [8,17]) {
      const button=pad.buttons[index]
      if (!button) continue
      button.touched=true
      assert.deepEqual(controls.read(),idle)
      button.pressed=true
      assert.deepEqual(controls.read(),{...idle,timeOfDay:index===light},name)
      controls.clear()
      assert.deepEqual(controls.read(),idle)
      button.pressed=false
      assert.deepEqual(controls.read(),idle)
    }
  }
})

test('une passe interrompt le tir en charge sans laisser de frappe en attente',()=>{
  for(const action of ['pass','through','lob']){
    const power=new Charge(), m=new Match()
    const held={x:0,z:0,shoot:true,shootHeld:true,pass:false,swap:false,sprint:false}
    const cmd=power.apply(m,held,.08)
    assert.ok(power.value>0 && !cmd.shoot)
    const next=power.apply(m,{...held,shoot:false,[action]:true},.08)
    assert.ok(next[action] && !next.shoot && !next.boost && !power.value)
    const release=power.apply(m,{...held,shoot:false,shootHeld:false},.08)
    assert.ok(!release.shoot)
  }
})

test('les indications suivent le clavier puis la manette sans débrancher celle-ci',()=>{
  const pad=gamepad('DualSense')
  pads=[pad]
  controls.read()
  key('KeyC');key('KeyJ')
  const call=controls.read()
  assert.ok(call.callRun&&call.pass&&controls.keyboardActive)
  up('KeyC');up('KeyJ')
  controls.read()
  assert.equal(controls.pad,'ps')
  assert.equal(controls.keyboardActive,true)
  pad.buttons[0].pressed=true
  assert.equal(controls.read().pass,true)
  assert.equal(controls.keyboardActive,false)
})

test('Entraînement · une direction et des boutons tenus à la validation ne lancent pas le prochain exercice',()=>{
  for(const id of ['DualSense','Xbox']){
    const pad=gamepad(id)
    pads=[pad]
    pad.axes[0]=1
    pad.buttons[0].pressed=pad.buttons[6].pressed=true
    controls.clear(true)
    for(let i=0;i<300;i++){
      const frame=controls.read()
      assert.equal(frame.x,0)
      assert.equal(frame.pass,false)
      assert.equal(frame.watchDemo,false)
    }
    pad.axes[0]=0
    pad.buttons[0].pressed=pad.buttons[6].pressed=false
    controls.read()
    pad.axes[0]=-1
    pad.buttons[6].pressed=true
    const entered=controls.read()
    assert.equal(entered.x,-1)
    assert.equal(entered.watchDemo,true)
    assert.equal(controls.read().watchDemo,false)
    controls.clear()
    assert.equal(controls.read().x,-1)
  }
})

test('Mi-temps • chaque direction suit la caméra, menus et penalties gardent leurs axes',()=>{
  const m={owner:-1,secondHalf:false}
  key('ArrowRight')
  assert.equal(controls.read(m).x,1)
  m.secondHalf=true
  assert.equal(controls.read(m).x,-1)
  up('ArrowRight')
  pads=[gamepad('DualSense')]
  pads[0].axes[1]=-1
  const moved=controls.read(m)
  assert.equal(moved.z,1)
  assert.equal(moved.navY,-1)
  m.shootout=true
  assert.equal(controls.read(m).z,-1)
  m.shootout=false;m.penaltyActive=true
  assert.equal(controls.read(m).z,-1)
})
