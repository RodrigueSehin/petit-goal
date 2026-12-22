// Déroulé de la Coupe du Monde de Maracana : trois journées de poule, puis huitièmes, quarts,
// demies et finale. Le joueur dispute les matchs de sa nation ; les autres sont simulés d'après la
// force des équipes (chapeau du tirage). Le modèle est sans interface et se sauvegarde en JSON.
import { NATIONS } from './nations.ts'
import { nationById, type Groups } from './draw.ts'
import type { Level } from './store.ts'

export interface Fixture { a: string; b: string; score: [number, number] | null; pens: [number, number] | null }
export interface Row { id: string; played: number; won: number; drawn: number; lost: number; gf: number; ga: number; points: number }
export type Stage = 'groups' | 'knockout' | 'done'

export interface WorldCup {
  v: 1
  nation: string
  level: Level
  kit: 0 | 1
  groups: Groups
  stage: Stage
  /** Journée de poule en cours (0 à 2). */
  day: number
  /** Matchs de chaque poule, deux par journée : 1-2 et 3-4, 1-3 et 2-4, 1-4 et 2-3. */
  fixtures: Fixture[][]
  /** Tours de la phase finale : 8, 4, 2 puis 1 match. */
  rounds: Fixture[][]
  champion: string | null
  /** La nation du joueur est éliminée : le reste est simulé d'un coup. */
  out: boolean
  /** Titulaires choisis (indices dans l'effectif de la nation). */
  lineup?: number[]
  /** Joueurs suspendus : nombre de matchs restant à purger. */
  suspended?: Record<string, number>
}

const PAIRS = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]]
export const ROUND_SIZES = [8, 4, 2, 1]

export function startCup(nation: string, level: Level, kit: 0 | 1, groups: Groups): WorldCup {
  return {
    v: 1, nation, level, kit, groups, stage: 'groups', day: 0,
    fixtures: groups.map(g => PAIRS.map(([i, j]) => ({ a: g[i], b: g[j], score: null, pens: null }))),
    rounds: [], champion: null, out: false,
  }
}

/** Force d'une nation : son chapeau, avec un léger écart propre à chacune. */
export function strength(id: string) {
  const n = nationById(id)
  const base = [0, 88, 82, 77, 72][n?.pot ?? 4]
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 97
  return base + (h % 5) - 2
}

function poisson(lambda: number, rand: () => number) {
  const limit = Math.exp(-lambda)
  let k = 0, p = 1
  do { k++; p *= rand() } while (p > limit && k < 15)
  return k - 1
}

/** Score simulé ; en phase finale, une égalité se règle aux tirs au but. */
export function simulate(a: string, b: string, rand: () => number, knockout: boolean): Pick<Fixture, 'score' | 'pens'> {
  const gap = (strength(a) - strength(b)) / 20
  const score: [number, number] = [poisson(2.3 * Math.exp(gap), rand), poisson(2.3 * Math.exp(-gap), rand)]
  if (!knockout || score[0] !== score[1]) return { score, pens: null }
  return { score, pens: shootout(a, b, rand) }
}

/** Tirs au but simulés, légèrement favorables à l'équipe la plus forte. */
export function shootout(a: string, b: string, rand: () => number): [number, number] {
  const gap = (strength(a) - strength(b)) / 20
  const first = 3 + Math.floor(rand() * 3)
  return rand() < 0.5 + gap / 4 ? [first, first - 1] : [first - 1, first]
}

export const winner = (f: Fixture) => !f.score ? null :
  f.score[0] !== f.score[1] ? (f.score[0] > f.score[1] ? f.a : f.b) :
  f.pens ? (f.pens[0] > f.pens[1] ? f.a : f.b) : null

