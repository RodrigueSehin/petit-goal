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

// Densité de cheveux sur la calotte, de 0 (peau) à 1 (cheveux serrés).
// d : hauteur au-dessus de la lisière ; az : azimut ; x : repère tête.
function densite(coupe:Member['hair'],d:number,az:number,x:number){
  const devant=1-lisse(38,72,az)
  // Les sommets de la calotte sont rares (un rang tous les 25 à 70 mm) : la
  // lisière des coupes pleines reste nette, comme le bord du maillage.
  const net=lisse(-.03,-.006,d)
  switch(coupe){
    // Dégradés : la peau à la lisière, les cheveux pleins plus haut ; front net.
    case 'court':return mix(lisse(-.012,.075,d),net,devant)
    // Taper : fondu bas, sur une douzaine de centimètres du modèle aux tempes et à la nuque.
    case 'taper':return mix(lisse(-.005,.125,d),net,devant*devant)
    case 'crête':{
      const bande=1-lisse(.062,.105,Math.abs(x))
      // Côtés courts et foncés, fondus à la lisière : la tête de Nono garde sa
      // calotte sombre, la bande médiane reste la plus dense.
      return Math.max(bande*net,.8*mix(lisse(-.005,.11,d),net,devant))
    }
    // Raies visibles : la peau se voit entre les rangées.
    case 'cornrows':return .42*net
    default:return net
  }
}

/** Peinture du cuir chevelu pour un profil : densité → couleur linéaire. */
export function teinteCuir(m:Member){
  const peau=lineaire(m.skin),teinte=lineaire(m.dye)
  const coupe=m.hair
  // Sous 0,019 de luminance le shader d'encre traite un pigment comme un
  // trait et ne l'éclaire plus : la calotte reste juste au-dessus.
  const lum=.299*teinte[0]+.587*teinte[1]+.114*teinte[2]
  const leve=Math.max(1.3,.0215/Math.max(1e-4,lum))
  return (x:number,y:number,z:number,eclat=1):V3=>{
    const az=azimut(x,z),k=densite(coupe,auDessus(x,y,z),az,x)
    // Les cheveux ras assombrissent la peau avant de la couvrir.
    const s=.97-.2*k,t=leve*Math.max(1,eclat)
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
  const m=member(id),s=echelleTete(noeud,id),peindre=teinteCuir(m)
  return (x:number,y:number,z:number,r:number,g:number,b:number):V3|undefined=>{
    if(!(r<.06&&g<.04&&b<.13))return
    const hx=x/s[0],hy=y/s[1],hz=z/s[2]
    if(hy<.1||auDessus(hx,hy,hz)<-.03)return
    // Les traits des oreilles dépassent du crâne : ils gardent leur encre.
    const az=azimut(hx,hz)
    if(az>68&&az<116&&hy<.3){
      const dx=hx-CENTRE[0],dy=hy-CENTRE[1],dz=hz-CENTRE[2],l=Math.hypot(dx,dy,dz)
      if(l>rayon(dx/l,dy/l,dz/l)+.017)return
    }
    // Le modelé des mèches sculptées dans la calotte est conservé.
    const eclat=Math.min(1.5,Math.max(.72,(r+g+b)/.083))
    return peindre(hx,hy,hz,eclat)
  }
}
