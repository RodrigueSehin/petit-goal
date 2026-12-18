// Sons des effets. Une recette par nom, synthétisée avec les deux
// générateurs du bus « effets » de sound.ts (note glissée et bruit
// filtré). sound.ts vide la file à chaque mise à jour. Module pur.
import { drain,son } from './catalogue.ts'

export type Tone=(x:number,at:number,hz:number,to:number,level:number,tail:number)=>void
export type Hiss=(x:number,at:number,hz:number,level:number,tail:number)=>void
export type Sound=(x:number,level:number,tone:Tone,hiss:Hiss)=>void
const sounds=new Map<string,Sound>()
/** Déclare un son d'effet et rend l'identifiant à passer à `ctx.cue`. */
export function sonEffet(name:string,play:Sound){
  sounds.set(name,play)
  return son(name)
}
export const nomsDesSons=()=>[...sounds.keys()]
/** Appelé par sound.ts : joue les sons demandés par les effets depuis la dernière image. */
export function effectCues(tone:Tone,hiss:Hiss){
  drain((name,x,level)=>sounds.get(name)?.(x,level,tone,hiss))
}

// Palette : un son par famille d'effets. Les familles demandent ces
// identifiants avec `ctx.cue(SON.x, positionX, niveau 0–1)`. Les sons de
// frappe, de montant, de tacle, de filet et la montée des spéciales
// existent déjà dans sound.ts et specials/sound.ts : ceux-ci ne sont
// que l'accent qui manquait, joué à la même image que l'effet.
// Niveaux bas : ils passent sous le public et la musique (docs/mixage.md).
export const SON={
  /** Accent d'une frappe puissante ordinaire. */
  frappe:sonEffet('frappe',(x,v,tone,hiss)=>{tone(x,0,240,90,.12*v,.09);hiss(x,0,2400,.1*v,.05)}),
  /** Arrêt du gardien, interception, duel gagné. */
  contact:sonEffet('contact',(x,v,tone,hiss)=>{tone(x,0,150,70,.16*v,.12);hiss(x,.004,900,.12*v,.08)}),
  /** Geste technique réussi. */
  geste:sonEffet('geste',(x,v,tone,hiss)=>{hiss(x,0,3200,.07*v,.07);tone(x,.03,660,880,.05*v,.08)}),
  /** Petit combo réussi. */
  combo:sonEffet('combo',(x,v,tone)=>{tone(x,0,520,524,.07*v,.1);tone(x,.07,780,784,.07*v,.14)}),
  /** Départ d'un combo d'équipe. */
  equipe:sonEffet('equipe',(x,v,tone,hiss)=>{tone(x,0,196,392,.1*v,.22);hiss(x,.02,1500,.07*v,.2)}),
  /** Départ d'une spéciale de champ (l'élan est déjà joué par specials/sound.ts). */
  depart:sonEffet('depart',(x,v,tone,hiss)=>{tone(x,0,310,110,.14*v,.12);hiss(x,0,2800,.1*v,.06)}),
  /** Arrivée d'une spéciale : au but, sur le gardien, au montant ou au sol. */
  arrivee:sonEffet('arrivee',(x,v,tone,hiss)=>{tone(x,0,130,60,.15*v,.18);hiss(x,.01,700,.1*v,.14)}),
  /** Spéciale de gardien : défensive, sourde. */
  gardien:sonEffet('gardien',(x,v,tone,hiss)=>{tone(x,0,98,196,.13*v,.26);hiss(x,.03,520,.07*v,.2)}),
  /** Éclatement du but. */
  but:sonEffet('but',(x,v,tone,hiss)=>{hiss(x,0,1800,.13*v,.3);tone(x,.02,392,784,.08*v,.3)}),
  /** Tribune : drapeaux, papiers, fumigènes. */
  tribune:sonEffet('tribune',(x,v,_tone,hiss)=>{hiss(x,0,600,.06*v,.7);hiss(x,.2,2200,.04*v,.5)}),
  /** Tension avant un penalty. */
  tension:sonEffet('tension',(x,v,tone)=>{tone(x,0,62,58,.14*v,.16);tone(x,.3,62,58,.1*v,.16)}),
  /** Bandeau ou annonce qui entre à l'écran. */
  bandeau:sonEffet('bandeau',(x,v,_tone,hiss)=>{hiss(x,0,1200,.05*v,.16)})
}
