// Qui entre et où il se place pour la remise du trophée (scène 3D de cup/ceremony.ts), pour les deux coupes :
//  - Coupe TCHIN-TCHIN : le capitaine (corps 0) et deux coéquipiers, avec ou sans gardien (corps 6) ;
//  - Coupe du Monde de Maracana : le capitaine et ses cinq coéquipiers, d'un côté ou de l'autre du match
//    (corps 0 à 5 ou 6 à 11).
// Pur (sans PlayCanvas) : testé dans tests/trophy.test.mjs.
export type TrophyKind = 'tchin' | 'maracana'
export type PodiumKind = 'cup' | 'mini' | 'world'

/** Un coéquipier court de (x + dx, z + dz) jusqu'à (x, z) en `end` secondes. `slot` règle ses gestes. */
export interface Path { id: number; slot: number; x: number; z: number; dx: number; dz: number; end: number }
/** Cadrage de la caméra : largeur à couvrir (m, divisée par le format de l'écran), minimum, décalage latéral. */
export interface View { span: number; min: number; shift: number }
export interface Lineup { captain: number; paths: Path[]; view: View; trophy: TrophyKind }

const path = (id: number, slot: number, x: number, z: number, dx: number, dz: number, end: number): Path => ({ id, slot, x, z, dx, dz, end })

// La Coupe TCHIN-TCHIN : trois coureurs (le gardien porte le corps 6). Les gestes dépendent du corps (slot = id).
// Les trois coureurs restent à bonne distance des bras du capitaine, que la prise sur le large socle écarte.
const cup = [path(1, 1, -1.25, -.29, -1.34, -4.45, 1.73), path(6, 6, 1.25, -.405, .79, -4.64, 1.89), path(2, 2, 2.3, -.55, 1.92, -5.3, 2.12)]
// À trois, le joueur de droite emprunte le trajet intérieur. Il reste à la même distance du capitaine que le
// partenaire de gauche.
const mini = [cup[0], path(2, 2, 1.25, -.405, .79, -4.64, 1.89)]
// À six : deux de chaque côté du capitaine, le dernier plus loin sur la droite, comme à la Coupe TCHIN-TCHIN.
const world = [
  [1, 1, -1.25, -.29, -1.34, -4.45, 1.73], [2, 2, 1.25, -.405, .79, -4.64, 1.89], [3, 3, -2.5, -.52, -2.3, -5.0, 2.02],
  [4, 4, 2.5, -.55, 2.0, -5.3, 2.12], [5, 5, 3.75, -.85, 2.6, -5.8, 2.3],
] as const

/** `side` : camp de la nation victorieuse à la Maracana (0 : corps 0 à 5 ; 1 : corps 6 à 11). */
export function lineup(kind: PodiumKind, side = 0): Lineup {
  if (kind === 'world') {
    const base = side * 6
    return { captain: base, trophy: 'maracana', view: { span: 3.9, min: 3.0, shift: .62 },
      paths: world.map(([i, slot, x, z, dx, dz, end]) => path(base + i, slot, x, z, dx, dz, end)) }
  }
  return kind === 'mini'
    ? { captain: 0, trophy: 'tchin', view: { span: 1.82, min: 1.90, shift: 0 }, paths: mini }
    : { captain: 0, trophy: 'tchin', view: { span: 2.5, min: 1.90, shift: .5 }, paths: cup }
}
