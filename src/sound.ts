import type {Shot} from './cup/entrance.ts'
import {openingCall} from './cup/atmosphere.ts'
import {streetClock,streetNoise,routesFor,locateTraffic} from './traffic.ts'
import { steps, prints } from './sole.ts'
import { appuis } from './vfx/familles/jeu-appuis.ts'
import { wet } from './stadiums.ts'
import { recordings } from './recordings.ts'
import { Terrace, spatialPan } from './terrace.ts'
import { cueSpecial } from './specials/sound.ts'
import { effectCues } from './vfx/sons.ts'
import { MusicLoop } from './musicLoop.ts'
import { type Match } from './match.ts'
import {plays} from './combos.ts'
import { CHANTS, Highlights, Variants, type Highlight, reactions, recordingKey } from './stadiumAudio.ts'

export const mixStorageKey='petit-goal.mix.v1'
export type Mix={music:number;crowd:number;effects:number}

export type Caption=Highlight & {text:string; x:number; actor:-1; until:number; from:number; index:number}
type Group={source:AudioBufferSourceNode; gain:GainNode; panner:StereoPannerNode; x:number; z:number}

const rand = (low: number, high: number) => low + Math.random() * (high - low)
const pan = (x: number) => Math.max(-0.6, Math.min(0.6, x / 24))

// Un seul échantillon mono, façonné au premier contact à partir du souffle
// local. Choc grave, éventail de gouttes puis bulles à fréquence montante.
function splashBuffer(ctx:AudioContext,noise:AudioBuffer){
  const rate=16000,clip=ctx.createBuffer(1,.18*rate,rate)
  const out=clip.getChannelData(0),white=noise.getChannelData(0)
  let low=0,mid=0
  for(let i=0;i<out.length;i++){
    const t=i/rate
    low+=.16*(white[i]-low)
    mid+=.69*(white[i]-mid)
    const slap=low*Math.min(1,t/.002)*Math.exp(-48*t)
    const spray=(mid-low)*Math.min(1,t/.012)*Math.exp(-24*t)
    out[i]=1.3*slap+.78*spray
  }
  for(const [delay,hz,level] of [[.008,370,.18],[.023,675,.14],[.046,1040,.09],[.069,840,.06],[.097,1550,.035]]){
    for(let i=Math.round(delay*rate);i<out.length;i++){
      const t=i/rate-delay
      out[i]+=level*Math.sin(2*Math.PI*hz*t*(1+5*t))*Math.min(1,t/.002)*Math.exp(-77*t)
    }
  }
  for(let i=0;i<out.length;i++)out[i]=Math.tanh(out[i])*Math.min(1,(out.length-i)/240)
  return clip
}

/** Effets, ambiance et répliques locales. Le jeu reste utilisable sans Web Audio. */
export class Sound {
  caption:Caption|null=null
  get speech(){
    const cue=this.caption
    return cue&&this.clock>=cue.from&&this.clock<cue.until?cue:null
  }
  private current?:Match

  private url: (path: string) => string
  private context?: AudioContext
  private buses?:Record<keyof Mix,GainNode>
  private highlights=new Highlights()
  private variants=new Variants()
  private terrace=new Terrace()
  private calls=new Set<Group>()
  private nextEffort=0
  private ownCrowd=false
  private lastCall=-5
  readonly mix:Mix={music:0,crowd:.4,effects:.8}
  setMix(next:Partial<Mix>){
    for(const key of ['music','crowd','effects'] as const){
      const value=next?.[key]
      if(typeof value!=='number'||!Number.isFinite(value))continue
      this.mix[key]=Math.min(1,Math.max(0,value))
      if(this.context&&this.buses)this.buses[key].gain.setTargetAtTime(this.mix[key],this.context.currentTime,.015)
    }
  }
  private unlockEvents?: AbortController
  private output?: GainNode
  private noise?: AudioBuffer
  private buffers = new Map<string, AudioBuffer>()
  private loading=new Set<string>()
  private sources = new Set<AudioScheduledSourceNode>()
  private bed?: GainNode
  private loop?:MusicLoop
  private enabled = false
  private paused = false
  private inGame = false
  private clock = 0
  private nextChirp = 0
  private nextStep = 0
  private splashClip?:AudioBuffer
  private ballWet=false
  private nextSplash=0
  private nextHit = 0
  private called=false
  // Générateurs des sons d'effets (src/vfx/sons.ts), créés une fois : rien n'est alloué par image.
  private effectTone=(at:number,delay:number,a:number,b:number,v:number,d:number)=>this.tone(pan(at),delay,a,b,v,d)
  private effectHiss=(at:number,delay:number,hz:number,v:number,d:number)=>this.hiss(pan(at),delay,hz,v,d)

