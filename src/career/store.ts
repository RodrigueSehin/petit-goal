// Profil et progression du joueur gardés dans le navigateur (plan produit, phase 1) : pseudo,
// numéro, quartier, avatar, XP, POTO COINS, historique des 50 derniers matchs et défis en cours.
import type { Look } from '../squads.ts'
import { levelUnlocks, type Theme } from './unlocks.ts'
import { keepEarned, validAward, type Award, type Jersey } from './rewards.ts'
import { DAILY_MATCH_XP, challengeText, dailyChallenges, levelOf, weekOf, weeklyChallenge, xpFor, type Challenge, type MatchSummary } from './progress.ts'

const KEY = 'pg.career.v1'
export const QUARTIERS = ['Yopougon', 'Cocody', 'Abobo', 'Adjamé', 'Treichville', 'Koumassi', 'Marcory', 'Port-Bouët', 'Bingerville'] as const
export type Quartier = typeof QUARTIERS[number]

export interface Profile {
  pseudo: string; number: number; quartier: Quartier; look: Look; theme: Theme
  /** Récompenses de titres (phase 3) : couronne de roi et maillot de l'avatar. */
  crown: boolean; jersey: Jersey
}
export interface HistoryEntry extends MatchSummary { xp: number }
export interface Totals { matches: number; wins: number; draws: number; losses: number; goals: number; assists: number; combos: number; cleanSheets: number }
export interface Career {
  v: 1
  profile: Profile
  xp: number
  coins: number
  /** Éléments cosmétiques achetés en POTO COINS. */
  owned: string[]
  /** Titres gagnés en ligne (roi du quartier, champion, podium du week-end), gardés pour toujours. */
  awards: Award[]
  totals: Totals
  history: HistoryEntry[]
  /** Par jour : XP de match comptée, avancée et défis réclamés. */
  days: Record<string, { xp: number; progress: Record<string, number>; done: string[] }>
  weeks: Record<string, { progress: Record<string, number>; done: string[] }>
}

export interface Reward {
  xp: number
  parts: [string, number][]
  capped: boolean
  coins: number
  before: number
  after: number
  completed: { label: string; xp: number; coins: number }[]
  /** Éléments débloqués par le passage de niveau. */
  unlocks: string[]
}

const fresh = (): Career => ({
  v: 1, profile: { pseudo: '', number: 10, quartier: 'Yopougon', look: {}, theme: 'nuit', crown: false, jersey: 'quartier' }, xp: 0, coins: 0, owned: [], awards: [],
  totals: { matches: 0, wins: 0, draws: 0, losses: 0, goals: 0, assists: 0, combos: 0, cleanSheets: 0 },
  history: [], days: {}, weeks: {},
})

/** Pseudo : lettres, chiffres, espaces, tirets et points, 16 caractères au plus. */
export const cleanPseudo = (text: string) => text.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16)

/** Remet en forme des données lues (stockage ou sauvegarde importée) : rien d'invalide n'entre. `null` si ce n'est pas une carrière. */
export function sanitizeCareer(data: any): Career | null {
  try {
    if (!data || typeof data !== 'object' || data.v !== 1) return null
    const base = fresh()
    const profile = { ...base.profile, ...data.profile }
    profile.pseudo = cleanPseudo(String(profile.pseudo ?? ''))
    profile.number = Number.isInteger(profile.number) && profile.number >= 1 && profile.number <= 99 ? profile.number : 10
    if (!QUARTIERS.includes(profile.quartier)) profile.quartier = base.profile.quartier
    if (!['nuit', 'pagne', 'lagune', 'or'].includes(profile.theme)) profile.theme = 'nuit'
    const awards = Array.isArray(data.awards) ? data.awards.filter(validAward) : []
    profile.crown = profile.crown === true
    keepEarned(profile, awards)
    return { ...base, ...data, profile, awards, totals: { ...base.totals, ...data.totals },
      history: Array.isArray(data.history) ? data.history.slice(0, 50) : [], owned: Array.isArray(data.owned) ? data.owned.filter((x: unknown) => typeof x === 'string') : [], xp: Math.max(0, Number(data.xp) || 0), coins: Math.max(0, Number(data.coins) || 0) }
  } catch { return null }
}

