// Compile the Blender source meshes into one weighted garment/body and two detailed
// head draws per actor. Vertex colours and named expressions survive the conversion.
import {MeshoptEncoder as codec,MeshoptSimplifier as simplify} from 'meshoptimizer'
import {center,inset,eyes,oldEyes} from './orbit.mjs'
import {bouche,formes} from './bouche.mjs'
import {solidify,dye,corrections} from './doublure.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {gltf as src,source,len} from './rig-sample.mjs'
import {squelette} from './squelette.mjs'
await Promise.all([codec.ready,simplify.ready])
const rawModel=process.argv[2]
const ext='EXT_meshopt_compression'
const gltf={asset:{version:'2.0',generator:'Petit Goal • couture'},scene:0,scenes:[{nodes:[]}],
 nodes:[],skins:[],meshes:[],accessors:[],bufferViews:[],materials:src.materials,
 extensionsRequired:[ext],extensionsUsed:[ext],buffers:[{byteLength:0},{byteLength:0,extensions:{[ext]:{fallback:true}}}]}
const add=(list,v)=>list.push(v)-1
const size={VEC2:2,VEC3:3,VEC4:4,SCALAR:1,MAT4:16}
const types={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}
function read(k){
 const a=src.accessors[k],n=size[a.type],Type=types[a.componentType]
 const offset=v=>source.byteOffset+28+len+(src.bufferViews[v].byteOffset||0)
 const arr=new Type(a.count*n)
 if(a.bufferView!==undefined)arr.set(new Type(source.buffer,offset(a.bufferView)+(a.byteOffset||0),arr.length))
 if(a.sparse){
  const {count,indices,values}=a.sparse
  const ids=new types[indices.componentType](source.buffer,offset(indices.bufferView)+(indices.byteOffset||0),count)
  const data=new Type(source.buffer,offset(values.bufferView)+(values.byteOffset||0),count*n)
  ids.forEach((id,i)=>arr.set(data.subarray(i*n,i*n+n),id*n))
 }
 return arr
}
const chunks=[]
function append(bytes){
 const b=gltf.buffers[0],offset=b.byteLength
 chunks.push(bytes)
 b.byteLength+=bytes.length
 if(b.byteLength%4)append(Buffer.alloc(4-b.byteLength%4))
 return offset
}
const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x))
const round=x=>Math.round(8192*x)/8192
const shared=new Map()
function attr(arr,type,normalized=false,mode='ATTRIBUTES',bounds=false){
 const bytes=new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength),count=arr.length/size[type],byteStride=arr.BYTES_PER_ELEMENT*size[type]
 const componentType=+Object.keys(types).find(k=>types[k]===arr.constructor)
 const a={type,componentType,count}
 if(normalized)a.normalized=true
 if(bounds){
  a.min=[Infinity,Infinity,Infinity];a.max=a.min.map(()=>-Infinity)
  for(let i=0;i<arr.length;i++){let c=i%3;a.min[c]=Math.min(a.min[c],arr[i]);a.max[c]=Math.max(a.max[c],arr[i])}
 }
 if(mode==='RAW'||rawModel){
  a.bufferView=add(gltf.bufferViews,{buffer:0,byteLength:bytes.length,byteOffset:append(bytes)})
 }else{
  const key=mode+byteStride+createHash('sha256').update(bytes).digest('hex')
  const found=shared.get(key)
  if(found!==undefined){
   a.bufferView=found
   return add(gltf.accessors,a)
  }
  const encoded=codec.encodeGltfBuffer(bytes,count,byteStride,mode)
  const e={buffer:0,byteOffset:append(encoded),byteLength:encoded.length,byteStride,count,mode}
  const b=gltf.buffers[1]
  a.bufferView=add(gltf.bufferViews,{buffer:1,byteOffset:b.byteLength,byteLength:bytes.length,extensions:{[ext]:e}})
  shared.set(key,a.bufferView)
  b.byteLength+=Math.ceil(bytes.length/4)*4
 }
 return add(gltf.accessors,a)
}
const vec=(a,i)=>a.subarray(i*3,i*3+3)
const sums=(a,b)=>a.map((v,i)=>v+b[i])
const zero=[0,0,0],byName=new Map(src.nodes.map(n=>[n.name,n]))
function shapes(x,y,z,smile,blink,focus){
 const mouth=y<.112&&z>.13
 const brow=y>.246,delta=(a,b,t)=>a.map((v,j)=>v+(b[j]-v)*t)
 // La clé Blink commune aux deux yeux reste dans players.glb ; le modèle de jeu n'a que Blink_L et Blink_R.
 // Focus ne garde que les yeux et les sourcils : la bouche de concentration est la clé Pince (scripts/bouche.mjs).
 const map={Smile:smile,Focus:mouth?zero:focus,Blink_L:x>=0?blink:zero,Blink_R:x<0?blink:zero}
 const moving=smile.some(v=>v!==0)||focus.some(v=>v!==0)
 map.Frown=mouth&&moving?[focus[0],focus[1]-.012*Math.abs(x)/.07,focus[2]]:zero
 map.BrowUp_L=brow&&moving&&x>0?[0,.011,0]:zero
 map.BrowUp_R=brow&&moving&&x<0?[0,.011,0]:zero
 map.BrowDown=brow?focus:zero
 for(const [key,amount,width] of [['Shout',1.48,.91],['Effort',.46,.77],['Surprise',.85,.63]]){
   const d=delta(focus,smile,amount)
   d[0]=(x+d[0])*width-x
   d[2]+=.005*(1-width)
   map[key]=mouth&&moving?d:zero
 }
 return map
}
// Le patron est aussi utilisable dans Python sans dépendance externe.
// La boucle de 32 points est partagée avec la mâchoire sculptée dans players.py.
const jaws=Array.from({length:8},(_,id)=>{
 const name='P'+id+'_',head=byName.get(name+'Head')
 const center=sums(byName.get(name+'Body').translation,head.translation)
 const xyz=read(src.meshes[head.mesh].primitives[0].attributes.POSITION)
 return Array.from({length:32},(_,i)=>sums(center,vec(xyz,64+i)))
})
const patterns=JSON.parse(process.env.PG_COUTURE?readFileSync(process.env.PG_COUTURE):execFileSync('python3',['-B',fileURLToPath(new URL('./patron.py',import.meta.url))],
 {input:JSON.stringify(jaws),maxBuffer:128<<20}))
