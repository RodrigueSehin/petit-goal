// Formes de base partagées par toutes les familles d'effets. Elles
// fixent le vocabulaire commun : contour d'encre, aplat, un rehaut et
// une ombre. Dessinées à la main en tracés, sans dégradé flou — seule
// `halo` est douce, et réservée au mélange additif.
import { cell,strip,frames,ENCRE,FOND,CLAIR,OMBRE,TRAIT,type Painter } from './atlas.ts'

type C=CanvasRenderingContext2D
const TAU=Math.PI*2
/** Remplit puis cerne le tracé courant. */
export function inked(c:C,fill=FOND,width=TRAIT){
  c.fillStyle=fill;c.fill()
  c.strokeStyle=ENCRE;c.lineWidth=width;c.stroke()
}
/** Aplat sans contour (rehaut ou ombre posé sur une forme déjà cernée). */
export function flat(c:C,fill:string){c.fillStyle=fill;c.fill()}
export function poly(c:C,pts:number[]){
  c.beginPath()
  for(let i=0;i<pts.length;i+=2)i?c.lineTo(pts[i],pts[i+1]):c.moveTo(pts[i],pts[i+1])
  c.closePath()
}
/** Étoile à `n` branches, rayons extérieur et intérieur, avec une irrégularité dessinée. */
export function star(c:C,n:number,outer:number,inner:number,wobble=0,turn=-Math.PI/2){
  c.beginPath()
  for(let i=0;i<n*2;i++){
    const a=turn+i*Math.PI/n
    const r=(i%2?inner:outer)*(1+wobble*Math.sin(i*2.7+1))
    i?c.lineTo(r*Math.cos(a),r*Math.sin(a)):c.moveTo(r*Math.cos(a),r*Math.sin(a))
  }
  c.closePath()
}
/** Amas de disques cerné d'un seul contour : fumée et poussière dessinées. */
export function cloud(c:C,blobs:number[],fill=FOND){
  c.strokeStyle=ENCRE;c.lineWidth=TRAIT*2
  for(let i=0;i<blobs.length;i+=3){c.beginPath();c.arc(blobs[i],blobs[i+1],blobs[i+2],0,TAU);c.stroke()}
  c.fillStyle=fill
  for(let i=0;i<blobs.length;i+=3){c.beginPath();c.arc(blobs[i],blobs[i+1],blobs[i+2],0,TAU);c.fill()}
}
const shadeCloud=(c:C,blobs:number[])=>{
  // Ombre en bas à droite, rehaut en haut à gauche, à l'intérieur de chaque lobe.
  c.save();c.beginPath()
  for(let i=0;i<blobs.length;i+=3){c.moveTo(blobs[i]+blobs[i+2],blobs[i+1]);c.arc(blobs[i],blobs[i+1],blobs[i+2]-TRAIT*.4,0,TAU)}
  c.clip()
  c.fillStyle=OMBRE
  for(let i=0;i<blobs.length;i+=3){c.beginPath();c.arc(blobs[i]+.16,blobs[i+1]+.2,blobs[i+2],0,TAU);c.fill()}
  c.fillStyle=FOND
  for(let i=0;i<blobs.length;i+=3){c.beginPath();c.arc(blobs[i]-.05,blobs[i+1]-.07,blobs[i+2],0,TAU);c.fill()}
  c.fillStyle=CLAIR
  for(let i=0;i<blobs.length;i+=3){c.beginPath();c.arc(blobs[i]-blobs[i+2]*.3,blobs[i+1]-blobs[i+2]*.34,blobs[i+2]*.3,0,TAU);c.fill()}
  c.restore()
}
const puff=(blobs:number[]):Painter=>c=>{cloud(c,blobs);shadeCloud(c,blobs)}

