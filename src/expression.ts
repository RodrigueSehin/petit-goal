import {Vec3,Quat,type GraphNode,type MorphInstance} from 'playcanvas'
import {orbite} from './encre/yeux.ts'
import {modele,paintedFaces} from './appearance.ts'
import {member} from './squads.ts'

const clip=(v:number)=>Math.max(0,Math.min(1,v))
const smooth=(v:number)=>v*v*(3-2*v)
const step=(a:number,b:number,v:number)=>smooth(clip((v-a)/(b-a)))
const limit=(x:number,v:number)=>Math.min(v,Math.max(-v,x))

/** Durées d'un clignement en secondes : fermeture, œil fermé, ouverture. */
export const battement={ferme:.05,clos:.03,ouvre:.15,total:.23}
/** Poids de fermeture `age` secondes après le début d'un clignement. */
export function paupiere(age:number,lent=1){
 const a=age/lent
 if(a<=0||a>=battement.total)return 0
 return smooth(clip(Math.min(a/battement.ferme,(battement.total-a)/battement.ouvre)))
}
// Générateur local distinct de celui du match. Le deuxième battement d’une
// paire ne peut ni en déclencher un troisième ni raccourcir le repos suivant.
export function eyelids(id:number){
 let seed=(31+id*421)>>>0
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 let next=.58+random()*3.2,previous=0,paired=false,count=0
 return (time:number,rate=1)=>{
  if(time<previous||time-previous>120){next=time+.42+random()*3;paired=false}
  previous=time
  while(time>next+battement.total){
   paired=!paired&&(++count+id)%11===0
   // `rate` < 1 rapproche les battements (effort soutenu).
   next+=paired?.27:(4.01+random()*1.82)*rate
  }
  return paupiere(time-next)
 }
}

/** Lisibilité : ce que le regard (qui connaît la caméra) demande aux paupières.
 * `ouvre` écarte les deux paupières, en part de la clé de clignement. */
type Lien={ouvre:number}
const liens=new WeakMap<object,Lien>()
const lienDe=(face:object)=>liens.get(face)??(liens.set(face,{ouvre:0}),liens.get(face)!)

/** Cadence respiratoire en Hz selon la charge d'effort accumulée (0 à 1) :
 * 16 par minute au repos, 30 en course, 48 après un sprint. */
export const cadence=(charge:number)=>.27+.53*clip(charge)

/** Bouches sculptées (scripts/bouche.mjs), par ordre de priorité quand plusieurs
 * états se cumulent. `Calme` prend ce qui reste : en jeu, la bouche de repos
 * sculptée (un sourire chez la plupart des visages) n'apparaît plus que dans les menus. */
export const bouches=['Joie','Moue','Grimace','Pince','Souffle','Calme'] as const

