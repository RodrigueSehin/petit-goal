// Crâne, lisière et cuir chevelu.
// Repère « tête » : coordonnées locales de l'os Head (origine au pivot du
// cou, y vers le haut, z vers le visage), divisées par l'échelle de l'os.
// Les huit têtes de base y ont le même crâne à 5 mm près (sonde par lancer
// de rayons sur motion.glb), ce qui donne une implantation commune.
import { channels, member, type Member } from '../squads.ts'

export type V3=[number,number,number]
const rad=Math.PI/180
export const clamp01=(x:number)=>Math.min(1,Math.max(0,x))
export const lisse=(a:number,b:number,x:number)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t)}
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t

/** Centre du crâne dans le repère tête. */
export const CENTRE:V3=[0,.27,-.01]
/** Échelle moyenne de l'os Head, quand le nœud n'est pas disponible. */
export const ECHELLE:V3=[.887,.913,.897]

/** Azimut en degrés, 0 devant, 90 sur le côté, 180 derrière (symétrique). */
export const azimut=(x:number,z:number)=>Math.atan2(Math.abs(x),z)/rad

/** Rayon de la calotte depuis CENTRE, pour une direction unitaire. */
export function rayon(dx:number,dy:number,dz:number){
  const e=Math.asin(Math.max(-1,Math.min(1,dy)))/rad,az=azimut(dx,dz)
  const dos=lisse(95,165,az),face=1-lisse(20,70,az)
  if(e>=60)return mix(.263,.248,(e-60)/30)
  if(e>=28)return .263+.005*dos+.012*face*(1-lisse(30,46,e))
  // sous l'équateur du crâne : front et tempes en retrait, occiput plein
  return mix(.243+.016*dos-.006*face,.263+.005*dos+.012*face,lisse(-5,28,e))
}
/** Point de la calotte dans la direction (azimut signé, élévation), décollé de `recul` mètres. */
export function surCrane(az:number,el:number,recul=0):{p:V3,n:V3}{
  const c=Math.cos(el*rad),n:V3=[Math.sin(az*rad)*c,Math.sin(el*rad),Math.cos(az*rad)*c]
  const r=rayon(n[0],n[1],n[2])+recul
  return {p:[CENTRE[0]+n[0]*r,CENTRE[1]+n[1]*r,CENTRE[2]+n[2]*r],n}
}

// Hauteur de la lisière (bord bas de la calotte) selon l'azimut : front haut,
// golfes des tempes, patte devant l'oreille, contour de l'oreille, nuque.
const LISIERE=[.386,.374,.345,.312,.279,.258,.24,.197,.17,.146,.137,.138,.14]
export function lisiere(az:number){
  const t=Math.min(179.999,Math.max(0,az))/15,i=Math.floor(t)
  return mix(LISIERE[i],LISIERE[i+1],t-i)
}
/** Hauteur au-dessus de la lisière, en mètres du repère tête. */
export const auDessus=(x:number,y:number,z:number)=>y-lisiere(azimut(x,z))

const lin=(v:number)=>v<=10?v/3294.6:Math.pow((v/255+.055)/1.055,2.4)
export const lineaire=(couleur:string)=>channels(couleur).map(lin) as V3

// Luminance du pigment sombre de la calotte du GLB (violet presque noir).
// Les teintures plus claires sont ramenées vers ce niveau sur le crâne et,
// moins fortement, sur les mèches : chaque personnage garde la tête foncée
// qu'il avait avant, la teinture se lit dans les reflets et les mèches.
const lum=(c:V3)=>.299*c[0]+.587*c[1]+.114*c[2]
/** Pigment de la calotte du GLB (couleur linéaire). */
export const PIGMENT:V3=[.035,.016,.043]
/** Teinte des mèches : la teinture, assombrie si elle est claire. */
export function teinteMeches(dye:string):V3{
  // Teinture claire : la mèche garde sa teinte (roux, magenta), à peine assombrie.
  const t=lineaire(dye),l=lum(t),k=l>.028?Math.pow(.028/l,.5):1
  return t.map(v=>Math.max(.004,v*k)) as V3
}
/** Teinte du crâne : la teinture ramenée au niveau du pigment de la calotte. */
export function teinteCalotte(dye:string):V3{
  const t=lineaire(dye),l=lum(t),k=l>.0165?.0165/l:1
  // Teinture claire : le crâne prend surtout le violet presque noir du modèle d'origine.
  const f=l>.0165?.65:0
  return t.map((v,i)=>mix(v*k,PIGMENT[i]*.8,f)) as V3
}

/**
 * Fondu du taper : des cheveux ras foncés jusqu'à la lisière (55 % de couverture
 * au bord, 30 % à 3 mm dessous, la peau à 9 mm), pleins à 40 mm au-dessus.
 * Jamais de bande couleur peau : le fondu se joue au ras de la nuque et des tempes.
 */
export function fonduTaper(d:number){
  const P=[[-.009,0],[-.003,.3],[.004,.55],[.015,.75],[.03,.92],[.04,1]]
  if(d<=P[0][0])return 0
  for(let i=1;i<P.length;i++)if(d<=P[i][0])return mix(P[i-1][1],P[i][1],(d-P[i-1][0])/(P[i][0]-P[i-1][0]))
  return 1
}

