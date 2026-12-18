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
