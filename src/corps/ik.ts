import {Mat4,Quat,Vec3,type GraphNode} from 'playcanvas'

// Cinématique inverse à deux os avec vecteur de pôle.
// Épaule → coude → poignet comme hanche → genou → cheville.
//
// Le milieu de la chaîne est une charnière : l'axe du pli est le même, en
// repère monde, pour les deux os. Il n'y a donc jamais de torsion au coude,
// et le pli se fait toujours du côté du pôle.
// La portée est bornée à 98,5 % de la longueur : le coude ne se verrouille
// pas, et la pose ne saute pas quand la cible passe hors de portée.

export type Chaine={
 /** Os racine (Arm, Thigh) et os du milieu (Forearm, Shin). */
 haut:GraphNode,bas:GraphNode
 /** Bout de la chaîne (poignet, cheville) dans le repère local de `bas`. */
 bout:Vec3
 /** Axe de la charnière, repère local des deux os : une rotation positive
  * autour de lui plie le membre. Bras : −X. Jambes : +X. */
 charniere:Vec3
 /** Dernière direction valide du coude, pour rester continu quand le pôle
  * s'aligne avec l'axe racine → cible. Repère du parent de `haut`. */
 memoire:Vec3
}
export type Options={
 /** Part de la longueur totale que la cible peut atteindre. */
 portee?:number
 /** Allongement maximal des os (1 = aucun) quand la cible est trop loin. */
 etirement?:number
 /** 0 : la pose écrite est gardée. 1 : la cible est atteinte. */
 poids?:number
}
export type Resultat={
 /** La cible était dans la portée. */
 atteinte:boolean
 /** Distance du bout à la cible après résolution, en mètres. */
 ecart:number
 /** Angle du pli en radians, 0 = membre tendu. */
 flexion:number
 /** Allongement appliqué aux deux os. */
 etirement:number
}
export const PORTEE=.985
const BRAS=new Vec3(-1,0,0),JAMBE=new Vec3(1,0,0)

export function chaine(haut:GraphNode,bas:GraphNode,bout:Vec3,charniere:Vec3):Chaine{
 return {haut,bas,bout:bout.clone(),charniere:charniere.clone().normalize(),memoire:new Vec3()}
}
/** Bras : `Arm`, `Forearm`, poignet à l'origine de `Hand`. `cote` vaut 1 à gauche, −1 à droite. */
export const bras=(haut:GraphNode,bas:GraphNode,cote:number)=>chaine(haut,bas,new Vec3(.02*cote,-.226,.025),BRAS)
/** Jambe : `Thigh`, `Shin`, cheville à l'origine de `Foot`. */
export const jambe=(haut:GraphNode,bas:GraphNode)=>chaine(haut,bas,new Vec3(0,-.391,0),JAMBE)

const racine=new Vec3(),axe=new Vec3(),cote=new Vec3(),pli=new Vec3(),coude=new Vec3(),main=new Vec3()
const u=new Vec3(),c=new Vec3(),w=new Vec3(),a=new Vec3(),b=new Vec3()
const repos=new Mat4(),but=new Mat4(),monde=new Quat(),local=new Quat(),avant=new Quat(),parent=new Quat()
const depuis=new Quat(),vers=new Quat(),seg=new Vec3(),echelle=new Vec3(),inverse=new Mat4()

// Rotation qui amène le repère (direction, charnière) sur (versDir, versPli).
function orienter(direction:Vec3,charniere:Vec3,versDir:Vec3,versPli:Vec3,out:Quat){
 u.copy(direction).normalize()
 c.copy(charniere).sub(w.copy(u).mulScalar(charniere.dot(u))).normalize()
 w.cross(u,c)
 repos.set([u.x,u.y,u.z,0,c.x,c.y,c.z,0,w.x,w.y,w.z,0,0,0,0,1])
 a.copy(versDir).normalize()
 b.copy(versPli).sub(w.copy(a).mulScalar(versPli.dot(a))).normalize()
 w.cross(a,b)
 but.set([a.x,a.y,a.z,0,b.x,b.y,b.z,0,w.x,w.y,w.z,0,0,0,0,1])
 depuis.setFromMat4(repos);vers.setFromMat4(but)
 return out.mul2(vers,depuis.conjugate())
}
// Échelle sur Y qui donne au segment local la longueur voulue.
function allonger(node:GraphNode,segment:Vec3,longueur:number){
 const side=segment.x*segment.x+segment.z*segment.z
 const y=Math.sqrt(Math.max(1e-8,longueur*longueur-side))/Math.max(1e-6,Math.abs(segment.y))
 node.setLocalScale(1,y,1)
 return y
}