// `down` est le poids signé des clés Lid_L et Lid_R rendu par `gaze` : 1 pour
// 10° de regard vers le bas, −0,8 pour 8° vers le haut. `rush` (0 à 1) est
// l'effort brusque : tacle, plongeon, joueur taclé.
export function expression(face:MorphInstance|null|undefined,id:number){
 const blink=eyelids(id)
 const lien=face?lienDe(face):null
 const names=face?.morph.targets.map(t=>t.name)??[]
 const old=new Float32Array(names.length)
 const current=new Float32Array(names.length)
 // Indices des clés, cherchés une fois (premier nom trouvé, comme indexOf) : la recherche par nom se faisait à chaque pose.
 const indices=new Map<string,number>()
 names.forEach((n,i)=>{if(!indices.has(n))indices.set(n,i)})
 const pose=(key:string,value:number,low=0)=>{
  const index=indices.get(key)
  if(index!==undefined)current[index]=Math.max(low,Math.min(1,value))
 }
 const sculpted=names.includes('Calme'),deuxPaupieres=names.includes('Blink_L')
 /** Clés de paupières, posées sans lissage. */
 const directes=names.map(n=>n.startsWith('Blink')||n.startsWith('Lid'))
 let previous=-1,charge=0,phase=id*1.7,held=0,extra=-9,slow=1,wasSad=false,wasSurprise=false,nextQuirk=2+id%5,quirkSide=id%2
 let wasRush=0,wasJoy=0,wasCharge=0,grim=0,inner=0
 let seed=(977+id*613)>>>0
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 return (clock:number,smile:number,focus:number,effort=0,sad=false,surprise=false,down=0,rush=0)=>{
  if(!face)return
  const dt=clock-previous,jump=previous<0||dt<0||dt>.28
  const mix=jump?1:1-Math.exp(-dt/.074)
  const d=jump?0:dt
  previous=clock
  current.fill(0)
  // Charge d'effort : monte en 4 s de sprint, retombe en 12 s. Elle règle la
  // cadence du souffle et l'arrivée tardive du froncement.
  const demand=clip(Math.max(1.9*effort,.45*focus,rush))
  charge+=(demand-charge)*(1-Math.exp(-d/(demand>charge?1.6:5)))
  phase+=d*cadence(charge)*2*Math.PI
  // Horloge des clignements : elle avance jusqu'à 1,8 fois plus vite sous l'effort (battements plus fréquents).
  inner=jump?clock:inner+d*(1+.6*charge)
  const breath=Math.sin(phase)
  // Concentration : les clignements attendent la fin du geste, puis un
  // battement part dans les 300 ms qui suivent.
  const intent=step(.78,.95,focus)*(1-clip(2*rush))
  if(intent>.5)held=clock
  else if(held>0&&clock-held>.12&&clock-held<.3&&clock-extra>1){extra=clock;slow=1}
  if(sad&&!wasSad){extra=clock+.25;slow=1.5}
  wasSad=sad
  if(surprise&&!wasSurprise)extra=-9
  wasSurprise=surprise
  // Battements réflexes : à l'entrée d'un effort brusque et au premier éclat de joie.
  const joy=clip(smile),laugh=step(.85,1,smile)
  if(rush>.5&&wasRush<=.5&&clock-extra>.6){extra=clock;slow=1}
  if(laugh>.5&&wasJoy<=.5&&clock-extra>.6){extra=clock+.12;slow=1.2}
  // et quand le souffle devient court (la charge d'effort passe 0,6).
  if(charge>=.6&&wasCharge<.6&&clock-extra>.6){extra=clock;slow=1}
  wasRush=rush;wasJoy=laugh;wasCharge=charge
  // Grimace tenue un peu après l'effort brusque (la détente prend 0,4 s).
  grim=Math.max(clip(rush),grim-d/.4)
  const shut=Math.max(blink(inner)*(1-intent),paupiere(clock-extra,slow))
  const strain=step(.6,1,charge)
  // Micro-mouvements : fréquences sans rapport simple entre elles, déphasées par joueur.
  const squint=.02+.015*Math.sin(1.257*clock+3.1*id)+.1*strain+.12*intent+.19*joy+.08*laugh+.26*grim
  // En plongée ou de loin le regard demande d'écarter les paupières : poids négatif, sauf pendant un clignement.
  const lid=Math.max(shut,clip(squint)*(surprise?0:1))-(lien?.ouvre??0)*(1-shut)
  if(deuxPaupieres){pose('Blink_L',lid,-.5);pose('Blink_R',lid,-.5)}
  else pose('Blink',shut)
  // Les paupières suivent le regard ; la déception les abaisse, la surprise découvre l'iris.
  const follow=(surprise?-.8:Math.max(-.8,Math.min(1,down))+(sad?.5:0))*(1-shut)
  pose('Lid_L',follow,-.8);pose('Lid_R',follow,-.8)
  // Souffle : à chaque expiration la bouche s'ouvre, d'autant plus que la charge est haute.
  const air=clip(.03+.02*breath+charge*(.5+.3*breath)+.6*clip(2.5*effort)*(.8+.2*breath))
  if(sculpted){
   // Bouches : chaque état prend sa part, dans l'ordre de priorité, Calme le reste.
   const want:Record<typeof bouches[number],number>={
    Joie:laugh*(.84+.16*Math.sin(9*clock+id)),Moue:sad?1:0,Grimace:grim,
    Pince:intent*(1-.3*strain),Souffle:air*(1-intent),Calme:1}
   let left=surprise?.2:1
   for(const k of bouches){const w=Math.min(left,want[k]);left-=w;pose(k,w*(1-clip(2.5*smile*(1-laugh))))}
   // Menus : le sourire du portrait.
   pose('Smile',smile*(1-laugh))
   pose('Surprise',Number(surprise)*.84)
   // Sourcils : la clé BrowDown, jouée à l'envers, relève l'intérieur des sourcils (inquiétude, déception).
   pose('Focus',.75*intent+.55*grim+.35*strain*(1-grim))
   pose('BrowDown',sad?-.75:surprise?0:.6*intent+.8*grim+.2*air*(1-intent)+.4*strain+.35*clip(2.5*effort)+.15*focus*(1-grim),-1)
  }else{
   // Modèle de secours (players.glb) : trois clés seulement.
   pose('Smile',smile)
   pose('Focus',Math.max(focus,grim))
  }
  // Sourcils : oscillation courte, dérive lente et, toutes les 4 à 9 s, un haussement d'un seul côté.
  if(clock>nextQuirk+.55||clock<nextQuirk-12){nextQuirk=clock+4+5*random();quirkSide=random()<.5?0:1}
  const raise=.25*smooth(clip(Math.min((clock-nextQuirk)/.12,(nextQuirk+.52-clock)/.3)))*(1-clip(2.5*focus))
  const quirk=(.12+.11*Math.sin(3.17*clock+2*id))*(1-grim)
  const drift=.06*Math.sin(.817*clock+.9*id)
  const left=(id%2?quirk:.35*quirk)+drift+(quirkSide?0:raise)+.25*joy+.45*laugh
  const right=(id%2?.47*quirk:quirk)-drift+(quirkSide?raise:0)+.25*joy+.45*laugh
  pose('BrowUp_L',surprise?.97:sad?.5:left)
  pose('BrowUp_R',surprise?.93:sad?.5:right)
  for(let i=0;i<names.length;i++){
    const v=directes[i]?current[i]:old[i]+(current[i]-old[i])*mix
    if(Math.abs(v-old[i])>1e-5||v===0&&old[i]!==0){
      face.setWeight(i,v);old[i]=v
    }
  }
 }
}

