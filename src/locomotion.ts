import {bi} from './i18n.ts'
import { AnimCurve,AnimData,AnimTrack,AnimEvents,ANIM_BLEND_1D,INTERPOLATION_LINEAR,Quat,type Entity } from 'playcanvas'
import { corpsDe } from './corps/index.ts'

// Poses originales en place. Le paramètre temporel normalisé est le même que
// celui du solveur d’appui, y compris après un changement de direction.
const gaits=['Idle','Walk','Jog','Run','Sprint']
const points=[0,1.35,3.1,4.35,5.8]
const trajectories=[
 [-4,-3,-2,-3,-4,-5,-6,-5,-4],
 [10,-18,-30,-20,8,32,40,30,10],
 [4,-22,-34,-23,-2,28,42,31,4],
 [4,-40,-57,-43,-4,44,66,52,4],
 [5,-52,-70,-56,-3,54,78,58,5]
]
// Flexion du coude, 0 = bras tendu. Le coude se ferme avec la vitesse et s'ouvre franchement quand le bras passe
// derrière le buste : 15 à 20° au repos, 12 à 34° en marche, 50 à 88° au trot, 30 à 97° en course, 24 à 100° au
// sprint. Au-delà de 100°, l'avant-bras entre dans le bord de la manche courte (scripts/fit-probe.mjs).
const elbows=[
 [-18,-16,-15,-15,-18,-19,-20,-20,-18],
 [-20,-28,-34,-34,-26,-16,-12,-14,-20],
 [-68,-80,-88,-88,-76,-56,-50,-55,-68],
 [-74,-90,-96,-97,-74,-40,-30,-36,-74],
 [-76,-95,-100,-100,-72,-34,-24,-30,-76],
]
export function authoredClip(level:number){
 const times=Array.from({length:61},(_,i)=>i/60)
 const curves:AnimCurve[]=[],values:AnimData[]=[]
 const key=(p:number[],t:number)=>{
   const k=t*8,i=Math.floor(k)%8,u=k%1,a=p[(i+7)%8],b=p[i],c=p[i+1],d=p[(i+2)%8]
   return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*b-3*c+d-a)))
 }
 const track=(path:string,f:(t:number)=>[number,number,number])=>{
   const q=new Quat(),data=times.flatMap(t=>{q.setFromEulerAngles(...f(t));return [q.x,q.y,q.z,q.w]})
   const target={entityPath:path.split('/'),component:'graph',propertyPath:['localRotation']}
   curves.push(new AnimCurve([target],0,values.length,INTERPOLATION_LINEAR))
   values.push(new AnimData(4,data))
 }
 for(const side of [1,-1]){
  const s=side>0?'L':'R',off=side>0?0:.5,arm='Body/Spine/Chest/Clavicle'+s+'/Arm'+s,fore=arm+'/Forearm'+s
  track(arm,t=>[key(trajectories[level],t+off),-side*(4+level*2.5),side*(4+level+Math.sin(t*6.28)*3)])
  // L'avant-bras tourne avec le balancier : pouce vers le haut devant, paume vers la cuisse derrière.
  track(fore,t=>[key(elbows[level],t+off),-side*(4+level*2)+side*3*level*Math.cos(2*Math.PI*(t+off)-.6),-side*(1+level)])
  track(fore+'/Hand'+s,t=>[6+level*2*Math.cos(2*Math.PI*(t+off-.09)),side*3,side*(1+level)])
 }
 track('Body/Spine/Chest',t=>[1.2*Math.cos(t*4*Math.PI),Math.sin(t*2*Math.PI)*level*2.2,level*Math.cos(t*2*Math.PI)])
 return new AnimTrack(gaits[level],1,[new AnimData(1,times)],values,curves,
   new AnimEvents(level?[{name:'footstep',time:0,foot:'L'},{name:'footstep',time:.5,foot:'R'}]:[]))
}
// Retard des bras, indépendant de la fréquence d'affichage : 1 − exp(−dt/τ).
// τ reprend, à 60 Hz, la fraction appliquée jusque-là une fois par image
// (.66 en ligne droite, .44 en virage serré), soit 15,4 ms et 28,7 ms.
export function armEase(dt:number,turn:number){
 if(dt<=0)return 1
 const perFrame=.66-.22*Math.min(1,Math.abs(turn))
 return 1-Math.exp(60*dt*Math.log(1-perFrame))
}
/** Part des pistes d'allure dans la pose des bras. Le reste vient de la foulée (stride.ts), qui porte le style
 * du joueur, le virage et la conduite. C'est le mélange que le jeu faisait à 60 images par seconde. */
