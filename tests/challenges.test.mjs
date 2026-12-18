import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { reference } from '../scripts/reference.mjs'
import { rig } from '../scripts/rig-sample.mjs'
import { Vec3 } from 'playcanvas'
import { duelPose } from '../src/duels.ts'
test('la pointe rencontre la balle sur les poses de contact des deux côtés',()=>{
 let count=0
 for(let i=0;i<100;i++){
  const r=rig(i%8),sign=i%2?-1:1,slide=i%4<2
  const p={x:0,z:0,kick:.2,lunge:.11,slide:slide?.81:0,tackleFoot:sign}
  const target=new Vec3(sign*(.04+(i%11)*.019),.2115,.74+.38*i/99)
  duelPose(r,p,target)
  const shin=r.limbs[sign===1?0:1].shin
  const d=Math.min(...shin.points.map(v=>shin.getWorldTransform().transformPoint(v).distance(target)))
  if(d<.2115)count++
 }
 assert.ok(count>=90,'Contacts '+count+'/100')
})
test('Biyem-Assi, 24 matchs complets sans commande de tacle, mêmes scores et mêmes événements au même pas',()=>{
 const references=JSON.parse(readFileSync(new URL('fixtures/no-lunges-080.json',import.meta.url)))
 assert.equal(references.length,24)
 for(const item of references)assert.deepEqual(reference(item.seed,true),item)
})
