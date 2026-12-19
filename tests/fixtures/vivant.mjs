// Personnages posés dans l'ordre du jeu, couche corps active : pose de jeu,
// `appliquer` avec le vrai contexte (vitesse, horloge, regard), puis appuis.
import {nouveau,image} from './parite.mjs'
import {stridePose} from '../../src/stride.ts'

/** Personnage du modèle distribué, couche corps comprise, posé dans l'ordre du jeu. */
export function joueur(id,etages=true){
 const r=nouveau(id)
 r.corps.reglages.etages=etages
 r.contexte={vitesse:{x:0,z:0},horloge:0,regard:null,coupure:false}
 r.finir=(dt,libre,etat)=>r.corps.appliquer(dt,{id,horloge:r.contexte.horloge,vitesse:r.contexte.vitesse,allure:r.run,phase:r.stride,
  virage:0,cap:r.angle,regard:r.contexte.regard,libre,coupure:r.contexte.coupure,etat,loin:r.contexte.loin??globalThis.LOIN})
 return r
}
/** Course en ligne droite à vitesse constante : une mesure par image, après une seconde d'élan. */
export function courir(id,vitesse,{hz=60,secondes=3,etages=true,mesure}={}){
 const r=joueur(id,etages),p={id,x:0,z:0,vx:0,vz:vitesse},dt=1/hz
 for(let f=0;f<secondes*hz;f++){
  p.z+=vitesse*dt
  r.debut()
  r.entity.setLocalPosition(0,0,p.z)
  stridePose(r,p,0,f*dt,dt,false)
  r.graph(vitesse,r.stride/(2*Math.PI),dt,0)
  r.contexte.vitesse={x:0,z:vitesse};r.contexte.horloge=f*dt;r.contexte.coupure=f===0
  r.finir(dt,true)
  for(const l of r.feet)l.lock.place(l.shin,l.foot,l.toe,p,dt,true,false,()=>0)
  if(f*dt>=1)mesure(r,f,p)
 }
 return r
}
/** Fait jouer un match simulé et pose tous les joueurs comme scene.ts. */
export function jouer(m,rigs,images,mesure){
 for(let f=0;f<images;f++){
  const a=m.players[m.active],b=m.ball
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1,own=m.owner===a.id
  const input=m.awaitingKickoff?{x:1,z:0,pass:false,shoot:false,sprint:false,swap:false}:
   {x:own?1:dx/d,z:own?Math.sin(f*.05)*.6:dz/d,pass:own&&f%170===60,shoot:own&&f%90===45||!own&&d<1.6&&f%40===0,sprint:f%300>120,swap:false}
  m.update(1/60,input)
  for(const p of m.players){
   const r=rigs[p.id]
   r.contexte.vitesse={x:p.vx,z:p.vz};r.contexte.horloge=f/60;r.contexte.coupure=f===0;r.contexte.regard={x:b.x,y:b.y,z:b.z}
   const e=image(r,m,p.id,1/60,f/60,f===0,0)
   mesure(r,p,e,f)
  }
 }
}

