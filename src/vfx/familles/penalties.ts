// Famille « penalties » : tension avant la frappe, impact du tir, arrêt
// du gardien, poteau et but d'une séance ou d'un penalty de match.
// Tout se lit dans `m.spot` (tireur, pas de la frappe, contact, poteau,
// résultat), que l'invité du Wi-Fi reçoit tel quel (shootout/link.ts) :
// les moments du match ne suffisent pas ici, la réalisation des tirs au
// but (cinema.ts) montre une copie du match pendant son ralenti et sa
// reprise. Module pur, sans allocation dans `frame`.
import { effet,famille,cues,type Ctx,type At } from '../catalogue.ts'
import { FACE,STRETCH,PLANE,GLOW,KEY,AMBIENT } from '../pool.ts'
import { cell,FOND,CLAIR,ENCRE,TRAIT } from '../atlas.ts'
import { inked,flat,ETOILE,ANNEAU,ANNEAU_FIN,HALO,TRAIT_VITESSE,GRAIN,BRIN,BOUFFEE,CROIX,LOSANGE } from '../formes.ts'
import { SON } from '../sons.ts'
import { club } from '../../squads.ts'

const TAU=Math.PI*2
// Lignes de concentration posées au sol : des coins sombres qui pointent
// vers le ballon. Le centre reste vide, le ballon et le tireur aussi.
const AIRE=cell('penalties-aire',c=>{
  for(let i=0;i<16;i++){
    const a=i*TAU/16+.07*Math.sin(i*2.3),w=.1+.03*Math.sin(i*1.7),tip=i%2?.58:.42
    c.beginPath()
    c.moveTo(.98*Math.cos(a-w),.98*Math.sin(a-w));c.lineTo(tip*Math.cos(a),tip*Math.sin(a));c.lineTo(.98*Math.cos(a+w),.98*Math.sin(a+w))
    c.closePath();flat(c,FOND)
    // Un liseré clair sur les deux bords : la couronne se lit aussi sur un sol sombre.
    c.beginPath();c.moveTo(.96*Math.cos(a-w),.96*Math.sin(a-w));c.lineTo(tip*Math.cos(a),tip*Math.sin(a));c.lineTo(.96*Math.cos(a+w),.96*Math.sin(a+w))
    c.strokeStyle=CLAIR;c.lineWidth=.034;c.stroke()
  }
})
// Éclat creux, pour le gant et le filet : les rayons entourent le ballon
// sans le couvrir, de quelque côté que soit la caméra (tireur ou gardien).
const CHOC=cell('penalties-choc',c=>{
  // Dix rayons séparés, du rayon 0,5 au bord : le gardien se voit entre eux.
  for(let i=0;i<10;i++){
    const a=i*TAU/10+.08*Math.sin(i*3.1),far=i%2?.8:.97,w=i%2?.085:.11
    c.beginPath()
    c.moveTo(.5*Math.cos(a-w*.5),.5*Math.sin(a-w*.5));c.lineTo(.66*Math.cos(a-w),.66*Math.sin(a-w))
    c.lineTo(far*Math.cos(a),far*Math.sin(a))
    c.lineTo(.66*Math.cos(a+w),.66*Math.sin(a+w));c.lineTo(.5*Math.cos(a+w*.5),.5*Math.sin(a+w*.5))
    c.closePath();inked(c)
    c.beginPath();c.moveTo(.56*Math.cos(a),.56*Math.sin(a));c.lineTo((far-.14)*Math.cos(a),(far-.14)*Math.sin(a))
    c.strokeStyle=CLAIR;c.lineWidth=.05;c.stroke()
  }
})
// Trois arcs emboîtés, comme on dessine un objet qui vibre.
const VIBRE=cell('penalties-vibre',c=>{
  for(let i=0;i<3;i++){
    c.beginPath();c.arc(-1.15,0,.62+i*.5,-.52+i*.07,.52-i*.07)
    c.strokeStyle=ENCRE;c.lineWidth=.17+TRAIT;c.stroke()
    c.strokeStyle=i===1?CLAIR:FOND;c.lineWidth=.1;c.stroke()
  }
})

