// Famille « penalties » sur le calque 2D : plus rien. Les repères de
// l'ancien penalty (cercle orange, viseur) n'étaient plus dessinés depuis
// que toute séance crée un `spot` ; tension, impacts et éclats sont en 3D
// dans familles/penalties.ts.
import type { Layer } from './calque.ts'

export function penalties(_l:Layer){}
