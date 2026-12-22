// Tirage au sort des poules de la Coupe du Monde de Maracana : une nation de chaque chapeau dans
// chacune des six poules. Deux équipes d'une même confédération ne se croisent pas en poule, sauf
// pour l'Europe et l'Afrique (sept et six nations), limitées à deux par poule.
import { FORMAT, NATIONS, type Nation } from './nations.ts'

export type Groups = string[][]

const shuffle = <T>(list: T[], rand: () => number) => {
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const byId = new Map(NATIONS.map(n => [n.id, n]))
export const nationById = (id: string) => byId.get(id)

function balanced(groups: Nation[][]) {
  return groups.every(group => {
    const count = new Map<string, number>()
    for (const n of group) count.set(n.confederation, (count.get(n.confederation) ?? 0) + 1)
    return [...count].every(([c, k]) => k <= (c === 'europe' || c === 'africa' ? 2 : 1))
  })
}

/** Six poules de quatre identifiants de nations, dans l'ordre des chapeaux (1 à 4). */
export function drawGroups(rand: () => number = Math.random): Groups {
  const pots = ([1, 2, 3, 4] as const).map(p => NATIONS.filter(n => n.pot === p))
  let best: Nation[][] = []
  for (let attempt = 0; attempt < 400; attempt++) {
    const drawn = pots.map(pot => shuffle(pot, rand))
    best = Array.from({ length: FORMAT.groups }, (_, g) => drawn.map(pot => pot[g]))
    if (balanced(best)) break
  }
  return best.map(group => group.map(n => n.id))
}

export const groupLetter = (g: number) => 'ABCDEF'[g]

/** Vérifie qu'un tirage enregistré contient bien les 24 nations, une seule fois. */
export function validGroups(groups: unknown): groups is Groups {
  if (!Array.isArray(groups) || groups.length !== FORMAT.groups) return false
  const ids = groups.flat()
  return groups.every(g => Array.isArray(g) && g.length === FORMAT.perGroup) &&
    new Set(ids).size === NATIONS.length && ids.every(id => typeof id === 'string' && byId.has(id))
}

/** Poule de la nation et adversaire de la première journée (1 contre 2, 3 contre 4). */
export function firstMatch(groups: Groups, id: string) {
  const g = groups.findIndex(group => group.includes(id))
  const slot = groups[g].indexOf(id)
  return { group: g, opponent: groups[g][slot ^ 1] }
}
