// Le sol de chaque stade et ce que soulèvent un appui, une glissade ou un
// tacle. Chaque terrain a sa matière (nuage dessiné, brins, mottes ou
// éclats, gouttes) et ses deux teintes. Module pur.
import { STADIUMS } from '../../stadiums.ts'
import { tint,STRETCH,PLANE,AMBIENT } from '../pool.ts'
import { glyph,CLAIR } from '../atlas.ts'
import { ANNEAU_FIN,BOUFFEE,BRIN,GRAIN,GOUTTE,inked,flat } from '../formes.ts'
import { effet,type Ctx,type At } from '../catalogue.ts'
import { T,rang } from './jeu-hasard.ts'

type Sol={nom:string
  /** Parts de nuage, de brins, de grains et de gouttes (somme 1). */ nuage:number;brins:number;grains:number;gouttes:number
  /** Teintes du nuage (ou des gouttes) et des éclats (brins, grains). */ voile:string;eclat:string;herbe?:string
  /** Sol dur : rien ne vole sous un simple appui, les éclats rebondissent. */ dur?:boolean
  /** Les appuis laissent une trace. */ trace?:boolean}
// La matière suit `surface`. Les teintes sont plus claires que `soil` : une motte de la
// couleur du terrain, ou plus sombre, ne laisse voir que son rehaut. Claire et cernée
// d'encre, elle se lit de jour comme de nuit ; l'ombre vient du matériau commun.
const SOLS:Record<string,Sol>={
  chezln:{nom:'gazon de la terrasse',nuage:0,brins:.84,grains:.16,gouttes:0,voile:'#97cf75',eclat:'#de9b60',herbe:'#96e288'},
  rose:{nom:'terre ocre',nuage:.62,brins:0,grains:.38,gouttes:0,voile:'#f5b994',eclat:'#de8767'},
  dakar:{nom:'sable tassé',nuage:.34,brins:0,grains:.66,gouttes:0,voile:'#fce2b1',eclat:'#efc374',trace:true},
  abidjan:{nom:'terre fauve',nuage:.5,brins:.08,grains:.42,gouttes:0,voile:'#e6b98c',eclat:'#b77348',herbe:'#a6ae47'},
  atlas:{nom:'pelouse striée',nuage:0,brins:.91,grains:.09,gouttes:0,voile:'#8ac783',eclat:'#d3b77f',herbe:'#7de697'},
  quartier:{nom:'terre battue',nuage:.68,brins:0,grains:.32,gouttes:0,voile:'#f6bc87',eclat:'#d7824b'},
  biyem:{nom:'latérite et herbe',nuage:.45,brins:.3,grains:.25,gouttes:0,voile:'#f3c9a2',eclat:'#de9a68',herbe:'#a8dc68'},
  douala:{nom:'terre humide',nuage:0,brins:0,grains:.6,gouttes:.4,voile:'#ecd3b4',eclat:'#cf9a72'},
  dschang:{nom:'herbe rase',nuage:0,brins:.75,grains:.25,gouttes:0,voile:'#b4e47c',eclat:'#b89a6a',herbe:'#b4e47c'},
  kribi:{nom:'sable',nuage:.45,brins:0,grains:.55,gouttes:0,voile:'#fdecc8',eclat:'#f3d199',trace:true},
  paris:{nom:'bitume',nuage:.35,brins:0,grains:.65,gouttes:0,voile:'#d2d7df',eclat:'#9da4b3',dur:true},
  rio:{nom:'béton',nuage:.7,brins:0,grains:.3,gouttes:0,voile:'#f0e9d9',eclat:'#c9bfad',dur:true},
  naples:{nom:'pavés',nuage:.15,brins:0,grains:.85,gouttes:0,voile:'#d9d0c9',eclat:'#b3a69e',dur:true},
  buenos:{nom:'terre sèche',nuage:.8,brins:0,grains:.2,gouttes:0,voile:'#f5dcb4',eclat:'#dfae7c'},
  london:{nom:'béton en cage',nuage:.5,brins:0,grains:.5,gouttes:0,voile:'#cfdadd',eclat:'#93a5ab',dur:true},
  tokyo:{nom:'gazon synthétique',nuage:0,brins:.4,grains:.6,gouttes:0,voile:'#8ff2e0',eclat:'#5b5f7a',herbe:'#8ff2e0',dur:true},
  salle:{nom:'parquet de la salle',nuage:.2,brins:0,grains:.8,gouttes:0,voile:'#cfe0ff',eclat:'#f7a24a',dur:true}
}
// Table plate : seuils cumulés, trois teintes, drapeaux.
const CH=14,NUAGE=0,BRINS=1,GRAINS=2,VOILE=3,ECLAT=6,HERBE=9,DUR=12,TRACE=13
const T_=new Float32Array(STADIUMS.length*CH)
STADIUMS.forEach((s,i)=>{
  const sol=SOLS[s.id],o=i*CH
  T_[o+NUAGE]=sol.nuage;T_[o+BRINS]=sol.nuage+sol.brins;T_[o+GRAINS]=sol.nuage+sol.brins+sol.grains
  T_.set(tint(sol.voile),o+VOILE);T_.set(tint(sol.eclat),o+ECLAT);T_.set(tint(sol.herbe??sol.eclat),o+HERBE)
  T_[o+DUR]=sol.dur?1:0;T_[o+TRACE]=sol.trace?1:0
})
/** Rang du stade dans la table des sols (0 si inconnu). */
export function rangDuSol(id:string){
  for(let i=0;i<STADIUMS.length;i++)if(STADIUMS[i].id===id)return i
  return 0
}
export const nomDuSol=(id:string)=>SOLS[id]?.nom??''
export const solDur=(k:number)=>T_[k*CH+DUR]>0
export const solATraces=(k:number)=>T_[k*CH+TRACE]>0

