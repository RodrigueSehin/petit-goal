// Réactions de la tribune, dans le calque d'effets seulement : drapeaux
// agités, papiers lancés, fumigènes dessinés, flashs de téléphone la
// nuit. Chaque stade a son ambiance. Rien ne touche au public ni aux
// décors : les places sont recalculées d'après la règle de supporters.ts
// (36 places sur la touche opposée, la moitié de chaque camp de son côté).
import type { Ctx } from '../catalogue.ts'
import { FACE,GLOW,AMBIENT,tint } from '../pool.ts'
import { HALO,CROIX,CONFETTI,LOSANGE,PETALE,GOUTTE,BOUFFEE,ETOILE } from '../formes.ts'
import { streetOffset } from '../../routes/quartier.ts'
import { STADIUMS } from '../../stadiums.ts'
import { SON } from '../sons.ts'
import { DRAPEAU,SERPENTIN } from './buts-formes.ts'
import { FIN } from './buts-regles.ts'
import { R,seme,tire } from './buts-hasard.ts'
import { marque } from './buts-partitions.ts'

const TAU=Math.PI*2
/** Places par moitié de tribune, places du kop (les plus proches du milieu), et recul de la rangée derrière la touche, en mètres. */
export const PLACES=18,KOP=12,RECUL_TRIBUNE=2.45
/** Période d'un battement (poignée de papiers, bouffée de fumigène, chance de flash) et durée d'un va-et-vient de drapeau. */
export const BATTEMENT=.42,POSE=.6
/** Retard de la tribune sur l'action : le public réagit après 0,22 s (docs/public.md). */
export const RETARD=.22
/** Écart minimal entre deux flashs de téléphone : il en reste un par seconde aux autres effets. */
export const ECART_FLASH=1

type Ambiance={
  /** Ce que fait cette tribune, en clair (doc et tests). */ nom:string
  /** Drapeaux par moitié au niveau 1 ; bâtons lumineux à la place des drapeaux. */ flags:number;sticks:boolean
  /** Papiers par battement, leur case (et une seconde, alternée), taille en mètres, vitesse de lancer. */
  papers:number;paper:number;other:number;size:number;lift:number
  /** Trois teintes locales des papiers ; vide : les couleurs du club. */ tints:Float32Array
  /** Foyers de fumigène par moitié, et teinte imposée (vide : celle du club). */ smoke:number;haze:Float32Array
  /** Chance d'un flash de téléphone par battement, la nuit. */ flash:number
}
const three=(a:string,b:string,c:string)=>new Float32Array([...tint(a),...tint(b),...tint(c)])
const none=new Float32Array(0)
function ambiance(nom:string,flags:number,papers:number,paper:number,tints:Float32Array,smoke:number,flash:number,
  more:{other?:number;size?:number;lift?:number;haze?:Float32Array;sticks?:boolean}={}):Ambiance{
  return {nom,flags,sticks:!!more.sticks,papers,paper,other:more.other??paper,size:more.size??.2,lift:more.lift??1,tints,smoke,
    haze:more.haze??none,flash}
}
const table:Record<string,Ambiance>={
  chezln:ambiance('losanges de la terrasse et rubans turquoise',4,7,LOSANGE,three('#3be0bd','#ff8944','#ffedbd'),0,.65,{other:SERPENTIN,size:.22}),
  rose:ambiance('pétales de flamboyant',3,8,PETALE,three('#ff6244','#df3657','#ffb763'),0,.48,{size:.27}),
  dakar:ambiance('rubans de la cour',5,4,SERPENTIN,three('#f5b72e','#329a90','#ffedd1'),0,.37,{size:.16}),
  abidjan:ambiance('papiers et fanions de la lagune',3,7,LOSANGE,three('#ff953d','#8647dc','#ffcc57'),0,.56,{other:CONFETTI}),
  atlas:ambiance('étoiles et banderoles du virage',6,6,ETOILE,three('#27b068','#f64856','#ffebc4'),1,.94,{other:SERPENTIN}),
  quartier:ambiance('fanions de la piste et papiers tricolores',4,5,CONFETTI,three('#28b575','#ed3f42','#ffcd39'),0,.5,{size:.22}),
  biyem:ambiance('drapeaux du quartier et feuilles de manguier',5,3,PETALE,three('#6fae4a','#e9a431','#ffe3ad'),0,.35,{size:.24}),
  douala:ambiance('losanges de pagne et un fumigène',3,7,LOSANGE,three('#eb6135','#2069a5','#f6b81d'),1,.45,{size:.22}),
  dschang:ambiance('écharpes et brume froide',4,2,PETALE,three('#ffcf62','#7c5499','#dcf3af'),2,.25,{haze:new Float32Array(tint('#eef3ea'))}),
  kribi:ambiance('gerbes d’écume et de sable',2,8,GOUTTE,three('#31afb5','#ffedbe','#f2cf9a'),0,.3,{size:.18,lift:1.15}),
  paris:ambiance('tickets de métro et écharpes',3,8,CONFETTI,three('#f6f1e2','#42779c','#9fd8c8'),1,.9,{size:.17}),
  rio:ambiance('serpentins et confettis de carnaval',3,9,CONFETTI,three('#fce34d','#248877','#057a9b'),0,.6,{other:SERPENTIN,size:.26,lift:1.1}),
  naples:ambiance('fumigènes et drapeaux',5,2,CONFETTI,none,3,.5),
  buenos:ambiance('papelitos',2,14,CONFETTI,three('#ffffff','#9fd4f2','#f5f0dc'),0,.4,{size:.22,lift:1.4}),
  london:ambiance('écharpes et pluie soulevée',5,4,GOUTTE,three('#bfe3f2','#e6eef2','#ff9827'),0,.8,{size:.16}),
  tokyo:ambiance('bâtons lumineux et pétales',6,5,PETALE,three('#ffb7d9','#fff2f8','#d64996'),0,1.3,{sticks:true,size:.2}),
  // Finale de la Coupe du Monde : drapeaux de toutes les nations et confettis tricolores sous les projecteurs.
  salle:ambiance('drapeaux des nations et confettis de la finale',7,10,CONFETTI,three('#f77f00','#ffffff','#009e60'),0,1.1,{other:ETOILE,size:.2})
}
/** Une ambiance par stade, dans l'ordre de STADIUMS. */
export const AMBIANCES=STADIUMS.map(s=>{
  if(!table[s.id])throw Error('Ambiance de tribune manquante : '+s.id)
  return table[s.id]
})
// Bâtons lumineux de Tokyo : magenta et cyan des néons.
const NEON=three('#ff4fa3','#6fe9ff','#fff2a8')

