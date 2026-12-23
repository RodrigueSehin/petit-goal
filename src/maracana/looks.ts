// Apparence des joueurs des équipes nationales choisie par le joueur (teint, visage, coiffure,
// couleur des cheveux, accessoire), gardée dans le navigateur et appliquée aux effectifs.
import { restyle, refreshSquads, type Look, type Member } from '../squads.ts'
import { nationSquads } from './squads.ts'
import { NATIONS } from './nations.ts'

const KEY = 'pg.maracana.looks.v1'
// Copie des joueurs d'origine : une apparence remise à zéro retrouve leurs traits.
const origin = new Map<Member, Member>(nationSquads.flatMap(team => team.players.map(p => [p, { ...p, face: { ...p.face } }] as const)))

type Looks = Record<string, Record<string, Look>>

export function loadLooks(): Looks {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return data && typeof data === 'object' ? data : {}
  } catch { return {} }
}

/** Applique toutes les apparences enregistrées (au démarrage et après chaque modification). */
export function applyLooks() {
  const looks = loadLooks()
  nationSquads.forEach((team, n) => team.players.forEach((p, i) =>
    restyle(p, origin.get(p)!, team.id, i, looks[NATIONS[n].id]?.[i] ?? {})))
  refreshSquads()
}

/** Enregistre l'apparence d'un joueur ; un objet vide rend son apparence d'origine. */
export function saveLook(nation: string, index: number, look: Look) {
  const looks = loadLooks()
  const table = looks[nation] ??= {}
  if (Object.keys(look).length) table[index] = look
  else delete table[index]
  if (!Object.keys(table).length) delete looks[nation]
  try { localStorage.setItem(KEY, JSON.stringify(looks)) } catch { /* stockage indisponible */ }
  applyLooks()
}

export const lookOf = (nation: string, index: number): Look => loadLooks()[nation]?.[index] ?? {}
export const originOf = (p: Member) => origin.get(p) ?? p
