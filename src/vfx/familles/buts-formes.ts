// Cases d'atlas de la famille « buts » : six grandes cases et les onze
// motifs de club en petites cases. Même vocabulaire que formes.ts :
// trait d'encre, aplat, un rehaut, une ombre.
import { cell,frames,glyph,ENCRE,FOND,CLAIR,OMBRE,TRAIT,type Painter } from '../atlas.ts'
import { inked,flat,poly,star } from '../formes.ts'

type C=CanvasRenderingContext2D
const TAU=Math.PI*2

/** Étoile d'impact évidée : le ballon se lit toujours dans son centre. */
export const IMPACT=cell('buts-impact',c=>{
  star(c,11,.95,.56,.13)
  // Trou tracé à contresens : il reste vide au remplissage.
  c.moveTo(.36,0);c.arc(0,0,.36,0,TAU,true);c.closePath()
  inked(c)
  star(c,11,.7,.5,.13)
  c.moveTo(.44,0);c.arc(0,0,.44,0,TAU,true);c.closePath()
  flat(c,CLAIR)
})
/** Étoile à cinq branches du but décisif : aucun autre effet du jeu ne la porte. */
export const ETOILE5=cell('buts-etoile5',c=>{
  star(c,5,.95,.4);inked(c)
  c.save();star(c,5,.86,.36);c.clip()
  c.beginPath();c.rect(.08,-1,1,2);flat(c,OMBRE)
  c.restore()
  star(c,5,.44,.19);flat(c,CLAIR)
})
// Drapeau de tribune en trois poses : l'étoffe passe d'un côté à l'autre.
const flag=(lift:number,belly:number):Painter=>c=>{
  c.fillStyle=ENCRE;c.fillRect(-.82,-.95,.13,1.9)
  c.beginPath()
  c.moveTo(-.7,-.88)
  c.bezierCurveTo(-.2,-.88-belly,.3,-.88+belly,.92,-.8+lift)
  c.lineTo(.86,-.08+lift)
  c.bezierCurveTo(.3,-.1+belly,-.2,-.2-belly,-.7,-.12)
  c.closePath();inked(c)
  // Bande claire au milieu de l'étoffe, pli d'ombre en bas.
  c.beginPath()
  c.moveTo(-.66,-.62);c.bezierCurveTo(-.2,-.62-belly,.3,-.62+belly,.86,-.55+lift)
  c.lineTo(.84,-.36+lift);c.bezierCurveTo(.3,-.4+belly,-.2,-.44-belly,-.66,-.42);c.closePath();flat(c,CLAIR)
  c.beginPath()
  c.moveTo(-.66,-.26);c.bezierCurveTo(-.2,-.32-belly,.3,-.22+belly,.84,-.2+lift)
  c.lineTo(.84,-.12+lift);c.bezierCurveTo(.3,-.14+belly,-.2,-.24-belly,-.66,-.16);c.closePath();flat(c,OMBRE)
}
export const DRAPEAU=frames('buts-drapeau',[flag(-.1,.2),flag(.04,-.04),flag(.14,-.24)])
/** Serpentin : ruban de papier qui se déroule. */
export const SERPENTIN=cell('buts-serpentin',c=>{
  const curl=()=>{
    c.beginPath();c.moveTo(-.9,.5)
    c.bezierCurveTo(-.7,-.7,-.2,-.7,-.2,0);c.bezierCurveTo(-.2,.7,.3,.7,.4,0);c.bezierCurveTo(.5,-.6,.8,-.6,.9,-.3)
  }
  c.lineCap='round'
  curl();c.strokeStyle=ENCRE;c.lineWidth=.36;c.stroke()
  curl();c.strokeStyle=FOND;c.lineWidth=.36-2*TRAIT;c.stroke()
  c.setLineDash([.22,.5]);curl();c.strokeStyle=CLAIR;c.lineWidth=.08;c.stroke();c.setLineDash([])
})

// Motifs des onze clubs (combos.ts, `plays[club].motif`), dans l'ordre des clubs.
// Petites cases : trait plus épais pour rester lisible à 64 pixels.
const line=(c:C,draw:()=>void,width=.26)=>{
  c.lineCap='round';c.lineJoin='round'
  draw();c.strokeStyle=ENCRE;c.lineWidth=width+.2;c.stroke()
  draw();c.strokeStyle=FOND;c.lineWidth=width;c.stroke()
}
const thick=(c:C)=>inked(c,FOND,.13)
const motifs:Painter[]=[
  // Éclair
  c=>{poly(c,[.2,-.92,-.6,.12,-.08,.12,-.3,.92,.62,-.2,.1,-.2,.5,-.92]);thick(c)},
  // Ondes
  c=>{for(const r of [.3,.62,.9])line(c,()=>{c.beginPath();c.arc(-.5,.5,r*1.2,-1.45,-.1)},.17)},
  // Sillage
  c=>{for(const [y,x] of [[-.5,.1],[0,.5],[.5,.1]])line(c,()=>{c.beginPath();c.moveTo(-.85,y);c.lineTo(x,y)},.2)
    c.beginPath();c.arc(.62,0,.24,0,TAU);thick(c)},
  // Brume
  c=>{for(const [y,a,b] of [[-.48,-.5,.8],[0,-.85,.5],[.48,-.4,.85]])line(c,()=>{c.beginPath();c.moveTo(a,y);c.lineTo(b,y)},.26)},
  // Vague
  c=>{line(c,()=>{c.beginPath();c.moveTo(-.9,.5);c.bezierCurveTo(-.3,.5,-.3,-.7,.3,-.6);c.bezierCurveTo(.8,-.5,.7,.1,.3,0)},.24)
    line(c,()=>{c.beginPath();c.moveTo(-.2,.6);c.lineTo(.85,.6)},.18)},
  // Rails
  c=>{for(const x of [-.5,0,.5])line(c,()=>{c.beginPath();c.moveTo(x,-.66);c.lineTo(x,.66)},.13)
    for(const y of [-.36,.36])line(c,()=>{c.beginPath();c.moveTo(-.88,y);c.lineTo(.88,y)},.17)},
  // Ruban
  c=>{line(c,()=>{c.beginPath();c.moveTo(-.85,-.4);c.bezierCurveTo(-.2,-1,.1,.9,.85,.3)},.3)},
  // Soleil
  c=>{star(c,8,.93,.5);thick(c);c.beginPath();c.arc(0,0,.3,0,TAU);flat(c,CLAIR)},
  // Spirale
  c=>{line(c,()=>{c.beginPath();for(let i=0;i<=40;i++){const a=i*.34,r=.08+i*.021;c.lineTo(r*Math.cos(a),r*Math.sin(a))}},.19)},
  // Chevrons
  c=>{for(const x of [-.42,.28])line(c,()=>{c.beginPath();c.moveTo(x-.3,-.7);c.lineTo(x+.34,0);c.lineTo(x-.3,.7)},.24)},
  // Zigzag
  c=>{line(c,()=>{c.beginPath();c.moveTo(-.88,.4);c.lineTo(-.44,-.5);c.lineTo(0,.4);c.lineTo(.44,-.5);c.lineTo(.88,.4)},.24)}
]
/** Première des onze petites cases de motif : `MOTIF+club`. */
export const MOTIF=glyph('buts-motif-0',motifs[0])
for(let i=1;i<motifs.length;i++)if(glyph('buts-motif-'+i,motifs[i])!==MOTIF+i)throw Error('Motifs de club non contigus dans l’atlas')
export const MOTIFS=motifs.length
