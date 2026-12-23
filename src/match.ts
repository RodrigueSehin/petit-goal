import {limitX} from './perimeter.ts'
import {EXTRA_SECONDS,matchRules,type MatchRules} from './matchRules.ts'
// Simulation autonome. Les distances sont en mètres, les durées en secondes.
// +x va vers la cage adverse, +z vers la ligne de touche proche de la caméra.
import {plays,type Small,type Link,type Rush} from './combos.ts'
import {interpret,trickFrame,type Flick,type Trick,type Skill} from './gestes.ts'
import { attendants, Delivery, origins, returnHome, type Attendant, type Retrieval } from './retrieval.ts'
import { SIGNATURES } from './signatures.ts'
import { signature } from './specials/catalog.ts'
import { layout, setTeamSize } from './layout.ts'
import { inZone, outOfZone } from './maracanaZones.ts'
import { Discipline, GRADE, type Grade } from './discipline.ts'
import { type Flight,passFlight,shotFlight,bendFlight,bounceFlight } from './specials/flight.ts'
import { type Move,begin,carry,carryOffset } from './specials/play.ts'
import { MatchReport } from './ui/report.ts'
import { BALL_RADIUS, ENTRY, RUNUP, autoDive, autoShot, cleanDive, cleanShot, fly, keeperAt, newSpot, trajectory,
  type Dive, type PenaltyShot, type Spot } from './shootout/physics.ts'
import { composure } from './shootout/series.ts'
import { Series, verdict } from './shootout/series.ts'

import { bounce, MINI_STADIUM, puddleDepth, stadiumById, wet, type StadiumId } from './stadiums.ts'

export type Side = 0 | 1
export type MatchOptions = {
  difficulty: 0 | 1 | 2
  control: 'team' | 'solo'
  rule: 'timed' | 'mini' | 'maracana'
  rules?: MatchRules
  seed?: number
  stadium?: StadiumId
  duo?: 'versus' | 'coop'
  cupRound?: number
  classicPenalties?: boolean // relecture des entrées 0.6.0
  /** Météo choisie (Maracana) : sans pluie, pluie tout le match, ou tirage selon la saison. */
  weather?: 'dry' | 'rain'
  /** Saison (Maracana) : la saison des pluies rend les averses plus fréquentes. */
  season?: 'dry' | 'wet'
}
export type Input = {
  x: number; z: number; pass: boolean; shoot: boolean; sprint: boolean; swap: boolean
  team?:boolean; callRun?:boolean; heel?:boolean
  gesture?:Skill; flick?:Flick; keeper?:boolean; pick?:number
  boost?: boolean; through?: boolean; lob?: boolean
  skipEntry?:boolean; shot?:PenaltyShot; dive?:Dive; line?:number; feint?:boolean
  sight?:{u:number;v:number;power:number;type?:PenaltyShot['type']}
}
type PassType = 'normal' | 'through' | 'lob'
export type MatchEvent = 'grade' | 'refused' | 'zone' | 'combo' | 'rush' | 'trick' | 'pass' | 'kick' | 'tackle' | 'dodge' | 'post' | 'goal' | 'end' | 'out' | 'penalty' | 'boost' | 'miss' | 'save'
export type RestartKind = 'throw' | 'goalKick' | 'corner' | 'penalty'
type XZ = { x: number; z: number }
type Body = XZ & { vx: number; vz: number }
export type Player = Body & {
  id: number; team: Side; fx: number; fz: number; kick: number
  // Minuteurs individuels. Le tacle engage le joueur même s’il rate.
  evade?: number; jump?: boolean; dodge?: number; sprinting?: boolean
  slide?: number; stumble?: number; tackleFoot?: number
  press: number; lunge: number; cooldown: number; recovery: number
  // Vitesse souhaitée par l’IA entre deux décisions.
  dx: number; dz: number; think: number
}

export const PITCH = {
  halfLength: 21, halfWidth: 12, goalHalfWidth: 2.9, crossbar: 2.6, radius: 0.18,
  spot: 14, boxDepth: 5, boxHalfWidth: 4.5,
} as const
export const SMALL_PITCH = {
  ...PITCH, halfLength: 18, halfWidth: 10, goalHalfWidth: 0.825, crossbar: 0.85, spot: 11,
} as const
// Maracana : 44 × 22 m, cages de 3 × 2 m. La ligne de 6 m borde la zone interdite.
export const MARACANA_PITCH = {
  ...PITCH, halfLength: 22, halfWidth: 11, goalHalfWidth: 1.5, crossbar: 2, spot: 0,
  boxDepth: 6, boxHalfWidth: 4.5,
} as const
export type Pitch = { readonly [K in keyof typeof PITCH]: number }
export const DURATION = 180
export const RUSH_RATE = .6
export const BOOST_COOLDOWN = 12
export const CELEBRATION = 3.55
const CONTACT = 0.83
// Repère d’origine pour conserver les proportions du duel sur penalty.
const PENALTY_BASE = 1.8
const KEEPER_SKILLS = [
  { reaction: 0.33, speed: 2.45 },
  { reaction: 0.27, speed: 3.45 },
  { reaction: 0.215, speed: 4.3 },
]
const THROW_WINDUP = 0.48
const THROW_FOLLOW = 0.34
const CORNER_FOLLOW = 0.28
const DROP_GRAVITY = 26 // Accélération supplémentaire de la Feuille morte (m/s²).
const R = PITCH.radius
const STEP = 1 / 120
// Chaque niveau ajuste la perception, les appels, la finition et le risque pris
// au duel. Les mêmes lois de mouvement et de contact s’appliquent à tous les joueurs.
const SKILLS = [
  { think: 0.255, run: 3.6, wait: 0.73, range: 5.2, error: 3.40, challenge: 0.34, support: 3.3 },
  { think: 0.155, run: 4.50, wait: 0.43, range: 7.3, error: 2.13, challenge: 0.67, support: 4.3 },
  { think: 0.085, run: 5.45, wait: 0.26, range: 8.5, error: 1.25, challenge: 0.92, support: 5.2 },
]
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const norm = Math.hypot
const distance = (a: XZ, b: XZ) => norm(a.x - b.x, a.z - b.z)
// Les six premiers identifiants restent les mêmes sur les deux terrains.
// En grand but, Nono et Grâce prennent la troisième place de champ.
export const side = (id: number): Side => layout.size > 3 ? (id < layout.size ? 0 : 1) : id < 3 || id === 6 ? 0 : 1
const green = (id: number) => id >= 0 && side(id) === 0
const fieldSlot = (id: number) => layout.size > 3 ? id % layout.size : id >= 6 ? 2 : id % 3
const SHOOTERS = [[0, 1, 6, 2], [3, 4, 7, 5]] as const
const direction = (team: Side) => team === 0 ? 1 : -1
const keeperId = (team: Side) => team * 3 + 2
const defaultInput: Input = { x: 0, z: 0, pass: false, shoot: false, swap: false, sprint: false }

// Placement de départ à six, dans la moitié du camp : avant, deux ailiers, deux milieux, un arrière.
const MARACANA_START = [[-6.3, 0], [-4.5, -6], [-4.5, 6], [-10, -3.4], [-10, 3.4], [-15, 0]] as const
function spawn(id: number, attack: Side): Player {
  const team = side(id)
  const dir = direction(team)
  const wing = fieldSlot(id)
  const onBall = team === attack && wing === 0
  const six = layout.size > 3
  const x = onBall ? -0.61 : six ? MARACANA_START[wing][0] : wing === 0 ? -6.3 : wing === 1 ? -4.5 : -7.5
  return {
    id, team, x: dir * x, z: six ? MARACANA_START[wing][1] : wing === 0 ? 0 : wing === 1 ? -4.45 : 4.45, vx: 0, vz: 0,
    fx: dir, fz: 0, kick: 0, press: 0, lunge: 0, cooldown: 0, recovery: 0,
    dx: 0, dz: 0, think: 0,
    // Prévoir les durées dès la création. À la première esquive, passer d'un
    // entier à des fractions de seconde forçait V8 à recompiler le rendu.
    evade: undefined, dodge: undefined, stumble: undefined, slide: undefined,
  }
}

export class Match {
  readonly options: MatchOptions
  readonly rules: MatchRules
  readonly players: Player[]
  readonly attendants: Attendant[]
  retrieval: Retrieval | null = null
  private delivery?: Delivery
  get stadium(){ return stadiumById(this.options.stadium) }
  readonly ball: Body & { y: number; vy: number } = { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0 }
  readonly score: [number, number] = [0, 0]
  readonly penaltyScore: [number, number] = [0, 0]
  readonly penaltyShots: [number, number] = [0, 0]
  readonly report = new MatchReport()
  readonly series: Series
  shootout = false
  // En Petit Poto les six mêmes joueurs passent sur le grand but pour
  // la séance. La relecture et l'invité suivent le même indicateur.
  // La séance de tirs au but de la Maracana se joue aussi sans gardien.
  get hasKeepers() { return this.options.rule === 'timed' || this.shootout && !this.maracana }
  get maracana() { return this.options.rule === 'maracana' }
  get pitch(): Pitch { return this.maracana ? MARACANA_PITCH : this.hasKeepers ? PITCH : SMALL_PITCH }
  get goalHalfWidth() { return this.pitch.goalHalfWidth }
  get crossbar() { return this.pitch.crossbar }
  training = false
  warmup = false
  warmupGoalTime = 0
  trainingSpeed: number[]
  private roaming = false
  private exitReady = true
  private backPassHeld = false
  private backPassAngle = 0
  private get X() { return this.pitch.halfLength }
  private get Z() { return this.pitch.halfWidth }
  private get boxX() { return this.X - this.pitch.boxDepth }
  private get keeperHome() { return this.X - 0.92 }
  /** Événements depuis le dernier update. Lire avant l’appel suivant. */
  readonly events: MatchEvent[] = []
  phase: 'play' | 'goal' | 'end' = 'play'
  time = 0
  secondHalf = false
  extraTime = false
  interval = 0
  owner = 0
  active = 0
  secondActive = -1
  private secondKeys = { ...defaultInput }
  private secondLock = 0
  private awayRoaming = false
  private secondBuffer = 0
  private secondAction = { ...defaultInput }
  private secondPassAim: XZ = { x: 0, z: 0 }
  private secondShotAim: XZ = { x: 0, z: 0 }
  private awayBackPass = false
  scorer = -1
  goalPlayer = -1
  receiver = -1
  restartKind: RestartKind | null = null
  restartTeam = -1
  restartPlayer = -1
  restartTime = 0
  throwWindup = 0
  throwAim = -1
  private calls: {runner:Player, x:number,z:number,speed:number}[] = []
  thrower = -1
  throwTime = 0
  keeper = -1
  penaltyAim = 0
  missTime = 0
  boostCooldown = 0
  boosted = false
  boostPlayer = -1
  private awayCooldown = 0
  techniques=SIGNATURES.slice()
  readonly moves:(Move|null)[]=[null,null]
  private flight?:Flight
  private reprise=-1
  private repriseAim=0
  private sinceBounce=1
  galleryPeer=-1
  preparation?:{id:number,load:number,target:number,aim:number}
  private dropAt?: number
  private receiverTime = 1.55
  private cornerTaker = -1
  private cornerTime = 0
  private penaltyFlight = false
  private keeperChoice = 0
  private dives = [0, 0]
  private threatTime = [0, 0]
  private caught = false
  private penaltyTeam: Side = 0
  private lockedThrow: { receiver: number; fast: boolean } | null = null
  private curve = 0
  private seed: number
  // Tirage du décor, indépendant des décisions de l’IA et des frappes.
  weatherSeed: number
  // Temps de jeu cumulé en pas entiers, hors pauses et remises en jeu.
  private elapsed = 0
  // Secondes écoulées depuis le dernier changement de possession ou la frappe.
  private age = 0
  private celebration = 0
  private switchLock = 0
  private switches=[0,1].map(()=>({manual:-500,auto:-500,index:0,order:[] as number[],carry:-500,dx:0,dz:0,
    presser:-1,pressX:0,pressZ:0}))
  playTick=0
  meter:[number,number]=[0,0]
  teamUsed:[boolean,boolean]=[false,false]
  link:Link|null=null
  rush:Rush|null=null
  comboResult:Small|'team'|null=null
  contactMove?:{id:number;style:'head'|'volley'|'heel'|'strike';until:number}
  private releaseLimit=0
  trick:Trick|null=null
  private availableTrick=[0,0]
  private lastKick = -1
  readonly discipline = new Discipline(12)
  /** Endurance de chaque corps à la Maracana, de 1 (frais) à 0 (épuisé). Un joueur fatigué court moins vite. */
  readonly stamina: number[] = Array(12).fill(1)
  /** Corps revenus en jeu après leur temps hors du terrain pendant le dernier update (remplacement à faire). */
  readonly rejoined: number[] = []
  get lastCard() { return this.discipline.last }
  // Position du ballon à la dernière frappe : le tir doit partir de l'intérieur des 9 m (Maracana).
  private kickFrom: { x: number; z: number } | null = null
  // Un attaquant se trouvait dans la zone des 6 m au moment de la frappe (Maracana).
  private kickInZone = false
  /** Dernier but refusé et sa raison, pour l'annonce : tir hors des 9 m ou attaquant dans la zone des 6 m. */
  refusal: { reason: 'nine' | 'zone'; team: Side } | null = null
  // Le ballon reste un instant au fond du filet avant la remise en jeu d'un but refusé.
  private refusedTime = 0
  private penaltyBounces = 0
  private foulCooldown = 0
  get lastKicker(){return this.lastKick}
  private call = 0
  private buffer = 0
  private bufferedShot = false
  private bufferedBoost = false
  private bufferedPass: PassType = 'normal'
  private passStyle={callRun:false,heel:false,x:0}
  private passAim: XZ = { x: 0, z: 0 }
  private shotAim: XZ = { x: 0, z: 0 }
  private passTarget: XZ | null = null
  private stridePhase = 0
  private kickoffTime = 0
  private kickoffPending = true
  private closingDefender = -1
  private challengeAfter = 0
  private remainder = 0
  private pending = { ...defaultInput }

  get penaltyActive() {
    return this.restartKind === 'penalty' || this.penaltyFlight || this.missTime > 0
  }

  get dribblePhase() { return this.stridePhase }

  /** L’engagement est protégé tant que le porteur vert n’a pas joué.
   * Les séquences de démonstration peuvent démarrer directement en jeu. */
  get awaitingKickoff(): boolean {
    return this.kickoffPending && this.phase === 'play' && !this.training && !this.restartKind &&
      !this.penaltyActive && !this.shootout && (this.owner === 0 || this.versus && this.owner === layout.size) && this.ball.x === 0 && this.ball.z === 0
  }

  // Pendant un penalty, seul « keeper » désigne le gardien du duel.
  isKeeper(id: number): boolean {
    return this.hasKeepers && (id === 2 || id === 5) && !this.penaltyActive && !this.shootout
  }

  /** Sortie volontaire, y compris la course de retour sans ballon. */
  keeperRoaming(id: number): boolean {
    return ((this.roaming && id === 2) || (this.awayRoaming && id === 5)) && this.isKeeper(id)
  }

  keeperDive(id: number): number {
    return this.isKeeper(id) ? this.dives[side(id)] : 0
  }

  // Après une parade humaine la balle reste en main jusqu'au choix
  // de relance. Une passe en retrait arrive directement dans la course.
  get catchPose(): number {
    if (!this.caught || !this.isKeeper(this.owner)) return 0
    const end = this.owner === this.active || this.owner === this.secondActive ? 3 : 0.74
    return clamp((end - this.age) / 0.26, 0, 1)
  }

  private get versus() { return this.options.duo === 'versus' }

  get secondBoost() {
    return !this.retrieval && this.secondActive >= 0 && this.owner === this.secondActive && this.phase === 'play' &&
      !this.shootout && !this.penaltyActive && (this.versus ? this.awayCooldown : this.boostCooldown) <= 0 &&
      (!this.restartKind || (this.restartKind === 'goalKick' && this.isKeeper(this.secondActive)))
  }

  // Complément de l’instantané public, uniquement pour le rendu chez l’invité.
  get duoPose() {
    return {
      away: this.awayCooldown, running: this.roaming, returning: this.awayRoaming,
      caught: this.caught, flight: this.penaltyFlight, age: this.age, stride: this.stridePhase,
      green: this.dives[0], red: this.dives[1], pending: this.kickoffPending
    }
  }

  set duoPose(pose:{
    away:number, running:boolean, returning:boolean, caught:boolean, flight:boolean,
    age:number, stride:number, green:number, red:number, pending:boolean
  }) {
    if (!this.options.duo) return
    this.awayCooldown = pose.away
    this.roaming = pose.running
    this.awayRoaming = pose.returning
    this.caught = pose.caught
    this.penaltyFlight = pose.flight
    this.age = pose.age
    this.stridePhase = pose.stride
    this.dives[0] = pose.green
    this.dives[1] = pose.red
    this.kickoffPending = pose.pending
  }

  get canBoost(): boolean {
    return !this.retrieval && this.phase === 'play' && this.owner === this.active && green(this.owner) &&
      !this.shootout && !this.penaltyActive && this.boostCooldown <= 0 &&
      (!this.restartKind || (this.restartKind === 'goalKick' && this.isKeeper(this.active)))
  }

  get keeperRelease(): number {
    return this.caught && this.phase === 'play' && !this.restartKind && this.owner === this.active && this.isKeeper(this.active) && !this.roaming
      ? Math.max(0, 3 - this.age) : 0
  }

  constructor(options: MatchOptions = { difficulty: 1, control: 'team', rule: 'timed' }) {
    setTeamSize(options.rule === 'maracana' ? 6 : 3)
    this.rules = matchRules(options.rule,options.rules,options.cupRound!==undefined)
    this.options = { ...options }
    if(options.rules)this.options.rules = { ...this.rules }
    if(!options.stadium&&options.rule==='mini')this.options.stadium=MINI_STADIUM.id
    this.seed = options.seed ?? (Math.random() * 4294967296) >>> 0
    this.weatherSeed = this.seed >>> 0
    this.series = new Series(options.rule === 'mini')
    const count = this.maracana ? 12 : this.hasKeepers ? 8 : 6
    // Chaque corps garde le geste de l'un des trois joueurs de champ de son club.
    if (this.maracana) {
      this.techniques = Array.from({ length: count }, (_, id) => signature(id))
      this.report.expand(count)
    }
    this.players = Array.from({ length: count }, (_, id) => spawn(id, 0))
    this.trainingSpeed = Array<number>(count).fill(1)
    this.attendants = attendants(this.pitch)
    if (this.hasKeepers || options.duo) this.restart(0)
  }

  /** Match local jetable pendant la recherche, sans chrono ni feuille de match. */
  startWarmup() {
    this.options.control = 'team'
    this.options.duo = undefined
    this.warmup = true
    this.warmupGoalTime = 0
    this.placeForTraining(0, -0.61, 0)
  }

  /** Exercice libre. Réutiliser la même instance conserve les objets suivis
   * par le rendu et les vitesses de travail choisies par l'atelier. */
  placeForTraining(id: number, x: number, z: number, held = false): boolean {
    if (!Number.isInteger(id) || this.players[id]?.team !== 0 || !Number.isFinite(x) || !Number.isFinite(z)) return false
    this.meter.fill(0)
    this.teamUsed.fill(false)
    this.comboResult=null
    this.moves.fill(null)
    this.series.intro=false
    this.spot=null
    this.training = true
    this.shootout = this.penaltyFlight = this.boosted = false
    this.interval = 0
    this.secondHalf = this.extraTime = false
    this.score.fill(0)
    this.penaltyScore.fill(0)
    this.penaltyShots.fill(0)
    this.events.length = 0
    this.scorer = this.goalPlayer = this.keeper = this.boostPlayer = -1
    this.penaltyAim = this.missTime = this.celebration = this.awayCooldown = this.boostCooldown = 0
    this.elapsed = this.time = this.remainder = this.challengeAfter = 0
    this.pending = { ...defaultInput }
    this.resumePlay()
    this.restart(0)
    const p = this.players[id]
    this.owner = this.active = id
    p.x = clamp(x, -this.X + 0.34, this.X - 0.81)
    p.z = clamp(z, -this.Z + 0.34, this.Z - 0.34)
    this.ball.x = p.x + 0.61
    this.ball.z = p.z
    this.caught = held && this.isKeeper(id) && p.x <= -this.boxX && Math.abs(p.z) <= this.pitch.boxHalfWidth
    this.roaming = this.isKeeper(id) && !this.caught
    if (this.caught) Object.assign(this.ball, { x: p.x + 0.39, y: R + 0.86 })
    return true
  }

