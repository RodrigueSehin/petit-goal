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

export type Tackle = {
  angle:number, first:'ball'|'player', blocked:boolean, late:number, speed:number,
  slide:boolean, both:boolean, zone:'foot'|'ankle'|'knee', inside:boolean, clearChance:boolean
}
export function assessTackle(t:Tackle){
  const behind=t.angle>135&&t.blocked
  const violent=t.both||t.slide&&t.speed>=6.7&&t.zone==='ankle'
  const late=t.late>.15
  const heavy=t.slide&&t.speed>=6.2
  const foul=violent||behind||late||t.first==='player'||heavy
  let card=0
  if(foul){
    if(violent||t.inside&&t.clearChance&&t.blocked)card=2
    else if(t.inside&&t.clearChance||t.slide&&(behind||late)||t.first==='player'&&t.speed>=4.95)card=1
  }
  const reason=!foul?'Ballon joué':behind?'Tacle par derrière':late?'Tacle en retard':
    violent?'Geste dangereux':t.first==='player'?'Joueur touché en premier':'Glissade dangereuse'
  return {...t,reason,card,foul,penalty:foul&&t.inside}
}
export type Challenge = ReturnType<typeof assessTackle> & {attacker:number,defender:number,x:number,z:number,advantage:boolean}

export function measureTackle(d:Player,p:Player,b:Match['ball'],inside:boolean,late:number,clearChance:boolean,ballOnly=false){
  const x=d.x-p.x,z=d.z-p.z,s=Math.hypot(p.vx,p.vz)
  const facing=s>.55?(p.vx*x+p.vz*z)/s:p.fx*x+p.fz*z
  const angle=Math.acos(Math.max(-1,Math.min(1,facing/Math.max(.001,Math.hypot(x,z)))))*180/Math.PI
  const dx=b.x-d.x,dz=b.z-d.z
  const u=Math.max(0,Math.min(1,-(x*dx+z*dz)/Math.max(.001,dx*dx+dz*dz)))
  const blocked=Math.hypot(x+dx*u,z+dz*u)<.32
  const speed=Math.hypot(d.vx,d.vz)
  const touch=entry(dx+b.vx*STEP,dz+b.vz*STEP,b.vx-d.vx,b.vz-d.vz,REACH)
  const body=entry(x,z,d.vx-p.vx,d.vz-p.vz,CONTACT)
  const first=!blocked&&!late&&(ballOnly||Number.isFinite(touch)&&touch+STEP<=body+1e-6)?'ball':'player'
  const slide=!!d.slide
  return assessTackle({angle,blocked,speed,first,inside,late,clearChance,slide,both:false,
    zone:slide&&blocked&&angle>135?'ankle':slide&&first==='player'?'knee':'foot'})
}
