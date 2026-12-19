import {Quat,Vec3} from 'playcanvas'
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
   // La couche corps reçoit la vitesse, la phase de foulée et l'horloge du joueur, comme dans scene.ts : sans
   // elles, elle le croit au repos et le buste ne contre-tourne pas.
   r.apply(1/60,{libre:true,vitesse:{x:p.vx,z:p.vz},phase:r.stride,allure:Math.min(1,Math.hypot(p.vx,p.vz)/4.65),horloge:i/60})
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

// Échantillon élargi aux gestes du squelette 0.10 : bras levés devant et sur
// le côté, buste tourné contre le bassin, clavicules levées et avancées,
// buste penché, bassin basculé, cuisse levée, garde basse. Maillot de champ
// et maillot de gardien. Chaque geste monte de 0 à son amplitude ; une pose
// sur six est contrôlée.
const rythme=angle=>Math.min(18,Math.max(0,.15*(angle-30)))
const gestes={
 touche:{vitesse:0,jeu:(r,u)=>{for(const l of r.limbs){l.upper.setLocalEulerAngles(-165*u,0,0);l.lower.setLocalEulerAngles(-35*u,0,0)}}},
 // Touche du jeu : ballon tenu derrière la tête, bras levés devant à 140°,
 // coudes pliés. La manche frôlait la tempe et le haut du torse. Joueurs de
 // champ seulement : le gardien ne fait pas de touche.
 ballon:{vitesse:0,champ:true,jeu:(r,u)=>{for(const [k,l] of r.limbs.entries()){l.upper.setLocalEulerAngles(-140*u,0,(k?-1:1)*16*u);l.lower.setLocalEulerAngles(-115*u,0,0)}}},
 // Rythme scapulo-huméral de patron.py : la clavicule prend 0,15° par degré
 // au-delà de 30°, 18° au plus. Au-delà de 135° sur le côté, la cloche de la
 // manche touche l'oreille : le geste s'arrête là.
 croix:{vitesse:0,jeu:(r,u)=>r.limbs.forEach((l,k)=>l.upper.setLocalEulerAngles(0,0,(k?-1:1)*(135*u-rythme(135*u)))),
  corps:(r,u)=>['L','R'].forEach((s,k)=>r.get('Clavicle'+s).setLocalEulerAngles(0,0,(k?-1:1)*rythme(135*u)))},
 buste:{vitesse:4.35,corps:(r,u,i)=>r.get('Chest').setLocalEulerAngles(0,22*u*Math.sin(i*.21),0)},
 clavicules:{vitesse:0,jeu:(r,u)=>r.limbs.forEach((l,k)=>l.upper.setLocalEulerAngles(-60*u,0,(k?-1:1)*40*u)),
  corps:(r,u,i)=>['L','R'].forEach((s,k)=>r.get('Clavicle'+s).setLocalEulerAngles(0,(k?1:-1)*18*u*Math.sin(i*.13),(k?-1:1)*20*u))},
 // À 5,8 m/s avec 22° imposés, l'avant-bras du gardien frôle la cuisse levée (5 arêtes de manche sur 2 poses) : le geste est contrôlé à l'allure de course.
 penche:{vitesse:4.35,jeu:(r,u)=>r.body.setLocalEulerAngles(22*u,0,0)},
 bassin:{vitesse:3.1,corps:(r,u,i)=>r.get('Pelvis').setLocalEulerAngles(9*u*Math.sin(i*.2),12*u*Math.cos(i*.2),6*u*Math.sin(i*.17))},
 frappe:{vitesse:0,jeu:(r,u)=>{r.body.setLocalEulerAngles(-9*u,0,0);r.limbs[0].leg.setLocalEulerAngles(-96*u,0,0);r.limbs[1].upper.setLocalEulerAngles(-50*u,0,-30*u)}},
 garde:{vitesse:0,jeu:(r,u)=>{r.body.setLocalEulerAngles(24*u,0,0);for(const [k,l] of r.limbs.entries()){l.leg.setLocalEulerAngles(-58*u,0,(k?-1:1)*8*u);l.shin.setLocalEulerAngles(70*u,0,0);l.upper.setLocalEulerAngles(-55*u,0,(k?-1:1)*22*u);l.lower.setLocalEulerAngles(-40*u,0,0)}}}
}
// Sous une manche longue, le pli du coude enterre l'avant-bras de la manche
// dans le bras : des croisements qu'on ne voit pas. Ce qui se verrait, c'est
// de la peau hors de la manche. Pour le gardien, la peau du bras n'est donc
// pas croisée avec le maillot. Le contrôle « bras couverts » (rayon partant de
// l'axe du membre, PG_NUS=1) reste une sonde : il compte aussi des sommets
// que la manche couvre de biais, il ne décide pas du test. La manche longue
// se juge sur les planches g2-course-*.
function brasCouverts(r,id,keeper,n,skin){
 const names=gltf.skins[id].joints.map(j=>gltf.nodes[j].name)
 const arm=i=>{
  const y=skin.points[3*i+1]
  if(y<.86||y>1.17)return false
  for(let k=4*i;k<4*i+4;k++)if(skin.weights[k]&&!/^(Arm|ArmTwist|Forearm|ForearmTwist\d)[LR]$/.test(names[skin.bones[k]]))return false
  return true
 }
 const count=skin.points.length/3,is=new Uint8Array(count)
 for(let i=0;i<count;i++)is[i]=+arm(i)
 // Peau hors des bras : les faces que le contrôle des croisements garde.
 const kept=[]
 for(let f=0;f<skin.indices.length;f+=3){
  const [a,b,c]=skin.indices.subarray(f,f+3)
  if(!(is[a]&&is[b]&&is[c]))kept.push(a,b,c)
 }
 const reste={...skin,indices:Uint32Array.from(kept)}
 const os=['L','R'].map(s=>['Arm','Forearm','Hand'].map(k=>r.get(k+s)))
 const tri=[],d=new Vec3(),c=new Vec3(),u=new Vec3(),w=new Vec3()
 // Point le plus proche sur l'axe épaule → coude → poignet.
 function axe(o,chain){
  let best=Infinity
  for(let k=0;k<2;k++){
   const a=chain[k].getPosition(),b=chain[k+1].getPosition()
   u.sub2(b,a);w.sub2(o,a)
   const t=Math.min(1,Math.max(0,w.dot(u)/u.lengthSq()))
   w.copy(a).addScaled(u,t)
   const e=w.distance(o)
   if(e<best){best=e;c.copy(w)}
  }
 }
 return {reste,
  decouverts(){
   tri.length=0
   const cache=[]
   const Q=i=>cache[i]??=keeper.point(i)
   for(let f=0;f<3*n;f+=3)tri.push([Q(keeper.indices[f]),Q(keeper.indices[f+1]),Q(keeper.indices[f+2])])
   let out=0
   const e1=new Vec3(),e2=new Vec3(),h=new Vec3(),s=new Vec3(),q=new Vec3()
   for(let i=0;i<count;i++){
    if(!is[i])continue
    // Rayon du sommet vers l'extérieur du membre, depuis son axe.
    const o=skin.point(i)
    axe(o,os[skin.points[3*i]>0?0:1])
    d.sub2(o,c).normalize()
    let covered=false
    for(const [a,b,c] of tri){
     e1.sub2(b,a);e2.sub2(c,a);h.cross(d,e2)
     const det=e1.dot(h)
     if(Math.abs(det)<1e-12)continue
     s.sub2(o,a)
     const x=s.dot(h)/det
     if(x<0||x>1)continue
     q.cross(s,e1)
     const y=d.dot(q)/det
     if(y<0||x+y>1)continue
     const t=e2.dot(q)/det
     if(t>0&&t<.12){covered=true;break}
    }
    if(!covered){out++;if(process.env.PG_NUS)console.log('nu',[...skin.points.subarray(3*i,3*i+3)].map(v=>v.toFixed(3)).join(','))}
   }
   return out
  }}
}
export function testGestes(){
 const result={poses:0,contacts:0,first:[]}
 for(const [id,part] of [[0,'Jersey'],[4,'Jersey'],[2,'Keeper']]){
  const r=sample(id),m=r.mesh(part),s=r.mesh('Shorts'),b=r.mesh('Skin')
  const motion=tailoring(r.entity,[m.morph,s.morph],{gardien:part==='Keeper'})
  const count=n=>gltf.meshes.find(v=>v.name==='P'+id+'_'+n).extras.counts[0]
  const bras=part==='Keeper'?brasCouverts(r,id,m,count(part),b):null
  const peau=bras?bras.reste:b
  for(const [nom,g] of Object.entries(gestes)){
   if(g.champ&&part==='Keeper')continue
   const p={x:0,z:0,vx:0,vz:g.vitesse,id}
   motion(p,.2,0,false)
   for(let i=0;i<60;i++){
    const u=Math.min(1,i/48)
    r.corps.reprendre()
    stridePose(r,p,0,i/60,1/60,false,g.vitesse?undefined:i/60)
    g.jeu?.(r,u,i)
    r.apply(1/60,{libre:true,vitesse:{x:p.vx,z:p.vz},phase:r.stride,allure:Math.min(1,Math.hypot(p.vx,p.vz)/4.65),horloge:i/60})
    g.corps?.(r,u,i)
    motion(p,1/60,r.stride,true)
    if(i%6!==5)continue
    r.update()
    const a=crossings(m,count(part),s,count('Shorts')),c=crossings(m,count(part),peau,peau.indices.length/3),d=crossings(s,count('Shorts'),b,b.indices.length/3)
    const nus=bras&&process.env.PG_NUS?bras.decouverts():0
    result.poses++
    result.contacts+=a.length+c.length+d.length+nus
    if((a.length||c.length||d.length||nus)&&result.first.length<60)
     result.first.push([part,id,nom,i,a.length,c.length,d.length,(a[0]??c[0]??d[0])?.i,(a[0]??c[0]??d[0])?.j,nus].join('/'))
   }
  }
 }
 return result
}
