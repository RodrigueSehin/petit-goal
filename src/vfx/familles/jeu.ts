// Famille « jeu » : appuis et sol des stades, repères de passe,
// frappes et contacts, gestes techniques, petits combos et combos
// d'équipe, fin de match. Tout se déduit du match ou de l'instantané
// reçu par l'invité : événements, joueurs, `link`, `rush`, `trick`.
// Les paliers sont fermés : la poussière et les repères au palier 0,
// l'étoile d'impact au palier 1, le lien au palier 2, le motif du club
// au palier 4. Module pur, sans allocation pendant le jeu.
import type { Match } from '../../match.ts'
import { puddleDepth } from '../../stadiums.ts'
import { techniqueClub } from '../../squads.ts'
import { skills } from '../../gestes.ts'
import { famille,type Ctx,type At } from '../catalogue.ts'
import { kindIndex,SPECIAL,TEAM,type Moment } from '../moments.ts'
import { FILET } from '../formes.ts'
import { SON } from '../sons.ts'
import { appuis,JOUEURS } from './jeu-appuis.ts'
import { rangDuSol,solDur,solATraces } from './jeu-sol.ts'
import { tire } from './jeu-hasard.ts'
import { auClub,rangDuClub } from './jeu-teintes.ts'
import { receveur,lien,touche } from './jeu-reperes.ts'
import './jeu-contacts.ts'
import { marques,ruban,semis,CLUBS } from './jeu-combos.ts'

// État de la famille, dans des tableaux typés.
const S=new Float64Array(20)
// Clés de ruban et compteurs : des entiers, passés tels quels aux rubans.
const I=new Int32Array(8),POW_KEY=0,POW_N=1,RUSH_KEY=2,RUSH_N=3,SERIE=4
const OWNER=0,PASS=1,PASS_TEAM=2,POW=3,TRICK=6,RUSH=7,STAGE=10,SEMIS=11,LINK=12,BOOSTED=13
const WATER=14,WAKE_X=15,WAKE_Z=16,FALL=17
const allure=new Float32Array(JOUEURS),chemin=new Float32Array(JOUEURS),glisse=new Float32Array(JOUEURS)
const pied=new Int8Array(JOUEURS),compte=new Int32Array(JOUEURS)
/** Longueur d'une foulée quand aucune animation ne donne les appuis, en mètres. */
const FOULEE=1.05
/** Clés de ruban de la famille : frappe puissante 860–867, combo d'équipe 880–887. */
const CLE_FRAPPE=860,CLE_EQUIPE=880
const KINDS=['return','direct','depth','heel']
let dernier:Match|null=null,sol=0

function raz(){
  S.fill(0);S[OWNER]=-1;S[LINK]=-1
  // Les clés de ruban continuent de tourner d'un match à l'autre : un ruban en train de s'éteindre garde la sienne.
  allure.fill(0);chemin.fill(0);glisse.fill(1);pied.fill(1);compte.fill(0)
  appuis.frais.fill(0)
}
function change(m:Match){
  dernier=m;sol=rangDuSol(m.stadium.id)
  raz()
}
/** Écrit dans `at` le sens (dx,dz) normé ; (1,0) si le vecteur est nul. */
function sens(at:At,dx:number,dz:number){
  const l=Math.sqrt(dx*dx+dz*dz)
  if(l<1e-4){at.dx=1;at.dz=0}else{at.dx=dx/l;at.dz=dz/l}
}
/** Joueur le plus proche de (x,z), -1 au-delà de `reach` mètres. */
function proche(m:Match,x:number,z:number,reach:number){
  const ps=m.players
  let best=-1,score=reach*reach
  for(let i=0;i<ps.length;i++){
    const dx=ps[i].x-x,dz=ps[i].z-z,d=dx*dx+dz*dz
    if(d<score){score=d;best=i}
  }
  return best
}
// L'invité ne reçoit pas le dernier tireur : on prend le joueur en train
// de frapper le plus proche du ballon, puis le plus proche tout court.
function tireur(m:Match,mo:Moment){
  const ps=m.players
  let best=-1,score=9
  for(let i=0;i<ps.length;i++){
    if(!(ps[i].kick>0))continue
    const dx=ps[i].x-mo.x,dz=ps[i].z-mo.z,d=dx*dx+dz*dz
    if(d<score){score=d;best=i}
  }
  return best>=0?best:proche(m,mo.x,mo.z,3)
}
const arrete=(ctx:Ctx)=>ctx.scene.penalty||ctx.m.shootout||ctx.m.penaltyActive

