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
  for(const [part,budget] of Object.entries({Jersey:2500,Keeper:2500,Shorts:1500,Socks:600})){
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

import {tailoring} from '../src/tailoring.ts'
import {testFit} from '../scripts/fit-probe.mjs'
test('Arêtes du tissu contre peau et short • cinq clips à 60 Hz et 24 matchs à graines fixes',()=>{
 const fit=testFit()
 console.log('Contrôle sur les triangles',fit)
 assert.equal(fit.poses,5*60+24)
 assert.equal(fit.contacts,0)
})
test('Battement des bords du tissu et dépassement sur arrêt net',()=>{
 const r=sample(0),shirt=r.mesh('Jersey'),short=r.mesh('Shorts')
 const motion=tailoring(r.entity,[shirt.morph,short.morph])
 const at=()=>[shirt.point(shirt.loops.ourlet[0]).z,shirt.point(shirt.loops.ourlet[12]).z,
   shirt.point(shirt.loops.reversL[0]).z,short.point(short.loops.ouvertureL[0]).z]
 const rest=at()
 function exercise(speed){
  const rows=[]
  motion({vx:0,vz:0},.2,0,false)
  for(let k=0;k<180;k++){
   const t=k/60
   motion({vx:0,vz:t<2?speed:0},1/60,t*(5+speed*1.47),true)
   r.update()
   rows.push(at().map((v,j)=>v-rest[j]))
  }
  return rows
 }
 const sprint=exercise(5.8),run=exercise(4.35)
 const swing=(rows,j)=>{
  const sequence=rows.slice(45,120).map(row=>row[j])
  return Math.max(...sequence)-Math.min(...sequence)
 }
 const hem=swing(sprint,1),sleeve=swing(run,2),leg=swing(run,3)
 const stop=sprint.slice(120).map(row=>row[0])
 const beyond=Math.max(...stop),settle=(1+stop.findLastIndex(v=>Math.abs(v)>.002))/60
 console.log('Mètres et secondes',{hem,sleeve,leg,beyond,settle})
 assert.ok(hem>=.04&&hem<=.15&&sleeve>=.02&&leg>=.02)
 assert.ok(beyond>=.03&&settle>=.3&&settle<=.6)
 motion({vx:0,vz:0},.8,0,true);r.update()
 assert.deepEqual(at(),rest)
})
