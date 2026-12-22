// Cases d'atlas de la famille « spéciales » : quinze motifs de ruban,
// deux semis et six formes de gardien. Même vocabulaire que formes.ts :
// contour d'encre, aplat, un rehaut, une ombre. Chaque motif est pensé
// pour se lire à quinze pixels de large : une silhouette, pas un détail.
import { cell,strip,ENCRE,FOND,CLAIR,OMBRE,TRAIT } from '../atlas.ts'
import { inked,flat,poly,cloud } from '../formes.ts'

type C=CanvasRenderingContext2D
const TAU=Math.PI*2
/** Trait cerné : encre large, teinte, puis filet clair facultatif. */
function line(c:C,width:number,light=0,fill=FOND){
  c.strokeStyle=ENCRE;c.lineWidth=width+TRAIT*2;c.stroke()
  c.strokeStyle=fill;c.lineWidth=width;c.stroke()
  if(light){c.strokeStyle=CLAIR;c.lineWidth=light;c.stroke()}
}
/** Répète un dessin aux abscisses données, plus une fois de chaque côté pour le raccord. */
function tile(c:C,xs:number[],draw:(x:number)=>void){
  for(const x of xs)for(const o of [-2,0,2])draw(x+o)
}

// --- Motifs de ruban. Le sillage avance vers la droite. ---