// Densité de cheveux sur la calotte, de 0 (peau) à 1 (cheveux serrés).
// d : hauteur au-dessus de la lisière ; az : azimut (0 devant).
export function densite(coupe:Member['hair'],d:number,az:number){
  switch(coupe){
    // Taper : fondu court aux tempes et à la nuque, front net. Les rangs de
    // la calotte sont espacés de 25 à 150 mm : l'interpolation entre eux
    // donne un fondu doux, qui reste foncé (55 % de couverture à la lisière).
    case 'taper':return mix(fonduTaper(d),1,1-lisse(34,64,az))
    // Nattes collées : la calotte reste sombre entre les rangées.
    case 'cornrows':return .82
    // Toutes les autres coupes : la calotte entière est couverte, comme avant.
    default:return 1
  }
}

/** Peinture du cuir chevelu pour un profil : densité → couleur linéaire. */
export function teinteCuir(m:Member){
  const peau=lineaire(m.skin),teinte=teinteCalotte(m.dye)
  const coupe=m.hair
  // Sous 0,019 de luminance le shader d'encre traite un pigment comme un
  // trait et ne l'éclaire plus : la calotte reste juste au-dessus.
  const leve=Math.max(1.3,.0215/Math.max(1e-4,lum(teinte)))
  return (x:number,y:number,z:number,eclat=1,grain=0):V3=>{
    const az=azimut(x,z),k=clamp01(densite(coupe,auDessus(x,y,z),az)+grain)
    // Les cheveux ras assombrissent la peau avant de la couvrir.
    const s=1-.22*k,t=leve*Math.max(1,mix(1,eclat,k*k))
    return [mix(peau[0]*s,teinte[0]*t,k),mix(peau[1]*s,teinte[1]*t,k),mix(peau[2]*s,teinte[2]*t,k)]
  }
}

/** Échelle de l'os Head d'un personnage, lue sur le graphe quand il existe. */
export function echelleTete(noeud:{parent?:any,name?:string,getLocalScale?:()=>{x:number,y:number,z:number}}|null|undefined,id:number):V3{
  let racine:any=noeud
  while(racine?.parent)racine=racine.parent
  const tete=racine?.findByName?.('P'+id+'_Head')??racine?.findByName?.('Head')
  const s=tete?.getLocalScale?.()
  return s&&s.x>.5?[s.x,s.y,s.z]:ECHELLE
}

/**
 * Recolore la calotte du maillage de tête : pigments sombres au-dessus de la
 * lisière. Positions d'origine du GLB, relatives au pivot de la tête, en
 * mètres du monde ; couleurs linéaires 0..1. Rend undefined hors calotte.
 */
export function cuirChevelu(noeud:any,id:number){
  const m=member(id),s=echelleTete(noeud,id),peindre=teinteCuir(m),fondu=m.hair==='taper'
  const vers=(x:number,y:number,z:number)=>{
    const hx=x/s[0],hy=y/s[1],hz=z/s[2],dx=hx-CENTRE[0],dy=hy-CENTRE[1],dz=hz-CENTRE[2],l=Math.hypot(dx,dy,dz)||1
    return {hx,hy,hz,dx:dx/l,dy:dy/l,dz:dz/l,l,az:azimut(hx,hz),d:hy-lisiere(azimut(hx,hz))}
  }
  // Bande du fondu derrière les oreilles, de 30 mm sous la lisière à 75 mm au-dessus.
  const bande=(v:ReturnType<typeof vers>)=>fondu&&v.az>100&&v.d>-.03&&v.d<.075
  const peint=(x:number,y:number,z:number,r:number,g:number,b:number):V3|undefined=>{
    const v=vers(x,y,z),{hx,hy,hz,az}=v
    // Taper : le rebord rentré (dessus, dessous et coque d'encre) et le trait
    // brun de la nuque prennent la couleur du fondu, sans trait ni liseré clair.
    const sombre=r<.06&&g<.04&&b<.13
    if(bande(v)&&(v.d<.02||!sombre)&&!(az<116&&v.l>rayon(v.dx,v.dy,v.dz)+.022)){
      // Toute la bande prend la teinte du fondu, peau sous la calotte comprise
      // (elle affleurerait en losanges clairs). Sommet du rebord rentré sous la
      // lisière : il se range au niveau de la lisière et en prend la teinte.
      const rentre=v.l>rayon(v.dx,v.dy,v.dz)+.001
      return peindre(hx,rentre?Math.max(hy,hy-v.d-.002):hy,hz,1)
    }
    if(!(r<.06&&g<.04&&b<.13))return
    if(hy<.1||auDessus(hx,hy,hz)<-.03)return
    // Les traits des oreilles dépassent du crâne : ils gardent leur encre.
    if(az>68&&az<116&&hy<.3&&v.l>rayon(v.dx,v.dy,v.dz)+.017)return
    // Le modelé des mèches sculptées dans la calotte est conservé.
    const eclat=Math.min(1.5,Math.max(.72,(r+g+b)/.083))
    return peindre(hx,hy,hz,eclat)
  }
  /**
   * Taper : le rebord du bas de la calotte (un anneau qui sort de 7 à 18 mm,
   * avec ses deux pointes au-dessus des oreilles et sa coque d'encre) est
   * rentré à 1 mm du crâne : la masse sombre suit le crâne sans marche. Rend la position
   * corrigée, dans le repère de l'appel, ou undefined.
   */
  const rentrer=(x:number,y:number,z:number):V3|undefined=>{
    const v=vers(x,y,z)
    if(!bande(v))return
    const cible=rayon(v.dx,v.dy,v.dz)+.001
    if(v.l<=cible)return
    return [(CENTRE[0]+v.dx*cible)*s[0],(CENTRE[1]+v.dy*cible)*s[1],(CENTRE[2]+v.dz*cible)*s[2]]
  }
  return Object.assign(peint,{rentrer})
}
