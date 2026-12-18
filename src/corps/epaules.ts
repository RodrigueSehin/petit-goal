import type {Corps,Contexte} from './index.ts'

// Épaules : clavicules automatiques, répartition de la torsion du bras et de
// l'avant-bras, formes correctives du deltoïde et de l'aisselle.
// Point d'extension du chantier « corps ». À l'étape du squelette, tout est
// au repos : le rendu est celui d'avant, à la ligne d'épaules près.

/** État propre à ce fichier, un par personnage. */
export const memoire=()=>({})

/** Avant l'écriture des os. Régler ici `c.pose.clavicules[k]` (rotation
 * locale de `Clavicle`, identité au repos) et `c.pose.torsion` (0 : toute la
 * torsion reste dans `Arm` et `Forearm` comme avant la 0.10 ; 1 : elle est
 * répartie sur `ArmTwist`, `ForearmTwist1/2` et `Hand`, et retirée de
 * `Sleeve` et `Cuff`). La pose écrite par le jeu se lit dans `c.pose.ecrit`. */
export function poser(_c:Corps,_ctx:Contexte){}

/** Après l'écriture des os, transformations monde à jour : formes
 * correctives, retouches qui dépendent de la pose finale. */
export function finir(_c:Corps,_ctx:Contexte){}
