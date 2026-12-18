// Famille « buts » : l'éclatement dans la cage, la fête qui suit et la
// tribune. Le but est le sommet des effets (palier 5) : c'est le seul
// moment où ils peuvent remplir le cadre, parce que le jeu est arrêté.
// Minutage calé sur scene.ts : ballon au fond du filet à 0,065 s,
// caméra de filet jusqu'à 0,69 s, célébration jusqu'à 3,55 s.
// La famille ne pose des pièces que trois fois par but : au but (tribune
// et éclatement, avec des retards), puis deux volées de fête. Chaque
// effet est une partition composée une fois puis rejouée par copie
// (buts-partitions.ts) : en jeu, rien n'est alloué.
import type { Match } from '../../match.ts'
import { famille,type Ctx } from '../catalogue.ts'
import { SPECIAL,type Moment } from '../moments.ts'
import { STOP } from '../feel.ts'
import { SON } from '../sons.ts'
import { STADIUMS } from '../../stadiums.ts'
import { contact,netForce,ballDepth } from '../../net.ts'
import { palier,clubOf,teinte,hex,clarte,DECISIF } from './buts-regles.ts'
import { RECUL } from './buts-eclat.ts'
import { seme } from './buts-hasard.ts'
import { lieu,confettis,serpentins,pluie,glissade,avanceGlissade,GLISSE,DEBIT,SERPENTINS,ETOILES } from './buts-fete.ts'
import { composeTribune,annonce,tribune,resetTribune } from './buts-tribune.ts'
import { palette,marque,partition,compose,fin,rejoue,partitionsFrame,resetPartitions } from './buts-partitions.ts'

/** Niveau et durée de la réaction de la tribune par palier de but, puis pour un arrêt, un montant et un combo d'équipe. */
export const NIVEAU=[1,1.3,1.7,2.4,.55,.4,.7],DUREE_TRIBUNE=[2.5,2.7,2.9,3.1,1.2,.9,1.5]
/** Rangs des réactions hors but dans ces deux tables. */
export const ARRET=4,MONTANT=5,ELAN=6
/**
 * Les deux volées de la fête, en secondes après le but : à l'ouverture
 * du plan de célébration (0,69 s), puis à l'appui de la glissade. La
 * première couvre le temps jusqu'à la seconde ; la seconde s'arrête à
 * `FIN_VOLEES` pour que tout soit retombé à la reprise.
 */
export const VOLEES=[.74,GLISSE.appui],FIN_VOLEES=2.9
/** Vitesses du ballon (m/s) qui donnent la poche de filet la plus faible et la plus forte. */
export const TIR_DOUX=8,TIR_FORT=26
/** Taille de l'éclatement selon la cage : mini, Petit Goal, grand but. */
export const ECHELLE=[.45,.56,1]

// État de la séquence de but. Tableau typé : rien n'est alloué en jeu.
// STAGE : 0 attend le contact du filet, 1 et 2 attendent la volée de ce rang, 3 fini.
const LIVE=0,AGE=1,STAGE=2,TIER=3,SIGN=4,SERIAL=5,SPEED=6,PENALTY=7,CLUB=8
const s=new Float64Array(9)
let seen:Match|null=null,stadium=0

/** Rang du stade du match en cours, relevé quand le match change. */
function lieuDuMatch(m:Match){
  if(m===seen)return
  seen=m;stadium=0
  const id=m.options.stadium
  for(let i=0;i<STADIUMS.length;i++)if(STADIUMS[i].id===id)stadium=i
}
const dense=(ctx:Ctx)=>ctx.budget.density<1?1:0
/** Teintes du camp qui réagit en tribune : cases 2 à 4 de la palette. */
function camp(m:Match,team:number){
  const club=clubOf(m,team)
  for(let i=0;i<3;i++)teinte(club,i,palette,(2+i)*3)
}