// Les yeux précèdent la rotation de tête. Un déplacement de moins de
// 18 degrés reste dans le champ de fixation des yeux seuls.
export function attention(){
 let head=0
 return (dt:number,angle:number,x:number,z:number,reset:boolean)=>{
  const offset=Math.atan2(x,z)-angle
  const yaw=Math.atan2(Math.sin(offset),Math.cos(offset))*57.296
  const target=Math.sign(yaw)*Math.min(67,Math.max(0,Math.abs(yaw)-18))
  head+= (target-head)*(reset?1:1-Math.exp(-dt/.128))
  return head
 }
}

/** Butées du regard vertical en degrés (vers le haut, vers le bas) et part
 * du reflet laissée à la lumière autour de l'axe de l'iris. */
export const regard={haut:8,bas:10,gain:.5,refletLacet:13,refletHaut:5,refletBas:5}
/** Lisibilité à la distance de jeu. Vue en plongée, la paupière supérieure
 * cache le haut du globe reculé (13 mm × tan 30° = 8 mm) et l'œil se réduit à
 * un trait. Entre 10° et 30° de plongée les paupières s'écartent (`plongee`,
 * en part de la clé de clignement) et le globe avance de `avance` mètres ;
 * entre `pres` et `loin` mètres elles s'écartent encore (`distance`) et
 * l'ombre des paupières s'allège (`ombrePlongee`, `ombreLoin`). De face et de
 * près rien ne change. */
export const lisible={sinBas:.17,sinHaut:.5,plongee:.34,avance:.008,pres:5,loin:11,distance:.18,ombrePlongee:.4,ombreLoin:.9}

