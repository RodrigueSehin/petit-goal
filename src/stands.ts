import {audienceSize} from './cup/atmosphere.ts'
import * as pc from 'playcanvas'
import { localPeople } from './extras.ts'
import type { StadiumId } from './stadiums.ts'
import { makeCostume, type Lod } from './supporterMesh.ts'
import {
  audience, fanSeats, paletteWidth, streetActor, paintSeat, portraitFilter, poseFan, poseState, reaction,
  type CrowdMatch, type Seat, type Pulse
} from './supporters.ts'

// Paramètres propres à chaque instance. Une lecture par sommet des trois
// lignes de l'os dans la texture commune, même pour les cartes du fond.
const vertexGLSL=`
attribute vec3 position;
attribute vec3 normal;
attribute vec2 jointColor;
attribute vec2 stamp;
attribute vec3 person;
uniform mat4 matrix_viewProjection;
uniform vec3 view_position;
uniform highp sampler2D pgStands;
uniform float pgStandsZ;
varying vec3 color;
varying vec3 surface;
varying vec3 toEye;
varying vec3 pigment;
varying vec4 detail;
varying float fade;
vec4 sampleAt(int n){return texelFetch(pgStands,ivec2(n,int(person.x)),0);}
void main(){
  vec3 pos=position;
  int k=3*int(jointColor.x);
  vec4 a=sampleAt(k),b=sampleAt(k+1),c=sampleAt(k+2);
  vec4 face=sampleAt(64),swing=sampleAt(65);
  float f=stamp.y;
  if(f>=10. && f<=13.){
    float mid=mod(f,2.)<.5?.191:.175;
    if(f>=12.)pos.xy+=vec2(face.z,-face.w);
    pos.y=mid+(pos.y-mid)*max(.046,1.-face.x);
  }
  if(f==14.)pos.y+=.016*face.y+.003*swing.y;
  if(f==15.)pos.y=.068+(pos.y-.068)*(.5+1.64*face.y);
  if(f==16.)pos.x+=.008*swing.z;
  if(f==17.)pos.z+=.116*pos.x*sin(pos.x*9.+swing.z*3.);
  vec3 world=vec3(dot(a,vec4(pos,1.)),dot(b,vec4(pos,1.)),dot(c,vec4(pos,1.)));
  world.z+=pgStandsZ;
  toEye=view_position-world;
  surface=normalize(vec3(dot(a.xyz,normal),dot(b.xyz,normal),dot(c.xyz,normal)));
  if(person.z>.5 && f!=18.){
    vec3 side=normalize(vec3(toEye.z,0.,-toEye.x));
    world+=pos.x*(side*length(vec3(a.x,b.x,c.x))-vec3(a.x,b.x,c.x));
    surface=normalize(side*normal.x+normalize(toEye)*normal.z);
  }
  gl_Position=matrix_viewProjection*vec4(world,1.);
  color=stamp.x*sampleAt(48+int(jointColor.y)).rgb;
  pigment=sampleAt(51).rgb;
  detail=vec4(position.xy,f,f==18.?position.z:swing.w);
  fade=person.y;
}`

const fragmentGLSL=`
uniform float pgNight;
uniform vec3 sunVector;
uniform vec3 sunTint;
uniform vec3 mist;
uniform vec2 fogDistance;
varying vec3 color;
varying vec3 surface;
varying vec3 toEye;
varying vec3 pigment;
varying vec4 detail;
varying float fade;
void main(){
  // Fondu complémentaire entre niveaux, dans le tampon opaque.
  float pixel=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if((fade<0. && pixel>=-fade)||(fade>0. && pixel<fade))discard;
  float f=floor(detail.z+.5);
  if(f==18.){
    float r=length(vec2(detail.x/.43,detail.w/.245));
    if(pixel>.62-.62*smoothstep(.1,1.,r)) discard;
    gl_FragColor=vec4(.14,.077,.115,1.);return;
  }
  vec3 paint=color;
  if(f>=2.&&f<=7.){
    vec2 p=detail.xy;
    vec2 q=fract(p*vec2(8.,7.))-.5;
    float motif=0.;
    if(f==2.)motif=step(.71,fract((p.y+abs(p.x)*.55)*9.));
    if(f==3.){
      float d=abs(q.x)+abs(q.y);
      motif=step(.26,d)-step(.39,d)+step(d,.13);
      paint=mix(paint,vec3(1.,.83,.31),step(.42,d)-step(.52,d));
    }
    if(f==4.)motif=step(.75,fract((p.y+.034*cos(36.*p.x))*12.));
    if(f==5.)motif=step(.63,fract((p.y+.022*cos(23.*p.x))*9.));
    if(f==6.)motif=max(step(.42,abs(q.x)),step(.43,abs(q.y)));
    if(f==7.)motif=step(.74,fract((p.x+p.y)*15.))*step(.21,p.y);
    paint=mix(paint,pigment,motif);
  }
  vec3 n=normalize(surface),v=normalize(toEye);
  float facing=abs(dot(n,v));
  float band=dot(n,sunVector);
  float aa=min(.14,.012+fwidth(band)*.38);
  vec3 tint=mix(vec3(.74,.65,.77),vec3(1.01,.968,.947),smoothstep(-.15-aa,-.15+aa,band));
  tint+=vec3(.139,.132,.106)*smoothstep(.55-aa,.55+aa,band);
  vec3 base=paint*tint*mix(vec3(1.),sunTint,.42);
  base+=vec3(.064,.038,.083)*smoothstep(.46,.88,band)*(1.-smoothstep(.13,.53,facing));
  base=mix(base,base*vec3(.75,.78,.98)+vec3(.05,.09,.12)*(1.-facing),pgNight);
  float edge=1.-smoothstep(.158,.342,facing);
  base=mix(base,vec3(.083,.043,.109),edge*.89);
  float fog=smoothstep(fogDistance.x,fogDistance.y,length(toEye));
  gl_FragColor=vec4(mix(base,mist,fog*.85),1.);
}`

