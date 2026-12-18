import {Vec3,Quat,type GraphNode,type MorphInstance} from 'playcanvas'

const clip=(v:number)=>Math.max(0,Math.min(1,v))
const smooth=(v:number)=>v*v*(3-2*v)
const limit=(x:number,v:number)=>Math.min(v,Math.max(-v,x))

// Générateur local distinct de celui du match. Le deuxième battement d’une
// paire ne peut ni en déclencher un troisième ni raccourcir le repos suivant.
export function eyelids(id:number){
 let seed=(31+id*421)>>>0
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 let next=.58+random()*3.2,previous=0,paired=false,count=0
 return (time:number)=>{
  if(time<previous||time-previous>120){next=time+.42+random()*3;paired=false}
  previous=time
  while(time>next+.132){
   paired=!paired&&(++count+id)%11===0
   next+=paired?.24:4.01+random()*1.82
  }
  const age=time-next
  return smooth(clip(Math.min(age/.048,(.132-age)/.084)))
 }
}

export function expression(face:MorphInstance|null|undefined,id:number){
 const blink=eyelids(id)
 const names=face?.morph.targets.map(t=>t.name)??[]
 const old=new Float32Array(names.length)
 const current=new Float32Array(names.length)
 const pose=(key:string,value:number)=>{
  const index=names.indexOf(key)
  if(index>=0)current[index]=clip(value)
 }
 let previous=-1
 return (clock:number,smile:number,focus:number,effort=0,sad=false,surprise=false,down=0)=>{
  if(!face)return
  const dt=clock-previous
  const mix=previous<0||dt<0||dt>.28?1:1-Math.exp(-dt/.074)
  previous=clock
  current.fill(0)
  const shut=blink(clock),lid=Math.max(shut,.11*clip(down))
  if(names.includes('Blink_L')){pose('Blink_L',lid);pose('Blink_R',lid)}
  else pose('Blink',shut)
  const cry=smile>.92?.5+.18*Math.sin(8*clock+id):0
  const air=.027+.025*Math.sin(clock*2.65+id)
  const grin=smile*(1-cry)
  const exertion=clip(effort+air)*(1-smile)
  pose('Smile',grin)
  pose('Shout',cry+Math.max(0,effort-.73)*1.45)
  pose('Surprise',Number(surprise)*.84)
  pose('Focus',focus*(1-exertion)*(sad?.2:1))
  pose('Frown',sad?.78:0)
  pose('Effort',exertion*(1-.6*Number(surprise)))
  pose('BrowDown',sad?.72:focus*.41+effort*.16)
  const quirk=.12+.11*Math.sin(3.17*clock+2*id)
  pose('BrowUp_L',surprise?.97:cry*.58+(id%2?quirk:.35*quirk))
  pose('BrowUp_R',surprise?.93:cry*.48+(id%2?.47*quirk:quirk))
  for(let i=0;i<names.length;i++){
    const v=names[i].startsWith('Blink')?current[i]:old[i]+(current[i]-old[i])*mix
    if(Math.abs(v-old[i])>1e-5||v===0&&old[i]!==0){
      face.setWeight(i,v);old[i]=v
    }
  }
 }
}

// Les yeux précèdent la rotation de tête. Un déplacement de moins de
// 23 degrés reste dans le champ de fixation des yeux seuls.
export function attention(){
 let head=0
 return (dt:number,angle:number,x:number,z:number,reset:boolean)=>{
  const offset=Math.atan2(x,z)-angle
  const yaw=Math.atan2(Math.sin(offset),Math.cos(offset))*57.296
  const target=Math.sign(yaw)*Math.min(67,Math.max(0,Math.abs(yaw)-23))
  head+= (target-head)*(reset?1:1-Math.exp(-dt/.128))
  return head
 }
}

export function gaze(root:GraphNode,head:GraphNode,id:number){
 const eyes=['L','R'].map(s=>({eye:root.findByName('Eye'+s),light:root.findByName('Light'+s),socket:root.findByName('Socket'+s)}))
 const target=new Vec3(),inverse=new Quat(),sun=new Vec3()
 let yaw=0,pitch=0,last=-1
 const track=(clock:number,light:GraphNode,object?:{x:number,y:number,z:number})=>{
  const dt=clock-last
  const ease=last<0||dt<0||dt>.23?1:1-Math.exp(-dt/.038)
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
  pitch+=(limit(.54*tilt+1.36*Math.sin(tick*7.2+id),6)-pitch)*ease
  inverse.transformVector(light.up,sun)
  project()
  return clip(pitch/10)
 }
 // Le regard reste fixé sur le jeu. De profil, la projection de l’iris
 // devient une ligne. Une rotation supplémentaire sur la cornée proche
 // maintient la pupille visible entre les cils et la commissure.
 function project(observer?:Vec3){
  let side=0,weight=0,silhouette=0
  if(observer){
   inverse.copy(head.getRotation()).invert()
   inverse.transformVector(target.sub2(observer,head.getPosition()),target)
   side=Math.sign(target.x)
   const azimuth=Math.abs(Math.atan2(target.x,target.z))*57.296
   const visible=1-smooth(clip((azimuth-107)/28))
   weight=visible*smooth(clip((azimuth-37)/49))
   silhouette=visible*smooth(clip((azimuth-66)/24))
  }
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
    light?.setLocalEulerAngles(.61*tilt-3.6*sun.y,angle-rotate-.29*yaw+5.6*sun.x+side*mix*4,0)
  }
 }
 return Object.assign(track,{project})
}
