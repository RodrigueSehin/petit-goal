// Joueurs en ligne (plan produit, phase 2) : un signal par minute vers
// /api/presence tant que l'onglet est visible, et le compteur de l'accueil.
// L'identifiant de l'onglet est tiré au hasard et ne quitte pas cet onglet
// (sessionStorage) ; le serveur n'en garde que l'empreinte, 75 s.
import { bi } from './i18n.ts'

export type Place = 'menu' | 'match'
const EVERY = 60_000

let visitor = ''
let place: Place = 'menu'
let timer = 0
let shown: HTMLElement | null = null
let last: { online: number, playing: number } | null = null

function tabId() {
  try {
    const saved = sessionStorage.getItem('pg.tab')
    if (saved && /^[0-9a-f]{32}$/.test(saved)) return saved
    const id = crypto.randomUUID().replace(/-/g, '')
    sessionStorage.setItem('pg.tab', id)
    return id
  } catch { return crypto.randomUUID().replace(/-/g, '') }
}

/** Texte du compteur : rien sous deux joueurs, pour ne pas afficher un site vide. */
export function presenceText(online: number, playing: number) {
  if (online < 2) return ''
  return bi(`${online} joueurs en ligne`, `${online} players online`) + (playing ? bi(` · ${playing} en match`, ` · ${playing} playing`) : '')
}

function render() {
  if (!shown) return
  const text = last ? presenceText(last.online, last.playing) : ''
  shown.hidden = !text
  shown.querySelector('span')!.textContent = text
}

async function ping() {
  clearTimeout(timer)
  if (document.hidden) return
  timer = window.setTimeout(ping, EVERY)
  try {
    const res = await fetch('/api/presence', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', cache: 'no-store',
      body: JSON.stringify({ action: 'ping', visitor, place }), signal: AbortSignal.timeout(6000),
    })
    if (res.status !== 200) { last = null; return render() }
    const body = await res.json() as { online?: unknown, playing?: unknown }
    last = Number.isInteger(body.online) && Number.isInteger(body.playing) ? { online: body.online as number, playing: body.playing as number } : null
  } catch { last = null }
  render()
}

/** Démarre les signaux (site de production seulement) et place le compteur après `host`. */
export function startPresence(enabled: boolean, host: Element | null) {
  if (!enabled) return
  visitor = tabId()
  shown = document.createElement('p')
  shown.id = 'onlineCount'
  shown.hidden = true
  shown.innerHTML = '<i aria-hidden="true"></i><span></span>'
  shown.setAttribute('role', 'status')
  host?.after(shown)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void ping() })
  window.addEventListener('pagehide', () => {
    try { navigator.sendBeacon?.('/api/presence', new Blob([JSON.stringify({ action: 'leave', visitor })], { type: 'text/plain' })) } catch { /* rien */ }
  })
  void ping()
}

/** Accueil ou match : envoyé tout de suite quand ça change. */
export function setPlace(next: Place) {
  if (place === next || !visitor) return
  place = next
  void ping()
}

export function refreshPresenceText() { render() }
