// Atelier de coiffure : mèches en tubes, touffes en dômes, coques, puis
// passage du repère « tête » (voir crane.ts) au repère du nœud Hair de
// chaque personnage, avec la même déformation que le visage.
import type { Member } from '../squads.ts'
import type { Chaine, Reglage, Volume } from './chaines.ts'
import { type V3, clamp01, lineaire, teinteMeches, teinteCalotte } from './crane.ts'

const tau=2*Math.PI
const {sin,cos,hypot}=Math
export const add=(a:V3,b:V3,k=1):V3=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
export const sub=(a:V3,b:V3):V3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const norme=(a:V3):V3=>{const l=hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
export const croix=(a:V3,b:V3):V3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const scal=(a:V3,b:V3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const dist=(a:V3,b:V3)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])

/** Générateur déterministe : une suite par profil, la même à chaque construction. */
export function suite(graine:number){
  let s=(Math.floor(Math.abs(graine)*100003)+12345)>>>0||1
  return ()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}
}

export type Lot={positions:number[],normals:number[],colors:number[],indices:number[],fibres:number[],os:number[],poids:number[],uvs:number[]}
const lot=():Lot=>({positions:[],normals:[],colors:[],indices:[],fibres:[],os:[],poids:[],uvs:[]})

export type Style='lisse'|'tresse'|'vanille'|'lock'
export type Meche={facettes?:number,ton?:number,style?:Style,bague?:number,chaine?:number,alea?:number,racine?:number,rond?:boolean,
  /** Premier rang de la mèche qui peut suivre sa chaîne : les rangs d'avant restent sur la tête. */
  libre?:number,
  /** Part du mouvement de la chaîne suivie par la mèche, de 0 à 1. */
  gain?:number}
/** Attache d'un sommet : deux os de chaîne voisins (a, b), mélange w de a vers b, et part e du mouvement suivie (le reste va à la tête). */
type Attache={a:number,b:number,w:number,e:number}
const FIXE:Attache={a:0,b:0,w:0,e:0}