export const DISQUE=cell('disque',c=>{
  c.beginPath();c.arc(0,0,.84,0,TAU);inked(c)
  c.save();c.beginPath();c.arc(0,0,.8,0,TAU);c.clip()
  c.beginPath();c.arc(.3,.34,.84,0,TAU);c.arc(-.12,-.14,.84,0,TAU,true);flat(c,OMBRE)
  c.beginPath();c.ellipse(-.3,-.36,.3,.17,-.6,0,TAU);flat(c,CLAIR)
  c.restore()
})
export const HALO=cell('halo',c=>{
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,'rgba(255,255,0,1)');g.addColorStop(.28,'rgba(255,140,0,.72)');g.addColorStop(.62,'rgba(255,0,0,.22)');g.addColorStop(1,'rgba(255,0,0,0)')
  c.fillStyle=g;c.fillRect(-1,-1,2,2)
})
export const ANNEAU=cell('anneau',c=>{
  c.beginPath();c.arc(0,0,.88,0,TAU);c.arc(0,0,.6,0,TAU,true);inked(c)
  c.beginPath();c.arc(0,0,.8,3.5,5.1);c.arc(0,0,.7,5.1,3.5,true);c.closePath();flat(c,CLAIR)
})
export const ANNEAU_FIN=cell('anneau-fin',c=>{
  c.beginPath();c.arc(0,0,.84,0,TAU);c.strokeStyle=ENCRE;c.lineWidth=.2;c.stroke()
  c.strokeStyle=FOND;c.lineWidth=.1;c.stroke()
})
export const ETOILE=cell('etoile',c=>{
  star(c,4,.95,.24);inked(c)
  star(c,4,.52,.12);flat(c,CLAIR)
})
export const ECLAT=cell('eclat',c=>{
  star(c,9,.93,.46,.12);inked(c)
  star(c,9,.56,.3,.12);flat(c,CLAIR)
})
export const TRAIT_VITESSE=cell('trait',c=>{
  c.beginPath();c.moveTo(-.95,0);c.quadraticCurveTo(.3,-.2,.95,0);c.quadraticCurveTo(.3,.2,-.95,0);c.closePath();inked(c)
  c.beginPath();c.moveTo(-.3,0);c.quadraticCurveTo(.4,-.07,.8,0);c.quadraticCurveTo(.4,.07,-.3,0);flat(c,CLAIR)
})
export const CHEVRON=cell('chevron',c=>{
  poly(c,[-.5,-.8,.75,0,-.5,.8,-.82,.56,.05,0,-.82,-.56]);inked(c)
  poly(c,[-.5,-.6,.42,0,.28,.06,-.56,-.46]);flat(c,CLAIR)
})
export const GOUTTE=cell('goutte',c=>{
  c.beginPath();c.moveTo(.92,0);c.bezierCurveTo(.2,-.2,-.2,-.62,-.55,-.4);c.bezierCurveTo(-.98,-.14,-.98,.14,-.55,.4)
  c.bezierCurveTo(-.2,.62,.2,.2,.92,0);c.closePath();inked(c)
  c.beginPath();c.ellipse(-.48,-.16,.2,.11,-.5,0,TAU);flat(c,CLAIR)
})
/** Trois images : la bouffée naît, gonfle, puis se déchire. */
export const BOUFFEE=frames('bouffee',[
  puff([-.2,.12,.36,.2,.08,.4,.02,-.22,.34]),
  puff([-.42,.16,.38,.06,.26,.42,.44,0,.36,.08,-.36,.4,-.34,-.3,.3]),
  c=>{
    const b=[-.58,.2,.26,.02,.42,.22,.56,.02,.24,.16,-.52,.26,-.42,-.42,.2]
    cloud(c,b);shadeCloud(c,b)
  }
])
export const POUSSIERE=cell('poussiere',puff([-.5,.18,.3,-.12,.02,.4,.36,.14,.34,.7,.3,.2]))
export const BRIN=cell('brin',c=>{
  c.beginPath();c.moveTo(-.14,.92);c.quadraticCurveTo(-.34,-.1,.3,-.92);c.quadraticCurveTo(.2,0,.16,.92);c.closePath();inked(c)
  c.beginPath();c.moveTo(-.02,.6);c.quadraticCurveTo(-.12,0,.2,-.6);c.quadraticCurveTo(.06,0,.06,.6);flat(c,CLAIR)
})
export const GRAIN=cell('grain',c=>{
  poly(c,[-.6,-.3,.1,-.7,.7,-.2,.5,.56,-.36,.62]);inked(c,FOND,TRAIT*1.5)
  poly(c,[-.36,-.2,.08,-.46,.3,-.2,-.2,.1]);flat(c,CLAIR)
})
export const CONFETTI=cell('confetti',c=>{
  poly(c,[-.8,-.42,.74,-.56,.8,.42,-.74,.56]);inked(c)
  poly(c,[0,-.48,.72,-.52,.76,.38,0,.48]);flat(c,OMBRE)
})
export const CROIX=cell('croix',c=>{
  star(c,4,.95,.1);inked(c,CLAIR,TRAIT*.8)
})
export const ONDE=cell('onde',c=>{
  c.beginPath();c.arc(0,.5,1.15,-2.5,-.64);c.arc(0,.72,1.02,-.72,-2.42,true);c.closePath();inked(c)
  c.beginPath();c.arc(0,.5,1.06,-2.1,-1.3);c.arc(0,.56,1.02,-1.3,-2.1,true);c.closePath();flat(c,CLAIR)
})
export const LOSANGE=cell('losange',c=>{
  poly(c,[0,-.9,.6,0,0,.9,-.6,0]);inked(c)
  poly(c,[0,-.6,.3,-.06,0,.1,-.3,-.06]);flat(c,CLAIR)
  poly(c,[0,.86,.56,.02,.3,.02,0,.5]);flat(c,OMBRE)
})
export const PETALE=cell('petale',c=>{
  c.beginPath();c.moveTo(-.9,0);c.bezierCurveTo(-.4,-.7,.5,-.6,.92,0);c.bezierCurveTo(.5,.6,-.4,.7,-.9,0);c.closePath();inked(c)
  c.beginPath();c.moveTo(-.7,0);c.quadraticCurveTo(0,-.1,.74,0);c.quadraticCurveTo(0,.52,-.7,0);flat(c,OMBRE)
  c.beginPath();c.ellipse(-.1,-.24,.34,.1,-.1,0,TAU);flat(c,CLAIR)
})
export const ECLAIR=cell('eclair',c=>{
  poly(c,[-.95,-.3,-.1,-.4,-.3,-.02,.95,-.2,.1,.5,.28,.08,-.6,.3]);inked(c)
  poly(c,[-.6,-.2,-.3,-.24,-.5,.06,.4,-.06,-.3,.16]);flat(c,CLAIR)
})