  constructor(url: (path: string) => string) {
    this.url = url
    try{
      const saved=JSON.parse(localStorage.getItem(mixStorageKey)||'null')
      if(saved)this.setMix(saved)
    }catch{/* Hors navigateur ou stockage indisponible. */}
  }

  // Appeler depuis le geste qui lance le match ou réactive le haut-parleur.
  enable(on: boolean) {
    this.enabled = on
    if (on && !this.context) {
      try {
        const ctx = new AudioContext({ latencyHint: 'interactive' })
        const limiter = ctx.createDynamicsCompressor()
        limiter.threshold.value = -9
        limiter.knee.value = 7
        limiter.ratio.value = 5
        limiter.attack.value = 0.004
        limiter.release.value = 0.18
        limiter.connect(ctx.destination)
        this.output = ctx.createGain()
        this.output.gain.value = 0
        this.output.connect(limiter)
        this.buses={music:ctx.createGain(),crowd:ctx.createGain(),effects:ctx.createGain()}
        for(const k of ['music','crowd','effects'] as const){
          this.buses[k].gain.value=this.mix[k]
          this.buses[k].connect(this.output)
        }
        this.noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
        const data = this.noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = rand(-1, 1)
        this.context = ctx
      } catch {
        return
      }
    }
    const ctx = this.context
    if (!ctx || !this.output) return
    this.output.gain.setTargetAtTime(on ? 0.65 : 0, ctx.currentTime, 0.008)
    if (!on) {
      this.silence()
    } else if (!this.paused) {
      this.unlock()
      if (this.inGame && !this.bed) this.ambience()
    }
  }

  // Sur certains navigateurs, un bouton de manette ne compte pas comme un geste
  // autorisant la lecture. Dans ce cas, réessayer au prochain vrai contact.
  private unlock() {
    const ctx = this.context!
    if (ctx.state === 'running' || this.paused || !this.enabled) return
    void ctx.resume().then(() => {
      this.unlockEvents?.abort()
      this.unlockEvents = undefined
    }).catch(() => {})
    if (this.unlockEvents) return
    this.unlockEvents = new AbortController()
    const options = { capture: true, signal: this.unlockEvents.signal }
    window.addEventListener('pointerup', () => this.unlock(), options)
    window.addEventListener('keydown', () => this.unlock(), options)
  }

  private async load(key:string,ctx:AudioContext){
    const filename=recordings[key]
    if(!filename||this.buffers.has(key)||this.loading.has(key))return
    this.loading.add(key)
    try{
      const resource=this.url('tribunes/'+filename)
      const res=await fetch(resource,{mode:'same-origin',redirect:'error'})
      if(res.ok){
        const clip=await ctx.decodeAudioData(await res.arrayBuffer())
        // Égaliser les niveaux au décodage, sans modifier les masters du cache.
        const a=clip.getChannelData(0)
        let sum=0,peak=0
        for(const value of a){sum+=value*value;peak=Math.max(peak,Math.abs(value))}
        const gain=Math.min(2,.92/(peak||1),.135/Math.sqrt(sum/a.length||1))
        for(let i=0;i<a.length;i++)a[i]*=gain
        this.buffers.set(key,clip)
      }
    }catch{/* Le chœur synthétique reste disponible hors ligne. */}
    finally{this.loading.delete(key)}
  }

  start(m: Match) {
    this.stop()
    this.current=m
    this.inGame = true
    this.highlights=new Highlights()
    this.lastCall=-5
    this.ballWet=false
    this.nextSplash=0
    this.clock = this.nextHit = this.nextStep = this.nextEffort = 0
    this.nextChirp = rand(3, 7)
    this.called=false
    const text=openingCall(m)
    if(text)this.caption={text,actor:-1,team:0,index:0,cue:'chance',x:-7,from:.65,until:3}
    if(this.enabled && this.context){
      this.unlock()
      this.music(m)
      this.ambience()
      if(!m.series.intro){this.whistle(false);this.jingle()}
    }
  }

