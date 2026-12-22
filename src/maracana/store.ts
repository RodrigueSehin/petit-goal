// Préférences de la Coupe du Monde de Maracana gardées dans le navigateur : nation, niveau,
// maillot et tirage des poules. Chaque écran n'écrit que ses champs.
import { NATIONS } from './nations.ts'
import { validGroups, type Groups } from './draw.ts'

const KEY = 'pg.maracana.v1'
export type Level = 0 | 1 | 2
export interface MaracanaPrefs { nation: string; level: Level; kit: 0 | 1; groups: Groups | null }

export function loadPrefs(): MaracanaPrefs {
  let data: Record<string, unknown> = {}
  try { data = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {} } catch { /* données illisibles */ }
  const nation = NATIONS.some(n => n.id === data.nation) ? data.nation as string : NATIONS[0].id
  const level = ([0, 1, 2] as unknown[]).includes(data.level) ? data.level as Level : 1
  return { nation, level, kit: data.kit === 1 ? 1 : 0, groups: validGroups(data.groups) ? data.groups : null }
}

export function savePrefs(change: Partial<MaracanaPrefs>) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...loadPrefs(), ...change })) } catch { /* stockage indisponible */ }
}
