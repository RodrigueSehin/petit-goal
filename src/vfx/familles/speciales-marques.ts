// Les 44 marques des spéciales dans l'atlas des effets : une petite case
// par signature, peinte depuis les tracés de specials/mark.ts. La marque
// est le troisième canal de reconnaissance d'une spéciale, avec le motif
// de son sillage et son rythme : elle doit se lire sans la couleur.
import { glyph,ENCRE,FOND,CLAIR } from '../atlas.ts'
import { catalog } from '../../specials/catalog.ts'
import { trace,BOX } from '../../specials/mark.ts'

/** Case de la marque, dans l'ordre du catalogue. */
export const MARQUES=new Int32Array(catalog.length)
for(let i=0;i<catalog.length;i++){
  const id=catalog[i].id
  MARQUES[i]=glyph('speciale-'+id,c=>{
    // Path2D n'existe que dans le navigateur : la peinture n'a lieu que là.
    const path=new Path2D(trace(id))
    c.scale(.9/BOX,.9/BOX)
    c.lineJoin=c.lineCap='round'
    c.strokeStyle=ENCRE;c.lineWidth=4.6;c.stroke(path)
    c.strokeStyle=FOND;c.lineWidth=2.5;c.stroke(path)
    c.strokeStyle=CLAIR;c.lineWidth=.7;c.stroke(path)
  })
}
