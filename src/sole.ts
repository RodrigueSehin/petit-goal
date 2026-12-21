import {GraphNode,Vec3,Quat,VertexIterator,SEMANTIC_POSITION,SEMANTIC_BLENDWEIGHT,SEMANTIC_BLENDINDICES,
 type Entity} from 'playcanvas'
import {FootLock} from './grounding.ts'
type Motion={vx:number,vz:number}
type Stance={x:number,z:number,yaw:number,planted:boolean,phase:number,braking:boolean,pivot?:boolean,suivi?:boolean}
export type Height=(x:number,z:number)=>number
export const planted=new WeakMap<GraphNode,Stance>()
// Quand une pose règle déjà la cheville et son orientation dans le monde,
// la semelle corrige sa hauteur sans déclencher un second pas automatique.
export const guided=new WeakMap<GraphNode,{rotation:Quat,planted:boolean}>()
export const steps=new WeakSet<object>()
export const prints=new WeakMap<object,{x:number,z:number,yaw:number}>()

export function footprint(height:number){
 const fraction=Math.min(1,Math.max(0,height/.25))
 return {width:.212+.131*fraction,length:.369+.178*fraction,opacity:.47*(1-fraction)**2}
}
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
const rad=Math.PI/180
const axis=new Vec3(),pole=new Vec3(),target=new Vec3(),forward=new Vec3()
const twist=new Quat(),align=new Quat()
function rotate(bone:GraphNode,from:Vec3,to:Vec3){
 twist.setFromDirections(from.normalize(),to.normalize())
 align.mul2(twist,bone.getRotation())
 bone.setRotation(align)
}
/** Le genou reste de son côté du bassin : au moins `cote` (m) de son axe. Sinon la cuisse tourne autour de l'axe
 * hanche-cheville, ce qui ne déplace pas la cheville, de `tour` (rad) au plus. */
export const GENOU={cote:.075,tour:1.1}
/** Rotation du pied dans le repère du tibia qui annule celle que stride.ts a donnée au tibia pour écarter le genou. */
export const roulis=new WeakMap<GraphNode,Quat>()
const gx=new Vec3(),gy=new Vec3(),gp=new Vec3()
/** `genou` : vecteur hanche → genou ; `axe` : hanche → cheville ; `dehors` : axe latéral unitaire tourné vers
 * l'extérieur de cette jambe ; `hanche` : distance de la hanche à l'axe du bassin. Tourne `genou` en place et rend
 * l'angle (rad) de la rotation autour de `axe`, que le tibia doit suivre. */
export function ecarterGenou(genou:Vec3,axe:Vec3,dehors:Vec3,hanche:number){
 const ecart=(v:Vec3)=>hanche+v.dot(dehors)
 if(ecart(genou)>=GENOU.cote)return 0
 gx.copy(axe).normalize()
 const d=genou.dot(gx)
 gp.copy(genou).addScaled(gx,-d)
 gy.cross(gx,gp)
 const at=(t:number,out:Vec3)=>out.copy(gx).mulScalar(d).addScaled(gp,Math.cos(t)).addScaled(gy,Math.sin(t))
 const v=new Vec3(),w=new Vec3()
 const sens=ecart(at(.05,v))>=ecart(at(-.05,w))?1:-1
 let lo=0,hi=GENOU.tour
 if(ecart(at(sens*hi,v))>=GENOU.cote)for(let i=0;i<14;i++){const m=(lo+hi)/2;if(ecart(at(sens*m,v))<GENOU.cote)lo=m;else hi=m}
 genou.copy(at(sens*hi,v))
 return sens*hi
}
const cote=new Vec3(),centre=new Vec3()
// Conserver la direction de flexion du genou et la longueur de la cuisse.
// Le dernier millimètre se corrige dans le repère de la cheville après l’IK.
function reach(shin:GraphNode,foot:GraphNode,ankle:Vec3){
 const leg=shin.parent!,hip=leg.getPosition(),pivot=shin.getPosition()
 const dist=axis.sub2(ankle,hip).length()
 if(dist<.04)return
 const a=pivot.distance(hip),b=foot.getPosition().distance(pivot)
 axis.mulScalar(1/dist)
 const t=clamp((dist*dist+a*a-b*b)/(2*dist),-.9999*a,.9999*a)
 pole.sub2(pivot,hip)
 pole.addScaled(axis,-pole.dot(axis))
 if(pole.lengthSq()<1e-7)pole.copy(Vec3.BACK)
 target.copy(axis).mulScalar(t).addScaled(pole.normalize(),Math.sqrt(a*a-t*t))
 const bassin=leg.parent
 if(bassin){
  cote.copy(bassin.right)
  const h=centre.sub2(hip,bassin.getPosition()).dot(cote)
  if(h<0)cote.mulScalar(-1)
  ecarterGenou(target,axis,cote,Math.abs(h))
 }
 rotate(leg,forward.sub2(pivot,hip),target)
 const knee=shin.getPosition()
 rotate(shin,forward.sub2(foot.getPosition(),knee),target.sub2(ankle,knee))
 foot.setPosition(ankle)
}