// Motifs de ruban. Le sillage avance vers la droite ; le motif se répète.
const edges=(c:C,half:number)=>{
  c.fillStyle=ENCRE;c.fillRect(-1,-half-TRAIT,2,2*(half+TRAIT))
  c.fillStyle=FOND;c.fillRect(-1,-half,2,2*half)
}
export const BANDE=strip('bande',c=>{
  edges(c,.62)
  c.fillStyle=CLAIR;c.fillRect(-1,-.42,2,.2)
  c.fillStyle=OMBRE;c.fillRect(-1,.3,2,.32)
})
export const FILET=strip('filet',c=>{
  edges(c,.2)
  c.fillStyle=CLAIR;c.fillRect(-1,-.08,2,.16)
})
export const ZIGZAG=strip('zigzag',c=>{
  c.beginPath();c.moveTo(-1,.42);c.lineTo(-.5,-.42);c.lineTo(0,.42);c.lineTo(.5,-.42);c.lineTo(1,.42)
  c.lineJoin='miter';c.strokeStyle=ENCRE;c.lineWidth=.44;c.stroke();c.strokeStyle=FOND;c.lineWidth=.27;c.stroke()
  c.strokeStyle=CLAIR;c.lineWidth=.08;c.stroke()
})
export const CHEVRONS=strip('chevrons',c=>{
  for(const x of [-.5,.5]){
    poly(c,[x-.38,-.78,x+.36,0,x-.38,.78,x-.02,.78,x+.72-.4,0,x-.02,-.78].map((v,i)=>i%2?v:v-.1));inked(c)
  }
})
export const POINTILLES=strip('pointilles',c=>{
  for(const x of [-.5,.5]){c.beginPath();c.ellipse(x,0,.34,.3,0,0,TAU);inked(c);c.beginPath();c.ellipse(x-.08,-.1,.13,.09,0,0,TAU);flat(c,CLAIR)}
})
export const VAGUES=strip('vagues',c=>{
  const wave=(y:number)=>{c.beginPath();c.moveTo(-1,y);c.bezierCurveTo(-.5,y-.5,-.5,y+.5,0,y);c.bezierCurveTo(.5,y-.5,.5,y+.5,1,y)}
  wave(0);c.strokeStyle=ENCRE;c.lineWidth=.62;c.stroke();c.strokeStyle=FOND;c.lineWidth=.44;c.stroke()
  wave(-.08);c.strokeStyle=CLAIR;c.lineWidth=.1;c.stroke()
})
export const RAILS=strip('rails',c=>{
  c.fillStyle=ENCRE
  for(const x of [-.75,-.25,.25,.75])c.fillRect(x-.07,-.7,.14,1.4)
  for(const y of [-.5,.5]){c.fillStyle=ENCRE;c.fillRect(-1,y-.17,2,.34);c.fillStyle=FOND;c.fillRect(-1,y-.09,2,.18)}
})