// Une réaction entière est composée d'un coup, avec des retards, puis gardée
// en partition (buts-partitions.ts) : la tribune n'émet rien pendant les
// images suivantes. Seuls le son (en retard de 0,22 s, avec l'image) et les
// flashs de téléphone (comptés par `feel` à l'instant où ils partent) attendent ici.
const CUE=0,CUE_X=1,CUE_LEVEL=2,LEFT=3,SINCE=4,BEAT=5
const st=new Float64Array(6)
// Tirage des flashs en petits entiers (suite congruente modulo 65 537) : même interprété, il n'alloue rien.
const HASH=0,SEUIL=1,TEAM=2
const it=new Int32Array(3)
export function resetTribune(){st.fill(0);it.fill(0);st[CUE]=-1;st[SINCE]=ECART_FLASH}
resetTribune()
/** Secondes de réaction restantes (tests). */
export const tribuneActive=()=>st[LEFT]
/** Durée réelle d'une réaction : celle d'un but tient dans la célébration, rien ne survit à la reprise. */
export const dureeReaction=(seconds:number,goal:boolean)=>goal?Math.min(seconds,FIN-RETARD-.12):seconds

/**
 * Compose une réaction dans la réserve courante, pour le camp des Verts
 * (moitié gauche de la tribune ; la partition se retourne pour les
 * visiteurs). `stadium` : rang dans STADIUMS ; `level` : 0,4 pour un montant,
 * 1 pour un but ordinaire, 2,4 pour un but décisif ; `goal` : la réaction
 * suit un but ; `variant` change les tirages. Les teintes du camp sont
 * les marqueurs 2 à 4 de la palette. Rend le nombre de pièces posées.
 */
