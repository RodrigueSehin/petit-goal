// Famille « spéciales » sur le calque 2D : plus rien. Marque, anneaux de
// charge, traînée et visée de la Lucarne appartiennent au terrain : ils
// sont dessinés en 3D, avec la profondeur, par
// src/vfx/familles/speciales.ts. La visée de la Lucarne n'est pas une
// consigne d'écran : c'est un point de la cage, que le montant doit
// pouvoir cacher. Le calque garde seulement l'interface attendue par
// effects.ts.
import type { Layer } from './calque.ts'

export function createSpeciales(){
  return {
    reset(){},
    draw(_l:Layer){}
  }
}
