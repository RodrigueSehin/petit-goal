// Atlas des formes d'effets, peint une fois au chargement sur un canvas
// 2D : il n'ajoute aucun fichier au jeu. Les canaux ne sont pas des
// couleurs mais des masques, que le matériau combine avec la teinte :
//   rouge = intérieur (0 sur le trait d'encre), vert = rehaut clair,
//   bleu = ombre, alpha = couverture.
// Chaque effet a ainsi un contour d'encre et deux ou trois valeurs.
// L'enregistrement des cases est pur ; seule `paint` touche au canvas.

export const WIDTH=2048,HEIGHT=1024
const BIG=128,SMALL=64,COLS=WIDTH/BIG,ROWS=6,GCOLS=WIDTH/SMALL,GROWS=4
export const CELLS=COLS*ROWS,GLYPHS=GCOLS*GROWS
// Couleurs de peinture des masques.
export const ENCRE='#000000',FOND='#ff0000',CLAIR='#ffff00',OMBRE='#ff00ff'
/** Épaisseur du trait d'encre, en unités de case (la case va de -1 à 1). */
export const TRAIT=.085

export type Painter=(c:CanvasRenderingContext2D)=>void
type Entry={name:string;draw:Painter;strip:boolean}
const big:Entry[]=[],small:Entry[]=[]
const names=new Map<string,number>()
/** u0,v0,u1,v1 par case : les grandes d'abord, puis les glyphes. */
export const uv=new Float32Array((CELLS+GLYPHS)*4)

function place(i:number,glyph:boolean,strip:boolean){
  const size=glyph?SMALL:BIG,cols=glyph?GCOLS:COLS
  const x=(i%cols)*size,y=(glyph?ROWS*BIG:0)+Math.floor(i/cols)*size
  const o=(glyph?CELLS+i:i)*4
  // Demi-texel de retrait. Les motifs de ruban vont bord à bord en largeur.
  const inset=strip?.5:1
  uv[o]=(x+inset)/WIDTH;uv[o+1]=(y+1)/HEIGHT;uv[o+2]=(x+size-inset)/WIDTH;uv[o+3]=(y+size-1)/HEIGHT
  return {x,y,size}
}
function register(list:Entry[],limit:number,offset:number,name:string,draw:Painter,strip:boolean,frames=1){
  const known=names.get(name)
  if(known!==undefined)return known
  if(list.length+frames>limit)throw Error('Atlas des effets plein, case refusée : '+name)
  const id=offset+list.length
  names.set(name,id)
  list.push({name,draw,strip})
  place(id-offset,offset>0,strip)
  return id
}
/**
 * Enregistre une grande case (128 px) et rend son indice. Le dessin se
 * fait dans un repère de -1 à 1, y vers le bas, avec les couleurs de masque.
 */
export const cell=(name:string,draw:Painter)=>register(big,CELLS,0,name,draw,false)
/** Motif de ruban : répété le long du sillage, de x=-1 à x=1 sans marge. */
export const strip=(name:string,draw:Painter)=>register(big,CELLS,0,name,draw,true)
/** Petite case (64 px) pour les marques et les semis. */
export const glyph=(name:string,draw:Painter)=>register(small,GLYPHS,CELLS,name,draw,false)
/** Suite d'images jouées dans l'ordre (cases voisines). Rend l'indice de la première. */
export function frames(name:string,draws:Painter[]){
  const first=cell(name+'·0',draws[0])
  for(let i=1;i<draws.length;i++){
    const id=cell(name+'·'+i,draws[i])
    if(id!==first+i)throw Error('Images non contiguës dans l’atlas : '+name)
  }
  return first
}
export const cellNamed=(name:string)=>names.get(name)??-1
export const used=()=>({cells:big.length,glyphs:small.length})

/** Peint toutes les cases enregistrées. `scale` vaut 0.5 en qualité Économie. */
export function paint(c:CanvasRenderingContext2D,scale=1){
  c.setTransform(1,0,0,1,0,0)
  c.clearRect(0,0,WIDTH*scale,HEIGHT*scale)
  for(const [list,glyphs] of [[big,false],[small,true]] as const){
    for(const [i,e] of list.entries()){
      const {x,y,size}=place(i,glyphs,e.strip)
      c.save()
      c.setTransform(scale,0,0,scale,0,0)
      c.beginPath();c.rect(x,y,size,size);c.clip()
      c.translate(x+size/2,y+size/2)
      // Marge de 9 % pour que les réductions de texture ne bavent pas d'une case à l'autre.
      c.scale(e.strip?size/2:size/2*.91,size/2*.91)
      c.lineJoin='round';c.lineCap='round';c.lineWidth=TRAIT;c.strokeStyle=ENCRE;c.fillStyle=FOND
      e.draw(c)
      c.restore()
    }
  }
}
