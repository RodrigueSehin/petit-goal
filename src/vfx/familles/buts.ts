// Famille « buts » : l'éclatement dans la cage, la fête qui suit et la
// tribune. Le but est le sommet des effets (palier 5) : c'est le seul
// moment où ils peuvent remplir le cadre, parce que le jeu est arrêté.
// Minutage calé sur scene.ts : ballon au fond du filet à 0,065 s,
// caméra de filet jusqu'à 0,69 s, célébration jusqu'à 3,55 s.
// La famille n'émet que trois fois par but : au but (tribune et
// éclatement, posés d'avance avec des retards), puis deux volées de fête.
// Entre-temps son code d'image ne fait que compter : aucune allocation.
import type { Match } from '../../match.ts'
import { famille,type Ctx } from '../catalogue.ts'
import { SPECIAL,type Moment } from '../moments.ts'
import { STOP } from '../feel.ts'
import { SON } from '../sons.ts'
import { STADIUMS } from '../../stadiums.ts'
import { contact,netForce,ballDepth } from '../../net.ts'
import { F,STRIDE } from '../pool.ts'
import { palier,clubOf,teinte,hex,clarte,DECISIF } from './buts-regles.ts'
import './buts-eclat.ts'
import { seme } from './buts-hasard.ts'
import { teintes,lieu,confettis,serpentins,pluie,glissade,avanceGlissade,GLISSE,DEBIT,SERPENTINS,ETOILES } from './buts-fete.ts'
import { reagir,tribune,resetTribune } from './buts-tribune.ts'

/** Niveau et durée de la réaction de la tribune par palier de but, puis pour un arrêt, un montant et un combo d'équipe. */
export const NIVEAU=[1,1.3,1.7,2.4],DUREE_TRIBUNE=[2.5,2.7,2.9,3.1]
export const ARRET={level:.55,seconds:1.2},MONTANT={level:.4,seconds:.9},ELAN={level:.7,seconds:1.5}
/**
 * Les deux volées de la fête, en secondes après le but : à l'ouverture
 * du plan de célébration (0,69 s), puis à l'appui de la glissade. La
 * première couvre le temps jusqu'à la seconde ; la seconde s'arrête à
 * `FIN_VOLEES` pour que tout soit retombé à la reprise.
 */
export const VOLEES=[.74,GLISSE.appui],FIN_VOLEES=2.9
/** Vitesses du ballon (m/s) qui donnent la poche de filet la plus faible et la plus forte. */
export const TIR_DOUX=8,TIR_FORT=26

// État de la séquence de but. Tableau typé : rien n'est alloué en jeu.
// STAGE : 0 attend le contact du filet, 1 et 2 attendent la volée de ce rang, 3 fini.
const LIVE=0,AGE=1,STAGE=2,TIER=3,SIGN=4,SERIAL=5,SPEED=6,PENALTY=7,CLUB=8,TEAM=9
const s=new Float64Array(10)
// Teintes de l'éclatement (principale, appoint) et du camp qui réagit en tribune.
const burst=new Float32Array(6),camp=new Float32Array(9)
let seen:Match|null=null,stadium=0