type Batch={node:pc.Entity,instance:pc.MeshInstance,buffer:pc.VertexBuffer,slots:Float32Array,count:number,dirty:boolean}

export function standLod(pixels:number):Lod{return pixels>=154?0:pixels>39?1:2}
function costumeBatch(app:pc.Application,parent:pc.Entity,material:pc.Material,format:pc.VertexFormat,p:Seat,lod:Lod):Batch{
  const g=makeCostume(p,lod),mesh=new pc.Mesh(app.graphicsDevice)
  mesh.setPositions(g.xyz);mesh.setNormals(g.normals);mesh.setUvs(0,g.uv);mesh.setUvs(1,g.details)
  mesh.setIndices(g.triangles);mesh.update()
  const slots=new Float32Array(3*3)
  const buffer=new pc.VertexBuffer(app.graphicsDevice,format,3,{usage:pc.BUFFER_DYNAMIC,data:slots.buffer})
  const instance=new pc.MeshInstance(mesh,material)
  instance.setInstancing(buffer)
  const node=new pc.Entity('Gradin '+p.model+' · '+lod)
  parent.addChild(node)
  node.addComponent('render',{meshInstances:[instance],castShadows:false,receiveShadows:false})
  return {node,instance,buffer,slots,count:0,dirty:true}
}

function blocksAction(p:Seat,eye:pc.Vec3,m:CrowdMatch){
  const x=p.x-eye.x,z=p.z-eye.z
  function covers(xx:number,y:number,zz:number){
    const u=xx-eye.x,v=zz-eye.z,t=(x*u+z*v)/(u*u+v*v||1)
    if(t<=0||t>=1)return false
    return eye.y+(y-eye.y)*t<1.66 && (x-t*u)**2+(z-t*v)**2<.47**2
  }
  if(covers(m.ball.x,m.ball.y,m.ball.z))return true
  for(const q of m.players)if(covers(q.x,.18,q.z))return true
  return false
}

