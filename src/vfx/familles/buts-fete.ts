// La fête après le but, dans l'espace du terrain : confettis aux deux
// teintes du club qui tombent et rebondissent, serpentins du combo
// d'équipe, pluie d'étoiles du but décisif, marques derrière le buteur au
// début de la célébration, et gerbe de la glissade selon le sol du stade.
// Les poses et la caméra restent à celebration.ts : rien ici ne les lit
// autrement que par `ctx.scene`.
import { effet,type Ctx } from '../catalogue.ts'
import { FACE,STRETCH,PLANE,KEY,NORMAL,tint } from '../pool.ts'
import { CONFETTI,BOUFFEE,BRIN,GRAIN,GOUTTE,ANNEAU_FIN,ETOILE,ONDE,TRAIT_VITESSE } from '../formes.ts'
import { STADIUMS } from '../../stadiums.ts'
import { ETOILE5,SERPENTIN,MOTIF,MOTIFS } from './buts-formes.ts'
import { SPECIALE,EQUIPE,DECISIF,FIN } from './buts-regles.ts'
import { AMBIANCES } from './buts-tribune.ts'
import { CREME,OR } from './buts-eclat.ts'
import { R,tire } from './buts-hasard.ts'
import { marque } from './buts-partitions.ts'

const TAU=Math.PI*2
export { FIN }
/** Confettis, serpentins et étoiles émis par seconde, par palier (qualité Élevée). */
export const DEBIT=[32,40,48,56],SERPENTINS=[0,0,9,9],ETOILES=[0,0,0,13]
/** Couloir laissé libre devant le buteur, en mètres de part et d'autre. */
export const COULOIR=1.3

/**
 * Teintes de la fête : primaire, secondaire, appoint (signature ou accent). Les émetteurs y lisent des
 * marqueurs de palette (5 à 7) : les vraies teintes sont posées quand la partition est rejouée.
 */
export const teintes=new Float32Array([marque(5),0,0,marque(6),0,0,marque(7),0,0])
/**
 * Où et quand tombe une volée : centre x, centre z, âge du but au moment
 * de la volée, durée couverte, et dérive du centre en z (m/s : le buteur
 * qui glisse emmène la fête). Rempli par buts.ts avant chaque volée.
 */
export const lieu=new Float64Array(5)

/** Teinte d'un confetti d'après le tirage `u` : crème, or du but décisif, ou l'une des trois teintes. */
function colour(ctx:Ctx,tier:number,u:number){
  const d=ctx.pool.last
  if(tier>=DECISIF&&u<.2){d.r=OR[0];d.g=OR[1];d.b=OR[2];return}
  if(u<.16){d.r=CREME[0];d.g=CREME[1];d.b=CREME[2];return}
  // L'appoint (signature du buteur, sinon accent du club) colore un confetti sur six.
  const k=u>.84?6:u<.5?0:3
  d.r=teintes[k];d.g=teintes[k+1];d.b=teintes[k+2]
}
/**
 * Une volée de confettis au-dessus de la fête (`lieu`), étalée sur sa
 * durée par des retards : la fête n'émet que trois fois par but. Leur vie
 * s'arrête avant la reprise. Le volume s'élargit avec la profondeur,
 * comme le champ de la caméra de célébration, et laisse un couloir
 * devant le buteur.
 */