// Coordonnées locales au pied et au segment mobile de l’avant-pied.
// On lit les valeurs chargées par le moteur, y compris les crampons.
export type Point=[number,number,number,number]
export function solePoint(x:number,y:number,z:number,w:number,side:number):Point{
 return [x-side*.12236,y-.084,z-.016,w]
}
export function shoeVertices(entity:Entity){
 const surface=entity.findByName(entity.name+'_Surface') as Entity
 const mesh=surface.render!.meshInstances[0].mesh!
 const it=new VertexIterator(mesh.vertexBuffer)
 const names=mesh.skin!.boneNames,joints=it.element[SEMANTIC_BLENDINDICES]
 const p=it.element[SEMANTIC_POSITION],w=it.element[SEMANTIC_BLENDWEIGHT]
 const rows:[Point[],Point[]]=[[],[]]
 const scale=w.array instanceof Uint8Array?255:1
 const count=surface.render!.meshInstances[0].mesh!.vertexBuffer.numVertices
 for(let i=0;i<count;i++){
  const x=p.get(0),y=p.get(1),z=p.get(2)
  if(y<.082)rows[x<0?1:0].push(solePoint(x,y,z,names[joints.get(1)].startsWith('Toe')?w.get(1)/scale:0,x<0?-1:1))
  it.next()
 }
 it.end()
 return rows
}
/** Pas de rassemblement à l'arrêt : distance qui le déclenche (m), durée (s), hauteur du pied (m), et longueur
 * qui manque à la jambe avant qu'il parte (en deçà, le talon ou la pointe se lève de quelques degrés). */
export const PAS={seuil:.15,duree:.2,hauteur:.085,marge:.012,
 /** Temps d'arrêt (s) pendant lequel les pieds restent où le freinage les a mis, talon arrière levé, avant de se rassembler. */
 attente:.22}
/** Appui déplacé pendant qu'il est tenu (demi-tour, joueur poussé) : le pied le rejoint en un petit pas au lieu de sauter. */
/** Appui déplacé pendant qu'il est tenu (demi-tour, joueur poussé, pied d'appui d'une frappe, fin de frappe) : le pied le
 * rejoint en un pas au lieu de sauter. Durée et hauteur croissent avec la distance (s et m par mètre), dans leurs bornes. */
