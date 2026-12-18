// Géométrie de la cage dans un repère centré au pied de la ligne de but.
// X décrit la fraction de profondeur, Y correspond au sol / à la barre, Z aux côtés.
type Side = -1 | 1
const {abs, exp, max, min, sin, cos, sqrt, PI} = Math
const clamp=(x:number,lo:number,hi:number)=>min(hi,max(lo,x))
const smooth=(x:number)=>{
  x=clamp(x,0,1)
  return x*x*(3-2*x)
}
// Le temps de trajet et le rayon doivent rester cohérents avec la cinématique.
export const contact = .065
// Les petites cages sont pliantes. Leur diagonale rejoint le cadre au sol.
// La très courte casquette garde un raccord souple derrière la barre.
export function netDepth(half:number,heightFraction:number){
  const height=half>1.25?2.6:half>1?1.1:.85
  return height*(.8-.36*heightFraction)
}
export function ballDepth(half:number,h:number,y:number,t:number,pulse:number){
  const touch=netDepth(half,y/h)-(half>1.25?.255:.273)
  return touch*(.54+.46*min(1,t/contact))+pulse-max(0,t-.23)*.75
}
const goalDuration=1.12
const postDuration=.84
// Force du tir qui vient d'entrer, de 0 (ballon poussé) à 1 (frappe lourde).
// À 0,5 la poche et les ondes sont celles de référence. Les effets de but
// la règlent à chaque but (src/vfx/familles/buts.ts) ; ce n'est que de
// l'animation, la simulation ne la lit jamais.
let force=.5
export function netForce(value=.5){force=Number.isFinite(value)?clamp(value,0,1):.5}

/**
 * Déformation visuelle amortie. Chaque cage garde son propre temps de choc.
 * Le résultat de step est l'enfoncement signé au contact d'un but, en mètres.
 * Les tirs sur les montants n'ajoutent rien à la position du ballon.
 */
export class GoalNet {
  readonly side:Side
  readonly positions:Float32Array
  readonly indices:Uint16Array
  readonly uv:Float32Array
  private readonly rest:Float32Array
  private readonly patch:Uint8Array
  private w=0
  private h=0
  private hitY=0
  private hitZ=0
  private goalTime=0
  private postAge=Infinity
  private postHeld=false
  private animated=false
  dirty=true
  resized=true
  angle=0