function tacle(ctx:Ctx,mo:Moment,at:At){
  const m=ctx.m,owner=m.owner,prev=S[OWNER]
  at.x=mo.x;at.y=mo.y;at.z=mo.z;at.id=sol
  if(owner<0||(m.players[owner].slide??0)>0){
    // Ballon reparti ou pris en glissant : le tacleur est le joueur au sol le plus proche.
    let k=owner
    if(k<0){
      let score=6.3
      for(let i=0;i<m.players.length;i++){
        const p=m.players[i]
        if(!((p.slide??0)>0))continue
        const dx=p.x-mo.x,dz=p.z-mo.z,d=dx*dx+dz*dz
        if(d<score){score=d;k=i}
      }
    }
    if(k>=0){
      const p=m.players[k]
      sens(at,Math.abs(p.vx)+Math.abs(p.vz)>.5?p.vx:p.fx,Math.abs(p.vx)+Math.abs(p.vz)>.5?p.vz:p.fz)
      auClub(at,rangDuClub(p.team))
      ctx.play('jeu.tacle-glisse',at)
      return
    }
    // Frappe contrée debout : le ballon ressort, personne ne le tient.
    const q=proche(m,mo.x,mo.z,2.5)
    sens(at,mo.vx,mo.vz)
    auClub(at,rangDuClub(q>=0?m.players[q].team:0))
    ctx.play('jeu.duel',at);ctx.cue(SON.contact,mo.x,.6)
    return
  }
  const p=m.players[owner]
  auClub(at,rangDuClub(p.team))
  if(prev>=0&&prev!==owner&&m.players[prev]&&m.players[prev].team!==p.team){
    const v=m.players[prev]
    sens(at,v.x-p.x,v.z-p.z)
    if(p.lunge>.02||p.tackleFoot)ctx.play('jeu.tacle',at)
    else{ctx.play('jeu.duel',at);ctx.cue(SON.contact,mo.x,.6)}
  }else if(S[PASS]>0&&S[PASS_TEAM]!==p.team){
    sens(at,mo.vx,mo.vz)
    at.x=p.x;at.z=p.z
    ctx.play('jeu.interception',at);ctx.cue(SON.contact,mo.x,.6)
  }else{
    sens(at,-p.fx,-p.fz)
    ctx.play('jeu.recuperation',at)
  }
}

