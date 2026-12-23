// Récompenses cosmétiques (plan produit, phase 3) : les titres gagnés en ligne
// (ROI DU QUARTIER, champion de saison, podium du tournoi du week-end) restent
// acquis pour toujours et débloquent la couronne, des maillots spéciaux et des
// badges. Ils n'apportent aucun avantage en match.
import { bi } from '../i18n.ts'
import { QUARTIERS, type Profile } from './store.ts'
import { seasonName } from './divisions.ts'

export type Award =
  | { kind: 'king'; period: string; quartier: number }
  | { kind: 'champion'; period: string }
  | { kind: 'weekend'; period: string; rank: number }

export type Jersey = 'quartier' | 'king' | 'champion' | 'weekend'

/** Maillots de l'avatar : celui du quartier, puis un par titre. */
export const JERSEYS: { id: Jersey; color?: string; needs?: Award['kind']; label: () => string; hint: () => string }[] = [
  { id: 'quartier', label: () => bi('Quartier', 'Neighbourhood'), hint: () => '' },
  { id: 'king', color: '#ffd23f', needs: 'king', label: () => bi('Maillot du roi', 'King’s shirt'), hint: () => bi('Deviens ROI DU QUARTIER', 'Become a neighbourhood king') },
  { id: 'champion', color: '#7fe8ff', needs: 'champion', label: () => bi('Maillot de champion', 'Champion’s shirt'), hint: () => bi('Gagne une saison', 'Win a season') },
  { id: 'weekend', color: '#ff7a59', needs: 'weekend', label: () => bi('Maillot du week-end', 'Weekend shirt'), hint: () => bi('Monte sur un podium du week-end', 'Reach a weekend podium') },
]

export const validAward = (a: unknown): a is Award => {
  const v = a as Award | null
  if (!v || typeof v.period !== 'string' || v.period.length > 12) return false
  if (v.kind === 'king') return Number.isInteger(v.quartier) && v.quartier >= 0 && v.quartier < QUARTIERS.length
  if (v.kind === 'weekend') return Number.isInteger(v.rank) && v.rank >= 1 && v.rank <= 3
  return v.kind === 'champion'
}

export const awardKey = (a: Award) => a.kind + ':' + a.period + ':' + (a.kind === 'king' ? a.quartier : a.kind === 'weekend' ? a.rank : '')
export const has = (awards: Award[], kind: Award['kind']) => awards.some(a => a.kind === kind)

/** Ajoute les titres reçus du serveur ; renvoie ceux qui sont nouveaux. */
export function mergeAwards(current: Award[], received: unknown[]): Award[] {
  const known = new Set(current.map(awardKey)), added: Award[] = []
  for (const a of received) if (validAward(a) && !known.has(awardKey(a))) { known.add(awardKey(a)); current.push(a); added.push(a) }
  return added
}

/** La couronne et un maillot spécial ne restent que si le titre est acquis. */
export function keepEarned(profile: Profile, awards: Award[]) {
  if (profile.crown && !has(awards, 'king')) profile.crown = false
  const jersey = JERSEYS.find(j => j.id === profile.jersey)
  if (!jersey || (jersey.needs && !has(awards, jersey.needs))) profile.jersey = 'quartier'
}

const monthName = (period: string) => new Date(period + '-01T00:00:00Z').toLocaleDateString(bi('fr-FR', 'en-GB'), { month: 'long', year: 'numeric', timeZone: 'UTC' })
const dayName = (period: string) => new Date(period + 'T12:00:00Z').toLocaleDateString(bi('fr-FR', 'en-GB'), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const medal = ['🥇', '🥈', '🥉']

/** Badge permanent : icône et texte. */
export function awardBadge(a: Award): { icon: string; title: string; when: string } {
  if (a.kind === 'king') return { icon: '👑', title: bi('Roi de ', 'King of ') + QUARTIERS[a.quartier], when: monthName(a.period) }
  if (a.kind === 'champion') return { icon: '🏆', title: bi('Champion', 'Champion'), when: seasonName(a.period) }
  return { icon: medal[a.rank - 1], title: bi(`Tournoi du week-end · ${a.rank}${a.rank === 1 ? 'er' : 'e'}`, `Weekend tournament · #${a.rank}`), when: dayName(a.period) }
}

/** Plus beau titre, pour l'image de résultat : champion, puis roi, puis week-end. */
export function bestAward(awards: Award[]): Award | undefined {
  const score = (a: Award) => a.kind === 'champion' ? 3 : a.kind === 'king' ? 2 : 1 - (a.rank - 1) / 10
  return [...awards].sort((a, b) => score(b) - score(a) || b.period.localeCompare(a.period))[0]
}

/** Couronne posée sur l'avatar (repère 200 × 200 des portraits du jeu). */
export const CROWN = `<g transform="translate(100 30)" stroke="#7a4a00" stroke-width="3" stroke-linejoin="round">
  <path d="M-40 18 -46 -22 -22 0 0 -32 22 0 46 -22 40 18Z" fill="#ffd23f"/>
  <path d="M-40 18H40V28H-40Z" fill="#f2a516"/>
  <circle cx="0" cy="10" r="6" fill="#d8341b"/><circle cx="-24" cy="12" r="4" fill="#009e60"/><circle cx="24" cy="12" r="4" fill="#009e60"/>
</g>`
