import * as pc from 'playcanvas'
import type { PlayerRig } from '../scene.ts'
import type { Etat } from '../corps/index.ts'
import { placeShoe, stridePose } from '../stride.ts'
import { guided } from '../sole.ts'
import { reachPalm } from '../throw.ts'
import { victoryArm } from '../resultPose.ts'
import {localAsset} from '../streams.ts'
import {lineup,type Lineup,type Path,type TrophyKind,type View} from './podium.ts'

const {PI,sin,cos}=Math
const unit=(x:number)=>Math.min(1,Math.max(0,x))
const ease=(x:number)=>{x=unit(x);return x*x*(3-2*x)}
const mix=(a:number,b:number,k:number)=>a+(b-a)*k
const photo=5.5
// Couche corps (src/corps/) : scene.ts prête son seul point d'appel. Chaque
// personnage posé ici passe par elle avant le tissu, comme en match.
type Incarner=(r:PlayerRig,id:number,p:{vx:number,vz:number},dt:number,libre?:boolean,virage?:number,
  regard?:{x:number,y?:number,z:number}|null,etat?:Partial<Etat>,coupure?:boolean)=>void
const standing={x:0,z:0,vx:0,vz:0,victory:true}
// Part de la célébration du buste (tronc.ts) : entière pour les partenaires
// bras levés, réduite pour le capitaine dont les mains tiennent la coupe.
const CAPTAIN_CHEER=.35

// Les deux trophées sont des modèles cuits (art/maracana/trophy.py), ramenés à la même hauteur et posés sur
// leur socle à l'origine : la remise place la coupe par son pied. `grip` : où les mains tiennent le socle
// (distance à l'axe, hauteur, profondeur), en mètres.
const TROPHIES:Record<TrophyKind,{url:string,height:number,grip:{x:number,y:number,z:number}}>={
  tchin:{url:'cup/trophy_tchin-tchin.glb',height:.78,grip:{x:.26,y:.05,z:0}},
  maracana:{url:'maracana/trophy.glb',height:.78,grip:{x:.21,y:.05,z:0}}
}
// On charge le modèle dès la finale, dans le contexte WebGL du match.
function prize(app:pc.Application,kind:TrophyKind){
  const {url,height,grip}=TROPHIES[kind]
  const root=new pc.Entity(kind==='maracana'?'Coupe du Monde de Maracana':'Coupe TCHIN-TCHIN')
  root.enabled=false
  app.root.addChild(root)
  let ready=false
  app.assets.loadFromUrlAndFilename(localAsset(url),'trophy.glb','container',(err,asset)=>{
    if(err||!asset){console.warn('Trophy GLB',kind,err);return}
    const model=(asset.resource as pc.ContainerResource).instantiateRenderEntity({castShadows:true,receiveShadows:false})
    // Sous les projecteurs du terrain, sans carte de réflexion, l'or cuit reste sombre : un peu de lumière propre.
    const seen=new Set<pc.StandardMaterial>()
    for(const part of model.findComponents('render') as pc.RenderComponent[])for(const mesh of part.meshInstances){
      const mat=mesh.material as pc.StandardMaterial
      if(seen.has(mat)||!mat.diffuseMap)continue
      seen.add(mat)
      mat.emissiveMap=mat.diffuseMap
      mat.emissive.set(1,1,1)
      mat.emissiveIntensity=.3
      mat.update()
    }
    model.syncHierarchy()
    const box=new pc.BoundingBox()
    ;(model.findComponents('render') as pc.RenderComponent[]).flatMap(r=>r.meshInstances).forEach((m,i)=>i?box.add(m.aabb):box.copy(m.aabb))
    const k=height/Math.max(.0001,box.halfExtents.y*2)
    model.setLocalScale(k,k,k)
    model.setLocalPosition(-box.center.x*k,-(box.center.y-box.halfExtents.y)*k,-box.center.z*k)
    root.addChild(model)
    ready=true
  })
  return {root,grip,get ready(){return ready}}
}

// Plan au ras du socle, recul pour l'arrivée des partenaires,
// contre-plongée sur l'impulsion, puis cadre commun pour la photo.
function lens(cam:pc.Entity,t:number,view:View){
  const aspect=innerWidth/innerHeight
  const wide=ease((t-.28)/2.09),rise=ease((t-2.55)/.87),settle=ease((t-3.65)/1.7)
  const sweep=-1.04+.92*wide+.18*ease((t-2.19)/1.58)-.10*settle
  const fov=aspect<1?46:35
  const fit=Math.max(view.min,view.span/aspect)
  const span=mix(Math.max(.68,.66/aspect),fit,wide)+.13*rise-.13*settle
  const distance=span/Math.tan(fov*PI/360)
  const eye=mix(1.43,1.36+.24*distance,wide)-(.89+.24*distance)*rise+.46*settle
  const aim=mix(1.327,1.12,wide)+.33*rise-.08*settle
  const x=view.shift*wide,z=.43*(1-wide)
  cam.camera!.fov=fov
  cam.setPosition(x+distance*sin(sweep),eye,z+distance*cos(sweep))
  cam.lookAt(x,aim,z)
}

