// Progression du joueur (plan produit, phase 1) : XP gagnée par match, niveaux, défis du jour et
// de la semaine. Module pur : il calcule, sans stockage ni écran (voir store.ts et home.ts).
import { bi } from '../i18n.ts'
import type { MetricMode } from '../audience.ts'

export interface MatchSummary {
  mode: MetricMode
  result: 'win' | 'draw' | 'loss'
  /** Buts marqués et encaissés par l'équipe du joueur (hors tirs au but). */
  goals: number
  conceded: number
  assists: number
  combos: number
  /** Jour local du match, AAAA-MM-JJ. */
  day: string
  /** Équipes, vues du joueur : la sienne puis l'adversaire. */
  teams: [string, string]
  penalties?: [number, number] | null
}

/** XP gagnée sur un match, détaillée. */
export function xpFor(s: MatchSummary): { total: number; parts: [string, number][] } {
  const parts: [string, number][] = [[bi('Match joué', 'Match played'), 20]]
  if (s.result === 'win') parts.push([bi('Victoire', 'Win'), 50])
  else if (s.result === 'draw') parts.push([bi('Match nul', 'Draw'), 20])
  const goals = Math.min(s.goals, 10), assists = Math.min(s.assists, 10), combos = Math.min(s.combos, 5)
  if (goals) parts.push([bi('Buts', 'Goals') + ' × ' + goals, goals * 10])
  if (assists) parts.push([bi('Passes décisives', 'Assists') + ' × ' + assists, assists * 8])
  if (combos) parts.push([bi('Combos', 'Combos') + ' × ' + combos, combos * 5])
  if (!s.conceded) parts.push([bi('Cage inviolée', 'Clean sheet'), 15])
  if (s.mode === 'cup' || s.mode === 'worldcup') parts.push([bi('Match de coupe', 'Cup match'), 15])
  // Face à un ami sur un autre appareil (Wi-Fi, en ligne ou salon privé).
  if (s.mode === 'duo') parts.push([bi('Match contre un ami', 'Match vs a friend'), 15])
  return { total: parts.reduce((n, [, x]) => n + x, 0), parts }
}

/** XP de match comptée au plus par jour : la progression récompense la régularité, pas le jeu sans fin. */
export const DAILY_MATCH_XP = 1200

/** XP totale nécessaire pour atteindre le niveau `level` (le niveau 1 démarre à 0). */
export const xpToReach = (level: number) => 50 * level * (level - 1)
export const levelOf = (xp: number) => Math.max(1, Math.floor((1 + Math.sqrt(1 + Math.max(0, xp) / 12.5)) / 2))
/** Avancée dans le niveau en cours, de 0 à 1. */
export function levelProgress(xp: number) {
  const level = levelOf(xp), from = xpToReach(level), to = xpToReach(level + 1)
  return { level, from, to, ratio: (xp - from) / (to - from) }
}

export interface Challenge {
  id: string
  /** Libellé avec {n} pour l'objectif. */
  label: () => string
  goal: number
  xp: number
  coins: number
  /** Avancée apportée par un match. */
  step: (s: MatchSummary) => number
}

const ch = (id: string, goal: number, xp: number, coins: number, label: () => string, step: Challenge['step']): Challenge =>
  ({ id, goal, xp, coins, label, step })

export const DAILY: readonly Challenge[] = [
  ch('play2', 2, 100, 20, () => bi('Joue {n} matchs', 'Play {n} matches'), () => 1),
  ch('goals5', 5, 150, 30, () => bi('Marque {n} buts', 'Score {n} goals'), s => s.goals),
  ch('win1', 1, 120, 25, () => bi('Gagne un match', 'Win a match'), s => Number(s.result === 'win')),
  ch('assist3', 3, 120, 25, () => bi('Réussis {n} passes décisives', 'Make {n} assists'), s => s.assists),
  ch('combo1', 1, 100, 20, () => bi('Réussis un combo', 'Pull off a combo'), s => Math.min(1, s.combos)),
  ch('clean1', 1, 120, 25, () => bi('Garde ta cage inviolée', 'Keep a clean sheet'), s => Number(!s.conceded)),
  ch('maracana1', 1, 100, 20, () => bi('Joue un match de Maracana', 'Play a Maracana match'), s => Number(s.mode === 'maracana' || s.mode === 'worldcup')),
  ch('cup1', 1, 100, 20, () => bi('Joue un match de coupe', 'Play a cup match'), s => Number(s.mode === 'cup' || s.mode === 'worldcup')),
  ch('bigwin', 1, 150, 30, () => bi('Gagne avec 3 buts d’écart', 'Win by 3 goals'), s => Number(s.result === 'win' && s.goals - s.conceded >= 3)),
]

export const WEEKLY: readonly Challenge[] = [
  ch('w-win5', 5, 500, 100, () => bi('Gagne {n} matchs cette semaine', 'Win {n} matches this week'), s => Number(s.result === 'win')),
  ch('w-goals20', 20, 500, 100, () => bi('Marque {n} buts cette semaine', 'Score {n} goals this week'), s => s.goals),
  ch('w-play10', 10, 400, 80, () => bi('Joue {n} matchs cette semaine', 'Play {n} matches this week'), () => 1),
  ch('w-clean3', 3, 450, 90, () => bi('Garde ta cage inviolée {n} fois', 'Keep {n} clean sheets'), s => Number(!s.conceded)),
]

export const challengeText = (c: Challenge) => c.label().replace('{n}', String(c.goal))

const hash = (text: string) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h }

/** Trois défis du jour, les mêmes pour tous les joueurs ce jour-là (tirés d'après la date). */
export function dailyChallenges(day: string) {
  const pool = DAILY.slice(), picked: Challenge[] = []
  let seed = hash('jour ' + day)
  while (picked.length < 3) {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0
    picked.push(pool.splice(seed % pool.length, 1)[0])
  }
  return picked
}

/** Semaine ISO d'un jour (AAAA-Sss), qui commence le lundi. */
export function weekOf(day: string) {
  const d = new Date(day + 'T12:00:00Z'), dow = (d.getUTCDay() + 6) % 7
  d.setUTCDate(d.getUTCDate() - dow + 3)
  const first = new Date(Date.UTC(d.getUTCFullYear(), 0, 4))
  const week = 1 + Math.round(((d.getTime() - first.getTime()) / 86400000 - 3 + ((first.getUTCDay() + 6) % 7)) / 7)
  return `${d.getUTCFullYear()}-S${String(week).padStart(2, '0')}`
}

export const weeklyChallenge = (day: string) => WEEKLY[hash('semaine ' + weekOf(day)) % WEEKLY.length]

/** Jour local au format AAAA-MM-JJ. */
export const localDay = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