/** Empreinte de semelle, posée à plat dans le sable. */
export const SEMELLE=glyph('jeu-semelle',c=>{
  c.beginPath();c.ellipse(.1,0,.78,.36,0,0,Math.PI*2);inked(c,undefined,.1)
  c.beginPath();c.ellipse(.42,-.04,.26,.16,0,0,Math.PI*2);flat(c,CLAIR)
})

// Entrée de la gerbe, rangée ici pour ne passer aucun flottant en argument :
// x, z, sens (dx,dz), force.
const Q=new Float32Array(5)
/**
 * Sème `n` éclats du sol `k` depuis l'entrée `Q`. La force vaut 1 pour
 * un appui, 2,4 pour une glissade. Les formes restent sous 0,6 m.
 * Les tirages viennent de `T` : appeler `tire` avant.
 */
function gerbe(ctx:Ctx,k:number,n:number,priority:number){
  const o=k*CH,pool=ctx.pool,dur=T_[o+DUR]>0,x=Q[0],z=Q[1],dx=Q[2],dz=Q[3],force=Q[4]
  for(let i=0;i<n;i++){
    const d=pool.draft(),t=T[rang()]
    const a=T[rang()]*1.1-.55,c=Math.cos(a),s=Math.sin(a)
    const ux=dx*c-dz*s,uz=dx*s+dz*c,v=force*(.7+.55*T[rang()]),u=T[rang()],w=T[rang()]
    // Une glissade arrache de plus gros morceaux qu'un appui.
    const gros=Math.min(1.5,.8+.25*force),haut=force>1.8?1.35:1
    d.x=x+u*.2-.1+ux*.12;d.z=z+w*.2-.1+uz*.12;d.priority=priority
    if(t<T_[o+NUAGE]){
      // Nuage dessiné : trois images, douze poses par seconde, il se déchire au lieu de fondre.
      d.cell=BOUFFEE;d.frames=3;d.step=12;d.y=.16;d.vx=ux*v*.9;d.vz=uz*v*.9;d.vy=.5;d.drag=4.5
      d.size=.3+.06*force;d.grow=Math.min(.6,.42+.1*force);d.life=.26+.08*u;d.alpha=.9;d.fadeOut=.18
      d.rot=w*.8-.4;d.r=T_[o+VOILE];d.g=T_[o+VOILE+1];d.b=T_[o+VOILE+2]
    }else if(t<T_[o+BRINS]){
      d.cell=BRIN;d.step=24;d.y=.1;d.vx=ux*v*1.6;d.vz=uz*v*1.6;d.vy=(2.2+1.2*u)*haut;d.gravity=-11;d.drag=1.2
      d.size=Math.min(.6,(.34+.12*w)*gros);d.grow=d.size*.75;d.life=.28+.08*u;d.rot=w*6.28;d.spin=u*18-9;d.fadeOut=.15
      d.r=T_[o+HERBE];d.g=T_[o+HERBE+1];d.b=T_[o+HERBE+2]
    }else if(t<T_[o+GRAINS]){
      d.cell=GRAIN;d.step=24;d.y=.08;d.vx=ux*v*2;d.vz=uz*v*2;d.vy=(1.8+1.4*u)*haut;d.gravity=-12;d.drag=.8
      d.size=Math.min(.6,(.26+.1*w)*gros);d.grow=d.size*.72;d.life=.22+.1*u;d.rot=w*6.28;d.spin=u*24-12;d.fadeOut=.12
      if(dur){d.floor=.05;d.bounce=.45}
      d.r=T_[o+ECLAT];d.g=T_[o+ECLAT+1];d.b=T_[o+ECLAT+2]
    }else{
      // Gouttes de boue étirées le long de leur course.
      d.cell=GOUTTE;d.mode=STRETCH;d.long=1.7;d.y=.1;d.vx=ux*v*2.2;d.vz=uz*v*2.2;d.vy=(2+1.2*u)*haut;d.gravity=-12
      d.size=Math.min(.35,(.2+.08*w)*gros);d.grow=d.size*.75;d.life=.24+.08*u;d.fadeOut=.15
      d.r=T_[o+VOILE];d.g=T_[o+VOILE+1];d.b=T_[o+VOILE+2]
    }
    pool.add()
  }
}
/** Gerbe du sol pour le code des moments : `n` éclats du sol `k` en (x,z), lancés vers (dx,dz). */
export function seme(ctx:Ctx,k:number,x:number,z:number,dx:number,dz:number,n:number,force:number,priority:number){
  Q[0]=x;Q[1]=z;Q[2]=dx;Q[3]=dz;Q[4]=force
  gerbe(ctx,k,n,priority)
}
/** La même, lue dans le brouillon de position : `id` sol, `x,z`, `dx,dz`, `power` force. Rien n'est passé en flottant. */
export function semeAt(ctx:Ctx,at:At,n:number,priority:number){
  Q[0]=at.x;Q[1]=at.z;Q[2]=at.dx;Q[3]=at.dz;Q[4]=at.power
  gerbe(ctx,at.id,n,priority)
}
/** Trace d'un appui dans le sable : décalcomanie qui s'efface en trois secondes. `at.power` : cap du pied. */
export function trace(ctx:Ctx,at:At){
  const d=ctx.pool.draft(),o=at.id*CH
  d.cell=SEMELLE;d.mode=PLANE;d.x=at.x;d.y=.012;d.z=at.z;d.rot=at.power-Math.PI/2
  d.size=d.grow=.3;d.long=1;d.life=3*ctx.budget.density;d.alpha=.42;d.fadeOut=.5;d.priority=AMBIENT
  d.r=T_[o+ECLAT]*.62;d.g=T_[o+ECLAT+1]*.56;d.b=T_[o+ECLAT+2]*.5
  ctx.pool.add()
}

