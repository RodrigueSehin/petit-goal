// Noms des joueurs des clubs de la Coupe TCHIN-TCHIN modifiés par le joueur, gardés dans le
// navigateur. Les gestes spéciaux restent attachés au joueur (voir src/specials/catalog.ts).
import { squads, refreshSquads } from './squads.ts'

const KEY = 'pg.names.v1'
const original = new Map(squads.map(team => [team.id, team.players.map(p => p.name)]))
export const MAX_NAME = 16

/** Lettres (accents compris), espaces, apostrophes, points et traits d'union ; 16 caractères au plus. */
export const cleanName = (name: string) => name.normalize('NFC').replace(/[^\p{L}\p{M}' .-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME)
export const originalNames = (team: number) => original.get(team)?.slice() ?? []

function load(): Record<string, string[]> {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return data && typeof data === 'object' ? data : {}
  } catch { return {} }
}

/** Applique les noms enregistrés (à appeler une fois au démarrage). */
export function applyNames() {
  const saved = load()
  for (const team of squads) {
    const names = saved[team.id]
    team.players.forEach((p, i) => {
      const name = Array.isArray(names) && typeof names[i] === 'string' ? cleanName(names[i]) : ''
      p.name = name || original.get(team.id)![i]
    })
  }
  refreshSquads()
}

/** Enregistre les noms d'un club ; un nom vide reprend le nom d'origine. */
export function saveNames(team: number, names: string[]) {
  const saved = load(), base = original.get(team)
  if (!base) return
  const clean = base.map((name, i) => cleanName(names[i] ?? '') || name)
  if (clean.every((name, i) => name === base[i])) delete saved[team]
  else saved[team] = clean
  try { localStorage.setItem(KEY, JSON.stringify(saved)) } catch { /* stockage indisponible */ }
  applyNames()
}
