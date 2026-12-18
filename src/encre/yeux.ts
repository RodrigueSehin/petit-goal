// Yeux : ombre du creux de l'orbite, reflet qui suit la lumière.
// Point d'insertion du chantier « visage et yeux » dans le shader d'encre
// (src/ink.ts). Vide à l'étape du squelette : tant que les quatre champs
// sont vides, le shader compilé est le même qu'avant, au caractère près.
//
// Variables disponibles dans `lumiere` et `couleur` (voir combineColor) :
// n (normale monde), v (vers la caméra), facing, light, albedo, et `band`
// (ton de 0 à 1,3 que le dessin seuille en ombre, lumière et rehaut).
// `couleur` dispose en plus de fill, bright, value et de `color`.
// Préfixer chaque nom déclaré par « yeux » pour éviter les collisions.
export const yeux={
 /** Uniformes, varyings et fonctions GLSL, avant combineColor. */
 declarations:``,
 /** Dans combineColor, après le calcul de `band` et avant ses seuils : peut modifier `band`. */
 lumiere:``,
 /** Dans combineColor, avant le trait de silhouette et le retour : peut modifier `color`. */
 couleur:``,
 /** Autres morceaux de shader PlayCanvas à remplacer (nom → GLSL), posés sur chaque matériau des personnages. */
 morceaux:{} as Record<string,string>
}
