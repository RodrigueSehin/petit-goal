// Côté PlayCanvas du système d'effets : la texture d'atlas, deux
// maillages dynamiques (dessin encré, additif) et leur matériau. Deux
// appels de dessin pour tous les effets du terrain, testés en profondeur :
// un joueur placé devant un effet le cache.
import * as pc from 'playcanvas'
import { WIDTH,HEIGHT,paint } from './atlas.ts'
import { MAX_QUADS,VERTEX,type Batch } from './build.ts'

const vertex=`
attribute vec3 aPosition;
attribute vec2 aUv;
attribute vec4 aColor;
uniform mat4 matrix_viewProjection;
varying vec2 vUv;
varying vec4 vColor;
void main(){
  vUv=aUv;vColor=aColor;
  gl_Position=matrix_viewProjection*vec4(aPosition,1.0);
}`
// Les masques de l'atlas deviennent trois valeurs de la teinte, plus
// l'encre des personnages (ink.ts : vec3(.012,.005,.02) avant gamma).
const fragment=`
uniform sampler2D uAtlas;
uniform vec3 uInk;
uniform float pgNight;
varying vec2 vUv;
varying vec4 vColor;
void main(){
  vec4 m=texture2D(uAtlas,vUv);
  // La nuit, les teintes sombres et neutres (poussière, impacts) remontent
  // vers le clair : sur un sol éteint elles disparaissaient.
  vec3 tint=mix(vColor.rgb,vColor.rgb*.62+vec3(.38,.36,.32),pgNight*.55);
  vec3 base=mix(tint,mix(tint,vec3(1.,.975,.88),.76),m.g);
  base=mix(base,tint*vec3(.55,.44,.64),m.b);
  gl_FragColor=vec4(mix(uInk,base,m.r),m.a*vColor.a);
}`

export function createBatches(app:pc.Application,half:boolean){
  const device=app.graphicsDevice
  const canvas=document.createElement('canvas')
  const scale=half?.5:1
  canvas.width=WIDTH*scale;canvas.height=HEIGHT*scale
  paint(canvas.getContext('2d')!,scale)
  const atlas=new pc.Texture(device,{name:'Atlas des effets',width:canvas.width,height:canvas.height,format:pc.PIXELFORMAT_RGBA8,mipmaps:true,
    minFilter:pc.FILTER_LINEAR_MIPMAP_LINEAR,magFilter:pc.FILTER_LINEAR,addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE})
  atlas.setSource(canvas)
  const format=new pc.VertexFormat(device,[
    {semantic:pc.SEMANTIC_POSITION,components:3,type:pc.TYPE_FLOAT32},
    {semantic:pc.SEMANTIC_TEXCOORD0,components:2,type:pc.TYPE_FLOAT32},
    {semantic:pc.SEMANTIC_COLOR,components:4,type:pc.TYPE_UINT8,normalize:true}
  ])
  const index=new Uint16Array(MAX_QUADS*6)
  for(let q=0;q<MAX_QUADS;q++)index.set([q*4,q*4+1,q*4+2,q*4,q*4+2,q*4+3],q*6)
  const entity=new pc.Entity('Effets')
  const instances:pc.MeshInstance[]=[]
  function layer(name:string,blend:number,bucket:number){
    const vb=new pc.VertexBuffer(device,format,MAX_QUADS*4,{usage:pc.BUFFER_DYNAMIC})
    const ib=new pc.IndexBuffer(device,pc.INDEXFORMAT_UINT16,index.length,pc.BUFFER_STATIC,index.buffer)
    const mesh=new pc.Mesh(device)
    mesh.vertexBuffer=vb;mesh.indexBuffer[0]=ib
    mesh.primitive[0]={type:pc.PRIMITIVE_TRIANGLES,base:0,baseVertex:0,count:0,indexed:true}
    mesh.aabb=new pc.BoundingBox(new pc.Vec3(0,8,0),new pc.Vec3(80,40,80))
    const material=new pc.ShaderMaterial({uniqueName:'pg-effets',vertexGLSL:vertex,fragmentGLSL:fragment,
      attributes:{aPosition:pc.SEMANTIC_POSITION,aUv:pc.SEMANTIC_TEXCOORD0,aColor:pc.SEMANTIC_COLOR}})
    material.name=name
    material.setParameter('uAtlas',atlas)
    material.setParameter('uInk',[.115,.07,.15])
    material.blendType=blend;material.depthWrite=false;material.depthTest=true;material.cull=pc.CULLFACE_NONE
    material.update()
    const instance=new pc.MeshInstance(mesh,material)
    instance.cull=false;instance.pick=false;instance.drawBucket=bucket
    instances.push(instance)
    // Le tampon de sommets sert directement de brouillon : pas de copie.
    const bytes=vb.lock() as ArrayBuffer
    vb.unlock()
    const batch:Batch={bytes,f:new Float32Array(bytes),c:new Uint8Array(bytes),quads:0}
    if(batch.f.length<MAX_QUADS*4*VERTEX)throw Error('Tampon des effets trop court')
    return {batch,flush(){
      instance.visible=shown&&batch.quads>0
      if(!batch.quads)return
      // Envoi partiel : seuls les sommets écrits partent vers la carte graphique.
      vb.lock();vb.unlock(0,batch.quads*4*VERTEX*4)
      mesh.primitive[0].count=batch.quads*6
    }}
  }
  let shown=true
  // Tri des transparents du plus loin au plus près : un lot bas est dessiné en dernier.
  const ink=layer('Effets encrés',pc.BLEND_NORMAL,24),glow=layer('Effets additifs',pc.BLEND_ADDITIVEALPHA,12)
  entity.addComponent('render',{meshInstances:instances,castShadows:false,receiveShadows:false})
  app.root.addChild(entity)
  return {ink,glow,atlas,canvas,set visible(v:boolean){shown=v;if(!v)for(const i of instances)i.visible=false}}
}
