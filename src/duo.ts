import './duo.css'
import QR from 'qrcode'
import { Approach } from './approach'
import { Charge } from './charge'
import { Controls, pads, padLabel, type ControlsState } from './controls'
import { buttonIcon, glyph, touchLabels, type Action, type Device } from './glyphs.ts'
import { bi, onLanguageChange } from './i18n.ts'
import type {PenaltyDesk} from './shootout/desk'
import {orderChange} from './shootout/link'
import type { Match, Side } from './match'
import { DirectLink, type Route } from './duoLink'
import { RelayLink } from './relayLink.ts'
import { enterSalon, findOpponent, openSalon, readSalon, salonURL } from './online.ts'
import { InvitationSession, InvitationError, blocked, codeFormat, failure, inviteURL, needInternet, readInvite, unavailable, unknownCode } from './invitation'
import { squads } from './squads'
import { badge } from './badges'
import { Room } from './duoRoom'
import { mountDuoHome } from './ui/duoHome'
import { WarmupBar } from './ui/warmupBar'
import type { Setup } from './duoProtocol'
import type { Ranked } from './career/online'
import { measure } from './audience'

type Hooks={
  choices:()=>Pick<Setup,'rule'|'rules'|'level'|'fixture'>
  chooseLocal:(done:(confirmed:boolean)=>void)=>void
  start:(settings:Setup)=>Match
  warmup:(settings:Setup)=>void
  endWarmup:(cpu:boolean)=>void
  device:()=>Device
  pause:(stop:boolean)=>void
  finish:(message:string)=>void
}
type Detector={detect:(v:HTMLVideoElement)=>Promise<{rawValue:string}[]>}
const el=(id:string)=>document.getElementById(id)!
const permitted=()=>innerWidth>=900&&innerHeight>=520
const twoPlayers=()=>bi('Deux joueurs','Two players')
const versus=()=>bi('Face à face','Head-to-head')
const createGame=()=>bi('Créer une partie','Create game')
const joinGame=()=>bi('Rejoindre','Join')
const salonTitle=()=>bi('Salon privé','Private room')
const salonJoin=()=>bi('Rejoindre un salon','Join a room')
const wifiHint=()=>bi('Ouvrez le jeu sur les deux appareils, sur le même Wi-Fi.','Open the game on both devices using the same Wi-Fi network.')
const searching=()=>bi('Recherche sur ton Wi-Fi…','Searching your Wi-Fi network…')
const onlineHint=()=>bi('Échauffe-toi avec ton équipe pendant la recherche.','Warm up with your team while we find an opponent.')
const gameOf=(name:string)=>bi('Partie de '+name,name+'’s game')
const keys=(...ids:string[])=>ids.map(code=>buttonIcon('keyboard',code)).join(' ')
type Caption=()=>string
type Way='local'|'wifi'|'online'
const actions=['through','lob','swap','sprint','pass','shoot','gesture','team'] as const
const menu=`
<div class="duoTop"><span></span><button id="duoCancel"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
<h2 id="duoTitle"></h2>
<div id="duoSelect">
  <div class="duoTabs">
    <button id="duoWifi" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8q10-9 20 0M5 12q7-6 14 0M8 16q4-3 8 0"/><circle cx="12" cy="20" r="1"/></svg><span></span></button>
    <button id="duoOnline" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2c-5 4-5 16 0 20 5-4 5-16 0-20Z"/></svg><span></span></button>
    <button id="duoLocal" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/></svg><span></span></button>
  </div>
  <section id="duoShared" hidden>
    <div class="duoTable"></div>
    <p id="duoPads" role="status"></p>
    <svg class="duoPadHint" aria-hidden="true"><use href="#pad"/></svg>
    <p id="duoScreen"></p>
    <button class="duoLaunch" id="duoGo" aria-haspopup="dialog" aria-controls="pgFixture"></button>
  </section>
  <section id="duoLan">
    <p id="duoHint"></p>
    <button id="duoOffer" class="duoLaunch"></button>
    <button id="duoJoin"></button>
  </section>
  <section id="duoNet" hidden>
    <p id="duoNetHint"></p>
    <button id="duoFind" class="duoLaunch"></button>
    <div class="duoSalon">
      <p id="duoSalonHint"></p>
      <button id="duoSalonNew"></button>
      <button id="duoSalonJoin"></button>
    </div>
  </section>
</div>
<section id="duoCodes" hidden>
  <div id="duoInvite" hidden>
    <strong id="duoCode"></strong>
    <canvas id="duoQR"></canvas>
    <p id="duoExplain"></p>
    <a id="duoWhatsApp" target="_blank" rel="noopener"></a>
  </div>
  <form id="duoEnter" hidden>
    <p id="duoNearby"></p>
    <div id="duoRooms"></div>
    <label for="duoText"></label>
    <div class="duoTabs">
      <input id="duoText" maxlength="6" autocomplete="off" spellcheck="false" autocapitalize="characters">
      <button id="duoSubmit" type="submit"></button>
    </div>
    <p id="duoCameraHint"></p>
    <button type="button" id="duoScan"></button>
    <video id="duoVideo" muted playsinline hidden></video>
  </form>
</section>
<section id="duoTeams" hidden>
  <p id="duoSide"></p>
  <div id="duoClubs"></div>
</section>
<p id="duoMessage" role="status"></p>`

