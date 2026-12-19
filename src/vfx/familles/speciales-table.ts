// Table des effets des 44 spéciales, indexée par l'identifiant de la
// signature (catalog.ts n'est pas touché). Chaque spéciale de champ a un
// couple ruban + semis qui n'appartient qu'à elle, une silhouette de
// sillage (droite, sinueuse, en vrille, large ou fine) et un rythme
// compté en mètres : il se lit sur une image fixe, en gris, et ne dépend
// ni du débit d'images ni du ralenti de la galerie.
import { catalog } from '../../specials/catalog.ts'
import { tint } from '../pool.ts'
import { ANNEAU,ANNEAU_FIN,ETOILE,ECLAT,TRAIT_VITESSE,CHEVRON,GOUTTE,BOUFFEE,POUSSIERE,BRIN,GRAIN,CONFETTI,CROIX,ONDE,
  LOSANGE,PETALE,ECLAIR,DISQUE,BANDE,FILET,ZIGZAG,CHEVRONS,POINTILLES,VAGUES,RAILS } from '../formes.ts'
import { R_ECLAIR,R_RUBAN,R_PETALES,R_GOUTTES,R_BRUME,R_CARRES,R_TIRETS,R_CROIX,R_RAYONS,R_TORSADE,R_ECAILLES,R_MAILLE,
  R_LINGE,R_GRIFFES,R_RACINES,CROISSANT,PAS,G_VAGUE,G_AILE,G_FILET,G_MUR,G_AIMANT,G_OEIL } from './speciales-formes.ts'
import { MARQUES } from './speciales-marques.ts'

// Familles d'effet. Les onze gardiens (poste, pas genre de geste) forment
// une famille à part : parades, feinte et relances.
export const TIR=0,PASSE=1,DRIBBLE=2,DEFENSE=3,PARADE=4,FEINTE=5,RELANCE=6
// Manières de semer.
export const FUSE=0      // étiré, file sur le côté : éclairs, étincelles
export const CHUTE=1     // tombe en tournant : pétales, brins, confettis
export const PORTE=2     // posé debout en travers du vol : ondes, viseurs
export const SOL=3       // posé au sol sous la trajectoire, tourné dans le sens du vol
export const FLOTTE=4    // reste sur place et gonfle : bouffées, croissants
export const REBOND=5    // tombe et rebondit : grains
export const HELICE=6    // perle posée autour de l'axe du vol
export const RECUL=7     // étiré, repart vers l'arrière
export const CROISE=8    // deux formes qui se croisent
export const PLUIE=9     // trait vertical qui tombe droit
export const TERRE=10    // bouffée au ras du sol

/**
 * Teinte dessinée d'une signature. La couleur du catalogue est gardée ;
 * une couleur sombre (marine, vert pin, brun) est seulement tirée vers la
 * crème des rehauts, pour ne pas se perdre sur un sol de nuit.
 */
export function teinte(hex:string):[number,number,number]{
  const [r,g,b]=tint(hex),l=.3*r+.59*g+.11*b
  const k=Math.max(0,Math.min(.45,(.56-l)*1.1))
  return [r+(1-r)*k,g+(.968-g)*k,b+(.878-b)*k]
}
export type Effet={
  id:string;rang:number;genre:number
  /** Teinte dessinée (voir `teinte`). */ r:number;g:number;b:number
  /** Motif de ruban (case `strip`), -1 pour aucun, et son nom pour la documentation et les tests. */ ruban:number;nomRuban:string
  /** Largeur et longueur du sillage en mètres. */ largeur:number;longueur:number
  /** Ondulation : amplitude et longueur d'onde en mètres, vitesse en rad/s, part verticale (vrille). */ onde:number;lambda:number;vrille:number;hausse:number
  /** Longueur d'un motif, en largeurs de ruban. */ etire:number
  semis:number;nomSemis:string;maniere:number
  /** Un lot de `lot` formes tous les `cadence` mètres. */ cadence:number;lot:number
  taille:number;vie:number
  /** Marque du joueur : glyphe de l'atlas. */ marque:number
  rythme:string
}
type Ribbon=[cell:number,nom:string,largeur:number,longueur:number,onde?:number,lambda?:number,vrille?:number,hausse?:number,etire?:number]
type Seeds=[cell:number,nom:string,maniere:number,cadence:number,lot:number,taille:number,vie:number]
const rows=new Map<string,[number,Ribbon|null,Seeds,string]>()
const row=(id:string,genre:number,ruban:Ribbon|null,semis:Seeds,rythme:string)=>rows.set(id,[genre,ruban,semis,rythme])