type Paint={setParameter(name:string,data:Float32Array):void,morphInstance?:MorphInstance|null}
export function gaze(root:GraphNode,head:GraphNode,id:number){
 const eyes=['L','R'].map(s=>({eye:root.findByName('Eye'+s),light:root.findByName('Light'+s),socket:root.findByName('Socket'+s)}))
 const target=new Vec3(),inverse=new Quat(),sun=new Vec3(0,1,0),view=new Vec3(),half=new Vec3()
 // Maillage de la peau : il reçoit le repère des orbites pour l'ombre des paupières.
 const face=root.findByName(root.name+'_Skin')
 const skin=((face as unknown as {render?:{meshInstances?:Paint[]}})?.render?.meshInstances?.[0])??null
 const morph=skin?.morphInstance,keys=morph?.morph.targets.map(t=>t.name)??[]
 const lien=morph?lienDe(morph):null
 // Indices des clés de paupières lues par shade(), cherchés une fois : Blink_L, Blink_R, Blink, Lid_L, Lid_R.
 const paupieres=['Blink_L','Blink_R','Blink','Lid_L','Lid_R'].map(n=>keys.indexOf(n))
 const key=(k:number)=>{const i=paupieres[k];return i<0?0:morph!.getWeight(i)}
 const u={OL:new Float32Array(3),OR:new Float32Array(3),XL:new Float32Array(3),XR:new Float32Array(3),Y:new Float32Array(3),
  Pli:new Float32Array(4),Etat:new Float32Array(4)}
 if(skin)for(const [name,data] of Object.entries(u))skin.setParameter('yeux'+name,data)
 const full=orbite.fullness[id]??1
 // Pivots au repos, puis déplacés avec le modelé du profil (voir `fit`).
 const rest=eyes.map(e=>e.eye?.getLocalPosition().clone()??new Vec3())
 const moved=[new Vec3(),new Vec3()],seat=rest.map(p=>p.clone())
 let who:unknown=null,wide=1
 let yaw=0,pitch=0,last=-1,pace=0,glintX=0,glintY=0,plunge=0,far=0
 const track=(clock:number,light:GraphNode,object?:{x:number,y:number,z:number})=>{
  const dt=clock-last
  const fresh=last<0||dt<0||dt>.23
  // Saccade courante de 5 à 10° en 30 à 40 ms.
  const ease=fresh?1:1-Math.exp(-dt/.024)
  pace=fresh||dt===0?1:1-Math.exp(-dt/.1)
  last=clock
  inverse.copy(head.getRotation()).invert()
  const origin=head.getPosition()
  if(object){
    target.set(object.x-origin.x,object.y-origin.y-.15,object.z-origin.z)
    inverse.transformVector(target,target)
  }else target.set(0,0,1)
  const angle=Math.atan2(target.x,target.z)*57.296
  const tilt=Math.atan2(-target.y,Math.hypot(target.x,target.z))*57.296
  const tick=Math.floor(clock*1.58+.47*id)
  const jump=Math.sin(23*tick+id*7.7)*1.97+.26*Math.sin(clock*8)
  yaw+=(limit(.56*angle+jump,11)-yaw)*ease
  pitch+=(Math.max(-regard.haut,Math.min(regard.bas,regard.gain*tilt+1.36*Math.sin(tick*7.2+id)))-pitch)*ease
  inverse.transformVector(light.up,sun)
  project()
  return pitch/10
 }
 // Le regard reste fixé sur le jeu. De profil, la projection de l’iris
 // devient une ligne. Une rotation supplémentaire sur la cornée proche
 // maintient la pupille visible entre les cils et la commissure.
 function project(observer?:Vec3){
  let side=0,weight=0,silhouette=0
  view.set(0,0,1)
  if(skin)fit()
  if(observer){
   inverse.copy(head.getRotation()).invert()
   inverse.transformVector(target.sub2(observer,head.getPosition()),target)
   const distance=target.length()
   view.copy(target).normalize()
   plunge+=(step(lisible.sinBas,lisible.sinHaut,view.y)-plunge)*pace
   far+=(step(lisible.pres,lisible.loin,distance)-far)*pace
   if(lien)lien.ouvre=lisible.plongee*plunge+lisible.distance*far
   side=Math.sign(target.x)
   const azimuth=Math.abs(Math.atan2(target.x,target.z))*57.296
   const visible=1-smooth(clip((azimuth-107)/28))
   weight=visible*smooth(clip((azimuth-37)/49))
   silhouette=visible*smooth(clip((azimuth-66)/24))
  }
  // Reflet : sur une sphère il se place là où la normale vaut le
  // demi-vecteur entre la lumière et l'œil de la caméra. On le garde sur
  // l'iris, du côté de la lumière, et sous le bord de la paupière.
  half.add2(sun,view)
  if(half.lengthSq()<1e-4)half.set(0,1,1)
  half.normalize()
  const lightYaw=Math.atan2(half.x,Math.max(.05,half.z))*57.296
  const lightTilt=Math.atan2(-half.y,Math.hypot(half.x,half.z))*57.296
  const goalY=regard.refletLacet*Math.tanh(lightYaw/32)
  // Le bord de la paupière descend vers les coins : le reflet monte moins quand il s'écarte de l'axe.
  const goalX=Math.max(-regard.refletHaut*(1-.6*Math.abs(goalY)/regard.refletLacet),Math.min(regard.refletBas,.45*lightTilt))
  glintX+=(goalX-glintX)*pace;glintY+=(goalY-glintY)*pace
  for(const [i,{eye,light,socket}] of eyes.entries()){
    const convergence=i?2.1:-2.1
    const near=(i?-1:1)===side
    // À incidence rasante, la paupière opposée reste derrière l’arête
    // du nez, la tempe découvre l’œil proche et ses reflets ensemble.
    const rotate=near?side*21*silhouette:0
    if(socket&&eye){
     socket.setLocalEulerAngles(0,rotate,0)
     const center=eye.getLocalPosition()
     socket.getLocalRotation().transformVector(center,target)
     socket.setLocalPosition(center.x-target.x,0,center.z-target.z+(near?-.003*silhouette:-.008*weight))
    }
    const mix=near?weight:weight*.28
    const axis=yaw+convergence
    const angle=axis+mix*(side*(31+4*silhouette)-.78*axis)
    const tilt=pitch*(1-.72*mix)
    eye?.setLocalEulerAngles(tilt,angle-rotate,0)
    light?.setLocalEulerAngles(tilt+glintX,angle-rotate+glintY*(1-.6*mix),0)
    if(skin&&eye){
     target.copy(seat[i]).z+=lisible.avance*plunge
     eye.setLocalPosition(target);light?.setLocalPosition(target)
    }
  }
  if(skin&&observer)shade()
 }
 // Le modelé des 44 profils déplace les paupières (largeur du crâne, carrure).
 // Les globes et les reflets restent des sphères rigides : leurs os suivent
 // le centre de l'orbite, pour que l'œil tourne autour de son propre centre.
 function fit(){
  const player=(face&&paintedFaces.get(face))??member(id)
  if(player===who)return
  who=player
  wide=modele(.082,.186,.19,player)[0]/.082
  for(const [i,{eye,light}] of eyes.entries()){
   const s=i?-1:1,[x,y,z]=modele(.082*s,.186,.19,player)
   moved[i].set(x-.082*s,y-.186,z-.19)
   // Le globe se loge `recul` derrière les paupières ; le squelette au repos ne change pas.
   seat[i].add2(rest[i],moved[i]).z-=orbite.recul
   eye?.setLocalPosition(seat[i]);light?.setLocalPosition(seat[i])
  }
 }
 // Repère monde de chaque orbite et hauteur des paupières, pour src/encre/yeux.ts.
 function shade(){
  for(const [i,{socket}] of eyes.entries()){
   if(!socket)continue
   const s=i?-1:1,m=socket.getWorldTransform(),d=m.data
   m.transformPoint(target.set(.082*s+moved[i].x,.186+moved[i].y,.115+moved[i].z),target)
   const o=i?u.OR:u.OL,x=i?u.XR:u.XL
   o[0]=target.x;o[1]=target.y;o[2]=target.z
   const sx=(d[0]*d[0]+d[1]*d[1]+d[2]*d[2])*orbite.demi*wide
   x[0]=d[0]/sx;x[1]=d[1]/sx;x[2]=d[2]/sx
   if(!i){
    const sy=d[4]*d[4]+d[5]*d[5]+d[6]*d[6]
    u.Y[0]=d[4]/sy;u.Y[1]=d[5]/sy;u.Y[2]=d[6]/sy
   }
   const shut=key(i)+key(2),follow=key(3+i)
   u.Pli[2*i]=orbite.haut*(1+orbite.nuance*(full-1))*(1-shut)-orbite.suiviHaut*follow
   u.Pli[2*i+1]=orbite.bas*full*(1-shut)+orbite.suiviBas*follow
   u.Etat[i]=shut
  }
  u.Etat[2]=Math.max(lisible.ombrePlongee*plunge,lisible.ombreLoin*far)
 }
 return Object.assign(track,{project})
}
