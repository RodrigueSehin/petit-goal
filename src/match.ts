// Simulation autonome. Les distances sont en mètres, les durées en secondes.
// +x va vers la cage adverse, +z vers la ligne de touche proche de la caméra.
import { seriousFoul } from './foul.ts'

export type Side = 0 | 1
export type MatchOptions = {
  difficulty: 0 | 1 | 2
  control: 'team' | 'solo'
  rule: 'three' | 'timed' | 'sunday' | 'mini'
  seed?: number
}
export type Input = { x: number; z: number; pass: boolean; shoot: boolean; sprint: boolean; swap: boolean; boost?: boolean }
export type MatchEvent = 'pass' | 'kick' | 'tackle' | 'post' | 'goal' | 'end' | 'out' | 'penalty' | 'boost' | 'miss'
export type RestartKind = 'throw' | 'goalKick' | 'corner' | 'penalty'
type XZ = { x: number; z: number }
type Body = XZ & { vx: number; vz: number }
export type Player = Body & {
  id: number; team: Side; fx: number; fz: number; kick: number
  // Minuteurs individuels. Le tacle engage le joueur même s’il rate.
  press: number; lunge: number; cooldown: number; recovery: number
  // Vitesse souhaitée par l’IA entre deux décisions.
  dx: number; dz: number; think: number
}

export const PITCH = { halfLength: 14, halfWidth: 8, goalHalfWidth: 1.8, crossbar: 1.45, radius: 0.18 } as const
export const DURATION = 180
export const BOOST_COOLDOWN = 12
export const CELEBRATION = 2.8
const SPOT = 10.7
const BOX_Z = 3.7
const CONTACT = 0.83
const { halfLength: X, halfWidth: Z, goalHalfWidth: GOAL, crossbar: BAR, radius: R } = PITCH
const STEP = 1 / 120
// Chaque niveau ajuste la perception, les appels, la finition et le risque pris
// au duel. Les mêmes lois de mouvement et de contact s’appliquent aux six joueurs.
const SKILLS = [
  { think: 0.255, run: 3.6, wait: 0.73, range: 5.2, error: 3.40, challenge: 0.34, support: 3.3 },
  { think: 0.155, run: 4.50, wait: 0.43, range: 7.3, error: 2.13, challenge: 0.67, support: 4.3 },
  { think: 0.085, run: 5.45, wait: 0.26, range: 8.5, error: 1.25, challenge: 0.92, support: 5.2 },
]
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const norm = Math.hypot
const distance = (a: XZ, b: XZ) => norm(a.x - b.x, a.z - b.z)
const side = (id: number): Side => id < 3 ? 0 : 1
const direction = (team: Side) => team === 0 ? 1 : -1
const defaultInput: Input = { x: 0, z: 0, pass: false, shoot: false, swap: false, sprint: false }

function spawn(id: number, attack: Side): Player {
  const team = side(id)
  const dir = direction(team)
  const wing = id % 3
  const onBall = team === attack && wing === 0
  const x = onBall ? -0.61 : wing === 0 ? -6.3 : wing === 1 ? -4.5 : -7.5
  return {
    id, team, x: dir * x, z: wing === 0 ? 0 : wing === 1 ? -4.45 : 4.45, vx: 0, vz: 0,
    fx: dir, fz: 0, kick: 0, press: 0, lunge: 0, cooldown: 0, recovery: 0,
    dx: 0, dz: 0, think: 0,
  }
}

export class Match {
  readonly options: MatchOptions
  readonly players: Player[] = Array.from({ length: 6 }, (_, id) => spawn(id, 0))
  readonly ball: Body & { y: number; vy: number } = { x: 0, y: R, z: 0, vx: 0, vy: 0, vz: 0 }
  readonly score: [number, number] = [0, 0]
  readonly penaltyScore: [number, number] = [0, 0]
  readonly penaltyShots: [number, number] = [0, 0]
  shootout = false
  readonly goalHalfWidth: number
  readonly crossbar: number
  /** Événements depuis le dernier update. Lire avant l’appel suivant. */
  readonly events: MatchEvent[] = []
  phase: 'play' | 'goal' | 'end' = 'play'
  time = 0
  owner = 0
  active = 0
  scorer = -1
  goalPlayer = -1
  receiver = -1
  restartKind: RestartKind | null = null
  restartTeam = -1
  restartPlayer = -1
  restartTime = 0
  thrower = -1
  throwTime = 0
  keeper = -1
  penaltyAim = 0
  missTime = 0
  boostCooldown = 0
  boosted = false
  private penaltyFlight = false
  private keeperChoice = 0
  private penaltyTeam: Side = 0
  private foulTargets = Array<number>(6).fill(-1)
  private curve = 0
  private seed: number
  // Temps en pas entiers pour que le coup de sifflet tombe exactement à 180 s.
  private elapsed = 0
  // Secondes écoulées depuis le dernier changement de possession ou la frappe.
  private age = 0
  private celebration = 0
  private switchLock = 0
  private lastKick = -1
  private call = 0
  private buffer = 0
  private bufferedShot = false
  private bufferedBoost = false
  private remainder = 0
  private pending = { ...defaultInput }