/** Tonnerre : éclair brisé, irrégulier, avec une branche. */
export const R_ECLAIR=strip('speciales-eclair',c=>{
  c.lineJoin='miter';c.miterLimit=6;c.lineCap='butt'
  const bolt=()=>{c.beginPath();c.moveTo(-1.2,.34);c.lineTo(-1,.1);c.lineTo(-.52,-.56);c.lineTo(-.3,.12);c.lineTo(.2,-.62);c.lineTo(.42,.3);c.lineTo(1,.1);c.lineTo(1.2,-.2)}
  const branch=()=>{c.beginPath();c.moveTo(-.3,.12);c.lineTo(-.12,.5);c.lineTo(.08,.84)}
  branch();line(c,.14)
  bolt();line(c,.34,.1)
})
/** Banane : ruban de satin vrillé, une face claire puis une face sombre. */
export const R_RUBAN=strip('speciales-ruban',c=>{
  const lens=(x:number)=>{c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+.3,-1,x+.7,-1,x+1,0);c.bezierCurveTo(x+.7,1,x+.3,1,x,0);c.closePath()}
  lens(0);inked(c,OMBRE)
  lens(-1);inked(c)
  c.beginPath();c.moveTo(-.8,-.2);c.quadraticCurveTo(-.5,-.56,-.2,-.2);c.strokeStyle=CLAIR;c.lineWidth=.12;c.stroke()
})
/** Feuille morte : tige fine et pétales alternés. */
export const R_PETALES=strip('speciales-petales',c=>{
  c.fillStyle=ENCRE;c.fillRect(-1,-.11,2,.22)
  c.fillStyle=FOND;c.fillRect(-1,-.045,2,.09)
  for(const [x,s] of [[-.5,-1],[.5,1]] as const){
    c.save();c.translate(x,s*.44);c.rotate(s*.62)
    c.beginPath();c.ellipse(0,0,.5,.25,0,0,TAU);inked(c)
    c.beginPath();c.ellipse(-.08,-.07,.26,.07,0,0,TAU);flat(c,CLAIR)
    c.restore()
  }
})
/** Cascade de Man : gouttes inégales, tête ronde vers l'avant. */
export const R_GOUTTES=strip('speciales-gouttes',c=>{
  const drop=(x:number,y:number,r:number)=>{
    c.beginPath();c.moveTo(x-r*2.3,y);c.quadraticCurveTo(x-r*.6,y-r*1.05,x,y-r);c.arc(x,y,r,-Math.PI/2,Math.PI/2)
    c.quadraticCurveTo(x-r*.6,y+r*1.05,x-r*2.3,y);c.closePath();inked(c)
    c.beginPath();c.arc(x+r*.2,y-r*.3,r*.3,0,TAU);flat(c,CLAIR)
  }
  drop(-.28,-.36,.34);drop(.6,.34,.4);drop(.14,.08,.16)
})
/** Brume : bande de nuage festonnée. */
export const R_BRUME=strip('speciales-brume',c=>{
  const b=[-1,.05,.5,-.5,-.14,.56,0,.12,.48,.5,-.1,.6,1,.05,.5]
  cloud(c,b)
  c.fillStyle=CLAIR
  for(let i=0;i<b.length;i+=3){c.beginPath();c.ellipse(b[i]-.1,b[i+1]-b[i+2]*.5,b[i+2]*.4,b[i+2]*.16,-.2,0,TAU);c.fill()}
})
/** Lucarne : cadres carrés vides, comme des viseurs enfilés. */
export const R_CARRES=strip('speciales-carres',c=>{
  c.lineJoin='miter'
  for(const x of [-.5,.5]){c.beginPath();c.rect(x-.3,-.5,.6,1);line(c,.2,.06)}
})
/** Bico : un tiret long, un point. */
export const R_TIRETS=strip('speciales-tirets',c=>{
  c.beginPath();c.roundRect(-.92,-.3,1.1,.6,.3);inked(c)
  c.fillStyle=CLAIR;c.fillRect(-.7,-.14,.66,.12)
  c.beginPath();c.arc(.58,0,.26,0,TAU);inked(c)
})
/** Rabona : croix de Saint-André enchaînées. */
export const R_CROIX=strip('speciales-croix',c=>{
  c.lineCap='butt'
  for(const x of [-.5,.5]){
    c.beginPath();c.moveTo(x-.36,-.72);c.lineTo(x+.36,.72);c.moveTo(x-.36,.72);c.lineTo(x+.36,-.72);line(c,.26,.07)
  }
})
/** Chilena : rayons de soleil couchés vers l'arrière, des deux côtés d'une âme. */
export const R_RAYONS=strip('speciales-rayons',c=>{
  tile(c,[-.75,-.25,.25,.75],x=>{
    for(const s of [-1,1]){poly(c,[x+.2,s*.12,x-.34,s*.98,x-.2,s*.12]);inked(c)}
  })
  c.fillStyle=ENCRE;c.fillRect(-1,-.26,2,.52)
  c.fillStyle=FOND;c.fillRect(-1,-.18,2,.36)
  c.fillStyle=CLAIR;c.fillRect(-1,-.1,2,.1)
})
/** Tiraggiro : deux brins croisés en chaîne de huit. */
export const R_TORSADE=strip('speciales-torsade',c=>{
  const strand=(s:number)=>{c.beginPath();c.moveTo(-1,0);c.bezierCurveTo(-.66,s*1.05,-.34,s*1.05,0,0);c.bezierCurveTo(.34,-s*1.05,.66,-s*1.05,1,0)}
  strand(-1);line(c,.24,0,OMBRE)
  strand(1);line(c,.24,.07)
})
/** Noix de coco : écailles rondes qui se recouvrent. */
export const R_ECAILLES=strip('speciales-ecailles',c=>{
  tile(c,[-.66,0,.66],x=>{
    c.beginPath();c.moveTo(x-.5,-.86);c.quadraticCurveTo(x+.62,-.7,x+.62,0);c.quadraticCurveTo(x+.62,.7,x-.5,.86);c.quadraticCurveTo(x-.1,0,x-.5,-.86);c.closePath();inked(c)
    c.beginPath();c.moveTo(x-.12,-.6);c.quadraticCurveTo(x+.44,-.46,x+.46,0);c.strokeStyle=CLAIR;c.lineWidth=.09;c.stroke()
  })
})
/** Off the wall : grillage en losanges entre deux lisses. */
export const R_MAILLE=strip('speciales-maille',c=>{
  c.lineCap='butt'
  for(const y of [-.74,.74]){c.beginPath();c.moveTo(-1.2,y);c.lineTo(1.2,y);line(c,.2,.06)}
  c.beginPath()
  for(const x of [-1,0,1]){c.moveTo(x-.5,0);c.lineTo(x,-.66);c.lineTo(x+.5,0);c.lineTo(x,.66);c.closePath()}
  c.lineJoin='miter';line(c,.2)
})
/** Vicolo : corde à linge, un drap et un fanion pendus d'un seul côté. */
export const R_LINGE=strip('speciales-linge',c=>{
  poly(c,[-.84,-.58,-.2,-.58,-.26,.74,-.52,.6,-.8,.78]);inked(c)
  poly(c,[-.5,-.5,-.26,-.5,-.3,.5,-.5,.42]);flat(c,OMBRE)
  poly(c,[.1,-.58,.78,-.58,.44,.36]);inked(c)
  poly(c,[.3,-.5,.5,-.5,.44,.06]);flat(c,CLAIR)
  c.fillStyle=ENCRE;c.fillRect(-1,-.8,2,.26)
  c.fillStyle=FOND;c.fillRect(-1,-.72,2,.1)
})
/** Wash : trois griffures obliques, épaisses : plus fines, il n'en resterait que l'encre. */
export const R_GRIFFES=strip('speciales-griffes',c=>{
  tile(c,[-.66,0,.66],x=>{
    c.beginPath();c.moveTo(x-.5,.9);c.quadraticCurveTo(x-.02,.3,x+.34,-.9);c.lineTo(x+.5,-.72);c.quadraticCurveTo(x+.2,.3,x-.2,.9);c.closePath();inked(c)
    c.beginPath();c.moveTo(x-.2,.5);c.quadraticCurveTo(x+.1,0,x+.3,-.56);c.strokeStyle=CLAIR;c.lineWidth=.07;c.stroke()
  })
})
/** Racine : souche sinueuse et radicelles. */
export const R_RACINES=strip('speciales-racines',c=>{
  const twig=(x0:number,y0:number,cx:number,cy:number,x1:number,y1:number)=>{c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(cx,cy,x1,y1);line(c,.2)}
  twig(-.62,-.1,-.5,-.6,-.1,-.82);twig(-.1,.12,.1,.6,.56,.8);twig(.42,-.08,.6,-.5,.92,-.6);twig(-.9,.1,-.8,.5,-.5,.64)
  c.beginPath();c.moveTo(-1.1,.06);c.bezierCurveTo(-.6,-.3,-.4,.34,0,.06);c.bezierCurveTo(.4,-.22,.6,.3,1.1,.06);line(c,.36,.09)
})