/** Place le bout de la chaîne sur `cible` (repère monde). `pole` est une
 * direction monde : le milieu de la chaîne (coude, genou) part de ce côté. */
export function atteindre(k:Chaine,cible:Vec3,pole:Vec3,options:Options={}):Resultat{
 const {haut,bas}=k,portee=options.portee??PORTEE,poids=options.poids??1
 const origine=haut.parent!
 if(poids<1){avant.copy(haut.getLocalRotation());local.copy(bas.getLocalRotation())}
 haut.setLocalScale(1,1,1);bas.setLocalScale(1,1,1)
 racine.copy(haut.getPosition())
 const la0=bas.getLocalPosition().length(),lb0=k.bout.length()
 axe.sub2(cible,racine)
 const voulu=axe.length()
 if(voulu<1e-6)axe.set(0,-1,0);else axe.mulScalar(1/voulu)
 // Allongement éventuel, le même pour les deux os.
 const etirement=Math.min(options.etirement??1,Math.max(1,voulu/((la0+lb0)*portee)))
 const la=la0*etirement,lb=lb0*etirement
 const d=Math.min(Math.max(voulu,Math.abs(la-lb)+1e-4),(la+lb)*portee)
 // Direction du coude : le pôle, privé de sa part le long de l'axe.
 cote.copy(pole).sub(w.copy(axe).mulScalar(pole.dot(axe)))
 parent.copy(origine.getRotation())
 if(cote.lengthSq()<1e-6){
  // Pôle aligné avec l'axe : garder la dernière direction connue.
  parent.transformVector(k.memoire,cote)
  cote.sub(w.copy(axe).mulScalar(cote.dot(axe)))
  if(cote.lengthSq()<1e-6)cote.cross(axe,Math.abs(axe.y)<.9?Vec3.UP:Vec3.RIGHT)
 }
 cote.normalize()
 monde.copy(parent).conjugate().transformVector(cote,k.memoire)
 const le_long=(la*la-lb*lb+d*d)/(2*d),hors=Math.sqrt(Math.max(0,la*la-le_long*le_long))
 coude.copy(axe).mulScalar(le_long).add(w.copy(cote).mulScalar(hors))
 // L'axe du pli est commun aux deux os : coude → main se déduit de
 // racine → coude par une rotation positive autour de lui.
 pli.cross(cote,axe)
 seg.copy(bas.getLocalPosition())
 if(etirement>1)seg.y*=allonger(haut,seg,la)
 orienter(seg,k.charniere,coude,pli,monde)
 haut.setRotation(monde)
 // L'os du bas se résout dans le repère de celui du haut : l'allongement
 // du premier se transmet à ses enfants, et le bout tombe juste sur la cible.
 inverse.copy(haut.getWorldTransform()).invert()
 inverse.transformPoint(main.copy(axe).mulScalar(d).add(racine),main).sub(bas.getLocalPosition())
 inverse.transformVector(pli,pli)
 echelle.copy(k.bout)
 if(etirement>1)echelle.y*=allonger(bas,echelle,main.length())
 bas.setLocalRotation(orienter(echelle,k.charniere,main,pli,monde))
 if(poids<1){
  haut.setLocalRotation(monde.slerp(avant,haut.getLocalRotation(),poids))
  bas.setLocalRotation(monde.slerp(local,bas.getLocalRotation(),poids))
 }
 const flexion=Math.PI-Math.acos(Math.max(-1,Math.min(1,(la*la+lb*lb-d*d)/(2*la*lb))))
 bas.getWorldTransform().transformPoint(k.bout,w)
 return {atteinte:voulu<=(la+lb)*portee+1e-6&&voulu>=Math.abs(la-lb),ecart:w.distance(cible),flexion,etirement}
}