function side(m:Match,team:number){
  const club=clubOf(m,team)
  for(let i=0;i<3;i++)teinte(club,i,camp,i*3)
}
function goal(ctx:Ctx,moment:Moment){
  const m=ctx.m,team=m.scorer===1?1:0,tier=palier(m,moment.flags),club=clubOf(m,team)
  s[LIVE]=1;s[AGE]=0;s[STAGE]=0;s[TIER]=tier;s[SIGN]=team?-1:1;s[SERIAL]=moment.serial;s[TEAM]=team
  s[PENALTY]=ctx.scene.penalty||m.shootout?1:0;s[CLUB]=club
  // Confettis : les deux teintes du club ; appoint : la signature du buteur ou l'accent du club.
  teinte(club,0,teintes,0);teinte(club,1,teintes,3)
  const special=moment.flags&SPECIAL?m.techniques[m.boostPlayer>=0?m.boostPlayer:moment.actor]:undefined
  if(special)hex(special.color,teintes,6)
  else teinte(club,2,teintes,6)
  // L'éclatement prend la plus lisible des deux teintes du club (un primaire presque noir se perd la nuit),
  // et pour appoint la signature, sinon l'autre teinte du club (l'accent si elle est trop sombre).
  const k=clarte(teintes,0)>=.3?0:3,other=3-k
  burst[0]=teintes[k];burst[1]=teintes[k+1];burst[2]=teintes[k+2]
  if(special||clarte(teintes,other)<.22){burst[3]=teintes[6];burst[4]=teintes[7];burst[5]=teintes[8]}
  else{burst[3]=teintes[other];burst[4]=teintes[other+1];burst[5]=teintes[other+2]}
  // Le filet se creuse selon la vitesse du ballon à l'image d'avant (le but la remet à zéro).
  netForce((s[SPEED]-TIR_DOUX)/(TIR_FORT-TIR_DOUX))
  side(m,team)
  reagir(ctx,stadium,team,NIVEAU[tier],DUREE_TRIBUNE[tier],moment.serial,true,camp)
  eclat(ctx)
}
/**
 * L'éclatement, posé dès le but avec le retard du contact du filet. Le
 * ballon y sera au fond de sa course (ballDepth de net.ts, comme
 * scene.ts) : la position se déduit du match, la même sur les deux appareils.
 */
function eclat(ctx:Ctx){
  const m=ctx.m,sign=s[SIGN],X=m.pitch.halfLength,w=m.goalHalfWidth,h=m.crossbar,at=ctx.at(),pool=ctx.pool
  const y=m.ball.y<.222?.222:m.ball.y>h-.26?h-.26:m.ball.y,z=Math.max(.26-w,Math.min(w-.26,m.ball.z))
  // Le filet emmène ensuite le ballon jusqu'à 70 cm plus profond pendant que la caméra avance : on vise
  // le milieu de cette poche, avec la caméra de filet de scene.ts au tiers de sa course. Vu d'elle, le
  // ballon reste alors à moins de 25 cm du centre de l'étoile évidée du contact jusqu'à la retombée.
  const cage=Math.max(0,Math.min(1,(w-.825)/2.075))
  const x=sign*(X+ballDepth(w,h,y,contact,0)+.22+.08*cage)
  at.x=x;at.y=y;at.z=z
  // Tout part le long du rayon caméra → ballon, donc derrière lui. En séance, la caméra est dans l'axe : droit vers le fond.
  const push=.3,across=m.ball.z>0?-1:1
  let dx=x-sign*(X-3.05+push*1.49),dy=y-(.57+.18*push+Math.max(.22,m.ball.y)*.34),dz=z-across*(1.74+push*.46)*Math.min(1,w/1.92)
  const l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1
  dx/=l;dy/=l;dz/=l
  if(s[PENALTY]||dx*sign<.45){dx=sign;dy=0;dz=0}
  at.dx=dx;at.dy=dy;at.dz=dz
  at.r=burst[0];at.g=burst[1];at.b=burst[2];at.r2=burst[3];at.g2=burst[4];at.b2=burst[5]
  at.power=s[TIER];at.scale=.45+.55*cage;at.id=s[CLUB]
  seme(77,s[SERIAL]+1,s[TEAM]+2)
  const before=pool.count
  ctx.play('buts.eclat',at)
  // Tout attend le contact : l'âge d'une particule en réserve est l'opposé de son retard.
  for(let i=before;i<pool.count;i++)pool.data[i*STRIDE+F.AGE]-=contact
}
/** Le contact du filet : le sommet du jeu. Une seule secousse forte, un seul arrêt sur image, le son. */
function sommet(ctx:Ctx){
  // Refusés par `feel` en « Réduire les effets ». L'horloge des effets
  // s'arrête pendant l'arrêt sur image : l'âge du but le rattrape ici.
  if(ctx.feel.stop('strong'))s[AGE]+=STOP.strong
  ctx.feel.shake('strong')
  ctx.cue(SON.but,s[SIGN]*ctx.m.pitch.halfLength,1)
}
/** Une volée de la fête : `rank` 0 ou 1, posée d'avance jusqu'à la suivante. */
function volee(ctx:Ctx,rank:number){
  const m=ctx.m,tier=s[TIER],penalty=s[PENALTY]>0,stage=ctx.scene,density=ctx.budget.density
  const from=s[AGE],to=rank?FIN_VOLEES:VOLEES[1],span=Math.max(.1,to-from)
  // En séance, seul le tir qui la gagne fait tomber des confettis, devant la cage.
  if(penalty&&tier<DECISIF)return
  // Centre de la fête : le buteur de la célébration, que la glissade emmène vers +Z.
  let cx=0,cz=-1.6,drift=0
  const sliding=!penalty&&stage.variant===0&&stage.slide
  if(penalty){cx=s[SIGN]*(m.pitch.halfLength-5.5);cz=0}
  else if(stage.slide){
    cx=stage.slideX;cz=stage.slideZ
    if(sliding)drift=(avanceGlissade(to)-avanceGlissade(from))/span
  }else{
    const hero=m.players[stage.hero>=0?stage.hero:m.goalPlayer>=0?m.goalPlayer:0]
    cx=hero?Math.max(-7,Math.min(7,hero.x*.49)):0
  }
  lieu[0]=cx;lieu[1]=cz;lieu[2]=from;lieu[3]=span;lieu[4]=drift
  seme(7001+rank,s[SERIAL]+1,s[TEAM]+2)
  if(rank===0&&!penalty){
    const at=ctx.at()
    at.x=cx;at.z=cz;at.power=tier;at.id=s[CLUB]
    at.r=burst[0];at.g=burst[1];at.b=burst[2];at.r2=burst[3];at.g2=burst[4];at.b2=burst[5]
    ctx.play('buts.marque',at)
  }
  const rate=span*density*(penalty?.5:1)
  confettis(ctx,Math.round(DEBIT[tier]*rate),tier,penalty,stadium)
  if(SERPENTINS[tier])serpentins(ctx,Math.round(SERPENTINS[tier]*rate))
  if(ETOILES[tier])pluie(ctx,Math.round(ETOILES[tier]*rate))
  // Glissade : choc des genoux, puis la gerbe posée le long du trajet.
  if(sliding&&rank===1){
    lieu[0]=stage.slideX;lieu[1]=stage.slideZ
    const at=ctx.at()
    at.x=stage.slideX;at.z=stage.slideZ;at.id=stadium
    ctx.play('buts.glissade.appui',at)
    glissade(ctx,stadium,from,GLISSE.fin)
  }
}

