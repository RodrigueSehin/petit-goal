// Prépare un trophée 3D pour le jeu : un seul maillage très détaillé (modèle généré, plusieurs millions de
// triangles et textures 4096 px) devient un maillage léger qui garde ses coordonnées de texture et ses
// normales, avec des textures réduites et une compression EXT_meshopt_compression (déjà décodée par le jeu).
// Usage : node scripts/optimize-trophy.mjs <source.glb> <sortie.glb> [triangles=50000] [texture=1024] [plain]
// Avec « plain », le fichier n'est pas compressé (pour Blender, qui ne lit pas toujours meshopt).
import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer'
const sharp=createRequire(import.meta.url)('sharp')
const [source,output,wantTris='50000',wantTex='1024',mode='game']=process.argv.slice(2),plain=mode==='plain'
if(!source||!output){console.error('Usage : node scripts/optimize-trophy.mjs <source.glb> <sortie.glb> [triangles] [texture]');process.exit(1)}
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready])

const file=readFileSync(source),jsonLength=file.readUInt32LE(12)
const gltf=JSON.parse(file.toString('utf8',20,20+jsonLength))
const bin=file.subarray(28+jsonLength)
if(gltf.meshes.length!==1||gltf.meshes[0].primitives.length!==1)throw Error('Un seul maillage à une seule primitive est attendu')
const prim=gltf.meshes[0].primitives[0]
const view=i=>{const a=gltf.accessors[i],v=gltf.bufferViews[a.bufferView];return {a,v,data:bin.subarray((v.byteOffset??0)+(a.byteOffset??0))}}
const floats=(i,n)=>{const {a,data}=view(i);return new Float32Array(data.buffer.slice(data.byteOffset,data.byteOffset+a.count*n*4))}
const position=floats(prim.attributes.POSITION,3),normal=floats(prim.attributes.NORMAL,3),uv=floats(prim.attributes.TEXCOORD_0,2)
const idx=view(prim.indices)
const indices=idx.a.componentType===5125?new Uint32Array(idx.data.buffer.slice(idx.data.byteOffset,idx.data.byteOffset+idx.a.count*4))
  :Uint32Array.from(new Uint16Array(idx.data.buffer.slice(idx.data.byteOffset,idx.data.byteOffset+idx.a.count*2)))
console.log('source :',position.length/3,'sommets,',indices.length/3,'triangles')

// Simplification : la position décide, les coordonnées de texture et les normales gardent leur poids.
const count=position.length/3,attributes=new Float32Array(count*5)
for(let i=0;i<count;i++){attributes.set(uv.subarray(2*i,2*i+2),5*i);attributes.set(normal.subarray(3*i,3*i+3),5*i+2)}
const target=Number(wantTris)*3
// Un maillage déjà assez léger (sortie de Blender) n'est pas simplifié une seconde fois.
let simple=indices,error=0
if(indices.length>target*1.05){[simple,error]=MeshoptSimplifier.simplifyWithAttributes(indices,position,3,attributes,5,[2,2,.6,.6,.6],null,target,.2,['Prune'])}
console.log('simplifié :',simple.length/3,'triangles, erreur relative',error.toFixed(4))

// Sommets réellement utilisés, dans l'ordre d'apparition.
const remap=new Int32Array(count).fill(-1),used=[]
const next=new Uint32Array(simple.length)
for(let i=0;i<simple.length;i++){const v=simple[i];if(remap[v]<0){remap[v]=used.length;used.push(v)}next[i]=remap[v]}
const n=used.length,P=new Float32Array(3*n),N=new Float32Array(3*n),U=new Float32Array(2*n)
used.forEach((v,i)=>{P.set(position.subarray(3*v,3*v+3),3*i);N.set(normal.subarray(3*v,3*v+3),3*i);U.set(uv.subarray(2*v,2*v+2),2*i)})
const wide=n>65535,I=wide?next:Uint16Array.from(next)
console.log('final :',n,'sommets,',next.length/3,'triangles,',wide?'indices 32 bits':'indices 16 bits')

// Textures : même disposition, résolution réduite.
const size=Number(wantTex),images=[]
for(const [i,img] of gltf.images.entries()){
  const v=gltf.bufferViews[img.bufferView],raw=bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength)
  const isNormal=gltf.materials[0].normalTexture?.index===gltf.textures.findIndex(t=>t.source===i)
  images.push(await sharp(raw).resize(size,size,{kernel:'lanczos3'}).jpeg({quality:isNormal?92:86,mozjpeg:true}).toBuffer())
}

