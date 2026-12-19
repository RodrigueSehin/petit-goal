// Sons des effets. Une recette par nom, synthétisée avec les deux
// générateurs du bus « effets » de sound.ts (note glissée et bruit
// filtré). sound.ts vide la file à chaque mise à jour. Module pur.
// Niveaux, durées et carte des événements : docs/mixage.md et docs/sons.md,
// section « Effets (prompt 7) ». Mesure : scripts/effets/interface-sons.mjs.
import { drain,son } from './catalogue.ts'

export type Tone=(x:number,at:number,hz:number,to:number,level:number,tail:number)=>void
export type Hiss=(x:number,at:number,hz:number,level:number,tail:number)=>void
/** `k` : légère variation de hauteur (0,955 à 1,045), différente à chaque appel. */
export type Sound=(x:number,level:number,tone:Tone,hiss:Hiss,k:number)=>void
const sounds:Sound[]=[],names:string[]=[]
/** Déclare un son d'effet et rend l'identifiant à passer à `ctx.cue`. */
export function sonEffet(name:string,play:Sound){
  const id=son(name)
  sounds[id]=play;names[id]=name
  return id
}
export const nomsDesSons=()=>names.filter(Boolean)
export const recetteDuSon=(name:string)=>sounds[names.indexOf(name)]

// Variation de hauteur : un compteur par son parcourt cette table. Pas de
// hasard : le même enchaînement d'effets sonne pareil d'une partie à l'autre,
// et deux sons identiques de suite ne sont jamais à la même hauteur.
export const VARIATION=[1,1.045,.965,1.02,.955,1.035,.985]
/** Sons différents joués au plus pour une même image, identifiants suivis, écart minimal entre deux fois le même son (s). */
export const PAR_IMAGE=4,SUIVIS=96,ECART=.12
const turn=new Uint8Array(SUIVIS),last=new Float64Array(SUIVIS).fill(-9)
// [0] horloge de la lecture en cours, [1] sons encore permis pour cette image, [2] horloge de secours.
const pass=new Float64Array(3)
// Générateurs de la lecture en cours : aucune fermeture créée par image.
let toneNow:Tone,hissNow:Hiss
function play(name:string,x:number,level:number){
  const id=names.indexOf(name),recipe=sounds[id]
  // Deux familles qui demandent le même son pour le même instant ne l'empilent pas.
  if(!recipe||id>=SUIVIS||!(level>0)||pass[1]<=0||pass[0]-last[id]<ECART)return
  last[id]=pass[0];pass[1]--
  const k=VARIATION[turn[id]]
  turn[id]=(turn[id]+1)%VARIATION.length
  // Un niveau demandé au-dessus de 1 ne dépasse pas le plafond du mixage.
  recipe(x,level>1?1:level,toneNow,hissNow,k)
}
/**
 * Appelé par sound.ts : joue les sons demandés par les effets depuis la
 * dernière image. `now` est l'horloge du mixeur, en secondes ; sans elle,
 * chaque appel compte pour une image à 60 Hz.
 */
export function effectCues(tone:Tone,hiss:Hiss,now?:number){
  toneNow=tone;hissNow=hiss
  pass[2]+=1/60
  const t=now??pass[2]
  // Une horloge qui recule (nouveau match) ne bloque aucun son.
  if(t<pass[0])last.fill(-9)
  pass[0]=t;pass[1]=PAR_IMAGE
  drain(play)
}

