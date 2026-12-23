// Profil en ligne (plan produit, phase 2) : le profil local reçoit un identifiant
// sans compte ni e-mail. Le navigateur garde la clé ; la base n'en garde que
// l'empreinte (neon/lib/players.mjs). Seuls les matchs à deux confirmés par les
// deux appareils comptent dans les classements publics.
import { QUARTIERS, type Quartier } from './store.ts'

const KEY = 'pg.online.v1'

export interface Online { id: string; key: string; pseudo: string }
export type Board = 'players' | 'quartiers' | 'kings' | 'hall' | 'cup'
export type Period = 'week' | 'month' | 'all' | 'season' | 'weekend'
export interface BoardRow { pseudo?: string; quartier: number | null; players?: number; played: number; wins: number; draws: number; losses: number; goals_for: number; points: number }
/** ROI DU QUARTIER : premier de son quartier sur le mois ; eligible après cinq matchs. */
export interface KingRow { quartier: number; pseudo: string; points: number; played: number; wins: number; eligible?: boolean; month?: string }
export interface ChampionRow { season: string; pseudo: string; quartier: number | null; points: number; played: number }
/** Réponse du classement : rows (joueurs, quartiers, rois) ou kings et champions (Hall of Fame). */
export interface WeekendRow { weekend: string; pseudo: string; quartier: number | null; points: number; played: number }
/** Coupe d'Abidjan : une confrontation entre deux quartiers, jouée sur les points de la semaine. */
export interface CupTeam { seed: number; quartier: number; points?: number; played?: number; diff?: number }
export interface CupTie { a: CupTeam | null; b: CupTeam | null; winner: number | null; provisional: boolean }
export interface CupRound { id: 'playoff' | 'quarters' | 'semis' | 'final'; since: string; until: string; status: 'done' | 'live' | 'soon'; ties: CupTie[] }
export interface CupPast { month: string; champion: number; final: { quartier: number; points: number }[] }
export interface BoardData {
  seeds?: number[]; rounds?: CupRound[]; champion?: number | null; cups?: CupPast[]
  id?: string | null; since?: string; until?: string | null; eligible?: number; rows?: (BoardRow & KingRow)[]; kings?: KingRow[]; champions?: ChampionRow[]; weekends?: WeekendRow[] }
export interface Window { id: string; played: number; points: number }
export interface Me { pseudo: string; quartier: number | null; played: number; wins: number; season: Window; previous: Window; weekend: Window; awards?: unknown[] }
/** Réponse d'une route : statut HTTP, ou 0 quand le réseau ou le service manque. */
export type Reply<T> = { status: number; body?: T }

export function loadOnline(): Online | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return v && typeof v.id === 'string' && typeof v.key === 'string' && typeof v.pseudo === 'string' ? v : null
  } catch { return null }
}
function saveOnline(v: Online | null) {
  try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY) } catch { /* stockage plein ou interdit */ }
}

export const quartierIndex = (q: Quartier) => QUARTIERS.indexOf(q)

async function call<T>(path: string, body?: object): Promise<Reply<T>> {
  try {
    const res = await fetch(path, body ? {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
    } : { signal: AbortSignal.timeout(8000) })
    const text = await res.text()
    let parsed: T | undefined
    try { parsed = text ? JSON.parse(text) as T : undefined } catch { parsed = undefined }
    return { status: res.status, body: parsed }
  } catch { return { status: 0 } }
}

/** Met le profil local en ligne. 409 : pseudo déjà pris, 400 : pseudo refusé. */
export async function goOnline(pseudo: string, quartier: Quartier) {
  const r = await call<Online>('/api/players', { action: 'create', pseudo, quartier: quartierIndex(quartier) })
  if (r.status === 201 && r.body) saveOnline({ id: r.body.id, key: r.body.key, pseudo: r.body.pseudo })
  return r.status
}

export async function renameOnline(pseudo: string) {
  const me = loadOnline()
  if (!me || me.pseudo === pseudo) return 200
  const r = await call('/api/players', { action: 'rename', id: me.id, key: me.key, pseudo })
  if (r.status === 200) saveOnline({ ...me, pseudo })
  return r.status
}

export async function moveQuartier(quartier: Quartier) {
  const me = loadOnline()
  if (!me) return 200
  return (await call('/api/players', { action: 'quartier', id: me.id, key: me.key, quartier: quartierIndex(quartier) })).status
}

/** Code à huit caractères, valable dix minutes, pour récupérer le profil ailleurs. */
export async function transferCode() {
  const me = loadOnline()
  if (!me) return { status: 403 }
  return call<{ code: string; seconds: number }>('/api/players', { action: 'transfer', id: me.id, key: me.key })
}

/** Récupère un profil avec son code ; l'appareil d'origine est déconnecté. */
export async function claimProfile(code: string) {
  const r = await call<Online & { quartier: number | null }>('/api/players', { action: 'claim', code: code.trim().toUpperCase() })
  if (r.status === 200 && r.body) saveOnline({ id: r.body.id, key: r.body.key, pseudo: r.body.pseudo })
  return { status: r.status, pseudo: r.body?.pseudo, quartier: r.body?.quartier != null ? QUARTIERS[r.body.quartier] : undefined }
}

export function leaveOnline() { saveOnline(null) }

export interface Ranked { session: string; round: number; side: 0 | 1; rule: number; ground: number; clubs: [number, number] }

/** Envoie le résultat d'un match à deux, vu par cet appareil. */
export async function reportMatch(t: Ranked, score: [number, number], pens: [number, number] | null, seconds: number) {
  const me = loadOnline()
  const result = { rule: t.rule, ground: t.ground, clubs: t.clubs, score, pens, seconds: Math.max(0, Math.min(540, Math.round(seconds))) }
  return (await call<{ status: string }>('/api/matches', {
    action: 'report', session: t.session, round: t.round, side: t.side, result, ...(me ? { player: { id: me.id, key: me.key } } : {}),
  })).body?.status
}

export function fetchBoard(board: Board, period: Period) {
  return call<BoardData>(board === 'kings' || board === 'hall' || board === 'cup' ? `/api/leaderboard?board=${board}` : `/api/leaderboard?board=${board}&period=${period}`)
}

/** Bilan en ligne du joueur : saison en cours, précédente et week-end (pour sa division). */
export async function fetchMe() {
  const me = loadOnline()
  if (!me) return { status: 403 } as Reply<Me>
  return call<Me>('/api/players', { action: 'me', id: me.id, key: me.key })
}