  // Sons courts sur les bus de mixage habituels. stop() coupe aussi
  // les souffles et les notes programmées si le joueur passe la scène.
  arrival(m:Match,cue:Shot['shot']|'brakes',still:boolean){
    if(!this.enabled||!this.context)return
    if(cue==='convoy'){
      this.current=m
      this.ambience()
      if(still)return
      for(const side of [-.36,.36]){
        this.tone(side,0,94,43,.092,2.35,.35)
        this.hiss(side,0,179,.13,2.15,.55)
      }
    }else if(cue==='brakes'){
      this.hiss(.18,0,1850,.077,.61,.053)
      this.hiss(-.32,.22,2650,.055,.48)
      this.tone(-.28,.45,149,58,.078,.1)
    }else if(cue==='home'||cue==='away'){
      const p=cue==='home'?-.34:.34
      for(let i=0;i<5;i++){
        this.tone(p,.23+i*.34,117,64,.035,.097)
        this.hiss(p,.22+i*.34,676,.048,.078)
      }
    }else{
      if(cue==='trophy')this.jingle()
      if(cue==='teams'){
        this.ownCrowd=true
        this.hiss(-.35,0,840,.16,2.6,.41)
        this.hiss(.35,.07,1350,.099,2.5,.48)
        this.ownCrowd=false
      }
    }
  }

  liftCup(m:Match){
    if(!this.enabled||!this.context||this.context.state!=='running')return
    this.reaction(m,{cue:'score',team:0})
    this.jingle()
    // Éclats au lever de la coupe, sur le canal des effets.
    for(const [i,pan] of [-.46,.55,-.18].entries()){
      this.tone(pan,i*.48,142,42,.082,.32)
      this.hiss(pan,i*.48+.06,3200,.068,.51)
    }
  }

  pause(paused: boolean) {
    this.paused = paused
    const ctx = this.context
    if (!ctx) return
    if (paused) void ctx.suspend().catch(() => {})
    else if (this.enabled) {
      this.unlock()
      if (this.inGame && !this.bed) this.ambience()
    }
  }

  stop() {
    this.inGame = false
    this.caption=null
    this.paused = false
    this.silence()
  }

  // La boucle suit la fondamentale du terrain et ne joue que si la musique est montée.
  private music(m:Match){
    if(!this.context||!this.buses||!this.noise)return
    const root=CHANTS[m.stadium.id].chime
    if(this.loop)this.loop.setRoot(root)
    else this.loop=new MusicLoop(this.context,this.buses.music,this.noise,root)
    this.loop.reset()
  }

  private silence() {
    this.loop?.reset()
    this.unlockEvents?.abort()
    this.unlockEvents = undefined
    this.calls.clear()
    this.bed = undefined
    for (const source of this.sources) source.stop()
    this.sources.clear()
  }

  private route(source: AudioScheduledSourceNode, x: number, effect?: AudioNode, destination = this.buses![this.ownCrowd?'crowd':'effects'], crossing = 0) {
    const ctx = this.context!
    const gain = ctx.createGain()
    const panner = ctx.createStereoPanner()
    panner.pan.value = x
    if (crossing) {
      const now = ctx.currentTime
      panner.pan.setValueAtTime(x, now)
      panner.pan.linearRampToValueAtTime(0.58 * x, now + crossing * 0.36)
      panner.pan.linearRampToValueAtTime(-0.58 * x, now + crossing * 0.64)
      panner.pan.linearRampToValueAtTime(-x, now + crossing)
    }
    if (effect) source.connect(effect).connect(gain)
    else source.connect(gain)
    gain.connect(panner).connect(destination)
    this.sources.add(source)
    source.onended = () => {
      this.sources.delete(source)
      source.disconnect()
      gain.disconnect()
      panner.disconnect()
    }
    return gain
  }