/** Classement d'une poule : points, différence, buts marqués, confrontation directe, puis tirage. */
export function standings(cup: WorldCup, g: number): Row[] {
  const rows = new Map<string, Row>(cup.groups[g].map(id => [id, { id, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0 }]))
  for (const f of cup.fixtures[g]) {
    if (!f.score) continue
    const [x, y] = f.score, a = rows.get(f.a)!, b = rows.get(f.b)!
    a.played++; b.played++
    a.gf += x; a.ga += y; b.gf += y; b.ga += x
    if (x > y) { a.won++; b.lost++; a.points += 3 } else if (x < y) { b.won++; a.lost++; b.points += 3 } else { a.drawn++; b.drawn++; a.points++; b.points++ }
  }
  const order = cup.groups[g]
  const direct = (p: string, q: string) => {
    const f = cup.fixtures[g].find(m => m.score && ((m.a === p && m.b === q) || (m.a === q && m.b === p)))
    if (!f?.score) return 0
    const [x, y] = f.a === p ? f.score : [f.score[1], f.score[0]]
    return y - x
  }
  return [...rows.values()].sort((p, q) =>
    q.points - p.points || (q.gf - q.ga) - (p.gf - p.ga) || q.gf - p.gf || direct(p.id, q.id) || order.indexOf(p.id) - order.indexOf(q.id))
}

const rank = (r: Row) => r.points * 10000 + (r.gf - r.ga + 100) * 100 + r.gf

/** Les seize qualifiés : six premiers, six deuxièmes et les quatre meilleurs troisièmes. */
export function qualifiers(cup: WorldCup) {
  const tables = cup.groups.map((_, g) => standings(cup, g))
  const byRank = (rows: Row[]) => rows.slice().sort((p, q) => rank(q) - rank(p))
  const firsts = byRank(tables.map(t => t[0])), seconds = byRank(tables.map(t => t[1]))
  const thirds = byRank(tables.map(t => t[2])).slice(0, 4)
  return { seeds: [...firsts, ...seconds, ...thirds].map(r => r.id), thirds: thirds.map(r => r.id) }
}

const groupOf = (cup: WorldCup, id: string) => cup.groups.findIndex(g => g.includes(id))

/** Huitièmes : le 1er classé contre le 16e, etc., en évitant deux équipes d'une même poule. */
function roundOf16(cup: WorldCup): Fixture[] {
  const seeds = qualifiers(cup).seeds
  const top = seeds.slice(0, 8), bottom = seeds.slice(8).reverse()
  for (let i = 0; i < 8; i++) {
    if (groupOf(cup, top[i]) !== groupOf(cup, bottom[i])) continue
    const j = bottom.findIndex((id, k) => k !== i && groupOf(cup, id) !== groupOf(cup, top[i]) && groupOf(cup, bottom[i]) !== groupOf(cup, top[k]))
    if (j >= 0) [bottom[i], bottom[j]] = [bottom[j], bottom[i]]
  }
  // Ordre du tableau : 1-16 et 8-9 se retrouvent en quart, comme 4-13 et 5-12, etc.
  return [0, 7, 4, 3, 2, 5, 6, 1].map(i => ({ a: top[i], b: bottom[i], score: null, pens: null }))
}

/** Prochain match de la nation du joueur, avec son libellé de tour. */
export function nextMatch(cup: WorldCup): { fixture: Fixture; knockout: boolean; round: number } | null {
  if (cup.out || cup.stage === 'done') return null
  if (cup.stage === 'groups') {
    const g = groupOf(cup, cup.nation)
    const fixture = cup.fixtures[g].slice(cup.day * 2, cup.day * 2 + 2).find(f => f.a === cup.nation || f.b === cup.nation)!
    return { fixture, knockout: false, round: cup.day }
  }
  const r = cup.rounds.length - 1
  const fixture = cup.rounds[r].find(f => f.a === cup.nation || f.b === cup.nation)
  return fixture ? { fixture, knockout: true, round: r } : null
}

function playRound(round: Fixture[], rand: () => number, knockout: boolean) {
  for (const f of round) if (!f.score) Object.assign(f, simulate(f.a, f.b, rand, knockout))
}

