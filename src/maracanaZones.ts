// Géométrie des zones du terrain de Maracana : la zone de 6 m (interdite) et la
// ligne de tir de 9 m sont les points à moins de r mètres du segment que forme
// l'ouverture de la cage, comme au handball. Les cages sont à x = ±X.

/** Distance du point (x, z) au segment d'ouverture de la cage située en x = s·X. */
export function mouthDistance(x: number, z: number, s: number, X: number, post: number) {
  return Math.hypot(x - s * X, z - Math.max(-post, Math.min(post, z)))
}

/** Le point est dans la zone de rayon r de la cage en x = s·X (sur le terrain, `tol` de marge à l'intérieur). */
export function inZone(x: number, z: number, s: number, X: number, post: number, r: number, tol = 0.05) {
  return s * x <= X && mouthDistance(x, z, s, X, post) < r - tol
}

/** Ramène un point sorti de la zone de rayon r vers son bord, par le plus court chemin. */
export function outOfZone(x: number, z: number, s: number, X: number, post: number, r: number) {
  if (!inZone(x, z, s, X, post, r, 0)) return { x, z }
  const qz = Math.max(-post, Math.min(post, z))
  let vx = x - s * X, vz = z - qz
  let len = Math.hypot(vx, vz)
  if (len < 1e-3) { vx = -s; vz = 0; len = 1 }
  return { x: s * X + vx / len * r, z: qz + vz / len * r }
}