  private ambience() {
    const ctx = this.context!
    const bed = ctx.createGain()
    bed.gain.value = 0
    bed.gain.setTargetAtTime(1, ctx.currentTime, 0.24)
    bed.connect(this.buses!.crowd)
    this.bed = bed
    const place=this.current?.stadium.id??'biyem'
    for(const cue of reactions)for(let i=0;i<3;i++)void this.load(recordingKey(place,cue,i),ctx)
    const {wind:base}=CHANTS[place]
    // Deux bandes de vent et de voix lointaines très sous le premier plan.
    for (const [frequency, width, offset, volume] of [[base, 1.06, -0.6, 0.078], [base+405, 1.3, 0.67, 0.039]]) {
      const wind = ctx.createBufferSource()
      wind.buffer = this.noise!
      wind.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = frequency
      filter.Q.value = width
      const gain = this.route(wind, offset, filter, bed)
      gain.gain.value = volume*.34
      if(place==='kribi'||place==='london'||place==='douala'){
        // Ressac sur la plage, bruine ou ruissellement selon le lieu.
        const swell=ctx.createOscillator(),depth=ctx.createGain()
        swell.frequency.value=place==='kribi'?.18:place==='douala'?.42:.23
        filter.frequency.value=place==='kribi'?frequency:frequency*2.2
        depth.gain.value=volume*(place==='kribi'?.27:.11)
        swell.connect(depth).connect(gain.gain)
        this.sources.add(swell)
        swell.onended=()=>{this.sources.delete(swell);swell.disconnect();depth.disconnect()}
        swell.start()
      }
      wind.start(0, rand(0, 3))
    }
  }

  private jingle(){
    if(!this.context||!this.buses||!this.current||this.mix.music===0)return
    const ctx=this.context,root=CHANTS[this.current.stadium.id].chime
    for(const [i,pitch] of [1,1.25,1.5,2].entries()){
      const note=ctx.createOscillator(),start=ctx.currentTime+.31+i*.119
      note.frequency.value=root*pitch
      const envelope=this.route(note,0,undefined,this.buses.music).gain
      envelope.setValueAtTime(0,start)
      envelope.linearRampToValueAtTime(.066,start+.009)
      envelope.exponentialRampToValueAtTime(.0001,start+.35)
      note.start(start);note.stop(start+.36)
    }
  }



  private effect(source: AudioScheduledSourceNode, x: number, at: number, level: number,
    attack: number, tail: number, filter?: BiquadFilterNode) {
    const gain = this.route(source, x, filter).gain
    gain.setValueAtTime(0, at)
    gain.linearRampToValueAtTime(level, at + attack)
    gain.exponentialRampToValueAtTime(0.0001, at + attack + tail)
    if (source instanceof AudioBufferSourceNode) source.start(at, rand(0, 1))
    else source.start(at)
    source.stop(at + attack + tail + 0.01)
  }

  private tone(x: number, delay: number, hz: number, to: number, level: number, tail: number, attack = 0.003) {
    const ctx = this.context!
    const osc = ctx.createOscillator()
    const at = ctx.currentTime + delay
    osc.frequency.setValueAtTime(hz, at)
    osc.frequency.exponentialRampToValueAtTime(to, at + attack + tail * 0.48)
    this.effect(osc, x, at, level, attack, tail)
  }

  private hiss(x: number, delay: number, hz: number, level: number, tail: number, attack = 0.002, q = 0.8) {
    const ctx = this.context!
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = hz
    filter.Q.value = q
    const noise = ctx.createBufferSource()
    noise.buffer = this.noise!
    this.effect(noise, x, ctx.currentTime + delay, level, attack, tail, filter)
  }

  private strike(x: number, power: number) {
    const pitch = rand(0.91, 1.08)
    this.tone(x, 0, 177 * pitch, 62, 0.54 * power, 0.27)
    this.tone(x, 0, 305 * pitch, 139, 0.22 * power, 0.19)
    this.hiss(x, 0, 1650 * pitch, 0.67 * power, 0.11)
    this.hiss(x, 0.018, 640, 0.25 * power, 0.17)
  }

  private whistle(final: boolean) {
    this.blow(final ? [0, 0.215, 0.63] : [0], delay => !final ? 0.17 : delay>0 ? .315 : .095)
  }

  /** Coups de sifflet de l'arbitre : un par délai, d'une durée donnée. */
  private blow(delays: number[], duration: (delay: number) => number) {
    const ctx = this.context!
    for (const delay of delays) {
      const start = ctx.currentTime + delay
      const length = duration(delay)
      for (const hz of [2388, 2431, 2945]) {
        const osc = ctx.createOscillator()
        const gain = this.route(osc, -0.10).gain
        osc.frequency.setValueAtTime(hz * 0.89, start)
        osc.frequency.linearRampToValueAtTime(hz, start + 0.021)
        osc.frequency.linearRampToValueAtTime(hz * 0.98, start + length)
        osc.frequency.linearRampToValueAtTime(hz * 0.86, start + length + 0.032)
        gain.setValueAtTime(0, start)
        gain.linearRampToValueAtTime(0.027, start + 0.017)
        gain.linearRampToValueAtTime(0.023, start + length)
        gain.linearRampToValueAtTime(0, start + length + 0.04)
        osc.start(start)
        osc.stop(start + length + 0.05)
      }
      this.hiss(-0.1, delay, 2560, 0.09, length, 0.017)
    }
  }

