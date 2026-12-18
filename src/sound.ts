import { steps } from './sole.ts'
import { squads } from './squads.ts'
import { cueSpecial } from './specials/sound.ts'
import { type Match } from './match.ts'
import { CHANTS, Highlights, LocalCrowd, phrase, type Reaction } from './stadiumAudio.ts'

export const mixStorageKey='petit-goal.mix.v1'
export type Mix={music:number;crowd:number;effects:number}

// Tous les MP3 sont lus sur place. « pont » reste réservé à la détection du geste.
const lines = [
  'depart', 'sante', 'donne', 'ici', 'tourne', 'presse', 'vas', 'derriere', 'tire',
  'bien', 'poteau', 'but', 'dedans', 'repart', 'deux',
  'attention', 'frappe', 'gagne', 'fini',
] as const

type Line = typeof lines[number]
const words:Record<Line,string>={
  depart:'C’est parti !',sante:'La santé !',donne:'Je suis là, donne !',ici:'Ici !',
  tourne:'Fais tourner, gars !',presse:'On presse !',vas:'Vas-y !',derriere:'Derrière !',
  tire:'Vas-y, tire !',bien:'Bien joué !',poteau:'Ah, le poteau !',but:'Quel but !',
  dedans:'C’est dedans !',repart:'On repart !',deux:'Deux-zéro, on sort !',
  attention:'Attention !',frappe:'Quelle frappe !',gagne:'On a gagné !',fini:'C’est fini !'
}
export type Caption={text:string; x:number; actor:number; until:number; from:number; line?:Line; elapsed?:number}

type Voice = { source: AudioBufferSourceNode; gain: GainNode; until: number }
const rand = (low: number, high: number) => low + Math.random() * (high - low)
const pan = (x: number) => Math.max(-0.6, Math.min(0.6, x / 24))

// Une petite tribune. Chaque voix a sa hauteur, sa courbe d’intonation et son
// attaque. Stocker le résultat évite de lancer des dizaines d’oscillateurs par but.
function supporters(ctx: AudioContext) {
  const rate = 16000
  const clip = ctx.createBuffer(2, rate * 2, rate)
  for (let i = 0; i < 40; i++) {
    const channel = clip.getChannelData(i % 2)
    const offset = Math.floor(rand(0.02, 0.36) * rate)
    const length = Math.floor(rand(0.56, 1.59) * rate)
    const base = rand(207, 392) * Math.PI * 2 / rate
    const fall = rand(0.08, 0.40)
    let phase = rand(0, Math.PI)
    for (let j = 0; j < length; j++) {
      const t = j / length
      const volume = Math.min(1, 9 * t, 1.6 * (1 - t))
      const rise = Math.min(0.32, 1.8 * t)
      phase += base * (0.73 + rise - fall * t + 0.026 * Math.sin(phase * 0.025))
      const s = Math.sin(phase)
      const c = Math.cos(phase)
      // Les trois premiers harmoniques dessinent une voyelle ouverte.
      channel[offset + j] += 0.038 * volume * (0.76 * s + 1.6 * s * c + 0.37 * s * (4 * c * c - 1))
    }
  }
  return clip
}

// Une moto dans la rue derrière le terrain. Le régime monte légèrement puis
// la hauteur descend au passage. Le roulement est filtré pour rester lointain.
function motorcycle(ctx: AudioContext) {
  const rate = 12000
  const clip = ctx.createBuffer(1, 4 * rate, rate)
  const data = clip.getChannelData(0)
  let phase = 0, road = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    const distance = (t - 2) * 1.65
    const hz = 90 + 13 * Math.sin(t * 0.87) + 1.4 * Math.sin(t * 12)
    phase += 2 * Math.PI / rate * (hz - 5 * Math.tanh(3 * distance))
    road += 0.24 * (rand(-1, 1) - road)
    const motor = 0.37 * Math.sin(phase) + 0.28 * Math.sin(2 * phase) + 0.13 * Math.sin(3 * phase)
    const envelope = Math.sin(Math.PI * t / 4) / Math.sqrt(1 + distance * distance)
    data[i] = envelope * (motor + 0.32 * road)
  }
  return clip
}