// Les portraits se construisent à leur première apparition. En match courant,
// seules les silhouettes visibles alimentent les tampons d'instances.
export function buildStands(app:pc.Application,parent:pc.Entity,venue:StadiumId,small:boolean){
  const root=new pc.Entity('Les tribunes')
  parent.addChild(root)
  const seats=audience(venue,small)
  fanSeats.splice(0,fanSeats.length,...seats.filter(p=>!p.child))
  localPeople(parent).forEach((person,i)=>seats.push(streetActor(person,i,seats)))
  const peopleCount=seats.length,poses=seats.map(()=>poseState()),device=app.graphicsDevice
  const data=new Float32Array(peopleCount*paletteWidth*4)
  for(const p of seats)paintSeat(data,p)
  const palette=new pc.Texture(device,{name:'Poses et pigments du quartier',width:paletteWidth,height:peopleCount,
    format:pc.PIXELFORMAT_RGBA32F,levels:[data],minFilter:pc.FILTER_NEAREST,magFilter:pc.FILTER_NEAREST,mipmaps:false})
  const material=new pc.ShaderMaterial({uniqueName:'Supporters',vertexGLSL,fragmentGLSL,attributes:{
    position:pc.SEMANTIC_POSITION,normal:pc.SEMANTIC_NORMAL,jointColor:pc.SEMANTIC_TEXCOORD0,
    stamp:pc.SEMANTIC_TEXCOORD1,person:pc.SEMANTIC_ATTR12}})
  material.cull=pc.CULLFACE_NONE
  material.setParameter('pgStands',palette)
  const direction=new Float32Array([-.4,.75,.53]),color=new Float32Array([1,.91,.8])
  const haze=new Float32Array(3),range=new Float32Array([29,70])
  material.setParameter('sunVector',direction);material.setParameter('sunTint',color)
  material.setParameter('mist',haze);material.setParameter('fogDistance',range)
  material.update()
  const camera=app.root.findByName('Caméra terrain') as pc.Entity|null
  const sun=app.root.findByName('Fin de journée') as pc.Entity|null
  const format=new pc.VertexFormat(device,[{semantic:pc.SEMANTIC_ATTR12,components:3,type:pc.TYPE_FLOAT32}])
  const batches:Batch[]=[]
  let event:Pulse|undefined,prior=-1,scored=false,last:CrowdMatch|undefined,showChildren=false
  function submit(p:Seat,lod:Lod,fade:number){
    const bucket=p.model*3+lod
    const batch=batches[bucket]??=costumeBatch(app,root,material,format,p,lod)
    const j=3*batch.count++,a=batch.slots
    if(a[j]!==p.id||a[j+1]!==fade||batch.dirty){
      a[j]=p.id;a[j+1]=fade;a[j+2]=Number(lod===2);batch.dirty=true
    }
  }
  function display(){
    if(!camera?.camera||!root.enabled)return
    // Les os sont en coordonnées monde. Suivre le déplacement du quartier
    // pour laisser la voie libre aux autocars pendant l’avant-match.
    const zOffset=parent.getPosition().z
    material.setParameter('pgStandsZ',zOffset)
    const eye=camera.getPosition(),forward=camera.forward,right=camera.right
    const zoom=device.height*.5/Math.tan(camera.camera.fov*Math.PI/360)
    if(sun?.light){
      const key=sun.light.color,up=sun.up
      direction[0]=up.x;direction[1]=up.y;direction[2]=up.z
      color[0]=key.r;color[1]=key.g;color[2]=key.b
    }
    const fog=app.scene.fog
    range[0]=fog.start;range[1]=fog.end
    haze[0]=fog.color.r;haze[1]=fog.color.g;haze[2]=fog.color.b
    for(const b of batches)if(b)b.count=0
    const filter=portraitFilter(),limit=audienceSize(last)
    for(const p of seats){
      if(filter>=0?filter!==p.id:p.id<36&&p.id>=limit)continue
      if(p.child&&(!showChildren||last?.phase==='play'&&!last.retrieval&&blocksAction(p,eye,last)))continue
      const dx=p.x-eye.x,dy=p.y+.92*p.tall-eye.y,dz=p.z+zOffset-eye.z
      const z=forward.x*dx+forward.y*dy+forward.z*dz
      if(z<-.9||Math.abs(right.x*dx+right.y*dy+right.z*dz)>1.65+z*device.width*.5/zoom)continue
      const h=1.91*p.tall*zoom/Math.max(.2,z)
      if(h>=136&&h<=172){
        const q=(h-136)/36
        if(q>0)submit(p,0,-q)
        if(q<1)submit(p,1,q)
      }else if(h>=32&&h<=46){
        const q=(h-32)/14
        if(q>0)submit(p,1,-q)
        if(q<1)submit(p,2,q)
      }else submit(p,standLod(h),0)
    }
    for(const b of batches)if(b){
      b.instance.visible=b.count>0
      if(!b.count)continue
      b.instance.instancingCount=b.count
      if(b.dirty){b.buffer.unlock();b.dirty=false}
    }
  }
  app.on('prerender',display)
  root.once('destroy',()=>{
    app.off('prerender',display)
    for(const b of batches)if(b)b.buffer.destroy()
    palette.destroy();material.destroy()
  })
  function update(time:number,cheering:boolean,m?:CrowdMatch,gallery=false){
    if(m!==last||time<prior){event=undefined;scored=false}
    const dt=prior<0?1/60:time-prior
    const next=reaction(m,cheering&&!scored,time)
    if(next&&(!event||next.cue!==event.cue||time-event.at>.12)&&!(scored&&next.cue==='score'))event=next
    prior=time;last=m;scored=cheering
    showChildren=!!m?.attendants&&!gallery
    const ball=m?.ball
    for(const p of seats){
      let runner=p.child&&showChildren?m!.attendants?.[p.id-36]:undefined
      if(p.child&&!runner)continue
      // Le couloir de sécurité reste dégagé dans l’axe du tireur.
      if(m?.spot&&runner?.phase==="idle"&&Math.abs(runner.z)<1.5)runner={...runner,z:runner.x>0?4.2:-4.2}
      poseFan(data,p,poses[p.id],time,dt,ball?.x??0,ball?.y??.18,ball?.z??0,p.local?undefined:event,runner,!!m?.retrieval?.spare)
    }
    palette.upload()
  }
  return {update,display,root,poses,seats,data}
}