export const PART_PISTES=.66
const cible=new Quat()
/** Bras d'une image : mélange fixe entre la foulée et la piste, puis retard de `armEase` sur la sortie précédente.
 * `suite` : la sortie précédente date de l'image d'avant. Le résultat ne dépend pas de la cadence d'affichage. */
export function poserBras(sortie:Quat,foulee:Quat,piste:Quat,dt:number,turn:number,suite:boolean){
 cible.slerp(foulee,piste,PART_PISTES)
 return suite?sortie.slerp(sortie,cible,armEase(dt,turn)):sortie.copy(cible)
}
let clips:AnimTrack[]=[]
// Les pistes de rotation sont lues une fois. Le GLB ne contient aucune translation racine.
export function readClips(bytes:ArrayBuffer){
 const data=new DataView(bytes),size=data.getUint32(12,true)
 if(data.getUint32(0,true)!==0x46546c67||bytes.byteLength!==data.getUint32(8,true))throw Error(bi('Clips incomplets','Incomplete animations'))
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,size)))
 const samples=(index:number,n:number)=>{
   const a=doc.accessors[index],v=doc.bufferViews[a.bufferView]
   return new AnimData(n,Array.from(new Float32Array(bytes,28+size+(v.byteOffset??0),n*a.count)))
 }
 const paths:string[][]=[]
 function visit(index:number,path:string[]){
   const node=doc.nodes[index]
   paths[index]=[...path,node.name]
   for(const child of node.children??[])visit(child,paths[index])
 }
 visit(0,[])
 clips=gaits.map((name,i)=>{
   const clip=doc.animations[i]
   if(clip.name!==name)throw Error(bi('Allure manquante ','Missing movement ')+name)
   const curves:AnimCurve[]=[],outputs:AnimData[]=[]
   for(const {target,sampler} of clip.channels){
     const path={entityPath:paths[target.node],component:'graph',propertyPath:['localRotation']}
     curves.push(new AnimCurve([path],0,outputs.length,INTERPOLATION_LINEAR))
     outputs.push(samples(clip.samplers[sampler].output,4))
   }
   return new AnimTrack(name,1,[samples(clip.samplers[0].input,1)],outputs,curves,new AnimEvents(clip.extras.events))
 })
 return clips
}
export function movementGraph(entity:Entity){
 // Le composant est échantillonné explicitement, une fois par pose. Un second
 // passage moteur après la correction des bras annulerait les lancers en touche.
 entity.addComponent('anim',{enabled:false,activate:true})
 const anim=entity.anim!
 anim.loadStateGraph({parameters:{speed:{name:'speed',type:'FLOAT',value:0}},layers:[{
   name:'Base',states:[{name:'START'},{name:'Locomotion',defaultState:true,loop:true,speed:1,
    blendTree:{type:ANIM_BLEND_1D,parameter:'speed',syncAnimations:true,
     children:gaits.map((name,i)=>({name,point:points[i],speed:1}))}}],
   transitions:[{from:'START',to:'Locomotion',time:0}]
 }]})
 const layer=anim.baseLayer!
 for(const clip of clips)layer.assignAnimation('Locomotion.'+clip.name,clip,1,true)
 layer.play('Locomotion')
 const arms=['ArmL','ForearmL','ArmR','ForearmR'].map(name=>entity.findByName(name)!)
 const previous=arms.map(()=>new Quat()),sorties=arms.map(()=>new Quat())
 const chest=entity.findByName('Chest'),corps=corpsDe(entity)
 let pace=0,derniere=-2,appels=0
 return (v:number,phase:number,dt:number,turn:number)=>{
   pace+=(v-pace)*(1-Math.exp(-18*dt))
   anim.setFloat('speed',Math.max(0,Math.min(5.8,pace)))
   for(let i=0;i<4;i++)previous[i].copy(arms[i].getLocalRotation())
   layer.activeStateCurrentTime=phase%1
   layer.update(0,true)
   // La couche corps possède Spine et Chest : la piste du buste lui est
   // remise comme une demande, et l'os reste au repos pendant la phase de jeu.
   if(corps?.actif&&chest){
     corps.demande.buste.copy(chest.getLocalRotation())
     chest.setLocalRotation(Quat.IDENTITY)
   }
   // stride.ts vient d'écrire les bras de la foulée (`previous`), le graphe ceux de la piste.
   const image=corps?.actif?corps.image:appels++
   const suite=image===derniere+1||image===derniere
   derniere=image
   for(let i=0;i<4;i++)arms[i].setLocalRotation(poserBras(sorties[i],previous[i],arms[i].getLocalRotation(),dt,turn,suite))
 }
}
