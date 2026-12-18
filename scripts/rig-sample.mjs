import {GraphNode,Vec3,Mat4} from 'playcanvas'
import { readFileSync } from 'node:fs'

// Lire directement les pivots et la semelle du GLB distribué.
const source=readFileSync(new URL('../public/models/players.glb',import.meta.url))
const len=source.readUInt32LE(12)
const gltf=JSON.parse(source.toString('utf8',20,20+len))
function vertices(node) {
  const primitive=gltf.meshes[node.mesh].primitives[0]
  const data=gltf.accessors[primitive.attributes.POSITION]
  const buffer=gltf.bufferViews[data.bufferView]
  const start=28+len+buffer.byteOffset+(data.byteOffset||0)
  return Array.from({length:data.count},(_,i)=>{
    const k=start+i*(buffer.byteStride??12)
    return new Vec3(source.readFloatLE(k),source.readFloatLE(k+4),source.readFloatLE(k+8))
  })
}
function rig(id,full=false) {
  const objects={}
  const build=node=>{
    const obj=objects[node.name]=new GraphNode(node.name)
    if(node.translation) obj.setLocalPosition(...node.translation)
    if(node.scale) obj.setLocalScale(...node.scale)
    for(const child of node.children??[]) obj.addChild(build(gltf.nodes[child]))
    if(full&&node.mesh!==undefined)obj.points=vertices(node)
    else if(node.name.includes('_Shin')) obj.points=vertices(node).filter(p=>p.y<-.29)
    return obj
  }
  const root='P'+id, get=name=>objects[root+'_'+name]
  const entity=build(gltf.nodes.find(n=>n.name===root))
  const limbs=['L','R'].map(s=>({
    leg:get('Thigh'+s), shin:get('Shin'+s), upper:get('Arm'+s), lower:get('Forearm'+s),
    last:new Mat4(), contact:null
  }))
  return {entity,body:get('Body'),head:get('Head'),hair:get('Hair'),limbs,stride:id*2,run:0,mood(){},objects:Object.values(objects)}
}

export {rig,gltf,source,len}
