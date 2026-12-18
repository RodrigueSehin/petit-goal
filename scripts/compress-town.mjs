// Conserver la hiérarchie Blender, les matériaux, les noms et les cibles de forme.
// Décompresser chaque flux pour contrôler l’égalité octet par octet avant écriture.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'

await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const source=readFileSync(new URL('../public/models/neighborhood.glb',import.meta.url))
const ext='EXT_meshopt_compression', jsonLength=source.readUInt32LE(12)
const gltf=JSON.parse(source.toString('utf8',20,20+jsonLength))
const bin=source.subarray(28+jsonLength)
assert.equal(gltf.buffers.length,1)
assert.ok(!gltf.extensionsUsed?.includes(ext))
// Les normales sont arrondies à 1/8192. Positions et cibles de forme intactes.
const normal=new Set()
for(const mesh of gltf.meshes)for(const part of mesh.primitives){
  normal.add(gltf.accessors[part.attributes.NORMAL])
}
const chunks=[]
let size=0
function append(data){
  const offset=size
  const padding=(4-data.byteLength%4)%4
  chunks.push(data,Buffer.alloc(padding))
  size+=data.byteLength+padding
  return offset
}
for(const [i,v] of gltf.bufferViews.entries()){
  const offset=v.byteOffset??0
  const data=Buffer.from(bin.subarray(offset,offset+v.byteLength))
  assert.equal(data.length,v.byteLength)
  const a=gltf.accessors.find(x=>x.bufferView===i)
  if(!a||!v.target){
    // Image du manguier et écarts des morphs déjà stockés en clairsemé.
    v.byteOffset=append(data)
    continue
  }
  const count=a.count,byteStride=v.byteLength/count
  if(normal.has(a)){
    assert.equal(a.componentType,5126)
    assert.equal(byteStride,12)
    const precision=8192
    for(let j=0;j<data.length;j+=4){
      const x=data.readFloatLE(j),value=Math.round(x*precision)/precision
      assert.ok(Math.abs(value-x)<=.5/precision)
      data.writeFloatLE(value,j)
    }
    for(const key of ['min','max'])if(a[key])a[key]=a[key].map(x=>Math.round(x*precision)/precision)
  }
  // INDICES respecte l’ordre exact des sommets au sein de chaque triangle.
  const mode=v.target===34963?'INDICES':'ATTRIBUTES'
  const encoded=MeshoptEncoder.encodeGltfBuffer(data,count,byteStride,mode)
  const check=Buffer.alloc(data.length)
  MeshoptDecoder.decodeGltfBuffer(check,count,byteStride,encoded,mode)
  assert.ok(data.equals(check),'Différence après décodage du flux '+i)
  if(encoded.length>=data.length){v.byteOffset=append(data);continue}
  v.buffer=1
  v.extensions={...v.extensions,[ext]:{
    buffer:0,byteOffset:append(encoded),byteLength:encoded.length,byteStride,count,mode
  }}
}
gltf.extensionsUsed=[...(gltf.extensionsUsed??[]),ext]
gltf.extensionsRequired=[...(gltf.extensionsRequired??[]),ext]
gltf.buffers=[{byteLength:size},{byteLength:bin.length,extensions:{[ext]:{fallback:true}}}]
const text=Buffer.from(JSON.stringify(gltf))
const json=Buffer.concat([text,Buffer.alloc((4-text.length%4)%4,32)])
function words(...values){
  const out=Buffer.alloc(values.length*4)
  values.forEach((v,i)=>out.writeUInt32LE(v,i*4))
  return out
}
const file=Buffer.concat([words(0x46546c67,2,28+json.length+size,json.length,0x4e4f534a),
  json,words(size,0x004e4942),...chunks])
writeFileSync(new URL('../public/models/town.glb',import.meta.url),file)
console.log('Quartier',source.length,'→',file.length,'octets',gltf.nodes.length,'nœuds',gltf.meshes.length,'maillages')