// Tirs : quinze sillages.
row('thunder',TIR,[R_ECLAIR,'éclair brisé',.62,2.4,0,1,0,0,1.6],[ECLAIR,'éclairs',FUSE,.9,2,.5,.14],'deux éclairs de côté tous les 0,9 m')
row('bend',TIR,[R_RUBAN,'ruban vrillé',.5,2.5,.16,2.2,5,0,2],[CROISSANT,'croissants',FLOTTE,.8,1,.46,.32],'un croissant tous les 0,8 m')
row('drive',TIR,[BANDE,'bande pleine',.7,2.2,0,1,0,0,1],[ANNEAU_FIN,'ondes de choc',PORTE,1.5,1,.7,.26],'une onde en travers tous les 1,5 m')
row('dip',TIR,[R_PETALES,'tige à pétales',.6,2.2,.18,1.3,6,0,2],[PETALE,'pétales',CHUTE,.55,1,.4,.5],'un pétale qui tombe tous les 0,55 m')
row('skip',TIR,[POINTILLES,'pointillés',.52,2,0,1,0,0,2],[GOUTTE,'gouttes',CHUTE,.7,1,.3,.3],'une goutte tous les 0,7 m, gerbe à chaque rebond')
row('float',TIR,[R_BRUME,'nuage festonné',.62,2.3,.2,1.8,2.5,0,2],[BOUFFEE,'bouffées',FLOTTE,.75,1,.5,.42],'une bouffée lente tous les 0,75 m')
row('fall',TIR,[R_GOUTTES,'chapelet de gouttes',.6,2.3,0,1,0,0,2],[TRAIT_VITESSE,'traits de pluie',PLUIE,.4,3,.62,.32],'trois traits verticaux tous les 0,4 m')
row('top',TIR,[R_CARRES,'cadres carrés',.46,2,0,1,0,0,2],[CROIX,'viseurs',PORTE,1.2,1,.62,.4],'un viseur debout tous les 1,2 m')
row('toe',TIR,[R_TIRETS,'tiret-point',.44,1.5,0,1,0,0,3],[ECLAT,'étincelles',FUSE,.5,1,.38,.14],'une étincelle tous les 0,5 m, sillage court')
row('cross',TIR,[R_CROIX,'croix enchaînées',.46,2.2,0,1,0,0,2],[CROIX,'croix croisées',CROISE,.9,2,.36,.3],'deux croix qui se croisent tous les 0,9 m')
row('bike',TIR,[R_RAYONS,'rayons couchés',.6,2,0,1,0,0,2],[ETOILE,'étoiles',FLOTTE,.7,1,.44,.28],'une étoile qui tourne tous les 0,7 m')
row('spiral',TIR,[R_TORSADE,'torsade',.62,2.4,.2,1.5,12,.2,2],[DISQUE,'perles',HELICE,.3,1,.28,.3],'une perle en hélice tous les 0,3 m')
row('spoon',TIR,[FILET,'filet fin',.7,2.4,0,1,0,0,1],[CROIX,'croix au sol',SOL,.9,1,.7,.4],'une croix au sol tous les 0,9 m')
row('half',TIR,[CHEVRONS,'chevrons',.66,1.7,0,1,0,0,1.5],[TRAIT_VITESSE,'traits de vitesse',FUSE,.6,2,.6,.12],'deux traits tous les 0,6 m, sillage court et large')
row('outside',TIR,[VAGUES,'vague en S',.46,2.4,.14,1.9,-6,0,2],[LOSANGE,'losanges',FLOTTE,.6,1,.3,.3],'un losange tous les 0,6 m')
// Passes de champ : dix sillages.
row('skid',PASSE,[FILET,'filet fin',.72,2.5,0,1,0,0,1],[POUSSIERE,'poussière',TERRE,.7,1,.4,.36],'une bouffée au ras du sol tous les 0,7 m')
row('clear',PASSE,[ZIGZAG,'zigzag',.58,2.2,0,1,0,0,2],[GRAIN,'grains',REBOND,.6,2,.2,.5],'deux grains qui rebondissent tous les 0,6 m')
row('thread',PASSE,[R_TIRETS,'tiret-point',.46,1.8,0,1,0,0,3],[CHEVRON,'chevrons au sol',SOL,.6,1,.42,.3],'un chevron au sol tous les 0,6 m')
row('chip',PASSE,[R_ECAILLES,'écailles',.5,2,0,1,0,0,2.4],[BRIN,'aiguilles',CHUTE,.6,1,.5,.45],'une aiguille qui tombe tous les 0,6 m')
row('switch',PASSE,[VAGUES,'vague en S',.56,2.5,.26,3,2,0,2],[ONDE,'coups de pagaie',SOL,1.3,1,.7,.45],'une onde au sol tous les 1,3 m, un côté puis l’autre')
row('stop',PASSE,[RAILS,'rails',.66,2.4,0,1,0,0,2],[DISQUE,'stations',FLOTTE,1,1,.46,.45],'un point fixe tous les mètres')
row('wall',PASSE,[CHEVRONS,'chevrons',.46,2,0,1,0,0,1.5],[CHEVRON,'flèches de retour',RECUL,.8,1,.38,.26],'une flèche vers l’arrière tous les 0,8 m')
row('blind',PASSE,[R_LINGE,'corde à linge',.5,2.2,.06,2,2,0,2],[CONFETTI,'bouts de linge',CHUTE,.6,1,.28,.5],'un carré de linge tous les 0,6 m')
row('rail',PASSE,[R_MAILLE,'grillage',.5,2.2,0,1,0,0,2],[LOSANGE,'losanges',CHUTE,.9,1,.3,.35],'un losange tous les 0,9 m, éclat au ricochet')
row('heel',PASSE,[BANDE,'bande pleine',.4,1.3,0,1,0,0,1],[ECLAT,'éclats arrière',RECUL,.6,1,.34,.2],'un éclat vers l’arrière tous les 0,6 m, sillage court')
// Dribbles et défense : le sillage suit le joueur, au sol.
row('cut',DRIBBLE,[R_GRIFFES,'griffures',.72,1.8,0,1,0,0,1.5],[TRAIT_VITESSE,'coups de griffe',SOL,.45,1,.24,.3],'une griffe au sol tous les 0,45 m')
row('waves',DRIBBLE,[VAGUES,'vague en S',.66,2.2,.12,1.4,4,0,2],[GOUTTE,'embruns',CHUTE,.4,1,.3,.34],'un embrun tous les 0,4 m')
row('turn',DRIBBLE,[BANDE,'bande pleine',.44,2.4,0,1,0,0,1],[ANNEAU,'cercles',SOL,.5,1,.7,.35],'ruban en cercle, un rond tous les 0,5 m')
row('flip',DRIBBLE,[ZIGZAG,'zigzag',.62,1.8,0,1,0,0,2],[ANNEAU_FIN,'spires',SOL,.5,1,.55,.3],'une spire au sol tous les 0,5 m')
row('zig',DRIBBLE,[POINTILLES,'pointillés',.5,1.8,0,1,0,0,2],[PAS,'empreintes',SOL,.34,1,.4,.5],'une empreinte tous les 0,34 m, gauche puis droite')
row('nutmeg',DRIBBLE,[CHEVRONS,'chevrons',.5,1.6,0,1,0,0,1.5],[DISQUE,'gouttes de peinture',SOL,.4,3,.18,.5],'trois points de peinture tous les 0,4 m')
row('sole',DRIBBLE,[RAILS,'rails',.56,1.6,0,1,0,0,2],[POUSSIERE,'poussière',TERRE,.4,1,.4,.34],'une bouffée tous les 0,4 m')
row('slide',DEFENSE,[R_RACINES,'racines',.75,2.2,0,1,0,0,2],[GRAIN,'mottes',REBOND,.3,2,.22,.5],'deux mottes tous les 0,3 m')
// Gardiens : aucune forme de frappe, aucun ruban.
row('rush',PARADE,null,[G_VAGUE,'fronts de vague',SOL,.5,1,1.5,.42],'un front de vague tous les 0,5 m de sortie')
row('reach',PARADE,null,[G_AILE,'deux ailes',PORTE,0,2,1.3,.14],'deux ailes ouvertes, tenues 1,5 s')
row('grip',PARADE,null,[G_FILET,'nappe de mailles',PORTE,0,1,2,.14],'une nappe tendue, tenue 3 s')
row('punch',PARADE,null,[G_MUR,'pan de mur',PORTE,0,1,1.7,.14],'un mur de briques, tenu 2 s')
row('magnet',PARADE,null,[G_AIMANT,'aimants',SOL,0,2,1.3,.5],'deux aimants qui reviennent aux gants, cinq temps')
row('read',PARADE,null,[G_OEIL,'œil',PORTE,0,1,.9,.14],'un œil dont la pupille suit le ballon')
row('fake',FEINTE,null,[ANNEAU_FIN,'ronds de leurre',SOL,.5,1,.8,.4],'la marque reste sur place, un rond tous les 0,5 m de feinte')
row('lead',RELANCE,null,[CHEVRON,'balises en chevron',SOL,1.1,1,.7,.5],'une balise au sol tous les 1,1 m')
row('bell',RELANCE,null,[ANNEAU,'balises en anneau',SOL,2.2,1,1.25,.5],'un anneau au sol tous les 2,2 m, plus grand quand le ballon est haut')
row('arc',RELANCE,null,[ONDE,'balises en arc',SOL,1.4,1,1.05,.5],'un arc au sol tous les 1,4 m, tourné vers la courbe')
row('bowl',RELANCE,null,[DISQUE,'balises en point',SOL,.9,1,.8,.5],'un point au sol tous les 0,9 m')

