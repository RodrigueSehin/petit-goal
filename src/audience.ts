// Mesure d'audience anonyme (plan produit, phase 0), envoyée seulement depuis le site de production.
// (src/metrics.ts, lui, mesure les performances de la scène.)
// Aucun identifiant : le navigateur garde son premier jour de visite et le dernier jour compté,
// pour que le serveur puisse calculer le retour à J1, J7 et J30 par des totaux (server/metrics.mjs).
import { SITE_URL } from './site.ts'

export type MetricMode = 'timed' | 'mini' | 'maracana' | 'cup' | 'worldcup' | 'duo' | 'training'
export type Metric =
  | { name: 'visit'; cohort: string; age: number }
  | { name: 'start' | 'left'; mode: MetricMode }
  | { name: 'end'; mode: MetricMode; result: 'win' | 'draw' | 'loss' }
  | { name: 'share' | 'invite' | 'online' | 'buy' }

let enabled = false

export function enableMetrics(production: boolean, origin: string, portable: boolean) {
  enabled = production && !portable && origin === new URL(SITE_URL).origin
}

/** Vrai sur le site de production : la mesure et le compteur de joueurs en ligne y tournent. */
export const metricsEnabled = () => enabled

export function measure(event: Metric) {
  if (!enabled) return
  const body = JSON.stringify(event)
  try {
    if (navigator.sendBeacon?.('/api/metrics', new Blob([body], { type: 'text/plain' }))) return
    void fetch('/api/metrics', { method: 'POST', body, keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain' } }).catch(() => {})
  } catch { /* la mesure ne doit jamais gêner le jeu */ }
}

const FIRST = 'pg.metrics.first', LAST = 'pg.metrics.last'

/** Visite du jour : une seule par navigateur et par jour, avec l'âge en jours depuis la première. */
export function visitOf(store: Pick<Storage, 'getItem' | 'setItem'>, now = new Date()): Metric | null {
  const today = now.toISOString().slice(0, 10)
  try {
    if (store.getItem(LAST) === today) return null
    const first = /^\d{4}-\d{2}-\d{2}$/.test(store.getItem(FIRST) ?? '') ? store.getItem(FIRST)! : today
    store.setItem(FIRST, first)
    store.setItem(LAST, today)
    const age = Math.round((Date.parse(today) - Date.parse(first)) / 86400000)
    return age >= 0 && age <= 400 ? { name: 'visit', cohort: first, age } : null
  } catch { return null }
}

export function measureVisit() {
  if (!enabled) return
  const event = visitOf(localStorage)
  if (event) measure(event)
}
