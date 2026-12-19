// Catalogue des effets nommés. Une famille déclare ses recettes ici ;
// tout le reste du jeu les joue par leur nom. Module pur.
import type { Pool } from './pool.ts'
import type { Ribbons } from './ribbons.ts'
import type { Feel } from './feel.ts'
import type { Rng } from './rng.ts'
import type { Budget } from './quality.ts'
import type { Moment } from './moments.ts'
import type { Match } from '../match.ts'

/** Où et comment jouer une recette. Objet réutilisé : ne pas le garder. */
export type At={x:number;y:number;z:number
  /** Direction (souvent la vitesse du ballon, normalisée ou non). */ dx:number;dy:number;dz:number
  /** Teinte principale et teinte d'appoint, 0–1. */ r:number;g:number;b:number;r2:number;g2:number;b2:number
  /** Intensité 0–1 et échelle. */ power:number;scale:number
  /** Identifiant libre : joueur, club, signature… */ id:number}
/** Mise en scène de l'image courante, fournie par scene.ts. */
export type Stage={
  /** Vue choisie : 0 trois quarts, 1 dessus, 2 côté. */ view:number
  /** Joueur mis en avant par la célébration et variante de célébration. */ hero:number;variant:number
  /** Position affichée du ballon (dans le filet après un but). */ bx:number;by:number;bz:number
  /** Glissade de célébration en cours, et son point au sol. */ slide:boolean;slideX:number;slideZ:number
  /** Séance ou penalty en cours ; démonstration de galerie (-1 sinon) ; leçon d'entraînement (-1 sinon). */ penalty:boolean;demo:number;lesson:number
  /** Partenaire visé par la passe, -1 sinon. */ partner:number
  /** Secousse demandée par la réalisation des tirs au but (0–1) et âge de la prise. */ trauma:number;takeAge:number
}
/** Ce qu'une recette ou une famille reçoit. Objet réutilisé d'une image à l'autre. */
export type Ctx={
  pool:Pool;ribbons:Ribbons;feel:Feel;rng:Rng;budget:Budget
  m:Match
  /** Pas de temps des effets (ralenti compris) et horloge des effets. */ dt:number;time:number
  night:boolean;top:boolean;portrait:boolean;reduced:boolean
  /** Âge du but en cours, 0 hors but. */ goal:number
  /** Charge locale 0–1 de la spéciale en préparation. */ charge:number
  /** Ce que la scène sait et que le match ne dit pas. Lecture seule. */ scene:Stage
  /** Nombre de particules après réglage de qualité (au moins 1 si count>0). */ n:(count:number)=>number
  /** Demande un son d'effet par son nom, à la position x du terrain. */ cue:(id:number,x:number,level?:number)=>void
  /** Joue une recette du catalogue. */ play:(name:string,at:At)=>void
  /** Brouillon de position, remis à zéro à chaque appel. */ at:()=>At
}
export type Recipe=(ctx:Ctx,at:At)=>void
export type Famille={
  name:string
  /** Appelé pour chaque moment détecté. Le hasard est déjà semé pour ce moment. */ on?:(ctx:Ctx,moment:Moment)=>void
  /** Appelé à chaque image, après les moments. */ frame?:(ctx:Ctx)=>void
  /** Nouveau match, reprise ou changement d'écran. */ reset?:()=>void
}
const recipes=new Map<string,Recipe>(),families:Famille[]=[]
export function effet(name:string,recipe:Recipe){
  if(recipes.has(name))throw Error('Effet déjà déclaré : '+name)
  recipes.set(name,recipe)
  return name
}
export const recette=(name:string)=>recipes.get(name)
export const nomsDesEffets=()=>[...recipes.keys()]
export function famille(f:Famille){families.push(f);return f}
export const familles=()=>families

// Sons d'effets : une file fixe que sound.ts vide à chaque mise à jour.
const cueNames:string[]=[]
export function son(name:string){
  const known=cueNames.indexOf(name)
  return known>=0?known:cueNames.push(name)-1
}
export const nomDuSon=(id:number)=>cueNames[id]
export const CUES=12
export const cues={id:new Int16Array(CUES),x:new Float32Array(CUES),level:new Float32Array(CUES),count:0,stale:false}
export function cue(id:number,x:number,level=1){
  if(cues.count>=CUES)return
  cues.id[cues.count]=id;cues.x[cues.count]=x;cues.level[cues.count]=level;cues.count++
}
/** Rend chaque son demandé depuis le dernier appel, puis vide la file. */
export function drain(play:(name:string,x:number,level:number)=>void){
  for(let i=0;i<cues.count;i++)play(cueNames[cues.id[i]],cues.x[i],cues.level[i])
  cues.count=0;cues.stale=false
}
/** Début d'image : un son que personne n'a joué (son coupé, pause) ne s'accumule pas. */
export function expire(){
  if(cues.stale)cues.count=0
  cues.stale=true
}