export function confettis(ctx:Ctx,count:number,tier:number,penalty:boolean,stadium:number){
  const p=ctx.pool,cx=lieu[0],cz=lieu[1],span=lieu[3]
  const wide=penalty?3:3.2,deep=penalty?4:5.5,front=penalty?4:1.4
  // Les papiers du public se mêlent aux confettis du club : leur forme et leurs teintes
  // sont celles de la tribune du stade, d'autant plus nombreux qu'elle en lance.
  const a=AMBIANCES[stadium],every=a.tints.length?(a.papers>=12?2:a.papers>=6?3:5):0
  for(let i=0;i<count;i++){
    tire(13)
    const delay=span*(i+R[12])/count,left=FIN-lieu[2]-delay,life=Math.min(2.1+.8*R[0],left)
    if(life<.5)continue
    const d=p.draft(),z=-deep+(deep+front)*R[1]
    let x=(2*R[2]-1)*(wide+.55*Math.max(0,-z))
    if(z>-.7&&Math.abs(x)<COULOIR)x=(x<0?-1:1)*(COULOIR+Math.abs(x))
    d.x=cx+x;d.z=cz+z+lieu[4]*delay;d.delay=delay
    // Les derniers partent plus bas : ils ont le temps de se poser avant la reprise.
    const top=Math.min(6.2,1.4+2.1*left),low=Math.min(1.9,top)
    d.y=low+(top-low)*R[3]
    d.vx=-.6+1.2*R[4];d.vy=-.3-1.1*R[5];d.vz=-.4+.9*R[6]
    d.gravity=-5.2;d.drag=2.3;d.floor=.03;d.bounce=.32
    d.cell=CONFETTI;d.mode=FACE;d.long=i%3===2?.42:1
    d.size=.24+.14*R[7];d.grow=d.size*.8
    d.rot=TAU*R[8];d.spin=(R[9]<.5?-1:1)*(3.5+5.5*R[10])
    d.life=life;d.fadeIn=.04;d.fadeOut=.1;d.priority=NORMAL
    if(every&&i%every===1){
      const n=(R[11]*3|0)*3,cell=i%2?a.other:a.paper
      d.cell=cell;d.long=1;d.size=(cell===SERPENTIN?.6:a.size*1.5)*(.85+.4*R[7]);d.grow=d.size*.8
      d.r=a.tints[n];d.g=a.tints[n+1];d.b=a.tints[n+2]
    }else colour(ctx,tier,R[11])
    p.add()
  }
}
/** Serpentins du combo d'équipe : plus grands, plus lents, derrière le groupe. */
export function serpentins(ctx:Ctx,count:number){
  const p=ctx.pool,cx=lieu[0],cz=lieu[1],span=lieu[3]
  for(let i=0;i<count;i++){
    tire(12)
    const delay=span*(i+R[11])/count,life=Math.min(2.2+.6*R[0],FIN-lieu[2]-delay)
    if(life<.5)continue
    const d=p.draft(),z=-5.5+4.7*R[1]
    d.x=cx+(2*R[2]-1)*(3+.55*-z);d.z=cz+z+lieu[4]*delay;d.delay=delay
    d.y=2.6+3.4*R[3]
    d.vx=-.8+1.6*R[4];d.vy=-.2-.7*R[5];d.vz=-.3+.7*R[6]
    d.gravity=-4.2;d.drag=3;d.floor=.05;d.bounce=.12
    d.cell=SERPENTIN;d.size=.5+.25*R[7];d.grow=d.size*.9
    d.rot=TAU*R[8];d.spin=(R[9]<.5?-1:1)*(1+1.6*R[10])
    d.life=life;d.fadeIn=.05;d.fadeOut=.1;d.step=12
    const k=i%2?3:0
    d.r=teintes[k];d.g=teintes[k+1];d.b=teintes[k+2]
    p.add()
  }
}
/** Pluie d'étoiles d'or du but décisif. */
export function pluie(ctx:Ctx,count:number){
  const p=ctx.pool,cx=lieu[0],cz=lieu[1],span=lieu[3]
  for(let i=0;i<count;i++){
    tire(12)
    const delay=span*(i+R[11])/count,life=Math.min(1.9+.7*R[0],FIN-lieu[2]-delay)
    if(life<.5)continue
    const d=p.draft(),z=-5+6*R[1]
    let x=(2*R[2]-1)*(3+.55*Math.max(0,-z))
    if(z>-.7&&Math.abs(x)<COULOIR)x=(x<0?-1:1)*(COULOIR+Math.abs(x))
    d.x=cx+x;d.z=cz+z+lieu[4]*delay;d.delay=delay
    d.y=3+3.4*R[3]
    d.vx=-.4+.8*R[4];d.vy=-.6-1.2*R[5];d.vz=-.2+.6*R[6]
    d.gravity=-7.5;d.drag=1.7;d.floor=.14;d.bounce=.5
    d.cell=ETOILE5;d.size=.36+.16*R[7];d.grow=d.size*.7
    d.rot=TAU*R[8];d.spin=(R[9]<.5?-1:1)*(2.5+3.5*R[10])
    d.life=life;d.fadeIn=.04;d.fadeOut=.1
    d.r=OR[0];d.g=OR[1];d.b=OR[2]
    p.add()
  }
}