// État par tentative, dans des tableaux typés. LAST et FLAGS survivent au
// changement de match affiché (copie du cinéma) : `reset` ne les efface pas.
const st=new Int32Array(10)
const LAST=0,FLAGS=1,REPLAY=2,BEAT=3,SOIL=4,CLUB=5,PLAYER=6,STRIKE=7,SCORED=8
const F_RUN=1,F_PUNCH=2,F_STRIKE=4,F_CONTACT=8,F_POST=16,F_RESULT=32,F_LAND=64,F_BURST=128
st[LAST]=-1;st[BEAT]=-1;st[CLUB]=-1;st[PLAYER]=-1;st[STRIKE]=-2
// Teintes : club du tireur (principale, appoint), puis débris du sol.
const tints=new Float32Array(12)
const PRIMARY=0,ACCENT=3,GROUND=6,GROUND2=9
function hex(src:string,o:number){
  for(let i=0;i<3;i++){
    let v=0
    for(let j=0;j<2;j++){const k=src.charCodeAt(1+i*2+j);v=v*16+(k<58?k-48:(k|32)-87)}
    tints[o+i]=v/255
  }
}
// Blanc cassé des impacts neutres et or des gants (teintes des anciens éclats 2D).
const CREAM_R=1,CREAM_G=.969,CREAM_B=.878,GOLD_R=1,GOLD_G=.808,GOLD_B=.22
// Battement de repos en pas de 120 Hz, fenêtre d'un événement en direct et en reprise.
const PULSE=108,LIVE=30,TAPE=5
// Recul du pas qui signale la reprise : elle remonte d'une demi-seconde au moins, un écran lent de dix pas au plus.
const REWIND=24
// Le ballon touche le filet 0,065 s après la ligne (net.ts) : l'éclat du but attend ces pas.
const NET=9
const GRASS=0,EARTH=1,HARD=2
// Part de temps réel que vit une forme d'impact : le cinéma des tirs au
// but ralentit la scène à 0,3 après son gel, la reprise la joue à 0,5.
// Une forme qui doit claquer en six images compte donc ses secondes ici.
const tune=new Float32Array(1)
tune[0]=1

function ground(ctx:Ctx){
  const surface=ctx.m.stadium.surface
  const kind=surface.includes('erre')||surface.includes('able')||surface.includes('atérite')?EARTH:
    surface.includes('erbe')||surface.includes('azon')?GRASS:HARD
  st[SOIL]=kind
  hex(kind===EARTH?'#e1a46a':kind===GRASS?'#b8d54c':'#d6d0c4',GROUND)
  hex(kind===EARTH?'#c98a52':kind===GRASS?'#92b34b':'#b9b2a6',GROUND2)
}