// Palette : un son par famille d'effets. Les familles demandent ces
// identifiants avec `ctx.cue(SON.x, positionX, niveau 0–1)`. Les sons de
// frappe, de montant, de tacle, de filet et la montée des spéciales
// existent déjà dans sound.ts et specials/sound.ts : ceux-ci ne sont
// que l'accent qui manquait, joué à la même image que l'effet.
// Chaque recette : un transitoire (bruit bref), un corps (note glissée)
// et une queue courte. Aucune ne reprend la bande grave de `strike`.
// Niveaux bas : la somme des couches reste au quart de celle d'une
// frappe (−12 dB), et les sons du but restent sous le motif musical.
export const SON={
  /** Accent d'une frappe puissante ordinaire : claquement sec au-dessus du bruit de frappe. */
  frappe:sonEffet('frappe',(x,v,tone,hiss,k)=>{
    hiss(x,0,3600*k,.12*v,.05);tone(x,0,540*k,250,.055*v,.13);hiss(x,.018,2100*k,.05*v,.16)
  }),
  /** Arrêt du gardien, interception, duel gagné : « toc » mat. */
  contact:sonEffet('contact',(x,v,tone,hiss,k)=>{
    hiss(x,0,2600*k,.09*v,.04);tone(x,0,430*k,170,.12*v,.11);hiss(x,.012,1150*k,.045*v,.15)
  }),
  /** Geste technique réussi : souffle léger qui monte. */
  geste:sonEffet('geste',(x,v,tone,hiss,k)=>{
    hiss(x,0,3400*k,.07*v,.06);tone(x,.02,660*k,990*k,.045*v,.14);tone(x,.07,990*k,1320*k,.022*v,.12)
  }),
  /** Petit combo réussi : deux notes liées, la seconde une quinte au-dessus. */
  combo:sonEffet('combo',(x,v,tone,hiss,k)=>{
    hiss(x,0,2800*k,.04*v,.04);tone(x,0,523*k,523*k,.06*v,.16);tone(x,.075,784*k,784*k,.06*v,.2)
  }),
  /** Départ d'un combo d'équipe : poussée grave sous les impulsions du club. */
  equipe:sonEffet('equipe',(x,v,tone,hiss,k)=>{
    hiss(x,0,2400*k,.035*v,.04);tone(x,0,98*k,196*k,.075*v,.32);tone(x,.1,196*k,294*k,.03*v,.24)
  }),
  /** Départ d'une spéciale de champ (l'élan est déjà joué par specials/sound.ts). */
  depart:sonEffet('depart',(x,v,tone,hiss,k)=>{
    hiss(x,0,3000*k,.13*v,.05);tone(x,0,330*k,110,.13*v,.2);hiss(x,.02,1500*k,.05*v,.22)
  }),
  /** Arrivée d'une spéciale : au but, sur le gardien, au montant ou au sol. */
  arrivee:sonEffet('arrivee',(x,v,tone,hiss,k)=>{
    hiss(x,0,2600*k,.07*v,.03);tone(x,0,140*k,55,.16*v,.22);hiss(x,.01,800*k,.09*v,.16)
  }),
  /** Spéciale de gardien : défensive, sourde, sans aigu. */
  gardien:sonEffet('gardien',(x,v,tone,hiss,k)=>{
    hiss(x,0,420*k,.09*v,.06);tone(x,0,98*k,147*k,.14*v,.3);tone(x,.04,196*k,196*k,.05*v,.28)
  }),
  /** Éclatement du but : scintillement, sous le public et le motif musical. */
  but:sonEffet('but',(x,v,tone,hiss,k)=>{
    hiss(x,0,4200*k,.03*v,.05);tone(x,.01,523*k,1046*k,.028*v,.24);hiss(x,.04,2600*k,.028*v,.3)
  }),
  /** Tribune : drapeaux, papiers, fumigènes. Froissement long et très bas. */
  tribune:sonEffet('tribune',(x,v,_tone,hiss,k)=>{
    hiss(x,0,5200*k,.018*v,.08);hiss(x,.03,700*k,.05*v,.8);hiss(x,.16,2400*k,.03*v,.6)
  }),
  /** Tension avant un penalty : deux battements graves rapprochés. */
  tension:sonEffet('tension',(x,v,tone,hiss,k)=>{
    hiss(x,0,300*k,.04*v,.05);tone(x,0,66*k,52,.13*v,.18);tone(x,.15,82*k,60,.09*v,.16)
  }),
  /** Bandeau ou annonce qui entre à l'écran : souffle bref qui s'ouvre. */
  bandeau:sonEffet('bandeau',(x,v,tone,hiss,k)=>{
    hiss(x,0,700*k,.03*v,.1);hiss(x,.04,1800*k,.035*v,.12);tone(x,.05,392*k,523*k,.012*v,.12)
  })
}
/** Sons joués pendant le but : ils restent sous le motif musical (docs/mixage.md). */
export const SONS_DU_BUT=['but','tribune','bandeau']
