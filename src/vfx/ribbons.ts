// Rubans de sillage. Chaque ruban garde un historique de points en file,
// alloué une fois. Module pur, testé sous Node.
import { INK } from './pool.ts'

export const RIBBONS=6
export const POINTS=32
export type Ribbon={
  /** Clé de l'émetteur (identifiant de joueur, de combo…), -1 si libre. */ key:number
  n:number;serial:number;released:boolean
  /** x,y,z,âge par point, du plus ancien au plus récent. */ p:Float32Array
  width:number
  /** Case de l'atlas servant de motif, répété tous les `period` points. */ cell:number;period:number
  r:number;g:number;b:number;alpha:number;blend:number
  /** Durée de vie d'un point et distance entre deux points posés. */ life:number;spacing:number
  /** Part de la longueur sur laquelle la queue puis la tête s'affinent. */ tail:number;nose:number
  /** Ondulation latérale : amplitude en mètres, avance par point, vitesse. */ wave:number;pitch:number;swirl:number
  /** Hauteur ajoutée à l'ondulation pour les spirales (0 = à plat face caméra). */ lift:number
}
export function createRibbons(){
  const list:Ribbon[]=Array.from({length:RIBBONS},()=>({key:-1,n:0,serial:0,released:false,p:new Float32Array(POINTS*4),
    width:.3,cell:0,period:4,r:1,g:1,b:1,alpha:1,blend:INK,life:.35,spacing:.3,tail:.6,nose:.12,wave:0,pitch:.8,swirl:0,lift:0}))
  let limit=RIBBONS,points=POINTS
  const find=(key:number)=>{
    for(let i=0;i<limit;i++)if(list[i].key===key)return list[i]
    return null
  }
  return {
    list,
    get limit(){return limit},
    get points(){return points},
    setLimit(count:number,perRibbon:number){limit=Math.max(1,Math.min(RIBBONS,count|0));points=Math.max(6,Math.min(POINTS,perRibbon|0))},
    find,
    /** Ouvre (ou reprend) le ruban d'une clé. Nul si tous sont pris. */
    open(key:number){
      const held=find(key)
      if(held&&!held.released)return held
      for(let i=0;i<limit;i++){
        const r=list[i]
        if(r.key>=0)continue
        r.key=key;r.n=0;r.serial=0;r.released=false
        r.width=.3;r.cell=0;r.period=4;r.r=r.g=r.b=1;r.alpha=1;r.blend=INK;r.life=.35;r.spacing=.3;r.tail=.6;r.nose=.12
        r.wave=0;r.pitch=.8;r.swirl=0;r.lift=0
        return r
      }
      return null
    },
    /** Déplace la tête. Un nouveau point est posé tous les `spacing` mètres. */
    feed(r:Ribbon,x:number,y:number,z:number){
      const p=r.p
      if(r.n<2){
        for(let i=r.n;i<2;i++){const o=i*4;p[o]=x;p[o+1]=y;p[o+2]=z;p[o+3]=0}
        r.n=2;return
      }
      const h=(r.n-1)*4,q=h-4
      p[h]=x;p[h+1]=y;p[h+2]=z;p[h+3]=0
      const dx=x-p[q],dy=y-p[q+1],dz=z-p[q+2]
      if(dx*dx+dy*dy+dz*dz<r.spacing*r.spacing)return
      if(r.n>=points){p.copyWithin(0,4,r.n*4);r.n--;r.serial++}
      const o=r.n*4
      p[o]=x;p[o+1]=y;p[o+2]=z;p[o+3]=0;r.n++
    },
    release(key:number){
      const r=find(key)
      if(r)r.released=true
    },
    update(dt:number){
      for(let i=0;i<RIBBONS;i++){
        const r=list[i]
        if(r.key<0)continue
        const p=r.p
        // La tête ne vieillit pas tant que le ruban est nourri.
        const last=r.released?r.n:r.n-1
        for(let j=0;j<last;j++)p[j*4+3]+=dt
        while(r.n>0&&p[3]>=r.life){p.copyWithin(0,4,r.n*4);r.n--;r.serial++}
        if(r.released&&r.n<2){r.key=-1;r.n=0}
      }
    },
    clear(){for(const r of list){r.key=-1;r.n=0}}
  }
}
export type Ribbons=ReturnType<typeof createRibbons>