export type {Attache}
export class Coiffe{
  readonly masse=lot()
  readonly cartes=lot()
  /** Voile du dégradé : peint en couleurs de sommets, sans coque d'encre, ombré comme la peau. */
  readonly voile=lot()
  readonly chaines:Chaine[]=[]
  /** Premier os de chaque chaîne dans la liste des os (0 = nœud Hair). */
  readonly premier:number[]=[]
  readonly volumes:Volume[]=[]
  readonly teinte:V3
  /** Teinte du crâne, mêlée à la teinture : dessus des coupes rases. */
  readonly calotte:V3
  readonly peau:V3
  readonly hasard:()=>number
  os=1
  readonly m:Member
  constructor(m:Member){
    this.m=m
    this.teinte=teinteMeches(m.dye)
    const cal=teinteCalotte(m.dye)
    this.calotte=this.teinte.map((v,i)=>.35*v+.65*cal[i]*1.3) as V3
    this.peau=lineaire(m.skin)
    this.hasard=suite(m.face.jaw*23+m.face.skull*7+3)
  }
  /** Déclare une chaîne (points dans le repère tête) et rend son indice. */
  chaine(points:V3[],rayon:number,reglage:Reglage){
    this.premier.push(this.os)
    this.os+=points.length-1
    this.chaines.push({points:points.map(p=>[...p] as V3),rayon,reglage})
    return this.chaines.length-1
  }
  /** Poids d'un point attaché à une chaîne : deux os voisins, fondu aux articulations. */
  attache(c:number,p:V3,gain=1):Attache{
    if(c<0)return FIXE
    const pts=this.chaines[c].points,base=this.premier[c]
    let best=0,bt=0,bd=1e9
    for(let s=0;s<pts.length-1;s++){
      const a=pts[s],b=pts[s+1],ab=sub(b,a),l2=scal(ab,ab)||1e-9
      const t=scal(sub(p,a),ab)/l2,tc=clamp01(t)
      const d=dist(p,add(a,ab,tc))
      if(d<bd-1e-9){bd=d;best=s;bt=s?tc:Math.min(t,1)}
    }
    const seg=pts.length-1,fondu=.32
    // Avant la racine : la tête reprend la main, pour une courbure douce.
    if(best===0&&bt<fondu)return {a:base,b:base,w:0,e:clamp01(.5+.5*bt/fondu)*gain}
    if(bt<fondu&&best>0)return {a:base+best-1,b:base+best,w:.5+.5*bt/fondu,e:gain}
    if(bt>1-fondu&&best<seg-1)return {a:base+best,b:base+best+1,w:.5*(bt-(1-fondu))/fondu,e:gain}
    return {a:base+best,b:base+best,w:0,e:gain}
  }
  private sommet(l:Lot,p:V3,n:V3,rgb:V3|null,ton:number,fibre:V3,alea:number,at:Attache,u=0,v=0){
    l.positions.push(p[0],p[1],p[2])
    l.normals.push(n[0],n[1],n[2])
    const c=rgb??this.teinte
    // Couleurs linéaires en virgule flottante : les teintes sombres gardent leur modelé.
    l.colors.push(Math.min(1,c[0]*ton),Math.min(1,c[1]*ton),Math.min(1,c[2]*ton),1)
    l.fibres.push(fibre[0],fibre[1],fibre[2],alea)
    // Trois influences : la tête (os 0) et deux os de chaîne.
    l.os.push(0,at.a,at.b,0)
    l.poids.push(1-at.e,at.e*(1-at.w),at.e*at.w,0)
    l.uvs.push(u,v)
    return l.positions.length/3-1
  }
  private relier(l:Lot,n:number){
    const j=l.positions.length/3-n
    for(let a=0;a<n;a++){
      const i=j+a,k=j+(a+1)%n
      l.indices.push(i-n,k-n,i,i,k-n,k)
    }
  }
  /**
   * Mèche en tube le long d'un chemin. `style` : lisse (queue, mèche courte),
   * tresse (chevrons et renflements), vanille (deux brins torsadés), lock
   * (calibre irrégulier, bout rond).
   */
  meche(chemin:V3[],rayons:number[],o:Meche={}){
    const {facettes=5,ton=1,style='lisse',bague=-1,chaine=-1,alea=this.hasard(),racine=.72,rond=false,libre=0,gain=1}=o
    const l=this.masse,n=chemin.length
    let normal:V3=[0,0,0],dernier=FIXE
    const or:V3=[239/255,125/255,8/255]
    for(let j=0;j<n;j++){
      const centre=chemin[j]
      const axe=norme(sub(chemin[Math.min(j+1,n-1)],chemin[Math.max(j-1,0)]))
      if(!j)normal=norme(croix(axe,Math.abs(axe[1])<.87?[0,1,0]:[1,0,0]))
      const binormal=norme(croix(axe,normal))
      normal=norme(croix(binormal,axe))
      // L'attache suit l'ordre de la mèche : un rang proche de la chaîne dans
      // l'espace mais en amont sur le chemin (l'attache d'une queue) ne bouge pas.
      const at=j<libre?FIXE:{...this.attache(chaine,centre,gain)}
      // Entrée progressive sur trois rangs : pas d'arête étirée entre un rang fixe et un rang libre.
      if(j>=libre)at.e=Math.min(at.e,(j-libre+1)/3)
      dernier=at
      const t=j/(n-1)
      // Renflements des croisements, calibre irrégulier des locks.
      const gonfle=style==='tresse'?1+.13*(j%2?1:-1)*(j>0&&j<n-1?1:0):style==='lock'?1+.1*sin(j*2.3+alea*40):1
      const tour=style==='tresse'?.46*(j%2):style==='vanille'?j*.9+alea*6:0
      for(let k=0;k<facettes;k++){
        const a=k*tau/facettes+tour
        const nn=add([normal[0]*cos(a),normal[1]*cos(a),normal[2]*cos(a)],binormal,sin(a))
        const r=rayons[j]*gonfle*(style==='vanille'?1+.16*cos(2*(a-tour)):1)
        const p=add(centre,nn,r)
        // Modelé peint : creux de la racine, croisements, sillon des deux brins.
        let ombre=racine+(1-racine)*clamp01(t*3.2)
        if(style==='tresse')ombre*=(j%2?1.14:.8)+.14*cos(2*a+3*j)
        else if(style==='vanille')ombre*=.86+.2*cos(2*(a-tour))
        else if(style==='lock')ombre*=.92+.12*sin(j*1.7+k*2.1+alea*30)
        else ombre*=.93+.1*cos(a)
        // Direction de la fibre : l'axe, incliné d'un croisement à l'autre pour les tresses.
        const penche=style==='tresse'?(j%2?.45:-.45):style==='vanille'?.55:0
        const side=croix(nn,axe)
        const fibre=norme(add(axe,side,penche))
        const anneau=j===bague
        this.sommet(l,p,nn,anneau?or:null,anneau?1:ton*ombre,fibre,alea,at)
      }
      if(j)this.relier(l,facettes)
    }
    if(rond){
      // Bout arrondi : un sommet au pôle ferme le tube.
      const fin=chemin[n-1],axe=norme(sub(fin,chemin[n-2])),at=dernier
      const pole=this.sommet(l,add(fin,axe,rayons[n-1]*.8),axe,null,ton*.95,axe,alea,at)
      for(let k=0;k<facettes;k++)l.indices.push(pole-facettes+k,pole-facettes+(k+1)%facettes,pole)
    }
  }
  /**
   * Touffe : dôme posé sur la masse. Les normales sont tirées vers celles de
   * la masse (`fonte`), pour un volume d'un seul tenant plutôt que des boules.
   */
  touffe(c:V3,axe:V3,r:number,h:number,o:{segments?:number,ton?:number,fonte?:number,centre?:V3,alea?:number,at?:Attache,ancre?:number,rgb?:V3|null}={}){
    const {segments=6,ton=1,fonte=.5,centre=c,alea=this.hasard(),at=FIXE,ancre=.4,rgb=null}=o
    const l=this.masse,n=norme(axe)
    const u=norme(croix(n,Math.abs(n[1])<.9?[0,1,0]:[1,0,0])),v=croix(n,u)
    const phase=alea*tau
    const rangs=[[-.38,1,.56],[.22,.95,.86],[.72,.62,1.06]] as const
    for(const [k,[haut,large,clair]] of rangs.entries()){
      for(let s=0;s<segments;s++){
        const a=phase+s*tau/segments+(k%2)*Math.PI/segments
        const rr=r*large*(1+.11*sin(3*a+alea*17)+.07*cos(5*a+k))
        const dir=add([u[0]*cos(a),u[1]*cos(a),u[2]*cos(a)],v,sin(a))
        const p=add(add(c,dir,rr),n,h*haut-(k===0?h*ancre:0))
        const propre=norme(add(dir,n,k===0?.25:k===1?.9:2.2))
        const masse=norme(sub(p,centre))
        const nn=norme(add([propre[0]*(1-fonte),propre[1]*(1-fonte),propre[2]*(1-fonte)],masse,fonte))
        // Cheveux crépus : la fibre tourne autour de la touffe.
        const fibre=norme(add(croix(n,dir),n,.35))
        this.sommet(l,p,nn,rgb,ton*clair*(.95+.1*sin(a*2+alea*9)),fibre,alea,at)
      }
      if(k)this.relier(l,segments)
    }
    const sommet=this.sommet(l,add(c,n,h),norme(add([n[0]*(1-fonte),n[1]*(1-fonte),n[2]*(1-fonte)],norme(sub(add(c,n,h),centre)),fonte)),rgb,ton*1.1,u,alea,at)
    for(let s=0;s<segments;s++)l.indices.push(sommet-segments+s,sommet-segments+(s+1)%segments,sommet)
  }
  /** Coque ellipsoïdale : latitudes de `bas` à `haut` (en radians), teinte par sommet. */
  coque(c:V3,[w,h,d]:V3,segments:number,bandes:number,o:{bas?:number,haut?:number,ton?:(lat:number,a:number,p:V3)=>number,rgb?:(p:V3)=>V3|null,grain?:number,at?:(p:V3)=>Attache,alea?:number}={}){
    const {bas=-Math.PI/2,haut=Math.PI/2,ton=()=>1,rgb=()=>null,grain=0,at=()=>FIXE,alea=.5}=o
    const l=this.masse
    for(let j=0;j<=bandes;j++){
      const lat=bas+(haut-bas)*j/bandes
      for(let k=0;k<segments;k++){
        const a=k*tau/segments
        const q=1+grain*sin(a*7+j*1.3)*cos(a*5-j*2)*cos(lat)
        const n:V3=[sin(a)*cos(lat),sin(lat),cos(a)*cos(lat)]
        const p:V3=[c[0]+n[0]*w*q,c[1]+n[1]*h*q,c[2]+n[2]*d*q]
        const nn=norme([n[0]/w,n[1]/h,n[2]/d])
        // Fibre couchée le long des méridiens, du sommet vers le bord.
        const fibre=norme([sin(a)*sin(lat),-cos(lat),cos(a)*sin(lat)])
        this.sommet(l,p,nn,rgb(p),ton(lat,a,p),fibre,alea,at(p))
      }
      if(j)this.relier(l,segments)
    }
  }
  /**
   * Carte de mèche : un quadrilatère de `long` × `large` mètres, de la racine
   * `p` vers `dir`, étalé le long de `travers`. `vignette` : case de l'atlas.
   */
  carte(p:V3,dir:V3,travers:V3,long:number,large:number,vignette:number,o:{at?:Attache,ton?:number,normale?:V3,alea?:number}={}){
    const {at=FIXE,ton=.55,alea=this.hasard()}=o
    const l=this.cartes,n=o.normale??norme(croix(travers,dir))
    const x=vignette%4,y=Math.floor(vignette/4)
    const u0=(x*64+1)/256,u1=((x+1)*64-1)/256,v0=(y*128+1)/256,v1=((y+1)*128-1)/256
    const coins:[number,number][]=[[-.5,0],[.5,0],[.5,1],[-.5,1]]
    const base=l.positions.length/3
    for(const [a,b] of coins)
      this.sommet(l,add(add(p,travers,a*large),dir,b*long),n,null,ton,dir,alea,at,a<0?u0:u1,b?v1:v0)
    l.indices.push(base,base+1,base+2,base,base+2,base+3)
  }
  /**
   * Grille posée sur le crâne : rangées de points, normales et couleurs
   * linéaires. Ses sommets portent une fibre de -2 : le shader d'encre les
   * dessine comme la peau, sans reflet de cheveux.
   */
  grille(points:V3[][],normales:V3[][],couleurs:V3[][]){
    const l=this.voile,n=points[0].length
    for(const [j,rang] of points.entries()){
      for(const [k,p] of rang.entries()){
        const c=couleurs[j][k],q=normales[j][k]
        l.positions.push(p[0],p[1],p[2]);l.normals.push(q[0],q[1],q[2])
        l.colors.push(Math.min(1,c[0]),Math.min(1,c[1]),Math.min(1,c[2]),1)
        l.fibres.push(0,1,0,-2);l.os.push(0,0,0,0);l.poids.push(1,0,0,0);l.uvs.push(0,0)
      }
      if(j){
        const b=l.positions.length/3-n
        for(let k=0;k<n-1;k++)l.indices.push(b-n+k,b-n+k+1,b+k,b+k,b-n+k+1,b+k+1)
      }
    }
  }
  /** Nombre de triangles de la masse, hors coque d'encre. */
  get triangles(){return (this.masse.indices.length+this.cartes.indices.length+this.voile.indices.length)/3}
}