export function composeTribune(ctx:Ctx,stadium:number,level:number,seconds:number,variant:number,goal:boolean){
  const m=ctx.m,p=ctx.pool,a=AMBIANCES[stadium],k=ctx.budget.crowd
  const wide=m.pitch.halfWidth>11,space=wide?1.055:.945,z=m.stadium.id==='quartier'?streetOffset(m.pitch.halfWidth<11)-16.5:-(m.pitch.halfWidth+RECUL_TRIBUNE)
  const total=dureeReaction(seconds,goal)
  let made=0
  seme(4001,variant+1,stadium+2)
  // Le camp qui réagit se serre vers la ligne médiane, comme un kop : c'est là que regarde la caméra de
  // célébration (le buteur fête près du milieu, devant les supporters adverses). `idx` compte les places
  // depuis le milieu de la tribune.
  // Drapeaux (ou bâtons) : toujours aux mêmes places, un va-et-vient par pose.
  const flags=a.flags?Math.min(10,Math.max(level>=.5?1:0,Math.round(a.flags*level*k))):0
  const loops=Math.max(1,Math.round(total/POSE)),pose=total/loops
  for(let j=0;j<flags;j++){
    const idx=j+(j>>1),x=(-.5-idx)*space
    for(let l=0;l<loops;l++){
      const d=p.draft(),lean=((l+j)%2?1:-1)*(.16+.05*(j%3))
      d.x=x;d.z=z-.18;d.delay=RETARD+l*pose;d.life=pose;d.fadeOut=0;d.priority=AMBIENT
      if(a.sticks){
        d.y=2.35+.12*(j%3);d.cell=LOSANGE;d.long=.36;d.size=d.grow=.8
        d.rot=-lean*1.6;d.spin=lean*3.2/pose
        const n=(j%2)*3
        d.r=NEON[n];d.g=NEON[n+1];d.b=NEON[n+2]
      }else{
        d.y=2.8+.2*((j*5+variant)%3);d.cell=DRAPEAU;d.frames=3;d.size=d.grow=1.55+.22*(j%3)
        d.rot=-lean;d.spin=lean*2/pose
        d.r=marque(2+j%2);d.g=0;d.b=0
      }
      // Le drapeau se lève à la première pose et se replie à la dernière.
      if(l===0)d.size*=.3
      if(l===loops-1)d.grow*=.3
      if(p.add())made++
    }
  }
  // Papiers : lancés vers le terrain par poignées pendant les deux premiers tiers.
  const throws=Math.max(1,Math.floor(total*.68/BATTEMENT))
  const papers=a.papers?Math.min(14,Math.max(level>=.9?1:0,Math.round(a.papers*level*k))):0
  for(let t=0;t<throws;t++)for(let j=0;j<papers;j++){
    tire(13)
    const delay=RETARD+(t+.6*R[12])*BATTEMENT,life=Math.min(1.2+.5*R[0],goal?FIN-.1-delay:9)
    if(life<.4)continue
    const d=p.draft(),idx=R[1]*KOP|0,cell=j%2?a.other:a.paper
    d.x=(-.5-idx)*space-.3+.6*R[2];d.y=1.7+.4*R[3];d.z=z+.2;d.delay=delay
    d.vx=-1.3+2.6*R[4];d.vy=(4+2.6*R[5])*a.lift;d.vz=.6+1.6*R[6]
    d.gravity=-7.4;d.drag=1.5;d.floor=.03;d.bounce=.2
    d.cell=cell;d.mode=FACE
    d.size=a.size*(.85+.4*R[7])*(cell===SERPENTIN?2.2:1);d.grow=d.size*.8
    d.rot=TAU*R[8];d.spin=(R[9]<.5?-1:1)*(3+5*R[10])
    d.life=life;d.fadeIn=.05;d.fadeOut=.12;d.priority=AMBIENT
    const n=R[11]*3|0
    if(a.tints.length){d.r=a.tints[n*3];d.g=a.tints[n*3+1];d.b=a.tints[n*3+2]}
    else{d.r=marque(2+n);d.g=0;d.b=0}
    if(p.add())made++
  }
  // Fumigènes : une torche et un panache de bouffées dessinées par foyer.
  const fires=a.smoke?Math.min(a.smoke,Math.max(level>=.9?1:0,Math.round(a.smoke*Math.min(1,level)*Math.max(k,.5)))):0
  const puffs=Math.max(0,Math.floor((total-.5)/(BATTEMENT*.5))),torches=Math.max(0,Math.floor((total-.3)/BATTEMENT))
  for(let j=0;j<fires;j++){
    const idx=1+j*4,x=(-.5-idx)*space
    for(let q=0;q<puffs;q++){
      tire(6)
      const delay=RETARD+q*BATTEMENT*.5,life=Math.min(1.05+.3*R[0],goal?FIN-.1-delay:9)
      if(life<.4)continue
      const d=p.draft()
      d.x=x-.25+.5*R[1];d.y=2.1+.3*(q%2);d.z=z-.35;d.delay=delay
      d.vx=-.35+.7*R[2];d.vy=1.2+.7*R[3];d.drag=.5
      d.cell=BOUFFEE;d.frames=3;d.step=12
      d.size=.55;d.grow=1.5+.5*R[4];d.life=life;d.fadeOut=.22;d.rot=-.4+.8*R[5];d.priority=AMBIENT
      if(a.haze.length){d.r=a.haze[0];d.g=a.haze[1];d.b=a.haze[2]}
      else{d.r=marque(2+j%2);d.g=0;d.b=0}
      if(p.add())made++
    }
    if(!a.haze.length)for(let q=0;q<torches;q++){
      const d=p.draft()
      d.x=x;d.y=2.02;d.z=z-.2;d.delay=RETARD+q*BATTEMENT
      d.cell=ETOILE;d.size=.5;d.grow=.3;d.life=BATTEMENT;d.step=12;d.rot=q*.8;d.spin=4;d.fadeOut=0;d.priority=AMBIENT
      d.r=1;d.g=.9;d.b=.62
      if(p.add())made++
    }
  }
  return made
}
/** Annonce une réaction qui vient d'être rejouée : son et flashs partiront à leur heure, dans `tribune`. */
export function annonce(ctx:Ctx,stadium:number,team:number,level:number,seconds:number,serial:number,goal:boolean){
  const space=ctx.m.pitch.halfWidth>11?1.055:.945
  st[CUE]=RETARD;st[CUE_X]=(team?9:-9)*space;st[CUE_LEVEL]=Math.min(1,.45+.3*level)
  st[LEFT]=RETARD+dureeReaction(seconds,goal);st[BEAT]=-RETARD
  // Chance d'un flash par battement, ramenée à un seuil entier.
  it[SEUIL]=AMBIANCES[stadium].flash*Math.min(1.4,level)*.6*65537|0;it[TEAM]=team;it[HASH]=(serial*7919+team*31+1)%65537
}