// Partitions : chacune est composée au premier usage de sa clé, à l'origine du repère, puis gardée.
/** L'éclatement d'un palier, pour une taille de cage, ballon à l'origine, fond de la cage vers +X. */
function partEclat(ctx:Ctx,tier:number,cage:number,variant:number){
  const key=1e6+((tier*3+cage)*2+dense(ctx))*2+variant
  const known=partition(key)
  if(known)return known
  compose(ctx)
  const at=ctx.at()
  at.dx=1;at.r=marque(0);at.g=at.b=0;at.r2=marque(1);at.g2=at.b2=0;at.power=tier;at.scale=ECHELLE[cage];at.id=0
  seme(77,variant+1,tier+2)
  ctx.play('buts.eclat',at)
  return fin(ctx,key)
}
/** La réaction de la tribune pour un rang de `NIVEAU`, moitié des Verts. */
function partTribune(ctx:Ctx,config:number,variant:number){
  const wide=ctx.m.pitch.halfWidth>11?1:0,crowd=ctx.budget.crowd<1?1:0
  const key=2e6+((((stadium*7+config)*2+wide)*2+crowd)*2+variant)
  const known=partition(key)
  if(known)return known
  compose(ctx)
  composeTribune(ctx,stadium,NIVEAU[config],DUREE_TRIBUNE[config],variant,config<4)
  return fin(ctx,key)
}
/** Une volée de la fête, buteur à l'origine. */
function partFete(ctx:Ctx,rank:number,tier:number,penalty:boolean,variant:number){
  const key=3e6+(((((rank*4+tier)*STADIUMS.length+stadium)*2+(penalty?1:0))*2+dense(ctx))*2+variant)
  const known=partition(key)
  if(known)return known
  compose(ctx)
  const from=VOLEES[rank],span=(rank?FIN_VOLEES:VOLEES[1])-from
  lieu[0]=0;lieu[1]=0;lieu[2]=from;lieu[3]=span;lieu[4]=0
  seme(7001+rank,variant+1,tier+2)
  if(rank===0&&!penalty){
    const at=ctx.at()
    at.power=tier;at.id=0;at.r=marque(0);at.g=at.b=0;at.r2=marque(1);at.g2=at.b2=0
    ctx.play('buts.marque',at)
  }
  const rate=span*ctx.budget.density*(penalty?.5:1)
  confettis(ctx,Math.round(DEBIT[tier]*rate),tier,penalty,stadium)
  if(SERPENTINS[tier])serpentins(ctx,Math.round(SERPENTINS[tier]*rate))
  if(ETOILES[tier])pluie(ctx,Math.round(ETOILES[tier]*rate))
  return fin(ctx,key)
}
/** Le choc des genoux et la gerbe de la glissade, posée le long du trajet à partir de l'appui. */
function partGlissade(ctx:Ctx){
  const key=4e6+stadium*2+dense(ctx)
  const known=partition(key)
  if(known)return known
  compose(ctx)
  lieu[0]=0;lieu[1]=0
  const at=ctx.at()
  at.id=stadium
  seme(79,stadium+1,2)
  ctx.play('buts.glissade.appui',at)
  glissade(ctx,stadium,GLISSE.appui,GLISSE.fin)
  return fin(ctx,key)
}