  // Situation jouable de la cour. Un tireur à la fois, en dehors du match.
  trainingThreat(shoot=false){
    if(!this.training||!this.hasKeepers)return
    const q=this.players[3]
    if(shoot){
      if(this.owner===q.id)this.launch(q,-this.X,.3,16,3.8,-1)
      return
    }
    this.owner=q.id
    this.active=0
    const x=this.techniques[2].condition==='rush'?-16.3:-12
    Object.assign(q,{x,z:.2,fx:-1,fz:0,think:5})
    Object.assign(this.ball,{x:x-.61,y:R,z:.2})
    this.trainingSpeed[q.id]=0
  }

  // La galerie dispose de son propre terrain et d'un départ reproductible.
  // L'impulsion et le vol emploient exactement les mêmes fonctions qu'en match.
  static showcase(id: number) {
    const match = new Match({ rule: 'timed', control: 'team', difficulty: 1, seed: 7 })
    match.kickoffPending = false
    const p = match.players[id]
    const dir = direction(p.team)
    const s=match.techniques[id]
    const pass=s.kind==='pass'&&s.legacy!==6&&s.legacy!==7
    const defence=s.kind==='defence'||s.condition==='line'||s.condition==='rush'
    for (const q of match.players) if (!match.isKeeper(q.id)) {
      Object.assign(q, { x: direction(q.team) * (-6 + fieldSlot(q.id)), z: -7 + fieldSlot(q.id), think: 3 })
    }
    const mate = (p.team?3:0)+(id%3===1?0:1)
    const rival = p.team?0:3
    const base=match.isKeeper(id)?-15.8:s.id==='bike'?12:8
    if (pass) {
      Object.assign(match.players[mate], { x: match.isKeeper(id)?-5*dir:dir*(s.id==='heel'?2:16), z: 1 })
      match.galleryPeer=mate
    }
    Object.assign(p, { x: dir * base, z: s.id==='rail'?7:0, fx: dir, fz: 0 })
    if(defence||s.kind==='dribble'||s.id==='fake'){
      match.galleryPeer=rival
      Object.assign(match.players[rival],{x:p.x+dir*(s.condition==='line'?4.9:2.4),z:p.z+.12,fx:-dir})
    }
    Object.assign(match.ball, { x: p.x + .6 * dir, y: s.id==='bike'?1.67:R, z: p.z })
    if(s.id==='half'){match.sinceBounce=.01;match.ball.vy=1.8}
    match.owner = match.active = id
    return { match, release() {
      if (match.owner !== id || match.boostPlayer >= 0) return
      if(defence){
        const q=match.players[rival]
        match.owner=rival
        Object.assign(match.ball,{x:q.x-dir*.56,z:q.z})
        if(s.condition==='line')match.launch(q,p.x,0,15,4,-1)
        match.startMove(p)
      } else if (pass) match.specialPass(p, mate)
      else if(s.kind==='dribble'||s.kind==='keeper')match.startMove(p)
      else match.shoot(p, -1.6, 0, true)
      if (p.team === 1) match.active = 0
    } }
  }

