import type {Corps,Contexte} from './index.ts'

// Corps du gardien : garde, plongeon, réception, relevé. Point d'extension du
// chantier « gardien », vide à l'étape du squelette. Les décisions de jeu et
// les cibles des mains restent dans src/keeperPose.ts ; ce fichier ne règle
// que le corps qui les exécute (`ctx.etat.gardien`, `ctx.etat.plongeon`).
// Appelé après tronc, épaules et secondaire : il a le dernier mot.

/** État propre à ce fichier, un par personnage. */
export const memoire=()=>({})

/** Avant l'écriture des os : retouche de `c.pose`. */
export function poser(_c:Corps,_ctx:Contexte){}

/** Après l'écriture des os, transformations monde à jour : c'est ici que
 * `atteindre` de ./ik.ts peut reposer une main sur sa cible. */
export function finir(_c:Corps,_ctx:Contexte){}
