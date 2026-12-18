import type {Corps,Contexte} from './index.ts'

// Tronc : bassin, contre-rotation du buste et du bassin, répartition de la
// rotation le long de la colonne, du cou et de la tête, stabilisation du regard.
// Point d'extension du chantier « corps ». À l'étape du squelette, le bassin
// est au repos et la couche a déjà rempli `c.pose` avec le comportement
// d'avant la 0.10 : `colonne` et `cou` suivent la tête (src/neck.ts), `buste`
// est la piste de locomotion quand `ctx.libre`, l'identité sinon.

/** État propre à ce fichier, un par personnage. */
export const memoire=()=>({})

/** Avant l'écriture des os. Régler ici `c.pose.bassin` (position et rotation
 * locales de `Pelvis`), `c.pose.colonne` et `c.pose.buste` (rotations locales
 * de `Spine` et `Chest`), `c.pose.cou` (rotation de `Neck` dans le repère de
 * `Body`), et `c.pose.suivi` : à 0, la tête et les bras gardent la pose monde
 * écrite par le jeu quoi que fasse le buste ; à 1, ils sont portés par lui. */
export function poser(_c:Corps,_ctx:Contexte){}

/** Après l'écriture des os, transformations monde à jour. */
export function finir(_c:Corps,_ctx:Contexte){}
