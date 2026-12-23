// Banc des équipes nationales pendant un match de Maracana : endurance des remplaçants, changements
// en continu (sans arrêt de jeu, comme le permet la règle), entrée d'un remplaçant au retour d'une
// exclusion et changements de l'IA quand ses joueurs sont à bout.
import type { Match } from '../match.ts'
import { club, getLineup, setLineup } from '../squads.ts'
import { signature } from '../specials/catalog.ts'

/** Sous ce seuil, l'IA fait sortir son joueur si un remplaçant est assez frais. */
const TIRED = 0.45
const FRESH = 0.8
/** Récupération par seconde sur le banc. */
const REST = 0.004

export class Bench {
  /** Endurance de chaque joueur de l'effectif, par équipe (indice dans l'effectif). */
  readonly energy: [number[], number[]]
  /** Joueurs qui ne peuvent plus entrer : exclus pendant ce match ou suspendus. */
  readonly barred: [Set<number>, Set<number>]
  /** Joueurs de l'équipe du joueur exclus pendant ce match (pour les suspensions). */
  readonly sentOff = new Set<number>()
  /** Équipes gérées par l'IA (changements automatiques). */
  private auto: [boolean, boolean]
  private seen = 0

  constructor(suspended: number[] = [], auto: [boolean, boolean] = [false, true]) {
    const size = (side: number) => club(side).players.length
    this.energy = [Array(size(0)).fill(1), Array(size(1)).fill(1)]
    this.barred = [new Set(suspended), new Set()]
    this.auto = auto
  }

  /** Joueurs disponibles sur le banc d'une équipe, du plus frais au plus fatigué. */
  benchOf(side: 0 | 1) {
    const lineup = getLineup(side)
    return this.energy[side].map((e, i) => ({ index: i, energy: e }))
      .filter(p => !lineup.includes(p.index) && !this.barred[side].has(p.index))
      .sort((a, b) => b.energy - a.energy)
  }

  /** Remplace le joueur du poste `slot` par le remplaçant `index`. Le corps garde sa place sur le terrain. */
  substitute(m: Match, side: 0 | 1, slot: number, index: number) {
    const lineup = getLineup(side)
    if (lineup.includes(index) || this.barred[side].has(index) || !(index in this.energy[side])) return false
    const id = side * 6 + slot
    this.energy[side][lineup[slot]] = m.stamina[id]
    lineup[slot] = index
    setLineup(side, lineup)
    m.stamina[id] = this.energy[side][index]
    m.techniques[id] = signature(id)
    return true
  }

  /** À appeler après chaque update du match. */
  update(m: Match, dt: number) {
    for (const side of [0, 1] as const) {
      const lineup = getLineup(side)
      this.energy[side].forEach((e, i) => { if (!lineup.includes(i)) this.energy[side][i] = Math.min(1, e + REST * dt) })
    }
    // Un joueur exclu ne revient pas : à la fin du décompte, un remplaçant prend sa place.
    for (const decision of m.discipline.decisions.slice(this.seen)) {
      if (decision.grade !== 2) continue
      const side = decision.team, index = getLineup(side)[decision.id % 6]
      this.barred[side].add(index)
      if (side === 0) this.sentOff.add(index)
    }
    this.seen = m.discipline.decisions.length
    for (const id of m.rejoined) {
      const side = id < 6 ? 0 : 1, fresh = this.benchOf(side)[0]
      if (fresh) this.substitute(m, side, id % 6, fresh.index)
    }
    // L'IA change ses joueurs à bout, loin du ballon pour ne pas couper une action.
    for (const side of [0, 1] as const) {
      if (!this.auto[side]) continue
      for (let slot = 0; slot < 6; slot++) {
        const id = side * 6 + slot, p = m.players[id]
        if (m.stamina[id] > TIRED || m.discipline.isAway(id) || m.owner === id) continue
        if (Math.hypot(p.x - m.ball.x, p.z - m.ball.z) < 8) continue
        const fresh = this.benchOf(side)[0]
        if (fresh && fresh.energy >= FRESH) this.substitute(m, side, slot, fresh.index)
      }
    }
  }
}