export class Duo {
  private main:Controls
  private second?:Controls
  private keys?:ControlsState
  private power=new Charge()
  private approach=new Approach()
  private hooks:Hooks
  private dialog=document.createElement('dialog')
  private room?:Room
  private session?:InvitationSession
  private stream?:MediaStream
  private warmup:WarmupBar
  private way:Way='wifi'
  private active?:Setup
  private local=false
  private timer=0
  private joining=0
  private badge=document.createElement('aside')
  private status=document.createElement('aside')
  private guard=false
  private lastRead=0
  private screenPads=0
  private watchFirstPad=false
  private disconnected=false
  private captions=new WeakMap<Element,Caption>()
  private playing?:{game:Match,names:string[]}
  // Le formulaire de code sert au Wi-Fi et aux salons privés.
  private salonForm=false
  constructor(main:Controls,hooks:Hooks){
    this.main=main;this.hooks=hooks
    const button=document.createElement('button')
    button.id='duo'
    mountDuoHome(button);button.onclick=()=>this.open()
    this.warmup=new WarmupBar(hooks.device,()=>this.exitSearch(false),()=>this.exitSearch(true),()=>this.online())
    this.dialog.id='duoDesk';this.dialog.setAttribute('aria-labelledby','duoTitle')
    this.dialog.innerHTML=menu
    this.badge.id='duoBadge';this.badge.hidden=true
    this.status.id='duoStatus';this.status.hidden=true;this.status.setAttribute('role','status')
    document.body.append(this.dialog,this.status)
    const pad=document.createElement('div')
    pad.id='duoTouch'
    pad.innerHTML='<div id="duoStick"><div id="duoNub"></div></div><div class="duoActions">'+
      actions.map(a=>'<button data-second="'+a+'"></button>').join('')+'</div>'
    el('hud').append(this.badge,pad)
    this.caption(el('duoTitle'),twoPlayers)
    this.caption(el('duoNearby'),searching)
    this.translate()
    onLanguageChange(()=>this.translate())
    this.dialog.addEventListener('keydown',e=>{
      if(e.key==='Escape'){
        e.preventDefault();e.stopPropagation()
        if(!e.repeat)this.cancel()
        return
      }
      if(e.target instanceof HTMLInputElement||!e.key.startsWith('Arrow'))return
      e.preventDefault()
      const items=[...this.dialog.querySelectorAll<HTMLButtonElement>('button:not([disabled])')].filter(b=>b.offsetWidth>0)
      const n=items.indexOf(document.activeElement as HTMLButtonElement)
      items[(n+items.length+(/Down|Right/.test(e.key)?1:-1))%items.length]?.focus()
    })
    this.dialog.oncancel=e=>{e.preventDefault();this.cancel()}
    el('duoCancel').onclick=()=>this.cancel()
    el('duoLocal').onclick=()=>this.tabs('local')
    el('duoWifi').onclick=()=>this.tabs('wifi')
    el('duoOnline').onclick=()=>this.tabs('online')
    el('duoFind').onclick=()=>this.online()
    el('duoSalonNew').onclick=()=>this.salon()
    el('duoSalonJoin').onclick=()=>this.salonEntry()
    el('duoGo').onclick=()=>this.chooseLocal()
    el('duoOffer').onclick=()=>this.connect('host')
    el('duoJoin').onclick=()=>this.discover()
    const field=el('duoText') as HTMLInputElement
    field.oninput=()=>{field.value=field.value.toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,6)}
    el('duoEnter').onsubmit=e=>{
      e.preventDefault()
      if(!codeFormat.test(field.value)){this.message(()=>unknownCode);return}
      if(this.salonForm)this.enter(field.value)
      else this.connect('guest',field.value)
    }
    el('duoScan').onclick=()=>this.scan()
    el('duoScan').hidden=!('BarcodeDetector' in window)||!navigator.mediaDevices?.getUserMedia
    for(const state of ['online','offline'])window.addEventListener(state,()=>{
      if(this.dialog.open&&el('duoShared').hidden)this.tabs(this.way)
    })
    document.addEventListener('visibilitychange',()=>this.room?.visible(!document.hidden))
    window.addEventListener('pagehide',()=>this.leave())
    window.addEventListener('resize',()=>this.touchPads())
  }
  // Le QR, les champs, la caméra et les écouteurs restent en place pendant la traduction.
  private caption(node:Element,read:Caption){
    this.captions.set(node,read)
    node.setAttribute('data-duo-caption','')
    node.textContent=read()
  }
  private translate(){
    const button=el('duo')
    button.title=twoPlayers()
    button.setAttribute('aria-label',button.title)
    button.querySelector('span')!.textContent=button.title
    this.dialog.querySelector('.duoTop span')!.textContent='Petit Poto \u00a0 ★ \u00a0 '+versus()
    el('duoCancel').setAttribute('aria-label',bi('Fermer','Close'))
    el('duoLocal').querySelector('span')!.textContent=bi('Sur cet appareil','On this device')
    el('duoWifi').querySelector('span')!.textContent=bi('Même Wi-Fi','Same Wi-Fi')
    el('duoOnline').querySelector('span')!.textContent=bi('En ligne','Online')
    el('duoFind').textContent=bi('Trouver un adversaire','Find an opponent')
    el('duoSalonHint').textContent=bi('Ou joue avec un ami, où qu’il soit : ouvre un salon privé et envoie-lui le code. Vous pouvez enchaîner les matchs pendant trois heures.','Or play a friend anywhere: open a private room and send them the code. Play as many matches as you like for three hours.')
    el('duoSalonNew').textContent=bi('Ouvrir un salon privé','Open a private room')
    el('duoSalonJoin').textContent=bi('Rejoindre un salon','Join a room')
    const choose=bi('Choisir les équipes et le terrain','Choose teams and pitch')
    el('duoGo').setAttribute('aria-label',choose)
    el('duoGo').textContent=choose+' \u00a0 →'
    el('duoHint').textContent=(el('duoOffer') as HTMLButtonElement).disabled?needInternet:wifiHint()
    el('duoNetHint').textContent=(el('duoFind') as HTMLButtonElement).disabled?needInternet:onlineHint()
    el('duoOffer').textContent=createGame()
    el('duoJoin').textContent=el('duoSubmit').textContent=joinGame()
    el('duoQR').setAttribute('aria-label',bi('Invitation à scanner avec l’appareil photo','Scan this invitation with your camera'))
    el('duoEnter').querySelector('label')!.textContent=bi('Code de la partie','Game code')
    el('duoText').setAttribute('placeholder',bi('6 caractères','6 characters'))
    el('duoCameraHint').textContent=bi('Tu peux aussi scanner le QR avec l’appareil photo de ton téléphone.','You can also scan the QR code with your phone’s camera.')
    el('duoScan').textContent=bi('Scanner le QR','Scan QR code')
    for(const node of document.querySelectorAll('[data-duo-caption]')){
      const read=this.captions.get(node)
      if(read)node.textContent=read()
    }
    for(const id of actions)document.querySelector('[data-second='+id+']')!.textContent=touchLabels[id]
    this.touchPads()
    this.scoreLabel()
    if(this.playing)this.hud(this.playing.game,this.playing.names)
  }
  private scoreLabel(){
    document.querySelector('.score sup')!.textContent=this.mode?bi('OR','GOLD'):bi('TOI','YOU')
  }
  get openDialog(){return this.dialog.open}
  get mode(){return this.active?.mode}
  get shared(){return this.local}
  get secondControls(){return this.second}
  get guest(){return !!this.room?.guest}
  get secondSeat(){return !!this.active&&!this.local&&(this.guest!==this.active.flipped)}
  // L'écran partagé suit l'or. À la revanche, J1 pilote le cyan et J2 l'or.
  get primarySeat(){return this.local?!!this.active?.flipped:this.secondSeat}
  passPreview(game:Match,input:ControlsState){
    const aim=this.local&&this.primarySeat&&this.keys?this.keys:input
    return game.passPreview(aim.x,aim.z,this.secondSeat)
  }
  /** Match en face à face sur deux appareils : de quoi envoyer le résultat au classement en ligne. */
  get ranked():Ranked|undefined{
    const room=this.room,setup=this.active
    if(!room||this.local||!setup||setup.mode!=='versus'||!room.session)return undefined
    return {session:room.session,round:room.roundNumber,side:this.secondSeat?1:0,rule:setup.rule,ground:setup.fixture.ground,clubs:[setup.fixture.home,setup.fixture.away]}
  }
  get charge(){return this.power.value}
  get stopped(){return this.disconnected}
  get stepIn(){return this.guest?this.room!.stepIn:undefined}
  get suppressPause(){return this.guard}
  private settings():Setup{
    return {...this.hooks.choices(),mode:'versus',flipped:false}
  }
  afterLoad(){
    const salon=readSalon(location.href)
    if(salon){
      history.replaceState(null,'',location.pathname)
      this.open(true)
      this.tabs('online')
      this.enter(salon)
      return
    }
    const code=readInvite(location.href)
    if(!code)return
    history.replaceState(null,'',location.pathname)
    this.open(true)
    this.connect('guest',code)
  }
  private chooseLocal(){
    if(this.preventTouch())return
    this.dialog.close()
    this.main.clear()
    this.hooks.chooseLocal(confirmed=>{
      if(!confirmed||this.preventTouch()){
        this.main.clear()
        this.dialog.showModal()
        this.tabs('local')
        el((el('duoGo') as HTMLButtonElement).disabled?'duoLocal':'duoGo').focus()
        return
      }
      // L’affiche est validée. Répartir les manettes présentes à cet instant,
      // sans transmettre la pression de validation au coup d’envoi.
      this.local=true
      this.second=this.main.share()
      this.play(this.settings())
    })
  }
  /** Raccourci du profil : ouvre Deux joueurs directement sur l'onglet En ligne. */
  openOnline(){
    this.open(true)
    this.tabs('online')
    this.dialog.querySelector<HTMLButtonElement>('#duoSalonNew:not([disabled]), #duoFind:not([disabled])')?.focus()
  }
  private open(fromInvite=false){
    this.dialog.showModal()
    this.resetPanel(!fromInvite&&pads().length?'local':'wifi')
    this.watchFirstPad=!fromInvite&&this.way==='wifi'
    this.dialog.querySelector<HTMLButtonElement>('.duoTabs [aria-pressed=true]')?.focus()
  }
  private resetPanel(way:Way){
    this.stopPairing()
    this.room?.close()
    this.room=undefined
    this.caption(el('duoTitle'),twoPlayers)
    el('duoSelect').hidden=false
    el('duoTeams').hidden=el('duoCodes').hidden=true
    this.tabs(way)
    this.message()
    this.touchPads()
  }
  private tabs(way:Way){
    this.watchFirstPad=false
    this.way=way
    el('duoShared').hidden=way!=='local'
    el('duoLan').hidden=way!=='wifi'
    el('duoNet').hidden=way!=='online'
    this.message()
    const online=navigator.onLine&&location.protocol!=='file:'&&!('__pg' in window)
    el('duoHint').textContent=online?wifiHint():needInternet
    el('duoNetHint').textContent=online?onlineHint():needInternet
    for(const id of ['duoOffer','duoJoin','duoFind','duoSalonNew','duoSalonJoin'])(el(id) as HTMLButtonElement).disabled=!online
    el('duoLocal').setAttribute('aria-pressed',String(way==='local'))
    el('duoWifi').setAttribute('aria-pressed',String(way==='wifi'))
    el('duoOnline').setAttribute('aria-pressed',String(way==='online'))
    this.touchPads()
  }
  private preventTouch(){
    return navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches&&!permitted()&&pads().length===0
  }
  private showBindings(list:Gamepad[]){
    const table=this.dialog.querySelector<HTMLElement>('.duoTable')!
    const devices=list.slice(0,2).map(p=>padLabel(p.id))
    const key=document.documentElement.lang+'/'+devices.join('/')
    if(table.dataset.devices===key)return
    table.dataset.devices=key
    // À une manette, seule la colonne de J2 remplace le clavier.
    const first=devices.length===2?devices[0]:undefined,second=devices.at(-1)
    const row=(label:string,a:string,b:string,...moves:Action[])=>{
      const cell=(keys:string,device?:Device)=>device?moves.map(action=>glyph(device,action)).join(' '):keys
      return `<span>${label}</span><b>${cell(a,first)}</b><b>${cell(b,second)}</b>`
    }
    table.innerHTML=`
      <span></span><b class="one">${bi('J1 · Or','P1 · Gold')}</b><b class="two">${bi('J2 · Cyan','P2 · Cyan')}</b>
      ${row(bi('Déplacement','Move'),keys('arrows'),keys(bi('ZQSD','WASD'))+' / '+keys(bi('WASD','ZQSD')),'move')}
      ${row(bi('Passe / Tir / Changer','Pass / Shoot / Switch'),keys('J','K','L'),keys('F','G','H'),'pass','shoot','swap')}
      ${row('Lob / '+touchLabels.through,keys('U','I'),keys('R','T'),'lob','through')}
      ${row('Sprint',keys('ShiftRight')+' '+bi('droite','right'),keys('ShiftLeft')+' '+bi('gauche','left'),'sprint')}`
  }
  private touchPads(count?:number){
    const list=count===undefined?pads():[]
    const n=count??list.length
    if(this.dialog.open){
      this.showBindings(list)
      const binding=n>=2?bi('Deux manettes prêtes. La première joue en or.','Two controllers ready. The first controls Gold.'):n===1?
        bi('Manette connectée pour J2. J1 garde le clavier ou le tactile.','Controller connected for P2. P1 uses the keyboard or touch controls.'):
        bi('Appuie sur un bouton de chaque manette pour la connecter.','Press a button on each controller to connect it.')
      if(el('duoPads').textContent!==binding)el('duoPads').textContent=binding
      el('duoScreen').textContent=navigator.maxTouchPoints?
        permitted()?bi('Sur tablette, active la main du menu pour afficher les deux sticks.','On a tablet, tap the hand icon in the menu to show both sticks.'):
        bi('Écran trop petit pour deux sticks. Utilise le Wi-Fi ou connecte une manette.','Screen too small for two sticks. Use Wi-Fi or connect a controller.'):''
      ;(el('duoGo') as HTMLButtonElement).disabled=this.preventTouch()
    }
    document.body.classList.toggle('twoSticks',this.local&&permitted()&&n===0)
    this.screenPads=n
  }
  private closeCamera(){
    this.stream?.getTracks().forEach(t=>t.stop())
    this.stream=undefined
    const video=el('duoVideo') as HTMLVideoElement
    video.srcObject=null;video.hidden=true
  }
  private message(read:Caption=()=>''){
    if(this.dialog.open){this.caption(el('duoMessage'),read);return}
    this.caption(this.status,read)
    this.status.hidden=!this.status.textContent
  }
  private stopPairing(){
    this.joining++
    this.closeCamera()
    this.session?.end()
    this.session=undefined
    clearTimeout(this.timer)
  }
  private panel(title:Caption){
    this.stopPairing()
    this.caption(el('duoTitle'),title)
    el('duoSelect').hidden=el('duoTeams').hidden=true
    el('duoCodes').hidden=false
    el('duoEnter').hidden=el('duoInvite').hidden=true
    this.message()
    return this.session=new InvitationSession()
  }
  private discover(){
    const session=this.panel(joinGame)
    this.salonForm=false
    el('duoEnter').classList.remove('salon')
    this.caption(el('duoEnter').querySelector('label')!,()=>bi('Code de la partie','Game code'))
    el('duoEnter').hidden=false
    ;(el('duoText') as HTMLInputElement).value=''
    el('duoRooms').replaceChildren()
    this.caption(el('duoNearby'),searching)
    let previous=''
    const search=async()=>{
      try{
        const {rooms=[]}=await session.request('list')
        if(session.closed)return
        this.caption(el('duoNearby'),()=>rooms.length?bi('Sur ton Wi-Fi','On your Wi-Fi network'):bi('Aucune partie trouvée pour le moment.','No games found yet.'))
        const stamp=rooms.map(r=>r.code).join()
        if(stamp!==previous){
          previous=stamp
          el('duoRooms').replaceChildren(...rooms.map(({club,code})=>{
            const button=document.createElement('button')
            button.type='button'
            const team=squads[club]
            button.innerHTML=badge(team)+'<span></span><b></b>'
            this.caption(button.querySelector('b')!,joinGame)
            this.caption(button.querySelector('span')!,()=>gameOf(team.players[0].name)+' · '+code+' · '+versus())
            button.onclick=()=>this.connect('guest',code)
            return button
          }))
        }
      }catch(e){
        if(session.closed)return
        this.caption(el('duoNearby'),()=>failure(e))
      }
      this.timer=window.setTimeout(search,3000)
    }
    void search()
  }
  private teams(taken?:number){
    this.stopPairing()
    if(this.warmup.active){
      this.endSearch(false)
      this.dialog.showModal()
    }
    el('duoSelect').hidden=el('duoCodes').hidden=true
    el('duoTeams').hidden=false
    this.caption(el('duoTitle'),()=>bi('Ton équipe','Your team'))
    this.caption(el('duoSide'),()=>versus()+(this.guest?bi(' · Joueur 2 · Cyan',' · Player 2 · Cyan'):bi(' · Joueur 1 · Or',' · Player 1 · Gold')))
    const list=el('duoClubs')
    const selected=list.querySelector<HTMLButtonElement>('[aria-pressed=true]')
    if(taken!==undefined&&selected&&Number(selected.value)!==taken)return
    this.message(()=>taken===undefined?'':squads[taken].name+bi(' joue déjà. Choisis une autre équipe.',' is taken. Pick another team.'))
    list.replaceChildren(...squads.map(team=>{
      const button=document.createElement('button')
      button.innerHTML=badge(team)+'<span>'+team.short+'</span>'
      button.title=team.name
      button.value=String(team.id)
      button.disabled=team.id===taken
      button.onclick=()=>{
        button.setAttribute('aria-pressed','true')
        for(const item of list.querySelectorAll('button'))item.disabled=true
        this.message(()=>team.name+bi(' · En attente de ton partenaire…',' · Waiting for the other player…'))
        this.room?.pick(team.id)
      }
      return button
    }))
    list.querySelector<HTMLButtonElement>('button:enabled')?.focus()
  }
  private async connect(role:Route,code=''){
    const host=role==='host'
    const session=this.panel(host?createGame:joinGame)
    const failed=(msg:Caption)=>{
      if(this.session!==session)return
      if(host)this.resetPanel('wifi')
      else{
        this.room?.close()
        this.room=undefined
        this.discover()
      }
      this.message(msg)
    }
    if(!navigator.onLine){failed(()=>needInternet);return}
    if(!window.isSecureContext||!window.RTCPeerConnection){
      failed(()=>bi('Ouvre le site du jeu dans un navigateur à jour.','Open the game website in an up-to-date browser.'));return
    }
    this.message(()=>host?bi('Création de la partie…','Creating game…'):bi('Connexion à la partie…','Joining game…'))
    const setup=host?this.settings():undefined
    const room=this.room=this.newRoom(role,setup,'wifi')
    try{
      const peer=new DirectLink(role,room.receive)
      room.attach(peer)
      if(setup){
        const sdp=await peer.exchange()
        if(session.closed)return
        const code=await session.create(sdp,setup.fixture.home,setup.mode)
        if(session.closed)return
        await QR.toCanvas(el('duoQR') as HTMLCanvasElement,inviteURL(code),{width:360,margin:4})
        if(session.closed)return
        el('duoCode').textContent=code
        // Lien d'invitation à envoyer sur WhatsApp : il ouvre directement la partie
        // (l'invitation reste limitée au même Wi-Fi, comme le code).
        const wa=el('duoWhatsApp') as HTMLAnchorElement
        wa.textContent=bi('Envoyer sur WhatsApp','Send on WhatsApp')
        wa.href='https://wa.me/?text='+encodeURIComponent(bi('On joue à Petit Poto ? Rejoins ma partie (même Wi-Fi, 2 min) : ','Up for Petit Poto? Join my game (same Wi-Fi, 2 min): ')+inviteURL(code))
        const name=squads[setup.fixture.home].players[0].name
        this.caption(el('duoExplain'),()=>gameOf(name)+' · '+
          bi('Sur l’autre appareil, touche Rejoindre ou scanne ce QR. Invitation valable 2 min.','On the other device, tap Join or scan this QR code. The invitation expires in 2 minutes.'))
        el('duoInvite').hidden=false
        this.message()
        const answer=await session.answer()
        if(session.closed)return
        this.message(()=>bi('Connexion à ton partenaire…','Connecting to the other player…'))
        await peer.exchange(answer)
      }else{
        const {sdp}=await session.request('offer',{code})
        if(session.closed)return
        if(!sdp)throw new InvitationError(()=>unavailable)
        const answer=await peer.exchange(sdp)
        if(session.closed)return
        await session.request('answer',{code,sdp:answer})
      }
      if(!session.closed)this.timer=window.setTimeout(()=>failed(()=>blocked),12000)
    }catch(e){failed(()=>failure(e))}
  }
  private newRoom(role:Route,setup:Setup|undefined,way:Way){
    return new Room(role,{
      choose:(_,taken)=>this.teams(taken),
      status:(_,read)=>this.message(read),
      start:setup=>this.play(setup),
      pause:stop=>{
        this.guard=true
        try{this.hooks.pause(stop)}finally{this.guard=false}
      },
      end:(msg,read)=>{
        if(this.warmup.active){this.searchFailed(read);return}
        if(!this.active)this.resetPanel(way)
        else {this.disconnected=true;this.hooks.finish(msg)}
        this.message(read)
      },
    },setup)
  }
  // En ligne : la file /api/quick trouve un inconnu, puis le match passe par
  // le relais en direct. Le premier arrivé devient l'hôte et garde ses réglages.
  private async online(){
    const setup=this.settings()
    this.stopPairing()
    const session=this.session=new InvitationSession()
    const failed=(msg:Caption)=>{
      if(this.session===session)this.searchFailed(msg)
    }
    if(!this.warmup.active){
      this.dialog.close()
      this.warmup.show(setup.rule)
      this.hooks.warmup(setup)
    }
    this.warmup.searching()
    if(!navigator.onLine){failed(()=>needInternet);return}
    if(!window.WebSocket){
      failed(()=>bi('Ouvre le site du jeu dans un navigateur à jour.','Open the game website in an up-to-date browser.'));return
    }
    try{
      const found=await findOpponent(setup.mode,setup.rule,session.signal,()=>{
        if(!session.closed)this.warmup.searching()
      })
      if(session.closed)return
      this.warmup.connecting()
      const room=this.room=this.newRoom(found.role,found.role==='host'?setup:undefined,'online')
      room.attach(new RelayLink(found.relay,room.receive))
      this.timer=window.setTimeout(()=>failed(()=>bi('Ton adversaire ne répond pas.','Your opponent isn’t responding.')),15000)
    }catch(e){
      if(!session.closed)failed(()=>failure(e))
    }
  }
  // Salon privé : le code passe par /api/quick, le match par le relais, comme
  // « Trouver un adversaire », mais entre amis et sans limite de réseau.
  private async salon(){
    const session=this.panel(salonTitle)
    const failed=(msg:Caption)=>{
      if(this.session!==session)return
      this.resetPanel('online')
      this.message(msg)
    }
    if(!navigator.onLine){failed(()=>needInternet);return}
    if(!window.WebSocket){failed(()=>bi('Ouvre le site du jeu dans un navigateur à jour.','Open the game website in an up-to-date browser.'));return}
    this.message(()=>bi('Ouverture du salon…','Opening the room…'))
    const setup=this.settings()
    try{
      const salon=await openSalon(setup.rule,session.signal)
      if(session.closed)return
      await QR.toCanvas(el('duoQR') as HTMLCanvasElement,salonURL(salon.code),{width:360,margin:4})
      if(session.closed)return
      el('duoCode').textContent=salon.code
      const wa=el('duoWhatsApp') as HTMLAnchorElement
      wa.textContent=bi('Envoyer sur WhatsApp','Send on WhatsApp')
      wa.href='https://wa.me/?text='+encodeURIComponent(bi('On joue à Petit Poto ? Rejoins mon salon (code ','Up for Petit Poto? Join my room (code ')+salon.code+') : '+salonURL(salon.code))
      this.caption(el('duoExplain'),()=>bi('Envoie ce code à ton ami, même sur un autre réseau. Il touche En ligne, puis Rejoindre un salon. Le salon reste ouvert trois heures.','Send this code to your friend, even on another network. They tap Online, then Join a room. The room stays open for three hours.'))
      el('duoInvite').hidden=false
      measure({name:'invite'})
      this.message(()=>bi('En attente de ton ami…','Waiting for your friend…'))
      const room=this.room=this.newRoom('host',setup,'online')
      room.attach(new RelayLink(salon.relay,room.receive))
    }catch(e){
      if(!session.closed)failed(()=>failure(e))
    }
  }
  private salonEntry(){
    this.panel(salonJoin)
    this.salonForm=true
    el('duoEnter').classList.add('salon')
    this.caption(el('duoEnter').querySelector('label')!,()=>bi('Code du salon','Room code'))
    el('duoEnter').hidden=false
    ;(el('duoText') as HTMLInputElement).value=''
    el('duoText').focus()
  }
  private async enter(code:string){
    const session=this.panel(salonJoin)
    this.salonForm=true
    el('duoEnter').classList.add('salon')
    const failed=(msg:Caption)=>{
      if(this.session!==session)return
      this.room?.close()
      this.room=undefined
      this.salonEntry()
      this.message(msg)
    }
    if(!navigator.onLine){failed(()=>needInternet);return}
    if(!window.WebSocket){failed(()=>bi('Ouvre le site du jeu dans un navigateur à jour.','Open the game website in an up-to-date browser.'));return}
    this.message(()=>bi('Connexion au salon…','Joining the room…'))
    try{
      const salon=await enterSalon(code,session.signal)
      if(session.closed)return
      if(!salon){failed(()=>bi('Salon introuvable ou fermé. Vérifie le code avec ton ami.','Room not found or closed. Check the code with your friend.'));return}
      // Le créateur qui revient reprend sa place d'hôte avec la règle du salon.
      const setup=salon.role==='host'?{...this.settings(),rule:salon.rule}:undefined
      const room=this.room=this.newRoom(salon.role,setup,'online')
      room.attach(new RelayLink(salon.relay,room.receive))
      if(salon.role==='guest')this.timer=window.setTimeout(()=>failed(()=>bi('Ton ami n’est pas dans le salon pour le moment.','Your friend isn’t in the room right now.')),20000)
      else this.message(()=>bi('En attente de ton ami…','Waiting for your friend…'))
    }catch(e){
      if(!session.closed)failed(()=>failure(e))
    }
  }
  private searchFailed(read:Caption){
    this.stopPairing()
    this.room?.close()
    this.room=undefined
    this.message()
    this.warmup.failed(read)
  }
  private endSearch(cpu:boolean){
    this.warmup.hide()
    this.message()
    this.hooks.endWarmup(cpu)
  }
  private exitSearch(cpu:boolean){
    if(!this.warmup.active)return
    this.stopPairing()
    this.room?.close()
    this.room=undefined
    this.endSearch(cpu)
    if(!cpu){
      this.dialog.showModal()
      this.resetPanel('online')
      el('duoOnline').focus()
    }
  }
  private async scan(){
    const Detector=(window as unknown as {BarcodeDetector?:new(options:{formats:string[]})=>Detector}).BarcodeDetector
    if(!Detector||!navigator.mediaDevices?.getUserMedia){
      this.message(()=>bi('Utilise l’appareil photo du téléphone ou saisis les six caractères.','Use your phone’s camera or enter the six-character code.'));return
    }
    if(this.stream){this.closeCamera();return}
    const generation=++this.joining
    try{
      const scanner=new Detector({formats:['qr_code']})
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
      if(!this.dialog.open||this.joining!==generation){stream.getTracks().forEach(t=>t.stop());return}
      const video=el('duoVideo') as HTMLVideoElement
      this.stream=stream
      video.hidden=false;video.srcObject=stream
      await video.play()
      video.scrollIntoView({block:'nearest'})
      while(this.stream===stream&&this.dialog.open){
        const results=await scanner.detect(video)
        if(this.stream!==stream)return
        const found=results.map(item=>readInvite(item.rawValue)).find(Boolean)
        if(found){await this.connect('guest',found);return}
        await new Promise(resolve=>setTimeout(resolve,160))
      }
    }catch{
      if(this.joining!==generation)return
      this.closeCamera()
      if(this.dialog.open)this.message(()=>bi('Caméra indisponible. Saisis les six caractères.','Camera unavailable. Enter the six-character code.'))
    }
  }
  private play(setup:Setup){
    if(this.warmup.active)this.endSearch(false)
    this.stopPairing()
    this.dialog.close()
    this.disconnected=false
    this.active=setup;this.playing=undefined;this.message()
    this.power.clear();this.second?.clear()
    this.scoreLabel()
    this.badge.hidden=false
    document.body.classList.add('duoPlay')
    this.touchPads()
    return this.hooks.start(setup)
  }
  private cancel(){this.dialog.close();this.leave()}
  leave(){
    if(this.warmup.active)this.endSearch(false)
    if(!this.active&&!this.room&&!this.session&&!this.dialog.open&&!this.local)return
    this.stopPairing()
    this.room?.close()
    this.room=undefined
    this.active=undefined;this.local=false;this.disconnected=false
    this.main.unshare()
    this.playing=undefined
    this.scoreLabel()
    this.second?.dispose();this.second=undefined;this.keys=undefined
    this.power.clear()
    this.badge.hidden=true;this.message()
    document.body.classList.remove('duoPlay','twoSticks')
  }
  restart(flip:boolean){
    if(!this.active)return false
    if(this.room)this.room.restart(flip)
    else {
      if(flip&&this.active.mode==='versus')this.active.flipped=!this.active.flipped
      this.play(this.active)
    }
    return true
  }
  paused(stop:boolean){
    this.power.clear();this.second?.clear()
    if(this.guard)return true
    if(!stop&&this.room&&!this.room.canResume())return false
    this.room?.pause(stop)
    if(!stop)this.message()
    return true
  }
  read(input:ControlsState,match?:Match){
    if(this.dialog.open){
      if(input.back||input.pause){this.cancel();return true}
      // Certains navigateurs attendent un premier bouton pour révéler la
      // manette. Ne déplacer le focus que si le choix initial est intact.
      if(this.watchFirstPad&&document.activeElement!==el('duoWifi'))this.watchFirstPad=false
      if(this.watchFirstPad&&this.main.pad){
        this.tabs('local')
        el('duoLocal').focus()
        return true
      }
      if(this.lastRead++%15===0)this.touchPads()
      if(input.navX||input.navY){
        const items=[...this.dialog.querySelectorAll<HTMLButtonElement>('button:not([disabled])')].filter(el=>el.offsetWidth>0)
        const n=items.indexOf(document.activeElement as HTMLButtonElement)
        items[(n+items.length+(input.navX||input.navY))%items.length]?.focus()
      }else if(input.confirm && document.activeElement instanceof HTMLButtonElement)document.activeElement.click()
      return true
    }
    if(this.warmup.active)return this.warmup.read(input)
    if(this.second){
      this.keys=this.second.read(match,performance.now(),!this.primarySeat)
      const playing=document.body.dataset.view==='play'&&match?.phase!=='end'
      if(this.keys.pause||this.main.lostPad&&playing)input.pause=true
      if(this.screenPads!==this.main.padCount)this.touchPads(this.main.padCount)
    }
    return false
  }
  get waiting(){return this.room?.waitingRematch??false}
  get partnerConfirm(){return !!this.keys?.confirm}
  get skipReplay(){const s=this.room?.skipReplay;if(this.room)this.room.skipReplay=false;return !!s}
  seen(){if(this.room)this.room.seen=true}
  skip(game:Match){if(this.room)this.room.advance();else game.series.skip()}
  rank(game:Match,team:Side,from:number,to:number){
    if(this.room)this.room.rank(team,from,to)
    else orderChange(game,team,from,to)
  }
  update(game:Match,input:ControlsState,dt:number,power:Charge,approach:Approach,desk:PenaltyDesk){
    if(game.spot){
      power.clear();this.power.clear()
      const now=performance.now(),side=this.active?.flipped?1:0
      if(this.room?.guest){
        const cmd=this.mode==='versus'?desk.read(game,this.secondSeat?1:0,input,dt):input
        this.room.show(dt,{...input,...cmd},this.secondSeat?2:1,now)
        return
      }
      const primary=desk.read(game,side,input,dt)
      const remote=this.room?.input(now)??(this.keys&&this.mode==='versus'?desk.read(game,side?0:1,this.keys,dt):undefined)
      if(side)game.update(dt,remote,primary)
      else game.update(dt,primary,remote)
      this.room?.publish(dt,this.progress(game,approach))
      return
    }
    if(!this.active){
      game.update(dt,approach.apply(game,power.apply(game,input,dt),dt))
      return
    }
    const now=performance.now()
    if(this.room?.guest){
      power.apply(game,input,dt,this.secondSeat)
      this.room.show(dt,input,this.secondSeat?2:1,now)
      return
    }
    const remote=this.room?.input(now)??this.keys!
    const [one,two]=this.active.flipped?[remote,input]:[input,remote]
    game.update(dt,approach.apply(game,power.apply(game,one,dt),dt),
      this.approach.apply(game,this.power.apply(game,two,dt,true),dt,1))
    this.room?.publish(dt,this.progress(game,approach))
  }
  progress(game:Match,approach:Approach){
    const s=game.spot
    if(s)return s.strike<0?0:Math.min(1,Math.max(0,1-(s.strike-s.tick)/72))
    return this.stepIn??(game.restartTeam===1&&this.mode==='versus'?this.approach.progress(game):approach.progress(game))
  }
  hud(game:Match,names:string[]){
    if(!this.active)return
    if(this.playing?.game!==game||this.playing.names!==names)this.playing={game,names}
    const second=game.secondActive, defending=game.players[game.owner]?.team!==game.players[second]?.team
    const cyan=this.active.flipped?bi('J1','P1'):bi('J2','P2')
    const text=(this.local?cyan:this.secondSeat?bi('Toi · Cyan','You · Cyan'):'Cyan')+'  '+(names[second]??bi('En attente','Waiting'))+
      (this.local&&this.active.flipped?bi(' · Commandes inversées',' · Controls swapped'):'')
    if(this.badge.textContent!==text)this.badge.textContent=text
    this.badge.hidden=game.phase!=='play'||second<0
    if(second>=0&&document.body.classList.contains('twoSticks')){
      document.querySelector<HTMLElement>('[data-second=team]')!.hidden=game.meter[game.players[second].team]<30
      document.querySelector<HTMLElement>('[data-second=gesture]')!.hidden=game.owner!==second||game.isKeeper(second)
      const t=touchLabels
      for(const [id,title] of [['pass',defending?t.press:t.pass],['shoot',defending?t.tackle:t.shoot],
        ['swap',game.owner===second?(game.catchPose?t.drop:t.dodge):t.swap]]){
        const node=document.querySelector('[data-second='+id+']')!
        if(node.textContent!==title)node.textContent=title
      }
    }
  }
}