// Le passage direct à la photo fige l'horloge. Repartir des appuis de
// cette pose, sans garder une chaussure ancrée au dernier arrêt du match.
function photoFeet(r:PlayerRig,t:number,dt:number){
  if(!r.cloth||dt!==0||t<photo)return
  for(const {shin} of r.limbs)guided.set(shin,{rotation:r.entity.getRotation(),planted:true})
}

function captain(r:PlayerRig,cup:pc.Entity,grip:{x:number,y:number,z:number},id:number,t:number,dt:number,incarner:Incarner){
  const crouch=ease((t-2.12)/.54)-ease((t-2.66)/.49)
  const effort=ease((t-2.67)/.78),peak=sin(PI*effort)
  const cheer=ease((t-3.34)/.65),look=ease((t-3.85)/1.04)
  const wave=sin(3.65*t)*cheer,rock=sin(1.92*t)*cheer
  const hip=.87-.119*crouch+.029*effort+.003*wave
  const pitch=2+9*crouch-8*effort-4*peak
  const twist=-4+4*effort,lean=1.8*rock
  r.entity.setPosition(0,hip-.91,0)
  r.entity.setEulerAngles(0,0,0)
  r.body.setLocalEulerAngles(pitch,twist,lean)
  r.head.setLocalEulerAngles(-pitch+9-5*crouch-21*effort+15*look,-.82*twist,-lean*.67)
  r.mood(t,.84+.15*(effort-look),0)
  // Les mains portent les deux angles du socle. Il décrit un arc devant
  // le visage avant de passer au-dessus du front, sans traverser le torse.
  const y=.823-.127*crouch+1.089*effort+.009*wave
  const z=.355+.182*peak+.034*crouch-.19*effort
  cup.setPosition(.051*(1-effort)-.021*rock,y,z)
  cup.setEulerAngles(8-4*effort,twist+4*rock,lean)
  for(const [j,l] of r.limbs.entries()){
    const side=j?-1:1
    placeShoe(r.body,l,hip,.177*side,.065*side,0)
    // Les coudes s'écartent des tempes, les clavicules finissent la levée.
    l.upper.setLocalPosition(side*(.205+.018*effort),.405+.071*effort,.039+.044*effort)
    const target=cup.getWorldTransform().transformPoint(new pc.Vec3(grip.x*side,grip.y,grip.z))
    reachPalm(l.upper,l.lower,side,target,cup.getRotation())
    r.grip(j,.34+.23*peak)
  }
  // Les poignets restent sur le socle pendant que clavicules et buste bougent
  // (prise), la poitrine sort une fois la coupe au-dessus de la tête (fete).
  incarner(r,id,standing,dt,false,0,null,{prise:true,celebration:cheer>0,fete:CAPTAIN_CHEER*cheer})
  photoFeet(r,t,dt)
  r.cloth?.(standing,dt,0,true,false,true)
}

