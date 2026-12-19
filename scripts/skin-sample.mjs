// Lecteur de contrôle du binaire diffusé. Même ordre d’os, mêmes matrices
// inverses et quatre poids quantifiés lus dans les tampons du GPU.
import {GraphNode,Mat4,Vec3} from 'playcanvas'
import {readFileSync} from 'node:fs'
import {MeshoptDecoder} from 'meshoptimizer'
import {creerCorps} from '../src/corps/index.ts'
export const bytes=readFileSync(new URL('../public/models/motion.glb',import.meta.url))
const size=bytes.readUInt32LE(12)
export const gltf=JSON.parse(bytes.toString('utf8',20,20+size))
const types={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
await MeshoptDecoder.ready
const loaded=new Map()
export function read(index){
 if(loaded.has(index))return loaded.get(index)
 const a=gltf.accessors[index],view=gltf.bufferViews[a.bufferView],e=view.extensions?.EXT_meshopt_compression
 const offset=28+size+(e??view).byteOffset
 const data=new Uint8Array(view.byteLength)
 if(e)MeshoptDecoder.decodeGltfBuffer(data,e.count,e.byteStride,bytes.subarray(offset,offset+e.byteLength),e.mode,e.filter)
 else data.set(bytes.subarray(offset,offset+view.byteLength))
 const values=new types[a.componentType](data.buffer)
 loaded.set(index,values)
 return values
}

export function sample(id){
 const nodes=new Map(),key='P'+id
 function visit(n){
  const item=gltf.nodes[n],node=new GraphNode(item.name)
  if(item.translation)node.setLocalPosition(...item.translation)
  if(item.scale)node.setLocalScale(...item.scale)
  nodes.set(n,node)
  for(const j of item.children??[])node.addChild(visit(j))
  return node
 }
 const entity=visit(gltf.nodes.findIndex(n=>n.name===key))
 const get=name=>entity.findByName(name)??entity.findByName(key+'_'+name)
 const skin=gltf.skins[id],bind=read(skin.inverseBindMatrices)
 const inv=skin.joints.map((_,i)=>new Mat4().set(bind.subarray(i*16,i*16+16)))
 const matrices=inv.map(()=>new Mat4()),os=skin.joints.map(j=>nodes.get(j))
 // Comme dans le jeu : les poses s'écrivent en phase de jeu (repère de
 // Body), la couche corps les applique, puis les matrices sont lues.
 // `etat` complète le contexte : `libre` pour jouer la piste du buste.
 const corps=creerCorps(entity)
 // Chaque pose échantillonnée est une coupure : les ressorts de la couche partent de leur cible.
 const contexte={id,horloge:0,vitesse:{x:0,z:0},allure:0,phase:0,virage:0,cap:0,regard:null,libre:false,coupure:true}
 const apply=(dt=1/60,etat)=>corps.appliquer(dt,{...contexte,...etat})
 // `apply` peut être appelé avant le tissu, comme dans le jeu. `update`
 // l'appelle si ce n'est pas fait, lit les matrices et rend la main au jeu.
 // `retouche` s'exécute entre la couche corps et la lecture des matrices :
 // un test y tourne un os que la couche laisse au repos (clavicule, bassin).
 const update=(dt,etat,retouche)=>{
  // Comme SkinInstance : les os sont dans un tableau, pas cherchés à chaque image. La couche n'est appliquée que si
  // le personnage est encore en phase de jeu (sinon `appliquer` ne fait rien, mais le contexte serait recopié).
  if(corps.jeu)apply(dt,etat)
  retouche?.()
  for(let i=0;i<matrices.length;i++)matrices[i].mul2(os[i].getWorldTransform(),inv[i])
  corps.reprendre()
 }
 const mesh=part=>{
  const target=gltf.nodes.find(n=>n.name===key+'_'+part),asset=gltf.meshes[target.mesh],p=asset.primitives[0]
  const a=p.attributes,points=read(a.POSITION),indices=read(p.indices),weights=read(a.WEIGHTS_0),bones=read(a.JOINTS_0)
  const morphs=(p.targets??[]).map(t=>read(t.POSITION)),values=new Float32Array(morphs.length)
  const morph={morph:{targets:(asset.extras?.targetNames??[]).map(name=>({name}))},setWeight(i,v){values[i]=v}}
  const pos=new Vec3(),v=new Vec3()
  function point(i,result=new Vec3()){
   pos.set(points[i*3],points[i*3+1],points[i*3+2])
   for(let j=0;j<values.length;j++)if(values[j]){
    const m=morphs[j]
    pos.addScaled(v.set(m[3*i],m[3*i+1],m[3*i+2]),values[j])
   }
   result.set(0,0,0)
   for(let k=4*i;k<4*i+4;k++)if(weights[k]){
    matrices[bones[k]].transformPoint(pos,v)
    result.addScaled(v,weights[k]/255)
   }
   return result
  }
  return {point,points,indices,weights,bones,loops:asset.extras?.loops,morph,values,a}
 }
 update()
 const limbs=['L','R'].map(s=>({leg:get('Thigh'+s),shin:get('Shin'+s),upper:get('Arm'+s),lower:get('Forearm'+s)}))
 return {entity,body:get('Body'),head:get('Head'),limbs,hair:get('Hair'),get,mesh,update,apply,corps,matrices,stride:id*2,run:0}
}