function normalsAt(points,faces){
 const n=points.map(()=>[0,0,0])
 for(const [i,j,k] of faces){
  const a=points[i],b=points[j].map((v,i)=>v-a[i]),c=points[k].map((v,i)=>v-a[i])
  for(const t of [i,j,k])for(let u=0;u<3;u++){
   const v=(u+1)%3,w=(u+2)%3
   n[t][u]+=b[v]*c[w]-b[w]*c[v]
  }
 }
 return n.map(a=>a.map(x=>Math.round(x/(Math.hypot(...a)||1)*512)/512))
}
// Forme corrective du coude (peau visible sous la manche). En skinning linéaire, l'anneau du coude perd
// cos(θ/2) de son rayon dans le plan du pli : 29 % de sa section à 90°, 39 % à 105°. Le delta ramène chaque
// sommet, à `COUDE.calage` degrés de flexion, là où le mettrait une rotation de θ × (part de l'avant-bras)
// autour du coude, donc sans perte de rayon. src/corps/secondaire.ts règle le poids selon la flexion.
const COUDE={calage:90,noms:['CoudeL','CoudeR']}
function correctifCoude(p,w,pivots){
 for(const [k,s] of ['L','R'].entries()){
  const a=(w['Arm'+s]??0)+(w['ArmTwist'+s]??0)
  const f=(w['Forearm'+s]??0)+(w['ForearmTwist1'+s]??0)+(w['ForearmTwist2'+s]??0)+(w['Hand'+s]??0)
  const total=Object.values(w).reduce((x,y)=>x+y,0)
  if(a<.02*total||f<.02*total||a+f<.95*total)continue
  const u=f/(a+f),e=pivots['Forearm'+s],y=p[1]-e[1],z=p[2]-e[2]
  // Flexion = rotation de −θ autour de X : y' = c·y − s·z, z' = s·y + c·z.
  const tourner=t=>{const c=Math.cos(t),n=Math.sin(t);return [c*y-n*z,n*y+c*z]}
  const t=-COUDE.calage*Math.PI/180,[ly,lz]=tourner(t),[iy,iz]=tourner(t*u)
  // Écart entre la pose voulue et la pose mélangée, ramené dans la pose de repos : (1−u)·I + u·R(θ).
  const dy=iy-((1-u)*y+u*ly),dz=iz-((1-u)*z+u*lz)
  const c=Math.cos(t),n=Math.sin(t),m11=1-u+u*c,m12=-u*n,det=m11*m11+m12*m12
  return [COUDE.noms[k],[0,(m11*dy-m12*dz)/det,(m12*dy+m11*dz)/det]]
 }
 return null
}
function pack(w,bone,joints,weights){
 const keys=Object.keys(w).filter(k=>w[k]>0).sort((a,b)=>w[b]-w[a]).slice(0,4)
 const sum=keys.reduce((x,k)=>x+w[k],0)
 if(!sum||keys.some(k=>bone[k]==null))throw Error(JSON.stringify(w))
 const row=keys.map(k=>Math.round(255*w[k]/sum))
 row[0]+=255-row.reduce((x,y)=>x+y,0)
 for(let i=0;i<4;i++){joints.push(bone[keys[i]]??0);weights.push(row[i]??0)}
}
let triangles=0
for(let id=0;id<8;id++){
 const prefix='P'+id+'_',root=add(gltf.nodes,{name:'P'+id,children:[]})
 gltf.scenes[0].nodes.push(root)
 const joints=[],bind=[],bone={},world={Root:zero},nodes={Root:root}
 // `ancre` est le parent d'avant la 0.10 : la position monde au repos de
 // chaque os existant est la même somme qu'avant, seul le parent change.
 function joint(key,parent,offset=zero,name=key,anchor=parent){
  const [x,y,z]=world[key]=sums(world[anchor],offset)
  // Quand l'ancre et le parent coïncident sur un axe (Pelvis, Drape), la
  // translation garde la valeur source au bit près ; sinon elle est
  // arrondie au micromètre.
  const translation=offset.map((v,i)=>world[anchor][i]===world[parent][i]?v:Math.round((world[key][i]-world[parent][i])*1e6)/1e6)
  const n={name,translation,children:[]}
  const index=add(gltf.nodes,n)
  nodes[key]=index;gltf.nodes[nodes[parent]].children.push(index)
  bone[key]=add(joints,index)
  bind.push(1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1)
  return n
 }
 const delta=k=>byName.get(prefix+k).translation
 let head
 for(const {cle,parent,ancre,decalage,nom} of squelette(delta,prefix)){
  const n=joint(cle,parent,decalage,nom,ancre)
  if(cle==='Head')head=n
 }
 head.scale=byName.get(prefix+'Head').scale
 for(const [x,s] of [[1,'L'],[-1,'R']]){
  joint('Socket'+s,'Head',zero)
  joint('Eye'+s,'Socket'+s,center(x))
  joint('Light'+s,'Socket'+s,center(x))
 }
 const hair=joint('Hair','Head',delta('Hair'),prefix+'Hair')
 // Les poids du patron sont calculés autour de ces pivots : refuser un écart.
 for(const [key,at] of Object.entries(patterns[id].pivots)){
  const here=world[key]??world[key+'L']
  if(here.some((v,i)=>Math.abs(v-at[i])>1e-6))throw Error('Pivot '+key+' '+here+' ≠ patron '+at)
 }
 const skin=add(gltf.skins,{name:'P'+id,skeleton:nodes.Body,joints,inverseBindMatrices:attr(new Float32Array(bind),'MAT4',false,'RAW')})
 const surface=add(gltf.nodes,{name:prefix+'Surface',skin})
 gltf.nodes[root].children.push(surface)
 function skinNode(key){
  const n={name:prefix+key,skin}
  gltf.nodes[root].children.push(add(gltf.nodes,n))
  return n
 }
 function build(target,parts,weighted,pattern){
  const positions=[],normals=[],colors=[],joints=[],weights=[],indices=[],morphs={}
  const seam=new Map(),loops={},coudes={},mouths={}
  if(pattern){
   const {vertices,triangles,hide}=pattern,masked=new Set(Object.values(hide).flat())
   const seen=new Map(),norm=normalsAt(vertices.map(v=>v.p),triangles)
   const index=i=>{
    if(seen.has(i))return seen.get(i)
    const {p,w,c}=vertices[i],j=positions.length/3
    seen.set(i,j);positions.push(...p.map(round));normals.push(...norm[i])
    colors.push(Math.round(255*clamp(c)),0,0,255)
    pack(w,bone,joints,weights)
    const coude=correctifCoude(p,w,world)
    if(coude)(coudes[coude[0]]??=[]).push([j,coude[1]])
    return j
   }
   triangles.forEach((face,i)=>{if(!masked.has(i))indices.push(...face.map(index))})
   for(const [name,row] of Object.entries(pattern.loops))if(row.every(i=>seen.has(i)))loops[name]=row.map(index)
   loops.machoire.forEach((v,i)=>seam.set(64+i,v))
  }
  for(const part of parts){
   const input=src.meshes[byName.get(prefix+part).mesh],raw=input.primitives[0]
   const xyz=read(raw.attributes.POSITION),normal=read(raw.attributes.NORMAL),color=read(raw.attributes.COLOR_0)
   const face=part==='Head',rawIndex=read(raw.indices)
   const obsolete=face?oldEyes(xyz,color,id):null
   const keep=i=>{
    if(face)return !obsolete.has(i)&&i>=64&&(i<288||i>=352)
    if(part.startsWith('Shin'))return i>=728
    if(part.startsWith('Forearm'))return yAt(i)<.846
    return true
   }
   const yAt=i=>world[part][1]+xyz[i*3+1]
   const valid=[]
   for(let i=0;i<rawIndex.length;i+=3){
    const tri=rawIndex.subarray(i,i+3)
    if(tri.every(keep))valid.push(...tri)
   }
   // La coupe du GLB sert de silhouette de secours, les 44 variantes du jeu
   // sont construites au changement d'équipe. Le .blend garde plus de détail.
   const hairProxy=part==='Hair'&&!rawModel
   const original=new Uint32Array(valid),fraction=hairProxy?.068:part==='Hair'?.262:part.startsWith('Shin')?.51:.38
   const idx=face?original:simplify.simplify(original,xyz,3,Math.floor(original.length*fraction/3)*3,hairProxy?.12:.021)[0]
   const base=positions.length/3,used=new Map()
   const deltas=raw.targets?.map(t=>read(t.POSITION)),s=part.slice(-1)
   // Bouches sculptées (scripts/bouche.mjs) : sommets de la bouche, retrouvés à leurs clés Smile et Focus.
   const lipIndex=new Map(),lipPoints=[]
   if(face&&deltas)for(const i of new Set(idx)){
    const [x,y,z]=vec(xyz,i),ds=Array.from(vec(deltas[0],i)),df=Array.from(vec(deltas[2],i))
    if(y<.112&&z>.13&&(ds.some(v=>v!==0)||df.some(v=>v!==0))){lipIndex.set(i,lipPoints.length);lipPoints.push([x,y,z,ds,df])}
   }
   const lips=lipPoints.length?bouche(id,lipPoints):null
   if(lips&&lips.worst>4)throw Error('Bouche '+id+' : tracé non retrouvé ('+lips.worst.toFixed(2)+' mm²)')
   for(const i of idx){
    if(face&&seam.has(i)){indices.push(seam.get(i));continue}
    if(used.has(i)){indices.push(used.get(i));continue}
    const ii=used.size+base
    indices.push(ii);used.set(i,ii)
    let [x,y,depth]=vec(xyz,i)
    // Les sommets 288 à 575 forment la coque d’encre inversée.
    // Caler son creux sur celui de l’orbite évite une barre devant le nez.
    let z=face&&i<576?depth-inset(x,y,depth):depth
    // Coque de la mâchoire (rang 2) : trait à demi-épaisseur du menton à
    // l'angle de la mâchoire, au tiers sur la nuque, et teinté par la
    // carnation au lieu de l'encre, pour ne plus détacher la tête du cou.
    const jawline=face&&i>=352&&i<384
    if(jawline){
     const [sx,sy,sz]=vec(xyz,i-288),k=.3+.2*clamp((depth+.02)/.08)
     x=sx+(x-sx)*k;y=sy+(y-sy)*k;z=sz+(z-sz)*k
    }
    positions.push(...sums(weighted?world[part]:zero,[x,y,z]).map(round))
    normals.push(...(lips&&lipIndex.has(i)?lips.normal(x,y):Array.from(vec(normal,i))).map(v=>Math.round(v*512)/512))
    if(jawline)colors.push(87,0,0,255)
    else colors.push(...Array.from(color.subarray(i*4,i*4+4),v=>Math.round(v/257)))
    if(weighted){
     let b=part,k=0
     if(part.startsWith('Shin')){
      b='Foot'+s;k=clamp((-y-.33)*17)
      if(z>.112&&y<-.39){b='Toe'+s;k=clamp((z-.112)*13);partBone('Foot'+s,b,k);b=null}
     }else if(part.startsWith('Forearm')){
      b='Hand'+s;k=clamp((-y-.205)*24)
     }
     function partBone(a,b,k){
      const v=Math.round(255*k)
      joints.push(bone[a],bone[b],0,0);weights.push(255-v,v,0,0)
     }
     // La main sculptée commence à 88 % de l'avant-bras : sa part hors
     // poignet suit le dernier os de torsion (deux tiers de la pronation).
     if(b)partBone(part.startsWith('Forearm')?'ForearmTwist2'+s:part,b,k)
    }
    if(deltas){
     const values=deltas.map(d=>Array.from(vec(d,i)))
     const row=weighted&&!face?{['Grip'+s]:values[0]}:shapes(x,y,z,...values)
     for(const [key,v] of Object.entries(row)){
      const list=morphs[key]??=[]
      if(v.some(c=>c!==0))list.push([ii,v])
     }
     if(lips&&lipIndex.has(i))for(const key of Object.keys(formes)){
      const v=lips.delta(lipIndex.get(i),key)
      if(v.some(c=>Math.abs(c)>1e-6))(mouths[key]??=[]).push([ii,v])
     }
    }
   }
  }
  if(pattern)eyes(id,(position,n,c,b,keys,alpha=255)=>{
    const j=positions.length/3
    positions.push(...sums(world.Head,position).map(round));normals.push(...n.map(round));colors.push(...c,alpha)
    pack({[b]:1},bone,joints,weights)
    for(const [key,change] of Object.entries(keys??{}))if(change.some(v=>Math.abs(v)>1e-5))(morphs[key]??=[]).push([j,change])
    return j
  },(a,b,c)=>indices.push(a,b,c),loops)
  const attributes={POSITION:attr(new Float32Array(positions),'VEC3',false,'ATTRIBUTES',true),NORMAL:attr(new Float32Array(normals),'VEC3'),COLOR_0:attr(new Uint8Array(colors),'VEC4',true)}
  if(weighted){
   attributes.JOINTS_0=attr(new Uint8Array(joints),'VEC4')
   attributes.WEIGHTS_0=attr(new Uint8Array(weights),'VEC4',true)
  }
  const p={attributes,material:0,indices:attr(new Uint16Array(indices),'SCALAR',false,'TRIANGLES')},m={primitives:[p],name:target.name}
  // Les bouches sculptées et les formes du coude viennent après celles du visage : leurs numéros ne bougent pas.
  if(Object.keys(morphs).length)Object.assign(morphs,mouths,coudes)
  if(Object.keys(morphs).length){
   m.extras={targetNames:Object.keys(morphs)}
   p.targets=Object.values(morphs).map(list=>{
    const d=new Float32Array(positions.length)
    for(const [i,v] of list)d.set(v.map(round),3*i)
    return {POSITION:attr(d,'VEC3',false,'ATTRIBUTES',true)}
   })
  }
  if(pattern)m.extras={...m.extras,loops}
  target.mesh=add(gltf.meshes,m)
  triangles+=indices.length/3
 }
 function outfit(part){
  const {all,loops,panels}=solidify(patterns[id][part],part,normalsAt)
  const position=new Float32Array(all.flatMap(v=>v.p.map(round)))
  const teinte=new Float32Array(all.flatMap(v=>dye(v).slice(0,3).map(c=>c/255)))
  for(const low of [false,true]){
   const target=skinNode(part+(low?'Low':''))
   const positions=[],normals=[],colors=[],joints=[],weights=[],indices=[],uv=[],seen=new Map()
   const index=i=>{
    if(seen.has(i))return seen.get(i)
    const v=all[i],key=positions.length/3
    seen.set(i,key)
    positions.push(...vec(position,i));normals.push(...v.n);colors.push(...dye(v))
    uv.push(v.p[0],v.p[1])
    pack(v.w,bone,joints,weights)
    return key
   }
   const counts=[]
   for(const [k,faces] of panels.entries()){
    if(!faces.length){counts.push(0);continue}
    const raw=new Uint32Array(faces.flat())
    // Le niveau léger garde les frontières de couleur (bord-côte du col, revers, bandes) : simplifié sur la seule
    // position, le blanc du col bavait sur les épaules du maillot léger, visible en gros plan sur téléphone.
    const selected=!low||k===2?raw:simplify.simplifyWithAttributes(raw,position,3,teinte,3,[3,3,3],null,Math.floor(raw.length*.4/3)*3,.045,['LockBorder'])[0]
    counts.push(selected.length/3)
    for(const i of selected)indices.push(index(i))
   }
   const total=counts.slice(0,-1).reduce((a,b)=>a+b)
   if(total>({Jersey:2500,Keeper:2900,Shorts:1500,Socks:600})[part])throw Error(part+' '+total)
   if(!id)console.log(target.name,counts,total)
   const attributes={POSITION:attr(new Float32Array(positions),'VEC3',false,'ATTRIBUTES',true),
    NORMAL:attr(new Float32Array(normals),'VEC3'),COLOR_0:attr(new Uint8Array(colors),'VEC4',true),
    JOINTS_0:attr(new Uint8Array(joints),'VEC4'),WEIGHTS_0:attr(new Uint8Array(weights),'VEC4',true)}
   if(part!=='Socks')attributes.TEXCOORD_0=attr(new Float32Array(uv),'VEC2')
   const p={attributes,material:0,indices:attr(new Uint16Array(indices),'SCALAR',false,'TRIANGLES')}
   const extras={counts}
   const morphs={}
   for(const i of seen.keys())for(const [key,delta] of Object.entries(corrections(part,all[i])))
    (morphs[key]??=[]).push(...delta.map(round))
   if(Object.keys(morphs).length){
    extras.targetNames=Object.keys(morphs)
    p.targets=Object.values(morphs).map(d=>({POSITION:attr(new Float32Array(d),'VEC3',false,'ATTRIBUTES',true)}))
   }
   // Aisance au repos mesurée par couture.py sur le corps entier.
   if(!low&&!id&&patterns[id][part].aisance)extras.aisance=patterns[id][part].aisance
   if(!low)extras.loops=Object.fromEntries(Object.entries(loops).filter(([,row])=>row.every(i=>seen.has(i))).map(([k,row])=>[k,row.map(i=>seen.get(i))]))
   target.mesh=add(gltf.meshes,{primitives:[p],name:target.name,extras})
   triangles+=indices.length/3
  }
 }
 for(const part of ['Jersey','Keeper','Shorts','Socks'])outfit(part)
 build(gltf.nodes[surface],['ShinL','ShinR','ForearmL','ForearmR'],true)
 build(skinNode('Skin'),['Head'],true,patterns[id].Skin);build(hair,['Hair'],false)
}
for(const n of gltf.nodes)if(n.children?.length===0)delete n.children
// Mesures de l'épaule faites par patron.py sur le patron complet, parties
// cachées par le maillot comprises. Relues par tests/squelette.test.mjs.
gltf.extras={mesures:patterns[0].mesures}
if(rawModel){delete gltf.extensionsRequired;delete gltf.extensionsUsed;gltf.buffers.pop()}
const json=Buffer.from(JSON.stringify(gltf))
const jsonLength=Math.ceil(json.length/4)*4
const bin=Buffer.concat(chunks)
const sizeTotal=28+jsonLength+bin.length
const ints=(...values)=>Buffer.from(new Uint32Array(values).buffer)
const bytes=Buffer.concat([ints(0x46546c67,2,sizeTotal,jsonLength,0x4e4f534a),json,Buffer.alloc(jsonLength-json.length,32),ints(bin.length,0x004e4942),bin])
writeFileSync(rawModel||new URL('../public/models/motion.glb',import.meta.url),bytes)
console.log('Skins',gltf.skins.length,'mesh draws',gltf.meshes.length,'triangles',triangles,'bytes',sizeTotal)
