// Écrit les carrés des particules et des rubans dans deux tampons de
// sommets (dessin encré, puis additif). Module pur : il ne connaît que
// des nombres, ce qui permet de tester plafonds et surfaces sous Node.
import { STRIDE,F,FACE,STRETCH,AXIS,GLOW,KEY,CAPACITY,type Pool } from './pool.ts'
import { RIBBONS,POINTS,type Ribbons } from './ribbons.ts'
// Math.hypot n'est pas compilé en ligne par V8 et alloue ses arguments.
const len=(x:number,y:number,z:number)=>Math.sqrt(x*x+y*y+z*z)

/** Caméra réduite à des nombres. `focal` est la hauteur de l'écran divisée par 2·tan(champ/2). */
export type View={ex:number;ey:number;ez:number;rx:number;ry:number;rz:number;ux:number;uy:number;uz:number
  fx:number;fy:number;fz:number;focal:number;w:number;h:number}
export const makeView=():View=>({ex:0,ey:10,ez:10,rx:1,ry:0,rz:0,ux:0,uy:1,uz:0,fx:0,fy:-.7,fz:-.7,focal:900,w:1280,h:720})

// Six flottants par sommet : x y z u v, puis la couleur sur quatre octets.
export const VERTEX=6
export const MAX_QUADS=CAPACITY+RIBBONS*(POINTS-1)
export type Batch={bytes:ArrayBuffer;f:Float32Array;c:Uint8Array;quads:number}
export function makeBatch():Batch{
  const bytes=new ArrayBuffer(MAX_QUADS*4*VERTEX*4)
  return {bytes,f:new Float32Array(bytes),c:new Uint8Array(bytes),quads:0}
}
export type Stats={ink:number;glow:number;
  /** Part de l'écran couverte par l'additif, estimée par les surfaces projetées. */ additive:number
  /** Carrés additifs écartés par le plafond. */ capped:number}

const order=new Uint16Array(CAPACITY),depth=new Float32Array(CAPACITY)
const clamp01=(x:number)=>x<0?0:x>1?1:x

const byte=(v:number)=>v<=0?0:v>=1?255:v*255+.5|0

/**
 * `cells` contient u0,v0,u1,v1 par case de l'atlas. `budget` est la part
 * d'écran autorisée pour l'additif ; au-delà, les carrés additifs les
 * moins prioritaires ne sont pas dessinés.
 */
