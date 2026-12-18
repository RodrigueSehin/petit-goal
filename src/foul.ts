import type { Match, Player } from './match'

const CONTACT=.83, REACH=1.13, STEP=1/120
// Instant d'entrée dans un disque sur le pas qui vient de se terminer.
// Temps relatifs à la position actuelle, en secondes. Une balle déjà jouable
// au début du pas reste prioritaire, y compris quand elle repart aussitôt.
function entry(x:number,z:number,vx:number,vz:number,r:number){
  const a=vx*vx+vz*vz
  const dot=x*vx+z*vz
  const c=x*x+z*z-r*r
  if(c-2*STEP*dot+STEP*STEP*a<=0)return -STEP
  if(a<1e-8)return Infinity
  const det=dot*dot-a*c
  if(det<0)return Infinity
  const t=(-dot-Math.sqrt(det))/a
  return t>=-STEP-1e-7?t:Infinity
}

// Une règle de jeu conservatrice. Aucun dé ni bonus de difficulté. Le moteur
// appelle ce prédicat avant de séparer les corps, pour le premier choc seulement.
export function seriousFoul(d:Player,p:Player,b:Match['ball']):boolean{
  if(d.lunge<=0||d.recovery>0||d.team===p.team)return false
  const x=p.x-d.x,z=p.z-d.z,vx=p.vx-d.vx,vz=p.vz-d.vz
  if(x*x+z*z>CONTACT*CONTACT+1e-8)return false
  const hit=entry(x,z,vx,vz,CONTACT)
  if(!Number.isFinite(hit)||hit>1e-7)return false
  const nx=(x+vx*hit)/CONTACT,nz=(z+vz*hit)/CONTACT
  const speed=Math.hypot(d.vx,d.vz)
  const force=d.vx*nx+d.vz*nz,closing=-(vx*nx+vz*nz)
  // Un attaquant qui rentre lui-même dans un défenseur presque arrêté ne suffit pas.
  if(force<4.15 || force<speed*.76 || closing<2.9)return false
  const back=nx*p.fx+nz*p.fz
  const fromBehind=back>=.56 && speed>=4.95
  const atSpeed=back>-.16 && speed>=6.2 && closing>=5.85 && force>=5.42
  if(!fromBehind&&!atSpeed)return false
  // Le ballon est encore à sa position du pas précédent. L'avancer d'un pas
  // remet les trois corps sur la même horloge avant de comparer les instants.
  const bx=b.x+b.vx*STEP-d.x,bz=b.z+b.vz*STEP-d.z
  const ballHit=entry(bx,bz,b.vx-d.vx,b.vz-d.vz,REACH)
  // Contacts quasi simultanés et ballon dans la zone du pied : bénéfice au défenseur.
  if(ballHit<=hit+.018)return false
  const gap=Math.hypot(bx+(b.vx-d.vx)*hit,bz+(b.vz-d.vz)*hit)
  return gap>REACH+.045
}
