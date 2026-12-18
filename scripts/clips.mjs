// Compilation des courbes signées dans locomotion.ts en animations glTF portables.
import { authoredClip } from '../src/locomotion.ts'
import { writeFileSync } from 'node:fs'
const doc={asset:{version:'2.0',generator:'Petit Goal • allures'},scene:0,scenes:[{nodes:[0]}],
 nodes:[],accessors:[],animations:[],bufferViews:[],buffers:[{byteLength:0}]}
const parts=[],bones=new Map()
function bone(path){
 let parent
 for(const name of path){
  if(!bones.has(name)){
   const id=doc.nodes.push({name})-1
   if(parent!==undefined)(doc.nodes[parent].children??=[]).push(id)
   bones.set(name,id)
  }
  parent=bones.get(name)
 }
 return parent
}
function floats(data,n){
 const blob=Buffer.from(new Float32Array(data).buffer)
 const view=doc.bufferViews.push({buffer:0,byteOffset:doc.buffers[0].byteLength,byteLength:blob.length})-1
 doc.buffers[0].byteLength+=blob.length
 parts.push(blob)
 const a={bufferView:view,componentType:5126,type:n===4?'VEC4':'SCALAR',count:data.length/n}
 if(n===1){a.max=[1];a.min=[0]}
 return doc.accessors.push(a)-1
}
const input=floats(authoredClip(0).inputs[0].data,1)
for(let k=0;k<5;k++){
 const clip=authoredClip(k),name=clip.name
 const samplers=clip.outputs.map(out=>({input,output:floats(out.data,4),interpolation:'LINEAR'}))
 const channels=clip.curves.map((line,sampler)=>({sampler,target:{node:bone(line.paths[0].entityPath),path:'rotation'}}))
 doc.animations.push({name,samplers,channels,extras:{events:clip.events}})
}
const text=Buffer.from(JSON.stringify(doc)),n=Math.ceil(text.length/4)*4
const raw=Buffer.concat(parts)
const ints=(...nums)=>Buffer.from(new Uint32Array(nums).buffer)
writeFileSync(new URL('../public/models/anims.glb',import.meta.url),Buffer.concat([
 ints(0x46546c67,2,28+n+raw.length,n,0x4e4f534a),text,Buffer.alloc(n-text.length,32),ints(raw.length,0x004e4942),raw]))
