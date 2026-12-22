import * as pc from 'playcanvas'
import type {Match} from './match.ts'
import {makeRng} from './vfx/rng.ts'

type Shower={start:number,duration:number,slope:number}

// Une seule décision pour tout le match. La graine commune ne consomme
// aucun tirage de la simulation et permet de rejoindre la partie en cours.
export function rainWindow(seed:number,weather?:'dry'|'rain',season?:'dry'|'wet'):Shower|null{
  const rng=makeRng(seed^0x73af9621)
  if(weather==='dry')return null
  // Pluie choisie : elle tombe dès le coup d'envoi et jusqu'à la fin.
  if(weather==='rain')return {start:0,duration:1e6,slope:rng.sign()*rng.range(.085,.149)}
  const chance=season==='wet'?.7:season==='dry'?.08:.35
  if(rng.next()>=chance)return null
  return {
    start:rng.next()<.2?rng.range(10,36):rng.range(60,100),
    duration:rng.range(15,29),
    slope:rng.sign()*rng.range(.085,.149)
  }
}

export function rainAmount(m:Match,shower:Shower|null){
  if(!shower||m.training||m.phase!=='play'||m.shootout||m.penaltyActive||m.spot||m.series.intro)return 0
  const end=shower.start+shower.duration
  const t=Math.max(0,Math.min(1,(m.time-shower.start)/3.5,(end-m.time)/4))
  return t*t*(3-2*t)
}

// Un ruban par goutte, dans le repère du terrain. La caméra ne déplace
// pas la pluie. Seule l'épaisseur apparente est stabilisée à la projection.
const vertex=`
attribute vec3 aDrop;
attribute vec2 aCorner;
uniform mat4 matrix_viewProjection;
uniform vec4 pgShower;
varying vec2 vCorner;
varying float vAlpha;
void main(){
  float k=fract(aDrop.x*7.37+aDrop.z*5.43);
  float cycle=aDrop.y+pgShower.x*(.34+.21*k);
  float phase=fract(cycle);
  vec2 pos=(fract(aDrop.xz+floor(cycle)*vec2(.317,.413))-.5)*vec2(56.,36.);
  float y=14.*(1.-phase)+aCorner.y*(.155+.145*k);
  vec3 p=vec3(pos.x-y*pgShower.z,y,pos.y+y*.037);
  vec4 clip=matrix_viewProjection*vec4(p,1.);
  float depth=smoothstep(4.,9.,clip.w)*(1.-smoothstep(28.,45.,clip.w));
  float life=smoothstep(0.,.04,phase)*(1.-smoothstep(.987,1.,phase));
  vCorner=aCorner;
  vAlpha=pgShower.y*depth*life*(.19+.22*k);
  clip.x+=aCorner.x*clip.w*pgShower.w*(1.-.45*aCorner.y);
  gl_Position=clip;
}`
const fragment=`
uniform float pgNight;
varying vec2 vCorner;
varying float vAlpha;
void main(){
  float taper=(1.-abs(vCorner.x))*smoothstep(0.,.12,vCorner.y)*(1.-smoothstep(.14,1.,vCorner.y));
  vec3 tint=mix(vec3(.87,.95,1.),vec3(.63,.79,.95),pgNight);
  gl_FragColor=vec4(tint,vAlpha*taper);
}`

const count=840
export function createRain(app:pc.Application,cam:pc.Entity){
  // Géométrie fixe. Une seule passe transparente sans texture ni ombre.
  const device=app.graphicsDevice,rng=makeRng(3915)
  const centers=new Float32Array(count*12),uv=new Float32Array(count*8),indices=new Uint16Array(count*6)
  for(let i=0;i<count;i++){
    const x=rng.next(),y=rng.next(),z=rng.next(),base=i*4
    for(let j=i*12;j<i*12+12;j+=3){centers[j]=x;centers[j+1]=y;centers[j+2]=z}
    uv.set([-1,0,1,0,1,1,-1,1],i*8)
    indices.set([base,base+1,base+2,base,base+2,base+3],i*6)
  }
  const mesh=new pc.Mesh(device)
  mesh.setPositions(centers);mesh.setUvs(0,uv);mesh.setIndices(indices);mesh.update()
  mesh.aabb=new pc.BoundingBox(new pc.Vec3(0,7,0),new pc.Vec3(31,8,19))
  const material=new pc.ShaderMaterial({uniqueName:'pg-pluie',vertexGLSL:vertex,fragmentGLSL:fragment,
    attributes:{aDrop:pc.SEMANTIC_POSITION,aCorner:pc.SEMANTIC_TEXCOORD0}})
  const state=new Float32Array(4)
  material.setParameter('pgShower',state)
  material.blendType=pc.BLEND_NORMAL;material.depthTest=true;material.depthWrite=false;material.cull=pc.CULLFACE_NONE
  material.update()
  const instance=new pc.MeshInstance(mesh,material)
  instance.visible=false;instance.pick=false;instance.drawBucket=26
  const node=new pc.Entity('Pluie fine')
  node.addComponent('render',{meshInstances:[instance],castShadows:false,receiveShadows:false})
  app.root.addChild(node)

  let previous:number|undefined,shower:Shower|null=null,last=-1,clock=0
  function hide(){instance.visible=false}
  function update(m:Match,seed:number,reduced=false,light=false,dt?:number){
    if(previous!==seed){previous=seed;shower=rainWindow(seed,m.options.weather,m.options.season);last=-1}
    const amount=rainAmount(m,shower)
    if(!amount||!shower||!cam.enabled){hide();last=-1;return 0}
    // Seule la chute est interpolée entre deux instantanés réseau ou lors
    // d'une touche. Le début et la fin suivent toujours le chrono partagé.
    if(dt===undefined||last<0||m.time<last||m.time-last>.25)clock=m.time
    else clock+=Math.min(.1,Math.max(0,dt))
    last=m.time
    state[0]=clock
    state[1]=amount*(reduced?.45:1)
    state[2]=shower.slope
    state[3]=2.1/Math.max(1,device.width)
    mesh.primitive[0].count=6*(reduced?120:light?360:count)
    instance.visible=true
    return amount
  }
  return {update,hide}
}