function teammate(r:PlayerRig,path:Path,t:number,dt:number,incarner:Incarner){
  const {id,slot,dx,dz,end}=path,dir=Math.sign(dx)
  const u=unit(t/end),rest=(1-u)**2
  const x=path.x+dx*rest,z=path.z+dz*rest
  const vx=-2*dx*(1-u)/end,vz=-2*dz*(1-u)/end
  const speed=Math.hypot(vx,vz)
  const stop=ease((u-.72)/.28)
  const turn=ease((t-3.35)/1.77)
  const yaw=mix(Math.atan2(-dx,-dz)*180/PI,-dir*(23-14*turn),stop)
  r.entity.setPosition(x,0,z)
  r.entity.setEulerAngles(0,yaw,0)
  const body={x,z,vx,vz,id,victory:true}
  const phase=.79*end*u+.24*Math.hypot(dx,dz)*(1-rest)+id*.26
  stridePose(r,body,0,t,0,false,phase)
  const start=2.97+(end-1.7)*.53
  const f=unit((t-start)/.535)
  const jump=4*f*(1-f)
  const load=sin(PI*unit((t-start+.25)/.25))+.76*sin(PI*unit((t-start-.535)/.26))
  const raised=ease((t-start+.19)/.42)
  const chant=sin(t*5.1+id)
  const flex=.027*(1+chant)*raised+.102*load
  if(stop>0){
    const hip=.9-flex
    r.entity.setPosition(x,mix(r.entity.getPosition().y,hip-.91+.351*jump,stop),z)
    const endPose=new pc.Quat().setFromEulerAngles(4+15*load-9*raised+3*chant,dir*3*chant,dir*(2+3*raised))
    r.body.setLocalRotation(new pc.Quat().slerp(r.body.getLocalRotation(),endPose,stop))
    for(const [j,l] of r.limbs.entries()){
      const side=j?-1:1
      const legs=[l.leg,l.shin]
      const from=legs.map(node=>node.getLocalRotation().clone())
      placeShoe(r.body,l,hip,.157*side,side*.053,.04*jump)
      if(stop<1)legs.forEach((node,k)=>node.setLocalRotation(new pc.Quat().slerp(from[k],node.getLocalRotation(),stop)))
      if(jump){
        l.leg.rotateLocal((side===dir?-24:15)*jump,0,side*5*jump)
        l.shin.rotateLocal((side===dir?40:52)*jump,0,0)
      }
    }
  }
  const salute=ease((u-.67)/.33)
  const clap=1-ease(Math.abs(sin((t-end)*8.2))/.96)
  for(const [j,{upper,lower}] of r.limbs.entries()){
    const side=j?-1:1
    const outside=side===dir
    const high=slot===1||(slot===2?outside:!outside)
    const a=upper.getLocalRotation().clone(),b=lower.getLocalRotation().clone()
    const beat=sin(t*6.22+id+side*.72)
    if(raised===1)victoryArm(r,j,.58+.42*beat,high)
    else{
      const target=r.body.getWorldTransform().transformPoint(new pc.Vec3((.244-.14*clap)*side,.247+.033*chant,.393))
      reachPalm(upper,lower,side,target,r.body.getRotation())
      if(raised>0){
        const fromArm=upper.getLocalRotation().clone(),fromElbow=lower.getLocalRotation().clone()
        victoryArm(r,j,.58+.42*beat,high)
        upper.setLocalRotation(new pc.Quat().slerp(fromArm,upper.getLocalRotation(),raised))
        lower.setLocalRotation(new pc.Quat().slerp(fromElbow,lower.getLocalRotation(),raised))
      }
    }
    upper.setLocalRotation(new pc.Quat().slerp(a,upper.getLocalRotation(),salute))
    lower.setLocalRotation(new pc.Quat().slerp(b,lower.getLocalRotation(),salute))
    r.grip(j,.28*(1-salute)+(.12+.78*raised)*salute)
  }
  r.head.setLocalEulerAngles(-2-12*raised+21*turn,-dir*(19*stop-25*turn),3*chant)
  r.mood(t,turn>.85?.87:1,0)
  // Course libre pendant l'arrivée (contre-rotation, freinage), puis
  // célébration à mesure que les bras se lèvent.
  incarner(r,id,body,dt,speed>0,0,null,{celebration:raised>0,fete:raised})
  photoFeet(r,t,dt)
  r.cloth?.(body,dt,r.stride,true,speed>0,!jump&&u>=1)
}

export function winnerCeremony(app:pc.Application,cam:pc.Entity,sun:pc.Entity,rigs:PlayerRig[],shadows:pc.Entity[],incarner:Incarner){
  const cups:Partial<Record<TrophyKind,ReturnType<typeof prize>>>={}
  let last=-1
  function prepare(kind:TrophyKind){return cups[kind]??=prize(app,kind)}
  function hide(){
    if(last<0)return
    last=-1
    for(const c of Object.values(cups))c.root.enabled=false
  }
  function advance(elapsed:number,still:boolean){
    const dt=still||last<0?0:Math.max(0,elapsed-last)
    last=elapsed
    return dt
  }
  function pose(elapsed:number,dt:number,still:boolean,lineup:Lineup){
    const trophy=prepare(lineup.trophy)
    const t=still?photo:elapsed
    lens(cam,t,lineup.view)
    for(const [kind,c] of Object.entries(cups))c.root.enabled=kind===lineup.trophy
    // Le squelette se présente au code de pose comme avant la 0.10.
    for(const r of rigs)r.corps.reprendre()
    for(const [i,r] of rigs.entries()){
      const path=lineup.paths.find(p=>p.id===i)
      r.entity.enabled=shadows[i].enabled=i===lineup.captain||!!path
      if(!r.entity.enabled)continue
      r.lod(false)
      for(const [j,l] of r.limbs.entries()){
        l.upper.setLocalPosition((j?-1:1)*.205,.404,0)
        l.upper.setLocalScale(1,1,1)
        l.lower.setLocalScale(1,1,1)
        r.wrists[j]?.setLocalEulerAngles(0,0,0)
      }
      if(path)teammate(r,path,t,dt,incarner)
      else captain(r,trophy.root,trophy.grip,i,t,dt,incarner)
      if(r.hair)r.locks(dt,.54*sin(t*7+i),.42*cos(t*4+i))
      r.gaze(t,sun,t<4.2?trophy.root.getPosition():cam.getPosition())
      const pos=r.entity.getPosition()
      shadows[i].setPosition(pos.x,.012,pos.z)
    }
    return t>=photo&&trophy.ready
  }
  return {prepare,advance,pose,hide}
}
export {lineup}
