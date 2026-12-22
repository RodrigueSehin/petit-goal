// Palmarès de la Coupe du Monde de Maracana, cumulé d'une coupe à l'autre dans le navigateur.
import type { WorldCup } from './competition.ts'

const KEY = 'pg.maracana.records.v1'
export interface WorldRecords {
  /** Coupes menées à leur terme. */
  played: number
  /** Titres par nation jouée. */
  titles: Record<string, number>
  /** Finales disputées par la nation du joueur. */
  finals: number
}

export function loadRecords(): WorldRecords {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}
    const titles: Record<string, number> = {}
    for (const [id, n] of Object.entries(data.titles ?? {})) if (typeof n === 'number' && n > 0) titles[id] = Math.floor(n)
    return { played: Number.isInteger(data.played) ? data.played : 0, finals: Number.isInteger(data.finals) ? data.finals : 0, titles }
  } catch { return { played: 0, titles: {}, finals: 0 } }
}

/** Ajoute une coupe terminée au palmarès. */
export function addCup(cup: WorldCup) {
  const r = loadRecords()
  r.played++
  const final = cup.rounds.at(-1)?.[0]
  if (final && (final.a === cup.nation || final.b === cup.nation)) r.finals++
  if (cup.champion === cup.nation) r.titles[cup.nation] = (r.titles[cup.nation] ?? 0) + 1
  try { localStorage.setItem(KEY, JSON.stringify(r)) } catch { /* stockage indisponible */ }
  return r
}