  private reaction(m:Match,action:Highlight){
    const {cue,team}=action
    // Un tir tout de suite après l'entrée dans la surface ne fait pas
    // recommencer la montée de la tribune. Le résultat reste prioritaire.
    if(cue==='chance'&&this.clock-this.lastCall<1.1)return
    this.lastCall=this.clock
    const {index,text}=this.variants.next(m.stadium.id,cue)
    const delay=rand(.2,.5),from=this.clock+delay
    const x=(team?1:-1)*(m.pitch.halfLength*.46),z=-m.pitch.halfWidth-2.45
    this.caption={cue,team,index,text,actor:-1,x,from,until:from+(cue==='score'?2.25:1.55)}
    const ctx=this.context
    if(!this.enabled||!ctx||ctx.state!=='running'||!this.mix.crowd)return
    const now=ctx.currentTime
    // Fermer également les cris programmés mais encore en attente. Aucun
    // applaudissement ne doit subsister chez l'adversaire après un but.
    for(const {source,gain} of this.calls){
      gain.gain.setTargetAtTime(0,now,.014)
      source.stop(now+.055)
    }
    this.calls.clear()
    const play=(clip:AudioBuffer,level:number,lag=0,rate=1)=>{
      const source=ctx.createBufferSource(),panner=ctx.createStereoPanner(),gain=ctx.createGain()
      source.buffer=clip
      source.playbackRate.value=rate
      panner.pan.value=spatialPan(x,z)
      gain.gain.value=level
      source.connect(gain).connect(panner).connect(this.buses!.crowd)
      const group={source,gain,panner,x,z}
      this.calls.add(group)
      this.sources.add(source)
      source.onended=()=>{
        this.calls.delete(group)
        this.sources.delete(source)
        source.disconnect();gain.disconnect();panner.disconnect()
      }
      source.start(now+delay+lag)
    }
    const clip=this.buffers.get(recordingKey(m.stadium.id,cue,index))
    play(this.terrace.clip(ctx,m.stadium.id,cue,index),cue==='score'?.25:.16)
    // La prise régionale, si elle existe, se fond dans le même groupe.
    if(clip){
      play(clip,.43,.015)
      play(clip,.18,.067,.948)
      play(clip,.12,.096,1.057)
    }
    const bed=this.bed?.gain
    bed?.cancelScheduledValues(now)
    bed?.setTargetAtTime(.53,now+delay,.05)
    bed?.setTargetAtTime(1,now+delay+Math.max(1,clip?.duration??0),.24)
  }

  private effort(m:Match,cue:'effort'|'joy'|'strike'){
    const ctx=this.context!
    if(!this.mix.effects||cue==='effort'&&this.clock<this.nextEffort)return
    const id=cue==='joy'?m.goalPlayer:cue==='strike'?m.lastKicker:m.events.includes('boost')?m.boostPlayer:m.owner
    const player=m.players[id]
    const source=ctx.createBufferSource()
    source.buffer=this.terrace.clip(ctx,m.stadium.id,cue,(player?.id??0)%3)
    source.playbackRate.value=rand(.92,1.08)
    this.route(source,spatialPan(player?.x??m.ball.x,player?.z??m.ball.z)).gain.value=cue==='joy'?.115:.075
    source.start(ctx.currentTime+(cue==='joy'?.12:0))
    this.nextEffort=this.clock+.75
  }