  constructor(side:Side) {
    this.side=side
    // Panneaux séparés uniquement pour les UV et les normales. Les coutures
    // partagent les mêmes coordonnées et la même équation de déplacement.
    const vertices:number[]=[],indices:number[]=[],panels:number[]=[]
    // Resserrer les rangées près des attaches pour garder une poche ronde
    // sur un tir au ras du sol ou sous la barre, sans densifier tout le filet.
    const edge=(t:number)=>t*(1.34-.34*t*t)
    const add=(panel:number,cols:number,rows:number,reverse:boolean)=>{
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const a=i/cols, b=j/rows, k=vertices.length/3
        const vertical=(1+edge(2*b-1))*.5
        if(panel===0)vertices.push(1,vertical,edge(2*a-1))
        else if(panel===1)vertices.push(b,1,edge(2*a-1))
        else vertices.push(a,vertical,panel===2?-1:1)
        panels.push(panel)
        if(i&&j){
          const tl=k-cols-2, tr=tl+1, bl=k-1
          if(reverse)indices.push(tl,k,tr,tl,bl,k)
          else indices.push(tl,tr,k,tl,k,bl)
        }
      }
    }
    add(0,40,18,side<0) // fond
    add(1,40,12,side<0) // toit
    add(2,12,18,side>0) // latéral Z-
    add(3,12,18,side<0) // latéral Z+
    this.rest=new Float32Array(vertices)
    this.patch=new Uint8Array(panels)
    this.positions=new Float32Array(vertices.length)
    this.indices=new Uint16Array(indices)
    this.uv=new Float32Array(2*panels.length)
  }

  private fit(w:number,h:number) {
    this.w=w
    this.h=h
    this.postAge=Infinity
    this.goalTime=0
    this.postHeld=false
    // 8 mailles par répétition de la texture. La taille des mailles reste
    // voisine de 14 cm dans les petites cages comme dans les grandes.
    const width=Math.round(2*w/.143), height=Math.round(h/.143)
    const top=netDepth(w,1)
    const slope=Math.round(Math.hypot(netDepth(w,0)-top,h)/.143)
    for(let i=0;i<this.patch.length;i++){
      const d=this.rest[3*i], v=this.rest[3*i+1], u=(1+this.rest[3*i+2])*.5
      this.uv[2*i]=(.5+(this.patch[i]<2 ? u*width : d*netDepth(w,v)*7))/8
      this.uv[2*i+1]=(.5+(this.patch[i]===1 ? d*top*7 : v*(this.patch[i]===0?slope:height)))/8
    }
  }

  step(w:number,h:number,t:number,y:number,z:number,dt:number,post:boolean):number{
    this.resized=this.w!==w||this.h!==h
    if(this.resized)this.fit(w,h)
    const goal=t>0&&t<goalDuration
    if(goal){
      if(!this.goalTime || t<this.goalTime){
        this.hitY=clamp(y,.222,h-.26)
        this.hitZ=clamp(z,.26-w,w-.26)
      }
      this.postAge=Infinity
    }else if(post&&!this.postHeld){
      // Point du cadre le plus proche du ballon, y compris dans la lucarne.
      const bar=abs(h-y)<abs(w-abs(z))
      this.hitY=bar ? h : clamp(y,.14,h)
      this.hitZ=bar ? clamp(z,-w,w) : z<0 ? -w : w
      this.postAge=0
    }
    this.postHeld=post
    this.goalTime=goal ? t : 0
    this.postAge+=max(0,dt)
    const rim=this.postAge<postDuration
    const moving=goal||rim
    this.dirty=this.resized||this.animated||moving
    this.animated=moving
    if(!this.dirty)return 0

    const time=rim?this.postAge:t-contact
    const struck=rim || (goal&&time>0)
    const size=min(1,.49+w*.284)
    const tail=smooth(((rim?postDuration:goalDuration)-(rim?time:t))/.19)
    const decay=struck ? exp(-time*(rim?5.25:3.45))*tail : 0
    // Un tir fort creuse plus et fait courir une onde plus ample sur le fond, le toit et les flancs.
    const pocket=goal ? .86+.28*force : 1, ringGain=goal ? .7+.6*force : 1, sides=goal ? .75+.5*force : 1
    const pulse=goal&&struck ? 1.12*size*pocket*decay*sin(10.75*time) : 0
    // La traverse et les deux montants pivotent au niveau du sol.
    const vibration=rim ? sin(time*44)*decay : 0
    // Limiter la course de la barre sur les grands montants.
    this.angle=-this.side*min(.037,.054/h)*vibration
    const tilt=sin(this.angle), lift=cos(this.angle)-1
    const fall=goal?2.1*max(0,t-.15)**2:0
    const centerY=goal?max(.222,this.hitY-.65*fall):this.hitY
    const scale=.39+.18*min(2.4,w)
    const positions=this.positions
    for(let i=0;i<positions.length;i+=3){
      const d=this.rest[i], v=this.rest[i+1], u=this.rest[i+2]
      const py=h*v, pz=w*u
      const edge=d===0||d===1 ? 0 : sin(PI*d)
      let dx=0,dy=-.023*netDepth(w,1)*edge*(1-u*u)*v*v,dz=0
      if(struck&&d>0&&(v>0||goal&&d===1)){
        // Le choc gagne le tissu depuis le fond pour un but, depuis la
        // ligne avant pour un montant. Il reste localisé en hauteur et largeur.
        const r=sqrt((py-centerY)**2+(pz-this.hitZ)**2)
        const travel=r*.074+(rim?d:1-d)*.108
        const local=max(0,time-travel)
        const shape=max(0,r-.13)/scale
        const weight=exp(-shape*shape)
        const ripple=sin(local*(rim?30:23))*exp(-local*(rim?5.2:4.4))*tail
        if(d===1){
          // Le bas du filet est posé sur la terre. Il peut glisser, sans se
          // soulever. Les angles restent maintenus aux poteaux arrière.
          const pin=rim ? smooth(min(py,h-py,w-abs(pz))/.17) :
            smooth(min(h-py,w-abs(pz))/.032)*(.8+.2*smooth(py/.084))
          // La poche principale accompagne le ballon, la corde se déforme
          // ensuite autour du point d'impact en une onde plus large.
          const ring=(1-weight)*exp(-r*.74)*ripple
          dx=pin*(rim ? .30*(.56*weight*ripple+ring) :
            pulse*weight+.21*size*ringGain*ring)
        } else {
          const wave=(rim?.31:ripple>0?.255:.06)*sides*ripple*size*(.22+.78*weight)*edge
          // Coutures communes au toit et aux flancs. Le pied reste au sol.
          dz=wave*u*u*u*smooth(py/.20)
          dy+=wave*v*v*v*netDepth(w,1)
        }
      }
      positions[i]=this.side*(d*netDepth(w,v)+dx)-py*tilt*(1-d)
      positions[i+1]=py+dy+py*lift*(1-d)
      positions[i+2]=pz+dz
    }
    return pulse
  }
}
