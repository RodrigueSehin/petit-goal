// Réserve de particules. Tout est alloué une fois : un seul tableau
// typé, un brouillon réutilisé, aucune création d'objet pendant le jeu.
// Ce module est pur (ni DOM ni PlayCanvas) pour être testé sous Node.

export const CAPACITY=768
export const STRIDE=32
// Orientation du carré dessiné.
export const FACE=0      // tourné vers la caméra
export const STRETCH=1   // étiré le long de sa vitesse, face caméra
export const AXIS=2      // étiré le long d'un axe fixe (ax,ay,az), face caméra
export const PLANE=3     // posé dans un plan de normale (ax,ay,az) : sol par défaut
// Mélange.
export const INK=0       // opaque dessiné, contour d'encre
export const GLOW=1      // additif, compté dans le plafond de surface
// Priorité quand la réserve est pleine.
export const AMBIENT=0,NORMAL=1,KEY=2

const X=0,Y=1,Z=2,VX=3,VY=4,VZ=5,AGE=6,LIFE=7,S0=8,S1=9,ROT=10,SPIN=11,GRAV=12,DRAG=13,ALPHA=14,IN=15,OUT=16,
  LONG=17,R=18,G=19,B=20,CELL=21,FRAMES=22,MODE=23,BLEND=24,STEP=25,PRIO=26,FLOOR=27,AX=28,AY=29,AZ=30,BOUNCE=31
export const F={X,Y,Z,VX,VY,VZ,AGE,LIFE,S0,S1,ROT,SPIN,GRAV,DRAG,ALPHA,IN,OUT,LONG,R,G,B,CELL,FRAMES,MODE,BLEND,STEP,PRIO,FLOOR,AX,AY,AZ,BOUNCE}

export type Draft={
  x:number;y:number;z:number;vx:number;vy:number;vz:number
  /** Retard avant l'apparition, en secondes. */ delay:number
  life:number
  /** Taille en mètres au début et à la fin. */ size:number;grow:number
  rot:number;spin:number
  /** Accélération verticale (m/s², négatif vers le bas) et frottement (1/s). */ gravity:number;drag:number
  alpha:number
  /** Parts de la vie passées à apparaître et à disparaître. */ fadeIn:number;fadeOut:number
  /** Longueur relative pour STRETCH et AXIS, largeur/hauteur pour les autres. */ long:number
  /** Teinte 0–1. */ r:number;g:number;b:number
  /** Case de l'atlas et nombre d'images successives jouées sur la vie. */ cell:number;frames:number
  mode:number;blend:number
  /** Cadence dessinée : nombre de poses par seconde, 0 pour un mouvement continu. */ step:number
  priority:number
  /** Hauteur du sol pour le rebond, négatif pour aucun. */ floor:number;bounce:number
  ax:number;ay:number;az:number
}