  private lastStreet=-1
  private passing(m:Match){
    const time=streetClock.get(m)
    if(time===undefined||time===this.lastStreet)return
    const prev=this.lastStreet
    this.lastStreet=time
    if(prev<0||time-prev>.4||!this.mix.effects)return
    for(const r of routesFor(m.stadium.id,!m.hasKeepers)){
      const [hz,volume]=streetNoise(r.kind)
      if(!volume)continue
      const {x,z}=locateTraffic(r,time)
      const direction=r.reverse?-1:1
      if(x*direction>=-5&&locateTraffic(r,prev).x*direction<-5){
        for(let i=0;i<5;i++){
          const delay=i*2.5/r.speed,pan=spatialPan(x+2.5*i*direction,z)
          const gain=volume*(1-.26*Math.abs(i-2))
          if(r.kind==='cycle'){if(i===1||i===2)this.tone(pan,delay,hz,hz*.98,gain,.24)}
          else{
            this.hiss(pan,delay,hz*1.8,gain,.48,.15)
            this.tone(pan,delay,hz*(1.06-i*.02),hz*(1.04-i*.02),gain*.62,.43,.1)
          }
        }
      }
    }
  }

  private splash(x:number,z:number,power:number,ball:boolean){
    // Une source par impact, au plus deux encore audibles dans une mêlée.
    const ctx=this.context!
    if(ctx.currentTime<this.nextSplash)return
    this.nextSplash=ctx.currentTime+.115
    const source=ctx.createBufferSource()
    source.buffer=this.splashClip??=splashBuffer(ctx,this.noise!)
    source.playbackRate.value=(ball?1.13:.91)+.14*power+rand(-.045,.045)
    const gain=this.route(source,spatialPan(x,z),undefined,this.buses!.effects)
    gain.gain.value=(ball?.21:.26)*(.45+.55*power)
    source.start(ctx.currentTime)
  }

  private puddles(m:Match,stepped:boolean,dt:number){
    // Consommer aussi les contacts muets pour éviter une gerbe à la reprise.
    const audible=dt>0&&!this.paused&&this.enabled&&this.context?.state==='running'&&
      this.mix.effects>0&&m.phase==='play'&&!m.restartKind
    const b=m.ball,speed=Math.hypot(b.vx,b.vz)
    const rolling=b.y<=m.pitch.radius&&speed>.65&&wet(b.x,b.z)
    if(audible&&rolling&&!this.ballWet)this.splash(b.x,b.z,Math.min(1,speed/14),true)
    this.ballWet=rolling
    for(const p of m.players){
      const landed=p.id===m.active?stepped:steps.delete(p)
      if(!landed||!audible||p.jump&&p.dodge)continue
      const pace=Math.hypot(p.vx,p.vz)
      if(pace<=.65||pace>9)continue
      // Le calque récupère l'empreinte après le rendu. La lire sans la retirer.
      const foot=prints.get(p)
      if(!foot&&appuis.rig&&(!appuis.frais[p.id]||appuis.cache[p.id]))continue
      const x=foot?.x??(appuis.rig?appuis.x[p.id]:p.x)
      const z=foot?.z??(appuis.rig?appuis.z[p.id]:p.z)
      if(wet(x,z))this.splash(x,z,Math.min(1,pace/7),false)
    }
  }