function on(ctx:Ctx,mo:Moment){
  const m=ctx.m
  if(m!==dernier)change(m)
  // Même tirage sur les deux appareils : le type et le rang du moment, sans le joueur
  // (l'invité ne reçoit pas le dernier tireur).
  tire(kindIndex(mo.kind)+1,mo.serial+1,1)
  const at=ctx.at()
  switch(mo.kind){
    case 'kickoff':
      if(arrete(ctx))break
      at.x=mo.x;at.z=mo.z
      ctx.play('jeu.engagement',at)
      break
    case 'pass':case 'kick':{
      const k=tireur(m,mo)
      if(mo.kind==='pass'&&k>=0){S[PASS]=1;S[PASS_TEAM]=m.players[k].team}else S[PASS]=0
      if(arrete(ctx)||m.boosted)break
      // Palier 0 : deux éclats du sol sous le pied, rien d'autre.
      sens(at,-mo.vx,-mo.vz)
      at.x=mo.x+at.dx*.3;at.z=mo.z+at.dz*.3;at.id=sol;at.scale=2;at.power=.9
      ctx.play('jeu.appui',at)
      break}
    case 'power':{
      if(arrete(ctx)||m.rush)break
      const k=tireur(m,mo),speed=Math.max(1,mo.speed)
      at.x=mo.x;at.y=mo.y;at.z=mo.z;at.dx=mo.vx/speed;at.dy=mo.vy/speed;at.dz=mo.vz/speed;at.id=sol
      auClub(at,rangDuClub(k>=0?m.players[k].team:mo.team))
      ctx.play('jeu.frappe',at)
      ctx.cue(SON.frappe,mo.x,.7)
      // Sillage court sans motif : 0,15 s nourri par `frame`, 1,5 m au plus.
      S[POW]=.15;I[POW_KEY]=CLE_FRAPPE+(I[POW_N]++&7)
      const r=ctx.ribbons.open(I[POW_KEY])
      if(r){
        r.cell=FILET;r.width=.34;r.period=4;r.r=at.r;r.g=at.g;r.b=at.b;r.alpha=.95
        r.life=Math.min(.12,1.5/speed);r.spacing=.2;r.tail=.8;r.nose=.1
      }
      break}
    case 'post':case 'bar':
      // Séance : la famille « penalties » s'en charge. Spéciale : son arrivée suffit.
      if(arrete(ctx)||S[BOOSTED])break
      // L'impact naît sur le montant ou la barre, pas sur le ballon qui rebondit contre.
      at.x=(mo.x>0?1:-1)*m.pitch.halfLength;at.dx=mo.x>0?-1:1
      if(mo.kind==='bar'){at.y=m.crossbar;at.z=mo.z}
      else{at.y=mo.y;at.z=(mo.z>0?1:-1)*m.goalHalfWidth}
      // Direction du ballon vers le montant : l'étoile se pose au-delà, côté cage.
      at.dy=at.z-mo.z;at.dz=at.y-mo.y
      ctx.play(mo.kind==='bar'?'jeu.barre':'jeu.poteau',at)
      break
    case 'save':{
      if(arrete(ctx)||mo.flags&SPECIAL||S[BOOSTED])break
      const k=proche(m,mo.x,mo.z,3)
      at.x=mo.x;at.y=mo.y;at.z=mo.z;at.dx=mo.x>0?-1:1
      auClub(at,rangDuClub(k>=0?m.players[k].team:mo.x>0?1:0))
      ctx.play('jeu.arret',at);ctx.cue(SON.contact,mo.x,.5)
      break}
    case 'tackle':
      if(!arrete(ctx))tacle(ctx,mo,at)
      break
    case 'dodge':{
      const p=m.players[m.owner]
      if(!p||arrete(ctx))break
      at.x=p.x;at.z=p.z
      sens(at,p.vx,p.vz)
      auClub(at,rangDuClub(p.team))
      ctx.play('jeu.esquive',at)
      break}
    case 'trick':
      // Le retour attend que le geste passe l'adversaire : voir `frame`.
      S[TRICK]=arrete(ctx)?0:1
      break
    case 'combo':{
      at.x=mo.x;at.y=mo.y;at.z=mo.z
      sens(at,mo.vx,mo.vz)
      // L'invité ne reçoit pas `comboResult` : le combo d'équipe se lit sur `rush`.
      if(m.rush||mo.flags&TEAM){
        at.id=m.rush?m.techniques?.[m.rush.source]?.club??m.rush.club:rangDuClub(mo.team)
        if(at.id>=0&&techniqueClub(at.id)<CLUBS)ctx.play('jeu.equipe.frappe',at)
        break
      }
      const k=tireur(m,mo),team=k>=0?m.players[k].team:mo.team
      at.id=S[LINK]>=0?S[LINK]:1
      // Une-deux : le ballon arrive encore de la remise, les chevrons montrent le but adverse.
      if(at.id===0){at.dx=team?-1:1;at.dz=0}
      auClub(at,rangDuClub(team))
      ctx.play('jeu.combo',at);ctx.cue(SON.combo,mo.x,1)
      break}
    case 'out':{
      const X=m.pitch.halfLength,Z=m.pitch.halfWidth
      at.id=sol
      if(Math.abs(mo.z)-Z>Math.abs(mo.x)-X){
        at.z=mo.z>0?Z:-Z;at.x=Math.max(-X,Math.min(X,mo.x));at.dx=0;at.dz=mo.z>0?-1:1
      }else{
        at.x=mo.x>0?X:-X;at.z=Math.max(-Z,Math.min(Z,mo.z));at.dx=mo.x>0?-1:1;at.dz=0
      }
      ctx.play('jeu.sortie',at)
      break}
    case 'end':
      ctx.play('jeu.fin',at)
      break
  }
}

// L'eau réagit à la semelle réelle. Pour le ballon, espacer les rides
// par distance parcourue évite de les empiler quand il ralentit.
function sillage(ctx:Ctx){
  const b=ctx.m.ball,depth=b.y<=ctx.m.pitch.radius?puddleDepth(b.x,b.z):0
  const impact=Math.max(0,-S[FALL],b.vy)
  S[FALL]=b.vy
  if(!depth){S[WATER]=0;return}
  const speed=Math.sqrt(b.vx*b.vx+b.vz*b.vz)
  const dx=b.x-S[WAKE_X],dz=b.z-S[WAKE_Z]
  if((!S[WATER]&&impact>1.2)||speed>.6&&(!S[WATER]||dx*dx+dz*dz>.64*.64)){
    tire(ctx.m.playTick,JOUEURS,0)
    const at=ctx.at()
    sens(at,-b.vx,-b.vz)
    at.x=b.x;at.z=b.z;at.id=1;at.scale=depth
    at.power=Math.min(1.2,.31+speed*.045+impact*.1)*(.55+.45*depth)
    ctx.play('jeu.flaque',at)
    S[WAKE_X]=b.x;S[WAKE_Z]=b.z
  }
  S[WATER]=1
}

