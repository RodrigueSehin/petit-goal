// Cartes de mèches : quelques fibres dessinées au bord des coiffures. L'atlas
// est fabriqué ici, à l'exécution (aucune image tierce) : huit vignettes de
// 64 × 128 texels dans une texture 256 × 256, couverture en dégradé doux sur
// trois texels pour que la découpe par alpha-à-couverture reste nette.
import * as pc from 'playcanvas'
import type { Coiffe } from './maillage.ts'
import { add, croix, norme } from './maillage.ts'
import { CENTRE, type V3, lisiere, surCrane } from './crane.ts'

export const ATLAS=256
const COLONNES=4,LIGNES=2,LARGE=ATLAS/COLONNES,HAUT=ATLAS/LIGNES
/** Vignettes : 0 à 2 frisottis (petites boucles serrées), 3 et 4 mèches, 5 et 6 cheveux de lisière, 7 pointe de tresse. */
export const TUILES={ressort:[0,1,2],meche:[3,4],lisiere:[5,6],pointe:[7]} as const

type Trait={points:[number,number][],debut:number,fin:number}
const courbe=(f:(t:number)=>[number,number],debut:number,fin:number,n=40):Trait=>
  ({points:Array.from({length:n+1},(_,i)=>f(i/n)),debut,fin})

// Dessins en coordonnées de vignette : u de 0 à 1 en travers, v de 0 (racine) à 1 (pointe).
function dessins():Trait[][]{
  // Frisottis : petites boucles serrées, entassées vers la racine, plus rares vers le bord.
  const frisottis=(graine:number,nombre:number,taille:number)=>{
    let g=graine
    const alea=()=>(g=(g*16807)%2147483647)/2147483647
    return Array.from({length:nombre},(_,k)=>{
      const v=.12+.8*((k+.5)/nombre)**1.25,u=.22+.56*alea(),r=taille*(.75+.5*alea())*(1.1-.35*v)
      const depart=alea()*6.28,tour=4.2+1.6*alea()
      // Boucle ouverte : un arc de 240 à 330 degrés, en texels (la vignette fait 64 × 128).
      return courbe(t=>[u+r*Math.cos(depart+tour*t)/64,v+r*Math.sin(depart+tour*t)/128],3.4,2.2,18)
    })
  }
  const meche=(ecart:number,onde:number)=>[-1,0,1].map(k=>
    courbe(t=>[.5+k*ecart*t**1.4+onde*Math.sin(5*t+k),.03+(.94-.12*Math.abs(k))*t],2.4-.5*Math.abs(k),.8))
  const lisiere=(sens:number)=>[
    // Boucle de bord : part de la racine, s'arrondit et revient.
    courbe(t=>[.5+sens*(.34*Math.sin(2.6*t)-.1*t),.05+.8*Math.sin(1.9*t)*(1-.25*t)],2.3,.8),
    courbe(t=>[.42+sens*.2*Math.sin(3.1*t+.4),.05+.5*t],1.6,.7)]
  const pointe=[-2,-1,0,1,2].map(k=>courbe(t=>[.5+.11*k*t+.03*Math.sin(7*t+k),.02+(.95-.11*Math.abs(k))*t],2.2,.7))
  return [frisottis(11,7,8),frisottis(29,6,9.5),frisottis(47,5,12),meche(.3,.03),meche(.18,.06),lisiere(1),lisiere(-1),pointe]
}

/** Couverture de l'atlas : un octet par texel, 0 à 255. Sans périphérique, pour les tests. */
export function atlasCouverture(){
  const data=new Uint8Array(ATLAS*ATLAS)
  for(const [k,traits] of dessins().entries()){
    const x0=(k%COLONNES)*LARGE,y0=Math.floor(k/COLONNES)*HAUT
    for(const trait of traits){
      const pts=trait.points.map(([u,v])=>[u*LARGE,v*HAUT] as [number,number])
      for(let s=0;s<pts.length-1;s++){
        const [ax,ay]=pts[s],[bx,by]=pts[s+1],dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1e-9
        const demi=(trait.debut+(trait.fin-trait.debut)*s/(pts.length-1))/2
        const marge=demi+3.5
        for(let y=Math.max(1,Math.floor(Math.min(ay,by)-marge));y<=Math.min(HAUT-2,Math.ceil(Math.max(ay,by)+marge));y++)
          for(let x=Math.max(1,Math.floor(Math.min(ax,bx)-marge));x<=Math.min(LARGE-2,Math.ceil(Math.max(ax,bx)+marge));x++){
            const t=Math.max(0,Math.min(1,((x+.5-ax)*dx+(y+.5-ay)*dy)/l2))
            const d=Math.hypot(x+.5-ax-dx*t,y+.5-ay-dy*t)
            // Plein jusqu'à la demi-épaisseur, puis dégradé sur trois texels.
            const a=Math.round(255*Math.max(0,Math.min(1,1-(d-demi)/3)))
            const i=(y0+y)*ATLAS+x0+x
            if(a>data[i])data[i]=a
          }
      }
    }
  }
  return data
}

let atlas:pc.Texture|undefined
/** Texture de l'atlas, créée une fois par périphérique. */
export function atlasMeches(device:pc.GraphicsDevice){
  if(atlas&&atlas.device===device)return atlas
  const couverture=atlasCouverture()
  atlas=new pc.Texture(device,{name:'Mèches',width:ATLAS,height:ATLAS,format:pc.PIXELFORMAT_RGBA8,mipmaps:true,
    minFilter:pc.FILTER_LINEAR_MIPMAP_LINEAR,magFilter:pc.FILTER_LINEAR,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE})
  const px=atlas.lock() as Uint8Array
  for(let i=0;i<couverture.length;i++){px[4*i]=px[4*i+1]=px[4*i+2]=255;px[4*i+3]=couverture[i]}
  atlas.unlock()
  return atlas
}

/** Rectangle UV d'une vignette, rentré d'un texel. */
export function tuile(k:number):[number,number,number,number]{
  const x=k%COLONNES,y=Math.floor(k/COLONNES)
  return [(x*LARGE+1)/ATLAS,(y*HAUT+1)/ATLAS,((x+1)*LARGE-1)/ATLAS,((y+1)*HAUT-1)/ATLAS]
}

/** Cheveux de lisière : petites boucles couchées sur la peau, le long du front et des tempes. */
export function bordure(c:Coiffe,nombre:number,taille=.05){
  const h=c.hasard
  for(let k=0;k<nombre;k++){
    const cote=k%2?1:-1,az=cote*(12+62*((k>>1)+.5)/Math.ceil(nombre/2)+6*(h()-.5))
    const y=lisiere(Math.abs(az))+.004
    const el=Math.asin(Math.max(-.4,Math.min(.95,(y-CENTRE[1])/.262)))*180/Math.PI
    const {p,n}=surCrane(az,el,.005)
    // Vers le bas du visage, en suivant la courbe de la lisière.
    const travers=norme(croix(n,[0,1,0])),bas=norme(croix(travers,n))
    // La boucle plonge vers la peau du front, sous le surplomb de la calotte.
    const dir=norme(add(add([bas[0]*-1,bas[1]*-1,bas[2]*-1],travers,-.5*cote),n,-.45))
    const long=taille*(.8+.5*h())
    c.carte(p,dir,norme(croix(dir,n)),long,long*.7,TUILES.lisiere[cote>0?0:1],{normale:n,ton:.8})
  }
}