// Fichier : un tampon, des flux compressés par meshopt, des images en clair.
const chunks=[],views=[],accessors=[]
let length=0,virtual=0   // virtual : taille des flux une fois décompressés (tampon de secours)
const push=(data)=>{const offset=length,pad=(4-data.byteLength%4)%4;chunks.push(Buffer.from(data.buffer,data.byteOffset,data.byteLength),Buffer.alloc(pad));length+=data.byteLength+pad;return offset}
const stream=(array,stride,mode,target,count)=>{
  const raw=Buffer.from(array.buffer,array.byteOffset,array.byteLength)
  if(plain){const at=push(raw);views.push({buffer:0,byteOffset:at,byteLength:raw.length,byteStride:mode==='INDICES'?undefined:stride,target});return views.length-1}
  const encoded=MeshoptEncoder.encodeGltfBuffer(raw,count,stride,mode)
  // Chaque flux doit se décoder à l'identique.
  const check=Buffer.alloc(raw.length)
  MeshoptDecoder.decodeGltfBuffer(check,count,stride,encoded,mode)
  assert.ok(raw.equals(check),'Différence après décodage du flux '+views.length)
  const at=push(encoded),from=virtual
  virtual+=raw.length+(4-raw.length%4)%4
  views.push({buffer:1,byteOffset:from,byteLength:raw.length,byteStride:mode==='INDICES'?undefined:stride,target,extensions:{EXT_meshopt_compression:{buffer:0,byteOffset:at,byteLength:encoded.length,byteStride:stride,count,mode}}})
  return views.length-1
}
const bounds=(a,k)=>[0,1,2].map(j=>{let m=a[j];for(let i=j;i<a.length;i+=3)m=k?Math.max(m,a[i]):Math.min(m,a[i]);return m})
accessors.push({bufferView:stream(P,12,'ATTRIBUTES',34962,n),componentType:5126,count:n,type:'VEC3',min:bounds(P,0),max:bounds(P,1)})
accessors.push({bufferView:stream(N,12,'ATTRIBUTES',34962,n),componentType:5126,count:n,type:'VEC3'})
accessors.push({bufferView:stream(U,8,'ATTRIBUTES',34962,n),componentType:5126,count:n,type:'VEC2'})
accessors.push({bufferView:stream(I,wide?4:2,'INDICES',34963,next.length),componentType:wide?5125:5123,count:next.length,type:'SCALAR'})
const imageViews=images.map(b=>{const at=push(b);views.push({buffer:0,byteOffset:at,byteLength:b.length});return views.length-1})
const out={asset:{version:'2.0',generator:'scripts/optimize-trophy.mjs'},...(plain?{}:{extensionsUsed:['EXT_meshopt_compression'],extensionsRequired:['EXT_meshopt_compression']}),
  scene:0,scenes:[{nodes:[0]}],nodes:[{name:gltf.nodes[0].name??'trophy',mesh:0,...Object.fromEntries(['matrix','translation','rotation','scale'].filter(k=>gltf.nodes[0][k]).map(k=>[k,gltf.nodes[0][k]]))}],
  meshes:[{name:'trophy',primitives:[{attributes:{POSITION:0,NORMAL:1,TEXCOORD_0:2},indices:3,material:0}]}],
  materials:[{name:'trophy',...(gltf.materials[0].normalTexture?{normalTexture:gltf.materials[0].normalTexture}:{}),pbrMetallicRoughness:gltf.materials[0].pbrMetallicRoughness}],
  textures:gltf.textures,samplers:gltf.samplers,images:gltf.images.map((img,i)=>({name:img.name,mimeType:'image/jpeg',bufferView:imageViews[i]})),
  accessors,bufferViews:views,buffers:plain?[{byteLength:length}]:[{byteLength:length},{byteLength:virtual,extensions:{EXT_meshopt_compression:{fallback:true}}}]}
const json=Buffer.from(JSON.stringify(out)),jpad=(4-json.length%4)%4,body=Buffer.concat(chunks)
const head=Buffer.alloc(12);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(12+8+json.length+jpad+8+body.length,8)
const jh=Buffer.alloc(8);jh.writeUInt32LE(json.length+jpad,0);jh.write('JSON',4)
const bh=Buffer.alloc(8);bh.writeUInt32LE(body.length,0);bh.write('BIN\0',4)
writeFileSync(output,Buffer.concat([head,jh,json,Buffer.alloc(jpad,0x20),bh,body]))
console.log('écrit',output,(12+8+json.length+jpad+8+body.length)/1e6,'Mo (images',images.reduce((s,b)=>s+b.length,0)/1e6,'Mo)')
