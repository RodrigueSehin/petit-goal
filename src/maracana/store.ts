// Préférences de la Coupe du Monde de Maracana gardées dans le navigateur : nation, niveau,
// maillot, tirage des poules et paramètres des matchs. Chaque écran n'écrit que ses champs.
import { NATIONS } from './nations.ts'
import { validGroups, type Groups } from './draw.ts'

const KEY = 'pg.maracana.v1'
export type Level = 0 | 1 | 2
export type Light = 'day' | 'afternoon' | 'dusk'
export type Weather = 'auto' | 'dry' | 'rain'
export type Season = 'dry' | 'wet'
/** Minutes par mi-temps proposées ; 10 est la durée officielle. */
export const HALVES = [1, 2, 3, 5, 10] as const
export interface MaracanaPrefs {
  nation: string; level: Level; kit: 0 | 1; groups: Groups | null
  /** Minutes par mi-temps. */ half: typeof HALVES[number]
  light: Light; weather: Weather; season: Season
}

export function loadPrefs(): MaracanaPrefs {
  let data: Record<string, unknown> = {}
  try { data = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {} } catch { /* données illisibles */ }
  const nation = NATIONS.some(n => n.id === data.nation) ? data.nation as string : NATIONS[0].id
  const level = ([0, 1, 2] as unknown[]).includes(data.level) ? data.level as Level : 1
  const pick = <T>(value: unknown, options: readonly T[], fallback: T) => options.includes(value as T) ? value as T : fallback
  return {
    nation, level, kit: data.kit === 1 ? 1 : 0, groups: validGroups(data.groups) ? data.groups : null,
    half: pick(data.half, HALVES, 2), light: pick(data.light, ['day', 'afternoon', 'dusk'] as const, 'dusk'),
    weather: pick(data.weather, ['auto', 'dry', 'rain'] as const, 'auto'), season: pick(data.season, ['dry', 'wet'] as const, 'dry'),
  }
}

export function savePrefs(change: Partial<MaracanaPrefs>) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...loadPrefs(), ...change })) } catch { /* stockage indisponible */ }
}
