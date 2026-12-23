// Palmarès de la Coupe du Monde de Maracana, cumulé d'une coupe à l'autre dans le navigateur :
// tes titres et finales, les champions et finalistes de chaque coupe, et les buteurs des matchs joués.
import type { WorldCup } from './competition.ts'

const KEY = 'pg.maracana.records.v1'
export interface WorldRecords {
  /** Coupes menées à leur terme. */
  played: number
  /** Titres de la nation jouée par le joueur. */
  titles: Record<string, number>
  /** Finales disputées par la nation du joueur. */
  finals: number
  /** Titres de chaque nation, toutes coupes confondues (IA comprise). */
  champions: Record<string, number>
  /** Finales de chaque nation, toutes coupes confondues. */
  finalists: Record<string, number>
  /** Buts marqués dans les matchs joués, par nation puis par joueur. */
  scorers: Record<string, Record<string, number>>
}

const counts = (data: unknown) => {
  const out: Record<string, number> = {}
  for (const [k, n] of Object.entries(data && typeof data === 'object' ? data : {})) if (typeof n === 'number' && n > 0) out[k] = Math.floor(n)
  return out
}

export function loadRecords(): WorldRecords {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}
    const scorers: Record<string, Record<string, number>> = {}
    for (const [id, table] of Object.entries(data.scorers ?? {})) scorers[id] = counts(table)
    return {
      played: Number.isInteger(data.played) ? data.played : 0, finals: Number.isInteger(data.finals) ? data.finals : 0,
      titles: counts(data.titles), champions: counts(data.champions), finalists: counts(data.finalists), scorers,
    }
  } catch { return { played: 0, titles: {}, finals: 0, champions: {}, finalists: {}, scorers: {} } }
}

function save(r: WorldRecords) {
  try { localStorage.setItem(KEY, JSON.stringify(r)) } catch { /* stockage indisponible */ }
  return r
}

/** Ajoute une coupe terminée au palmarès. */
export function addCup(cup: WorldCup) {
  const r = loadRecords()
  r.played++
  const final = cup.rounds.at(-1)?.[0]
  if (final && (final.a === cup.nation || final.b === cup.nation)) r.finals++
  if (cup.champion === cup.nation) r.titles[cup.nation] = (r.titles[cup.nation] ?? 0) + 1
  if (cup.champion) r.champions[cup.champion] = (r.champions[cup.champion] ?? 0) + 1
  if (final) for (const id of [final.a, final.b]) r.finalists[id] = (r.finalists[id] ?? 0) + 1
  return save(r)
}

/** Ajoute les buts d'un match joué : nation, puis nom du joueur et nombre de buts. */
export function addGoals(nation: string, goals: Record<string, number>) {
  const r = loadRecords(), table = r.scorers[nation] ??= {}
  for (const [name, n] of Object.entries(goals)) if (n > 0) table[name] = (table[name] ?? 0) + n
  return save(r)
}

/** Meilleurs buteurs d'une nation, du plus prolifique au moins prolifique. */
export const topScorers = (r: WorldRecords, nation: string, count = 3) =>
  Object.entries(r.scorers[nation] ?? {}).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, count)