  get penaltyActive() {
    return this.restartKind === 'penalty' || this.penaltyFlight || this.missTime > 0
  }

  constructor(options: MatchOptions = { difficulty: 1, control: 'team', rule: 'three' }) {
    this.options = { ...options }
    this.seed = options.seed ?? (Math.random() * 4294967296) >>> 0
    this.goalHalfWidth = options.rule === 'mini' ? 0.825 : GOAL
    this.crossbar = options.rule === 'mini' ? 0.85 : BAR
  }

  // La graine permet de reproduire un match pour un test ou une analyse vidéo.
  private rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }

  // Les impulsions persistent même lorsqu’une image fait moins de 1/120 s.
  update(dt: number, input: Input = defaultInput) {
    this.events.length = 0
    if (!Number.isFinite(dt) || dt < 0 || this.phase === 'end') return
    const keys = this.pending
    keys.pass ||= input.pass
    keys.shoot ||= input.shoot
    keys.boost ||= !!(input.shoot && input.boost)
    keys.swap ||= input.swap
    keys.sprint = input.sprint
    keys.x = Number.isFinite(input.x) ? clamp(input.x, -1, 1) : 0
    keys.z = Number.isFinite(input.z) ? clamp(input.z, -1, 1) : 0
    // Une reprise de veille ne doit pas simuler plusieurs minutes sans contrôle.
    this.remainder += Math.min(0.25, dt)
    while (this.remainder + 1e-10 >= STEP) {
      this.remainder -= STEP
      this.step(keys)
      keys.pass = keys.shoot = keys.swap = keys.boost = false
    }
  }

  private step(keys: Input) {
    if (this.phase === 'end') return
    if (this.phase === 'goal') {
      this.celebration -= STEP
      for (const p of this.players) {
        p.vx *= 0.9
        p.vz *= 0.9
        p.kick = Math.max(0, p.kick - STEP)
      }
      this.ball.y = Math.max(R, this.ball.y - 1.4 * STEP)
      if (this.celebration <= 0) {
        if (this.shootout) this.nextPenalty()
        else if (!this.settleMatch()) this.restart(this.scorer === 0 ? 1 : 0)
      }
      return
    }
    if (this.missTime > 0) {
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
    if (this.restartKind) {
      this.playRestart(keys)
      return
    }
    this.boostCooldown = this.boostCooldown <= STEP + 1e-9 ? 0 : this.boostCooldown - STEP
    this.throwTime = Math.max(0, this.throwTime - STEP)
    if (!this.throwTime) this.thrower = -1
    this.elapsed++
    this.time = this.elapsed * STEP
    this.age += STEP
    this.switchLock -= STEP
    this.buffer -= STEP
    this.call -= STEP
    this.controls(keys)
    for (const p of this.players) {
      p.kick = Math.max(0, p.kick - STEP)
      p.cooldown = Math.max(0, p.cooldown - STEP)
      p.lunge = Math.max(0, p.lunge - STEP)
      p.recovery = Math.max(0, p.recovery - STEP)
      p.press = Math.max(0, p.press - STEP)
      if (p.id !== this.active && (p.think -= STEP) <= 0) this.decide(p)
    }
    for (const p of this.players) this.move(p)
    if (this.checkTackles()) return
    this.separate()
    if (this.owner >= 0) this.dribble()
    else this.freeBall()
    if (this.phase === 'play') this.settleMatch()
  }

  private get timed() {
    return this.options.rule === 'timed' || this.options.rule === 'sunday'
  }

  // Raccourci appelé seulement par l’interface locale de développement.
  // Il emprunte le même contrôle de score qu’une fin de match normale.
  startShootoutForTesting() {
    if (!this.timed || this.phase !== 'play' || this.shootout || this.penaltyActive || this.score[0] !== this.score[1]) return false
    this.events.length = 0
    this.elapsed = Math.round(DURATION / STEP)
    this.time = DURATION
    return this.settleMatch()
  }

  private settleMatch() {
    const [a, b] = this.score
    if (this.timed && this.time >= DURATION) {
      // Une sortie au dernier instant ne doit pas relancer le jeu.
      if (this.restartKind) this.resumePlay()
      if (a === b) {
        this.shootout = true
        this.penalty(0)
      } else this.finish()
      return true
    }
    const twoZero = this.options.rule === 'sunday' && ((a === 2 && b === 0) || (b === 2 && a === 0))
    if (!twoZero && (this.timed || Math.max(a, b) < 3)) return false
    this.finish()
    return true
  }

  private finish() {
    this.phase = 'end'
    this.events.push('end')
  }

  private goal(team: Side) {
    this.goalPlayer = this.owner >= 0 ? this.owner : this.lastKick
    this.boosted = false
    this.penaltyFlight = false
    this.keeper = -1
    this.phase = 'goal'
    this.scorer = team
    if (this.shootout) this.penaltyScore[team]++
    else this.score[team]++
    this.celebration = CELEBRATION
    this.owner = this.receiver = -1
    Object.assign(this.ball, { x: direction(team) * (X + 0.42), vx: 0, vy: 0, vz: 0 })
    this.events.push('goal')
  }

  private restart(team: Side) {
    this.phase = 'play'
    this.foulTargets.fill(-1)
    // Les références restent valables pour les objets de rendu.
    for (const p of this.players) Object.assign(p, spawn(p.id, team))
    Object.assign(this.ball, { x: 0, z: 0, y: R, vx: 0, vz: 0, vy: 0 })
    this.active = 0
    this.owner = team * 3
    this.receiver = this.lastKick = -1
    this.thrower = -1
    this.throwTime = 0
    this.age = this.call = this.switchLock = this.buffer = 0
  }

  // Arrêter le jeu sans remplacer les objets déjà suivis par le rendu.
  private prepare(kind: RestartKind, team: Side, taker: number, delay: number) {
    this.foulTargets.fill(-1)
    this.phase = 'play'
    this.restartKind = kind
    this.restartTeam = team
    this.restartPlayer = this.owner = taker
    this.restartTime = delay
    this.boosted = false
    this.throwTime = this.age = this.call = this.buffer = this.switchLock = 0
    this.keeper = this.thrower = this.receiver = this.lastKick = -1
    for (const p of this.players) {
      p.kick = p.press = p.cooldown = p.recovery = p.lunge = 0
      p.think = p.dx = p.dz = p.vx = p.vz = 0
    }
    Object.assign(this.ball, { vx: 0, vz: 0, vy: 0, y: R })
  }

  private resumePlay() {
    this.restartKind = null
    this.restartTime = 0
    this.restartPlayer = this.restartTeam = -1
  }

  private out(kind: Exclude<RestartKind, 'penalty'>, team: Side) {
    const b = this.ball
    const id = team === 0 && this.options.control === 'solo' ? 0 : this.nearest(team, b)
    this.prepare(kind, team, id, team === 0 ? 4 : 1.2 + this.rand() * 0.45)
    this.events.push('out')
    const p = this.players[id]
    const dir = direction(team)
    const edge = b.z < 0 ? -1 : 1
    const attackers = this.players.filter(q => q.team === team && q !== p)
    const defenders = this.players.filter(q => q.team !== team)
    // Deux solutions visibles dès la reprise. Les adversaires sont à distance
    // du tireur mais peuvent intercepter dès que la balle quitte ses mains.
    if (kind === 'throw') {
      p.x = b.x = clamp(b.x, -X + 0.4, X - 0.4)
      p.z = edge * (Z + 0.27)
      b.z = edge * (Z + 0.1)
      b.y = 1.85
      const centre = clamp(b.x, -9, 9)
      Object.assign(attackers[0], { x: centre + 3 * dir, z: edge * 3.2 })
      Object.assign(attackers[1], { x: centre - 3.6 * dir, z: edge * 2.1 })
      Object.assign(defenders[0], { x: centre + dir * 4, z: edge * 2.3 })
      Object.assign(defenders[1], { x: centre - dir * 2, z: edge * 0.5 })
      Object.assign(defenders[2], { x: clamp(centre + dir * 7, -11, 11), z: -edge * 2.8 })
    } else if (kind === 'corner') {
      b.x = dir * (X - 0.27)
      b.z = edge * (Z - 0.27)
      p.x = dir * (X + 0.04)
      p.z = edge * (Z + 0.20)
      Object.assign(attackers[0], { x: dir * 10.2, z: edge * 1.35 })
      Object.assign(attackers[1], { x: dir * 7.5, z: -edge * 2.6 })
      Object.assign(defenders[0], { x: dir * 11.8, z: -edge * 0.1 })
      Object.assign(defenders[1], { x: dir * 9.4, z: -edge * 2.6 })
      Object.assign(defenders[2], { x: dir * 9.1, z: edge * 4.9 })
    } else {
      b.x = -dir * 12.35
      b.z = p.z = edge * 1.65
      p.x = b.x - dir * 0.57
      Object.assign(attackers[0], { x: -dir * 6, z: edge * 4.9 })
      Object.assign(attackers[1], { x: -dir * 3.6, z: -edge * 5.1 })
      Object.assign(defenders[0], { x: -dir * 4.4, z: edge * 2.95 })
      Object.assign(defenders[1], { x: -dir * 2, z: -edge * 3.2 })
      Object.assign(defenders[2], { x: dir * 5.4, z: 0 })
    }
    for (const q of this.players) {
      const length = Math.max(0.01, distance(b, q))
      q.fx = (b.x - q.x) / length
      q.fz = (b.z - q.z) / length
    }
    this.active = this.options.control === 'solo' ? 0 : team === 0 ? id : this.nearest(0, b)
  }

  private playRestart(keys: Input) {
    const p = this.players[this.restartPlayer]
    const human = p.team === 0
    this.restartTime = Math.max(0, this.restartTime - STEP)
    if (this.restartTime > 1e-8 && !(human && (keys.pass || keys.shoot))) return
    const id = this.choosePass(p, human ? keys.x : 0, human ? keys.z : 0)
    const q = this.players[id]
    const thrown = this.restartKind === 'throw'
    this.resumePlay()
    if (thrown) {
      const b = this.ball
      this.thrower = p.id
      this.throwTime = 0.34
      b.z = Math.sign(b.z) * (Z - R)
      const d = distance(b, q)
      // Lancer balistique à deux mains, à hauteur de contrôle en fin de course.
      const travel = (0.64 + d * 0.036) * (human && keys.shoot ? 0.9 : 1)
      const lift = (0.64 - b.y + 4.905 * travel * travel) / travel
      this.launch(p, q.x, q.z, d * 1.05 / travel, lift, id)
      p.kick = 0
    } else if (human && keys.shoot) {
      this.launch(p, q.x, q.z, 13.7, 2.65, id)
    } else this.pass(p, id)
  }

  private penalty(team: Side, fouled?: number) {
    const dir = direction(team)
    const solo = this.options.control === 'solo'
    const id = team === 0 && solo ? 0 : fouled ?? team * 3 + this.penaltyShots[team] % 3
    this.prepare('penalty', team, id, team === 0 ? 6 : 1.65 + this.rand() * 0.75)
    this.penaltyTeam = team
    this.keeper = team === 0 ? 5 : solo ? 0 : 2
    this.active = team === 0 ? id : this.keeper
    this.penaltyAim = team === 0 ? 0 : (this.rand() < 0.5 ? -1 : 1)
      * (this.rand() < 0.17 ? 0.18 : 0.86) * (this.goalHalfWidth - R)
    this.ball.x = dir * SPOT
    this.ball.z = 0
    let rank = 0
    for (const p of this.players) {
      p.fx = direction(p.team)
      p.fz = 0
      if (p.id === id) {
        p.x = dir * (SPOT - 0.8)
        p.z = -0.45 * dir
      } else if (p.id === this.keeper) {
        p.x = dir * (X - 0.34)
        p.z = 0
      } else {
        p.x = dir * (SPOT - 3.35 - 0.48 * (rank % 2))
        p.z = [-4.5, 4.5, -2.4, 2.4, 0][rank++]
      }
    }
    this.events.push('penalty')
  }

  private playPenalty(keys: Input) {
    const team = this.penaltyTeam
    const dir = direction(team)
    const keeper = this.players[this.keeper]
    const difficulty = this.options.difficulty
    const scale = (this.goalHalfWidth - R) / (GOAL - R)
    if (keeper) {
      const old = keeper.z
      if (team === 1) {
        keeper.z = clamp(keeper.z + keys.x * dir * 5.4 * STEP * scale, -1.53 * scale, 1.53 * scale)
      } else if (this.penaltyFlight && this.age > [0.11, 0.10, 0.06][difficulty]) {
        const step = [3.6, 4.1, 5.4][difficulty] * STEP * scale
        keeper.z += clamp(this.keeperChoice - keeper.z, -step, step)
      }
      keeper.vz = (keeper.z - old) / STEP
    }
    if (!this.penaltyFlight) {
      this.restartTime = Math.max(0, this.restartTime - STEP)
      if (team === 0) this.penaltyAim = keys.x * dir * (this.goalHalfWidth - R) * 0.85
      const kicker = this.players[this.restartPlayer]
      const angle = Math.atan2(this.penaltyAim - kicker.z, X - dir * kicker.x)
      kicker.fx = dir * Math.cos(angle)
      kicker.fz = Math.sin(angle)
      if (this.restartTime > 1e-8 && !(team === 0 && keys.shoot)) return
      const error = (team === 0 ? 0.11 : [0.74, 0.49, 0.28][difficulty]) * this.goalHalfWidth / GOAL
      const target = this.penaltyAim + (this.rand() * 2 - 1) * error
      if (team === 0) {
        // Le gardien s’engage sur un côté et ne corrige plus sa lecture ensuite.
        const wrongSide = Math.abs(this.penaltyAim) < 0.35 * scale
          ? (this.rand() < 0.5 ? -1.35 : 1.35) : -Math.sign(this.penaltyAim) * 1.35
        this.keeperChoice = this.rand() < [0.26, 0.44, 0.61][difficulty]
          ? this.penaltyAim : wrongSide * scale
      }
      kicker.x = dir * (SPOT - 0.57)
      kicker.z = 0
      if (this.shootout) this.penaltyShots[team]++
      this.penaltyFlight = true
      this.resumePlay()
      this.launch(kicker, dir * (X + 0.2), target, 10.9, this.options.rule === 'mini' ? 2.25 : 3.15, -1)
      return
    }

    this.age += STEP
    const shooter = this.players[this.lastKick]
    shooter.kick = Math.max(0, shooter.kick - STEP)
    this.advanceBall()
    const b = this.ball
    if (keeper && Math.abs(b.x - keeper.x) < 0.22 && Math.abs(keeper.z - b.z) < 0.67 * scale) {
      this.events.push('tackle')
      this.penaltyMiss()
    } else if (Math.abs(b.x) > X - R && this.onFrame()) {
      this.events.push('post')
      this.penaltyMiss()
    } else if (Math.abs(b.x) >= X + R) {
      if (this.inGoalMouth()) this.goal(team)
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
    // Trois paires complètes, puis mort subite par paires jusqu’à dix.
    if (left === right && left >= 3 && (this.penaltyScore[0] !== this.penaltyScore[1] || left === 10)) {
      this.keeper = -1
      this.finish()
    } else this.penalty(left > right ? 1 : 0)
  }

  private select(id: number, delay: number) {
    this.players[this.active].think = 0
    this.active = id
    this.switchLock = delay
  }

  private nearest(team: Side, target: XZ, exclude = -1) {
    let best = -1
    let d = Infinity
    for (const p of this.players) {
      if (p.team !== team || p.id === exclude) continue
      const cost = distance(p, target) + Math.max(0, p.recovery) * 4
      if (cost < d) { best = p.id; d = cost }
    }
    return best
  }

  private controls(keys: Input) {
    const b = this.ball
    if (this.options.control === 'team') {
      if (this.owner >= 0 && this.owner < 3) {
        if (this.active !== this.owner) this.select(this.owner, 0)
      } else if (keys.swap) {
        const p = this.players[this.active]
        const target = norm(keys.x, keys.z) > 0.2
          ? { x: p.x + 16 * keys.x, z: p.z + 16 * keys.z }
          : b
        this.select(this.nearest(0, target, this.active), 1.75)
      } else if (this.switchLock <= 0 && !(this.receiver >= 0 && this.receiver < 3)) {
        const best = this.nearest(0, b)
        if (distance(this.players[best], b) + 1.45 < distance(this.players[this.active], b)) this.select(best, 0.65)
      }
    }

    const p = this.players[this.active]
    const strength = norm(keys.x, keys.z)
    const hasBall = this.owner === p.id
    const ally = this.owner >= 0 && this.owner < 3
    const incoming = this.owner === -1 && (this.receiver === p.id || distance(b, p) < 1.6)
    if (keys.pass || keys.shoot) {
      if (hasBall || incoming) {
        // Mise en mémoire pour une passe ou une frappe en première intention.
        this.bufferedShot = keys.shoot
        this.bufferedBoost = keys.shoot && !!keys.boost
        this.buffer = 0.26
      } else if (ally && keys.pass) {
        this.call = 1.6
        this.players[this.owner].think = 0
      } else if (!ally) {
        if (keys.shoot) this.tackle(p)
        else p.press = 0.65
      }
    }
    if (hasBall && this.buffer > 0) {
      this.buffer = 0
      if (this.bufferedShot) {
        const aim = Math.abs(keys.z) > 0.16 ? keys.z * (this.goalHalfWidth - R) * 0.77 : this.corner(p)
        this.shoot(p, aim, 0.58, this.bufferedBoost && this.boostCooldown <= 0)
      } else {
        this.pass(p, this.choosePass(p, keys.x, keys.z))
      }
    }

    const speed = (keys.sprint ? 5.8 : 4.35) / Math.max(1, strength)
    p.dx = keys.x * speed
    p.dz = keys.z * speed
    if (p.press > 0 && !ally) {
      this.runTo(p, b.x + b.vx * 0.08, b.z + b.vz * 0.08, 5.9)
    } else if (incoming && this.receiver === p.id) {
      // L’axe servant à choisir le partenaire ne doit pas le faire fuir sa passe.
      this.followPass(p, 5.7)
    }
  }

  private runTo(p: Player, x: number, z: number, speed: number) {
    const dx = x - p.x
    const dz = z - p.z
    const factor = Math.min(5, speed / Math.max(0.01, norm(dx, dz)))
    p.dx = dx * factor
    p.dz = dz * factor
  }

  private followPass(p: Player, speed: number) {
    const b = this.ball
    const run = clamp(distance(b, p) / Math.max(0.1, norm(b.vx, b.vz)), 0, 0.65)
    this.runTo(p, b.x + b.vx * run, b.z + b.vz * run, speed)
  }

  private tackle(p: Player) {
    if (p.cooldown > 0 || p.recovery > 0) return
    const victim = this.players[this.owner]
    this.foulTargets[p.id] = victim && p.team !== victim.team && distance(p, victim) > CONTACT + 1e-8
      ? victim.id : -1
    p.lunge = 0.22
    p.kick = 0.28
    p.cooldown = 1.06
    p.press = 0.23
  }

  private checkTackles() {
    // Le détecteur travaille sur les positions d’impact, avant que separate()
    // ne repousse les deux corps. Une tentative ne peut produire qu’un verdict.
    for (const q of this.players) {
      const id = this.foulTargets[q.id]
      if (id < 0) continue
      if (q.lunge <= 0 || id !== this.owner) {
        this.foulTargets[q.id] = -1
        continue
      }
      const p = this.players[id]
      if (distance(p, q) > CONTACT) continue
      this.foulTargets[q.id] = -1
      const dir = direction(p.team)
      const inside = p.x * dir >= SPOT && Math.abs(p.z) <= BOX_Z &&
        (p.x + q.x) * dir / 2 >= SPOT && Math.abs(p.z + q.z) / 2 <= BOX_Z
      if (inside && seriousFoul(q, p, this.ball)) {
        this.penalty(p.team, p.id)
        return true
      }
    }
    return false
  }

  private move(p: Player) {
    const owns = this.owner === p.id
    let speed = owns ? 0.90 : 1
    if (p.recovery > 0) speed *= 0.28
    if (p.lunge > 0 && !owns) {
      speed = 1.09
      this.runTo(p, this.ball.x, this.ball.z, 6.8)
    } else if (p.cooldown > 0.63 && !owns) speed *= 0.53
    const dx = p.dx * speed - p.vx
    const dz = p.dz * speed - p.vz
    const blend = Math.min(1, STEP * (p.lunge > 0 ? 60 : 27) / Math.max(0.001, norm(dx, dz)))
    p.vx += dx * blend
    p.vz += dz * blend
    p.x += p.vx * STEP
    p.z += p.vz * STEP
    if (norm(p.vx, p.vz) > 0.2 && p.kick < 0.21) {
      // Rotation limitée, y compris pour un demi-tour au clavier.
      const angle = Math.atan2(p.fz, p.fx)
      const delta = Math.atan2(p.vz, p.vx) - angle
      const next = angle + clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -16 * STEP, 16 * STEP)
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
        const adjust = (CONTACT - d) * 0.5
        const dx = d ? (q.x - p.x) / d * adjust : adjust
        const dz = d ? (q.z - p.z) / d * adjust : 0
        p.x -= dx
        p.z -= dz
        q.x += dx
        q.z += dz
      }
      if (Math.abs(p.x) > X - 0.34 && p.x * p.vx > 0) p.vx = 0
      if (Math.abs(p.z) > Z - 0.34 && p.z * p.vz > 0) p.vz = 0
      p.x = clamp(p.x, -X + 0.34, X - 0.34)
      p.z = clamp(p.z, -Z + 0.34, Z - 0.34)
    }
  }

  private take(p: Player) {
    this.foulTargets.fill(-1)
    const old = this.owner
    this.boosted = false
    if (old !== -1 && old !== p.id) {
      this.players[old].recovery = 0.52
      this.events.push('tackle')
    } else if (this.lastKick >= 0 && side(this.lastKick) !== p.team) {
      this.events.push('tackle')
    }
    if (p.id !== this.active) this.buffer = 0
    this.owner = p.id
    this.receiver = this.lastKick = -1
    this.age = 0
    p.lunge = p.press = 0
    this.ball.vy = 0
    this.ball.y = R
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
    const stride = 0.61 + Math.min(1, pace / 6) * (0.08 + 0.105 * Math.sin(this.time * 19))
    const tx = p.x + p.fx * stride
    const tz = p.z + p.fz * stride
    // Amorti lors d’un contrôle, puis petites touches pendant la course.
    const factor = Math.min(1, STEP * 35)
    b.x += (tx - b.x) * factor
    b.z += (tz - b.z) * factor
    b.y = R
    b.vx = p.vx
    b.vz = p.vz
    if (this.onFrame()) b.x = clamp(b.x, -X + R, X - R)
    if (this.crossedLine(p.team)) return
    // Éviter l’aller-retour instantané de la possession à deux.
    if (this.age < 0.35) return
    const q = this.players[this.nearest(p.team === 0 ? 1 : 0, b)]
    const range = q.lunge > 0 ? 1.13 : q.press > 0 ? 0.89 : q.id === this.active ? 0.74 : 0.59
    if (q.recovery <= 0 && distance(b, q) < range) this.take(q)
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
    // Les lignes appartiennent au terrain. Attendre la sortie du ballon entier.
    if (Math.abs(b.z) >= Z + R) {
      this.out('throw', lastTeam === 0 ? 1 : 0)
    } else if (Math.abs(b.x) >= X + R) {
      const attacking = b.x > 0 ? 0 : 1
      if (this.inGoalMouth()) this.goal(attacking)
      else if (lastTeam === attacking) this.out('goalKick', attacking === 0 ? 1 : 0)
      else this.out('corner', attacking)
    } else return false
    return true
  }

  private advanceBall() {
    const b = this.ball
    if (this.boosted) b.vz += this.curve * STEP
    b.x += b.vx * STEP
    b.z += b.vz * STEP
    b.vy -= 9.81 * STEP
    b.y += b.vy * STEP
    if (b.y < R) {
      b.y = R
      b.vy = b.vy < -1 ? -b.vy * 0.46 : 0
    }
    const speed = norm(b.vx, b.vz)
    const drag = Math.max(0, 1 - STEP * (b.y === R ? 0.3 + 1.7 / Math.max(0.01, speed) : 0.11))
    b.vx *= drag
    b.vz *= drag
    return speed
  }

  private freeBall() {
    if (this.age > 1.55) this.receiver = -1
    const b = this.ball
    const speed = this.advanceBall()
    if (Math.abs(b.x) > X - R && b.x * b.vx > 0 && this.onFrame()) {
      b.x = Math.sign(b.x) * (X - R)
      b.vx *= -0.73
      this.receiver = -1
      this.boosted = false
      this.events.push('post')
    }
    if (this.crossedLine(side(this.lastKick))) return
    if (b.y > 1.29) return
    let best: Player | undefined
    let closest = Infinity
    for (const p of this.players) {
      if ((p.id === this.lastKick && this.age < 0.22) || p.recovery > 0) continue
      const reach = p.lunge > 0 ? 1.03 : p.id === this.receiver ? 0.93 : speed > 13.5 ? 0.66 : 0.70
      const d = distance(b, p)
      if (d < reach && d < closest) { best = p; closest = d }
    }
    if (!best) return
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
    this.foulTargets.fill(-1)
    const b = this.ball
    const dx = tx - b.x
    const dz = tz - b.z
    const len = norm(dx, dz)
    p.fx = len > 0.01 ? dx / len : direction(p.team)
    p.fz = len > 0.01 ? dz / len : 0
    p.kick = 0.32
    b.vx = p.fx * speed
    b.vz = p.fz * speed
    b.vy = lift
    this.owner = -1
    this.age = 0
    this.receiver = receiver
    this.lastKick = p.id
    p.think = 0
    this.events.push(receiver < 0 ? 'kick' : 'pass')
    if (receiver >= 0) {
      this.players[receiver].think = 0
      if (p.team === 0 && this.options.control === 'team') this.select(receiver, 0.5)
    }
  }

  private pass(p: Player, receiver: number) {
    const q = this.players[receiver]
    const d = distance(q, this.ball)
    const speed = clamp(8 + d * 0.38, 8.5, 13.4)
    const lead = Math.min(0.63, d / speed * 0.72)
    this.launch(p, clamp(q.x + q.vx * lead, -13, 13), clamp(q.z + q.vz * lead, -7.2, 7.2), speed, 0.48, receiver)
    this.call = 0
  }

  private shoot(p: Player, aim: number, error: number, boost = false) {
    const dir = direction(p.team)
    const d = norm(X * dir - this.ball.x, this.ball.z)
    const mini = this.options.rule === 'mini'
    const spread = (error * clamp(d / 7.5, 0.4, 1.4) + Math.max(0, d - 8.5) * 0.39)
      * (mini ? 0.56 : 1) * (boost ? 0.54 : 1)
    const z = aim + (2 * this.rand() - 1) * spread
    if (boost) {
      this.boostCooldown = BOOST_COOLDOWN
      this.boosted = true
      this.launch(p, (X + 0.24) * dir, z, 24.8, mini ? 2.83 : 4.45, -1)
      // Une courbe latérale ramène le ballon vers le point visé à l’arrivée.
      const flight = clamp(d / 24.8, 0.08, 1)
      this.curve = (this.ball.z > z ? -1 : 1) * Math.min(12, 6 / flight)
      this.ball.vz -= this.curve * flight * 0.5
      this.events.push('boost')
    } else {
      const lift = mini ? clamp(0.21 * d, 1, 2.15) : clamp(0.34 * d, 1.65, 4.15)
      this.launch(p, (X + 0.24) * dir, z, 15.6 + this.rand() * 2, lift, -1)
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
    const x = direction(p.team) * X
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
      if (q.team !== p.team || q.id === p.id) continue
      const aligned = strength > 0.1
        ? ((q.x - p.x) * dx + (q.z - p.z) * dz) / Math.max(0.01, strength * distance(q, p))
        : 0
      const forward = (q.x - p.x) * direction(p.team)
      const freedom = distance(q, this.players[this.nearest(q.team === 0 ? 1 : 0, q)])
      const value = aligned * 12 + forward * 0.29 + Math.min(freedom, 4) * 0.4
        + Math.min(this.space(p, q.x, q.z), 2.2) * 1.35 - distance(q, p) * 0.17
      if (value > best) { target = q.id; best = value }
    }
    return target
  }

  private decide(p: Player) {
    const skill = SKILLS[p.team === 0 ? 1 : this.options.difficulty]
    p.think = skill.think * (0.85 + this.rand() * 0.3)
    const dir = direction(p.team)
    const b = this.ball
    const holder = this.owner >= 0 ? this.owner : this.receiver
    const chase = this.nearest(p.team, b)

    if (p.id === this.owner) {
      this.attack(p, skill)
    } else if (p.id === this.receiver) {
      this.followPass(p, skill.run)
    } else if (holder >= 0 && side(holder) === p.team) {
      // Le soutien proche prend la largeur, l’autre joueur offre un relais en retrait.
      const mate = this.players[holder]
      const isForward = (p.id + 3 - holder) % 3 === 1
      const wing = mate.z < -1.8 ? 1 : mate.z > 1.8 ? -1 : holder % 3 === 1 ? 1 : -1
      const x = isForward ? mate.x + dir * skill.support : mate.x - dir * 3.4
      const z = isForward ? wing * (Math.abs(mate.x) > 8 ? 2.8 : 4.2) : -wing * 4.8
      this.runTo(p, clamp(x, -11.8, 11.8), z, skill.run * 0.97)
    } else if (chase === p.id) {
      const look = clamp(distance(p, b) / 19, 0.02, 0.47)
      this.runTo(p, clamp(b.x + b.vx * look, -13.6, 13.6), clamp(b.z + b.vz * look, -7.6, 7.6), skill.run)
      if (this.owner >= 0 && (distance(p, b) < 1.28 || distance(p, this.players[this.owner]) < 1.01)
        && this.rand() < skill.challenge) this.tackle(p)
    } else {
      // Les deux joueurs restants ferment respectivement l’axe et la ligne de passe.
      const ownGoal = -dir * X
      const cover = this.nearest(p.team, { x: ownGoal, z: 0 }, chase) === p.id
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
      this.runTo(p, clamp(x, -11.9, 11.9), z, skill.run)
    }
  }

  private attack(p: Player, skill: typeof SKILLS[number]) {
    const dir = direction(p.team)
    const goal = dir * X
    const d = norm(goal - p.x, p.z)
    const rival = this.players[this.nearest(p.team === 0 ? 1 : 0, p)]
    const pressure = distance(p, rival)
    const ready = this.age > skill.wait
    if (p.team === 0 && this.call > 0 && this.age > 0.16) {
      this.pass(p, this.active)
      return
    }
    if (ready && d < skill.range && (Math.abs(p.z) < 4.7 || d < 5.3)) {
      const corner = this.corner(p)
      if (this.space(p, goal, corner) > 0.53 || pressure < 1.35 || d < 3.6 || this.age > 2.4) {
        this.shoot(p, corner, skill.error)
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
        this.pass(p, receiver)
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
    this.runTo(p, goal, clamp(z, -6.9, 6.9), skill.run)
  }
}