/**
 * Marque posée derrière le buteur à l'ouverture de la célébration : rien
 * ne passe devant les visages. `power` = palier, `id` = club ; (r,g,b)
 * teinte du club, (r2,g2,b2) appoint.
 */
effet('buts.marque',(ctx,at)=>{
  const p=ctx.pool,tier=at.power
  // Première volée de confettis, déjà à mi-hauteur quand le plan s'ouvre.
  const first=ctx.n(16+4*tier)
  for(let i=0;i<first;i++){
    tire(12)
    const d=p.draft()
    d.x=at.x-4.5+9*R[0];d.y=1.6+2*R[1];d.z=at.z-.8-3.7*R[2]
    d.vx=-.6+1.2*R[3];d.vy=-.3-.9*R[4];d.vz=-.3+.7*R[5]
    d.gravity=-5.2;d.drag=2.3;d.floor=.03;d.bounce=.32
    d.cell=CONFETTI;d.long=i%3===2?.42:1;d.size=.24+.14*R[6];d.grow=d.size*.8
    d.rot=TAU*R[7];d.spin=(R[8]<.5?-1:1)*(3.5+5.5*R[9]);d.life=1.6+.7*R[10];d.fadeIn=.04;d.fadeOut=.1
    colour(ctx,tier,R[11])
    p.add()
  }
  if(tier>=SPECIALE){
    // Étoiles de la signature qui montent en arc derrière lui.
    const n=ctx.n(6)
    for(let i=0;i<n;i++){
      tire(2)
      const a=Math.PI*(.12+.76*i/Math.max(1,n-1)),d=p.draft()
      d.x=at.x+Math.cos(a)*2.4;d.y=.5+Math.sin(a)*.5;d.z=at.z-1.3-Math.sin(a)*.5
      d.vy=1.6+.8*R[0];d.drag=1.2
      d.cell=ETOILE;d.delay=.04*i;d.size=.22;d.grow=.5;d.life=.75;d.step=12;d.spin=R[1]<.5?-2.4:2.4;d.fadeOut=.18
      d.r=at.r2;d.g=at.g2;d.b=at.b2
      p.add()
    }
  }
  if(tier>=EQUIPE){
    // Le motif du club en arche, loin derrière le groupe et au-dessus des têtes.
    const n=ctx.n(7),club=at.id>=0&&at.id<MOTIFS?at.id:0
    for(let i=0;i<n;i++){
      const a=Math.PI*(.06+.88*i/Math.max(1,n-1)),d=p.draft()
      d.x=at.x+Math.cos(a)*3.1;d.y=2+Math.sin(a)*1.15;d.z=at.z-3
      d.vy=.35;d.drag=1
      d.cell=MOTIF+club;d.delay=.1+.05*i;d.size=.3;d.grow=.62;d.life=1.5;d.step=12;d.fadeOut=.14
      d.rot=(i%2?.18:-.18)
      if(i%2){d.r=at.r;d.g=at.g;d.b=at.b}else{d.r=at.r2;d.g=at.g2;d.b=at.b2}
      p.add()
    }
  }
  if(tier>=DECISIF){
    // Deux couronnes d'arcs d'or au sol, qui s'écartent de ses pieds.
    for(let ring=0;ring<2;ring++){
      const n=Math.max(6,ctx.n(12))
      for(let i=0;i<n;i++){
        const a=ring*.26+i*TAU/n,c=Math.cos(a),sn=Math.sin(a),d=p.draft()
        // Plan du sol : t = X, s = −Z (build.ts).
        d.x=at.x+c*.6;d.y=.05;d.z=at.z-sn*.6
        d.vx=c*4.6;d.vz=-sn*4.6;d.drag=2.2
        d.mode=PLANE;d.rot=a-Math.PI/2;d.cell=ONDE;d.delay=.22*ring;d.size=.6;d.grow=1.05;d.life=.7;d.step=24;d.fadeOut=.2
        d.r=OR[0];d.g=OR[1];d.b=OR[2];d.priority=ring?NORMAL:KEY
        p.add()
      }
    }
  }
})