function goal(ctx:Ctx,moment:Moment){
  const m=ctx.m,team=m.scorer===1?1:0,tier=palier(m,moment.flags),club=clubOf(m,team),sign=team?-1:1
  s[LIVE]=1;s[AGE]=0;s[STAGE]=0;s[TIER]=tier;s[SIGN]=sign;s[SERIAL]=moment.serial
  s[PENALTY]=ctx.scene.penalty||m.shootout?1:0;s[CLUB]=club
  // Fête (cases 5 à 7) : les deux teintes du club ; appoint : la signature du buteur ou l'accent du club.
  teinte(club,0,palette,15);teinte(club,1,palette,18)
  const special=moment.flags&SPECIAL?m.techniques[m.boostPlayer>=0?m.boostPlayer:moment.actor]:undefined
  if(special)hex(special.color,palette,21)
  else teinte(club,2,palette,21)
  // L'éclatement (cases 0 et 1) prend la plus lisible des deux teintes du club (un primaire presque noir
  // se perd la nuit), et pour appoint la signature, sinon l'autre teinte du club (l'accent si elle est trop sombre).
  const k=clarte(palette,15)>=.3?15:18,other=33-k,second=special||clarte(palette,other)<.22?21:other
  for(let i=0;i<3;i++){palette[i]=palette[k+i];palette[3+i]=palette[second+i]}
  // Le filet se creuse selon la vitesse du ballon à l'image d'avant (le but la remet à zéro).
  netForce((s[SPEED]-TIR_DOUX)/(TIR_FORT-TIR_DOUX))
  camp(m,team)
  const variant=moment.serial&1
  rejoue(partTribune(ctx,tier,variant),0,0,0,team?-1:1,0,0,1,club,false)
  annonce(ctx,stadium,team,NIVEAU[tier],DUREE_TRIBUNE[tier],moment.serial,true)
  // L'éclatement est posé dès maintenant avec le retard du contact du filet. Le ballon y sera au fond
  // de sa course (ballDepth de net.ts, comme scene.ts) : la position se déduit du match, la même sur
  // les deux appareils. Le filet l'emmène ensuite jusqu'à 70 cm plus profond pendant que la caméra
  // avance : on vise le milieu de cette poche, avec la caméra de filet au tiers de sa course. Vu
  // d'elle, le ballon reste alors à moins de 25 cm du centre de l'étoile évidée jusqu'à la retombée.
  const X=m.pitch.halfLength,w=m.goalHalfWidth,h=m.crossbar,cage=w>1.25?2:w>1?1:0
  const y=m.ball.y<.222?.222:m.ball.y>h-.26?h-.26:m.ball.y,z=Math.max(.26-w,Math.min(w-.26,m.ball.z))
  const x=sign*(X+ballDepth(w,h,y,contact,0)+.22+.04*cage)
  // Tout part le long du rayon caméra → ballon, donc derrière lui. En séance, la caméra est dans l'axe : droit vers le fond.
  const push=.3,across=m.ball.z>0?-1:1
  let dx=x-sign*(X-3.05+push*1.49),dy=y-(.57+.18*push+Math.max(.22,m.ball.y)*.34),dz=z-across*(1.74+push*.46)*Math.min(1,w/1.92)
  const l=Math.sqrt(dx*dx+dy*dy+dz*dz)||1
  dx/=l;dy/=l;dz/=l
  if(s[PENALTY]||dx*sign<.45){dx=sign;dy=0;dz=0}
  // La partition a son étoile à RECUL mètres derrière l'origine : on la pose sur le rayon, à cette profondeur.
  const along=RECUL/Math.abs(dx)
  rejoue(partEclat(ctx,tier,cage,variant),x+dx*along-sign*RECUL,y+dy*along,z+dz*along,sign,contact,0,1,club,ctx.feel.flash())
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
  const m=ctx.m,tier=s[TIER],penalty=s[PENALTY]>0,stage=ctx.scene,variant=s[SERIAL]&1
  // En séance, seul le tir qui la gagne fait tomber des confettis, devant la cage.
  if(penalty&&tier<DECISIF)return
  // Centre de la fête : le buteur de la célébration, que la glissade emmène vers +Z.
  let cx=0,cz=-1.6,drift=0
  const sliding=!penalty&&stage.variant===0&&stage.slide
  if(penalty){cx=s[SIGN]*(m.pitch.halfLength-5.5);cz=0}
  else if(stage.slide){
    cx=stage.slideX;cz=stage.slideZ
    if(sliding){
      const to=rank?FIN_VOLEES:VOLEES[1]
      drift=(avanceGlissade(to)-avanceGlissade(VOLEES[rank]))/(to-VOLEES[rank])
    }
  }else{
    const hero=m.players[stage.hero>=0?stage.hero:m.goalPlayer>=0?m.goalPlayer:0]
    cx=hero?Math.max(-7,Math.min(7,hero.x*.49)):0
  }
  rejoue(partFete(ctx,rank,tier,penalty,variant),cx,0,cz,1,0,drift,ctx.portrait?1.15:1,s[CLUB],false)
  // Glissade : choc des genoux, puis la gerbe le long du trajet.
  if(sliding&&rank===1)rejoue(partGlissade(ctx),stage.slideX,0,stage.slideZ,1,0,0,1,0,false)
}

export const buts=famille({
  name:'buts',
  on(ctx,moment){
    const kind=moment.kind,m=ctx.m
    lieuDuMatch(m)
    if(ctx.scene.demo>=0)return
    if(kind==='goal')goal(ctx,moment)
    else if(kind==='save'||kind==='post'||kind==='bar'||kind==='rush'){
      // Grandes occasions : la moitié de tribune du camp concerné réagit, brièvement. Le camp se lit sur
      // le terrain, pas sur le dernier tireur (l'invité du Wi-Fi ne le reçoit pas) : un arrêt ou un montant
      // du côté +X concerne la cage des Rouges, donc leur gardien pour un arrêt, les Verts qui tirent sinon.
      const right=moment.x>0
      const team=kind==='rush'?(m.rush?m.rush.team:moment.team?1:0):kind==='save'?(right?1:0):(right?0:1)
      const config=kind==='save'?ARRET:kind==='rush'?ELAN:MONTANT
      camp(m,team)
      rejoue(partTribune(ctx,config,moment.serial&1),0,0,0,team?-1:1,0,0,1,0,false)
      annonce(ctx,stadium,team,NIVEAU[config],DUREE_TRIBUNE[config],moment.serial+config*100,false)
    }
  },
  frame(ctx){
    const m=ctx.m
    lieuDuMatch(m)
    if(m.phase==='play'){
      const b=m.ball
      s[SPEED]=Math.sqrt(b.vx*b.vx+b.vy*b.vy+b.vz*b.vz)
    }
    tribune(ctx)
    if(s[LIVE]>0){
      if(m.phase!=='goal')s[LIVE]=0
      else{
        s[AGE]+=ctx.dt
        const stage=s[STAGE]
        if(stage===0){
          if(s[AGE]>=contact){s[STAGE]=1;sommet(ctx)}
        }else if(stage<3&&s[AGE]>=VOLEES[stage-1]){
          s[STAGE]=stage+1
          volee(ctx,stage-1)
        }
      }
    }
    partitionsFrame(ctx)
  },
  reset(){
    s.fill(0);seen=null
    resetTribune();resetPartitions()
  }
})
