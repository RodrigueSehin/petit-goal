import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sample} from '../scripts/skin-sample.mjs'
import {neckMotion} from '../src/neck.ts'
test('Nuque et visage partagent les 32 arêtes de la mâchoire après skinning sur 800 poses',()=>{
 let largest=0
 for(let id=0;id<8;id++){
  const r=sample(id),{loops,indices,point}=r.mesh('Skin')
  const neck=neckMotion(r.entity,r.head)
  const jaw=loops.machoire
  assert.equal(jaw.length,32)
  for(const [j,index] of jaw.entries()){
   const next=jaw[(j+1)%32]
   let count=0
   for(let i=0;i<indices.length;i+=3){
    const triangle=indices.subarray(i,i+3)
    if(triangle.includes(index)&&triangle.includes(next))count++
   }
   assert.equal(count,2)
  }
  for(let k=0;k<100;k++){
   const yaw=-70+140*k/99
   r.head.setLocalEulerAngles(9*Math.sin(k*.2),yaw,3*Math.cos(k*.1))
   neck(1/60);r.update()
   for(let j=0;j<jaw.length;j++){
    const a=point(jaw[j]),b=point(loops.menton[j])
    largest=Math.max(largest,a.distance(b))
   }
  }
 }
 assert.ok(largest<.085)
 console.log('800 poses, 0 arête ouverte, longueur maximale des faces menton-mâchoire',largest)
})

import {hairGeometry,hairTargets,locks} from '../src/haircuts.ts'
import {squads,setSquads} from '../src/squads.ts'
test('Coupes • 44 implantations et dégagement des cols au balancement et en rotation',()=>{
 const shapes=new Set(),cuts=new Set()
 let minimum=1,poses=0
 for(const [team,club] of squads.entries())for(const away of [false,true]){
  const opponent=(team+1)%squads.length
  setSquads(away?opponent:team,away?team:opponent)
  for(const [slot,player] of club.players.entries()){
   const id=(away?[3,4,5,7]:[0,1,2,6])[slot],r=sample(id)
   const jersey=r.mesh(id===2||id===5?'Keeper':'Jersey')
   const pivot=r.hair.getLocalPosition()
   const m=hairGeometry(player,pivot),[a,b]=hairTargets(m,pivot)
   const pos=m.positions
   if(!away)shapes.add(pos.slice(0,120).join(','))
   cuts.add(player.hair)
   const weights=[0,0]
   r.hair.render={meshInstances:[{morphInstance:{setWeight(i,v){weights[i]=v}}}]}
   const shake=locks(r.hair,id),turn=neckMotion(r.entity,r.head)
   for(let k=0;k<60;k++){
    const t=k*Math.PI/30
    r.head.setLocalEulerAngles(15*Math.sin(t),68*Math.cos(t),8*Math.sin(2*t))
    turn(1/60);shake(1/60,Math.sin(3*t),Math.cos(2*t));r.update()
    // La silhouette d’encre et le relèvement de 19,6 mm du gabarit le
    // plus grand sont inclus dans la marge d’exclusion verticale.
    const top=Math.max(...jersey.loops.col.map(i=>jersey.point(i).y))+.031
    const d=r.hair.getWorldTransform().data
    for(let i=0;i<pos.length;i+=3){
     const x=pos[i]+a[i]*weights[0]+b[i]*weights[1]
     const y=pos[i+1]+a[i+1]*weights[0]+b[i+1]*weights[1]
     const z=pos[i+2]+a[i+2]*weights[0]+b[i+2]*weights[1]
     const gap=x*d[1]+y*d[5]+z*d[9]+d[13]-top
     minimum=Math.min(minimum,gap)
    }
    poses++
   }
  }
 }
 console.log('Poses et dégagement vertical minimal en mètres',{poses,minimum})
 assert.equal(cuts.size,12)
 assert.equal(shapes.size,44)
 assert.ok(minimum>0)
})