// Appuis marqués, traces dans le sable et gerbes de glissade.
function sols(ctx:Ctx){
  const m=ctx.m,ps=m.players,dt=ctx.dt,dur=solDur(sol),sable=solATraces(sol)
  const puddles=m.stadium.id==='douala'
  if(puddles)sillage(ctx)
  const n=Math.min(ps.length,JOUEURS)
  for(let i=0;i<n;i++){
    const p=ps[i]
    if(appuis.cache[i]||puddles&&p.jump&&p.dodge)continue
    const v=Math.sqrt(p.vx*p.vx+p.vz*p.vz)
    // Au-delà de 9 m/s ce n'est plus une course : le match replace ses joueurs.
    if(v>9){chemin[i]=0;allure[i]=0;continue}
    let pose=false,x=p.x,z=p.z,yaw=0
    if(appuis.rig){
      if(appuis.frais[i]){pose=true;x=appuis.x[i];z=appuis.z[i];yaw=appuis.cap[i]}
    }else{
      // Sans animation : une foulée tous les 1,05 m, un pied puis l'autre.
      chemin[i]+=v*dt
      if(chemin[i]>=FOULEE&&v>.5){
        chemin[i]=chemin[i]>2*FOULEE?0:chemin[i]-FOULEE
        pied[i]=pied[i]>0?-1:1;pose=true
        x=p.x-p.vz/v*.1*pied[i];z=p.z+p.vx/v*.1*pied[i];yaw=Math.atan2(p.vx,p.vz)
      }
    }
    const slide=(p.slide??0)>0
    if(slide){
      glisse[i]+=dt
      if(glisse[i]>=1/13){
        glisse[i]=0
        tire(m.playTick,i,compte[i]++)
        const at=ctx.at()
        sens(at,v>.5?p.vx:p.fx,v>.5?p.vz:p.fz)
        at.x=p.x+at.dx*.4;at.z=p.z+at.dz*.4;at.id=sol;at.power=Math.min(2.6,1.2+v*.2)
        const depth=puddles?puddleDepth(at.x,at.z):0
        if(depth){
          if(v>.4){
            at.scale=depth;at.id=0;at.power=Math.min(1.25,.35+v*.14)
            ctx.play('jeu.flaque',at)
          }
        }else ctx.play('jeu.glissade',at)
      }
    }else glisse[i]=1
    if(!pose)continue
    const change=Math.abs(v-allure[i])
    allure[i]=v
    tire(m.playTick,i,compte[i]++)
    const at=ctx.at()
    at.id=sol
    if(puddles&&!slide&&v>.45){
      const depth=puddleDepth(x,z)
      if(depth){
        sens(at,-p.vx,-p.vz)
        at.x=x;at.z=z;at.id=0;at.scale=depth
        at.power=Math.min(1.15,.33+.13*v)*(.58+.42*depth)
        ctx.play('jeu.flaque',at)
        continue
      }
    }
    // Les traces cèdent la place : au-delà du cinquième de la réserve, on n'en pose plus.
    if(sable&&!slide&&ctx.pool.count<ctx.pool.limit*.2){
      at.x=x;at.z=z;at.power=yaw
      ctx.play('jeu.trace',at)
    }
    // Un sol dur ne lève rien sous une simple course : il faut un sprint ou un coup de rein.
    if(slide||!(change>1.1||v>(dur?5.6:3.8)))continue
    sens(at,-p.vx,-p.vz)
    at.x=x;at.z=z;at.scale=change>1.1?2:1;at.power=Math.min(1.3,.6+v*.09)
    ctx.play('jeu.appui',at)
  }
}