function advance(cup: WorldCup, rand: () => number) {
  if (cup.stage === 'groups') {
    for (const fixtures of cup.fixtures) playRound(fixtures.slice(cup.day * 2, cup.day * 2 + 2), rand, false)
    cup.day++
    if (cup.day < 3) return
    cup.stage = 'knockout'
    cup.rounds = [roundOf16(cup)]
    if (!cup.rounds[0].some(f => f.a === cup.nation || f.b === cup.nation)) cup.out = true
    return
  }
  const round = cup.rounds[cup.rounds.length - 1]
  playRound(round, rand, true)
  if (!round.some(f => winner(f) === cup.nation)) cup.out = true
  if (round.length === 1) {
    cup.champion = winner(round[0])
    cup.stage = 'done'
    return
  }
  const next: Fixture[] = []
  for (let i = 0; i < round.length; i += 2) next.push({ a: winner(round[i])!, b: winner(round[i + 1])!, score: null, pens: null })
  cup.rounds.push(next)
}

/**
 * Enregistre le match du joueur (score vu de sa nation), simule les autres matchs du tour et passe
 * au tour suivant. Si la nation est éliminée, la suite de la compétition est simulée jusqu'au bout.
 */
export function record(cup: WorldCup, mine: [number, number], pens: [number, number] | null, rand: () => number = Math.random, sentOff: number[] = []) {
  const next = nextMatch(cup)
  if (!next) return cup
  // Une exclusion vaut un match de suspension ; le match joué en purge un.
  const suspended: Record<string, number> = {}
  for (const [i, n] of Object.entries(cup.suspended ?? {})) if (n > 1) suspended[i] = n - 1
  for (const i of sentOff) suspended[i] = 1
  cup.suspended = suspended
  const f = next.fixture, home = f.a === cup.nation
  f.score = home ? mine : [mine[1], mine[0]]
  f.pens = pens ? (home ? pens : [pens[1], pens[0]]) : null
  if (next.knockout && f.score[0] === f.score[1] && !f.pens) f.pens = shootout(f.a, f.b, rand)
  advance(cup, rand)
  while (cup.out && cup.stage !== 'done') advance(cup, rand)
  return cup
}

/** Titulaires du prochain match : un suspendu cède sa place au remplaçant disponible suivant. */
export function startersOf(cup: WorldCup | null, size: number, lineup: number[] = cup?.lineup ?? [0, 1, 2, 3, 4, 5]) {
  const out = new Set(Object.keys(cup?.suspended ?? {}).map(Number))
  const starters = lineup.slice(0, 6)
  const spare = Array.from({ length: size }, (_, i) => i).filter(i => !starters.includes(i) && !out.has(i))
  return starters.map(i => out.has(i) ? spare.shift() ?? i : i)
}

/**
 * Terrain du prochain match : chaque coupe tire son ordre de terrains (jamais deux fois de suite le
 * même), et la finale se joue toujours dans la salle `final`.
 */
export function venueOf(cup: WorldCup, ids: readonly string[], final: string) {
  const next = nextMatch(cup)
  const index = !next ? 0 : next.knockout ? 3 + next.round : next.round
  if (next?.knockout && next.round === ROUND_SIZES.length - 1) return final
  let seed = 0
  for (const c of cup.groups.flat().join('')) seed = (seed * 31 + c.charCodeAt(0)) >>> 0
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
  const order = ids.filter(id => id !== final).map(id => ({ id, k: rand() })).sort((a, b) => a.k - b.k).map(v => v.id)
  return order[index % order.length]
}

export const roundName = (r: number, fr: boolean) =>
  (fr ? ['Huitièmes de finale', 'Quarts de finale', 'Demi-finales', 'Finale'] : ['Round of 16', 'Quarter-finals', 'Semi-finals', 'Final'])[r]

export function validCup(data: unknown): data is WorldCup {
  const c = data as WorldCup
  return !!c && c.v === 1 && typeof c.nation === 'string' && Array.isArray(c.groups) && Array.isArray(c.fixtures) &&
    Array.isArray(c.rounds) && ['groups', 'knockout', 'done'].includes(c.stage) && NATIONS.some(n => n.id === c.nation)
}

const KEY = 'pg.maracana.cup.v1'
export function loadCup(): WorldCup | null {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return validCup(data) ? data : null
  } catch { return null }
}
export function saveCup(cup: WorldCup | null) {
  try {
    if (cup) localStorage.setItem(KEY, JSON.stringify(cup))
    else localStorage.removeItem(KEY)
    return true
  } catch { return false }
}