  // La graine permet de reproduire un match pour un test ou une analyse vidéo.
  private rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }

  // Les impulsions persistent même lorsqu’une image fait moins de 1/120 s.
  update(dt: number, input: Input = defaultInput, second: Input = defaultInput) {
    this.events.length = 0
    this.rejoined.length = 0
    if (!Number.isFinite(dt) || dt < 0 || this.phase === 'end') return
    for(const [from,to] of [[input,this.pending],[second,this.secondKeys]]){
      if(from.gesture)to.gesture=from.gesture
      to.team ||= from.team
      if(from.pass||from.through||from.lob||from.shoot){
        to.callRun=from.callRun
        to.heel=from.heel
      }
      if(from.flick)to.flick=from.flick
      if(from.keeper)to.keeper=true
      if(from.pick!==undefined)to.pick=from.pick
    }
    if(this.penaltyActive){
      for(const [from,to] of [[input,this.pending],[second,this.secondKeys]]){
        if(from.shot)to.shot={...from.shot}
        if(from.dive)to.dive={...from.dive}
        to.sight=from.sight
        to.line=from.line
        to.feint ||= from.feint
        to.skipEntry ||= from.skipEntry
      }
    }
    if (this.options.duo) {
      const peer = this.secondKeys
      peer.through ||= !!second.through
      peer.lob ||= !!second.lob
      peer.pass ||= second.pass || peer.through || peer.lob
      peer.shoot ||= second.shoot
      peer.boost ||= !!(second.shoot && second.boost)
      peer.swap ||= second.swap
      peer.sprint = second.sprint
      peer.x = Number.isFinite(second.x) ? clamp(second.x, -1, 1) : 0
      peer.z = Number.isFinite(second.z) ? clamp(second.z, -1, 1) : 0
      // Le stick continue à piloter la course. Seule l’impulsion valide la visée.
      if (second.pass || second.through || second.lob) {
        this.secondPassAim.x = peer.x
        this.secondPassAim.z = peer.z
      }
      if (second.shoot) {
        this.secondShotAim.x = peer.x
        this.secondShotAim.z = peer.z
      }
      if (peer.x < .2 || (this.owner !== 5 && this.receiver !== 5)) this.awayBackPass = false
    }
    const keys = this.pending
    keys.through ||= !!input.through
    keys.lob ||= !!input.lob
    keys.pass ||= input.pass || keys.through || keys.lob
    keys.shoot ||= input.shoot
    keys.boost ||= !!(input.shoot && input.boost)
    keys.swap ||= input.swap
    keys.sprint = input.sprint
    keys.x = Number.isFinite(input.x) ? clamp(input.x, -1, 1) : 0
    keys.z = Number.isFinite(input.z) ? clamp(input.z, -1, 1) : 0
    // Après une passe en retrait vers Yvan, le recentrage ou le changement
    // d’angle rend le recul volontaire. À 144 Hz, le stick peut repasser
    // au neutre entre deux pas physiques, d’où la lecture à chaque image.
    if (this.backPassHeld && (keys.x >= -0.2 ||
        Math.abs(Math.atan2(keys.z, -keys.x) - this.backPassAngle) > 0.44)) this.backPassHeld = false
    // Conserver la direction validée même si le stick revient au centre
    // avant le prochain pas physique ou avant un contrôle en première intention.
    if (input.pass || input.through || input.lob) {
      this.passAim.x = keys.x
      this.passAim.z = keys.z
    }
    if (input.shoot) {
      this.shotAim.x = keys.x
      this.shotAim.z = keys.z
    }
    // Une reprise de veille ne doit pas simuler plusieurs minutes sans contrôle.
    this.remainder += Math.min(0.25, dt)
    while (this.remainder + 1e-10 >= STEP) {
      this.remainder -= STEP
      const at=this.events.length,paused=this.interval>0
      const settle=this.step(keys)
      if(this.maracana)this.park(paused)
      // Attribuer la parade tant que le porteur ou le dernier contact
      // désigne encore le gardien, avant le coup de sifflet.
      if(!this.training&&!paused)this.report.record(this,at,STEP)
      if(settle)this.settleMatch()
      for(const cmd of [keys,this.secondKeys]){
        cmd.flick=cmd.gesture=cmd.pick=undefined
        cmd.team=cmd.heel=cmd.callRun=cmd.keeper=cmd.skipEntry=false
      }
      if(keys.shot||keys.dive||keys.feint){keys.shot=keys.dive=undefined;keys.feint=false}
      const other=this.secondKeys
      if(other.shot||other.dive||other.feint){other.shot=other.dive=undefined;other.feint=false}
      if (this.options.duo) {
        const peer = this.secondKeys
        peer.pass = peer.shoot = peer.swap = peer.boost = peer.through = peer.lob = false
      }
      keys.pass = keys.shoot = keys.swap = keys.boost = keys.through = keys.lob = false
    }
  }

  private step(keys: Input) {
    if (this.phase === 'end') return
    returnHome(this)
    if (this.interval > 0) {
      this.interval = Math.max(0, Math.round(this.interval / STEP) - 1) * STEP
      if (!this.interval) {
        // L'équipe qui n'a pas engagé la période précédente prend la balle.
        this.restart(this.extraTime && this.secondHalf ? 0 : 1)
      }
      return
    }
    if (this.refusedTime > 0) {
      this.ball.y = Math.max(R, this.ball.y - 3 * STEP)
      for (const p of this.players) {
        p.vx *= 0.9
        p.vz *= 0.9
        p.kick = Math.max(0, p.kick - STEP)
      }
      this.refusedTime = Math.max(0, this.refusedTime - STEP)
      if (!this.refusedTime && this.refusal) this.out('goalKick', this.refusal.team === 0 ? 1 : 0)
      return
    }
    if (this.warmupGoalTime > 0) {
      // Laisser voir le ballon dans le filet avant de le rendre au centre.
      this.ball.y = Math.max(R, this.ball.y - 3 * STEP)
      for (const p of this.players) {
        p.vx *= 0.9
        p.vz *= 0.9
        p.kick = Math.max(0, p.kick - STEP)
      }
      this.warmupGoalTime = Math.max(0, this.warmupGoalTime - STEP)
      if (!this.warmupGoalTime) this.restart(0)
      return
    }
    if(this.series.intro){
      if(this.series.tick())this.penalty(this.series.first)
      return
    }
    for (const p of this.players) {
      if (p.evade) p.evade = Math.max(0,p.evade - STEP)
      if (p.dodge) p.dodge = Math.max(0,p.dodge - STEP)
      if (p.slide) p.slide = Math.max(0, p.slide - STEP)
      if (p.stumble) p.stumble = Math.max(0, p.stumble - STEP)
    }
    if (this.phase === 'goal') {
      this.celebration -= STEP
      for (const p of this.players) {
        p.vx *= 0.9
        p.vz *= 0.9
        p.kick = Math.max(0, p.kick - STEP)
      }
      if(this.spot?.result)this.followPenalty()
      else this.ball.y = Math.max(R, this.ball.y - 1.4 * STEP)
      if (this.celebration <= 1e-8) {
        if (this.shootout) this.nextPenalty()
        else if (!this.settleMatch()) this.restart(this.scorer === 0 ? 1 : 0)
      }
      return
    }
    if (this.missTime > 0) {
      if(this.spot?.result)this.followPenalty()
      this.missTime = Math.max(0, this.missTime - STEP)
      if (this.missTime === 0) {
        this.keeper = -1
        if (this.shootout) this.nextPenalty()
        else if (!this.settleMatch()) this.out('goalKick', this.penaltyTeam === 0 ? 1 : 0)
      }
      return
    }
    if (this.penaltyFlight || this.restartKind === 'penalty') {
      this.playPenalty(keys)
      return
    }
    if (this.maracana && this.phase === 'play' && !this.restartKind && !this.awaitingKickoff && !this.shootout && this.zoneRules()) return
    if(this.delivery){
      const skip=keys.pass||keys.shoot||keys.swap||this.secondKeys.pass||this.secondKeys.shoot||this.secondKeys.swap
      if(this.delivery.tick(this,skip)){
        if(this.retrieval?.skipped)this.restartTime=Math.min(.95,this.restartTime)
        this.delivery=undefined
        this.retrieval=null
      }
      return
    }
    if (this.restartKind) {
      this.playRestart(keys)
      return
    }
    if (this.kickoffPending) {
      // Ni le sprint seul, ni un changement de vue, ni une dérive du stick
      // ne lancent la partie. La première commande est jouée sur ce même pas.
      const starter = this.owner === this.secondActive ? this.secondKeys : keys
      if (this.awaitingKickoff && !starter.pass && !starter.shoot && !starter.gesture && !starter.flick && norm(starter.x, starter.z) < 0.2) return
      this.kickoffPending = false
    }
    this.boostCooldown = this.boostCooldown <= STEP + 1e-9 ? 0 : this.boostCooldown - STEP
    this.awayCooldown = Math.max(0, this.awayCooldown - STEP)
    this.throwTime = Math.max(0, this.throwTime - STEP)
    if (!this.throwTime) this.thrower = -1
    this.cornerTime = Math.max(0, this.cornerTime - STEP)
    if (!this.cornerTime) this.cornerTaker = -1
    this.elapsed++
    this.playTick++
    if (!this.training) this.time = this.elapsed * STEP
    this.age += STEP
    this.switchLock -= STEP
    this.buffer -= STEP
    this.call -= STEP
    if (this.owner !== 2 && this.receiver !== 2) this.backPassHeld = false
    if(this.contactMove&&this.playTick>this.contactMove.until)this.contactMove=undefined
    this.comboInput(keys,0)
    if(this.secondActive>=0)this.comboInput(this.secondKeys,1)
    this.boostWithoutBall(keys,false)
    if(this.secondActive>=0)this.boostWithoutBall(this.secondKeys,true)
    this.controls(keys)
    if (this.secondActive >= 0) this.controlSecond()
    for (const p of this.players) {
      p.kick = Math.max(0, p.kick - STEP)
      if (!p.kick && !p.slide) p.tackleFoot = 0
      p.cooldown = Math.max(0, p.cooldown - STEP)
      if (p.lunge > 0 && p.lunge <= STEP + 1e-9) this.missed(p)
      p.lunge = Math.max(0, p.lunge - STEP)
      p.recovery = Math.max(0, p.recovery - STEP)
      p.press = Math.max(0, p.press - STEP)
      if (!this.frozen(p) && !this.isKeeper(p.id) && p.id !== this.active && p.id !== this.secondActive && (p.think -= STEP) <= 0) this.decide(p)
    }
    if (this.hasKeepers) {
      this.guard(this.players[2])
      this.guard(this.players[5])
    }
    if(this.preparation)this.finishCharge()
    this.tickMoves()
    this.tickTrick()
    this.progressRush()
    if(this.link?.kind==='return'&&!this.link.returning){
      const runner=this.players[this.link.source]
      this.runTo(runner,runner.x+4*direction(runner.team),runner.z*.82,5.6)
    }
    for (const p of this.players) this.move(p)
    this.checkTackles()
    this.separate()
    for(const m of this.moves)if(m?.kind==='fake'||m?.kind==='rush'){
      const p=this.players[m.actor],dir=direction(p.team)
      if(p.x*dir>-this.boxX-.2)p.vx=0
      if(Math.abs(p.z)>this.pitch.boxHalfWidth-.2)p.vz=0
      p.x=dir*Math.min(-this.boxX-.2,p.x*dir)
      p.z=clamp(p.z,.2-this.pitch.boxHalfWidth,this.pitch.boxHalfWidth-.2)
    }
    if (this.owner >= 0) this.dribble()
    else this.freeBall()
    // Après un rebond sur un montant ou un mur, personne en face ne relance.
    if (this.warmup && !this.warmupGoalTime && this.owner < 0 && this.age > 3.5) this.restart(0)
    return this.phase === 'play'
  }

  // Entrée directe de la séance depuis ?penos=1 ou le banc de test.
  // Il emprunte le même contrôle de score qu’une fin de match normale.
  startShootoutForTesting() {
    if (this.training || this.interval || !this.rules.penalties || !this.rules.seconds || this.phase !== 'play' ||
      this.shootout || this.penaltyActive || this.lockedThrow || this.score[0] !== this.score[1]) return false
    this.events.length = 0
    this.secondHalf = this.rules.halves
    this.extraTime = this.rules.extra
    this.time = this.rules.seconds + (this.extraTime ? EXTRA_SECONDS : 0)
    this.elapsed = Math.round(this.time / STEP)
    return this.settleMatch()
  }

  // Démonstration locale. Provoquer une sortie adverse à mi-terrain pour
  // emprunter le même placement et le même geste que dans une vraie partie.
  startThrowForTesting(edge: 1 | -1 = 1) {
    if (this.options.rule !== 'mini' || this.phase !== 'play' || this.restartKind ||
      this.penaltyActive || this.throwTime > 0 || Math.abs(edge) !== 1) return false
    this.events.length = 0
    this.ball.x = 0
    this.ball.z = edge * (this.Z + R)
    // L’atelier expose les poses de lancer à partir de la réception.
    this.out('throw',0)
    return true
  }

  // Le banc de rendu peut aussi montrer la remise sur le terrain clôturé.
  startRetrievalForTesting(kind:Exclude<RestartKind,'penalty'>='throw',edge:1|-1=-1,spare=false) {
    if(this.phase!=='play' || this.restartKind || this.shootout)return false
    const lateral=kind==='throw',dir=kind==='goalKick'?-1:1
    const x=lateral?this.X*.24:dir*(this.X+R)
    const z=lateral?edge*(this.Z+R):edge*6.6
    Object.assign(this.ball,{x,z,y:spare?3.7:R,vx:lateral?0:dir*5.4,vz:lateral?edge*6:0,vy:0})
    this.events.length=0
    this.out(kind,0,true)
    return true
  }

  private pausePeriod(extra: boolean) {
    this.report.deadBall()
    this.stopAction()
    this.spot = null
    this.owner = -1
    this.interval = 3
    if (extra) this.extraTime = true
    else this.secondHalf = true
    this.discipline.newHalf()
  }

  private settleMatch() {
    if (this.training) return false
    const [a, b] = this.score
    const {seconds,goals,halves,extra,penalties} = this.rules
    // Le but décisif l'emporte même sur le dernier pas d'une période.
    if (goals && Math.max(a,b) >= goals) {
      this.finish()
      return true
    }
    if (!seconds) return false
    const half = halves && !this.secondHalf && this.time >= seconds / 2 && this.time < seconds
    if (!half && this.time < seconds + (this.extraTime ? EXTRA_SECONDS : 0)) return false
    // Une sortie au coup de sifflet ne doit pas relancer le jeu.
    if (this.restartKind) this.resumePlay()
    if (half) this.pausePeriod(false)
    else if (a === b && extra && !this.extraTime) this.pausePeriod(true)
    else if (a === b && penalties) {
      this.shootout = true
      if(this.options.classicPenalties)this.penalty(0)
      else {
        // Garder les positions visibles et immobiles pendant le tirage.
        this.stopAction()
        this.spot = null
        this.owner = -1
        this.series.begin(this.rand())
      }
    } else this.finish()
    return true
  }

  private finish() {
    this.phase = 'end'
    this.events.push('end')
  }

  private goal(team: Side) {
    this.trick=this.rush=this.link=null
    this.resetGuards()
    this.goalPlayer = this.owner >= 0 ? this.owner : this.lastKick
    if(this.hasKeepers&&!this.shootout){
      const k=this.players[keeperId(team)],dir=direction(team)
      k.x=dir*Math.min(-this.boxX-.2,k.x*dir)
      k.z=clamp(k.z,.2-this.pitch.boxHalfWidth,this.pitch.boxHalfWidth-.2)
      k.vx=k.vz=k.dx=k.dz=k.fx=0;k.fz=-1
    }
    this.boosted = false
    this.penaltyFlight = false
    this.keeper = -1
    this.phase = 'goal'
    this.scorer = team
    if (this.shootout) this.penaltyScore[team]++
    else this.score[team]++
    this.celebration = CELEBRATION
    this.owner = this.receiver = -1
    Object.assign(this.ball, { x: direction(team) * (this.X + 0.42), vx: 0, vy: 0, vz: 0 })
    this.events.push('goal')
  }

  private restart(team: Side) {
    this.spot=null
    this.resetGuards()
    this.phase = 'play'
    this.kickoffPending = (team === 0 || this.versus) && !this.training
    this.kickoffTime = this.elapsed * STEP
    this.closingDefender = -1
    this.passTarget = null
    this.stridePhase = 0
    // Les références restent valables pour les objets de rendu.
    for (const p of this.players) {
      Object.assign(p, spawn(p.id, team), {slide:0,stumble:0,tackleFoot:0,evade:0,dodge:0,sprinting:false,jump:false})
      if (this.isKeeper(p.id)) Object.assign(p, { x: -direction(p.team) * this.keeperHome, z: 0 })
    }
    if (this.warmup) {
      // Conserver les indices des maillots et des spéciales. Les adversaires
      // restent hors de portée du ballon, sans IA, même après un nouveau tir.
      for (const p of this.players) {
        if (p.team === 1) {
          this.trainingSpeed[p.id] = 0
          p.x = this.X + 10 + p.id
          p.z = 0
        } else if (p.id !== 0 && !this.isKeeper(p.id)) {
          p.x = p.id === 1 ? 4 : -4
        }
      }
      this.boosted = false
      this.releaseLimit = 0
      this.comboResult = null
    }
    Object.assign(this.ball, { x: 0, z: 0, y: R, vx: 0, vz: 0, vy: 0 })
    this.active = 0
    this.secondActive = this.versus ? layout.size : this.options.duo ? 1 : -1
    this.secondBuffer = this.secondLock = 0
    this.trick=this.rush=this.link=null
    this.contactMove=undefined
    for(const state of this.switches){state.manual=state.auto=state.carry=-500;state.order=[];state.presser=-1}
    this.owner = team * (layout.size > 3 ? layout.size : 3)
    this.receiver = this.lastKick = -1
    this.thrower = -1
    this.throwTime = 0
    this.cornerTime = 0
    this.cornerTaker = -1
    this.age = this.call = this.switchLock = this.buffer = 0
  }

  // Arrêter le jeu sans remplacer les objets déjà suivis par le rendu.
  private stopAction() {
    this.resetGuards()
    this.kickoffPending = false
    this.passTarget = null
    this.phase = 'play'
    this.link=this.rush=this.trick=null
    this.contactMove=undefined
    this.lockedThrow = null
    this.throwAim = -1
    this.calls.length = 0
    this.throwWindup = 0
    this.boosted = false
    this.throwTime = this.age = this.call = this.buffer = this.switchLock = 0
    this.cornerTime = 0
    this.cornerTaker = -1
    this.keeper = this.thrower = this.receiver = this.lastKick = -1
    for (const p of this.players) {
      p.evade = p.dodge = p.tackleFoot = p.stumble = p.slide = 0
      p.sprinting = p.jump = false
      p.kick = p.press = p.cooldown = p.recovery = p.lunge = 0
      p.think = p.dx = p.dz = p.vx = p.vz = 0
    }
    Object.assign(this.ball, { vx: 0, vz: 0, vy: 0, y: R })
  }

  private prepare(kind: RestartKind, team: Side, taker: number, delay: number) {
    this.stopAction()
    this.restartKind = kind
    this.restartTeam = team
    this.restartPlayer = this.owner = taker
    this.restartTime = delay
  }

  private stopDelivery() {
    if(!this.delivery)return
    for(const c of this.attendants)if(c.phase!=='idle')c.phase='return'
    this.retrieval=null
    this.delivery=undefined
  }

  private resumePlay() {
    this.stopDelivery()
    this.lockedThrow = null
    this.throwAim = -1
    this.calls.length = 0
    this.throwWindup = 0
    this.restartKind = null
    this.restartTime = 0
    this.restartPlayer = this.restartTeam = -1
  }

  private out(kind: Exclude<RestartKind, 'penalty'>, team: Side, retrieve=false) {
    const before=retrieve ? origins(this) : null
    this.spot=null
    const b = this.ball
    const solo = this.options.control === 'solo'
    const id = kind === 'goalKick' && this.hasKeepers ? keeperId(team) :
      team === 0 && solo ? 0 : this.nearest(team, b, -1, true)
    const human = (team === 0 || this.versus) && (!solo || id === 0)
    this.prepare(kind, team, id, human ? 4 : 1.2 + this.rand() * 0.45)
    this.events.push('out')
    const p = this.players[id]
    const dir = direction(team)
    const edge = b.z < 0 ? -1 : 1
    const attackers = this.players.filter(q => q.team === team && q !== p && !this.isKeeper(q.id) && !this.discipline.isAway(q.id))
    const defenders = this.players.filter(q => q.team !== team && !this.isKeeper(q.id) && !this.discipline.isAway(q.id))
    // Les adversaires sont à distance du tireur. Sur grand but, le gardien
    // reste dans sa surface et seuls les partenaires de champ proposent un appel.
    if (kind === 'throw') {
      p.x = b.x = clamp(b.x, -this.X + 0.2, this.X - 0.2)
      p.z = edge * (this.Z + 0.27)
      b.z = edge * (this.Z + 0.1)
      b.y = 1.85
      const centre = clamp(b.x, 5 - this.X, this.X - 5)
      Object.assign(attackers[0], { x: centre + 3 * dir, z: edge * (this.Z - 4.8) })
      Object.assign(attackers[1], { x: centre - 3.6 * dir, z: edge * (this.Z - 5.9) })
      Object.assign(defenders[0], { x: centre + dir * 4, z: edge * (this.Z - 5.7) })
      Object.assign(defenders[1], { x: centre - dir * 2, z: edge * (this.Z - 7.5) })
      Object.assign(defenders[2], { x: clamp(centre + dir * 7, 3 - this.X, this.X - 3), z: -edge * 2.8 })
      // Un partenaire vient en appui, un autre part dans le dos du marquage.
      const deep = clamp(centre + dir*5,1.2-this.X,this.X-1.2)
      const near = clamp(b.x - dir*2,1.2-this.X,this.X-1.2)
      this.calls.push(
        {runner:attackers[0],x:deep,z:edge*(this.Z-7),speed:2.55},
        {runner:attackers[1],x:near,z:edge*(this.Z-3),speed:3.05},
        {runner:defenders[0],x:clamp(deep+dir*2.5,1-this.X,this.X-1),z:edge*(this.Z-10.2),speed:2.15},
        {runner:defenders[1],x:near+dir*1.55,z:edge*(this.Z-6.05),speed:2.5}
      )
    } else if (kind === 'corner') {
      b.x = dir * (this.X - 0.27)
      b.z = edge * (this.Z - 0.27)
      p.x = dir * (this.X + 0.04)
      p.z = edge * (this.Z + 0.20)
      Object.assign(attackers[0], { x: dir * (this.X - 3.8), z: edge * 1.35 })
      Object.assign(attackers[1], { x: dir * (this.X - 6.5), z: -edge * 2.6 })
      Object.assign(defenders[0], { x: dir * (this.X - 2.2), z: -edge * 0.1 })
      Object.assign(defenders[1], { x: dir * (this.X - 4.6), z: -edge * 2.6 })
      Object.assign(defenders[2], { x: dir * (this.X - 4.9), z: edge * 4.9 })
    } else {
      const line = this.maracana ? this.X - this.pitch.boxDepth : this.X - 1.65
      b.x = -dir * line
      b.z = p.z = edge * 1.65
      p.x = b.x - dir * 0.57
      Object.assign(attackers[0], { x: -dir * (this.X - 7.8), z: edge * 5.2 })
      Object.assign(attackers[1], { x: -dir * (this.X - 10.8), z: -edge * 5.5 })
      if (this.hasKeepers) Object.assign(attackers[2], { x: -dir * (this.X - 16.4), z: 0 })
      // L’attaquant ferme le côté court. Le placer dans l’axe du gardien
      // couperait chaque Flèche centrale avant que le jeu puisse se déployer.
      Object.assign(defenders[0], { x: -dir * (this.X - (this.hasKeepers ? 11.9 : 10.2)), z: edge * (this.hasKeepers ? 3.35 : 2.3) })
      Object.assign(defenders[1], { x: -dir * (this.X - 13), z: -edge * 2.9 })
      Object.assign(defenders[2], { x: dir * 5.4, z: 0 })
    }
    if (layout.size > 3) this.scatter(attackers, defenders, kind, dir, edge)
    // Personne ne se place dans une zone de 6 m à la remise en jeu, sauf le tireur sur sa ligne.
    // Le tireur garde 2,5 s pour sortir de la zone sans être sanctionné.
    if (this.maracana) this.foulCooldown = 2.5
    if (this.maracana) for (const q of this.players) if (q !== p) {
      for (const s of [-1, 1]) ({ x: q.x, z: q.z } = outOfZone(q.x, q.z, s, this.X, this.goalHalfWidth, 6.6))
    }
    for (const q of this.players) {
      if (this.isKeeper(q.id) && q !== p) {
        q.x = -direction(q.team) * this.keeperHome
        q.z = kind === 'corner' && q.team !== team ? edge * 1.1 : clamp(b.z * 0.1, -0.73, 0.73)
      }
      const length = Math.max(0.01, distance(b, q))
      q.fx = (b.x - q.x) / length
      q.fz = (b.z - q.z) / length
    }
    if(kind==='throw' && human) this.throwAim = this.throwTarget(p,0,0,false,true)
    this.active = this.options.control==='solo' ? 0 : team === 0 ? id : this.nearest(0, b, -1, true)
    if (this.versus) this.secondActive = team === 1 ? id : this.nearest(1, b, -1, true)
    else if (this.options.duo) this.secondActive = this.nearest(0, b, this.active, true)
    if(before){
      this.delivery=new Delivery(this,before)
      this.retrieval=this.delivery.view
      if(kind==='throw')this.restartTime=Math.min(this.restartTime,5.48-this.retrieval.duration)
    }
  }

  // À six, les placements de la remise écrits pour trois joueurs laissent des
  // partenaires et des adversaires sans poste : les répartir autour du ballon.
  private scatter(attackers: Player[], defenders: Player[], kind: string, dir: number, edge: number) {
    const b = this.ball, X = this.X, Z = this.Z
    const base = kind === 'goalKick' ? -dir * (X - 12) : clamp(b.x, 5 - X, X - 5)
    for (const [i, q] of attackers.slice(2).entries()) {
      q.x = clamp(base - dir * (4 + 3 * i), 2 - X, X - 2)
      q.z = clamp((i % 2 ? 1 : -1) * (2.2 + 1.8 * i) - edge * 1.2, 1 - Z, Z - 1)
    }
    for (const [i, q] of defenders.slice(3).entries()) {
      q.x = clamp(kind === 'goalKick' ? dir * (4 + 3.5 * i) : base + dir * (3 + 2.5 * i), 2 - X, X - 2)
      q.z = clamp((i % 2 ? -1 : 1) * (2.6 + 1.7 * i) + edge * 1.5, 1 - Z, Z - 1)
    }
  }

  private throwTarget(p:Player,x:number,z:number,long:boolean,human:boolean) {
    const len=norm(x,z)
    let best=-Infinity, id=-1
    for(const {runner:q} of this.calls){
      if(p.team!==q.team)continue
      const d=distance(p,q)
      const alignment=len>.2?((q.x-p.x)*x+(q.z-p.z)*z)/(len*d):0
      const mark=this.players[this.nearest(p.team?0:1,q)]
      const value=human?alignment*16+(long?d:-d)*.55:distance(mark,q)
      if(value>best){id=q.id;best=value}
    }
    return id
  }

  private runCalls(p:Player){
    for(const {runner:q,x,z,speed} of this.calls){
      const gap=norm(x-q.x,z-q.z)
      const pace=Math.min(speed,gap*5)/Math.max(.001,gap)
      q.vx=(x-q.x)*pace
      q.vz=(z-q.z)*pace
      q.x+=q.vx*STEP
      q.z+=q.vz*STEP
      const dx=gap>.1?x-q.x:p.x-q.x, dz=gap>.1?z-q.z:p.z-q.z
      const length=Math.max(.001,norm(dx,dz))
      q.fx=dx/length
      q.fz=dz/length
    }
  }

  private playRestart(keys: Input) {
    const p = this.players[this.restartPlayer]
    const human = p.id === this.active || p.id === this.secondActive
    if (p.id === this.secondActive) keys = this.secondKeys
    if(this.restartKind==='throw'){
      this.runCalls(p)
      if(human && !this.lockedThrow)this.throwAim=this.throwTarget(p,keys.x,keys.z,keys.shoot,true)
    }
    if (this.lockedThrow) {
      this.windUp(p, STEP)
      return
    }
    const remaining = this.restartTime
    this.restartTime = Math.max(0, this.restartTime - STEP)
    const manual = human && (keys.pass || keys.shoot)
    if (human && !manual && this.restartKind === 'goalKick' && this.tryExit(p, keys)) {
      this.resumePlay()
      return
    }
    if (this.restartTime > 1e-8 && !manual) return
    const aim = p.id === this.secondActive ? this.secondAim() : keys.shoot ? this.shotAim : keys.pass ? this.passAim : keys
    if (this.restartKind === 'throw') {
      const id=this.throwTarget(p,aim.x,aim.z,keys.shoot,human && (manual || norm(aim.x,aim.z)>.2))
      if(human)this.throwAim=id
      this.lockedThrow = { receiver: id, fast: human && keys.shoot }
      this.restartTime = 0
      this.windUp(p, manual ? STEP : Math.max(0, STEP - remaining))
      return
    }
    const id = this.choosePass(p, human ? aim.x : 0, human ? aim.z : 0)
    const signature = this.isKeeper(p.id) && (human ? keys.boost && (p.id === this.secondActive ? this.secondBoost : this.canBoost) : this.aiSpecial(p))
    if (this.restartKind === 'corner') {
      this.cornerTaker = p.id
      this.cornerTime = CORNER_FOLLOW
    }
    this.resumePlay()
    if (this.isKeeper(p.id)) {
      if (signature) this.specialPass(p, id,keys.sprint)
      else this.distribute(p, id, human && keys.shoot)
    } else if (human && keys.shoot) {
      const q = this.players[id]
      this.launch(p, q.x, q.z, 13.7, 2.65, id)
    } else this.pass(p, id)
  }

  private windUp(p: Player, dt: number) {
    this.throwWindup += dt / THROW_WINDUP
    if (this.throwWindup < 1 || !this.lockedThrow) return
    const { receiver, fast } = this.lockedThrow
    const q = this.players[receiver]
    this.resumePlay()
    this.thrower = p.id
    this.throwTime = THROW_FOLLOW
    const b = this.ball
    b.x = p.x
    b.y = 1.94
    b.z = Math.sign(p.z) * (this.Z - 0.12)
    const d = distance(b, q)
    // Lancer balistique à deux mains, à hauteur de contrôle en fin de course.
    const travel = (0.64 + d * 0.036) * (fast ? 0.9 : 1)
    const lift = (0.64 - b.y + 4.905 * travel * travel) / travel
    this.launch(p, q.x, q.z, d * 1.05 / travel, lift, receiver)
    this.passTarget = {x:q.x,z:q.z}
    p.kick = 0
  }

  // Les trajectoires et les choix de l’IA sont entièrement décidés ici, sur
  // l’horloge commune à 120 Hz. Aucun effet visuel n’intervient dans la frappe.
  strikeSeed=0
  spot:Spot|null=null
  private penaltyBook:[PenaltyShot[],PenaltyShot[]]=[[],[]]
  private penalty(team:Side){
    if(this.options.classicPenalties||this.maracana)return this.classicPenalty(team)
    if(!this.shootout||!this.penaltyShots.some(Boolean))this.penaltyBook=[[],[]]
    const dir=direction(team),manual=team===0||this.versus
    const solo=!this.shootout&&this.options.control==='solo'
    const order=this.series.order[team]
    const id=team===0&&solo?0:order[this.penaltyShots[team]%order.length]
    const spot=this.spot=newSpot(team,id,team===0?5:solo?0:2)
    spot.human=team===1||this.versus
    spot.entry=this.shootout?ENTRY:0
    this.prepare('penalty',team,id,this.shootout?2.8:6)
    this.penaltyTeam=team
    this.keeper=spot.keeper
    // La séance fait tourner les tireurs via spot.player. La sélection
    // permanente d'une partie individuelle doit rester sur le premier joueur.
    this.active=this.options.control==='solo'?0:team===0?id:this.keeper
    this.secondActive=this.versus?(team===1?id:this.keeper):-1
    if(!manual){
      spot.shot=autoShot(this.options.difficulty,composure(id),()=>this.rand(),this.penaltyBook[team].at(-1))
      spot.fake=this.options.difficulty===2&&this.rand()<.20
      this.restartTime=spot.shot.delayAfterWhistle
    }
    this.penaltyAim=0
    Object.assign(this.ball,{x:dir*this.pitch.spot,z:0,y:BALL_RADIUS})
    let rank=0
    for(const p of this.players){
      p.fx=direction(p.team)
      p.fz=0
      if(p.id===id){
        p.x=dir*(this.pitch.spot-.8)
        p.z=-.45*dir
      }else if(p.id===this.keeper){
        p.x=dir*(this.X-.34)
        p.z=0
      }else{
        p.x=dir*(this.pitch.spot-3.35-.48*(rank%2))
        p.z=[-4.5,4.5,-2.4,2.4,-6.6,6.6][rank++]
      }
    }
    this.penaltyPose(spot)
    this.events.push('penalty')
  }

  private penaltyPose(s:Spot){
    const k=this.players[s.keeper],pose=keeperAt(s,this.pitch)
    k.vz=(pose.hip.z-k.z)/STEP
    k.z=pose.hip.z
    s.left=pose.left;s.right=pose.right
    // Contact visuel au même instant, y compris si la balle touche la manche.
    if(s.contact&&s.contact.tick===s.tick){
      const {x,y,z}=s.contact
      s[s.contact.hand]={x,y,z}
    }
  }

  private followPenalty(){
    const s=this.spot!
    s.tick++
    fly(s,this.pitch,this.ball)
    this.penaltyPose(s)
  }

  private playPenalty(keys:Input){
    const s=this.spot
    if(!s)return this.classicPlayPenalty(keys)
    const {team,player}=s,dir=direction(team),kicker=this.players[player]
    const manual=team===0||this.versus,defending=team===1||this.versus
    const attack=team===0?keys:this.secondKeys,defense=team===0?this.secondKeys:keys
    const rng=()=>this.rand()
    if(s.entry&&this.series.history.length&&(keys.skipEntry||this.secondKeys.skipEntry)){
      s.entry=0;s.skipped=true
    }
    // L'entrée et le chrono du duel partagent le pas de 120 Hz. On peut déjà
    // viser ou choisir son côté, même sur le client distant.
    if(!s.entry)s.tick++
    if(defending&&!s.dive){
      if(!this.penaltyFlight){
        if(defense.feint&&!s.feint){s.feint=true;s.feintTick=s.tick-(s.entry??0)}
        const limit=.55*this.goalHalfWidth
        const target=Number.isFinite(defense.line)?limit*defense.line!*dir:s.line+defense.x*dir*5.4*STEP
        s.line=clamp(s.line+clamp(target-s.line,-5.4*STEP,5.4*STEP),-limit,limit)
      }
      if(defense.dive)s.choice=cleanDive({...defense.dive,tick:defense.dive.tick??s.tick-1},s.tick)
      if(this.penaltyFlight&&s.choice)s.dive={...s.choice,tick:Math.max(s.strike,s.choice.tick!)}
    }
    if(!this.penaltyFlight){
      if(s.strike<0){
        this.restartTime=Math.max(0,this.restartTime-STEP)
        const immediate=manual&&attack.shoot&&!attack.shot&&!attack.sight
        if(manual){
          const aim=attack.sight
          const x=team===1&&immediate?this.secondShotAim.x:attack.x
          s.shot=cleanShot(s.ready??attack.shot??{
            u:aim?.u??.80*x,v:aim?.v??.5,power:aim?.power??.65,
            type:aim?.type??'placed',delayAfterWhistle:s.tick*STEP
          })
          this.penaltyAim=s.shot.u*dir*this.goalHalfWidth
        }
        if(this.shootout&&manual&&(attack.shot||immediate))s.ready=s.shot
        if(s.entry){
          --s.entry
          this.restartTime+=STEP
          this.penaltyPose(s)
          return
        }
        if(this.shootout&&!s.skipped&&s.tick<114)return
        if(s.ready||immediate||manual&&attack.shot||this.restartTime<=1e-8){
          s.strike=s.tick+(immediate&&!this.shootout?0:RUNUP)
          if(!defending)s.dive=autoDive(rng,[.2,.35,.5][this.options.difficulty],s.shot,s.strike,this.penaltyBook[team])
        }
      }
      if(s.strike>=0){
        const left=s.strike-s.tick
        this.restartTime=left*STEP
        if(left<=12&&!s.committed){
          s.committed=true
          if(!manual&&Math.abs(s.line)>.42&&rng()<.35)
            s.shot.u=-Math.sign(s.line)*dir*Math.max(.42,Math.abs(s.shot.u))
          s.cue=s.shot.u*(s.fake?-1:1)
          this.penaltyAim=s.cue*dir*this.goalHalfWidth
        }
      }
      const angle=Math.atan2((s.committed?this.penaltyAim:0)-kicker.z,this.X-dir*kicker.x)
      kicker.fx=dir*Math.cos(angle)
      kicker.fz=Math.sin(angle)
      this.penaltyPose(s)
      if(s.strike<0||s.tick<s.strike)return
      if(s.choice)s.dive={...s.choice,tick:s.strike}
      this.strikeSeed=this.seed
      const flight=trajectory(s.shot,this.pitch,composure(player),rng,s.feint&&!manual)
      s.spin=flight.spin
      this.penaltyBook[team].push({...s.shot})
      kicker.x=dir*(this.pitch.spot-.57)
      kicker.z=0
      if(this.shootout)this.penaltyShots[team]++
      this.penaltyFlight=true
      this.resumePlay()
      this.launch(kicker,dir*this.X,dir*flight.z,flight.speed,flight.vy,-1)
      this.ball.vx=dir*flight.vx;this.ball.vz=dir*flight.vz
      return
    }
    this.age+=STEP
    kicker.kick=Math.max(0,kicker.kick-STEP)
    const result=fly(s,this.pitch,this.ball)
    this.penaltyPose(s)
    if(s.post===s.tick)this.events.push('post')
    if(s.contact?.tick===s.tick)this.events.push('save')
    if(!result)return
    s.result=result
    if(this.shootout)this.series.history.push({team,player,keeper:s.keeper,result})
    if(result==='goal'){
      const state={...this.ball}
      this.goal(team)
      Object.assign(this.ball,state)
    }else{
      this.penaltyFlight=false
      this.missTime=result==='save'?3.15:1.85
      this.events.push('miss')
    }
  }

  private classicPenalty(team: Side) {
    const dir = direction(team)
    const solo = this.options.control === 'solo' && !(this.shootout && this.options.rule === 'mini')
    const order = this.maracana ? Array.from({ length: layout.size }, (_, i) => team * layout.size + i) :
      this.options.rule === 'mini' ? this.series.order[team] : SHOOTERS[team]
    const id = team === 0 && solo ? 0 : order[this.penaltyShots[team] % order.length]
    this.prepare('penalty', team, id, team === 0 || this.versus ? 6 : 1.65 + this.rand() * 0.75)
    this.penaltyTeam = team
    this.keeper = this.maracana ? -1 : team === 0 ? 5 : solo ? 0 : 2
    this.penaltyBounces = 0
    this.active = this.options.control==='solo' ? 0 : this.maracana ? (team === 0 ? id : this.active) : team === 0 ? id : this.keeper
    if (this.versus) this.secondActive = this.maracana ? (team === 1 ? id : this.secondActive) : team === 1 ? id : this.keeper
    else if (this.options.duo) this.secondActive = -1
    this.penaltyAim = team === 0 || this.versus ? 0 : (this.rand() < 0.5 ? -1 : 1)
      * (this.rand() < 0.17 ? 0.18 : 0.86) * (this.goalHalfWidth - R)
    this.ball.x = dir * this.pitch.spot
    this.ball.z = 0
    let rank = 0
    for (const p of this.players) {
      p.fx = direction(p.team)
      p.fz = 0
      if (p.id === id) {
        p.x = dir * (this.pitch.spot - 0.8)
        p.z = -0.45 * dir
      } else if (p.id === this.keeper) {
        p.x = dir * (this.X - 0.34)
        p.z = 0
      } else {
        p.x = dir * (this.pitch.spot - 3.35 - 0.48 * (rank % 2))
        p.z = this.maracana ? (rank % 2 ? 1 : -1) * (2.4 + 1.6 * Math.floor(rank++ / 2)) : [-4.5, 4.5, -2.4, 2.4, -6.6, 6.6][rank++]
      }
    }
    this.events.push('penalty')
  }

  private classicPlayPenalty(keys: Input) {
    const team = this.penaltyTeam
    const dir = direction(team)
    const guarding = team === 0 ? this.secondKeys : keys
    const manual = team === 0 || this.versus
    if (team === 1 && manual) keys = this.secondKeys
    const keeper = this.players[this.keeper]
    const difficulty = this.options.difficulty
    const scale = (this.goalHalfWidth - R) / (PENALTY_BASE - R)
    if (keeper) {
      const old = keeper.z
      if (team === 1 || this.versus) {
        keeper.z = clamp(keeper.z + guarding.x * dir * 5.4 * STEP * scale, -1.53 * scale, 1.53 * scale)
      } else if (this.penaltyFlight && this.age > [0.20, 0.175, 0.145][difficulty]) {
        const step = [3.1, 3.8, 4.6][difficulty] * STEP * scale
        keeper.z += clamp(this.keeperChoice - keeper.z, -step, step)
      }
      keeper.vz = (keeper.z - old) / STEP
    }
    if (!this.penaltyFlight) {
      this.restartTime = Math.max(0, this.restartTime - STEP)
      if (manual) {
        const aim = keys.shoot ? (team === 0 ? this.shotAim : this.secondShotAim) : keys
        this.penaltyAim = aim.x * dir * (this.goalHalfWidth - R) * 0.85
      }
      const kicker = this.players[this.restartPlayer]
      const angle = Math.atan2(this.penaltyAim - kicker.z, this.X - dir * kicker.x)
      kicker.fx = dir * Math.cos(angle)
      kicker.fz = Math.sin(angle)
      if (this.restartTime > 1e-8 && !(manual && keys.shoot)) return
      const error = this.maracana ? (manual ? 0.45 : 0.95) : (manual ? 0.11 : [0.74, 0.49, 0.28][difficulty]) * this.goalHalfWidth / PENALTY_BASE
      const target = this.penaltyAim + (this.rand() * 2 - 1) * error
      if (team === 0 && !this.versus) {
        // Le gardien s’engage sur un côté et ne corrige plus sa lecture ensuite.
        const wrongSide = Math.abs(this.penaltyAim) < 0.35 * scale
          ? (this.rand() < 0.5 ? -1.35 : 1.35) : -Math.sign(this.penaltyAim) * 1.35
        this.keeperChoice = this.rand() < [0.26, 0.44, 0.61][difficulty]
          ? this.penaltyAim : wrongSide * scale
      }
      kicker.x = dir * (this.pitch.spot - 0.57)
      kicker.z = 0
      if (this.shootout) this.penaltyShots[team]++
      this.penaltyFlight = true
      this.resumePlay()
      this.launch(kicker, dir * (this.X + 0.2), target, this.maracana ? 21 : 16.6, this.maracana ? 2.2 : this.hasKeepers ? 4.25 : 2.8, -1)
      return
    }

    this.age += STEP
    const shooter = this.players[this.lastKick]
    shooter.kick = Math.max(0, shooter.kick - STEP)
    const fall = this.ball.vy
    this.advanceBall()
    const b = this.ball
    // Penalty central : le ballon entre directement ou après un seul rebond.
    if (this.maracana && fall < 0 && b.vy > 0) this.penaltyBounces++
    if (keeper && Math.abs(b.x - keeper.x) < 0.22 && Math.abs(keeper.z - b.z) < 0.67 * scale) {
      this.events.push('tackle')
      this.penaltyMiss()
    } else if (Math.abs(b.x) > this.X - R && this.onFrame()) {
      this.events.push('post')
      this.penaltyMiss()
    } else if (Math.abs(b.x) >= this.X + R) {
      if (this.inGoalMouth() && this.penaltyBounces <= 1) this.goal(team)
      else this.penaltyMiss()
    }
  }

  private penaltyMiss() {
    this.penaltyFlight = false
    this.missTime = 1.05
    this.ball.vx = this.ball.vz = this.ball.vy = 0
    for (const p of this.players) p.vz = p.kick = 0
    this.events.push('miss')
  }

  private nextPenalty() {
    const [left, right] = this.penaltyShots
    if(!this.options.classicPenalties){
      const {over,early}=verdict(this.penaltyScore,this.penaltyShots,this.options.cupRound!==undefined)
      if(over){this.series.early=early; this.keeper=-1; this.finish()}
      else this.penalty(this.series.next(this.penaltyShots))
      return
    }
    // Relecture des trois paires complètes de 0.6.0.
    if (left === right && left >= 3 && (this.penaltyScore[0] !== this.penaltyScore[1] || left === 10)) {
      this.keeper = -1
      this.finish()
    } else this.penalty(left > right ? 1 : 0)
  }

  private select(id: number, delay: number) {
    if (id < 0 || id === this.secondActive) return
    this.players[this.active].think = 0
    this.active = id
    this.switchLock = delay
  }

  /** Même sélection que la passe réelle, sans engager le geste. */
  passPreview(dx: number, dz: number, forSecond = false): number {
    if (this.retrieval || this.phase !== 'play' || (this.restartKind && this.restartKind !== 'goalKick') || this.penaltyActive ||
        (forSecond ? this.secondActive < 0 || this.secondActive !== this.owner : this.active !== this.owner || !green(this.owner))) return -1
    return this.choosePass(this.players[this.owner],
      Number.isFinite(dx) ? clamp(dx, -1, 1) : 0, Number.isFinite(dz) ? clamp(dz, -1, 1) : 0)
  }

  private nearest(team: Side, target: XZ, exclude = -1, fieldOnly = false, unavailable = -1) {
    let best = -1
    let d = Infinity
    for (const p of this.players) {
      if (p.team !== team || p.id === exclude || p.id === unavailable || (fieldOnly && this.isKeeper(p.id))) continue
      const cost = distance(p, target) + Math.max(0, p.recovery) * 4 + (this.discipline.isAway(p.id) ? 1e6 : 0)
      if (cost < d) { best = p.id; d = cost }
    }
    return best
  }

  // Le classement vise la première rencontre possible, avec le temps
  // d’inertie et la hauteur de la balle. À l'arrêt, seule la distance compte.
  defensiveOrder(seat:Side=0){
    const team=seat&&this.versus?1:0,other=seat?this.active:this.secondActive,b=this.ball
    const moving=this.owner<0&&norm(b.vx,b.vz)>.55
    const score=(p:Player)=>{
      if(!moving)return distance(p,b)
      const cover=(p.x-b.x)*direction(team)<0?-.08:.14
      let best=Infinity
      for(let i=0;i<=24;i++){
        const t=i/20,lead=Math.min(.17,t)
        const x=b.x+b.vx*t,z=b.z+b.vz*t
        if(Math.abs(x)>this.X||Math.abs(z)>this.Z)break
        if(b.y+b.vy*t-4.905*t*t>1.25)continue
        const remain=Math.max(0,norm(x-p.x-p.vx*lead,z-p.z-p.vz*lead)-.76)
        const eta=remain/5.55+Math.min(.26,p.recovery*.45)
        best=Math.min(best,Math.max(t,eta)+Math.max(0,eta-t)*.48)
        if(eta<=t)break
      }
      return (Number.isFinite(best)?best:distance(p,b)/5.55)+cover
    }
    return this.players.filter(p=>p.team===team&&!this.isKeeper(p.id)&&p.id!==other)
      .map(p=>({id:p.id,cost:score(p)})).sort((a,b)=>a.cost-b.cost||a.id-b.id).map(r=>r.id)
  }

  nextDefender(seat:Side=0){
    const st=this.switches[seat]
    const next=st.order[(st.index+1)%st.order.length]
    if(this.playTick-st.manual<=72&&next!==undefined&&!this.isKeeper(next)&&next!==(seat?this.active:this.secondActive))return next
    return this.defensiveOrder(seat)[0]??-1
  }

  private gain(team:Side,points:number){
    if(this.teamUsed[team]||this.shootout||this.penaltyActive)return
    const value=points*(this.rules.seconds&&this.time>=this.rules.seconds*.75?2:1)
    this.meter[team]=Math.min(30,this.meter[team]+value)
  }

  teamReady(team:Side){
    return !this.rush&&!this.teamUsed[team]&&this.meter[team]>=30&&this.phase==='play'&&
      !this.shootout&&!this.penaltyActive&&!this.restartKind&&!this.retrieval&&!this.awaitingKickoff&&
      this.players[this.owner]?.team===team&&!this.isKeeper(this.owner)&&this.ball.x*direction(team)>0
  }

  private startRush(p:Player){
    const team=p.team
    if(!this.teamReady(team))return false
    const club=this.techniques[p.id].team,play=plays[club]
    const ranking=(q:Player)=>play.order==='wing'?-Math.abs(q.z):play.order==='back'?q.x*direction(team):
      (play.order==='near'?1:-1)*distance(q,p)
    const [relay,finisher]=this.players.filter(q=>q.team===team&&q!==p&&!this.isKeeper(q.id))
      .sort((a,b)=>ranking(a)-ranking(b))
    if(!finisher)return false
    this.rush={team,club,source:p.id,relay:relay.id,finisher:finisher.id,stage:0,since:this.playTick}
    this.teamUsed[team]=true
    this.meter[team]=0
    this.trick=this.link=null
    this.preparation=undefined
    this.events.push('rush')
    // Rio ouvre par une diagonale balle au pied avant ses appels croisés.
    if(club!==6)this.rushPass(p,relay)
    return true
  }

  private rushPass(p:Player,q:Player){
    const r=this.rush!,play=plays[r.club]
    const d=distance(this.ball,q),speed=Math.max(d/.52,r.stage?play.second:play.first)
    const t=Math.max(.07,d/speed)
    const h=r.stage?play.loft:r.club===2?.85:.18
    const flight=r.club===9&&r.stage===1?t*.57:t
    const lift=((flight===t?h:R)-this.ball.y)/flight+4.905*(flight+STEP)
    const bend=direction(p.team)*play.curve*(r.stage?1:-.6)
    const lead=Math.min(.19,t*.52)
    const x=clamp(q.x+q.vx*lead,1-this.X,this.X-1)
    const z=clamp(q.z+q.vz*lead,1-this.Z,this.Z-1)
    this.launch(p,x,z,speed,lift,q.id)
    this.ball.vz-=bend*t*.5
    this.passTarget={x,z}
    if(r.club===5||r.club===7){
      p.fx*=-1;p.fz*=-1
      if(r.club===5&&r.stage===1)this.contactMove={id:p.id,style:'heel',until:this.playTick+32}
    }
  }

  private progressRush(){
    const r=this.rush
    if(!r)return
    const age=this.playTick-r.since
    if(age>=180||this.owner>=0&&side(this.owner)!==r.team||r.finish!==undefined&&this.playTick-r.finish>48){
      this.rush=null;return
    }
    if(r.stage===2)return
    const p=this.players[r.finisher],sideZ=Math.sign(p.z||1)
    if(r.club===6&&this.owner===r.source){
      const owner=this.players[r.source],relay=this.players[r.relay]
      const dir=direction(r.team)
      if(age<25){
        this.runTo(owner,owner.x+dir*2,owner.z+dir*2,5.4)
        this.runTo(p,p.x+dir,p.z+dir*4,5.3)
        this.runTo(relay,relay.x+dir,relay.z-dir*4,5.3)
        return
      }
      this.rushPass(owner,relay)
    }
    if(!r.stage){
      const dir=direction(r.team)
      const wide=plays[r.club].order==='wing'
      const outside=r.club===3&&age<12
      this.runTo(p,p.x+dir*(r.club===4?-2:3),p.z+(outside?sideZ*2:-sideZ*(wide?3:r.club===6?5:.75)),5)
    }
    const q=this.players[this.receiver]
    if(q&&q.team===r.team)this.followPass(q,4.8)
  }

  private releaseFirstTime(p:Player,kind:Small,club?:number){
    const b=this.ball,dir=direction(p.team),play=club===undefined?undefined:plays[club]
    const pressure=clamp(1-this.space(p,dir*this.X,0)/2,0,1)
    const movement=norm(p.vx,p.vz)
    const backwards=1-(p.vx*dir+.5)/(movement+.5)
    const crossing=1-(p.vx*b.vx+p.vz*b.vz+1)/(movement*norm(b.vx,b.vz)+1)
    const angle=clamp(.76*backwards+.24*crossing,0,1.5)
    const height=Math.max(0,b.y-1.05)
    const dist=norm(this.X-dir*b.x,b.z)
    const aim=(this.players[keeperId((1-p.team) as Side)]?.z??0)
    const edge=(this.goalHalfWidth-R)*(play?.finish==='low'?.85:.68)
    const sign=club===5?Math.sign(b.z):Math.abs(aim)>.29?-Math.sign(aim):this.rand()<.5?-1:1
    const spread=(play?.spread??3.25)+angle*.37+height*.65+pressure*.35+Math.max(0,dist-10)*.12
    const z=sign*edge+(2*this.rand()-1)*spread*(this.hasKeepers?1:.38)
    const speed=play?.speed??(kind==='depth'?22.4:21.8)
    const t=Math.max(.09,dist/speed)
    const altitude=play?.height??(kind==='heel'?1.65:1.43)
    const h=play?.finish==='chip'||play?.finish==='low'?altitude:altitude+.5*this.rand()
    const lift=clamp((Math.min(h,this.crossbar-R*1.4)-b.y)/t+4.905*t,-5,9)
    const special=play&&play.finish==='drive'&&this.techniques[p.id].kind==='shot'&&
      (p.team?this.awayCooldown:this.boostCooldown)<=0&&!this.techniques[p.id].condition
    this.contactMove={id:p.id,style:b.y>1.29?'head':kind==='depth'||play?.finish==='volley'?'volley':'strike',until:this.playTick+35}
    if(special)this.shoot(p,z,0,true)
    else {
      this.launch(p,dir*(this.X+.24),z,speed,lift,-1)
      if(club===10){
        // L’extérieur du pied ramène le ballon en fin de trajectoire.
        this.ball.vz+=dir*4.5*t
      }
    }
    this.comboResult=play?'team':kind
    this.events.push('combo')
  }

  private connect(p:Player){
    const r=this.rush
    if(r&&r.stage<2&&p.team===r.team&&p.id===this.receiver){
      if(r.stage===0){
        r.stage=1
        this.rushPass(p,this.players[r.finisher])
      }else{
        r.stage=2;r.finish=this.playTick
        this.releaseFirstTime(p,'direct',r.club)
      }
      return true
    }
    const link=this.link
    if(!link||p.id!==link.target||!link.queued)return false
    if(link.kind==='return'){
      if(link.returning){
        this.comboResult='return'
        this.events.push('combo')
        this.gain(p.team,3)
        return false
      }
      this.gain(p.team,1)
      const q=this.players[link.source]
      this.pass(p,q.id,'through')
      this.link={...link,source:p.id,target:q.id,returning:true,since:this.playTick,length:distance(p,q)}
      return true
    }
    this.gain(p.team,4)
    this.releaseFirstTime(p,link.kind)
    return true
  }

  private comboInput(keys:Input,seat:Side){
    const id=seat?this.secondActive:this.active
    const p=this.players[id]
    if(!p)return
    if(this.rush&&this.rush.team===p.team){
      keys.shoot=keys.pass=keys.swap=keys.boost=keys.through=keys.lob=false
      keys.flick=keys.gesture=undefined
      return
    }
    if(keys.team&&this.players[this.owner]?.team===p.team&&this.startRush(this.players[this.owner])){
      keys.shoot=keys.pass=keys.swap=keys.boost=keys.through=keys.lob=false
      keys.flick=keys.gesture=undefined
      return
    }
    const link=this.link
    if(!link||p.team!==side(link.target)||this.receiver!==link.target||link.returning)return
    if(link.kind==='return'&&keys.pass&&this.playTick-link.since<=180){
      link.queued=true
      keys.pass=keys.lob=keys.through=false
    }else if(keys.shoot&&!keys.boost){
      if(link.kind==='return')link.kind='direct'
      link.queued=true
      keys.shoot=false
    }
  }

  private chooseDefender(seat:Side,k:Input){
    const st=this.switches[seat],now=this.playTick
    const current=seat?this.secondActive:this.active,p=this.players[current]
    const manual=!!(k.swap||k.keeper||k.flick||k.pick!==undefined)
    if(!manual){
      if(this.owner>=0||now-st.manual<60||now-st.auto<30||now%8||
         this.receiver>=0&&side(this.receiver)===p.team||this.isKeeper(current)&&st.order[0]===current)return
      if((seat?this.secondLock:this.switchLock)>0)return
    }
    let order=this.defensiveOrder(seat)
    if(!order.length)return
    let target=order[0]
    if(k.keeper&&this.hasKeepers){
      target=keeperId(p.team)
      order=[target]
    }else if(k.pick!==undefined){
      if(!order.includes(k.pick))return
      target=k.pick
    }else if(k.flick){
      const f=k.flick
      let best=.25
      for(const id of order){
        const q=this.players[id],d=distance(p,q)
        if(d<.01)continue
        const alignment=((q.x-p.x)*f.x+(q.z-p.z)*f.z)/d
        if(alignment>best){best=alignment;target=id}
      }
      if(best===.25)return
    }else if(k.swap&&now-st.manual<=72&&st.order.length>1&&st.order.every(id=>order.includes(id))){
      order=st.order
      target=order[(st.index+1)%order.length]
    }
    if(manual){
      st.manual=now;st.order=order;st.index=order.indexOf(target)
    }else{
      if(current===target||distance(this.players[target],this.ball)>distance(p,this.ball)+6)return
      st.auto=now
    }
    const q=this.players[target]
    if(current!==target){
      st.carry=now+24;st.dx=q.vx;st.dz=q.vz
    }
    if(seat)this.selectSecond(target,manual?.5:.25)
    else this.select(target,manual?.5:.25)
  }

  private trickInput(p:Player,keys:Input,ai=false){
    if(this.isKeeper(p.id)||this.moves[p.team]||this.caught)return false
    if(this.trick?.actor===p.id)return true
    if(keys.pass||keys.shoot||keys.swap||this.playTick<this.availableTrick[p.team])return false
    const f=keys.flick
    const kind=keys.gesture??(f?interpret(p,f):undefined)
    if(!kind)return false
    const q=this.players[this.nearest(p.team?0:1,p)]
    const d=distance(p,q),front=((q.x-p.x)*p.fx+(q.z-p.z)*p.fz)/Math.max(.01,d)
    if(kind==='bridge'&&(d>=2||front<.8||this.isKeeper(q.id)))return false
    const hand=Math.sign(f?p.fx*f.z-p.fz*f.x:0)||Math.sign((q.z-p.z)*p.fx-(q.x-p.x)*p.fz)||1
    const length=kind==='spin'?68:kind==='bridge'?53:kind==='fake'?41:46
    const placed=d<=2.1&&front>-.24&&q.lunge<.11
    const won=placed&&this.rand()<.68
    if(won){
      q.stumble=q.recovery=.42
      q.press=q.lunge=0
      q.vx-=p.fz*hand*2;q.vz+=p.fx*hand*2
    }else if(d<2.3)q.press=.42
    this.trick={actor:p.id,kind,length,ticks:0,hand,angle:Math.atan2(p.fz,p.fx),won,rival:q.id}
    this.availableTrick[p.team]=this.playTick+120
    this.events.push('trick')
    if(ai)p.think=length*STEP
    return true
  }

  private tickTrick(){
    const t=this.trick
    if(!t)return
    if(this.owner!==t.actor||++t.ticks>t.length){this.trick=null;return}
    const p=this.players[t.actor],f=trickFrame(t)
    p.dx=f.dx;p.dz=f.dz;p.fx=f.fx;p.fz=f.fz
  }

  private controls(keys: Input) {
    const b = this.ball
    if (this.options.control === 'team') {
      if (green(this.owner)) {
        if (this.active !== this.owner) this.select(this.owner, 0)
      } else this.chooseDefender(0,keys)
    }

    const p = this.players[this.active]
    const strength = norm(keys.x, keys.z)
    const hasBall = this.owner === p.id
    const ally = green(this.owner)
    const incoming = this.owner === -1 && (this.receiver === p.id || distance(b, p) < 1.6)
    if(hasBall&&this.trickInput(p,keys))return
    if (hasBall && !this.caught) this.evadeInput(p,keys)
    if (hasBall && this.buffer <= 0 && !keys.pass && !keys.shoot) this.tryExit(p, keys)
    if (keys.pass || keys.shoot) {
      if (hasBall || incoming) {
        // Mise en mémoire pour une passe ou une frappe en première intention.
        this.bufferedShot = keys.shoot
        this.bufferedBoost = keys.shoot && !!keys.boost
        this.bufferedPass = keys.lob ? 'lob' : keys.through ? 'through' : 'normal'
        this.passStyle={callRun:!!keys.callRun,heel:!!keys.heel,x:this.passAim.x}
        this.buffer = .25
      } else if (ally && keys.pass) {
        this.call = 1.6
        this.players[this.owner].think = 0
      } else if (!ally && !this.caught) {
        if (keys.shoot) this.tackle(p)
        else p.press = 0.65
      }
    }
    if (hasBall && this.buffer > 0) {
      this.buffer = 0
      if (this.bufferedShot && this.bufferedBoost && this.canBoost && this.playSignature(p,this.shotAim,keys.sprint)) {
        // Passe, dribble ou sortie en conduite déjà lancée.
      } else if (this.isKeeper(p.id) && !this.keeperRoaming(p.id) && this.bufferedShot) {
        this.distribute(p, this.choosePass(p, this.shotAim.x, this.shotAim.z), true)
      } else if (this.bufferedShot) {
        const aim = Math.abs(this.shotAim.z) > 0.16 ? this.shotAim.z * (this.goalHalfWidth - R) * 0.77 : this.corner(p)
        this.shoot(p, aim, 0.58, this.bufferedBoost && this.canBoost)
      } else {
        const id = this.choosePass(p, this.passAim.x, this.passAim.z)
        if (this.isKeeper(p.id) && !this.keeperRoaming(p.id) && this.bufferedPass === 'normal') this.distribute(p, id, false)
        else this.pass(p, id, this.bufferedPass,this.passStyle)
      }
    }

    const speed = (keys.sprint ? 5.8 : 4.35) / Math.max(1, strength)
    p.dx = this.backPassHeld && p.id === 2 ? 0 : keys.x * speed
    p.dz = keys.z * speed
    if (p.press > 0 && !ally && !this.caught) {
      this.assistPress(p, keys, strength)
    } else if (incoming && this.receiver === p.id) {
      // L’axe servant à choisir le partenaire ne doit pas le faire fuir sa passe.
      this.followPass(p, 5.7)
    }
  }

  private secondAim(): XZ {
    const keys = this.secondKeys
    return keys.shoot ? this.secondShotAim : keys.pass ? this.secondPassAim : keys
  }

  // Le second humain pilote un équipier distinct ou le camp qui attaque à gauche.
  // Seule la sélection et la mémoire d’entrée changent. Les gestes sont ceux du solo.
  private controlSecond() {
    const team:Side = this.versus ? 1 : 0
    const keys = this.secondKeys, b = this.ball
    const ally = this.players[this.owner]?.team === team
    const chooses = this.versus && ally ? this.owner : -1
    this.secondBuffer -= STEP
    this.secondLock -= STEP
    const current = this.players[this.secondActive]
    const strength = norm(keys.x, keys.z)
    if (chooses >= 0 && this.secondActive !== chooses) this.selectSecond(chooses)
    else if(!ally)this.chooseDefender(1,keys)
    else if(!this.versus&&keys.swap&&this.owner!==this.secondActive)
      this.selectSecond(this.nearest(team,b,current.id,true,this.active),.5)
    const p = this.players[this.secondActive]
    const hasBall = p.id === this.owner
    const incoming = this.owner < 0 && (this.receiver === p.id || distance(b, p) < 1.6)
    if(hasBall&&this.trickInput(p,keys))return
    if (hasBall && !this.caught) this.evadeInput(p,keys)
    if (hasBall && !keys.pass && !keys.shoot) this.tryExit(p, keys)
    if (keys.pass || keys.shoot) {
      if (hasBall || incoming) {
        this.secondBuffer = .25
        Object.assign(this.secondAction, keys, this.secondAim())
      } else if (!ally && !this.caught) {
        if (keys.shoot) this.tackle(p)
        else p.press = .65
      }
    }
    if (hasBall && this.secondBuffer > 0) {
      this.secondBuffer = 0
      const a = this.secondAction, boost = !!a.boost && this.secondBoost
      const keeper = this.isKeeper(p.id)
      if(a.shoot&&boost&&this.playSignature(p,a,a.sprint)){
        // Même résolution que celle du premier humain.
      }else if (a.shoot && !(keeper && (boost || !this.keeperRoaming(p.id)))) {
        const aim = Math.abs(a.z) > .16 ? a.z * (this.goalHalfWidth - R) * .77 : this.corner(p)
        this.shoot(p, aim, .58, boost)
      } else {
        const target = this.choosePass(p, a.x, a.z)
        if (keeper && boost) this.specialPass(p, target)
        else if (keeper && !this.keeperRoaming(p.id) && !a.lob && !a.through) this.distribute(p, target, a.shoot)
        else this.pass(p, target, a.lob ? 'lob' : a.through ? 'through' : 'normal',a)
      }
    }
    const speed = (keys.sprint ? 5.8 : 4.35) / Math.max(1, strength)
    p.dx = this.awayBackPass && p.id === 5 ? 0 : keys.x * speed
    p.dz = keys.z * speed
    if (p.press > 0 && !ally && !this.caught) this.assistPress(p, keys, strength)
    else if (incoming && this.receiver === p.id) this.followPass(p, 5.7)
  }

  private assistPress(p: Player, keys: Input, strength: number) {
    const b = this.ball
    const st = this.switches[p.id === this.active ? 0 : 1]
    // Le bouton de pressing prime sur une direction déjà maintenue.
    // Le retour au neutre permet de redemander cette même direction.
    if (keys.pass) {
      st.presser = p.id
      st.pressX = keys.x
      st.pressZ = keys.z
    }
    if (strength < .35 || st.presser !== p.id) st.pressX = st.pressZ = 0
    const changed = norm(keys.x - st.pressX, keys.z - st.pressZ) > .45
    // Recul volontaire à plus de 120° de la balle. Un tacle reste engagé.
    const toward = keys.x * (b.x - p.x) + keys.z * (b.z - p.z)
    if (changed && p.lunge <= 0 && strength >= .65 && toward < -.5 * strength * distance(p, b)) {
      p.press = 0
      st.carry = 0
      st.presser = -1
      return
    }
    this.runTo(p, b.x + b.vx * .08, b.z + b.vz * .08, 5.9)
  }

  private selectSecond(id: number, delay = 0) {
    if (id < 0 || id === this.active || id === this.secondActive) return
    if (this.secondActive >= 0) this.players[this.secondActive].think = 0
    this.secondActive = id
    this.secondLock = delay
    this.secondBuffer = 0
  }

  private runTo(p: Player, x: number, z: number, speed: number) {
    if (this.maracana && !this.restartKind) {
      for (const s of [-1, 1]) ({ x, z } = outOfZone(x, z, s, this.X, this.goalHalfWidth, 7))
    }
    const dx = x - p.x
    const dz = z - p.z
    const factor = Math.min(5, speed / Math.max(0.01, norm(dx, dz)))
    p.dx = dx * factor
    p.dz = dz * factor
  }

  private resetGuards() {
    this.stopDelivery()
    this.preparation=undefined
    this.moves.fill(null)
    this.flight=undefined
    this.reprise=-1
    this.caught = false
    this.roaming = this.awayRoaming = this.awayBackPass = false
    this.backPassHeld = false
    this.exitReady = !this.pending.sprint || norm(this.pending.x, this.pending.z) < 0.2
    this.dives.fill(0)
    this.threatTime.fill(0)
  }

  // Viser seul conserve le choix de relance. Un sprint déjà engagé à la
  // réception ne doit pas transformer un arrêt ou un six mètres en sortie.
  private tryExit(p: Player, keys: Input) {
    if ((p.id !== 2 && !(this.versus && p.id === 5)) || !this.isKeeper(p.id) || this.keeperRoaming(p.id)) return false
    if (keys.swap || (this.caught && this.age + 1e-8 >= 3)) return this.dropToFeet(p.team)
    if (!keys.sprint || norm(keys.x, keys.z) < 0.2) {
      this.exitReady = true
      return false
    }
    if (!this.exitReady) return false
    return this.dropToFeet(p.team)
  }

  private dropToFeet(team: Side) {
    if (team === 0) this.roaming = true
    else this.awayRoaming = true
    this.caught = false
    this.dives[team] = 0
    return true
  }

  private distribute(p: Player, id: number, clear: boolean) {
    const q = this.players[id]
    // Un défenseur peut encore se décaler pendant le trajet. Une ligne trop
    // étroite appelle un ballon piqué vers le même partenaire, sans changer de cible.
    const d = distance(p, q)
    if (!clear && d < 14.5 && this.space(p, q.x, q.z) > clamp(0.24 * d, 0.88, 2.15)) {
      this.pass(p, id)
      return
    }
    // Dégagement vers une course du partenaire, avec retombée avant la ligne.
    const dir = direction(p.team)
    const x = clamp(q.x + (clear ? 3.4 : 1.45) * dir, 1.5 - this.X, this.X - 1.5)
    const z = clamp(q.z + q.vz * 0.35, 1.1 - this.Z, this.Z - 1.1)
    this.lob(p, id, x, z)
    this.call = 0
  }

  private guard(p: Player) {
    if (this.frozen(p)) return
    if(this.preparation?.id===p.id)return
    if (this.keeperRoaming(p.id)) {
      if (this.owner === p.id) return
      // Retour en course, accélération et contacts identiques au jeu de champ.
      // Reprendre la garde dans l'axe, sans replacer le gardien par un saut.
      const homeX = -direction(p.team) * this.keeperHome
      if (norm(p.x - homeX, p.z) > 0.45) {
        this.runTo(p, homeX, 0, 5.8)
        return
      }
      if (p.team === 0) this.roaming = false
      else this.awayRoaming = false
    }
    const team = p.team
    const dir = direction(team)
    const b = this.ball
    const skill = KEEPER_SKILLS[team === 0 || this.versus ? 1 : this.options.difficulty]
    const special=this.techniques[p.id]
    const inward = -b.vx * dir
    const ahead = (b.x - p.x) * dir
    const incoming = this.owner < 0 && inward > 4 && ahead > 0 &&
      (this.lastKick < 0 || side(this.lastKick) !== team)
    this.threatTime[team] = incoming ? this.threatTime[team] + STEP : 0
    if(team===1&&!this.versus&&!this.moves[team]&&(
        special.condition==='line'&&incoming&&this.threatTime[team]===STEP&&
          (special.id!=='punch'||b.vy>2)||
        special.condition==='rush'&&this.owner>=0&&green(this.owner)&&ahead>0&&ahead<4.2&&Math.abs(b.z)<4&&this.elapsed%30===0
      )&&this.aiSpecial(p))this.startMove(p)
    let dive = 0

    if (this.owner === p.id) {
      // Le joueur peut viser une relance ou dégager. En solo, il peut demander
      // la balle au gardien, qui reste autonome comme l’autre coéquipier.
      const human = p.id === this.active || p.id === this.secondActive
      const called = team === 0 && !human && this.call > 0
      p.dx = p.dz = 0
      if (!human && this.age + 1e-8 >= (called ? 0.32 : 0.85)) {
        let id = called ? this.active : this.choosePass(p, 0, 0)
        // Une relance aérienne vers le joueur humain immobile, sans appel,
        // laisse le temps au pressing de revenir. Chercher l’appui court.
        if(!called && id===this.active && distance(p,this.players[id])>14.5 &&
           norm(this.players[id].vx,this.players[id].vz)<.2){
          const near=this.nearest(team,p,id,true)
          if(near>=0 && distance(p,this.players[near])<14.5)id=near
        }
        if (this.aiSpecial(p)){
          if(special.legacy===undefined&&(!special.condition||special.kind==='pass'))this.notice(p,id)
          else this.specialPass(p,id)
        }
        else this.distribute(p, id, false)
      }
    } else {
      // Le gardien suit l’angle du ballon. Il peut fermer un face-à-face
      // mais ne quitte pas sa surface pour se lancer au pressing.
      const depth = this.X + dir * b.x
      const friendly = this.owner >= 0 && side(this.owner) === team
      const direct=this.link?.queued&&side(this.link.source)!==team
      let line = friendly ? this.X - 1.8 : this.keeperHome
      let target = clamp(b.z * (friendly ? 0.08 : 0.22), -1.38, 1.38)
      if(direct)line-=.58
      if (this.receiver === p.id) {
        line = -dir * p.x
        target = p.z
      } else if (incoming) {
        // La lecture du tir commence seulement après le départ du ballon.
        // Aucune connaissance de la cible choisie par le tireur.
        line = -dir * p.x
        target = p.z
        const read=this.moves[team]?.kind==='read'
        if (this.threatTime[team] >= skill.reaction+(read?.12:0) && p.recovery <= 0) {
          const eta = ahead / inward
          const projected = b.z + b.vz * eta + (read&&this.boosted?.5*this.curve*eta*eta:0)
          target = clamp(projected, -this.goalHalfWidth + 0.21, this.goalHalfWidth - 0.21)
          if (eta < 0.25) dive = clamp((projected - p.z) / 0.9, -1, 1)
        }
      } else if (!friendly && depth < 3.8 && Math.abs(b.z) < this.pitch.boxHalfWidth) {
        line = clamp(-dir * b.x + 0.35, this.X - 1.95, this.X - 0.58)
        target = clamp(b.z, -this.goalHalfWidth - 0.05, this.goalHalfWidth + 0.05)
      }
      if(p.id===this.active||p.id===this.secondActive){
        const at=p.id===this.active?0:1
        if(this.switches[at].order[0]===p.id){
          p.dx=clamp(p.x+p.dx*STEP,-dir*this.keeperHome-3,-dir*this.keeperHome+3)===p.x+p.dx*STEP?p.dx:0
          if(p.x*dir>=-this.boxX&&p.dx*dir>0)p.dx=0
          if(Math.abs(p.z)>=this.pitch.boxHalfWidth&&p.dz*p.z>0)p.dz=0
          return
        }
      }
      this.runTo(p, -dir * line, target, skill.speed)
    }
    const current = this.dives[team]
    const extension=this.moves[team]?.kind==='read'?21:7.8
    const rate = (Math.abs(dive) > Math.abs(current) ? extension : 3.7) * STEP
    this.dives[team] += clamp(dive - current, -rate, rate)
  }

  private save(p: Player, speed: number): boolean {
    const b = this.ball
    const dir = direction(p.team)
    const ahead = (b.x - p.x) * dir
    if (p.recovery > 0 || ahead < -0.06 || ahead > 0.4 || p.x * dir > -this.boxX ||
      b.x * dir > -this.boxX || Math.abs(b.z) > this.pitch.boxHalfWidth) return false
    const offset = b.z - p.z
    const stretch = Math.max(0, this.dives[p.team] * Math.sign(offset))
    // Le corps protège le centre. Le bras n’agrandit la portée que du côté
    // où il est déjà déployé, avec moins de hauteur en bout de plongeon.
    const type=this.moves[p.team]?.kind
    const reach = ((type==='read'?.64:.5) + .58 * stretch)*(type==='reach'&&b.y>.55?1.25:1)
    // Sur les nouveaux tirs hauts, le temps de lecture permet de
    // privilégier la détente verticale. Elle réduit la portée latérale.
    const jump=this.boosted&&this.flight?.id==='top'&&b.y>1.82&&this.threatTime[p.team]>.41
    const tip=this.boosted&&this.flight?.id==='fall'&&b.y>1.8&&b.vy<0
    const height=jump?2.18:tip?2.24:1.83-.31*stretch
    if(Math.abs(offset)>reach+(jump?.11:0)||b.y>height)return false
    this.events.push('save')
    if(type==='read')this.moves[p.team]=null
    const punch=type==='punch'&&b.y>.95
    if (punch||type!=='grip'&&(speed > 18 || Math.abs(offset) > 0.62 || b.y > 1.32)) {
      // Repousser un ballon difficile vers l’extérieur, sans capture à distance.
      const outward = Math.sign(offset || b.z || b.vz || dir)
      b.vx = dir * (punch?this.techniques[p.id].speed:Math.max(2.8, speed * 0.29))
      b.vz = outward * Math.max(3.8, speed * 0.43)
      b.vy = punch?4.5:1.65
      this.lastKick = p.id
      this.receiver = -1
      this.age = 0
      this.passTarget = null
      this.boosted = false
      p.recovery = 0.31
    } else {
      this.take(p, true)
    }
    return true
  }

  private followPass(p: Player, speed: number) {
    const b = this.ball
    const target = this.passTarget
    // Pour une passe dans l’espace ou en cloche, courir au point de rencontre
    // tant que le ballon ne l’a pas dépassé. Éviter un retour vers le passeur.
    if (target && (target.x - b.x) * b.vx + (target.z - b.z) * b.vz > 0) {
      this.runTo(p, target.x, target.z, speed)
      return
    }
    const run = clamp(distance(b, p) / Math.max(0.1, norm(b.vx, b.vz)), 0, 0.65)
    this.runTo(p, b.x + b.vx * run, b.z + b.vz * run, speed)
  }

  private tackleReach(p:Player){
    const m=this.moves[p.team]
    return m?.actor===p.id&&m.kind==='slide'?1.13*1.4:1.13
  }

  private tackle(p: Player) {
    if (p.cooldown > 0 || p.recovery > 0) return
    p.slide = norm(p.vx, p.vz) >= 4.8 ? 1 : 0
    p.tackleFoot = (this.ball.x - p.x) * p.fz - (this.ball.z - p.z) * p.fx > 0 ? 1 : -1
    p.lunge = p.slide ? .32 : .22
    p.kick = .28
    p.cooldown = p.slide ? 1.06 : .54
    p.press = .23
  }

  private evadeInput(p:Player,keys:Input) {
    const accelerating = !!keys.sprint && norm(keys.x,keys.z) > .2
    const change = !!p.sprinting !== accelerating && norm(p.vx,p.vz) > 2 ||
      norm(p.vx,p.vz)>3 && norm(keys.x,keys.z)<.2 && norm(p.dx,p.dz)>2
    p.sprinting = accelerating
    if ((!keys.swap && !change) || p.dodge || p.evade) return
    p.evade = [.25,.20,.15][this.options.difficulty]
    p.jump = !!keys.swap
  }

  private missed(q:Player) {
    q.recovery = 1.06
    q.lunge = q.press = 0
  }

  // Décider avant de repousser les corps. La jambe peut toucher le ballon
  // par le côté, jamais passer à travers le porteur pour l’atteindre.
  private checkTackles() {
    const p=this.players[this.owner]
    if(!p || this.caught) return
    for(const q of this.players){
      if(q.team===p.team || q.lunge<=0 || q.recovery>0 || this.frozen(q))continue
      const b=this.ball, dx=b.x-q.x, dz=b.z-q.z
      const x=p.x-q.x,z=p.z-q.z,body=norm(x,z)<=CONTACT
      const reach=this.tackleReach(q)
      if(!body && norm(dx,dz)>reach)continue
      const t=clamp((x*dx+z*dz)/Math.max(.001,dx*dx+dz*dz),0,1)
      const blocked=norm(x-dx*t,z-dz*t)<.36
      if(blocked || norm(dx,dz)>reach || this.age<.35 || b.y>.65){
        if(body || blocked)this.missed(q)
        continue
      }
      if(this.escape(p,q))continue
      // À la Maracana, le contact est une faute : le porteur garde le ballon.
      if(this.maracana){this.contact(q,p);break}
      p.stumble=q.slide?.36:.22
      p.recovery=.52
      if(q.slide){
        const power=3+12*q.lunge
        this.owner=this.receiver=-1
        this.lastKick=q.id
        this.age=0
        const along=power/Math.max(.01,norm(dx,dz))
        Object.assign(b,{vx:dx*along,vz:dz*along,vy:1})
        q.lunge=q.press=0
        this.events.push('tackle')
      }else this.take(q)
      break
    }
  }

  private frozen(p: Player) {
    return this.training && this.trainingSpeed[p.id] <= 0
  }

  private move(p: Player) {
    if (this.frozen(p)) {
      p.dx = p.dz = p.vx = p.vz = 0
      return
    }
    if (this.cornerTaker === p.id) {
      // Franchir les deux lignes dans la foulée du centre, sans saut de position.
      const t = this.cornerTime / CORNER_FOLLOW
      const ease = t * t * (3 - 2 * t)
      const x = Math.sign(p.x) * (this.X - 0.34 + 0.38 * ease)
      const z = Math.sign(p.z) * (this.Z - 0.34 + 0.54 * ease)
      p.vx = (x - p.x) / STEP
      p.vz = (z - p.z) / STEP
      p.x = x
      p.z = z
      return
    }
    if (this.thrower === p.id) {
      // Le lanceur rentre progressivement sur le terrain après le lâcher.
      const t = this.throwTime / THROW_FOLLOW
      const z = Math.sign(p.z) * (this.Z - 0.34 + 0.61 * t * t * (3 - 2 * t))
      p.vz = (z - p.z) / STEP
      p.z = z
      return
    }
    const owns = this.owner === p.id
    if(!owns&&(p.id===this.active||p.id===this.secondActive)){
      const hold=this.switches[p.id===this.active?0:1]
      if(hold.carry>this.playTick&&!p.press){p.dx=hold.dx;p.dz=hold.dz}
    }
    let speed = owns ? 0.90 : 1
    if (p.recovery > 0) speed *= 0.28
    if (p.slide && p.lunge <= 0 && !owns) {
      p.dx = p.dz = 0
      p.recovery = Math.max(p.recovery,p.slide)
    }
    if (p.lunge > 0 && !owns) {
      speed = 1.09
      this.runTo(p, this.ball.x, this.ball.z, 6.8)
    } else if (p.cooldown > 0.63 && !owns) speed *= 0.53
    if (this.training) speed *= clamp(this.trainingSpeed[p.id] ?? 1, 0, 1)
    const field = this.stadium
    speed *= field.run
    const pace = Math.min(1, norm(p.vx, p.vz) / 5.8)
    if (this.maracana) {
      // Course et sprint usent l'endurance, la marche en rend un peu ; à bout, la vitesse baisse d'un cinquième.
      const use = pace < 0.25 ? -0.0035 : 0.0009 + 0.0022 * pace * pace + (p.sprinting ? 0.0025 : 0)
      this.stamina[p.id] = clamp(this.stamina[p.id] - use * STEP, 0, 1)
      speed *= 0.8 + 0.2 * this.stamina[p.id]
    }
    const intent = norm(p.dx, p.dz)
    const desired = intent * speed
    if (field.id === 'douala' && desired > 0 && !(p.jump && p.dodge)) {
      // Même résistance pour l’IA et les deux joueurs, sans modifier la visée.
      // Le lissage annule la pente au bord, sans inertie après la sortie.
      const depth = puddleDepth(p.x, p.z)
      const effort = Math.min(1, intent / 5.8)
      speed *= 1 - depth * depth * (3 - 2 * depth) * (.025 + .08 * effort ** 3)
    }
    const dx = p.dx * speed - p.vx
    const dz = p.dz * speed - p.vz
    // Appui fort au démarrage, moins de réserve à pleine vitesse. En freinage,
    // l’appui reprend la vitesse existante avant de relancer dans l’autre sens.
    const braking = p.vx * dx + p.vz * dz < 0
    const accel = p.lunge > 0 ? 60 : braking ? 34 + 10 * pace : 35 - 14 * pace
    const blend = Math.min(1, STEP * accel / Math.max(0.001, norm(dx, dz)))
    p.vx += dx * blend
    p.vz += dz * blend
    p.x += p.vx * STEP
    p.z += p.vz * STEP
    if (this.isKeeper(p.id) && !this.keeperRoaming(p.id) && p.kick < 0.21) {
      const dir = direction(p.team)
      const angle = this.owner === p.id ? 0 :
        clamp(Math.atan2(this.ball.z - p.z, Math.max(0.5, (this.ball.x - p.x) * dir)), -0.8, 0.8)
      p.fx = dir * Math.cos(angle)
      p.fz = Math.sin(angle)
    } else if (desired > 0.2 && p.kick < 0.21) {
      // Le regard anticipe l’appui suivant, même avant l’arrêt d’un demi-tour.
      const angle = Math.atan2(p.fz, p.fx)
      const delta = Math.atan2(p.dz, p.dx) - angle
      const turn = (24 - 9 * pace) * STEP
      const next = angle + clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -turn, turn)
      p.fx = Math.cos(next)
      p.fz = Math.sin(next)
    }
  }

  private separate() {
    for (const p of this.players) {
      for (let i = p.id + 1; i < this.players.length; i++) {
        const q = this.players[i]
        const d = distance(p, q)
        if (d >= CONTACT) continue
        const nx = d ? (q.x - p.x) / d : 1
        const nz = d ? (q.z - p.z) / d : 0
        const weight = this.frozen(p) ? 0 : this.frozen(q) ? 1 : 0.5
        if (weight === 0 && this.frozen(q)) continue
        const adjust = CONTACT - d
        p.x -= nx * adjust * weight
        p.z -= nz * adjust * weight
        q.x += nx * adjust * (1 - weight)
        q.z += nz * adjust * (1 - weight)
        // Amortir la compression du choc sans freiner la course tangentielle.
        const impulse = Math.max(0, (p.vx - q.vx) * nx + (p.vz - q.vz) * nz)
        p.vx -= nx * impulse * weight
        p.vz -= nz * impulse * weight
        q.vx += nx * impulse * (1 - weight)
        q.vz += nz * impulse * (1 - weight)
      }
      if (p.id === this.cornerTaker || this.frozen(p)) continue
      if (Math.abs(p.x) > this.X - 0.34 && p.x * p.vx > 0) p.vx = 0
      if (Math.abs(p.z) > this.Z - 0.34 && p.z * p.vz > 0) p.vz = 0
      p.x = clamp(p.x, -this.X + 0.34, this.X - 0.34)
      if (p.id !== this.thrower) p.z = clamp(p.z, -this.Z + 0.34, this.Z - 0.34)
    }
  }

  private take(p: Player, saved = false) {
    this.reprise=-1
    this.caught = saved
    const old = this.owner
    this.releaseLimit=0
    if(old===-1&&this.lastKick>=0){
      const same=side(this.lastKick)===p.team
      if(same&&this.receiver===p.id&&this.lastKick!==p.id)this.gain(p.team,1)
      else if(!same&&!saved&&this.receiver>=0)this.gain(p.team,2)
    }
    this.link=null
    if(this.rush)this.rush=null
    if(old!==p.id)this.trick=null
    this.boosted = false
    // Une perte du gardien volant met fin à la commande de relance.
    if(old>=0&&this.isKeeper(old)&&p.team!==side(old)){
      if(old===this.active)this.select(this.defensiveOrder(0)[0],.5)
      else if(old===this.secondActive)this.selectSecond(this.defensiveOrder(1)[0],.5)
    }
    if (old !== -1 && old !== p.id) {
      this.players[old].recovery = 0.52
      this.events.push('tackle')
    } else if (!saved && this.lastKick >= 0 && side(this.lastKick) !== p.team) {
      this.events.push('tackle')
    }
    if (p.id !== this.active) this.buffer = 0
    if (p.id !== this.secondActive) this.secondBuffer = 0
    this.owner = p.id
    this.closingDefender = -1
    this.passTarget = null
    this.stridePhase = 0
    if (this.versus && p.team === 1) this.selectSecond(p.id)
    const receiving = p.id === this.secondActive ? this.secondKeys : this.pending
    if (this.versus && p.id === 5 && this.isKeeper(p.id)) {
      this.awayRoaming = !saved
      if (!saved) this.dives[1] = 0
    }
    if (p.id === 2 && this.isKeeper(p.id)) {
      this.roaming = !saved && this.options.control === 'team'
      if (this.roaming) this.dives[0] = 0
    }
    if (this.isKeeper(p.id) && !this.keeperRoaming(p.id)) {
      this.exitReady = !receiving.sprint || norm(receiving.x, receiving.z) < 0.2
      p.vx = p.vz = p.dx = p.dz = 0
      p.fx = direction(p.team)
      p.fz = 0
    } else if (p.id === this.secondActive || p.team === 0 && (this.options.control === 'team' || p.id === this.active)) {
      // Amortir l’élan de réception et pousser le premier appui vers le stick.
      const { z } = receiving
      const x = this.backPassHeld && p.id === 2 || this.awayBackPass && p.id === 5 ? 0 : receiving.x
      const extent = norm(x, z)
      const push = extent > 0.16 ? 1.25 / Math.max(1, extent) : 0
      p.vx = p.vx * 0.4 + x * push
      p.vz = p.vz * 0.4 + z * push
    }
    this.receiver = this.lastKick = -1
    this.age = 0
    p.lunge = p.press = 0
    this.ball.vy = 0
    this.ball.vx = p.vx
    this.ball.vz = p.vz
    if (this.options.control === 'team' && p.team === 0) this.select(p.id, 0)
    if (p.team !== 0 || p.id === this.active) this.call = 0
    for (const q of this.players) q.think = Math.min(0.08, q.think)
  }

  private dribble() {
    const p = this.players[this.owner]
    const b = this.ball
    const pace = norm(p.vx, p.vz)
    const effort = Math.min(1, pace / 5.2)
    const intent = norm(p.dx, p.dz)
    const alignment = intent > 0.2 ? (p.fx * p.dx + p.fz * p.dz) / intent : 1
    const bend = clamp(1 - alignment, 0, 1) * clamp(pace / 2.8, 0, 1)
    // La cadence suit la distance parcourue. Une touche pousse le ballon puis
    // le porteur le rattrape avec l’autre pied. Le virage resserre la conduite.
    this.stridePhase = (this.stridePhase + pace * STEP * 2.3) % (2 * Math.PI)
    const step = Math.sin(this.stridePhase)
    const reach = 0.61 + effort * (0.29 * step * step - 0.055)
    const stride = reach + (0.43 - reach) * bend - this.catchPose * 0.22
    const lateral = step * effort * 0.085 * (1 - bend)
    const target={x:p.x + p.fx * stride - p.fz * lateral,z:p.z + p.fz * stride + p.fx * lateral}
    const move=this.moves[p.team]
    if(this.trick?.actor===p.id){
      const frame=trickFrame(this.trick)
      target.x=p.x+frame.x;target.z=p.z+frame.z
    }else if(move?.actor===p.id)carryOffset(move,target,p)
    else if(p.dodge && !p.jump){
      const shift=.38*Math.sin(Math.PI*p.dodge/.36)
      target.x-=p.fz*shift
      target.z+=p.fx*shift
    }
    const {x:tx,z:tz}=target
    // Amorti sur la première touche, puis suivi du pied dans le repère du joueur.
    b.x += p.vx * STEP
    b.z += p.vz * STEP
    // Le premier contrôle absorbe l’écart sur plusieurs pas, sans arracher
    // le ballon au point de contact pour le recoller directement au pied.
    const factor = this.age < 0.1
      ? STEP * Math.min(29, 10 / Math.max(0.01, norm(tx - b.x, tz - b.z)))
      : STEP * (33 + 16 * bend)
    b.x += (tx - b.x) * factor
    b.z += (tz - b.z) * factor
    b.y += clamp(R + this.catchPose * 0.86 + (p.jump&&p.dodge?.26*Math.sin(Math.PI*p.dodge/.36):0) - b.y, -STEP * 8, STEP * 8)
    b.vx = p.vx
    b.vz = p.vz
    if (this.onFrame()) b.x = clamp(b.x, -this.X + R, this.X - R)
    if (this.crossedLine(p.team)) return
    // Éviter l’aller-retour instantané de la possession à deux.
    // Un arrêt maîtrisé reste protégé jusqu’à la relance. Une passe en
    // retrait contrôlée au pied reste disputable comme une balle de champ.
    if (this.age < 0.35 || this.caught) return
    const q = this.players[this.nearest(p.team === 0 ? 1 : 0, b)]
    const range = q.press > 0 ? 0.89 : q.id === this.active || q.id === this.secondActive ? 0.74 : 0.59
    if (q.lunge<=0 && !this.frozen(q) && q.recovery <= 0 && distance(b, q) < range && !this.escape(p,q)) this.take(q)
  }

  private inGoalMouth() {
    return Math.abs(this.ball.z) <= this.goalHalfWidth - R && this.ball.y <= this.crossbar - R
  }

  private onFrame() {
    const z = Math.abs(this.ball.z)
    const y = this.ball.y
    return z <= this.goalHalfWidth + R && y <= this.crossbar + R &&
      (z > this.goalHalfWidth - R || y > this.crossbar - R)
  }

  private crossedLine(lastTeam: Side) {
    const b = this.ball
    if (this.warmup && (Math.abs(b.x) >= this.X + R || Math.abs(b.z) >= this.Z + R)) {
      // Un nouveau ballon remplace les touches, corners et célébrations.
      if (!this.inGoalMouth()) {
        this.restart(0)
        return true
      }
      this.warmupGoalTime = 0.65
      b.x = Math.sign(b.x) * (this.X + 0.42)
      this.owner = this.receiver = -1
      this.link = this.rush = this.trick = null
      this.boosted = false
      b.vx = b.vy = b.vz = 0
      return true
    }
    // À Peckham les quatre grilles renvoient la balle, sauf dans l’ouverture
    // du but. Un porteur peut longer le mur sans perdre la balle à chaque pas.
    const wall = this.stadium.fence
    if (wall && !this.penaltyActive && !this.shootout) {
      let bounced = false
      if (Math.abs(b.z) > this.Z - R) {
        b.z = Math.sign(b.z) * (this.Z - R)
        if (b.vz * b.z > 0) { b.vz *= -wall; bounced = true }
      }
      // Un tir qui longe la cage reste libre jusqu'au muret. Ne pas
      // compter comme but un retour qui entrerait par le dos du filet.
      const end=limitX(this.stadium.id,this.X)-R
      const behind=Math.abs(b.x)>this.X+R+Math.abs(b.vx)*STEP+.001 || Math.abs(b.x)>this.X&&b.x*b.vx<0
      if (behind && Math.abs(b.z)<this.goalHalfWidth+R && Math.abs(b.x)<this.X+2.3){
        b.z=Math.sign(b.z||1)*(this.goalHalfWidth+R)
        if(b.vz*b.z<0)b.vz*=-.48
      }
      if ((!this.inGoalMouth()||behind) && Math.abs(b.x) > end) {
        b.x = Math.sign(b.x) * end
        if (b.vx * b.x > 0) { b.vx *= -wall; bounced = true }
      }
      if (bounced && this.owner < 0) {
        this.receiver = -1
        this.boosted = false
      }
      if((!this.inGoalMouth()||behind)&&Math.abs(b.x)>=this.X+R){
        if(Math.abs(b.vx)>1.2)return true
        // Une balle qui n'a plus assez de vitesse pour revenir est rendue.
        b.x=Math.sign(b.x)*(this.X+R)
        if (this.maracana) this.out('goalKick', b.x > 0 ? 1 : 0, true)
        else this.out(lastTeam===(b.x>0?0:1)?'goalKick':'corner',lastTeam===0?1:0,true)
        return true
      }
    }
    // Les lignes appartiennent au terrain. Attendre la sortie du ballon entier.
    if (Math.abs(b.z) >= this.Z + R) {
      this.out('throw', lastTeam === 0 ? 1 : 0, true)
    } else if (Math.abs(b.x) >= this.X + R) {
      const attacking = b.x > 0 ? 0 : 1
      if (this.inGoalMouth()) {
        const reason = this.maracana ? this.refused(attacking) : null
        if (reason) {
          // Le filet arrête le ballon comme pour un but, puis la remise se fait au pied depuis les 6 m.
          this.refusal = { reason, team: attacking }
          this.events.push('refused')
          this.owner = this.receiver = -1
          this.link = this.rush = this.trick = null
          this.boosted = false
          Object.assign(b, { x: direction(attacking) * (this.X + 0.42), vx: 0, vz: 0, vy: Math.min(0, b.vy) })
          this.refusedTime = 1.3
        } else this.goal(attacking)
      } else if (this.maracana || lastTeam === attacking) this.out('goalKick', attacking === 0 ? 1 : 0, true)
      else this.out('corner', attacking, true)
    } else return false
    return true
  }

  /** Contact sur le porteur : une glissade est un avertissement, un autre contact une faute technique. */
  private contact(q: Player, victim: Player) {
    this.missed(q)
    victim.stumble = 0.22
    this.caution(q, q.slide ? GRADE.warn : GRADE.tech)
  }

  private caution(p: Player, grade: Grade) {
    const given = this.discipline.give(p.id, p.team, grade, this.time, this.secondHalf ? 2 : 1)
    this.events.push('grade')
    if (given.some(c => c.grade === GRADE.out)) this.exclude(p)
  }

  /** Le joueur quitte le terrain et son équipe joue en infériorité jusqu'à la fin du décompte. */
  private exclude(p: Player) {
    if (this.owner === p.id) this.owner = -1
    if (this.receiver === p.id) this.receiver = -1
    p.dx = p.dz = p.vx = p.vz = 0
    p.lunge = p.press = 0
    if (this.active === p.id) {
      const n = this.nearest(p.team, p, p.id)
      if (n >= 0 && n !== this.secondActive) this.select(n, 0.3)
    }
    if (this.secondActive === p.id) {
      const n = this.nearest(p.team, p, p.id, false, this.active)
      if (n >= 0) this.selectSecond(n, 0.3)
    }
  }

  /** Chronomètre du retrait pendant le jeu et placement des joueurs retirés à la zone de remplacement. */
  private park(paused: boolean) {
    if (!paused && this.phase === 'play') {
      for (const id of this.discipline.tick(STEP)) {
        this.players[id].recovery = 0.5
        this.rejoined.push(id)
      }
    }
    const rank = [0, 0]
    for (const p of this.players) {
      if (!this.discipline.isAway(p.id)) continue
      p.x = (p.team === 0 ? -1 : 1) * (3.5 + 1.3 * rank[p.team]++)
      p.z = this.Z + 1.9
      p.vx = p.vz = p.dx = p.dz = 0
      p.fx = 0; p.fz = -1
    }
  }

  /** Raison d'un but refusé : un attaquant dans la zone des 6 m au moment du tir, ou un tir parti de l'extérieur des 9 m. */
  private refused(attacking: Side): 'nine' | 'zone' | null {
    const s = attacking === 0 ? 1 : -1
    if (this.kickInZone) return 'zone'
    if (this.kickFrom && !inZone(this.kickFrom.x, this.kickFrom.z, s, this.X, this.goalHalfWidth, 9, 0)) return 'nine'
    return null
  }

  /** Un défenseur dans sa zone des 6 m provoque un penalty central. Renvoie vrai si le jeu est interrompu. */
  private zoneRules() {
    if (this.foulCooldown > 0) { this.foulCooldown -= STEP; return false }
    const X = this.X, post = this.goalHalfWidth
    for (const p of this.players) {
      const s = p.team === 0 ? -1 : 1
      // Une marge de 0,35 m évite de sanctionner un simple frôlement de la ligne.
      if (!inZone(p.x, p.z, s, X, post, 6, 0.35)) continue
      this.events.push('zone')
      this.foulCooldown = 1
      this.penalty(p.team === 0 ? 1 : 0)
      return true
    }
    return false
  }

  private advanceBall() {
    const b = this.ball
    const f=this.boosted&&this.flight
    if(f)bendFlight(f,b,this.age)
    if(this.rush?.club===10&&this.rush.stage===2&&!this.boosted)b.vz-=direction(this.rush.team)*9*STEP
    if(this.rush&&this.rush.stage<2)b.vz+=direction(this.rush.team)*plays[this.rush.club].curve*(this.rush.stage?1:-.6)*STEP
    if (this.boosted) b.vz += this.curve * STEP
    b.x += b.vx * STEP
    b.z += b.vz * STEP
    const dropping = this.boosted && this.dropAt !== undefined && this.age >= this.dropAt
    b.vy -= (9.81 + (dropping ? DROP_GRAVITY : 0)) * STEP
    b.y += b.vy * STEP
    const field = this.stadium
    const water = b.y <= R && field.id === 'douala' && wet(b.x, b.z)
    this.sinceBounce+=STEP
    if (b.y < R) {
      if(b.vy < -1)this.sinceBounce=0
      b.y = R
      b.vy = b.vy < -1 ? -b.vy * bounce(field, b.x, b.z, water) : 0
    }
    const speed = norm(b.vx, b.vz)
    if(f)bounceFlight(f,b,this.pitch)
    const resistance = water ? 1.32 + 5.4 / Math.max(0.01, speed) : field.a + field.b / Math.max(0.01, speed)
    const drag = Math.max(0, 1 - STEP * (b.y === R ? resistance : 0.11))
    b.vx *= drag
    b.vz *= drag
    return speed
  }

  private freeBall() {
    if(this.age>this.receiverTime){this.receiver=-1;this.link=null}
    if(this.releaseLimit&&(this.ball.x*this.releaseLimit>this.boxX-1.5||
        this.ball.vx*this.releaseLimit<0&&this.ball.x*this.releaseLimit<.55-this.X)){
      this.ball.vx=this.ball.vz=0;this.ball.vy=Math.min(0,this.ball.vy)
      this.releaseLimit=0;this.boosted=false
    }
    const b = this.ball
    const speed = this.advanceBall()
    if (Math.abs(b.x) > this.X - R && Math.abs(b.x)<this.X+.41 && b.x * b.vx > 0 && this.onFrame()) {
      b.x = Math.sign(b.x) * (this.X - R)
      b.vx *= -0.73
      this.receiver = -1
      this.boosted = false
      this.events.push('post')
    }
    if (this.crossedLine(side(this.lastKick))) return
    let defending = -1
    if (this.hasKeepers && Math.abs(b.vx) > 1 && Math.abs(b.x) > this.boxX && b.vx * b.x > 0) {
      const team = b.x > 0 ? 1 : 0
      if (!this.keeperRoaming(keeperId(team)) && (this.lastKick < 0 || side(this.lastKick) !== team)) {
        defending = keeperId(team)
        if (this.save(this.players[defending], speed)) return
      }
    }
    const header=this.receiver>=0&&(this.link?.queued||this.rush)&&b.vy<=1.6
    if (this.checkReprise()||b.y > (header?2.13:1.29)) return
    let best: Player | undefined
    let closest = Infinity
    for (const p of this.players) {
      if(b.y>1.29&&p.id!==this.receiver)continue
      if (p.id === defending || (p.id === this.lastKick && this.age < 0.22) || p.recovery > 0) continue
      if(this.boosted&&this.flight?.through===p.id&&p.lunge<=0){
        const from=this.players[this.boostPlayer]
        if(p.fx*from.fx+p.fz*from.fz<-.45){
          if(this.passTarget&&distance(b,p)<.21){
            const d=Math.max(.001,distance(b,this.passTarget))
            b.vx=(this.passTarget.x-b.x)*speed/d
            b.vz=(this.passTarget.z-b.z)*speed/d
          }
          continue
        }
      }
      let reach = p.lunge > 0 ? 1.03 : p.id === this.receiver ? 0.93 : speed > 13.5 ? 0.66 : 0.70
      if (this.receiver >= 0 && p.id !== this.receiver && !p.lunge) {
        // Les partenaires laissent passer. Un intercepteur doit présenter
        // un appui réel dans le couloir de passe, surtout sur une balle rapide.
        const facing = (b.x - p.x) * p.fx + (b.z - p.z) * p.fz
        reach = p.team === side(this.receiver) ? 0.34 : p.press > 0 ? 0.7 :
          (facing >= 0 ? 0.54 : 0.43) - (speed > 13 ? 0.06 : 0)
      }
      const d = distance(b, p)
      if (d < reach && d < closest) { best = p; closest = d }
    }
    if (!best) return
    if(best.id===this.receiver&&this.connect(best))return
    if(this.boosted&&this.flight?.id==='wall'&&this.receiver===best.id){
      const back=this.players[this.boostPlayer]
      this.pass(best,back.id,'through')
      this.flight=undefined
      return
    }
    if (speed > 13.5 && this.receiver < 0 && this.age > 0.045) {
      // Une frappe puissante ressort d’un contre au lieu de coller au défenseur.
      b.vx = -0.39 * b.vx + best.vx * 0.3
      b.vz = -0.48 * b.vz + (b.z - best.z) * 8
      b.vy = 1.7
      this.boosted = false
      this.age = 0
      this.lastKick = best.id
      this.events.push('tackle')
    } else this.take(best)
  }

  private launch(p: Player, tx: number, tz: number, speed: number, lift: number, receiver: number) {
    this.reprise=-1
    this.sinceBounce=1
    this.link=null
    this.releaseLimit=0
    this.boosted=false
    this.caught = false
    this.passTarget = null
    const b = this.ball
    const dx = tx - b.x
    const dz = tz - b.z
    const len = norm(dx, dz)
    p.fx = len > 0.01 ? dx / len : direction(p.team)
    p.fz = len > 0.01 ? dz / len : 0
    p.tackleFoot = 0
    p.kick = 0.32
    b.vx = p.fx * speed
    b.vz = p.fz * speed
    b.vy = lift
    this.owner = -1
    this.age = 0
    this.receiver = receiver
    this.awayBackPass = this.versus && receiver === 5 && this.isKeeper(receiver) && this.secondKeys.x > .2
    this.backPassHeld = receiver === 2 && this.isKeeper(receiver) && this.options.control === 'team' && this.pending.x < -0.2
    if (this.backPassHeld) this.backPassAngle = Math.atan2(this.pending.z, -this.pending.x)
    this.receiverTime = 1.55
    this.kickFrom = { x: b.x, z: b.z }
    this.kickInZone = this.maracana && this.players.some(q => q.team === p.team &&
      inZone(q.x, q.z, direction(p.team), this.X, this.goalHalfWidth, 6))
    this.lastKick = p.id
    this.closingDefender = -1
    p.think = 0
    this.events.push(receiver < 0 ? 'kick' : 'pass')
    if (receiver >= 0) {
      this.players[receiver].think = 0
      if (p.id === this.secondActive && receiver !== this.active) this.selectSecond(receiver, .5)
      else if (p.team === 0 && this.options.control === 'team') this.select(receiver, 0.5)
    }
  }

  private pass(p:Player,receiver:number,type:PassType='normal',input?:Pick<Input,'heel'|'x'|'callRun'>){
    const q = this.players[receiver]
    if (this.isKeeper(receiver)) type = 'normal'
    const d = distance(q, this.ball)
    // Accélérer les passes commandées en jeu, en gardant le temps de demander
    // la remise d'un une-deux court. L'IA et les relances gardent leur rythme.
    const pace = input ? 1 + 0.18 * clamp((d - 5.5) / 2.5, 0, 1) : 1
    const lofted = type === 'lob' || (type === 'normal' && d > 22 && !this.isKeeper(receiver))
    const baseSpeed = clamp(8 + d * 0.38 + Math.max(0, d - 9) * 0.27, 8.5, 23)
    // Anticiper la course sur le nouveau temps de trajet, sans décaler les lobs.
    const speed = lofted ? baseSpeed : baseSpeed * pace
    const lead = this.isKeeper(receiver) ? 0 : Math.min(0.5, d / speed * 0.64)
    let x = clamp(q.x + q.vx * lead, 0.8 - this.X, this.X - 0.8)
    let z = clamp(q.z + q.vz * lead, 0.8 - this.Z, this.Z - 0.8)
    if (type === 'through') {
      // Ouvrir la course vers le but, en tenant compte de l’appel transversal.
      const dir = direction(p.team)
      const depth = clamp(d * 0.38, 1.4, 3.8)
      const lateral = clamp(q.vz / 6, -0.72, 0.72)
      x = clamp(q.x + dir * depth * Math.sqrt(1 - lateral * lateral), 1.1 - this.X, this.X - 1.1)
      z = clamp(q.z + lateral * depth, 0.95 - this.Z, this.Z - 0.95)
      const throughSpeed = clamp(9 + 0.49 * distance(this.ball, { x, z }), 9.5, 22)
      this.launch(p, x, z, throughSpeed * pace, 0.64, receiver)
      this.passTarget = { x, z }
    } else if (lofted) this.lob(p, receiver, x, z)
    else {
      this.launch(p, x, z, speed, 0.48, receiver)
      if (d > 9) this.passTarget = { x, z }
    }
    if(!this.rush&&!this.isKeeper(p.id)&&!this.isKeeper(receiver)&&!this.restartKind){
      const heel=input&&(input.heel||input.x*direction(p.team)<-.62&&
        (q.x-p.x)*direction(p.team)<-.1)
      const kind=type!=='normal'?'depth':input?.callRun?'return':heel?'heel':'direct'
      if(kind==='heel'){
        this.contactMove={id:p.id,style:'heel',until:this.playTick+32}
        p.fx=direction(p.team);p.fz=0
      }
      const auto=p.team===1&&!this.versus&&direction(p.team)*q.x>this.X-12&&
        this.seed%100<[5,12,24][this.options.difficulty]
      this.link={source:p.id,target:receiver,kind,queued:auto,since:this.playTick,length:d,returning:false}
    }
    this.receiverTime = Math.max(this.receiverTime, d / speed + 0.55)
    this.call = 0
  }

  private lob(p: Player, receiver: number, x: number, z: number, high = false) {
    // Régler la parabole pour une réception à hauteur des jambes. Compenser
    // le freinage horizontal en l’air et la gravité du pas semi-implicite.
    const length = distance(this.ball, { x, z })
    const flight = high ? clamp(1.38 + 0.021 * length, 1.5, 2.05) : clamp(0.9 + 0.026 * length, 1, 1.68)
    const lift = (0.58 - this.ball.y) / flight + 4.905 * (flight + STEP)
    this.launch(p, x, z, length * 0.11 / (1 - Math.exp(-0.11 * flight)), lift, receiver)
    this.passTarget = { x, z }
    this.receiverTime = flight + 0.32
  }

  // En défense, maintien de Tacle pour la glissade ou l’appel au gardien.
  // Un appui bref garde la fonction de base. Les reprises se préparent
  // pendant la passe, avant que le receveur ait touché le ballon.
  chargeTarget(second=false){
    const i=second?this.secondActive:this.active
    if(this.rush||this.retrieval||i<0||this.phase!=='play'||this.shootout||this.penaltyActive)return -1
    if(second?this.secondBoost:this.canBoost)return i
    if(this.restartKind||this.awaitingKickoff)return -1
    const team=side(i),s=this.techniques[i]
    if((team?this.awayCooldown:this.boostCooldown)>0)return -1
    if(this.link?.target===i&&this.link.queued)return -1
    if(this.owner===-1&&this.receiver===i&&(s.condition==='air'||s.condition==='bounce'))return i
    if(this.owner>=0&&side(this.owner)===team||this.owner<0&&this.lastKick>=0&&side(this.lastKick)===team)return -1
    if(s.kind==='defence')return i
    const k=keeperId(team)
    if(this.isKeeper(k)&&this.techniques[k].condition&&
       this.ball.x*direction(team)<-this.X*.33)return k
    return -1
  }

  private startMove(p:Player){
    const s=this.techniques[p.id]
    const q=this.players[this.nearest(p.team?0:1,p)]
    this.moves[p.team]=begin(p,s,q)
    if(s.kind==='defence'){
      this.tackle(p)
      p.slide=1;p.lunge=.32;p.cooldown=1.06
    }
    if(this.owner===p.id&&this.isKeeper(p.id))this.dropToFeet(p.team)
    if(this.owner!==p.id&&this.boosted){
      // Une parade armée pendant une frappe ne doit pas effacer sa courbe.
      if(p.team)this.awayCooldown=BOOST_COOLDOWN
      else this.boostCooldown=BOOST_COOLDOWN
      return
    }
    this.activate(p)
  }

  private boostWithoutBall(keys:Input,second:boolean){
    if(!keys.boost||!keys.shoot)return
    const id=this.chargeTarget(second)
    if(id<0||id===this.owner)return
    const p=this.players[id],s=this.techniques[id]
    if(s.condition==='air'||s.condition==='bounce'){
      this.reprise=id
      this.repriseAim=second?this.secondShotAim.z:keys.z
    }else if(s.kind==='defence'||s.kind==='keeper')this.startMove(p)
    keys.shoot=keys.boost=false
  }

  private tickMoves(){
    for(const [i,m] of this.moves.entries())if(m){
      const p=this.players[m.actor],s=this.techniques[m.actor]
      m.t+=STEP
      if(m.t>=m.length||((s.kind==='dribble'||m.kind==='fake')&&this.owner!==m.actor)){
        this.moves[i]=null
        if(this.boostPlayer===m.actor&&(this.owner>=0||this.lastKick!==m.actor))this.boosted=false
      }else if(m.kind==='magnet'&&this.owner===-1&&this.ball.vx*direction(p.team)<0){
        const b=this.ball,offset=b.z-p.z
        if(distance(b,p)<3&&Math.abs(offset)<2.1)b.vz-=clamp(offset,-1,1)*13*STEP
      }else if(this.owner===p.id&&(m.kind==='fake'||s.kind==='dribble'))carry(p,s,m)
      else if(m.kind==='rush'&&distance(p,m)<4){
        this.runTo(p,this.ball.x,this.ball.z,s.speed)
        if(this.ball.y<.86&&distance(p,this.ball)<.94&&p.x*direction(p.team)<-this.boxX&&Math.abs(p.z)<this.pitch.boxHalfWidth){
          this.events.push('save')
          this.take(p,true)
          this.moves[i]=null
        }
      }
    }
  }

  private escape(p:Player,q:Player){
    const m=this.moves[p.team]
    if(q.lunge>0 && p.evade && p.evade>0) {
      p.dodge=.36
      p.jump=!!p.jump && !!q.slide
      p.evade=0
      this.events.push('dodge')
      this.missed(q)
      return true
    }
    if(!m||m.actor!==p.id||m.evaded)return false
    const block=m.kind==='zig'&&q.lunge>0 || m.kind==='fake' ||
      m.kind==='cut'&&q.lunge>0&&m.t<.38 ||
      m.kind==='nutmeg'&&m.t>.1&&q.fx*p.fx+q.fz*p.fz<-.5
    if(!block)return false
    m.evaded=true
    if(m.kind==='cut'){q.stumble=.29;q.vz=-m.hand*8.2}
    if(q.lunge>0){
      this.missed(q)
      this.events.push('dodge')
    }else {q.recovery=.28;q.press=0}
    return true
  }

  private playSignature(p:Player,input:XZ,sprint:boolean){
    const s=this.techniques[p.id]
    if(this.isKeeper(p.id)&&s.kind==='keeper'&&
        (s.id!=='fake'||p.x*direction(p.team)>-this.boxX||Math.abs(p.z)>this.pitch.boxHalfWidth)){
      this.distribute(p,this.choosePass(p,input.x,input.z),false)
      this.releaseLimit=direction(p.team)
      return true
    }
    if(s.kind==='dribble'||s.id==='fake'){
      this.startMove(p)
      return true
    }
    if(s.kind==='pass'&&(!(s.id==='skid'||s.id==='clear')||p.x*direction(p.team)<-this.boxX)){
      this.specialPass(p,this.choosePass(p,input.x,input.z),sprint)
      return true
    }
    return false
  }

  private aerial(p:Player){
    const s=this.techniques[p.id],b=this.ball
    if(s.condition==='air')return b.y>1.2&&b.y<=2.4&&distance(b,{x:direction(p.team)*this.X,z:0})<10
    if(s.condition==='bounce')return b.y<R+.26&&b.vy>0&&this.sinceBounce<.15
    return false
  }

  private checkReprise(){
    const b=this.ball
    if(this.receiver<0||this.rush)return false
    const p=this.players[this.receiver],s=this.techniques[p.id]
    if(s.condition!=='air'&&s.condition!=='bounce')return false
    if(distance(p,b)>.99)return false
    const ai=p.team===1&&!this.versus
    if(!ai&&this.reprise!==p.id)return false
    if((p.team?this.awayCooldown:this.boostCooldown)>0)return false
    if(this.aerial(p)){
      const aim=!ai&&Math.abs(this.repriseAim)>.15?this.repriseAim*(this.goalHalfWidth-R)*.77:this.corner(p)
      this.shoot(p,aim,.58,true)
      this.reprise=-1
      return true
    }
    return s.condition==='bounce'&&b.vy<0&&b.y>R&&this.sinceBounce>.15
  }

  private aiSpecial(p: Player) {
    if (this.rush || p.team !== 1 || this.awayCooldown > 0 || this.elapsed * STEP < 4) return false
    const chance = [0.12, 0.25, 0.39][this.options.difficulty]
    return this.rand() < chance
  }

  private activate(p: Player) {
    if (p.team === 0) this.boostCooldown = BOOST_COOLDOWN
    else this.awayCooldown = BOOST_COOLDOWN
    this.flight=undefined
    this.boostPlayer = p.id
    this.boosted = true
    this.curve = 0
    this.dropAt = undefined
    this.events.push('boost')
  }

  private specialPass(p: Player, receiver: number, sprint=false) {
    const q = this.players[receiver]
    // Les deux gardiens d'origine ont déjà chacun un geste. Sur Sprint
    // ils combinent avec l'appui dans leur surface, sur la même recharge.
    const helper=6+p.team
    const relay=sprint&&this.isKeeper(p.id)&&p.x*direction(p.team)<-this.boxX&&
      this.techniques[p.id].legacy!==undefined
    const s=this.techniques[relay?helper:p.id]
    if(relay)this.ball.y=s.id==='skid'?.38:R
    if(s.id!=='bell'&&s.id!=='lead'){
      if(s.id==='fake'){this.startMove(p);return}
      if(s.kind!=='pass'){this.distribute(p,receiver,false);return}
      const {f,aim,target}=passFlight(this,p,s,receiver)
      this.launch(p,f.x,f.z,f.speed,f.lift,target)
      if(this.isKeeper(p.id))this.releaseLimit=direction(p.team)
      this.passTarget=aim
      this.receiverTime=f.time+.65
      this.call=0
      this.activate(p)
      if(relay)this.boostPlayer=helper
      this.flight=f
      if(s.id==='heel'){p.fx=-p.fx;p.fz=-p.fz}
      if(s.id==='blind')for(const q of this.players)if(q.team!==p.team&&!this.isKeeper(q.id)&&
        q.id!==this.active&&q.id!==this.secondActive){
        q.think=.23
        q.dz=-Math.sign(aim.z-p.z||1)*3.8
      }
      return
    }
    const long = s.id==='bell'
    const lead = long ? 4.4 : clamp(distance(q, this.ball) * 0.22, 1.1, 3.4)
    const x = clamp(q.x + direction(p.team) * lead, 1.2 - this.X, this.X - 1.2)
    const z = clamp(q.z + q.vz * (long ? 0.39 : 0.22), 1.1 - this.Z, this.Z - 1.1)
    if (long) this.lob(p, receiver, x, z, true)
    else {
      const length = distance(this.ball, { x, z })
      const speed = clamp(10 + 0.76 * length, 13.2, 26)
      this.launch(p, x, z, speed, 1.48, receiver)
      this.passTarget = { x, z }
      this.receiverTime = length / speed + 0.55
    }
    this.call = 0
    if(this.isKeeper(p.id))this.releaseLimit=direction(p.team)
    this.activate(p)
  }

  private shoot(p: Player, aim: number, error: number, boost = false) {
    const dir = direction(p.team)
    const d = norm(this.X * dir - this.ball.x, this.ball.z)
    const s=this.techniques[p.id]
    if(boost&&((s.kind!=='shot'&&s.id!=='skid'&&s.id!=='clear')||
      ((s.condition==='air'||s.condition==='bounce')&&!this.aerial(p))))boost=false
    const mini = this.options.rule === 'mini'
    const spread = (error * clamp(d / 7.5, 0.4, 1.4) + Math.max(0, d - 8.5) * 0.39)
      * (mini ? 0.56 : 1) * (boost ? 0.54*s.spread : 1)
    const z = aim + (2 * this.rand() - 1) * spread
    if (boost) {
      const legacy=s.legacy
      if(legacy===undefined){
        const f=shotFlight(this,p,s,z)
        this.launch(p,f.x,f.z,f.speed,f.lift,-1)
        this.activate(p)
        this.flight=f
        if(s.id==='cross')p.fz=-p.fz
        return
      }
      const speed=s.speed
      const tx = (this.X + 0.24) * dir
      const length = norm(tx - this.ball.x, z - this.ball.z)
      const flight = clamp(-Math.log(1 - 0.11 * length / speed) / 0.11, 0.08, 1.7)
      let lift = mini ? 2.83 : clamp(0.54 * d, 4.95, 6.55)
      if (legacy === 3) lift *= 0.51
      if (legacy === 6) lift = 1.05
      if (legacy === 4) {
        // La balle plonge à mi-course. Compenser la chute supplémentaire
        // pour qu’une frappe bien placée retombe avant la ligne de but.
        const target = this.crossbar * 0.55
        lift = clamp((target - this.ball.y) / flight + (4.905 + 0.5 * 26 * 0.52 ** 2) * flight, 2.5, 9.6)
      }
      this.launch(p, tx, z, speed, lift, -1)
      this.activate(p)
      if (legacy === 0 || legacy === 1 || legacy === 7) {
        // À cible identique, la Vrille et la Banane contournent l’obstacle
        // de côtés opposés. Compenser l’effet dans la direction de départ.
        const bend = legacy === 7 ? -Math.min(42, 15 / flight)
          : legacy === 1 ? Math.min(38, 15 / flight) : Math.min(12, 6 / flight)
        this.curve = (this.ball.z > z ? -1 : 1) * bend
        this.ball.vz -= this.curve * flight * 0.5
      } else if (legacy === 4) {
        this.dropAt = flight * 0.48
      }
    } else {
      const lift = mini ? clamp(0.21 * d, 1, 2.15) :
        clamp(0.46 * d, 1.85, 6.35)
      this.launch(p, (this.X + 0.24) * dir, z, 15.6 + this.rand() * 2, lift, -1)
    }
  }

  // Distance entre la trajectoire et le premier adversaire susceptible de couper la ligne.
  private space(p: Player, x: number, z: number) {
    const dx = x - p.x
    const dz = z - p.z
    const length2 = Math.max(0.01, dx * dx + dz * dz)
    let clear = 4
    for (const q of this.players) {
      if (p.team === q.team) continue
      const k = ((q.x - p.x) * dx + (q.z - p.z) * dz) / length2
      if (k < 0 || k > 1) continue
      const future = Math.min(0.26, Math.sqrt(length2) * k / 15)
      clear = Math.min(clear, norm(q.x + q.vx * future - p.x - dx * k, q.z + q.vz * future - p.z - dz * k))
    }
    return clear
  }

  private corner(p: Player) {
    // Le joueur peut toujours imposer un côté avec l’axe vertical.
    const x = direction(p.team) * this.X
    let best = 0
    let width = -1
    const edge = (this.goalHalfWidth - R) * 0.69
    for (const z of [0, -edge, edge]) {
      const clear = this.space(p, x, z)
      if (clear > width) { width = clear; best = z }
    }
    return best
  }

  private choosePass(p: Player, dx: number, dz: number) {
    let target = -1
    let best = -Infinity
    const strength = norm(dx, dz)
    for (const q of this.players) {
      if (q.team !== p.team || q.id === p.id || this.discipline.isAway(q.id)) continue
      const aligned = strength > 0.1
        ? ((q.x - p.x) * dx + (q.z - p.z) * dz) / Math.max(0.01, strength * distance(q, p))
        : 0
      // Une passe en retrait au gardien doit être demandée explicitement.
      if (this.isKeeper(q.id) && (this.keeperRoaming(q.id) || aligned < 0.74 || this.restartKind || distance(p, q) > this.X + 1)) continue
      const forward = (q.x - p.x) * direction(p.team)
      const freedom = distance(q, this.players[this.nearest(q.team === 0 ? 1 : 0, q)])
      const keeperAim = this.isKeeper(p.id) && !this.keeperRoaming(p.id) && Math.abs(dz) > 0.18
        ? 6 * Math.sign(dz) * clamp((q.z - p.z) / 3, -1, 1) : 0
      const retreat = this.isKeeper(q.id) ? 5.6 * clamp((aligned - 0.84) / 0.16, 0, 1) : 0
      const value = aligned * 12 + keeperAim + retreat + forward * 0.29 + Math.min(freedom, 4) * 0.4
        + Math.min(this.space(p, q.x, q.z), 2.2) * 1.35 - distance(q, p) * 0.17
      if (value > best) { target = q.id; best = value }
    }
    return target
  }

  // À six, seuls les deux partenaires les plus proches du porteur lui offrent
  // une passe. Les autres gardent leur poste dans la formation.
  private supports(p: Player, holder: number) {
    const h = this.players[holder]
    const mates = this.players.filter(q => q.team === p.team && q.id !== holder)
    mates.sort((a, b) => distance(a, h) - distance(b, h) || a.id - b.id)
    return mates.indexOf(p) < 2
  }

  // Formation à six : un avant, deux ailiers, deux milieux et un arrière. Les
  // lignes suivent le ballon, plus haut à l'attaque, plus bas en défense.
  private hold(p: Player, attacking: boolean, skill: typeof SKILLS[number]) {
    const dir = direction(p.team), slot = fieldSlot(p.id), b = this.ball
    const lead = (attacking ? [7, 6, 6, 1, 1, -9] : [1, -2, -2, -6, -6, -11])[slot]
    const lateral = [0, -6, 6, -3.4, 3.4, 0][slot]
    const x = clamp(b.x + dir * lead, 3 - this.X, this.X - 3)
    const z = clamp(lateral * 0.7 + b.z * 0.3, 1 - this.Z, this.Z - 1)
    this.runTo(p, x, z, skill.run * 0.92)
  }

  private support(p: Player, mate: Player, skill: typeof SKILLS[number]) {
    const dir = direction(p.team)
    if (this.isKeeper(mate.id) && !this.keeperRoaming(mate.id)) {
      // Deux couloirs courts et un appui plus haut dans l’axe.
      const slot = fieldSlot(p.id)
      const depth = slot === 0 ? 7.4 : slot === 1 ? 11.6 : 16.4
      this.runTo(p, -dir * (this.X - depth), slot === 0 ? 6.25 : slot === 1 ? -6.25 : 0, skill.run)
      return
    }
    if (this.keeperRoaming(mate.id) && fieldSlot(p.id) === 2) {
      // Lorsque le gardien monte, conserver un relais près de notre but
      // qui peut aussi tenter de couper un contre dans l’axe.
      const x = clamp(mate.x - 6.5, -this.X + 6, -4)
      this.runTo(p, x, mate.z < 0 ? 2.4 : -2.4, skill.run)
      return
    }
    const other = this.players.find(q => q.team === p.team && q !== p && q !== mate && !this.isKeeper(q.id))!
    // Les deux joueurs se répartissent profondeur et couverture suivant leur
    // position. Une égalité se résout par l’indice pour éviter deux appels identiques.
    const runner = p.x === other.x ? p.id < other.id : (p.x - other.x) * dir > 0
    const nearLine = Math.abs(mate.z) > 3.1
    const flank = p.z === other.z ? (p.id < other.id ? -1 : 1) : (p.z < other.z ? -1 : 1)
    const wide = nearLine && mate.z * flank > 0 ? 0.45 : runner && mate.x * dir > 7 ? 2.7 : 4.5
    const x = mate.x + dir * (runner ? skill.support : -3.4)
    const z = flank * wide
    // Essayer plusieurs lignes proches, sans s’écarter inutilement de son rôle.
    let best = -Infinity
    let tx = x, tz = z
    for (const offset of [0, -1.75, 1.75, -3.1, 3.1]) {
      const cx = clamp(x - Math.abs(offset) * dir * (runner ? 0.43 : -0.37), 2.2 - this.X, this.X - 2.2)
      const cz = flank * clamp(wide + offset, 0.35, this.Z - 1.35)
      const target = { x: cx, z: cz }
      const freedom = distance(target, this.players[this.nearest(p.team === 0 ? 1 : 0, target)])
      const rating = Math.min(2.3, this.space(mate, cx, cz)) + Math.min(3, freedom) * 0.65
        - Math.abs(offset) * 0.43 - distance(p, target) * 0.12
      if (rating > best) { best = rating; tx = cx; tz = cz }
    }
    this.runTo(p, tx, tz, skill.run * 0.97)
  }

  private decide(p: Player) {
    const skill = SKILLS[p.team === 0 || this.versus ? 1 : this.options.difficulty]
    p.think = skill.think * (0.85 + this.rand() * 0.3)
    const dir = direction(p.team)
    const b = this.ball
    const holder = this.owner >= 0 ? this.owner : this.receiver
    const chase = this.nearest(p.team, b, -1, true)

    if (p.id === this.owner) {
      if(this.trick?.actor===p.id)return
      if(p.team===1&&!this.versus&&this.playTick>=this.availableTrick[1]&&this.age>.35&&
         distance(p,this.players[this.nearest(0,p)])<1.95&&this.seed%49===0&&
         this.trickInput(p,{...defaultInput,gesture:this.seed%2?'step':'cut'},true))return
      this.attack(p, skill)
    } else if (p.id === this.receiver) {
      this.followPass(p, skill.run)
    } else if (holder >= 0 && side(holder) === p.team) {
      if (layout.size > 3 && !this.supports(p, holder)) this.hold(p, true, skill)
      else this.support(p, this.players[holder], skill)
    } else if (this.caught) {
      // À la prise du gardien, fermer les trois sorties de passe. Coller le
      // gardien provoquerait une série de contres au départ de chaque relance.
      const slot = (fieldSlot(p.id) - fieldSlot(chase) + 3) % 3
      const depth = slot === 0 ? 5.9 : slot === 1 ? 8.3 : 12.7
      this.runTo(p, dir * (this.X - depth), slot === 0 ? 1.9 : slot === 1 ? -2.9 : 3.8, skill.run)
    } else if(this.link?.kind==='return'&&side(this.link.source)!==p.team&&p.id===chase){
      const runner=this.players[this.link.source],q=this.players[this.link.target]
      this.runTo(p,(runner.x+q.x)*.5+runner.vx*.28,(runner.z+q.z)*.5,skill.run)
    } else if (chase === p.id) {
      const beginner = p.team === 1 && this.options.difficulty === 0
      const opening = beginner && this.elapsed * STEP - this.kickoffTime < 1.6 && this.owner >= 0
      const gap = distance(p, b)
      if (beginner) {
        // Prendre un appui avant d’intervenir. Une balle poussée directement
        // dans ses pieds reste jouable par le défenseur, comme à tous les niveaux.
        if (this.owner < 0 || gap > 2.5) this.closingDefender = -1
        else {
          if (this.closingDefender !== p.id) {
            this.closingDefender = p.id
            this.challengeAfter = this.elapsed * STEP + 0.42
          }
          if (opening || this.elapsed * STEP < this.challengeAfter) {
            const k = 1.08 / Math.max(0.1, gap)
            this.runTo(p, b.x + (p.x - b.x) * k, b.z + (p.z - b.z) * k, skill.run * 0.52)
            return
          }
        }
      }
      const look = clamp(gap / 19, 0.02, 0.47)
      this.runTo(p, clamp(b.x + b.vx * look, 0.4 - this.X, this.X - 0.4), clamp(b.z + b.vz * look, 0.4 - this.Z, this.Z - 0.4),
        opening ? skill.run * 0.52 : skill.run)
      if (this.owner >= 0 && (!beginner || (!opening && this.age > 0.72)) &&
        (distance(p, b) < 1.28 || distance(p, this.players[this.owner]) < 1.01)
        && this.rand() < skill.challenge) {
          if(this.maracana)return
          if(this.techniques[p.id].kind==='defence'&&this.aiSpecial(p))this.startMove(p)
          else this.tackle(p)
        }
    } else if (layout.size > 3) {
      this.hold(p, false, skill)
    } else {
      // Les deux joueurs restants ferment respectivement l’axe et la ligne de passe.
      const ownGoal = -dir * this.X
      const cover = this.nearest(p.team, { x: ownGoal, z: 0 }, chase, true) === p.id
      const x = cover ? 0.67 * ownGoal + 0.33 * b.x : 0.19 * ownGoal + 0.81 * b.x
      let z = 0.38 * b.z
      if (!cover) {
        let danger = -Infinity
        for (const q of this.players) {
          if (q.team === p.team || q.id === holder) continue
          const risk = -q.x * dir - Math.abs(q.z) * 0.5
          if (risk > danger) { danger = risk; z = 0.72 * q.z + 0.28 * b.z }
        }
      }
      this.runTo(p, clamp(x, 2.1 - this.X, this.X - 2.1), z, skill.run)
    }
  }

  // L’ordinateur lance les nouveaux gestes après un armé visible et
  // interruptible. Les impulsions de 0.6 conservent leur chronologie.
  private notice(p:Player,target=-1,aim=0){
    this.preparation={id:p.id,load:0,target,aim}
    p.think=this.techniques[p.id].charge+STEP
    p.dx*=.42
    p.dz*=.42
  }

  private finishCharge(){
    const a=this.preparation!
    const p=this.players[a.id],s=this.techniques[a.id]
    if(this.owner!==a.id||this.awayCooldown>0){
      this.preparation=undefined
      return
    }
    a.load=Math.min(1,a.load+STEP/s.charge+1e-12)
    if(a.load<1)return
    this.preparation=undefined
    if(a.target>=0)this.specialPass(p,a.target)
    else if(s.kind==='dribble')this.startMove(p)
    else this.shoot(p,a.aim,SKILLS[this.options.difficulty].error,true)
  }

  private attack(p: Player, skill: typeof SKILLS[number]) {
    const dir = direction(p.team)
    const goal = dir * this.X
    const d = norm(goal - p.x, p.z)
    const rival = this.players[this.nearest(p.team === 0 ? 1 : 0, p)]
    const pressure = distance(p, rival)
    const ready = this.age > skill.wait
    if (p.team === 0 && this.call > 0 && this.age > 0.16) {
      this.pass(p, this.active)
      return
    }
    // Un but déserté ouvre une fenêtre de tir de loin. L'adversaire attend
    // toujours son délai de réaction et vérifie qu'un défenseur ne ferme pas l'axe.
    if (ready && p.team === 1 && this.keeperRoaming(2) &&
        d < [16, 26, 35][this.options.difficulty] && distance(this.players[2], { x: goal, z: 0 }) > 4.5) {
      const aim = this.corner(p)
      if (this.space(p, goal, aim) > 0.76) {
        const error = skill.error * clamp(d / 19, 0.45, 1.55)
        const target = aim * 0.72 + (this.rand() * 2 - 1) * error
        const speed = 22.5
        const flight = -Math.log(1 - 0.11 * norm(goal - this.ball.x, target - this.ball.z) / speed) / 0.11
        const lift = clamp((1.05 - this.ball.y) / Math.max(0.12, flight) + 4.905 * flight, 1.8, 9.2)
        this.launch(p, goal, target, speed, lift, -1)
        return
      }
    }
    const s=this.techniques[p.id]
    if(ready&&s.kind==='dribble'&&pressure<3.2&&d>3.6&&this.aiSpecial(p)){
      this.notice(p)
      return
    }
    // À la Maracana, l'IA ne tire que depuis l'intérieur de la ligne de 9 m.
    const inShootingZone = !this.maracana || inZone(p.x, p.z, direction(p.team), this.X, this.goalHalfWidth, 9, 0.3)
    if (ready && inShootingZone && d < skill.range && (Math.abs(p.z) < 4.7 || d < 5.3)) {
      const corner = this.corner(p)
      if (this.space(p, goal, corner) > 0.53 || pressure < 1.35 || d < 3.6 || this.age > 2.4) {
        const special=(s.kind==='shot'||s.id==='clear'||s.id==='skid')&&!s.condition&&this.aiSpecial(p)
        if(special&&s.legacy===undefined)this.notice(p,-1,corner)
        else this.shoot(p,corner,skill.error,special)
        return
      }
    }

    if (ready) {
      const receiver = this.choosePass(p, 0, 0)
      const q = this.players[receiver]
      const ahead = (q.x - p.x) * dir
      const open = this.space(p, q.x, q.z) > 0.79
      const pressed = pressure < 2.45 && ahead > -5.2
      const gain = ahead > 1.35 && this.rand() < 0.24
      if (open && distance(p, q) > 2.1 && (pressed || gain || this.age > 2.8)) {
        if (s.kind==='pass'&&s.id!=='skid'&&s.id!=='clear' && this.aiSpecial(p)){
          if(s.legacy===undefined)this.notice(p,receiver)
          else this.specialPass(p,receiver)
        }
        else this.pass(p, receiver)
        return
      }
    }

    // Déborder le premier défenseur en gardant un angle de frappe praticable.
    const front = dir * (rival.x - p.x) > -0.25
    let z = p.z * 0.57
    if (front && pressure < 3.8 && d > 3.8) {
      const evade = Math.abs(p.z) > 4.8 ? -Math.sign(p.z) : (p.z > rival.z ? 1 : -1)
      z = p.z + evade * clamp(5.6 - pressure, 1, 4.2)
    }
    this.runTo(p, goal, clamp(z, 1.1 - this.Z, this.Z - 1.1), skill.run)
  }
}
