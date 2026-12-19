import {english,onLanguageChange} from '../../i18n.ts'
// Famille « interface », partie pure : le minutage commun des annonces
// d'écran (bandeau de but, bandeau d'équipe, carte de spéciale), le son
// du bandeau et le placement des bulles du public. Le DOM est dans
// ../ecran.ts, le dessin des bulles dans ../calque/interface.ts.
import { famille } from '../catalogue.ts'
import { SON } from '../sons.ts'

/** Entrée et sortie de toute annonce d'écran, en secondes (reprises par effets.css). */
export const ENTREE=.18,SORTIE=.26
/** Bandeau de but : âges du but où il entre et où il a disparu. */
export const BUT={entree:.43,fin:1.25}
/** Carte de spéciale : durée en pas de jeu (120 par seconde), sortie comprise. */
export const CARTE={ticks:108,sortie:31}
/** Cris du bandeau de but, un par variante de célébration. */
const cris=()=>english?['It’s in!', 'Back of the net!', 'What a goal!', 'Get in!', 'Here we go!']:['Ça rentre !','Dedans !','Quel but !','Ça y est !','On est là !']
export const CRIS=cris()
onLanguageChange(()=>Object.assign(CRIS,cris()))
/** 0 caché, 1 entré ou tenu, 2 en sortie. */
export function phaseDuBut(age:number){
  return age>=BUT.entree&&age<BUT.fin?(age<BUT.fin-SORTIE?1:2):0
}
/** Même découpage pour la carte, en pas de jeu depuis le départ de la spéciale. */
export function phaseDeCarte(ticks:number){
  return ticks>=0&&ticks<CARTE.ticks?(ticks<CARTE.ticks-CARTE.sortie?1:2):0
}

// Bulles du public. La bulle vise un point idéal (au-dessus d'un
// spectateur, ou le bord d'écran le plus proche de sa tribune) puis glisse
// par pas entiers jusqu'à ne toucher ni le ballon, ni le porteur, ni un
// élément de l'interface. Les pas sont essayés du plus proche au plus loin.
const COLONNES=[0,1,-1,2,-2,3,-3,4,-4],RANGS=[0,1,-1,2,3,4,5,6]
/** Pas essayés, du moins coûteux au plus coûteux : colonne, rang. Descendre dans le terrain coûte plus que longer la tribune. */
export const PAS=(()=>{
  const all:number[][]=[]
  for(const i of COLONNES)for(const j of RANGS)all.push([i,j,Math.abs(i)+(j<0?1.3:1.7)*Math.abs(j)])
  all.sort((a,b)=>a[2]-b[2])
  return Int8Array.from(all.flatMap(([i,j])=>[i,j]))
})()
/** Marge autour des zones à éviter et marge d'écran, en pixels CSS. */
export const MARGE=4,BORD=8
/** Une bulle déjà posée garde sa place tant qu'un pas libre n'est pas plus proche de ce nombre de rangs. */
export const TENUE=6
/** Zones à éviter : `n` rectangles x0,y0,x1,y1 à la suite. */
export type Zones={data:Float32Array;n:number}
export const zones=(capacity=32):Zones=>({data:new Float32Array(capacity*4),n:0})
export function zone(z:Zones,x0:number,y0:number,x1:number,y1:number){
  if(z.n*4>=z.data.length||!(x1>x0)||!(y1>y0))return
  const i=z.n++*4
  z.data[i]=x0;z.data[i+1]=y0;z.data[i+2]=x1;z.data[i+3]=y1
}
/** Surface commune entre la bulle et les zones, en pixels carrés (0 : rien n'est couvert). */
export function couvert(z:Zones,x0:number,y0:number,x1:number,y1:number){
  let sum=0
  const d=z.data
  for(let k=0;k<z.n;k++){
    const i=k*4
    const w=Math.min(x1,d[i+2]+MARGE)-Math.max(x0,d[i]-MARGE),h=Math.min(y1,d[i+3]+MARGE)-Math.max(y0,d[i+1]-MARGE)
    if(w>0&&h>0)sum+=w*h
  }
  return sum
}
/** Résultat du placement : centre, bas de la bulle, pas retenu, surface encore couverte. */
export type Place={x:number;y:number;pas:number;couvert:number}
export const place=():Place=>({x:0,y:0,pas:0,couvert:0})
// Essai en cours : centre et bas, sans objet créé.
const essai=new Float32Array(2)
function essaie(k:number,w:number,h:number,bw:number,bh:number,ix:number,iy:number,z:Zones){
  essai[0]=Math.max(BORD+bw*.5,Math.min(w-BORD-bw*.5,ix+PAS[k*2]*(bw*.55+12)))
  essai[1]=Math.max(BORD+bh,Math.min(h-BORD,iy+PAS[k*2+1]*(bh+14)))
  return couvert(z,essai[0]-bw*.5,essai[1]-bh,essai[0]+bw*.5,essai[1])
}
/**
 * Place une bulle de `bw`×`bh` dont le bas vise (`ix`,`iy`). `garde` est
 * le pas retenu à l'image précédente (-1 si aucun) : il est gardé tant
 * qu'il reste libre et qu'aucune place nettement plus proche ne s'est
 * libérée, pour que la bulle ne saute pas d'une image à l'autre.
 */
export function placeBulle(out:Place,w:number,h:number,bw:number,bh:number,ix:number,iy:number,z:Zones,garde:number){
  const n=PAS.length>>1
  let best=0,least=1e12,free=-1
  for(let k=0;k<n;k++){
    const c=essaie(k,w,h,bw,bh,ix,iy,z)
    if(c<least){least=c;best=k;out.x=essai[0];out.y=essai[1]}
    if(!c){free=k;break}
  }
  if(garde>=0&&garde<n&&garde!==best&&(free<0||garde-free<=TENUE)&&!essaie(garde,w,h,bw,bh,ix,iy,z)){
    best=garde;least=0;out.x=essai[0];out.y=essai[1]
  }
  out.pas=best;out.couvert=least
  return out
}

// Le bandeau de but a son souffle, joué à l'image où il entre. Le
// bandeau d'équipe et la carte de spéciale n'en ont pas : leurs moments
// sonnent déjà (impulsions du club, départ de la spéciale).
const sonne=new Uint8Array(1)
famille({
  name:'interface',
  frame(ctx){
    const p=phaseDuBut(ctx.goal)
    if(p===1&&!sonne[0])ctx.cue(SON.bandeau,0,1)
    sonne[0]=p?1:0
  },
  reset(){sonne[0]=0}
})