export function createPool(){
  const f=new Float32Array(CAPACITY*STRIDE)
  let count=0,limit=CAPACITY,refused=0,peak=0
  const d:Draft={x:0,y:0,z:0,vx:0,vy:0,vz:0,delay:0,life:.3,size:.3,grow:.3,rot:0,spin:0,gravity:0,drag:0,alpha:1,
    fadeIn:0,fadeOut:.25,long:1,r:1,g:1,b:1,cell:0,frames:1,mode:FACE,blend:INK,step:0,priority:NORMAL,floor:-1,bounce:.35,ax:0,ay:1,az:0}
  function victim(priority:number){
    // La plus avancée des particules moins importantes cède sa place.
    let best=-1,score=-1
    for(let i=0;i<count;i++){
      const o=i*STRIDE
      if(f[o+PRIO]>=priority)continue
      const s=(priority-f[o+PRIO])+Math.max(0,f[o+AGE])/f[o+LIFE]
      if(s>score){score=s;best=i}
    }
    return best
  }
  return {
    data:f,
    get count(){return count},
    get limit(){return limit},
    get refused(){return refused},
    get peak(){return peak},
    setLimit(n:number){limit=Math.max(8,Math.min(CAPACITY,n|0))},
    /** Remet le brouillon à ses valeurs par défaut et le rend. */
    draft():Draft{
      d.x=d.y=d.z=d.vx=d.vy=d.vz=d.delay=0;d.life=.3;d.size=d.grow=.3;d.rot=d.spin=d.gravity=d.drag=0;d.alpha=1
      d.fadeIn=0;d.fadeOut=.25;d.long=1;d.r=d.g=d.b=1;d.cell=0;d.frames=1;d.mode=FACE;d.blend=INK;d.step=0
      d.priority=NORMAL;d.floor=-1;d.bounce=.35;d.ax=0;d.ay=1;d.az=0
      return d
    },
    /** Le brouillon courant, sans le remettre à zéro (pour émettre une série proche). */
    get last(){return d},
    /** Copie le brouillon dans la réserve. Faux si le plafond l'a refusé. */
    add(){
      let i=count
      if(count>=limit){
        i=d.priority>AMBIENT?victim(d.priority):-1
        if(i<0){refused++;return false}
      }else count++
      if(count>peak)peak=count
      const o=i*STRIDE
      f[o+X]=d.x;f[o+Y]=d.y;f[o+Z]=d.z;f[o+VX]=d.vx;f[o+VY]=d.vy;f[o+VZ]=d.vz
      f[o+AGE]=-d.delay;f[o+LIFE]=Math.max(.001,d.life);f[o+S0]=d.size;f[o+S1]=d.grow;f[o+ROT]=d.rot;f[o+SPIN]=d.spin
      f[o+GRAV]=d.gravity;f[o+DRAG]=d.drag;f[o+ALPHA]=d.alpha;f[o+IN]=d.fadeIn;f[o+OUT]=d.fadeOut;f[o+LONG]=d.long
      f[o+R]=d.r;f[o+G]=d.g;f[o+B]=d.b;f[o+CELL]=d.cell;f[o+FRAMES]=d.frames;f[o+MODE]=d.mode;f[o+BLEND]=d.blend
      f[o+STEP]=d.step;f[o+PRIO]=d.priority;f[o+FLOOR]=d.floor;f[o+BOUNCE]=d.bounce;f[o+AX]=d.ax;f[o+AY]=d.ay;f[o+AZ]=d.az
      return true
    },
    update(dt:number){
      for(let i=0;i<count;i++){
        const o=i*STRIDE
        const age=f[o+AGE]+=dt
        if(age>=f[o+LIFE]){
          count--
          if(i<count){f.copyWithin(o,count*STRIDE,count*STRIDE+STRIDE);i--}
          continue
        }
        if(age<0)continue
        const step=Math.min(dt,age)
        f[o+VY]+=f[o+GRAV]*step
        const drag=f[o+DRAG]
        if(drag){
          const k=Math.exp(-drag*step)
          f[o+VX]*=k;f[o+VY]*=k;f[o+VZ]*=k
        }
        f[o+X]+=f[o+VX]*step;f[o+Y]+=f[o+VY]*step;f[o+Z]+=f[o+VZ]*step
        const floor=f[o+FLOOR]
        if(floor>=0&&f[o+Y]<floor){
          f[o+Y]=floor;f[o+VY]=-f[o+VY]*f[o+BOUNCE]
          f[o+VX]*=.6;f[o+VZ]*=.6;f[o+SPIN]*=.5
        }
        f[o+ROT]+=f[o+SPIN]*step
      }
    },
    clear(){count=0},
    resetStats(){refused=0;peak=count}
  }
}
export type Pool=ReturnType<typeof createPool>

/** Couleur « #rrggbb » vers le brouillon. Les teintes sont lues une fois puis gardées en nombres. */
export function tint(hex:string):[number,number,number]{
  const n=parseInt(hex.replace('#',''),16)
  return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]
}