/** Les 44 effets, dans l'ordre du catalogue. */
export const EFFETS:Effet[]=catalog.map((s,rang)=>{
  const entry=rows.get(s.id)
  if(!entry)throw Error('Effet manquant pour la spéciale '+s.id)
  const [genre,ruban,semis,rythme]=entry
  const [r,g,b]=teinte(s.color)
  const keeper=s.role==='Gardien'
  if(keeper!==(genre>=PARADE))throw Error('Famille d’effet incohérente pour '+s.id)
  return {id:s.id,rang,genre,r,g,b,
    ruban:ruban?ruban[0]:-1,nomRuban:ruban?ruban[1]:'aucun',largeur:ruban?ruban[2]:0,longueur:ruban?ruban[3]:0,
    onde:ruban?.[4]??0,lambda:ruban?.[5]??1,vrille:ruban?.[6]??0,hausse:ruban?.[7]??0,etire:ruban?.[8]??1,
    semis:semis[0],nomSemis:semis[1],maniere:semis[2],cadence:semis[3],lot:semis[4],taille:semis[5],vie:semis[6],
    marque:MARQUES[rang],rythme}
})
const rangs=new Map<string,number>(EFFETS.map(e=>[e.id,e.rang]))
/** Rang de l'effet d'une signature, -1 si inconnue. */
export const rangDe=(id:string)=>rangs.get(id)??-1
