import {Quat} from 'playcanvas'
import {sample,gltf} from './skin-sample.mjs'
import {crossings} from './intersections.mjs'
import {tailoring} from '../src/tailoring.ts'
import {stridePose} from '../src/stride.ts'
import {authoredClip} from '../src/locomotion.ts'
import {Contact,solePoint} from '../src/sole.ts'
import {Match} from '../src/match.ts'

const speeds=[0,1.35,3.1,4.35,5.8]
const degrees=180/Math.PI
export function testFit(){
 const result={poses:0,contacts:0,first:[]}
 for(let level=0;level<29;level++){
  const id=level<5?0:(level-5)%6
  const r=sample(id),m=r.mesh('Jersey'),s=r.mesh('Shorts'),b=r.mesh('Skin')
  const mesh=r.mesh('Surface')
  const feet=['L','R'].map((s,k)=>{
   const points=[]
   for(let n=0;n<mesh.points.length;n+=3){
    const [x,y,z]=mesh.points.subarray(n,n+3)
    if(y>=.082||(x<0)!==!!k)continue
    const b=4*n/3+1,tip=gltf.nodes[gltf.skins[id].joints[mesh.bones[b]]].name==='Toe'+s
    points.push(solePoint(x,y,z,tip?mesh.weights[b]/255:0,k?-1:1))
   }
   return {lock:new Contact(points),shin:r.get('Shin'+s),foot:r.get('Foot'+s),toe:r.get('Toe'+s)}
  })
  const motion=tailoring(r.entity,[m.morph,s.morph])
  const match=level<5?null:new Match({difficulty:1,control:'team',rule:'three',seed:517+level})
  const p=match?.players[id]??{x:0,z:0,vx:0,vz:speeds[level],id}
  const clip=level<5?authoredClip(level):null
  const duration=match?180+(level-5)*7:60
  for(let i=0;i<duration;i++){
   // Début d'image : le squelette se présente au code de jeu.
   r.corps.reprendre()
   if(match){
    match.update(1/60,match.awaitingKickoff?{x:1,z:0,pass:false,shoot:false,sprint:false,swap:false}:undefined)
    r.entity.setLocalPosition(p.x,0,p.z)
    r.entity.setLocalEulerAngles(0,Math.atan2(p.fx,p.fz)*degrees,0)
   }
   stridePose(r,p,0,i/60,1/60,false,match?undefined:i/60)
   if(clip)for(const curve of clip.curves){
    const bone=r.get(curve.paths[0].entityPath.at(-1))
    const data=clip.outputs[curve.output].data
    const q=new Quat(...data.slice(i*4,i*4+4))
    if(/^(Forearm|Arm)/.test(bone.name))q.slerp(bone.getLocalRotation(),q,.66)
    // La piste du buste est une demande faite à la couche corps.
    if(bone.name==='Chest')r.corps.demande.buste.copy(q)
    else bone.setLocalRotation(q)
   }
   r.apply(1/60,{libre:true})
   motion(p,1/60,r.stride,true)
   for(const f of feet)f.lock.place(f.shin,f.foot,f.toe,p,1/60,true,false,()=>0)
   if(match&&i<duration-1)continue
   r.update()
   const count=n=>gltf.meshes.find(v=>v.name==='P'+id+'_'+n).extras.counts[0]
   const a=crossings(m,count('Jersey'),s,count('Shorts'))
   const c=crossings(m,count('Jersey'),b,b.indices.length/3)
   const d=crossings(s,count('Shorts'),b,b.indices.length/3)
   result.poses++
   result.contacts+=a.length+c.length+d.length
   if((a.length||c.length||d.length)&&result.first.length<50)
    result.first.push([level,i,a.length,c.length,d.length,(a[0]??c[0]??d[0]).i,(a[0]??c[0]??d[0]).j].join('/'))
  }
 }
 return result
}
