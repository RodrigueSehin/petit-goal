// Chaînes de mèches : intégration de Verlet à pas fixe de 1/120 s, longueur
// fixe, rappel vers la pose de repos, gravité, butée d'angle et collisions
// (sphères et capsules), de la racine vers la pointe. L'algorithme est celui
// des « spring bones » décrits par la spécification VRM et par Jakobsen
// (2001), réécrit ici ; aucun code tiers. Tout est calculé dans le repère du
// monde : le retard au freinage vient de l'inertie réelle de la tête.
export const PAS=1/120

/** Volume de collision. `repere` : 0 lié à la tête, 1 lié au buste. Un point quand b est absent. */
export type Volume={a:[number,number,number],b?:[number,number,number],r:number,repere:0|1}

export type Reglage={
  /** Fréquence propre du rappel vers la pose de repos, en hertz (0 : pendule libre). */
  frequence:number
  /** Taux d'amortissement du mouvement relatif à la tête. */
  amortissement:number
  /** Pesanteur stylisée, en m/s² du monde. */
  gravite:number
  /** Frottement de l'air par pas, sur la vitesse absolue. */
  air:number
  /** Débattement maximal d'un segment par rapport à sa pose de repos, en degrés. */
  limite:number
  /**
   * Part des secousses de la course transmise à la mèche, de 0 à 1 : le
   * mouvement de la tête par rapport au joueur (roulis du buste, rebond de la
   * foulée) est proche de la fréquence propre d'une tresse et la ferait
   * entrer en résonance. Les accélérations du joueur lui-même passent entières.
   */
  secousse:number
}
export type Chaine={
  /** Points au repos dans le repère du nœud Hair : racine puis nœuds libres. */
  points:[number,number,number][]
  /** Rayon de contact des nœuds, en mètres du repère Hair. */
  rayon:number
  reglage:Reglage
}

type Mat=ArrayLike<number>
const tx=(m:Mat,x:number,y:number,z:number)=>m[0]*x+m[4]*y+m[8]*z+m[12]
const ty=(m:Mat,x:number,y:number,z:number)=>m[1]*x+m[5]*y+m[9]*z+m[13]
const tz=(m:Mat,x:number,y:number,z:number)=>m[2]*x+m[6]*y+m[10]*z+m[14]

/**
 * Simulation de toutes les chaînes d'une coiffure.
 * `monde` : positions des nœuds dans le monde, 3 nombres par point, racines comprises.
 */