export function loadCareer(store: Pick<Storage, 'getItem'> = localStorage): Career {
  try { return sanitizeCareer(JSON.parse(store.getItem(KEY) ?? 'null')) ?? fresh() } catch { return fresh() }
}

const MARK = 'PP1:'

/** Sauvegarde du profil : un texte à garder ou à coller sur un autre appareil. La clé secrète du profil en ligne n'en fait pas partie. */
export function exportCareer(career: Career): string {
  let bin = ''
  for (const b of new TextEncoder().encode(JSON.stringify(career))) bin += String.fromCharCode(b)
  return MARK + btoa(bin)
}

/** Relit une sauvegarde : `null` si le texte est abîmé ou n'est pas une sauvegarde Petit Poto. */
export function importCareer(text: string): Career | null {
  try {
    const t = text.replace(/\s+/g, '')
    if (!t.startsWith(MARK)) return null
    const bin = atob(t.slice(MARK.length))
    return sanitizeCareer(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)))))
  } catch { return null }
}

export function saveCareer(career: Career, store: Pick<Storage, 'setItem'> = localStorage) {
  try { store.setItem(KEY, JSON.stringify(career)); return true } catch { return false }
}

function advance(list: readonly Challenge[], slot: { progress: Record<string, number>; done: string[] }, s: MatchSummary, out: Reward['completed']) {
  for (const c of list) {
    if (slot.done.includes(c.id)) continue
    slot.progress[c.id] = Math.min(c.goal, (slot.progress[c.id] ?? 0) + c.step(s))
    if (slot.progress[c.id] >= c.goal) {
      slot.done.push(c.id)
      out.push({ label: challengeText(c), xp: c.xp, coins: c.coins })
    }
  }
}

/** Ajoute un match terminé : XP (plafonnée par jour), totaux, historique, défis. */
export function recordMatch(career: Career, s: MatchSummary): Reward {
  const before = levelOf(career.xp)
  const { total, parts } = xpFor(s)
  const day = career.days[s.day] ??= { xp: 0, progress: {}, done: [] }
  const week = career.weeks[weekOf(s.day)] ??= { progress: {}, done: [] }
  const xp = Math.max(0, Math.min(total, DAILY_MATCH_XP - day.xp))
  day.xp += xp
  const completed: Reward['completed'] = []
  advance(dailyChallenges(s.day), day, s, completed)
  advance([weeklyChallenge(s.day)], week, s, completed)
  const bonus = completed.reduce((n, c) => n + c.xp, 0)
  const coins = Math.floor(xp / 10) + completed.reduce((n, c) => n + c.coins, 0)
  career.xp += xp + bonus
  career.coins += coins
  const t = career.totals
  t.matches++
  if (s.result === 'win') t.wins++; else if (s.result === 'draw') t.draws++; else t.losses++
  t.goals += s.goals; t.assists += s.assists; t.combos += s.combos
  if (!s.conceded) t.cleanSheets++
  career.history.unshift({ ...s, xp: xp + bonus })
  career.history.length = Math.min(career.history.length, 50)
  // On ne garde que les deux dernières semaines de défis.
  for (const d of Object.keys(career.days).sort().slice(0, -14)) delete career.days[d]
  for (const w of Object.keys(career.weeks).sort().slice(0, -3)) delete career.weeks[w]
  const after = levelOf(career.xp)
  return { xp: xp + bonus, parts, capped: xp < total, coins, before, after, completed, unlocks: levelUnlocks(before, after).map(u => u.id) }
}

/** Défis du jour et de la semaine avec leur avancée. */
export function challengesOf(career: Career, day: string) {
  const d = career.days[day], w = career.weeks[weekOf(day)]
  const row = (c: Challenge, slot?: { progress: Record<string, number>; done: string[] }) =>
    ({ id: c.id, label: challengeText(c), goal: c.goal, value: slot?.progress[c.id] ?? 0, done: !!slot?.done.includes(c.id), xp: c.xp, coins: c.coins })
  return { daily: dailyChallenges(day).map(c => row(c, d)), weekly: row(weeklyChallenge(day), w) }
}