  update(m: Match, dt: number,charge=0) {
    if (!this.inGame) return
    const runner = m.players[m.active]
    const stepped=steps.delete(runner)
    if(m.stadium.id==='douala')this.puddles(m,stepped,dt)
    if(this.paused)return
    if(!this.loop&&this.enabled)this.music(m)
    this.loop?.tick(this.mix.music>0&&this.enabled)
    this.clock += Math.max(0, Math.min(0.25, dt))
    this.current=m
    const highlight=this.highlights.reaction(m)
    if(highlight)this.reaction(m,highlight)
    if (!this.enabled || !this.context || this.context.state !== 'running') {
      if (m.phase === 'end') {
        this.inGame = false
        this.silence()
      }
      return
    }
    this.passing(m)
    for(const {panner,x,z} of this.calls)panner.pan.setTargetAtTime(spatialPan(x,z),this.context.currentTime,.04)
    const x = pan(m.ball.x)
    if(m.series.intro&&!this.called){
      this.called=true;this.whistle(true)
    }
    cueSpecial(m,charge,(at,a,b,v,d)=>this.tone(x,at,a,b,v,d),(at,hz,v,d)=>this.hiss(x,at,hz,v,d))
    effectCues(this.effectTone,this.effectHiss,this.clock)
    for (const event of m.events) {
      if(event==='rush'&&m.rush){
        const {team,club}=m.rush
        this.reaction(m,{team,cue:'special'})
        const f=plays[club].note
        const pulses=[3,2,1,3,4,2,5,3,1,1,2][club]
        const slide=[.42,.37,1.7,1.55,.85,1,.62,.52,2.6,1.9,1.3][club]
        const tail=[.21,.14,.3,.35,.28,.32,.11,.1,.47,.24,.12][club]
        for(let i=0;i<pulses;i++){
          const at=i*(club===6?.085:.12)
          this.tone(x,at,f*(1+.23*i),f*slide,.095,tail)
          this.hiss(x,at,640+130*club,club===7?.087:.033,.1)
        }
      }else if (event==='boost'){
        if(!m.events.includes('kick'))this.effort(m,'effort')
        // La note montante a laissé sa place au son de départ des effets
        // (SON.depart, SON.gardien) ; reste le souffle du vol, plus bas.
        this.hiss(x,0,1300,.12,.42)
      } else if (event==='penalty'||event==='out') {
        this.whistle(false)
        if(event==='penalty'&&m.spot){
          this.reaction(m,{team:m.spot.team,cue:'chance'})
          const stand=m.spot.team?-0.65:.65
          for(let i=0;i<3;i++)
            this.tone(stand,.47+.18*i,1540+i*98,1780+i*135,.016*this.mix.crowd,.26)
        }
      } else if (event === 'kick' || event === 'pass') {
        this.strike(x, event === 'kick' ? 1 : 0.59)
        if(event==='kick')this.effort(m,'strike')
      } else if (event === 'save') {
        this.strike(x,.36)
        this.hiss(x,.01,950,.12,.14)
        if(m.spot){
          this.tone(x,0,138,54,.16,.18)
          this.hiss(x,.04,1680,.15,.25,.035)
        }
      } else if (event === 'dodge') {
        this.hiss(x,0,1750,.13,.18)
        this.tone(x,.04,275,530,.038,.12)
      } else if (event === 'tackle') {
        this.effort(m,'effort')
        if (this.clock <= this.nextHit) continue
        this.nextHit = this.clock + 0.19
        this.strike(x, 0.37)
        this.hiss(x, 0, 1540, 0.22, 0.23, 0.016)
      } else if (event === 'post') {
        this.strike(x, 0.46)
        for (const [hz, gain] of [[491, 0.18], [1230, 0.115], [2070, 0.065]]) {
          this.tone(x, 0, hz, hz * 0.985, gain, 0.64)
        }
      } else if (event === 'grade') {
        // Maracana : deux coups secs pour une décision de l'arbitre, la tribune réagit.
        this.blow([0, .2], () => .11)
        this.tone(x, .32, 300, 220, .035 * this.mix.crowd, .55)
      } else if (event === 'refused') {
        // But refusé : un long coup de sifflet, puis la tribune retombe.
        this.blow([0], () => .5)
        this.tone(x, .2, 360, 180, .05 * this.mix.crowd, .8)
        this.hiss(x, .25, 900, .06 * this.mix.crowd, .7)
      } else if (event === 'goal') {
        this.hiss(x,0,3560,.108,.27)
        this.effort(m,'joy')
        this.jingle()
      } else if (event === 'end') {
        this.whistle(true)
        this.inGame = false
        this.bed?.gain.cancelScheduledValues(this.context.currentTime)
        this.bed?.gain.setTargetAtTime(0, this.context.currentTime, 0.34)
        for (const source of this.sources) {
          if (source instanceof AudioBufferSourceNode && source.loop) source.stop(this.context.currentTime + 1.8)
        }
      }
    }

    if (m.phase === 'play') {
      const speed = Math.hypot(runner.vx, runner.vz)
      if (stepped && speed > .65 && this.clock >= this.nextStep) {
        this.nextStep = this.clock + .105
        const pitch=1+(m.stadium.rebound-.46)*1.56
        this.hiss(pan(runner.x), 0, rand(420, 680)*pitch, 0.105, 0.12)
        this.hiss(pan(runner.x), 0.01, 1920, 0.051, 0.088)
      }
      if (this.clock >= this.nextChirp) {
        this.nextChirp = this.clock + rand(8, 17)
        const y = rand(-0.7, 0.7)
        this.tone(y, 0, 2590, 3560, 0.006, 0.18, 0.035)
        this.tone(y, 0.15, 3250, 2330, 0.005, 0.21, 0.028)
      }
    }
  }
}
