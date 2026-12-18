import {Vec3,Mat4,type GraphNode} from 'playcanvas'
// Coordonnées de la chaussure depuis le tibia, reprises du profil Blender.
// La pointe sert d’ancre et l’enveloppe entière empêche d’enfoncer le talon.
const tip=new Vec3(0,-.437,.19)
const sole=[
  [.461,-.108],[.47,-.099],[.47163,-.08842],[.47412,-.05829],
  [.47496,-.01319],[.475,.04],[.47438,.09319],[.46775,.13829],
  [.45387,.16842],[.446,.179],[.437,.19],
]
const contact=new Vec3(),offset=new Vec3(),inverse=new Mat4()
export class FootLock {
  point=new Vec3()
  previous=new Vec3()
  correction=new Vec3()
  locked=false
  state='air'
  slip=0
  private release=0
  private fresh=new Vec3()
  private recent=0
  private duration=0
  reset(){this.locked=false;this.correction.set(0,0,0);this.state='air';this.slip=0;this.release=0;this.recent=0;this.duration=0}
  sample(shin:GraphNode,foot:GraphNode,dt:number,desired:boolean){
    const matrix=shin.getWorldTransform(),m=matrix.data
    matrix.transformPoint(tip,contact)
    let bottom=Infinity
    for(const [h,z] of sole)bottom=Math.min(bottom,m[13]-h*m[5]+z*m[9])
    const was=this.locked
    // Le roulement commence au talon. Conserver la pose du clip tant que
    // l’orteil ne s’est pas rapproché du sol avec une vitesse assez basse.
    const reach=Math.hypot(contact.x-this.point.x,contact.z-this.point.z)
    const close=bottom<.006&&contact.y<.05
    if(!desired||dt<=0||dt>.1)this.reset()
    else{
      const slow=contact.distance(this.fresh)<.5*dt
      this.fresh.copy(contact)
      this.recent=((this.recent<<1)|Number(slow&&contact.y<.1))&31
      // Médiane causale des cinq derniers échantillons binaires. Sur une
      // foulée de sept images, activer dès le premier contact, confirmer au
      // troisième. Les deux suppressions de bit testent la majorité (3 sur 5).
      const a=this.recent&(this.recent-1)
      const planted=(a&(a-1))!==0
      if(this.locked&&(!close||reach>.16||Math.abs(this.point.y-contact.y)>.008||this.duration>=3&&!planted)){
        this.locked=false
        this.release=.12
      }
      if(!this.locked&&close&&slow&&this.release<.04){
        this.duration=0
        this.point.copy(contact)
        this.locked=true
      }
      if(this.locked){
        this.duration++
        this.correction.sub2(this.point,contact)
        this.state='appui'
      }else{
        const fraction=Math.max(0,this.release-dt)
        this.correction.mulScalar(this.release?(fraction/this.release)**2:0)
        this.release=fraction
        this.state=this.correction.lengthSq()>.00002?'sortie':'air'
      }
      this.correction.y=bottom>.008?0:Math.max(-bottom,Math.min(.008-bottom,this.correction.y))
    }
    inverse.copy(matrix).invert().transformVector(this.correction,offset)
    foot.setLocalPosition(offset.x,-.391+offset.y,offset.z)
    contact.add(this.correction)
    this.slip=was&&this.locked?Math.hypot(contact.x-this.previous.x,contact.z-this.previous.z)/dt:0
    this.previous.copy(contact)
  }
}