/** Couronne de tension autour du point de penalty : un battement. `power` règle l'opacité. */
effet('penalties.tension',(ctx,at)=>{
  const d=ctx.pool.draft()
  d.x=at.x;d.y=.034;d.z=at.z;d.mode=PLANE;d.cell=AIRE
  d.size=5.8;d.grow=5.2;d.life=.9;d.fadeIn=.1;d.fadeOut=.6;d.alpha=.62*at.power
  d.r=.05;d.g=.07;d.b=.13;d.rot=at.id*.35
  ctx.pool.add()
  ctx.cue(SON.tension,at.x,.7*at.power)
})
/** Élan : la couronne se referme en deux battements, le troisième est la frappe. */
effet('penalties.elan',(ctx,at)=>{
  for(let i=0;i<2;i++){
    const d=ctx.pool.draft()
    d.x=at.x;d.y=.034;d.z=at.z;d.mode=PLANE;d.cell=AIRE;d.delay=i*.3
    d.size=i?3.6:5.2;d.grow=i?2.1:3.6;d.life=.3;d.fadeIn=.1;d.fadeOut=i?.12:.3;d.alpha=i?.85:.72
    d.r=.05;d.g=.07;d.b=.13;d.rot=at.id*.35+i*.2;d.priority=KEY
    ctx.pool.add()
  }
  ctx.cue(SON.tension,at.x,1)
})
/** Frappe du penalty : étoile derrière le ballon, onde au sol, traits et motte. `dx` = sens du tir, `power` nul = sans son (reprise). */
effet('penalties.frappe',(ctx,at)=>{
  const {pool,rng}=ctx,sign=at.dx<0?-1:1
  let d=pool.draft()
  // L'étoile se pose au-dessus du ballon, sa pointe basse le touche : il reste visible dans les deux vues.
  // L'onde et les traits partent de côté, le tireur est entre la caméra et le ballon.
  d.x=at.x;d.y=.9;d.z=at.z;d.cell=ETOILE;d.size=1.2;d.grow=.5;d.life=.12;d.step=24;d.fadeOut=.2
  d.r=CREAM_R;d.g=CREAM_G;d.b=CREAM_B;d.rot=rng.range(-.3,.3);d.priority=KEY
  pool.add()
  d=pool.draft()
  d.x=at.x;d.y=.03;d.z=at.z;d.mode=PLANE;d.cell=ANNEAU;d.size=.9;d.grow=2.4;d.life=.24;d.fadeOut=.5;d.alpha=.95
  d.r=at.r2;d.g=at.g2;d.b=at.b2
  pool.add()
  const lines=ctx.n(6)
  for(let i=0;i<lines;i++){
    const side=i%2?1:-1,v=rng.range(6,9)
    d=pool.draft()
    d.x=at.x-sign*.1;d.y=.2;d.z=at.z+side*.3;d.vx=-sign*rng.range(.5,3);d.vz=side*v;d.vy=rng.range(.4,2.4)
    d.mode=STRETCH;d.cell=TRAIT_VITESSE;d.size=.5;d.grow=.16;d.long=2.4;d.life=rng.range(.16,.22);d.drag=7;d.step=24
    d.r=CREAM_R;d.g=CREAM_G;d.b=CREAM_B
    pool.add()
  }
  const soil=st[SOIL],bits=ctx.n(soil===HARD?2:5)
  for(let i=0;i<bits;i++){
    d=pool.draft()
    d.x=at.x-sign*.1;d.y=.08;d.z=at.z+rng.range(-.2,.2)
    d.vx=-sign*rng.range(1.5,4);d.vy=rng.range(2.4,4.6);d.vz=rng.range(-2.2,2.2)
    d.cell=soil===GRASS?BRIN:GRAIN;d.size=soil===GRASS?.4:.28;d.grow=d.size*.6;d.life=rng.range(.36,.55);d.gravity=-13;d.floor=.03
    d.rot=rng.range(0,TAU);d.spin=rng.range(-9,9);d.step=24;d.priority=AMBIENT
    const o=i%2?GROUND2:GROUND
    d.r=tints[o];d.g=tints[o+1];d.b=tints[o+2]
    pool.add()
  }
  // Sur l'herbe, seuls les brins volent ; la terre et le dur lèvent une bouffée, là où était le
  // ballon et quatre images après son départ : vue du tireur, elle le couvrirait sinon.
  if(soil!==GRASS){
    d=pool.draft()
    // Basse et petite : la caméra derrière le tireur voit le ballon partir à travers elle.
    d.x=at.x-sign*.1;d.y=.07;d.z=at.z;d.vx=-sign*1.4;d.vy=0;d.cell=BOUFFEE;d.frames=3;d.step=12;d.delay=.065
    d.size=.32;d.grow=.6;d.life=.36;d.drag=3;d.alpha=.85;d.priority=AMBIENT
    d.r=tints[GROUND];d.g=tints[GROUND+1];d.b=tints[GROUND+2]
    pool.add()
  }
  if(at.power>0)ctx.cue(SON.frappe,at.x,.9)
})
/**
 * Arrêt : éclat creux autour du gant, onde dans le plan de la cage,
 * éclats crème et or. `id` : 0 prise, 1 renvoi, 2 claquette, 3 effleurement.
 * `dx` = sens du tir, `scale` = force. Le ralenti du cinéma étire tout : durées courtes.
 */
