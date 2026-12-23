// Déblocages cosmétiques (plan produit, phase 1) : des éléments de style de l'avatar et des thèmes
// de carte de résultat se débloquent au fil des niveaux ou s'achètent en POTO COINS, gagnés en
// jouant. Aucun achat réel, aucun avantage en match. Le teint n'est jamais verrouillé.
import { bi } from '../i18n.ts'
import type { Look } from '../squads.ts'
import { levelOf } from './progress.ts'
import type { Career } from './store.ts'

export interface Unlock { id: string; level?: number; coins?: number }
export type Theme = 'nuit' | 'pagne' | 'lagune' | 'or'

/** Prix ou niveau des éléments verrouillés ; ce qui n'est pas listé est libre. */
const LOCKED: Record<string, Unlock> = {
  'hair:crête': { id: 'hair:crête', level: 3 }, 'hair:locks': { id: 'hair:locks', level: 5 },
  'hair:cornrows': { id: 'hair:cornrows', coins: 60 }, 'hair:vanilles': { id: 'hair:vanilles', coins: 60 },
  'dye:#b8894a': { id: 'dye:#b8894a', level: 2 }, 'dye:#d96a2b': { id: 'dye:#d96a2b', coins: 50 },
  'dye:#e8e2d5': { id: 'dye:#e8e2d5', level: 6 }, 'dye:#2f6fd6': { id: 'dye:#2f6fd6', coins: 100 },
  'face:3': { id: 'face:3', level: 4 }, 'face:4': { id: 'face:4', level: 4 }, 'face:5': { id: 'face:5', coins: 80 },
  'accessory:headband': { id: 'accessory:headband', level: 3 },
  'band:#ffd23f': { id: 'band:#ffd23f', level: 8 }, 'band:#1d4fa0': { id: 'band:#1d4fa0', coins: 30 },
  'band:#ce1126': { id: 'band:#ce1126', coins: 30 }, 'band:#15121c': { id: 'band:#15121c', coins: 30 },
  'theme:pagne': { id: 'theme:pagne', level: 2 }, 'theme:lagune': { id: 'theme:lagune', coins: 100 }, 'theme:or': { id: 'theme:or', coins: 150 },
}

export const THEMES: { id: Theme; label: () => string; colors: [string, string, string] }[] = [
  { id: 'nuit', label: () => bi('Nuit', 'Night'), colors: ['#062a36', '#0b3b2e', ''] },
  { id: 'pagne', label: () => bi('Pagne', 'Wax print'), colors: ['#7a2e0c', '#f77f00', '#009e60'] },
  { id: 'lagune', label: () => bi('Lagune', 'Lagoon'), colors: ['#05203f', '#1d4fa0', '#38c6d9'] },
  { id: 'or', label: () => bi('Or', 'Gold'), colors: ['#3b2a05', '#b8860b', '#ffd23f'] },
]

export const keyOf = (field: keyof Look | 'theme', value: string | number) => `${field}:${value}`
export const lockOf = (field: keyof Look | 'theme', value: string | number): Unlock | undefined => LOCKED[keyOf(field, value)]

/** L'élément est-il disponible pour ce joueur ? */
export function unlocked(career: Career, field: keyof Look | 'theme', value: string | number) {
  const lock = lockOf(field, value)
  if (!lock) return true
  if (career.owned.includes(lock.id)) return true
  return lock.level !== undefined && levelOf(career.xp) >= lock.level
}

/** Achète un élément en POTO COINS ; renvoie faux s'il n'est pas à vendre ou trop cher. */
export function buy(career: Career, field: keyof Look | 'theme', value: string | number) {
  const lock = lockOf(field, value)
  if (!lock?.coins || unlocked(career, field, value) || career.coins < lock.coins) return false
  career.coins -= lock.coins
  career.owned.push(lock.id)
  return true
}

// Boutique en POTO COINS (plan produit, phase 4, première étape) : le catalogue est tout ce qui est verrouillé.
// Prix fixes et affichés, aucun tirage au sort, aucun achat réel, aucun avantage en match.
export interface ShopItem { key: string; field: keyof Look | 'theme'; value: string | number; coins?: number; level?: number }
export type ShopState = 'yours' | 'buy' | 'poor' | 'level'
const ORDER = ['hair', 'dye', 'face', 'accessory', 'band', 'theme']

/** Tous les articles, rangés par catégorie puis du moins cher au plus cher (les niveaux d'abord). */
export function shopItems(): ShopItem[] {
  return Object.values(LOCKED).map(l => {
    const [field, raw] = l.id.split(':')
    return { key: l.id, field: field as ShopItem['field'], value: field === 'face' ? Number(raw) : raw, coins: l.coins, level: l.level }
  }).sort((a, b) => ORDER.indexOf(a.field) - ORDER.indexOf(b.field) || (a.level ?? 0) - (b.level ?? 0) || (a.coins ?? 0) - (b.coins ?? 0))
}

/** Où en est ce joueur avec cet article : à lui, achetable, trop cher pour l'instant, ou réservé à un niveau. */
export function shopState(career: Career, item: ShopItem): ShopState {
  if (unlocked(career, item.field, item.value)) return 'yours'
  if (item.coins === undefined) return 'level'
  return career.coins >= item.coins ? 'buy' : 'poor'
}

/** Porte l'article (il doit être à toi) : coiffure, couleur, visage, accessoire, bandeau ou thème de carte. */
export function wear(career: Career, item: ShopItem) {
  if (!unlocked(career, item.field, item.value)) return false
  if (item.field === 'theme') career.profile.theme = item.value as Theme
  else career.profile.look = { ...career.profile.look, [item.field]: item.value }
  return true
}

/** L'article est-il porté en ce moment ? */
export function worn(career: Career, item: ShopItem) {
  return item.field === 'theme' ? career.profile.theme === item.value : career.profile.look[item.field as keyof Look] === item.value
}

/** Éléments débloqués en passant du niveau `before` au niveau `after`. */
export const levelUnlocks = (before: number, after: number) =>
  Object.values(LOCKED).filter(l => l.level !== undefined && l.level > before && l.level <= after)

/** Libellé lisible d'un déblocage, pour l'écran de fin. */
export function unlockLabel(id: string) {
  const [field, value] = id.split(':')
  if (field === 'theme') return bi('Thème de carte ', 'Result image theme ') + (THEMES.find(t => t.id === value)?.label() ?? value)
  if (field === 'hair') return bi('Coiffure ', 'Hairstyle ') + value
  if (field === 'face') return bi('Visage ', 'Face ') + value
  if (field === 'accessory') return bi('Bandeau', 'Headband')
  if (field === 'dye') return bi('Couleur de cheveux', 'Hair colour')
  return bi('Couleur de bandeau', 'Headband colour')
}