export const REPRISE={duree:.1,hauteur:.022,portee:.9,parMetre:{duree:.3,hauteur:.12},max:{duree:.16,hauteur:.075}}
/** Jambe tendue au plus à cette part de sa longueur ; au-delà le talon ou la pointe se lève, jusqu'à `angle` degrés. */
export const APPUI={portee:.992,angle:40}
// Un seul pied à la fois fait son pas de rassemblement. Clé : le bassin du personnage.
const enPas=new WeakMap<object,object>()
const lisse=(x:number)=>x*x*(3-2*x)
const tourne=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
const appui=new Vec3(),bout=new Vec3(),essai=new Vec3(),hanche=new Vec3()
function yOf(matrix:Float32Array,x:number,y:number,z:number){
 return matrix[1]*x+matrix[5]*y+matrix[9]*z+matrix[13]
}
export function bottom(points:Point[],foot:GraphNode,toe:GraphNode){
 const m=foot.getWorldTransform().data,n=toe.getWorldTransform().data
 let low=Infinity
 for(const q of points){
  const x=q[0],y=q[1],z=q[2],w=q[3]
  const a=yOf(m,x,y,z)
  const value=w?a+(yOf(n,x,y+.055,z-.12)-a)*w:a
  if(value<low)low=value
 }
 return low
}
export class Contact extends FootLock {
 ankle=new Vec3()
 heel=new Vec3()
 tip=new Vec3()
 center=new Vec3()
 /** Points d'appui du pied en repère monde : sous le talon et sous l'avant-pied. Un pied posé en garde au moins un immobile. */
 arriere=new Vec3()
 avant=new Vec3()
 angle=0
 height=0
 floor=0
 yaw=0
 speed=0
 justLanded=false
 private vertices:Point[]
 private pivot=new Vec3()
 private supportAngle=0
 // Avant-pied : le point de la semelle sous l'articulation des orteils.
 private plante=new Vec3()
 private pas:null|{x:number,z:number,yaw:number,t:number,repos:boolean,duree:number,hauteur:number}=null
 private arret=0
 constructor(points:Point[]){
  super()
  if(points.length<5)throw Error('Semelle absente')
  this.vertices=points
  const rear=points.filter(p=>p[2]<-.032)
  const front=points.filter(p=>p[2]>.07)
  const lowest=(a:Point,b:Point)=>a[1]<b[1]?a:b
  this.heel.set(...rear.reduce(lowest).slice(0,3) as [number,number,number])
  this.tip.set(...front.reduce(lowest).slice(0,3) as [number,number,number])
  this.plante.set(this.tip.x,Math.min(this.tip.y,this.heel.y),.115)
 }
 reset(){super.reset();this.pas=null}
 // Cheville que la jambe peut atteindre, pied tourné de `angle` degrés autour de l'avant-pied (talon levé,
 // angle positif) ou du talon (pointe levée, angle négatif), le point d'appui restant où il est.
 private pivoter(angle:number,depuis:number,yaw:number,base:Vec3,out:Vec3){
  const point=angle>0?this.plante:this.heel
  align.setFromEulerAngles(depuis,yaw/rad,0).transformVector(point,appui).add(base)
  align.setFromEulerAngles(depuis+angle,yaw/rad,0).transformVector(point,bout)
  return out.sub2(appui,bout)
 }
 place(shin:GraphNode,foot:GraphNode,toe:GraphNode,p:Motion,dt:number,free:boolean,fixed:boolean,ground:Height){
  const pose=free?planted.get(shin):undefined
  planted.delete(shin)
  const guide=guided.get(shin)
  guided.delete(shin)
  const pace=Math.hypot(p.vx,p.vz)
  foot.setLocalPosition(0,-.391,0)
  foot.setLocalEulerAngles(0,0,0);toe.setLocalEulerAngles(0,0,0)
  this.ankle.copy(foot.getPosition())
  const floor=ground(this.ankle.x,this.ankle.z)
  const raw=bottom(this.vertices,foot,toe)-floor
  const standing=fixed||free&&pace<.03&&!pose?.pivot
  const contact=!guide&&(standing||(pose?pose.planted:raw<.012&&raw>-.095))
  const kept=this.locked&&dt>=0&&dt<=.12
  const brake=pose?.braking||this.speed-pace>.12
  this.speed=pace
  this.angle=0
  let leve=0
  const corps=shin.parent!.parent!
  if(this.pas&&(this.pas.repos?!standing:standing||free&&!pose?.planted||!free&&!contact)){this.pas=null;if(enPas.get(corps)===this)enPas.delete(corps)}
  if(contact){
    const q=shin.getRotation()
    q.transformVector(Vec3.BACK,forward)
    this.yaw=pose?pose.yaw:Math.atan2(forward.x,forward.z)
    if(pose?.planted&&!standing){
      this.ankle.x=pose.x
      this.ankle.z=pose.z
      this.angle=(brake?-1:1)*3.15*clamp((pose.phase-.5)*3,-1,1)
    }
    const hip=hanche.copy(shin.parent!.getPosition())
    const jambe=(shin.getPosition().distance(hip)+.391)*APPUI.portee
    const ecart=Math.hypot(this.ankle.x-this.point.x,this.ankle.z-this.point.z)
    this.arret=standing&&dt>0?this.arret+dt:0
    let same=kept&&ecart<(standing?.6:pose?.planted?.124:.072)
    if(standing&&(kept||this.pas)&&dt>0){
      // À l'arrêt, un pied resté loin de sa place, ou que la jambe n'atteint plus, la rejoint en un pas :
      // il se lève, passe au-dessus du sol et se repose. Un pied à la fois.
      const autre=enPas.get(corps) as Contact|undefined
      const seul=!autre||autre===this||!autre.pas
      // Hauteur de la cheville pied à plat : 8,4 cm au-dessus de la semelle.
      const loin=ecart>PAS.seuil||hip.distance(essai.set(this.point.x,ground(this.point.x,this.point.z)-this.heel.y,this.point.z))>jambe+PAS.marge
      // Juste après l'arrêt, le freinage se lit pieds écartés ; un pied hors de portée part tout de suite.
      const horsPortee=hip.distance(essai.set(this.point.x,ground(this.point.x,this.point.z)-this.heel.y,this.point.z))>jambe+PAS.marge+.04
      if(!this.pas&&seul&&loin&&ecart>.02&&(this.arret>PAS.attente||horsPortee||ecart>.52)){
        this.pas={x:this.point.x,z:this.point.z,yaw:this.supportAngle,t:0,repos:true,duree:PAS.duree,hauteur:PAS.hauteur}
        enPas.set(corps,this)
      }
    }else if((free?pose?.planted:!fixed)&&kept&&!same&&!this.pas&&dt>0&&ecart<REPRISE.portee){
      // En course, l'appui tenu vient d'être déplacé : le pied y va en un petit pas.
      this.pas={x:this.point.x,z:this.point.z,yaw:this.supportAngle,t:0,repos:false,
        duree:clamp(REPRISE.duree+REPRISE.parMetre.duree*(ecart-.1),REPRISE.duree,REPRISE.max.duree),
        hauteur:clamp(REPRISE.hauteur+REPRISE.parMetre.hauteur*(ecart-.1),REPRISE.hauteur,REPRISE.max.hauteur)}
    }
    if(this.pas&&dt>0){
      const s=this.pas
      s.t+=dt/s.duree
      if(s.t>.999)s.t=1
      const u=lisse(s.t)
      this.point.x=s.x+(this.ankle.x-s.x)*u;this.point.z=s.z+(this.ankle.z-s.z)*u
      this.supportAngle=s.yaw+tourne(this.yaw-s.yaw)*u
      leve=s.hauteur*Math.sin(Math.PI*s.t)
      same=true
      if(s.t>=1){this.pas=null;if(enPas.get(corps)===this)enPas.delete(corps)}
    }
    // Pied d'appui d'un demi-tour (stride.ts) : il tourne sur l'avant-pied, la foulée donne cheville et cap.
    if(same&&pose?.suivi&&!this.pas){
      // L'avant-pied reste où il est : la cheville tourne autour de lui.
      const a=this.supportAngle,b=pose.yaw,x=this.plante.x,z=this.plante.z
      this.point.x+=x*Math.cos(a)+z*Math.sin(a)-x*Math.cos(b)-z*Math.sin(b)
      this.point.z+=-x*Math.sin(a)+z*Math.cos(a)+x*Math.sin(b)-z*Math.cos(b)
      this.supportAngle=b
    }
    if(same){
      this.ankle.x=this.point.x;this.ankle.z=this.point.z
      this.yaw=this.supportAngle
    }else{
      this.point.copy(this.ankle)
      this.supportAngle=this.yaw
    }
    this.justLanded=!same&&pace>.6&&dt>0&&dt<.12
    this.floor=ground(this.ankle.x,this.ankle.z)
    align.setFromEulerAngles(this.angle,this.yaw/rad,0)
    const heel=align.transformVector(this.heel,this.pivot).y
    const toeY=align.transformVector(this.tip,this.pivot).y
    this.ankle.y=this.floor-Math.min(heel,toeY)+.001+leve
    // Jambe trop courte pour atteindre l'appui : le pied roule sur l'avant-pied si la hanche est devant
    // (poussée, talon levé), sur le talon si elle est derrière (pose du pied, pointe levée).
    let leveTalon=0
    if(hip.distance(this.ankle)>jambe){
      const devant=(hip.x-this.ankle.x)*Math.sin(this.yaw)+(hip.z-this.ankle.z)*Math.cos(this.yaw)>0
      const sens=devant?1:-1
      let bas=0,haut=APPUI.angle
      for(let k=0;k<7;k++){
        const milieu=(bas+haut)/2
        if(hip.distance(this.pivoter(sens*milieu,this.angle,this.yaw,this.ankle,essai))>jambe)bas=milieu
        else haut=milieu
      }
      leveTalon=sens*haut
      this.pivoter(leveTalon,this.angle,this.yaw,this.ankle,essai)
      this.ankle.copy(essai)
      this.angle+=leveTalon
    }
    reach(shin,foot,this.ankle)
    foot.setEulerAngles(this.angle,this.yaw/rad,0)
    // L'avant-pied reste à plat quand le talon se lève.
    if(leveTalon>0)toe.setLocalEulerAngles(-leveTalon,0,0)
    this.slip=same&&dt>0?Math.hypot(this.ankle.x-this.previous.x,this.ankle.z-this.previous.z)/dt:0
  }else{
    this.slip=0;this.justLanded=false
    this.floor=floor
    const lift=free?clamp((shin.getPosition().y-.53)/.16,0,1)*clamp(pace/5.8,0,1):0
    foot.setLocalEulerAngles(lift*12,0,0)
    const r=roulis.get(shin)
    if(guide)foot.setRotation(guide.rotation)
    else if(r)foot.setLocalRotation(align.mul2(r,foot.getLocalRotation()))
    toe.setLocalEulerAngles(-lift*5,0,0)
    foot.getRotation().transformVector(Vec3.BACK,forward)
    this.yaw=Math.atan2(forward.x,forward.z)
  }
  // Pendant le pas de rassemblement le pied est en l'air : il n'est pas compté comme un appui.
  const pose_=guide?guide.planted:contact&&leve<.002
  this.locked=pose_;this.state=pose_?'appui':'air'
  const level=bottom(this.vertices,foot,toe)-this.floor
  if(pose_||level<.0008){
    this.ankle.copy(foot.getPosition())
    this.ankle.y+=.001-level
    foot.setPosition(this.ankle)
  }
  this.height=bottom(this.vertices,foot,toe)-this.floor
  this.previous.copy(foot.getPosition())
  foot.getWorldTransform().transformPoint(this.pivot.set(0,-.082,.039),this.center)
  foot.getWorldTransform().transformPoint(this.heel,this.arriere)
  foot.getWorldTransform().transformPoint(this.plante,this.avant)
  if(this.justLanded){
    steps.add(p)
    prints.set(p,{x:this.center.x,z:this.center.z,yaw:this.yaw})
  }
 }
}