effet('penalties.arret',(ctx,at)=>{
  const {pool,rng}=ctx,sign=at.dx<0?-1:1,k=at.scale
  let d=pool.draft()
  if(k>.7&&at.power>0&&ctx.feel.flash()){
    d.x=at.x;d.y=at.y;d.z=at.z;d.cell=HALO;d.blend=GLOW;d.size=2.2*k;d.grow=1.2*k;d.life=.05*tune[0];d.alpha=.8;d.priority=KEY
    d.r=1;d.g=.93;d.b=.7
    pool.add()
    d=pool.draft()
  }
  d.x=at.x;d.y=at.y;d.z=at.z;d.cell=CHOC;d.size=1.9*k;d.grow=1.5*k;d.life=.1*tune[0];d.fadeOut=.2;d.rot=rng.range(0,TAU);d.priority=KEY
  d.r=CREAM_R;d.g=CREAM_G;d.b=CREAM_B
  pool.add()
  // Onde dans le plan de la cage : deux cercles fins, or puis crème. Durées de scène : le ralenti du
  // cinéma les étire à 0,45 et 0,6 s réelles, le plafond de la retombée.
  for(let i=0;i<2;i++){
    d=pool.draft()
    d.x=at.x-sign*.04*(i+1);d.y=at.y;d.z=at.z;d.mode=PLANE;d.ax=-sign;d.ay=0;d.az=0;d.delay=.012+i*.03
    d.cell=ANNEAU_FIN;d.size=(i?.9:1.2)*k;d.grow=(i?3.4:2.6)*k;d.life=i?.15:.11;d.fadeOut=.6;d.alpha=i?.75:.95
    d.r=i?CREAM_R:GOLD_R;d.g=i?CREAM_G:GOLD_G;d.b=i?CREAM_B:GOLD_B;d.priority=KEY
    pool.add()
  }
  // Une prise étouffe le ballon : peu d'éclats, courts. Un renvoi les projette.
  const held=at.id===0,sparks=ctx.n(held?4:7)
  for(let i=0;i<sparks;i++){
    const a=i*TAU/sparks+rng.range(-.25,.25),v=(held?3.2:rng.range(5,8.5))*k
    d=pool.draft()
    d.x=at.x-sign*.1;d.y=at.y+.55*Math.sin(a)*k;d.z=at.z+.55*Math.cos(a)*k
    d.vx=-sign*rng.range(.4,2.4);d.vy=v*Math.sin(a)+1.2;d.vz=v*Math.cos(a)
    d.mode=STRETCH;d.cell=TRAIT_VITESSE;d.size=1.05*k;d.grow=.4;d.long=.8;d.life=held?.08:rng.range(.11,.15);d.gravity=-9;d.drag=3.5
    d.delay=.012
    const gold=i%3===0
    d.r=gold?GOLD_R:CREAM_R;d.g=gold?GOLD_G:CREAM_G;d.b=gold?GOLD_B:CREAM_B
    pool.add()
  }
  if(at.power>0)ctx.cue(SON.contact,at.x,k)
})
/** Réception du plongeon : poussière et débris du sol sous le gardien. `dz` = sens du plongeon. */
effet('penalties.reception',(ctx,at)=>{
  const {pool,rng}=ctx,soil=st[SOIL],side=at.dz<0?-1:1
  const puffs=soil===GRASS?0:ctx.n(soil===HARD?2:3)
  for(let i=0;i<puffs;i++){
    const d=pool.draft()
    d.x=at.x+rng.range(-.25,.25);d.y=.16;d.z=at.z+side*(.2+i*.34);d.vz=side*rng.range(.8,2);d.vy=rng.range(.3,.8)
    d.cell=BOUFFEE;d.frames=3;d.step=12;d.size=.45;d.grow=rng.range(.8,1.1);d.life=rng.range(.36,.5);d.drag=3;d.alpha=.82
    d.delay=i*.04;d.priority=AMBIENT
    d.r=tints[GROUND];d.g=tints[GROUND+1];d.b=tints[GROUND+2]
    pool.add()
  }
  const bits=ctx.n(soil===HARD?3:soil===GRASS?9:7)
  for(let i=0;i<bits;i++){
    const d=pool.draft()
    d.x=at.x+rng.range(-.4,.4);d.y=.06;d.z=at.z+side*rng.range(0,.9)
    d.vx=rng.range(-1.8,1.8);d.vy=rng.range(2.2,4.4);d.vz=side*rng.range(.6,3.2)
    d.cell=soil===GRASS?BRIN:GRAIN;d.size=soil===GRASS?.42:.3;d.grow=d.size*.6;d.life=rng.range(.34,.5);d.gravity=-13;d.floor=.03
    d.rot=rng.range(0,TAU);d.spin=rng.range(-9,9);d.step=24;d.priority=AMBIENT
    const o=i%2?GROUND2:GROUND
    d.r=tints[o];d.g=tints[o+1];d.b=tints[o+2]
    pool.add()
  }
})
/**
 * Poteau ou barre : étoile sur le montant, arcs de vibration de part et
 * d'autre, étincelles. `id` : 0 poteau, 1 barre. `dx` = sens du tir.
 */
