import {skills} from './gestes.ts'
import {plays} from './combos.ts'
import { bi, onLanguageChange } from './i18n.ts'
import {situation,applySituation,kickCommand,orderChange} from './shootout/link.ts'
import type { Match, MatchEvent, Input, Side } from './match.ts'
import type { Route } from './duoLink.ts'
import { Events, framePacket, GAME_VERSION, inputPacket, PeerKeys, Playback, PROTOCOL, validSetup, validClub,
  type Setup, type PeerInput } from './duoProtocol.ts'

const mismatch=()=>bi('Mettez le jeu à jour sur les deux appareils.','Update the game on both devices.')
const noReply=()=>bi('Pas de réponse. Vérifie le Wi-Fi ou essaie le partage de connexion.','No response. Check your Wi-Fi or try a phone hotspot.')
const reconnected=()=>bi('Connexion rétablie. Reprends le match.','Connection restored. Resume the match.')
export let incompatible=mismatch(),isolated=noReply()
onLanguageChange(()=>{incompatible=mismatch();isolated=noReply()})
type Notice=()=>string
interface Hooks {
  choose?:(setup:Setup,unavailable?:number)=>void
  status:(message:string,notice:Notice)=>void
  start:(setup:Setup)=>Match
  pause:(stop:boolean)=>void
  end:(message:string,notice:Notice)=>void
}
export interface Pipe { send(data:ArrayBuffer|string,fast?:boolean):void, close():void }
const validEvents=new Set(['rush','combo','trick','pass','kick','tackle','post','goal','end','out','penalty','boost','miss','save','dodge'])
export class Room {
  readonly role:Route
  private hooks:Hooks
  private game?:Match
  private viewer?:Playback
  private setup?:Setup
  private picking=false
  private picks=[-1,-1]
  private id=''
  private link?:Pipe
  private effort=0
  private round=0
  private accumulator=0
  private lostAt:number|null=null
  private ready=false
  private remoteAction:Partial<Input>={}
  private votes=[false,false]
  private presenting=false
  private motion=false
  private totals=''
  seen=false
  skipReplay=false
  get waitingRematch(){return this.votes[0]}
  private running=false
  private deliberate=false
  private background=false
  private remoteHidden=false
  private synchronising=false
  private last=0
  private ping=0
  private timer=0
  private time=0
  private inputId=0
  private frameId=0
  private sentShot?:NonNullable<Match['spot']>
  private keys=new PeerKeys()
  private events=new Events()
  private waiting:MatchEvent[]=[]
  constructor(role:Route,hooks:Hooks,setup?:Setup){
    this.role=role;this.hooks=hooks;this.setup=setup
    if(role==='host')this.id=crypto.randomUUID?.()??crypto.getRandomValues(new Uint32Array(4)).join('-')
  }
  get guest(){return this.role==='guest'}
  /** Séance partagée par l'hôte et manche en cours : identifient un match pour le classement. */
  get session(){return this.id}
  get roundNumber(){return this.round}
  get stepIn(){return this.viewer?.approach??0}
  get disconnected(){return this.lostAt!==null}
  attach(pipe:Pipe){
    this.link=pipe
    this.last=performance.now()
    this.timer=window.setInterval(()=>this.check(performance.now()),500)
  }
  private send(kind:string,fields:object={}){
    this.link?.send(JSON.stringify({kind,session:this.id,...fields}))
  }
  pick(id:number){
    if(!this.picking||!validClub(id))return
    if(this.guest)this.send('pick',{id})
    else if(this.picks[0]===-1){
      this.picks[0]=id
      this.confirmTeams()
    }
  }
  private confirmTeams(){
    const [home,away]=this.picks
    if(!this.setup||home<0)return
    if(home===away||away<0){
      this.picks[1]=-1
      this.send('taken',{id:home})
      return
    }
    this.picking=false
    this.setup.fixture={...this.setup.fixture,home,away}
    this.sendSetup()
  }
  private sendSetup(){
    this.send('setup',{setup:this.setup,version:GAME_VERSION,protocol:PROTOCOL,rejoin:this.running,round:this.round})
  }
  private hello(){
    this.send('hello',{version:GAME_VERSION,protocol:PROTOCOL,recover:this.disconnected})
  }
  receive=(raw:string|ArrayBuffer,now=performance.now())=>{
    if(!this.link)return
    if(typeof raw!=='string'){
      if(!this.running||!this.ready||!(raw instanceof ArrayBuffer))return
      if(this.guest?this.viewer?.push(raw,now):this.keys.accept(raw,now)){
        this.last=now
        if(this.synchronising&&this.viewer&&this.game){
          this.viewer.draw(this.game,now,0,this.keys.read(now),2)
          this.synchronising=false
        }
      }
      return
    }
    if(raw.length>4096)return
    let m
    try{m=JSON.parse(raw)}catch{return}
    if(!m || typeof m.kind!=='string')return
    if(m.kind==='linked'){
      this.last=now
      if(this.picking){this.lostAt=null;this.status()}
      else if(this.guest)this.hello()
      else if(this.running&&this.disconnected)this.sendSetup()
      return
    }
    if(m.kind==='lost'){this.drop(now);return}
    if(m.kind==='left'){this.terminate(()=>bi('L’autre joueur a quitté le match.','The other player left the match.'));return}
    if(m.kind==='mismatch'){this.terminate(mismatch);return}
    if(m.kind==='hello'&&!this.guest){
      if(m.version!==GAME_VERSION||m.protocol!==PROTOCOL){
        this.send('mismatch');this.terminate(mismatch);return
      }
      if(!this.setup||this.ready&&!m.recover)return
      if(this.running&&m.session&&m.session!==this.id)return
      this.last=now
      if(this.hooks.choose&&!this.running&&(this.picking||this.picks[0]===-1)){
        // L’invité répète hello tant que la sélection ne lui est pas parvenue.
        if(!this.picking){
          this.picking=true
          this.hooks.choose(this.setup)
        }
        this.send('choose',{setup:this.setup,version:GAME_VERSION,protocol:PROTOCOL})
      }else if(!this.picking){
        this.ready=false
        this.sendSetup()
      }
      return
    }
    if(m.kind==='choose'&&this.guest&&!this.running&&!this.picking&&validSetup(m.setup)){
      if(m.version!==GAME_VERSION||m.protocol!==PROTOCOL){this.terminate(mismatch);return}
      if(typeof m.session!=='string'||!m.session||m.session.length>80)return
      this.picking=true
      this.id=m.session;this.setup=m.setup
      this.hooks.choose?.(m.setup)
      return
    }
    if(this.picking&&m.session===this.id&&validClub(m.id)){
      if(m.kind==='pick'&&!this.guest){
        this.picks[1]=m.id
        this.confirmTeams()
      }
      if(m.kind==='taken'&&this.guest&&this.setup)this.hooks.choose?.(this.setup,m.id)
      return
    }
    if(m.kind==='setup'&&this.guest&&validSetup(m.setup)){
      if(m.version!==GAME_VERSION||m.protocol!==PROTOCOL){this.terminate(mismatch);return}
      if(typeof m.session!=='string'||!m.session||m.session.length>80)return
      if(this.running&&this.id!==m.session)return
      if(!Number.isSafeInteger(m.round)||m.round<0||m.round<this.round)return
      const newRound=m.round!==this.round
      this.round=m.round
      this.id=m.session;this.setup=m.setup
      this.picking=false
      this.ready=true;this.last=now;this.lostAt=null
      if(!this.running||newRound)this.begin()
      this.send('ready',{round:this.round})
      if(m.rejoin){this.hooks.pause(true);this.status(reconnected)}
      return
    }
    if(m.session!==this.id||!this.id)return
    this.last=now
    if(m.kind==='ready'&&!this.guest&&!this.picking&&!this.ready&&m.round===this.round){
      this.ready=true;this.lostAt=null
      this.remoteHidden=false
      if(!this.running)this.begin()
      else {
        this.keys=new PeerKeys()
        this.events=new Events()
        this.sentShot=undefined
        this.send('sync',{round:this.round})
        this.announce(true)
        this.status(reconnected)
      }
      return
    }
    if(!this.running)return
    if(m.kind==='sync'&&this.guest&&this.game&&m.round===this.round){
      this.events=new Events();this.waiting.length=0
      this.viewer=new Playback(this.game,this.round)
      this.synchronising=true
    }
    if(m.kind==='events'&&m.round===this.round&&this.guest&&Array.isArray(m.events)&&m.events.every((v:unknown)=>typeof v==='string'&&validEvents.has(v))){
      const ack=this.events.receive(m.seq,m.events,events=>this.waiting.push(...events))
      this.send('ack',{ack,round:this.round})
    }
    if(m.kind==='ack'&&m.round===this.round&&!this.guest&&Number.isInteger(m.ack))this.events.ack(m.ack)
    if(m.kind==='hidden'){
      this.remoteHidden=!!m.hidden
      if(this.remoteHidden){this.hooks.pause(true);this.pause(true)}
      else this.status(()=>bi('De retour sur le terrain. Reprends le match.','The other player is back. Resume the match.'))
    }
    if(m.kind==='pause'&&(m.stop||this.canResume())){
      if(!m.stop)this.status()
      this.keys=new PeerKeys()
      this.hooks.pause(!!m.stop)
    }
    if(!this.game||this.round!==m.round)return
    const g=this.game
    if(m.kind==='again'&&!this.guest&&g.phase==='end'){
      this.votes[1]=true
      if(this.votes[0])this.restart(true)
    }
    if(m.kind==='command'&&!this.guest&&!g.spot){
      if(m.flick&&Number.isFinite(m.flick.x)&&Number.isFinite(m.flick.z)&&Math.hypot(m.flick.x,m.flick.z)<=1.5)
        this.remoteAction.flick={x:m.flick.x,z:m.flick.z,arc:!!m.flick.arc}
      if(m.gesture==='fake')this.remoteAction.gesture='fake'
      if(Number.isInteger(m.pick))this.remoteAction.pick=m.pick
      if(m.keeper===true)this.remoteAction.keeper=true
      if(m.team===true)this.remoteAction.team=true
      if(m.callRun||m.heel){
        this.remoteAction.pass=true
        this.remoteAction.callRun=!!m.callRun
        this.remoteAction.heel=!!m.heel
        this.remoteAction.x=Math.max(-1,Math.min(1,Number(m.x)||0))
        this.remoteAction.z=Math.max(-1,Math.min(1,Number(m.z)||0))
      }
    }
    if(m.kind==='motion'&&this.guest){
      if(Array.isArray(m.meter)&&m.meter.length===2&&m.meter.every((x:number)=>Number.isInteger(x)&&x>=0&&x<=30))g.meter=m.meter
      if(Array.isArray(m.used)&&m.used.length===2&&m.used.every((v:unknown)=>typeof v==='boolean'))g.teamUsed=m.used
      if(Number.isInteger(m.tick))g.playTick=m.tick
      const r=m.rush,l=m.link,c=m.contact
      if(!r)g.rush=null
      else if([0,1].includes(r.team)&&Number.isInteger(r.club)&&r.club>=0&&r.club<plays.length&&[r.source,r.relay,r.finisher].every(i=>Number.isInteger(i)&&g.players[i]))g.rush=r
      if(!l)g.link=null
      else if(g.players[l.target]&&g.players[l.source]&&Number.isFinite(l.length)&&['direct','heel','depth','return'].includes(l.kind))g.link=l
      if(!c)g.contactMove=undefined
      else if(g.players[c.id]&&Number.isFinite(c.until))g.contactMove=c
      const t=m.trick
      if(!t)g.trick=null
      else if(skills.includes(t.kind)&&g.players[t.actor]&&g.players[t.rival]&&[t.ticks,t.length,t.angle,t.hand].every(Number.isFinite)&&t.length>0)g.trick=t
    }
    if(m.kind==='situation'&&this.guest)applySituation(g,m.data)
    if(m.kind==='decision'&&!this.guest&&g.spot&&m.player===g.spot.player&&m.n===g.series.history.length)
      this.remoteAction={...this.remoteAction,...kickCommand(g,this.setup!.flipped?0:1,m)}
    if(m.kind==='rank'&&!this.guest&&this.setup?.mode==='versus')orderChange(g,this.setup.flipped?0:1,m.from,m.to)
    if(m.kind==='advance'){
      if(g.series.intro&&this.seen)g.series.skip()
      else if(g.spot?.result)this.skipReplay=true
    }
  }
  private begin(){
    this.votes=[false,false]
    this.sentShot=undefined
    this.skipReplay=this.presenting=false
    this.remoteAction={}
    this.accumulator=this.frameId=this.inputId=this.time=this.effort=0
    this.keys=new PeerKeys()
    this.events=new Events()
    this.waiting.length=0
    this.running=true
    this.game=this.hooks.start(this.setup!)
    // Session et manche sont déjà communes aux deux appareils, y compris
    // après reconnexion. Une revanche tire une nouvelle fenêtre de pluie.
    let weather=this.round
    for(let i=0;i<this.id.length;i++)weather=Math.imul(weather^this.id.charCodeAt(i),16777619)
    this.game.weatherSeed=weather>>>0
    if(this.guest)this.viewer=new Playback(this.game,this.round)
    this.status()
  }
  advance(){
    if(this.game?.series.intro&&this.seen&&!this.guest)this.game.series.skip()
    this.send('advance',{round:this.round})
  }
  rank(side:Side,from:number,to:number){
    if(!this.game)return
    if(this.guest)this.send('rank',{round:this.round,from,to})
    else orderChange(this.game,side,from,to)
  }
  restart(flip:boolean){
    if(!this.setup||!this.ready)return
    if(flip){
      this.votes[0]=true
      if(this.guest)this.send('again',{round:this.round})
      if(!this.votes[1])return
    }
    if(this.guest){
      this.status(()=>bi('Seul l’hôte peut recommencer ce match.','Only the host can restart this match.'))
      return
    }
    if(flip&&this.setup.mode==='versus')this.setup={...this.setup,flipped:!this.setup.flipped}
    this.round++
    this.send('setup',{setup:this.setup,version:GAME_VERSION,protocol:PROTOCOL,rejoin:false,round:this.round})
    this.begin()
  }
  private drop(now:number){
    if(this.deliberate||this.lostAt!==null)return
    this.lostAt=now;this.ready=false
    if(this.running)this.hooks.pause(true)
    this.status(this.running?()=>bi('Connexion coupée. Reconnexion automatique pendant 10 s…','Connection lost. Trying to reconnect for 10 seconds…'):noReply)
  }
  check(now:number){
    if(this.deliberate)return
    if(this.lostAt!==null&&now-this.lostAt>=10000){
      this.terminate(()=>bi('Connexion interrompue pendant 10 s.','Couldn’t reconnect within 10 seconds.'));return
    }
    if(this.running&&now-this.last>=5000)this.drop(now)
    if(now-this.ping>=1000){
      this.ping=now
      if(this.ready){
        this.send('ping')
        if(!this.guest)for(const packet of this.events.packets())this.link?.send(packet)
      }else if(this.guest&&!this.picking)this.hello()
      else if(!this.guest&&this.running&&this.disconnected)this.sendSetup()
    }
  }
  visible(visible:boolean){
    this.background=!visible
    this.send('hidden',{hidden:this.background})
    if(this.background&&this.running){this.hooks.pause(true);this.pause(true)}
  }
  canResume(){
    if(!this.ready||this.background||this.remoteHidden){
      this.status(()=>bi('Attends le retour de ton partenaire.','Wait for the other player to return.'))
      return false
    }
    return true
  }
  pause(stop:boolean){
    this.keys=new PeerKeys()
    this.send('pause',{stop})
    if(stop&&!this.guest)this.announce(true)
  }
  input(now:number){
    const i=this.keys.read(now)
    if(!this.game?.spot){const input={...i,...this.remoteAction};this.remoteAction={};return input}
    const result={...i,pass:false,shoot:false,line:i.x,...this.remoteAction}
    this.remoteAction={}
    return result
  }
  show(dt:number,keys:PeerInput,who:1|2,now:number){
    if(!this.game||!this.viewer)return
    const g=this.game
    if(!g.spot&&(keys.team||keys.pass&&(keys.callRun||keys.heel))){
      this.send('command',{round:this.round,team:keys.team,callRun:keys.pass&&keys.callRun,heel:keys.pass&&keys.heel,x:keys.x,z:keys.z})
      keys={...keys,pass:false}
    }
    if(!g.spot&&(keys.flick||keys.gesture||keys.keeper||keys.pick!==undefined))
      this.send('command',{round:this.round,flick:keys.flick,gesture:keys.gesture,keeper:keys.keeper,pick:keys.pick})
    if(g.spot&&(keys.shot||keys.dive||keys.feint||keys.skipEntry))
      this.send('decision',{round:this.round,n:g.series.history.length,player:g.spot.player,skipEntry:keys.skipEntry,shot:keys.shot,dive:keys.dive,feint:!!keys.feint})
    if(g.spot)keys={...keys,shoot:false,pass:false,x:keys.line??0,z:0}
    this.accumulator+=dt*120
    let first=true
    const edge=keys.shoot||keys.pass||keys.swap||keys.lob||keys.through
    while(this.accumulator>=1-1e-7||first&&edge){
      const input=first?keys:{...keys,shoot:false,pass:false,swap:false,lob:false,through:false}
      this.link?.send(inputPacket(input,++this.inputId))
      this.viewer.sent(this.inputId,input)
      this.accumulator--
      first=false
    }
    this.game.events.splice(0,this.game.events.length,...this.waiting)
    this.waiting.length=0
    this.viewer.draw(this.game,now,dt,keys,who)
  }
  publish(dt:number,approach:number){
    if(!this.game||this.guest)return
    this.time+=dt
    this.effort=approach
    this.events.add(this.game.events,this.id,this.round)
    if(this.time>=.05-1e-7||this.game.events.length){
      if(this.time>=.05-1e-7)this.time-=.05
      this.announce(this.game.phase==='end')
    }
  }
  private announce(reliable:boolean){
    if(!this.game)return
    for(const packet of this.events.packets())this.link?.send(packet)
    const g=this.game
    const active=!!(g.trick||g.rush||g.link||g.contactMove)
    const totals=g.meter.join('/')+g.teamUsed.join('/')
    if(active||this.motion||this.totals!==totals)this.send('motion',{round:this.round,trick:g.trick,meter:g.meter,
      used:g.teamUsed,tick:g.playTick,rush:g.rush,link:g.link,contact:g.contactMove})
    this.totals=totals
    this.motion=active
    const updating=!!(g.spot||g.shootout||g.phase==='end')
    if(updating||this.presenting)this.send('situation',{round:this.round,data:situation(g,this.sentShot)})
    this.sentShot=g.spot?.committed?g.spot:undefined
    this.presenting=updating
    this.link?.send(framePacket(this.game,++this.frameId,this.keys.seq,this.effort,this.round,this.setup?.flipped),!reliable)
  }
  private status(notice:Notice=()=>''){
    this.hooks.status(notice(),notice)
  }
  private terminate(notice:Notice){
    this.close(false)
    this.hooks.end(notice(),notice)
  }
  close(notify=true){
    if(notify)this.send('left')
    this.deliberate=true
    clearInterval(this.timer)
    this.link?.close()
    this.link=undefined
  }
}