// --- Semis propres. ---

/** Banane : croissant. */
export const CROISSANT=cell('speciales-croissant',c=>{
  c.rotate(-.5)
  c.beginPath();c.arc(0,0,.86,.988,TAU-.988);c.arc(.42,0,.72,TAU-1.497,1.497,true);c.closePath();inked(c)
  c.beginPath();c.arc(0,0,.72,2.3,3.6);c.strokeStyle=CLAIR;c.lineWidth=.1;c.stroke()
})
/** Gambeta : empreinte de pas, pointe vers la droite. */
export const PAS=cell('speciales-pas',c=>{
  c.beginPath();c.ellipse(.26,0,.56,.4,0,0,TAU);inked(c)
  c.beginPath();c.ellipse(-.62,0,.26,.3,0,0,TAU);inked(c)
  c.beginPath();c.ellipse(.36,-.12,.26,.1,0,0,TAU);flat(c,CLAIR)
})

// --- Formes de gardien : rien qui ressemble à une frappe. ---

/** Sortie de la Lagune : front de vague vu de dessus, écume vers l'avant (le haut de la case). */
export const G_VAGUE=cell('gardien-vague',c=>{
  c.beginPath();c.arc(0,1.1,1.5,-2.42,-.72);c.arc(0,1.72,1.5,-1.02,-2.12,true);c.closePath();inked(c)
  c.beginPath();c.arc(0,1.42,1.5,-2.0,-1.14);c.arc(0,1.72,1.5,-1.06,-2.08,true);c.closePath();flat(c,OMBRE)
  const foam=[-.74,-.14,.19,-.4,-.31,.22,0,-.4,.24,.4,-.31,.22,.74,-.14,.19]
  cloud(c,foam,CLAIR)
})
/** Grande envergure : aile déployée depuis la gauche de la case, plumes vers le bas. */
export const G_AILE=cell('gardien-aile',c=>{
  c.beginPath();c.moveTo(-.94,.1);c.quadraticCurveTo(-.2,-.86,.94,-.56)
  c.lineTo(.62,-.18);c.lineTo(.74,.1);c.lineTo(.3,.02);c.lineTo(.34,.42);c.lineTo(-.1,.2);c.lineTo(-.16,.66);c.lineTo(-.56,.3);c.closePath();inked(c)
  c.beginPath();c.moveTo(-.7,-.02);c.quadraticCurveTo(-.1,-.66,.7,-.5);c.strokeStyle=CLAIR;c.lineWidth=.11;c.stroke()
})
/** Filet de pêcheur : nappe de mailles bordée d'une corde, presque toute en vides. */
export const G_FILET=cell('gardien-filet',c=>{
  c.save();c.beginPath();c.rect(-.82,-.82,1.64,1.64);c.clip()
  c.lineCap='butt';c.beginPath()
  for(let k=-3;k<=3;k++){c.moveTo(k*.56-1,-1);c.lineTo(k*.56+1,1);c.moveTo(k*.56-1,1);c.lineTo(k*.56+1,-1)}
  line(c,.1,.035)
  c.restore()
  c.beginPath();c.rect(-.84,-.84,1.68,1.68);c.lineJoin='round';line(c,.17,.06)
})
/** Main ferme : pan de mur, trois rangs de briques décalés. */
export const G_MUR=cell('gardien-mur',c=>{
  const brick=(x:number,y:number,w:number)=>{
    c.beginPath();c.rect(x,y,w,.52);inked(c)
    c.fillStyle=CLAIR;c.fillRect(x+.07,y+.07,w-.14,.09)
    c.fillStyle=OMBRE;c.fillRect(x+.07,y+.36,w-.14,.1)
  }
  for(const [y,x0] of [[-.84,-.9],[-.26,-.9],[.32,-.9]] as const){
    if(y===-.26){brick(x0,y,.42);brick(x0+.48,y,.84);brick(x0+1.38,y,.42)}
    else{brick(x0,y,.86);brick(x0+.92,y,.88)}
  }
})
/** Ímã : aimant en fer à cheval vu de dessus, pôles clairs vers le haut de la case. */
export const G_AIMANT=cell('gardien-aimant',c=>{
  c.beginPath();c.moveTo(-.8,-.84);c.lineTo(-.8,.06);c.arc(0,.06,.8,Math.PI,0,true);c.lineTo(.8,-.84);c.lineTo(.34,-.84);c.lineTo(.34,.06)
  c.arc(0,.06,.34,0,Math.PI);c.lineTo(-.34,-.84);c.closePath();inked(c)
  for(const x of [-.8,.34]){c.beginPath();c.rect(x,-.84,.46,.34);inked(c,CLAIR)}
  c.beginPath();c.arc(0,.06,.57,.5,2.0);c.strokeStyle=OMBRE;c.lineWidth=.12;c.stroke()
})
/** Œil : amande et iris, sans pupille (elle suit le ballon, à part). */
export const G_OEIL=cell('gardien-oeil',c=>{
  c.beginPath();c.moveTo(-.94,0);c.quadraticCurveTo(0,-1.04,.94,0);c.quadraticCurveTo(0,1.04,-.94,0);c.closePath();inked(c,CLAIR)
  c.beginPath();c.arc(0,0,.42,0,TAU);inked(c)
})