/** Effets, ambiance et répliques locales. Le jeu reste utilisable sans Web Audio. */
export class Sound {
  caption:Caption|null=null
  private spoken?:{caption:Caption;at:number}
  get speech(){
    const cue=this.caption
    if(!cue||this.clock<cue.from||this.clock>=cue.until)return null
    // L'horloge du lecteur est la référence sonore, celle de la simulation
    // prend le relais en mode muet ou si le MP3 n’est pas encore chargé.
    cue.elapsed=this.spoken?.caption===cue&&this.context&&this.enabled
      ? this.context.currentTime-this.spoken.at : this.clock-cue.from
    return cue
  }
  private current?:Match

  private url: (path: string) => string
  private context?: AudioContext
  private buses?:Record<keyof Mix,GainNode>
  private highlights=new Highlights()
  private local=new LocalCrowd()
  private ownCrowd=false
  private lastCall=-5
  readonly mix:Mix={music:0,crowd:1,effects:1}
  setMix(next:Partial<Mix>){
    for(const key of ['music','crowd','effects'] as const){
      const value=next?.[key]
      if(typeof value!=='number'||!Number.isFinite(value))continue
      this.mix[key]=Math.min(1,Math.max(0,value))
      if(this.context&&this.buses)this.buses[key].gain.setTargetAtTime(this.mix[key],this.context.currentTime,.015)
    }
    if(!this.mix.crowd)this.local.stop()
  }
  private unlockEvents?: AbortController
  private output?: GainNode
  private noise?: AudioBuffer
  private cheer?: AudioBuffer
  private engine?: AudioBuffer
  private buffers = new Map<Line, AudioBuffer>()
  private sources = new Set<AudioScheduledSourceNode>()
  private bed?: GainNode
  private speaking?: Voice
  private enabled = false
  private paused = false
  private inGame = false
  private clock = 0
  private nextVoice = 0
  private nextChirp = 0
  private nextTraffic = 0
  private nextStep = 0
  private lastVoice?: Line
  private intro?: Line
  private previousOwner = -1
  private previousReceiver = -1
  private previousPhase: Match['phase'] = 'play'
  private held = 0
  private nextHit = 0
  private called=false
  private goals = 0
  private shotRange = 0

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
        this.cheer = supporters(ctx)
        this.context = ctx
        for (const line of lines) void this.load(line, ctx)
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

  private async load(line: Line, ctx: AudioContext) {
    try {
      const resource = this.url('voices/' + line + '.mp3')
      const res = await fetch(resource, { mode: 'same-origin', redirect: 'error' })
      if (!res.ok) return
      this.buffers.set(line, await ctx.decodeAudioData(await res.arrayBuffer()))
    } catch {
      // Une réplique manquante ou un décodeur indisponible ne bloque pas le jeu.
    }
  }

  start(m: Match) {
    this.stop()
    this.current=m
    this.inGame = true
    this.highlights=new Highlights()
    this.lastCall=-5
    this.clock = this.held = this.nextVoice = this.nextHit = this.nextStep = 0
    this.nextChirp = rand(3, 7)
    this.previousOwner = m.owner
    this.previousReceiver = m.receiver
    this.previousPhase = m.phase
    this.called=false
    this.goals = this.shotRange = 0
    this.lastVoice = undefined
    if(this.enabled && this.context){
      this.unlock()
      this.ambience()
      if(!m.series.intro){this.whistle(false);this.jingle()}
    }
    this.intro = m.shootout ? undefined : !m.shootout && m.options.rule === 'timed' ? 'sante' : 'depart'
    this.opening()
  }

  private opening() {
    if (this.intro && (this.clock > 1.15 || this.say(this.intro, 0, 0.19))) this.intro = undefined
  }