effet('penalties.poteau',(ctx,at)=>{
  const {pool,rng}=ctx,sign=at.dx<0?-1:1,bar=at.id===1
  let d=pool.draft()
  // L'étoile se pose sur le montant, du côté opposé au ballon (`dy`,`dz`), branches en diagonale :
  // le ballon, à l'horizontale ou à la verticale d'elle, tombe entre deux branches dans les deux vues.
  d.x=at.x-sign*.12;d.y=at.y+at.dy*.7;d.z=at.z+at.dz*.7;d.cell=ETOILE;d.size=1.2;d.grow=.55;d.life=.13*tune[0];d.fadeOut=.2
  d.rot=Math.PI*.25+rng.range(-.08,.08);d.priority=KEY
  d.r=CREAM_R;d.g=CREAM_G;d.b=CREAM_B
  pool.add()
  // Trois vagues d'arcs, de chaque côté du montant, dans le plan de la cage.
  for(let w=0;w<3;w++)for(let j=0;j<2;j++){
    const out=j?1:-1
    d=pool.draft()
    d.x=at.x-sign*.06;d.y=at.y+(bar?out*.3:0);d.z=at.z+(bar?0:out*.3)
    d.vy=bar?out*1.6:0;d.vz=bar?0:out*1.6;d.drag=5
    d.mode=PLANE;d.ax=-sign;d.ay=0;d.az=0
    // Les arcs bombent vers +u de la case : on les tourne vers l'extérieur du montant.
    d.rot=bar?(out*sign>0?0:Math.PI):-out*Math.PI*.5
    d.cell=VIBRE;d.size=.75;d.grow=1.15;d.life=.2;d.delay=w*.11;d.fadeOut=.4;d.alpha=.95-w*.18;d.step=24;d.priority=KEY
    d.r=CREAM_R;d.g=CREAM_G;d.b=CREAM_B
    pool.add()
  }
  const sparks=ctx.n(6)
  for(let i=0;i<sparks;i++){
    const a=rng.range(0,TAU),v=rng.range(3,6)
    d=pool.draft()
    d.x=at.x-sign*.15;d.y=at.y;d.z=at.z;d.vx=-sign*rng.range(1,3.5);d.vy=v*Math.sin(a)+1.5;d.vz=v*Math.cos(a)
    d.cell=CROIX;d.size=.44;d.grow=.16;d.life=rng.range(.22,.36);d.gravity=-10;d.drag=2.5;d.spin=rng.range(-12,12);d.step=24
    d.r=CREAM_R;d.g=CREAM_G;d.b=CREAM_B
    pool.add()
  }
  if(at.power>0){
    ctx.feel.stop('light')
    // La caméra part dans l'axe du choc : de côté pour un poteau, vers le haut pour la barre.
    if(bar)ctx.feel.shake('medium',0,1)
    else ctx.feel.shake('medium',rng.sign(),0)
  }
})
/**
 * But de penalty que la famille « buts » ne voit pas (ralenti, reprise) ou
 * laisse passer : éclat creux aux couleurs du tireur, ondes dans le filet,
 * losanges qui retombent. Le jeu est arrêté, l'effet peut être grand.
 * `power` nul (reprise, ralenti du cinéma) : ni caméra, ni éclair, ni son.
 */
