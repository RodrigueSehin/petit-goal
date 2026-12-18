import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bytes,gltf,sample} from '../scripts/skin-sample.mjs'

const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
function radius(mesh,key){
 const points=mesh.loops[key].map(i=>mesh.point(i))
 return mean(points.map((p,i)=>p.distance(points[(i+points.length/2)%points.length])*.5))
}
test('Patrons cousus • budget hors encre, deux niveaux de détail et poids normalisés',()=>{
 assert.ok(bytes.length-1829320<=1500000)
 for(let id=0;id<8;id++){
  const r=sample(id)
  for(const [part,budget] of Object.entries({Jersey:2500,Shorts:1500,Socks:600})){
   let high
   for(const suffix of ['','Low']){
    const name=part+suffix
    const asset=gltf.meshes.find(m=>m.name==='P'+id+'_'+name)
    const triangles=asset.extras.counts.slice(0,-1).reduce((a,b)=>a+b,0)
    if(!suffix)high=triangles
    assert.ok(triangles<=(suffix?high/2:budget),name)
    const m=r.mesh(name)
    for(let i=0;i<m.weights.length;i+=4)
      assert.equal(m.weights[i]+m.weights[i+1]+m.weights[i+2]+m.weights[i+3],255)
   }
  }
 }
})
test('Aisance au repos • six ouvertures, distance à la cuisse, au bassin et au deltoïde',()=>{
 const r=sample(0),shirt=r.mesh('Jersey'),short=r.mesh('Shorts'),body=r.mesh('Skin')
 const gap=radius(shirt,'ourlet')-radius(short,'taille1')
 const shoulder=mean([6,18].map(i=>shirt.point(shirt.loops.torse9[i]).distance(body.point(body.loops.torse9[i]))))
 assert.equal(shirt.loops.ourlet.length,24)
 assert.equal(shirt.loops.col.length,24)
 assert.ok(gap>=.025&&shoulder<=.015)
 for(const s of ['L','R']){
  const sleeve=radius(shirt,'revers'+s)-radius(body,'bras'+s+'4')
  const thigh=radius(short,'ouverture'+s)-radius(body,'jambe'+s+'4')
  assert.equal(shirt.loops['revers'+s].length,16)
  assert.equal(short.loops['ouverture'+s].length,16)
  assert.ok(sleeve>=.015&&thigh>=.025)
  console.log(s,'écarts en mètres',{sleeve,thigh,gap,shoulder})
 }
})