export class Chaines{
  readonly chaines:Chaine[]
  readonly debut:number[]=[]
  readonly total:number
  readonly monde:Float32Array
  private avant:Float32Array
  private repos:Float32Array
  private cible:Float32Array
  private tete=new Float32Array(16)
  private tetePrec=new Float32Array(16)
  private courant=new Float32Array(16)
  private volumes=new Float32Array(0)
  private ancre=new Float32Array(3)
  private glisse=new Float32Array(3)
  private reste=0
  private pret=false
  /** Amortissement par pas de chaque chaîne, calé sur sa pulsation propre (rappel et pendule). */
  private freins:number[]=[]
  /** Nombre de pas simulés depuis la création (diagnostic et tests). */
  pas=0
  constructor(chaines:Chaine[]){
    this.chaines=chaines
    let n=0
    for(const c of chaines){this.debut.push(n);n+=c.points.length}
    this.total=n
    this.monde=new Float32Array(3*n);this.avant=new Float32Array(3*n)
    this.repos=new Float32Array(3*n);this.cible=new Float32Array(3*n)
    let k=0
    for(const c of chaines){
      let longueur=0
      for(const [j,p] of c.points.entries()){
        this.repos[k++]=p[0];this.repos[k++]=p[1];this.repos[k++]=p[2]
        if(j)longueur+=Math.hypot(p[0]-c.points[j-1][0],p[1]-c.points[j-1][1],p[2]-c.points[j-1][2])
      }
      // Pulsation propre : rappel élastique et pendule (centre de masse vers 60 % de la longueur, tête à l'échelle 0,9).
      const g=c.reglage,w=2*Math.PI*g.frequence
      const omega=Math.sqrt(w*w+g.gravite/Math.max(.02,.54*longueur))
      this.freins.push(Math.min(.9,2*g.amortissement*omega*PAS))
    }
  }
  /** Replace toutes les mèches dans leur pose de repos, vitesse nulle. */
  reposer(tete:Mat,ancre:Mat|null=null){
    for(let i=0;i<16;i++)this.tete[i]=this.tetePrec[i]=tete[i]
    for(let i=0;i<3;i++)this.ancre[i]=ancre?ancre[12+i]:tete[12+i]
    this.viser(tete)
    this.monde.set(this.cible);this.avant.set(this.cible)
    this.reste=0;this.pret=true
  }
  private viser(m:Mat){
    const r=this.repos,c=this.cible
    for(let i=0;i<c.length;i+=3){
      const x=r[i],y=r[i+1],z=r[i+2]
      c[i]=tx(m,x,y,z);c[i+1]=ty(m,x,y,z);c[i+2]=tz(m,x,y,z)
    }
  }
  /**
   * Avance la simulation de `dt` secondes. `tete` : matrice monde du nœud
   * Hair ; `buste` : matrice monde de l'os Chest (ou null) ; `volumes` :
   * collisions dans leurs repères ; `ancre` : matrice monde du joueur, pour
   * séparer sa course des secousses de la tête. Un saut de plus de 1,5 m ou
   * un `dt` de plus de 0,12 s replace les mèches au repos au lieu de les intégrer.
   */
  avancer(dt:number,tete:Mat,buste:Mat|null,volumes:Volume[],ancre:Mat|null=null){
    if(!this.total)return
    if(!this.pret){this.reposer(tete,ancre);return}
    const jx=tete[12]-this.tete[12],jy=tete[13]-this.tete[13],jz=tete[14]-this.tete[14],saut=Math.sqrt(jx*jx+jy*jy+jz*jz)
    if(!(dt>0)||dt>.12||!(saut<1.5)||!Number.isFinite(saut)){this.reposer(tete,ancre);return}
    this.tetePrec.set(this.tete)
    for(let i=0;i<16;i++)this.tete[i]=tete[i]
    // Volumes dans le monde, une fois par image.
    if(this.volumes.length!==volumes.length*7)this.volumes=new Float32Array(volumes.length*7)
    const V=this.volumes
    for(let i=0;i<volumes.length;i++){
      const v=volumes[i],m=v.repere===1&&buste?buste:tete,b=v.b??v.a,o=7*i
      V[o]=tx(m,v.a[0],v.a[1],v.a[2]);V[o+1]=ty(m,v.a[0],v.a[1],v.a[2]);V[o+2]=tz(m,v.a[0],v.a[1],v.a[2])
      V[o+3]=tx(m,b[0],b[1],b[2]);V[o+4]=ty(m,b[0],b[1],b[2]);V[o+5]=tz(m,b[0],b[1],b[2])
      // Le rayon suit l'échelle du repère (os Head mis à l'échelle).
      V[o+6]=v.r*Math.sqrt(m[0]*m[0]+m[1]*m[1]+m[2]*m[2])
    }
    this.reste+=dt
    const n=Math.floor(this.reste/PAS+1e-6)
    if(n<=0){
      // Image plus courte qu'un pas : la tête et l'ancre gardent leur référence.
      for(let i=0;i<16;i++)this.tete[i]=this.tetePrec[i]
      return
    }
    this.reste-=n*PAS
    // Secousse par pas : déplacement de la tête moins celui du joueur.
    for(let i=0;i<3;i++){
      const a=ancre?ancre[12+i]:tete[12+i]
      this.glisse[i]=((tete[12+i]-this.tetePrec[12+i])-(a-this.ancre[i]))/n
      this.ancre[i]=a
    }
    const echelle=Math.sqrt(tete[0]*tete[0]+tete[1]*tete[1]+tete[2]*tete[2])
    for(let s=1;s<=n;s++){
      // La tête avance en ligne droite entre deux images : pas d'à-coup.
      const a=s/n,c=this.courant
      for(let i=0;i<16;i++)c[i]=this.tetePrec[i]+(this.tete[i]-this.tetePrec[i])*a
      this.viser(c)
      this.integrer(echelle)
      this.pas++
    }
    for(let i=0;i<this.monde.length;i++)if(!Number.isFinite(this.monde[i])){this.reposer(tete,ancre);return}
  }
  private integrer(echelle:number){
    const P=this.monde,A=this.avant,C=this.cible,V=this.volumes
    for(let k=0;k<this.chaines.length;k++){
      const ch=this.chaines[k],g=ch.reglage,o=3*this.debut[k],n=ch.points.length
      const w=2*Math.PI*g.frequence*PAS,rappel=Math.min(.6,w*w)
      const frein=this.freins[k],air=g.air
      const chute=g.gravite*PAS*PAS,rayon=ch.rayon*echelle
      const cosMax=Math.cos(g.limite*Math.PI/180),sinMax=Math.sin(g.limite*Math.PI/180)
      // La part non transmise des secousses déplace la mèche avec la tête, sans élan.
      const part=1-g.secousse,gx=this.glisse[0]*part,gy=this.glisse[1]*part,gz=this.glisse[2]*part
      // La racine suit la tête.
      // Son déplacement pendant ce pas est la vitesse d'entraînement de la mèche.
      const ux=C[o]-P[o]-gx,uy=C[o+1]-P[o+1]-gy,uz=C[o+2]-P[o+2]-gz
      A[o]=P[o];A[o+1]=P[o+1];A[o+2]=P[o+2]
      P[o]=C[o];P[o+1]=C[o+1];P[o+2]=C[o+2]
      for(let j=1;j<n;j++){
        const i=o+3*j,p=i-3
        // Inertie : la vitesse relative à la tête s'amortit, la vitesse absolue frotte dans l'air.
        const vx=P[i]-A[i],vy=P[i+1]-A[i+1],vz=P[i+2]-A[i+2]
        let x=P[i]+gx,y=P[i+1]+gy,z=P[i+2]+gz
        let nx=x+(ux+(vx-ux)*(1-frein))*(1-air)+(C[i]-x)*rappel
        let ny=y+(uy+(vy-uy)*(1-frein))*(1-air)+(C[i+1]-y)*rappel-chute
        let nz=z+(uz+(vz-uz)*(1-frein))*(1-air)+(C[i+2]-z)*rappel
        // Longueur fixe depuis le nœud parent.
        const rx=C[i]-C[p],ry=C[i+1]-C[p+1],rz=C[i+2]-C[p+2],len=Math.sqrt(rx*rx+ry*ry+rz*rz)||1e-6
        let dx=nx-P[p],dy=ny-P[p+1],dz=nz-P[p+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6
        nx=P[p]+dx/d*len;ny=P[p+1]+dy/d*len;nz=P[p+2]+dz/d*len
        // Collisions : le nœud est repoussé hors des volumes.
        const sx=nx,sy=ny,sz=nz
        for(let v=0;v<V.length;v+=7){
          const bx=V[v+3]-V[v],by=V[v+4]-V[v+1],bz=V[v+5]-V[v+2],bb=bx*bx+by*by+bz*bz
          let t=bb>1e-10?((nx-V[v])*bx+(ny-V[v+1])*by+(nz-V[v+2])*bz)/bb:0
          t=t<0?0:t>1?1:t
          const qx=nx-V[v]-bx*t,qy=ny-V[v+1]-by*t,qz=nz-V[v+2]-bz*t
          const q=Math.sqrt(qx*qx+qy*qy+qz*qz),min=V[v+6]+rayon
          if(q<min&&q>1e-7){const f=(min-q)/q;nx+=qx*f;ny+=qy*f;nz+=qz*f}
        }
        dx=nx-P[p];dy=ny-P[p+1];dz=nz-P[p+2];d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6
        dx/=d;dy/=d;dz/=d
        // Butée, en dernier : le segment reste dans un cône autour de sa direction
        // de repos. Une mèche ne se retourne jamais, quitte à frôler un volume.
        const ax=rx/len,ay=ry/len,az=rz/len,c=dx*ax+dy*ay+dz*az
        if(c<cosMax){
          let px=dx-c*ax,py=dy-c*ay,pz=dz-c*az
          const l=Math.sqrt(px*px+py*py+pz*pz)
          if(l>1e-6){px/=l;py/=l;pz/=l;dx=ax*cosMax+px*sinMax;dy=ay*cosMax+py*sinMax;dz=az*cosMax+pz*sinMax}
          else{dx=ax;dy=ay;dz=az}
        }
        nx=P[p]+dx*len;ny=P[p+1]+dy*len;nz=P[p+2]+dz*len
        // Contact et butée sans rebond : la correction ne devient pas de la vitesse.
        x+=nx-sx;y+=ny-sy;z+=nz-sz
        A[i]=x;A[i+1]=y;A[i+2]=z
        P[i]=nx;P[i+1]=ny;P[i+2]=nz
      }
    }
  }
}

/** Rotation minimale (quaternion x, y, z, w) qui amène la direction a sur b, toutes deux unitaires. */
export function tourner(ax:number,ay:number,az:number,bx:number,by:number,bz:number,out:number[]){
  const d=ax*bx+ay*by+az*bz
  if(d<-.999999){
    // Demi-tour : n'importe quel axe perpendiculaire.
    let x=0,y=-az,z=ay
    if(Math.abs(ax)<.9){x=0;y=-az;z=ay}else{x=-ay;y=ax;z=0}
    const l=Math.hypot(x,y,z)||1
    out[0]=x/l;out[1]=y/l;out[2]=z/l;out[3]=0
    return out
  }
  const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,w=1+d,l=Math.sqrt(x*x+y*y+z*z+w*w)||1
  out[0]=x/l;out[1]=y/l;out[2]=z/l;out[3]=w/l
  return out
}