effet('penalties.but',(ctx,at)=>{
  const {pool,rng}=ctx,sign=at.dx<0?-1:1
  let d=pool.draft()
  if(at.power>0){
    ctx.feel.stop('strong');ctx.feel.shake('strong');ctx.feel.punch('medium')
    if(ctx.feel.flash()){
      d.x=at.x-sign*.3;d.y=at.y;d.z=at.z;d.cell=HALO;d.blend=GLOW;d.size=3.2;d.grow=1.6;d.life=.08*tune[0];d.alpha=.8;d.priority=KEY
      d.r=1;d.g=.93;d.b=.7
      pool.add()
      d=pool.draft()
    }
    ctx.cue(SON.but,at.x,1)
  }
  d.x=at.x-sign*.25;d.y=at.y;d.z=at.z;d.cell=CHOC;d.size=2.8;d.grow=2;d.life=.2*tune[0];d.fadeOut=.3;d.rot=rng.range(0,TAU);d.priority=KEY
  d.r=at.r2;d.g=at.g2;d.b=at.b2
  pool.add()
  // Onde dans le filet : un anneau épais aux couleurs du tireur, puis deux cercles fins.
  for(let i=0;i<3;i++){
    d=pool.draft()
    d.x=at.x-sign*(.5+.05*i);d.y=at.y;d.z=at.z;d.mode=PLANE;d.ax=-sign;d.ay=0;d.az=0;d.delay=i*.07
    d.cell=i?ANNEAU_FIN:ANNEAU;d.size=.9;d.grow=2.6+i*1.2;d.life=.26+i*.05;d.fadeOut=.35;d.alpha=.95-i*.1;d.priority=KEY
    d.r=i===2?CREAM_R:at.r;d.g=i===2?CREAM_G:at.g;d.b=i===2?CREAM_B:at.b
    pool.add()
  }
  const shards=ctx.n(12)
  for(let i=0;i<shards;i++){
    const a=i*TAU/shards+rng.range(-.2,.2),v=rng.range(3.5,7)
    d=pool.draft()
    d.x=at.x-sign*.5;d.y=at.y;d.z=at.z
    d.vx=-sign*rng.range(2,6);d.vy=v*Math.sin(a)+3.4;d.vz=v*Math.cos(a)
    d.cell=LOSANGE;d.size=.42;d.grow=.3;d.life=rng.range(.8,1.25);d.gravity=-11;d.drag=1.1;d.floor=.04;d.bounce=.3
    d.rot=rng.range(0,TAU);d.spin=rng.range(-10,10);d.step=24;d.fadeOut=.2
    const alt=i%3===0
    d.r=alt?at.r2:at.r;d.g=alt?at.g2:at.g;d.b=alt?at.b2:at.b
    pool.add()
  }
})