export function build(pool:Pool,ribbons:Ribbons,view:View,cells:Float32Array,budget:number,time:number,ink:Batch,glow:Batch,stats:Stats){
  const f=pool.data,n=pool.count
  ink.quads=glow.quads=0
  stats.additive=0;stats.capped=0
  // Du plus loin au plus près pour le dessin encré.
  for(let i=0;i<n;i++){
    const o=i*STRIDE
    order[i]=i
    depth[i]=(f[o+F.X]-view.ex)*view.fx+(f[o+F.Y]-view.ey)*view.fy+(f[o+F.Z]-view.ez)*view.fz
  }
  for(let i=1;i<n;i++){
    const id=order[i],d=depth[id]
    let j=i-1
    while(j>=0&&depth[order[j]]<d){order[j+1]=order[j];j--}
    order[j+1]=id
  }
  const screen=view.w*view.h
  for(let pass=KEY;pass>=-1;pass--){
    // Passes 2, 1, 0 : additif par priorité. Passe -1 : dessin encré trié.
    for(let s=0;s<n;s++){
      const i=pass<0?order[s]:s,o=i*STRIDE
      const blend=f[o+F.BLEND]
      if(pass<0?blend===GLOW:(blend!==GLOW||f[o+F.PRIO]!==pass))continue
      const age=f[o+F.AGE]
      if(age<0)continue
      const step=f[o+F.STEP],life=f[o+F.LIFE]
      const t=clamp01((step>0?Math.floor(age*step)/step:age)/life)
      const e=1-(1-t)*(1-t)*(1-t)
      const size=f[o+F.S0]+(f[o+F.S1]-f[o+F.S0])*e
      const fin=f[o+F.IN],fout=f[o+F.OUT]
      const alpha=f[o+F.ALPHA]*(fin>0?Math.min(1,t/fin):1)*(fout>0?Math.min(1,(1-t)/fout):1)
      if(size<=0||alpha<=.004)continue
      const x=f[o+F.X],y=f[o+F.Y],z=f[o+F.Z],long=f[o+F.LONG],mode=f[o+F.MODE]
      const d=pass<0?depth[i]:(x-view.ex)*view.fx+(y-view.ey)*view.fy+(z-view.ez)*view.fz
      if(d<.2)continue
      const out=blend===GLOW?glow:ink
      if(blend===GLOW){
        const px=size*view.focal/d
        const area=px*px*long/screen
        if(stats.additive+area>budget){stats.capped++;continue}
        stats.additive+=area
      }
      // Deux axes du carré : a (longueur) et b (largeur).
      let ax:number,ay:number,az:number,bx:number,by:number,bz:number
      const rot=f[o+F.ROT]
      if(mode===FACE){
        const c=Math.cos(rot),sn=Math.sin(rot)
        ax=view.rx*c+view.ux*sn;ay=view.ry*c+view.uy*sn;az=view.rz*c+view.uz*sn
        bx=view.ux*c-view.rx*sn;by=view.uy*c-view.ry*sn;bz=view.uz*c-view.rz*sn
      }else if(mode===STRETCH||mode===AXIS){
        let dx=mode===AXIS?f[o+F.AX]:f[o+F.VX],dy=mode===AXIS?f[o+F.AY]:f[o+F.VY],dz=mode===AXIS?f[o+F.AZ]:f[o+F.VZ]
        let l=len(dx,dy,dz)
        if(l<1e-5){dx=view.ux;dy=view.uy;dz=view.uz;l=1}
        ax=dx/l;ay=dy/l;az=dz/l
        const tx=view.ex-x,ty=view.ey-y,tz=view.ez-z
        bx=ay*tz-az*ty;by=az*tx-ax*tz;bz=ax*ty-ay*tx
        const m=len(bx,by,bz)||1
        bx/=m;by/=m;bz/=m
      }else{
        const nx=f[o+F.AX],ny=f[o+F.AY],nz=f[o+F.AZ]
        // Tangente : normale × Z, ou normale × X si la normale regarde vers Z.
        let tx:number,ty:number,tz:number
        if(Math.abs(nz)<.9){tx=ny;ty=-nx;tz=0}else{tx=0;ty=nz;tz=-ny}
        const m=len(tx,ty,tz)||1
        tx/=m;ty/=m;tz/=m
        const sx=ny*tz-nz*ty,sy=nz*tx-nx*tz,sz=nx*ty-ny*tx
        const c=Math.cos(rot),sn=Math.sin(rot)
        ax=tx*c+sx*sn;ay=ty*c+sy*sn;az=tz*c+sz*sn
        bx=sx*c-tx*sn;by=sy*c-ty*sn;bz=sz*c-tz*sn
      }
      const hw=size*long*.5,hh=size*.5
      const frames=f[o+F.FRAMES]
      const cell=(f[o+F.CELL]+(frames>1?Math.min(frames-1,Math.floor(t*frames)):0))*4
      const u0=cells[cell],v0=cells[cell+1],u1=cells[cell+2],v1=cells[cell+3]
      const cr=byte(f[o+F.R]),cg=byte(f[o+F.G]),cb=byte(f[o+F.B]),ca=byte(alpha)
      // Écriture directe dans le tampon : une fonction recevant ces flottants
      // en arguments les allouerait tant qu'elle n'est pas compilée en ligne.
      const vf=out.f,vc=out.c
      let v=out.quads*4*VERTEX,cc=v*4+20
      vf[v]=x-ax*hw-bx*hh;vf[v+1]=y-ay*hw-by*hh;vf[v+2]=z-az*hw-bz*hh;vf[v+3]=u0;vf[v+4]=v1
      vc[cc]=cr;vc[cc+1]=cg;vc[cc+2]=cb;vc[cc+3]=ca
      v+=VERTEX;cc+=VERTEX*4
      vf[v]=x+ax*hw-bx*hh;vf[v+1]=y+ay*hw-by*hh;vf[v+2]=z+az*hw-bz*hh;vf[v+3]=u1;vf[v+4]=v1
      vc[cc]=cr;vc[cc+1]=cg;vc[cc+2]=cb;vc[cc+3]=ca
      v+=VERTEX;cc+=VERTEX*4
      vf[v]=x+ax*hw+bx*hh;vf[v+1]=y+ay*hw+by*hh;vf[v+2]=z+az*hw+bz*hh;vf[v+3]=u1;vf[v+4]=v0
      vc[cc]=cr;vc[cc+1]=cg;vc[cc+2]=cb;vc[cc+3]=ca
      v+=VERTEX;cc+=VERTEX*4
      vf[v]=x-ax*hw+bx*hh;vf[v+1]=y-ay*hw+by*hh;vf[v+2]=z-az*hw+bz*hh;vf[v+3]=u0;vf[v+4]=v0
      vc[cc]=cr;vc[cc+1]=cg;vc[cc+2]=cb;vc[cc+3]=ca
      out.quads++
    }
  }
  // Rubans : une bande face caméra entre points successifs.
  for(let ri=0;ri<ribbons.list.length;ri++){
    const r=ribbons.list[ri]
    if(r.key<0||r.n<2)continue
    const out=r.blend===GLOW?glow:ink,p=r.p,n1=r.n-1
    const cell=r.cell*4,cu0=cells[cell],cv0=cells[cell+1],cu1=cells[cell+2],cv1=cells[cell+3]
    const period=Math.max(1,r.period)
    let px=0,py=0,pz=0,pw=0,pa=0,qx=0,qy=0,qz=0
    for(let j=0;j<=n1;j++){
      const o=j*4,x=p[o],y=p[o+1],z=p[o+2]
      const q=(j<n1?j+1:j)*4,q0=(j>0?j-1:j)*4
      let tx=p[q]-p[q0],ty=p[q+1]-p[q0+1],tz=p[q+2]-p[q0+2]
      const tl=len(tx,ty,tz)||1
      tx/=tl;ty/=tl;tz/=tl
      const ex=view.ex-x,ey=view.ey-y,ez=view.ez-z
      let sx=ty*ez-tz*ey,sy=tz*ex-tx*ez,sz=tx*ey-ty*ex
      const sl=len(sx,sy,sz)||1
      sx/=sl;sy/=sl;sz/=sl
      const u=n1>0?j/n1:1
      const shape=Math.min(1,r.tail>0?u/r.tail:1,r.nose>0?(1-u)/r.nose+.25:1)
      const phase=(r.serial+j)*r.pitch-time*r.swirl
      const side=r.wave*Math.sin(phase),rise=r.lift*Math.cos(phase)
      const cx=x+sx*side,cy=y+sy*side+rise,cz=z+sz*side
      const w=r.width*shape*.5
      const a=r.alpha*clamp01((1-p[o+3]/r.life)*3)
      if(j>0){
        const lo=((r.serial+j-1)%period)/period,hi=lo+1/period
        const u0=cu0+(cu1-cu0)*lo,u1=cu0+(cu1-cu0)*hi
        const k=out.quads*4
        const cr=byte(r.r),cg=byte(r.g),cb=byte(r.b),a0=byte(pa),a1=byte(a)
        if(r.blend===GLOW){
          const d=(cx-view.ex)*view.fx+(cy-view.ey)*view.fy+(cz-view.ez)*view.fz
          if(d>.2){
            const k2=view.focal/d
            stats.additive+=(len(cx-px,cy-py,cz-pz)*k2)*((w+pw)*k2)/screen
          }
        }
        const vf=out.f,vc=out.c
        let v=k*VERTEX,cc=v*4+20
        vf[v]=px-qx*pw;vf[v+1]=py-qy*pw;vf[v+2]=pz-qz*pw;vf[v+3]=u0;vf[v+4]=cv1
        vc[cc]=cr;vc[cc+1]=cg;vc[cc+2]=cb;vc[cc+3]=a0
        v+=VERTEX;cc+=VERTEX*4
        vf[v]=cx-sx*w;vf[v+1]=cy-sy*w;vf[v+2]=cz-sz*w;vf[v+3]=u1;vf[v+4]=cv1
        vc[cc]=cr;vc[cc+1]=cg;vc[cc+2]=cb;vc[cc+3]=a1
        v+=VERTEX;cc+=VERTEX*4
        vf[v]=cx+sx*w;vf[v+1]=cy+sy*w;vf[v+2]=cz+sz*w;vf[v+3]=u1;vf[v+4]=cv0
        vc[cc]=cr;vc[cc+1]=cg;vc[cc+2]=cb;vc[cc+3]=a1
        v+=VERTEX;cc+=VERTEX*4
        vf[v]=px+qx*pw;vf[v+1]=py+qy*pw;vf[v+2]=pz+qz*pw;vf[v+3]=u0;vf[v+4]=cv0
        vc[cc]=cr;vc[cc+1]=cg;vc[cc+2]=cb;vc[cc+3]=a0
        out.quads++
      }
      px=cx;py=cy;pz=cz;pw=w;pa=a;qx=sx;qy=sy;qz=sz
    }
  }
  stats.ink=ink.quads;stats.glow=glow.quads
}
