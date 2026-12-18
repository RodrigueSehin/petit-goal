import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {MeshoptDecoder} from 'meshoptimizer'
import {readClips} from '../src/locomotion.ts'
import {Spring} from '../src/fabric.ts'
import {shots} from '../scripts/strike-sample.mjs'

const model=name=>new URL('../public/models/'+name+'.glb',import.meta.url)
const file=readFileSync(model('motion')),len=file.readUInt32LE(12)
const doc=JSON.parse(file.toString('utf8',20,20+len))
const clips=readClips(Uint8Array.from(readFileSync(model('anims'))).buffer)
test('3 fichiers pour le match, huit squelettes et cinq allures complètes',()=>{
 assert.ok(['motion','anims','town'].reduce((n,id)=>n+statSync(model(id)).size,0)<4900000)
 assert.equal(doc.skins.length,8)
 assert.equal(doc.meshes.length,8*11)
 for(let id=0;id<8;id++)for(const piece of ['Surface','Skin','Hair','Jersey','Keeper','KeeperLow','Shorts','Socks','JerseyLow','ShortsLow','SocksLow']){
  assert.ok(doc.meshes.some(m=>m.name==='P'+id+'_'+piece))
 }
 assert.deepEqual(clips.map(c=>c.name),['Idle','Walk','Jog','Run','Sprint'])
 for(const skin of doc.skins){
   const names=skin.joints.map(k=>doc.nodes[k].name)
   for(const clip of clips){
     assert.equal(clip.events.length,clip.name==='Idle'?0:2)
     for(const [i,c] of clip.curves.entries()){
       const path=c.paths[0].entityPath
       assert.ok(names.includes(path.at(-1)))
       const q=clip.outputs[i].data
       for(let f=4;f<q.length;f+=4){
         const dot=q.slice(f,f+4).reduce((sum,n,k)=>sum+n*q[f-4+k],0)
         assert.ok(Math.abs(dot)>Math.cos(10*Math.PI/180))
       }
     }
   }
 }
})
test('poids du corps normalisés, quatre influences maximum après décodage',async()=>{
 await MeshoptDecoder.ready
 for(const m of doc.meshes){
   const idx=m.primitives[0].attributes.WEIGHTS_0
   if(idx==null)continue
   const a=doc.accessors[idx]
   assert.equal(a.type,'VEC4')
   const ext=doc.bufferViews[a.bufferView].extensions.EXT_meshopt_compression
   const start=28+len+ext.byteOffset,out=new Uint8Array(a.count*4)
   MeshoptDecoder.decodeGltfBuffer(out,a.count,4,file.subarray(start,start+ext.byteLength),ext.mode)
   for(let i=0;i<out.length;i+=4)assert.equal(out[i]+out[i+1]+out[i+2]+out[i+3],255)
 }
})
test('les ourlets amortissent une impulsion avec la même réponse à 30 et 120 Hz',()=>{
 function curve(rate){
   const s=new Spring(.05)
   for(let i=0;i<rate;i++)s.follow(i<rate/2?15:0,1/rate)
   return s.x
 }
 assert.ok(Math.abs(curve(30)-curve(120))<.0001&&curve(60)<.01)
})
for(const rate of [30,60,120])test('90 frappes à '+rate+' Hz, contact sur la première image affichée',()=>{
 const list=shots(rate,true)
 assert.equal(list.length,90)
 assert.ok(list.filter(v=>v.gap<.18).length>=86)
})