// Sol de chaque stade pour la glissade : part de poussière (0–1), sa teinte,
// case des projections, leur teinte et leur nombre par seconde.
type Sol={dust:number;puff:readonly number[];bit:number;tint:readonly number[];bits:number;stretch:boolean}
const sol=(dust:number,puff:string,bit:number,colour:string,bits:number,stretch=false):Sol=>
  ({dust,puff:tint(puff),bit,tint:tint(colour),bits,stretch})
const sols:Record<string,Sol>={
  chezln:sol(.16,'#e6d2a2',BRIN,'#78cb86',16),
  rose:sol(.83,'#ffbb99',GRAIN,'#c87858',11),
  dakar:sol(.68,'#ffdc95',GRAIN,'#ddad5d',19),
  abidjan:sol(.76,'#deab74',GRAIN,'#b56842',13),
  atlas:sol(.14,'#85bd7c',BRIN,'#64dc88',18),
  quartier:sol(.95,'#edaa72',GRAIN,'#bc613b',14),
  biyem:sol(.8,'#e0a070',BRIN,'#6fae4a',10),          // latérite et herbe : poussière ocre, brins
  douala:sol(.35,'#b98a68',GOUTTE,'#8a5c40',16),      // terre humide : mottes et gouttes de boue
  dschang:sol(.3,'#dfe6c4',BRIN,'#74a852',18),        // herbe rase : surtout des brins
  kribi:sol(1,'#f2cf9a',GRAIN,'#e8bd82',18),          // sable : grande gerbe claire
  paris:sol(.25,'#aeb4be',TRAIT_VITESSE,'#f1f3f6',12,true), // bitume : traits de frottement
  rio:sol(.45,'#d9d2c4',GRAIN,'#b9b0a2',10),          // béton peint : poussière fine, éclats
  naples:sol(.5,'#c2b8b2',GRAIN,'#8f8480',12),        // pavés : poussière grise, gravillons
  buenos:sol(1,'#e3b07a',GRAIN,'#c98f58',10),         // terre sèche : le plus de poussière
  london:sol(.2,'#c4ccd2',GOUTTE,'#bfe3f2',18),       // béton mouillé : éclaboussures
  tokyo:sol(.2,'#b7d9cf',GRAIN,'#2c3a3c',20),         // synthétique : granulés noirs
  salle:sol(.12,'#cfe0ff',TRAIT_VITESSE,'#f7f9ff',14,true) // parquet : traits de glissade, presque pas de poussière
}
/** Un sol par stade, dans l'ordre de STADIUMS. */
export const SOLS=STADIUMS.map(s=>{
  if(!sols[s.id])throw Error('Sol de glissade manquant : '+s.id)
  return sols[s.id]
})