// Recettes nommées. `at.id` : rang du stade ; `at.dx,dz` : sens ; `at.power` : force.
/** Appui marqué, passe ou contrôle : deux éclats au plus (`at.scale`). */
effet('jeu.appui',(ctx,at)=>semeAt(ctx,at,ctx.n(at.scale),AMBIENT))
/** Glissade : gerbe continue, dans le sens de la glissade. */
effet('jeu.glissade',(ctx,at)=>semeAt(ctx,at,ctx.n(3),AMBIENT))
effet('jeu.trace',trace)

// La ride s'éteint plus tôt près du bord. Les gouttes peuvent, elles,
// retomber sur la terre. Le sillage du ballon reste plus bas qu'un appui.
effet('jeu.flaque',(ctx,at)=>{
  const force=at.power,depth=at.scale,ball=at.id===1
  const reach=Math.min(1.14*depth,.44+force*.85)
  if(reach>.13){
    const d=ctx.pool.draft()
    d.cell=ANNEAU_FIN;d.mode=PLANE;d.x=at.x;d.z=at.z;d.y=.022
    d.size=.19;d.grow=reach;d.alpha=.83;d.life=.14+reach*.35;d.fadeOut=.72
    d.r=.55;d.g=.91;d.b=1;d.priority=AMBIENT
    ctx.pool.add()
  }
  // En mode réduit, garder la ride et alléger le jet sans masquer le contact.
  const n=ctx.n((ball?3:3+Math.floor(force*5))-(ctx.reduced?1:0))
  for(let i=0;i<n;i++){
    const d=ctx.pool.draft(),side=i%2?1:-1,t=T[rang()]
    const spread=side*(.8+T[rang()]*1.6)*force,push=(.82+T[rang()])*force
    d.cell=GOUTTE;d.mode=STRETCH;d.priority=AMBIENT
    d.x=at.x-at.dz*side*.09;d.z=at.z+at.dx*side*.09;d.y=.045
    d.vx=at.dx*push-at.dz*spread;d.vz=at.dz*push+at.dx*spread
    d.vy=(ball?.66:1.08)*(1.56+t*1.72)*force;d.gravity=-11;d.drag=.9
    d.size=(ball?.14:.19)+.099*t;d.long=1.6;d.grow=.085
    d.life=.058+d.vy*.145;d.fadeOut=.32
    d.r=t>.48?.78:.23;d.g=t>.48?.97:.72;d.b=1
    ctx.pool.add()
  }
})
