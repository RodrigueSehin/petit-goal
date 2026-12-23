// Divisions de saison (plan produit, phase 3) : Bronze, Argent, Or, Diamant,
// Légende, selon les points de saison en ligne (3 la victoire, 1 le nul). Une
// nouvelle saison repart une division sous celle atteinte à la précédente :
// c'est la descente ; les points de la saison font remonter.
import { bi } from '../i18n.ts'

export const DIVISIONS = [
  { id: 'bronze', from: 0, color: '#c9824a', label: () => 'Bronze' },
  { id: 'argent', from: 15, color: '#c7d3dc', label: () => bi('Argent', 'Silver') },
  { id: 'or', from: 45, color: '#ffd23f', label: () => bi('Or', 'Gold') },
  { id: 'diamant', from: 90, color: '#7fe8ff', label: () => bi('Diamant', 'Diamond') },
  { id: 'legende', from: 150, color: '#ff7a59', label: () => bi('Légende', 'Legend') },
] as const

/** Division atteinte avec ces points seuls (indice dans DIVISIONS). */
export const rankOf = (points: number) => DIVISIONS.reduce((n, d, i) => points >= d.from ? i : n, 0)

/** Division de la saison : les points, ou une de moins que la saison précédente si c'est mieux. */
export function divisionOf(points: number, previousPoints = 0) {
  const floor = Math.max(0, rankOf(previousPoints) - 1)
  const index = Math.max(rankOf(points), floor)
  const next = DIVISIONS[index + 1]
  return {
    index, division: DIVISIONS[index], next,
    /** Points qui manquent pour monter (0 en Légende). */
    missing: next ? Math.max(0, next.from - points) : 0,
    /** La saison a démarré plus bas que la précédente. */
    relegated: rankOf(previousPoints) > 0 && floor < rankOf(previousPoints) && index === floor && rankOf(points) <= floor,
    floor,
  }
}

/** « 2027-T1 » → « Saison 1 · 2027 ». */
export const seasonName = (id: string) => {
  const m = /^(\d{4})-T([1-4])$/.exec(id)
  return m ? bi(`Saison ${m[2]} · ${m[1]}`, `Season ${m[2]} · ${m[1]}`) : id
}
