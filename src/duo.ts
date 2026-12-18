import './duo.css'
import QR from 'qrcode'
import { Approach } from './approach'
import { Charge } from './charge'
import { Controls, pads, type ControlsState } from './controls'
import type {PenaltyDesk} from './shootout/desk'
import {orderChange} from './shootout/link'
import type { Match, Side } from './match'
import { DirectLink, launcherRole, wifiSocket, type Route } from './duoLink'
import { Room, isolated } from './duoRoom'
import type { Setup, Duel } from './duoProtocol'

type Hooks={
  choices:()=>Pick<Setup,'rule'|'level'|'fixture'>
  start:(settings:Setup)=>Match
  pause:(stop:boolean)=>void
  finish:(message:string)=>void
}
type Detector={detect:(v:HTMLVideoElement)=>Promise<{rawValue:string}[]>}
const el=(id:string)=>document.getElementById(id)!
const permitted=()=>innerWidth>=900&&innerHeight>=520
const menu=`
<div class="duoTop"><span>Petit Goal &nbsp; ★ &nbsp; Partie à deux</span><button id="duoCancel" aria-label="Fermer">×</button></div>
<h2 id="duoTitle">Deux joueurs</h2>
<div id="duoSelect">
  <section class="duoModes">
    <button id="duoVersus" aria-pressed="true"><b>Face à face</b><small>Une équipe chacun</small></button>
    <button id="duoCoop" aria-pressed="false"><b>Ensemble</b><small>Deux contre l’IA</small></button>
  </section>
  <div class="duoTabs">
    <button id="duoLocal" aria-pressed="true">Sur cet appareil</button>
    <button id="duoWifi" aria-pressed="false">Sur le même Wi-Fi</button>
  </div>
  <section id="duoShared">
    <div class="duoTable"><span></span><b class="one">J1 · Or</b><b class="two">J2 · Cyan</b>
      <span>Déplacement</span><b>Flèches</b><b>ZQSD / WASD</b>
      <span>Passe / Tir / Changer</span><b>J &nbsp; K &nbsp; L</b><b>F &nbsp; G &nbsp; H</b>
      <span>Lob / Percée</span><b>U &nbsp; I</b><b>R &nbsp; T</b>
      <span>Sprint</span><b>Maj droite</b><b>Maj gauche</b>
    </div>
    <p id="duoPads"></p><p id="duoScreen"></p>
    <button class="duoLaunch" id="duoGo">Lancer le match &nbsp; →</button>
  </section>
  <section id="duoLan" hidden>
    <p>Avec un ordinateur, ouvre <b>Jouer-a-deux</b> depuis le dossier du jeu. Garde le terminal ouvert et scanne le QR sur le second appareil.</p>
    <p>Deux appareils sans lanceur ? Ouvrez le jeu sur le même Wi-Fi privé, puis échangez vos codes.</p>
    <div class="duoTabs"><button id="duoOffer">Créer</button><button id="duoJoin">Rejoindre</button></div>
  </section>
  <button hidden id="duoHost" class="duoLaunch">Ouvrir le salon &nbsp; →</button>
</div>
<section id="duoCodes" hidden>
  <p id="duoExplain"></p>
  <canvas id="duoQR" hidden></canvas>
  <button id="duoCopy" hidden>Copier mon code</button>
  <div id="duoEnter">
    <label for="duoText">Code de l’autre appareil</label>
    <textarea rows="2" id="duoText" autocorrect="off" spellcheck="false" autocapitalize="off" placeholder="Colle le code ici…"></textarea>
    <video id="duoVideo" muted playsinline hidden></video>
    <div class="duoTabs"><button id="duoScan">Scanner le QR</button><button id="duoSubmit">Valider</button></div>
  </div>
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
  private direct?:DirectLink
  private stream?:MediaStream
  private route=launcherRole(location)
  private selected:Duel='versus'
  private active?:Setup
  private local=false
  private timer=0
  private joining=0
  private badge=document.createElement('aside')
  private status=document.createElement('aside')
  private lastPad=''
  private guard=false
  private lastRead=0
  private screenPads=0
  private lastRole:Route='host'
  private disconnected=false
  constructor(main:Controls,hooks:Hooks){
    this.main=main;this.hooks=hooks
    const button=document.createElement('button')
    button.id='duo';button.setAttribute('aria-label','Deux joueurs');button.title='Deux joueurs'
    button.innerHTML='<b>2J</b><span>Deux joueurs</span>'
    el('guide').before(button);button.onclick=()=>this.open()
    this.dialog.id='duoDesk';this.dialog.setAttribute('aria-labelledby','duoTitle')
    this.dialog.innerHTML=menu
    this.badge.id='duoBadge';this.badge.hidden=true
    this.status.id='duoStatus';this.status.hidden=true;this.status.setAttribute('role','status')
    document.body.append(this.dialog,this.status)
    const pad=document.createElement('div')
    pad.id='duoTouch'
    pad.innerHTML='<div id="duoStick"><div id="duoNub"></div></div><div class="duoActions">'+
      ['through','lob','swap','sprint','pass','shoot'].map((a,i)=>'<button data-second="'+a+'">'+['Percée','Lob','Changer','Sprint','Passe','Tir'][i]+'</button>').join('')+'</div>'
    el('hud').append(this.badge,pad)
    this.dialog.addEventListener('keydown',e=>{
      if(e.target instanceof HTMLTextAreaElement||!e.key.startsWith('Arrow'))return
      e.preventDefault()
      const items=[...this.dialog.querySelectorAll<HTMLButtonElement>('button:not([disabled])')].filter(b=>b.offsetWidth>0)
      const n=items.indexOf(document.activeElement as HTMLButtonElement)
      items[(n+items.length+(/Down|Right/.test(e.key)?1:-1))%items.length]?.focus()
    })
    this.dialog.oncancel=e=>{e.preventDefault();this.cancel()}
    el('duoCancel').onclick=()=>this.cancel()
    el('duoVersus').onclick=()=>this.select('versus')
    el('duoCoop').onclick=()=>this.select('coop')
    el('duoLocal').onclick=()=>this.tabs(false)
    el('duoWifi').onclick=()=>this.tabs(true)
    el('duoGo').onclick=()=>{
      if(this.preventTouch())return
      this.local=true;this.main.shared=true
      this.second=new Controls(true)
      this.play(this.settings())
    }
    el('duoHost').onclick=()=>this.lobby('host')
    el('duoOffer').onclick=()=>this.pair('host')
    el('duoJoin').onclick=()=>this.pair('guest')
    el('duoSubmit').onclick=()=>this.exchange((el('duoText') as HTMLTextAreaElement).value)
    el('duoScan').onclick=()=>this.scan()
    document.addEventListener('visibilitychange',()=>this.room?.visible(!document.hidden))
    window.addEventListener('pagehide',()=>this.room?.close(!this.guest))
    window.addEventListener('resize',()=>this.touchPads())
  }
  get openDialog(){return this.dialog.open}
  get mode(){return this.active?.mode}
  get shared(){return this.local}
  get guest(){return !!this.room?.guest}
  get secondSeat(){return !!this.active&&!this.local&&(this.guest!==this.active.flipped)}
  get charge(){return this.power.value}
  get stopped(){return this.disconnected}
  get stepIn(){return this.guest?this.room!.stepIn:undefined}
  get suppressPause(){return this.guard}
  private settings():Setup{
    const selected=this.hooks.choices()
    return {...selected,mode:this.selected,rule:Math.min(3,selected.rule),flipped:false}
  }
  afterLoad(){if(this.route)this.open()}
  private open(){
    el('duoTitle').textContent='Deux joueurs'
    el('duoSelect').hidden=false;el('duoCodes').hidden=true
    el('duoHost').hidden=this.route!=='host'
    this.select(this.selected)
    this.tabs(!!this.route)
    this.message('')
    this.dialog.showModal()
    this.touchPads()
    if(this.route==='guest')this.lobby('guest')
    else el('duoVersus').focus()
  }
  private select(mode:Duel){
    this.selected=mode
    el('duoCoop').setAttribute('aria-pressed',String(mode==='coop'))
    el('duoVersus').setAttribute('aria-pressed',String(mode==='versus'))
  }
  private tabs(wifi:boolean){
    el('duoShared').hidden=wifi
    el('duoLan').hidden=!wifi||this.route==='host'
    el('duoLocal').parentElement!.hidden=this.route==='host'
    el('duoLocal').setAttribute('aria-pressed',String(!wifi))
    el('duoWifi').setAttribute('aria-pressed',String(wifi))
    this.touchPads()
  }
  private preventTouch(){
    return navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches&&!permitted()&&pads().length===0
  }
  private touchPads(){
    const n=pads().length
    if(this.dialog.open){
      el('duoPads').textContent=n>=2?'Deux manettes prêtes. La première joue en or.':n===1?
        'Manette connectée pour J2. J1 garde le clavier ou le tactile.':'Appuie sur un bouton de chaque manette pour la connecter.'
      el('duoScreen').textContent=navigator.maxTouchPoints?
        permitted()?'Sur tablette, active la main du menu pour afficher les deux sticks.':
        'Écran trop petit pour deux sticks. Utilise le Wi-Fi ou connecte une manette.':''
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
  private message(msg:string){
    if(this.dialog.open){el('duoMessage').textContent=msg;return}
    this.status.textContent=msg
    this.status.hidden=!msg
  }
  private wait(){
    clearTimeout(this.timer)
    this.timer=window.setTimeout(()=>{if(this.dialog.open)this.message(isolated)},5000)
  }
  private makeRoom(role:Route){
    this.lastRole=role
    el('duoTitle').textContent=role==='host'?'Ton salon':'Rejoindre'
    el('duoSelect').hidden=true
    return this.room=new Room(role,{
      status:msg=>this.message(msg),
      start:setup=>this.play(setup),
      pause:stop=>{
        this.guard=true
        try{this.hooks.pause(stop)}finally{this.guard=false}
      },
      end:msg=>{
        this.disconnected=true
        this.message(msg)
        if(this.active)this.hooks.finish(msg)
      },
    },role==='host'?this.settings():undefined)
  }
  private lobby(role:Route){
    const room=this.makeRoom(role)
    room.attach(wifiSocket(room.receive))
    this.message(role==='host'?'Salon ouvert. Le deuxième joueur peut scanner le QR du terminal.':'En attente du lancement sur l’ordinateur…')
    this.wait()
  }
  private async pair(role:Route){
    if(!window.isSecureContext||!window.RTCPeerConnection){
      this.message('Ouvre le jeu en HTTPS ou utilise le lanceur sur ordinateur.');return
    }
    const room=this.makeRoom(role)
    el('duoCodes').hidden=false
    el('duoCopy').hidden=el('duoQR').hidden=true
    el('duoEnter').hidden=role==='host'
    ;(el('duoText') as HTMLTextAreaElement).value=''
    el('duoExplain').textContent=role==='host'?'Création du code privé…':'Scanne le code de l’hôte ou colle-le ci-dessous.'
    try{
      this.direct=new DirectLink(role,room.receive)
      room.attach(this.direct)
      if(role==='host')await this.exchange()
    }catch{this.message('Connexion locale indisponible. Essaie le lanceur sur ordinateur.')}
  }
  private async exchange(text?:string){
    this.closeCamera()
    const peer=this.direct
    if(!peer)return
    if(text!==undefined&&!text.trim()){this.message('Colle le code avant de valider.');return}
    this.message('')
    try{
      const code=await peer.exchange(text)
      if(this.direct!==peer||!this.dialog.open)return
      if(!code){
        el('duoExplain').textContent='Réponse lue. Connexion en cours…'
        el('duoQR').hidden=el('duoEnter').hidden=el('duoCopy').hidden=true
        this.wait()
        return
      }
      const q=el('duoQR') as HTMLCanvasElement
      await QR.toCanvas(q,code,{width:420,margin:4})
      q.hidden=el('duoCopy').hidden=false
      el('duoEnter').hidden=this.lastRole==='guest'
      el('duoExplain').textContent=this.lastRole==='host'?
        'Montre ce QR à ton partenaire. Puis scanne sa réponse ou colle son code.':
        'Montre maintenant ce QR à l’hôte pour démarrer la partie.'
      el('duoCopy').onclick=async()=>{
        try{await navigator.clipboard.writeText(code);this.message('Code copié. Transmets-le à ton partenaire.')}
        catch{window.prompt('Copie ce code privé',code)}
      }
    }catch(e){
      if(this.direct===peer)this.message(e instanceof Error?e.message:'Code illisible. Ferme le salon et recommence.')
    }
  }
  private async scan(){
    const Detector=(window as unknown as {BarcodeDetector?:new(options:{formats:string[]})=>Detector}).BarcodeDetector
    if(!Detector||!navigator.mediaDevices?.getUserMedia){
      this.message('Ce navigateur ne lit pas les QR. Utilise « Copier mon code » et colle le texte ici.');return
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
        const found=results.find(item=>item.rawValue.startsWith('PG1'))
        if(found){await this.exchange(found.rawValue);return}
        await new Promise(resolve=>setTimeout(resolve,160))
      }
    }catch{
      this.closeCamera()
      if(this.dialog.open)this.message('Caméra indisponible. Utilise le code à copier.')
    }
  }
  private play(setup:Setup){
    this.joining++;this.closeCamera();clearTimeout(this.timer)
    this.dialog.close()
    this.disconnected=false
    this.active=setup;this.message('')
    this.power.clear();this.second?.clear()
    this.lastPad=''
    document.querySelector('.score sup')!.textContent=setup.mode==='versus'?'OR':'VOUS'
    this.badge.hidden=false
    document.body.classList.add('duoPlay')
    this.touchPads()
    return this.hooks.start(setup)
  }
  private cancel(){this.dialog.close();this.leave()}
  leave(){
    if(!this.active&&!this.room&&!this.dialog.open&&!this.local)return
    this.joining++;clearTimeout(this.timer)
    this.closeCamera()
    this.room?.close()
    this.room=undefined;this.direct=undefined
    this.active=undefined;this.local=false;this.disconnected=false
    this.main.shared=false;this.main.clear()
    document.querySelector('.score sup')!.textContent='TOI'
    this.second?.dispose();this.second=undefined;this.keys=undefined
    this.power.clear()
    this.badge.hidden=true;this.message('')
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
    if(!stop)this.message('')
    return true
  }
  read(input:ControlsState){
    if(this.dialog.open){
      if(this.lastRead++%15===0)this.touchPads()
      if(input.back||input.pause)this.cancel()
      else if(input.navX||input.navY){
        const items=[...this.dialog.querySelectorAll<HTMLButtonElement>('button:not([disabled])')].filter(el=>el.offsetWidth>0)
        const n=items.indexOf(document.activeElement as HTMLButtonElement)
        items[(n+items.length+(input.navX||input.navY))%items.length]?.focus()
      }else if(input.confirm && document.activeElement instanceof HTMLButtonElement)document.activeElement.click()
      return true
    }
    if(this.second){
      this.keys=this.second.read()
      const tooFew=this.lastPad&&!this.second.pad||this.screenPads>pads().length
      if(this.keys.pause||tooFew)input.pause=true
      this.lastPad=this.second.pad??''
      if(this.screenPads!==pads().length)this.touchPads()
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
      const primary=desk.read(game,this.mode==='coop'?0:side,input,dt)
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
    const second=game.secondActive, defending=game.players[game.owner]?.team!==game.players[second]?.team
    const text=(this.local?'J2':this.secondSeat?'Toi · Cyan':'Cyan')+'  '+(names[second]??'En attente')+
      (this.mode==='coop'?' · Ensemble':this.local?(this.active.flipped?' · Commandes inversées':''):'')
    if(this.badge.textContent!==text)this.badge.textContent=text
    this.badge.hidden=game.phase!=='play'||second<0
    if(document.body.classList.contains('twoSticks')){
      for(const [id,title] of [['pass',defending?'Presser':'Passe'],['shoot',defending?'Tacle':'Tir'],
        ['swap',game.owner===second?(game.catchPose?'Poser':'Esquive'):'Changer']]){
        const node=document.querySelector('[data-second='+id+']')!
        if(node.textContent!==title)node.textContent=title
      }
    }
  }
}