function equipe(ctx:Ctx,play:boolean){
  const m=ctx.m,r=m.rush
  if(!r||!play||r.club<0||r.club>=CLUBS){
    if(S[RUSH]){S[RUSH]=0;ctx.ribbons.release(I[RUSH_KEY])}
    return
  }
  const at=ctx.at()
  // La séquence jouée appartient au répertoire r.club, les teintes à
  // l'équipe qui l'a déclenchée, y compris quand les deux camps la partagent.
  const club=m.techniques?.[r.source]?.club??r.club
  if(!S[RUSH]){
    // Départ : marques sous les trois joueurs, ronde du motif, resserrement fort.
    S[RUSH]=1;I[RUSH_KEY]=CLE_EQUIPE+(I[RUSH_N]++&7);S[STAGE]=r.stage;S[SEMIS]=0
    tire(r.since,r.club,7)
    auClub(at,club)
    for(let i=0;i<3;i++){
      const p=m.players[i===0?r.source:i===1?r.relay:r.finisher]
      if(!p)continue
      at.x=p.x;at.z=p.z;at.scale=i?1.9:2.4;at.power=i*.1;at.id=club
      ctx.play('jeu.equipe.marque',at)
    }
    const p=m.players[r.source],q=m.players[r.relay]
    if(p&&q){
      at.x=p.x;at.z=p.z;at.id=club;at.scale=sol
      sens(at,q.x-p.x,q.z-p.z)
      ctx.play('jeu.equipe.depart',at)
      ctx.cue(SON.equipe,p.x,.6)
    }
  }
  if(r.stage!==S[STAGE]){
    if(r.stage===1){
      const p=m.players[r.relay],q=m.players[r.finisher]
      if(p&&q){
        tire(r.since,r.club,11)
        at.x=p.x;at.z=p.z;at.id=club
        sens(at,q.x-p.x,q.z-p.z)
        ctx.play('jeu.equipe.relais',at)
      }
    }
    S[STAGE]=r.stage
  }
  if(ctx.dt<=0)return
  marques(ctx)
  // Sillage au motif du club, nourri derrière le ballon pour ne jamais le couvrir.
  const b=m.ball,speed=Math.sqrt(b.vx*b.vx+b.vy*b.vy+b.vz*b.vz)
  if(speed<1.5)return
  const ux=b.vx/speed,uy=b.vy/speed,uz=b.vz/speed
  const rb=ruban(ctx,I[RUSH_KEY],club)
  if(rb)ctx.ribbons.feed(rb,b.x-ux*.46,b.y-uy*.46,b.z-uz*.46)
  S[SEMIS]+=ctx.dt
  if(speed>4&&S[SEMIS]>=.05/ctx.budget.density){
    S[SEMIS]=0
    tire(m.playTick,r.club,I[SERIE]++&1023)
    semis(ctx,club)
  }
}

function frame(ctx:Ctx){
  const m=ctx.m,dt=ctx.dt
  if(m!==dernier)change(m)
  const play=m.phase==='play'&&!ctx.goal
  if(dt>0&&play){
    if(!arrete(ctx)){
      sols(ctx)
      receveur(ctx);lien(ctx)
    }
    touche(ctx)
  }
  equipe(ctx,play)
  // Sillage court de la frappe puissante.
  if(S[POW]>0){
    const b=m.ball,speed=Math.sqrt(b.vx*b.vx+b.vy*b.vy+b.vz*b.vz)
    const r=ctx.ribbons.find(I[POW_KEY])
    const flying=play&&m.owner<0&&!m.boosted&&speed>6
    if(r&&!r.released&&flying)ctx.ribbons.feed(r,b.x-b.vx/speed*.36,b.y-b.vy/speed*.36,b.z-b.vz/speed*.36)
    S[POW]-=dt
    if(S[POW]<=0||!flying){S[POW]=0;ctx.ribbons.release(I[POW_KEY])}
  }
  // Geste technique : le retour part quand le joueur passe son adversaire.
  if(S[TRICK]){
    const t=m.trick
    if(!t)S[TRICK]=0
    else if(t.won&&t.ticks>=t.length*.42){
      S[TRICK]=0
      const p=m.players[t.actor]
      if(p&&play){
        tire(t.actor+1,t.length,3)
        const at=ctx.at()
        at.x=p.x;at.z=p.z;at.dx=Math.cos(t.angle);at.dz=Math.sin(t.angle);at.id=skills.indexOf(t.kind);at.power=t.hand
        auClub(at,rangDuClub(p.team))
        ctx.play('jeu.geste',at);ctx.cue(SON.geste,p.x,1)
      }
    }
  }
  S[OWNER]=m.owner
  if(m.owner>=0)S[PASS]=0
  if(m.link)S[LINK]=KINDS.indexOf(m.link.kind)
  S[BOOSTED]=m.boosted?1:0
  if(appuis.rig)appuis.frais.fill(0)
}

famille({name:'jeu',on,frame,reset(){dernier=null;raz()}})