export const buts=famille({
  name:'buts',
  on(ctx,moment){
    const kind=moment.kind,m=ctx.m
    if(ctx.scene.demo>=0)return
    if(kind==='goal')goal(ctx,moment)
    else if(kind==='save'||kind==='post'||kind==='bar'||kind==='rush'){
      // Grandes occasions : la moitié de tribune du camp concerné réagit, brièvement.
      const team=moment.team?1:0,r=kind==='save'?ARRET:kind==='rush'?ELAN:MONTANT
      side(m,team)
      reagir(ctx,stadium,team,r.level,r.seconds,moment.serial+(kind==='save'?101:kind==='rush'?211:307),false,camp)
    }
  },
  frame(ctx){
    const m=ctx.m
    if(m!==seen){
      seen=m;stadium=0
      const id=m.options.stadium
      for(let i=0;i<STADIUMS.length;i++)if(STADIUMS[i].id===id)stadium=i
    }
    if(m.phase==='play'){
      const b=m.ball
      s[SPEED]=Math.sqrt(b.vx*b.vx+b.vy*b.vy+b.vz*b.vz)
    }
    tribune(ctx,stadium)
    if(s[LIVE]<=0)return
    if(m.phase!=='goal'){s[LIVE]=0;return}
    s[AGE]+=ctx.dt
    const stage=s[STAGE]
    if(stage===0){
      if(s[AGE]>=contact){s[STAGE]=1;sommet(ctx)}
    }else if(stage<3&&s[AGE]>=VOLEES[stage-1]){
      s[STAGE]=stage+1
      volee(ctx,stage-1)
    }
  },
  reset(){
    s.fill(0);seen=null
    resetTribune()
  }
})
