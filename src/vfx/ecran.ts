// Effets qui appartiennent à l'écran et non au terrain : bandeaux,
// éclairs d'interface, jauge. Seul module de la famille « interface »
// qui touche au DOM ; le reste du système reste pur.
import type { CameraComponent } from 'playcanvas'
import type { Ctx } from './catalogue.ts'

export function createEcran(){
  return {
    /** Appelé à chaque image de match, après le moteur. */
    frame(_ctx:Ctx,_camera:CameraComponent,_shown:boolean){},
    /** Image sans match (menu, galerie) : rien de l'écran d'effets ne doit rester. */
    hide(){},
    /** Banc de tournage : masque tout pour la mesure de couverture. */
    visible(_on:boolean){}
  }
}
