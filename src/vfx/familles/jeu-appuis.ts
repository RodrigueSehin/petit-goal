// Passerelle des appuis. Le calque 2D (navigateur) lit les empreintes
// posées par l'animation (`prints` de sole.ts) et les dépose ici ; la
// famille « jeu », pure, les relit à l'image suivante. Sans calque
// (tests Node), `rig` reste faux et la famille déduit les foulées de la
// distance parcourue. Tout est alloué une fois.
export const JOUEURS=16
export const appuis={
  /** Vrai dès que le calque du navigateur alimente la passerelle. */ rig:false,
  /** 1 : un appui vient d'être posé pour ce joueur. */ frais:new Uint8Array(JOUEURS),
  x:new Float32Array(JOUEURS),z:new Float32Array(JOUEURS),
  /** Cap du pied, comme `yaw` de sole.ts : l'axe du pied est (sin, cos). */ cap:new Float32Array(JOUEURS),
  /** 1 : le personnage n'est pas affiché (séance, démonstration), pas de poussière. */ cache:new Uint8Array(JOUEURS)
}
export function depose(id:number,x:number,z:number,cap:number){
  if(id<0||id>=JOUEURS)return
  appuis.frais[id]=1;appuis.x[id]=x;appuis.z[id]=z;appuis.cap[id]=cap
}
export function oublie(){
  appuis.frais.fill(0)
}