/** Appui des genoux et fin de la glissade de célébration, en secondes après le but (celebration.ts). */
export const GLISSE={appui:1.6,fin:2.75}
const sat=(x:number)=>x<0?0:x>1?1:x
/** Avancée du buteur (m, vers +Z) à l'âge `g` du but : loi de la glissade de celebration.ts. */
export function avanceGlissade(g:number){
  const t=g-.69,u=1-sat((t-.78)/1.45)
  return -3.45+2.54*sat(t/.84)+2.23*(1-u*u)
}
/** Vitesse de la glissade (m/s) à l'âge `g` du but : 2,23 m en 1,45 s, freinée. */
export function vitesseGlissade(g:number){
  const u=(g-.69-.78)/1.45
  return u<=0||u>=1?0:2.23*2*(1-u)/1.45
}
/** Choc des genoux au sol : bouffées de part et d'autre et onde courte. `id` = rang du stade. */
effet('buts.glissade.appui',(ctx,at)=>{
  const p=ctx.pool,s=SOLS[at.id>=0&&at.id<SOLS.length?at.id:0]
  const n=ctx.n(Math.round(3+5*s.dust))
  for(let i=0;i<n;i++){
    tire(8)
    const d=p.draft(),side=i%2?1:-1
    d.x=at.x+side*(.25+.25*R[0]);d.y=.16;d.z=at.z-.2+.45*R[1]
    d.vx=side*(1.4+1.6*R[2]);d.vy=.6+.9*R[3];d.vz=-.6+1.5*R[4];d.drag=3.4
    d.cell=BOUFFEE;d.frames=3;d.step=12;d.size=.22;d.grow=.5+.25*s.dust;d.life=.42+.18*R[5];d.fadeOut=.2
    d.rot=-.5+R[6];d.r=s.puff[0];d.g=s.puff[1];d.b=s.puff[2];d.priority=KEY
    p.add()
  }
  const d=p.draft()
  d.x=at.x;d.y=.04;d.z=at.z;d.mode=PLANE;d.cell=ANNEAU_FIN;d.size=.7;d.grow=2.3;d.life=.3;d.step=24;d.fadeOut=.3
  d.r=s.puff[0];d.g=s.puff[1];d.b=s.puff[2]
  p.add()
})
/**
 * Gerbe de la glissade entre les âges `from` et `to` du but, posée
 * d'avance le long du trajet (retards) à partir du point `lieu` occupé à
 * `from`. Le buteur glisse vers +Z : tout part derrière lui et sur les
 * côtés, d'autant plus qu'il va vite. Rend le nombre de pièces.
 */
export function glissade(ctx:Ctx,stadium:number,from:number,to:number){
  const p=ctx.pool,s=SOLS[stadium],x=lieu[0],z0=lieu[1]-avanceGlissade(from),span=to-from
  const pace=(vitesseGlissade(from)+vitesseGlissade((from+to)/2)*2+vitesseGlissade(to))/4/2.8
  const puffs=ctx.n((4+13*s.dust)*pace*span),bits=ctx.n(s.bits*pace*span)
  let made=0
  for(let i=0;i<puffs+bits;i++){
    tire(11)
    const delay=span*R[10],g=from+delay,speed=vitesseGlissade(g)/2.8
    if(speed<.09)continue
    const d=p.draft(),side=R[0]<.5?-1:1,z=z0+avanceGlissade(g)
    d.delay=delay
    if(i<puffs){
      d.x=x+side*(.22+.2*R[1]);d.y=.13;d.z=z-.05-.3*R[2]
      d.vx=side*(.6+.9*R[3]);d.vy=.2+.4*R[4];d.vz=-(.2+.7*R[5])*speed;d.drag=3
      d.cell=BOUFFEE;d.frames=3;d.step=12;d.size=.16;d.grow=.34+.26*s.dust;d.life=.4+.2*R[6];d.fadeOut=.2
      d.rot=-.6+1.2*R[7];d.r=s.puff[0];d.g=s.puff[1];d.b=s.puff[2]
    }else{
      d.x=x+side*(.15+.25*R[1]);d.y=.06;d.z=z-.1+.4*R[2]
      d.vx=side*(1+1.8*R[3]);d.vy=1.2+2*R[4];d.vz=(-.4+1.6*R[5])*speed
      d.gravity=-11;d.drag=.8;d.floor=.02;d.bounce=.25
      d.cell=s.bit;d.mode=s.stretch?STRETCH:FACE;d.long=s.stretch?2.2:1
      d.size=.11+.07*R[6];d.grow=d.size*.6;d.life=.45+.25*R[7];d.step=24;d.fadeOut=.15
      d.rot=TAU*R[8];d.spin=s.stretch?0:(R[9]<.5?-1:1)*(5+7*R[9])
      d.r=s.tint[0];d.g=s.tint[1];d.b=s.tint[2]
    }
    if(p.add())made++
  }
  return made
}