  pause(paused: boolean) {
    this.paused = paused
    if(paused)this.local.stop()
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

  private silence() {
    this.unlockEvents?.abort()
    this.unlockEvents = undefined
    this.intro = undefined
    this.spoken=undefined
    this.speaking = undefined
    this.local.stop()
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
    this.nextTraffic = this.clock + rand(15, 27)
    const place=this.current?.stadium.id??'biyem'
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

  private traffic() {
    const ctx = this.context!
    const id=this.current?.stadium.id??'biyem'
    const rate=CHANTS[id].traffic
    if(!rate){this.nextTraffic=Infinity;return}
    if(id==='paris'||id==='tokyo'){
      this.ownCrowd=true
      // Joints de rail en déplacement stéréo et freinage harmonique.
      for(let k=0;k<24;k++)this.hiss(-.75+k*.06,k*.104,480+(k%2)*260,.029,.179)
      this.tone(.38,1.04,id==='paris'?487:528,344,.009,1.62,.41)
      this.ownCrowd=false
      this.nextTraffic=this.clock+rand(22,34);return
    }
    const clip = this.engine ??= motorcycle(ctx)
    const bike = ctx.createBufferSource()
    bike.buffer = clip
    bike.playbackRate.value = rate * rand(0.93, 1.08)
    const side = Math.random() < 0.5 ? -0.64 : 0.64
    this.route(bike, side, undefined, this.bed, clip.duration / bike.playbackRate.value).gain.value = 0.014
    bike.start()
    this.nextTraffic = this.clock + rand(36, 61)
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
    const ctx = this.context!
    for (const delay of final ? [0, 0.215, 0.63] : [0]) {
      const start = ctx.currentTime + delay
      const length = !final ? 0.17 : delay>0 ? .315 : .095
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

  private crowd() {
    this.jingle()
    this.ownCrowd=true
    const cheer = this.context!.createBufferSource()
    cheer.buffer = this.cheer!
    cheer.playbackRate.value = rand(0.94, 1.09)
    this.route(cheer, 0).gain.value = 0.185
    cheer.start()
    // Cris lointains et claquements de mains irréguliers à plusieurs positions.
    for (const side of [-0.69, 0.6]) {
      this.hiss(side, 0, 680, 0.096, 2.2, 0.32, 1.35)
      this.hiss(side, 0.07, 1370, 0.042, 2.25, 0.32, 1.7)
      for (let i = 0; i < 5; i++) {
        this.hiss(side, rand(0.03, 0.28), rand(410, 1200), 0.05, rand(0.9, 1.8), rand(0.12, 0.35), 9)
      }
    }
    for (let i = 0; i < 20; i++) {
      const delay = rand(0.19, 1.63)
      this.hiss(rand(-0.9, 0.9), delay, rand(980, 1700), 0.09 * (1 - 0.39 * delay), 0.073, 0.002)
    }
    this.ownCrowd=false
  }

  private reaction(m:Match,key:Reaction){
    const goal=key==='goal'
    // Les buts de Chez Mado et les appels de partenaires gardent les prises
    // originales. Les actions du public ont un texte local, même son coupé.
    if(m.stadium.id==='biyem'&&(goal||m.events.includes('post')))return
    if(!goal&&(this.clock-this.lastCall<1.6||(this.caption&&this.clock<this.caption.until)))return
    const text=phrase(m.stadium.id,key)
    const from=this.clock+.04
    this.caption={text,actor:-1,x:m.ball.x,from,until:from+1.5}
    this.lastCall=this.clock
    this.nextVoice=from+rand(3.2,5.4)
    const ctx=this.context
    if(!this.enabled||!ctx||ctx.state!=='running')return
    if(goal&&this.speaking){
      this.speaking.gain.gain.setTargetAtTime(0,ctx.currentTime,.01)
      this.speaking.source.stop(ctx.currentTime+.04)
    }
    this.local.stop()
    this.local.say(text,CHANTS[m.stadium.id].locale,this.mix.crowd)
  }

  private say(line: Line, x: number, delay = 0, goal = false, actor = -1) {
    const ctx = this.context!
    const canPlay = this.enabled && ctx?.state==='running'
    if(this.caption && this.clock < this.caption.until && !goal && line!=='gagne' && line!=='fini')return false
    if (actor<0 && ['tourne','derriere','tire','presse','vas','attention','bien','repart'].includes(line) && this.current){
      const options=this.current.players.filter(p=>p.team===0&&p.id!==this.current!.owner)
      const chosen=options.find(p=>p.id%3===(['bien','presse'].includes(line)?1:2))??options[0]
      actor=chosen?.id??-1
      if(chosen)x=pan(chosen.x)
    }
    const from=this.clock+delay
    const buffer=canPlay?this.buffers.get(line):undefined
    const at=canPlay?ctx.currentTime+delay:0
    if(buffer&&this.speaking&&this.speaking.until>at&&!goal)return false
    this.caption={line,text:words[line],x:x*24,actor,from,until:from+Math.max(buffer?.duration??0,words[line].length>13?1.65:1.22)}
    this.lastVoice=line
    this.nextVoice=from+rand(3.2,5.5)
    if(!canPlay)return true
    if (!buffer) return true
    if (this.speaking && this.speaking.until > at) {
      if (!goal) return false
      this.speaking.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.016)
      this.speaking.source.stop(ctx.currentTime + 0.07)
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const gain = this.route(source,x*.60,undefined,this.buses![actor<0?'crowd':'effects'])
    if(actor<0)source.playbackRate.value=rand(.97,1.025)
    gain.gain.value = goal ? 1.08 : 0.93
    source.start(at)
    this.spoken={caption:this.caption,at}
    this.speaking = { source, gain, until: at + buffer.duration/source.playbackRate.value }
    this.lastVoice = line
    this.nextVoice = this.clock + delay + buffer.duration + rand(3.6, 6.1)
    const bed = this.bed?.gain
    bed?.cancelScheduledValues(ctx.currentTime)
    bed?.setTargetAtTime(0.5, ctx.currentTime, 0.05)
    bed?.setTargetAtTime(1, at + buffer.duration, 0.23)
    return true
  }

  private situation(m: Match) {
    if (m.shootout || this.intro || m.restartKind || m.owner < 0 || this.clock < this.nextVoice) return
    const p = m.players[m.owner]
    let cue: Line | undefined
    let x = p.x, actor=-1
    if (this.previousReceiver === p.id && p.team === 0) {
      cue = 'bien'
    } else if (p.team === 1 && p.x < -6 && this.held > 0.2) {
      cue = 'attention'
    } else if (this.held > 0.62 && p.team === 1) {
      cue = 'presse'
    } else if (p.team === 0 && this.held > 0.45) {
      const rivals = m.players.filter(q => q.team !== p.team)
      const helper = m.players.find(q => q.team === 0 && q.id !== p.id &&
        rivals.every(r => Math.hypot(r.x - q.x, r.z - q.z) > 2.3))
      if (p.x > 7.6 && Math.abs(p.z) < 4.2) cue = 'tire'
      else if (rivals.some(r => r.x < p.x && Math.hypot(r.x - p.x, r.z - p.z) < 2.6)) cue = 'derriere'
      else if (rivals.every(r => r.x < p.x || Math.abs(r.z - p.z) > 3 || r.x - p.x > 6)) cue = 'vas'
      else if (helper) {
        cue = this.lastVoice === 'donne' || (this.lastVoice !== 'ici' && Math.random() < 0.38) ? 'ici' : 'donne'
        x = helper.x;actor=helper.id
      } else if (this.held > 1.1) cue = 'tourne'
    }
    if (cue && cue !== this.lastVoice) this.say(cue, pan(x),0,false,actor)
  }

  private fullTime(won:number){
    this.whistle(true)
    if(won>0)this.crowd()
    else if(won<0){
      this.ownCrowd=true
      for(let i=0;i<4;i++)this.tone((i-2)/3,.3+.17*i,1590+i*83,1170+i*42,.023,.55)
      this.ownCrowd=false
    }else{
      this.ownCrowd=true
      this.hiss(0,.24,510,.082,1.26,.15)
      this.ownCrowd=false
    }
  }
  update(m: Match, dt: number,charge=0) {
    if (!this.inGame || this.paused) return
    this.clock += Math.max(0, Math.min(0.25, dt))
    this.current=m
    const highlight=this.highlights.reaction(m)
    if(highlight)this.reaction(m,highlight)
    if (!this.enabled || !this.context || this.context.state !== 'running') {
      this.opening()
      this.held=this.previousOwner===m.owner?this.held+dt:0
      if(m.events.includes('goal')&&m.stadium.id==='biyem'){
        const two=m.options.rule==='sunday'&&Math.max(...m.score)===2&&Math.min(...m.score)===0
        this.say(two?'deux':this.goals++%2?'dedans':'but',pan(m.ball.x),.04,true)
      }else if (m.events.includes('post'))this.say('poteau',pan(m.ball.x))
      else if(m.phase==='play' && !m.restartKind) this.situation(m)
      this.previousOwner=m.owner;this.previousReceiver=m.receiver;this.previousPhase=m.phase
      if (m.phase === 'end') {
        this.inGame = false
        this.silence()
      }
      return
    }
    this.opening()
    this.held = this.previousOwner === m.owner ? this.held + dt : 0
    const x = pan(m.ball.x)
    if (m.owner >= 0) this.shotRange = 0
    if(m.series.intro&&!this.called){
      this.called=true;this.fullTime(0)
    }
    cueSpecial(m,charge,(at,a,b,v,d)=>this.tone(x,at,a,b,v,d),(at,hz,v,d)=>this.hiss(x,at,hz,v,d))
    for (const event of m.events) {
      if (event==='boost'){
        const skill=m.techniques[m.boostPlayer]
        if(skill&&!m.shootout&&!m.penaltyActive){
          const ground=squads[skill.team].home as keyof typeof CHANTS
          this.local.say(skill.cry,CHANTS[ground].locale,this.mix.crowd,true)
        }
        this.tone(x,0,175,740,.07,.27)
        this.hiss(x,0,1300,.18,.42)
      } else if (event==='penalty'||event==='out') {
        this.whistle(false)
      } else if (event === 'kick' || event === 'pass') {
        this.strike(x, event === 'kick' ? 1 : 0.59)
        this.shotRange = event === 'kick' ? Math.hypot(Math.sign(m.ball.vx) * m.pitch.halfLength - m.ball.x, m.ball.z) : 0
      } else if (event === 'save') {
        this.shotRange=0
        this.strike(x,.36)
        this.hiss(x,.01,950,.12,.14)
        if(m.spot){
          this.tone(x,0,138,54,.16,.18)
          this.hiss(x,.04,1680,.15,.25,.035)
          this.ownCrowd=true;this.hiss(0,.16,690,.095,.88,.12);this.ownCrowd=false
        }
      } else if (event === 'dodge') {
        this.hiss(x,0,1750,.13,.18)
        this.tone(x,.04,275,530,.038,.12)
      } else if (event === 'tackle') {
        this.shotRange = 0
        if (this.clock <= this.nextHit) continue
        this.nextHit = this.clock + 0.19
        this.strike(x, 0.37)
        this.hiss(x, 0, 1540, 0.22, 0.23, 0.016)
      } else if (event === 'post') {
        this.strike(x, 0.46)
        for (const [hz, gain] of [[491, 0.18], [1230, 0.115], [2070, 0.065]]) {
          this.tone(x, 0, hz, hz * 0.985, gain, 0.64)
        }
        if (this.clock > this.nextVoice - 2.4 && this.lastVoice !== 'poteau') this.say('poteau', x, 0.11)
      } else if (event === 'goal') {
        this.intro = undefined
        this.hiss(x,0,3560,.108,.27)
        this.goals++
        this.crowd()
        const two = m.options.rule === 'sunday' && Math.max(...m.score) === 2 && Math.min(...m.score) === 0
        const line = two ? 'deux' : this.shotRange > 8 && this.lastVoice !== 'frappe'
          ? 'frappe' : this.goals % 2 ? 'but' : 'dedans'
        if(m.stadium.id==='biyem')this.say(line, x, 0.11, true)
      } else if (event === 'end') {
        const scores=m.shootout?m.penaltyScore:m.score
        this.fullTime(scores[0]-scores[1])
        this.inGame = false
        const afterVoice = (this.speaking?.until ?? 0) - this.context.currentTime + 0.08
        const score=m.shootout?m.penaltyScore:m.score
        this.say(score[0] > score[1] ? 'gagne' : 'fini', 0, Math.max(0.89, afterVoice))
        this.bed?.gain.cancelScheduledValues(this.context.currentTime)
        this.bed?.gain.setTargetAtTime(0, this.context.currentTime, 0.34)
        for (const source of this.sources) {
          if (source instanceof AudioBufferSourceNode && source.loop) source.stop(this.context.currentTime + 1.8)
        }
      }
    }

    if (m.phase === 'play') {
      if (!m.shootout && this.previousPhase === 'goal' && this.goals % 3 === 2) this.say('repart', 0, 0.15)
      else this.situation(m)
      const runner = m.players[m.active]
      const speed = Math.hypot(runner.vx, runner.vz)
      if (steps.delete(runner) && speed > .65 && this.clock >= this.nextStep) {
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
      if (this.clock >= this.nextTraffic && this.inGame && this.bed && !m.shootout && !m.restartKind &&
        !m.events.length && this.clock >= (this.caption?.until ?? 0) &&
        this.context.currentTime >= (this.speaking?.until ?? 0)) this.traffic()
    }
    this.previousPhase = m.phase
    this.previousReceiver = m.receiver
    this.previousOwner = m.owner
  }
}