/** À appeler à chaque image : son de la réaction et flashs de téléphone. */
export function tribune(ctx:Ctx){
  const dt=ctx.dt
  st[SINCE]+=dt
  if(st[CUE]>=0&&(st[CUE]-=dt)<=0){
    st[CUE]=-1
    ctx.cue(SON.tribune,st[CUE_X],st[CUE_LEVEL])
  }
  if(st[LEFT]<=0)return
  st[LEFT]-=dt;st[BEAT]+=dt
  if(st[BEAT]<BATTEMENT)return
  st[BEAT]-=BATTEMENT
  // Flash de téléphone, la nuit seulement : petit, un par seconde au plus, et compté par `feel`.
  if(!ctx.night||st[SINCE]<ECART_FLASH)return
  const h=it[HASH]=(it[HASH]*75+74)%65537
  if(h>=it[SEUIL]||!ctx.feel.flash())return
  st[SINCE]=0
  const m=ctx.m,p=ctx.pool,space=m.pitch.halfWidth>11?1.055:.945,z=m.stadium.id==='quartier'?streetOffset(m.pitch.halfWidth<11)-16.5:-(m.pitch.halfWidth+RECUL_TRIBUNE)
  const idx=h%KOP,x=(it[TEAM]?.5+idx:-.5-idx)*space
  let d=p.draft()
  d.x=x;d.y=1.58;d.z=z+.25
  d.cell=HALO;d.blend=GLOW;d.size=.5;d.grow=.9;d.life=.08;d.alpha=.85;d.fadeOut=.5;d.priority=AMBIENT
  d.r=1;d.g=.98;d.b=.9
  p.add()
  d=p.draft()
  d.x=x;d.y=1.58;d.z=z+.26
  d.cell=CROIX;d.size=.2;d.grow=.5;d.life=.1;d.step=24;d.fadeOut=0;d.priority=AMBIENT
  d.r=1;d.g=.97;d.b=.88
  p.add()
}
