import type {Corps,Contexte} from './index.ts'

// Mouvement secondaire : retard de l'avant-bras et de la main sur l'épaule,
// respiration. Point d'extension du chantier « corps », vide à l'étape du
// squelette. Ressort critique : `Spring` de ./rotations.ts.

/** État propre à ce fichier, un par personnage. */
export const memoire=()=>({})

/** Avant l'écriture des os : retouche de `c.pose` (par exemple
 * `c.pose.ecrit.bras[k].avant.q` pour retarder l'avant-bras). */
export function poser(_c:Corps,_ctx:Contexte){}

/** Après l'écriture des os, transformations monde à jour. */
export function finir(_c:Corps,_ctx:Contexte){}