function place(ctx:Ctx,x:number,y:number,z:number,sign:number):At{
  const at=ctx.at()
  at.x=x;at.y=y;at.z=z;at.dx=sign
  at.r=tints[PRIMARY];at.g=tints[PRIMARY+1];at.b=tints[PRIMARY+2]
  at.r2=tints[ACCENT];at.g2=tints[ACCENT+1];at.b2=tints[ACCENT+2]
  return at
}
function idle(){
  st[LAST]=-1;st[FLAGS]=0;st[REPLAY]=0;st[BEAT]=-1
}
famille({
  name:'penalties',
  frame(ctx){
    const m=ctx.m,s=m.spot
    // Secousse de la réalisation : son enveloppe et son horloge, les limites du module commun.
    ctx.feel.drive(ctx.scene.trauma*6.25,ctx.scene.takeAge)
    if(!s||m.phase==='end'){idle();st[PLAYER]=-1;return}
    const sign=s.team?-1:1,X=m.pitch.halfLength,spotX=sign*m.pitch.spot,tick=s.tick
    if(s.player!==st[PLAYER]||club(s.team).id!==st[CLUB]){
      // Nouveau tireur : ses couleurs et le sol du stade, lus une fois.
      const c=club(s.team)
      st[PLAYER]=s.player;st[CLUB]=c.id
      hex(c.primary,PRIMARY);hex(c.accent,ACCENT)
      ground(ctx)
    }
    if(s.strike<0){
      const fresh=st[STRIKE]!==-1
      st[STRIKE]=-1;st[LAST]=-1;st[FLAGS]=0;st[REPLAY]=0
      if(fresh)st[BEAT]=-1
      // Le tireur entre et recule : la tension ne commence qu'avec le chrono du duel.
      if(s.entry||s.result)return
      const beat=Math.floor(tick/PULSE)
      if(beat!==st[BEAT]){
        st[BEAT]=beat
        const at=place(ctx,spotX,0,0,sign)
        at.id=beat;at.power=beat?1:.7
        ctx.play('penalties.tension',at)
      }
      return
    }
    if(s.strike!==st[STRIKE]){st[STRIKE]=s.strike;st[FLAGS]=0;st[REPLAY]=0;st[LAST]=-1}
    // La reprise au ralenti remonte le temps : les effets rejouent, sans caméra ni son.
    if(st[LAST]>=0&&tick<st[LAST]-REWIND){st[REPLAY]=1;st[FLAGS]=F_RUN|F_PUNCH}
    else if(st[REPLAY]&&tick>st[LAST]+40){st[REPLAY]=0;st[FLAGS]=-1}
    st[LAST]=tick
    const replay=st[REPLAY]===1,window=replay?TAPE:LIVE,flags=st[FLAGS]
    // Pendant le ralenti du cinéma, le pas de la scène est étiré : ni arrêt ni secousse propres.
    const c=s.contact
    const staged=!!c&&ctx.scene.takeAge>=0&&ctx.scene.takeAge<1.78
    const loud=replay||staged?0:1
    tune[0]=replay?.5:staged&&!ctx.reduced?.3:1
    if(tick<s.strike){
      if(!(flags&F_RUN)){
        st[FLAGS]|=F_RUN
        const at=place(ctx,spotX,0,0,sign)
        at.id=s.strike
        ctx.play('penalties.elan',at)
      }
      // Le resserrement dure 0,3 s : parti 18 pas avant, il culmine à la frappe.
      if(!(flags&F_PUNCH)&&s.strike-tick<=18){st[FLAGS]|=F_PUNCH;ctx.feel.punch('light')}
      return
    }
    if(!(flags&F_STRIKE)){
      st[FLAGS]|=F_STRIKE|F_RUN|F_PUNCH
      if(tick-s.strike<window){
        ctx.rng.seed(s.strike+1,s.player+2,1)
        const at=place(ctx,spotX,.11,0,sign)
        at.power=replay?0:1
        ctx.play('penalties.frappe',at)
        if(!replay)ctx.feel.shake('light')
      }
    }
    if(c&&!(flags&F_CONTACT)&&tick>=c.tick){
      st[FLAGS]|=F_CONTACT
      if(tick-c.tick<window){
        const at=place(ctx,c.x,c.y,c.z,sign)
        at.id=c.kind==='catch'?0:c.kind==='parry'?1:c.kind==='tip'?2:3
        at.scale=at.id<2?1:at.id===2?.8:.55
        at.power=replay?0:1
        ctx.rng.seed(s.strike+1,s.player+2,2)
        ctx.play('penalties.arret',at)
      }
    }
    if(s.post>=0&&!(flags&F_POST)&&tick>=s.post){
      st[FLAGS]|=F_POST
      if(tick-s.post<window){
        // Le ballon vient de rebondir : le montant est à un rayon de lui.
        const w=m.pitch.goalHalfWidth,h=m.pitch.crossbar,by=ctx.scene.by,bz=ctx.scene.bz
        const bar=Math.abs(Math.abs(bz)-w)>=Math.abs(by-h)
        const at=place(ctx,sign*X,bar?h:Math.min(h,by),bar?Math.max(-w,Math.min(w,bz)):(bz<0?-w:w),sign)
        at.id=bar?1:0;at.power=loud
        // Côté opposé au ballon, dans le plan de la cage.
        const oy=at.y-by,oz=at.z-bz,ol=Math.sqrt(oy*oy+oz*oz)||1
        at.dy=oy/ol;at.dz=oz/ol
        ctx.rng.seed(s.strike+1,s.player+2,3)
        ctx.play('penalties.poteau',at)
      }
    }
    if(s.result&&!(flags&F_RESULT)){
      st[FLAGS]|=F_RESULT
      st[SCORED]=tick
      if(s.result!=='goal')st[FLAGS]|=F_BURST
    }
    if((st[FLAGS]&(F_RESULT|F_BURST))===F_RESULT){
      // La famille « buts » éclate un but vu en direct (elle demande alors le son du but) : on lui
      // laisse la place. Pendant le ralenti et la reprise du cinéma, le match affiché est une copie
      // sans événements : personne d'autre ne le voit, l'éclat vient d'ici.
      for(let i=0;i<cues.count;i++)if(cues.id[i]===SON.but)st[FLAGS]|=F_BURST
      if(!(st[FLAGS]&F_BURST)&&tick-st[SCORED]>=NET){
        st[FLAGS]|=F_BURST
        const at=place(ctx,ctx.scene.bx,Math.max(.3,ctx.scene.by),ctx.scene.bz,sign)
        at.power=loud
        ctx.rng.seed(s.strike+1,s.player+2,4)
        ctx.play('penalties.but',at)
      }
    }
    const dive=s.dive
    if(dive&&dive.u&&dive.tick!==undefined&&!(flags&F_LAND)&&tick-dive.tick>=74){
      st[FLAGS]|=F_LAND
      if(tick-dive.tick<74+window){
        const p=m.players[s.keeper]
        const at=place(ctx,p.x,0,p.z,sign)
        at.dz=dive.u*sign
        ctx.rng.seed(s.strike+1,s.player+2,5)
        ctx.play('penalties.reception',at)
      }
    }
  },
  // Volontairement vide : la tentative en cours se reconnaît à ses pas, pas au match affiché.
  reset(){}
})
