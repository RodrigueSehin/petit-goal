// Captures déterministes des poses du moteur, caméra latérale orthographique.
// node --experimental-strip-types scripts/movement-reel.mjs | ffmpeg -f rawvideo -pixel_format rgb24 -video_size 768x432 -framerate 30 -i - -pix_fmt yuv420p reel.mp4
import {Vec3,Quat,GraphNode} from 'playcanvas'
import {readFileSync} from 'node:fs'
import {readClips} from '../src/locomotion.ts'
import {FootLock} from '../src/grounding.ts'
import {rig,gltf,source,len} from './rig-sample.mjs'
import {stridePose} from '../src/stride.ts'
import {strikePose,displayContact} from '../src/strike.ts'
const w=768,h=432,buf=Buffer.alloc(w*h*3), depth=new Float32Array(w*h)
const r=rig(0,true),sync=!process.argv.includes('--legacy')
const clips=readClips(Uint8Array.from(readFileSync(new URL('../public/models/anims.glb',import.meta.url))).buffer)
const pace=[0,1.35,3.1,4.35,5.8]
let rate=0
const feet=new Map(r.limbs.map(l=>{
  const foot=new GraphNode('Foot')
  l.shin.addChild(foot)
  return [l.shin,{lock:new FootLock(),foot}]
}))
function motion(speed,dt,free){
 rate+=(speed-rate)*(1-Math.exp(-18*dt))
 let k=0
 while(k<3&&rate>pace[k+1])k++
 const mix=(rate-pace[k])/(pace[k+1]-pace[k])
 const tick=4*Math.floor(60*(r.stride/(2*Math.PI)%1+1)%60)
 for(const [i,curve] of clips[k].curves.entries()){
   const name=curve.paths[0].entityPath.at(-1)
   const bone=r.entity.findByName('P0_'+name)
   if(!bone)continue
   const sample=n=>new Quat(...clips[n].outputs[i].data.slice(tick,tick+4))
   const pose=new Quat().slerp(sample(k),sample(k+1),mix)
   bone.setLocalRotation(new Quat().slerp(bone.getLocalRotation(),pose,.66))
 }
 for(const [shin,{lock,foot}] of feet)lock.sample(shin,foot,dt,free&&shin.getPosition().y<=.53)
}
const array=i=>{
 const a=gltf.accessors[i],view=gltf.bufferViews[a.bufferView]
 const Type=a.componentType===5123?Uint16Array:Uint32Array
 return new Type(source.buffer,source.byteOffset+28+len+view.byteOffset+(a.byteOffset||0),a.count*(a.type==='VEC4'?4:1))
}
const layers=r.objects.filter(n=>n.points).map(node=>{
 const p=gltf.meshes[gltf.nodes.find(n=>n.name===node.name).mesh].primitives[0]
 return {node,pts:node.points.map(()=>new Vec3()),colors:array(p.attributes.COLOR_0),tri:array(p.indices)}
})
const p={id:0,x:0,z:0,vx:0,vz:0},o=new Vec3()
function draw(){
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=3*(y*w+x),grid=y>342&&Math.abs((x+p.z*155)%155)<2
   const k=grid?2:y>342?1:0
   buf[i]=[7,19,158][k];buf[i+1]=[42,89,191][k];buf[i+2]=[51,75,144][k]
 }
 depth.fill(-Infinity)
 const ox=p.x,oz=p.z
 function project(v){
   const x=v.x-ox,z=v.z-oz
   v.set(305+155*(z*.955-x*.296),350-155*v.y+22*(x*.955+z*.296),x*.955+z*.296+.14*v.y)
 }
 for(const {node,tri,colors,pts} of layers){
  const m=node.getWorldTransform()
  const offset=feet.get(node)?.lock.correction
  for(let j=0;j<pts.length;j++){
    const v=m.transformPoint(node.points[j],pts[j])
    if(sync&&offset&&node.points[j].y<-.39)v.add(offset)
    project(v)
  }
  for(let j=0;j<tri.length;j+=3){
    const a=pts[tri[j]],b=pts[tri[j+1]],c=pts[tri[j+2]],k=tri[j]*4
    const u=b.x-a.x,v=b.y-a.y,s=c.x-a.x,t=c.y-a.y,D=u*t-v*s
    if(D<.025)continue
    const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))),x1=Math.min(w-1,Math.floor(Math.max(a.x,b.x,c.x)))
    const y0=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y))),y1=Math.min(h-1,Math.floor(Math.max(a.y,b.y,c.y)))
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
     const f=((x-a.x)*t-(y-a.y)*s)/D,g=((y-a.y)*u-(x-a.x)*v)/D
     if(f<0||g<0||f+g>1)continue
     const z=a.z+f*(b.z-a.z)+g*(c.z-a.z),i=y*w+x
     if(z<=depth[i])continue
     depth[i]=z
     for(let k2=0;k2<3;k2++)buf[3*i+k2]=255*(colors[k+k2]/65535)**.45
    }
  }
 }
}
const dt=1/60
for(let j=0;j<600;j++){
 const t=j*dt,turn=Math.PI*Math.max(0,Math.min(1,(t-3.2)*2.5,(4.6-t)*2.5))
 const speed=Math.min(5.8,Math.max(0,Math.min(27*t,40*(2.5-t))))+(t>=3&&t<7?4:0)
 p.vx=speed*Math.sin(turn);p.vz=speed*Math.cos(turn);p.x+=dt*p.vx;p.z+=dt*p.vz
 r.entity.setLocalPosition(p.x,0,p.z);r.entity.setLocalEulerAngles(0,turn*180/Math.PI,0)
 const elapsed=t<8?t-7.25:t-9.1,owns=t>4.8&&elapsed<0
 const b={x:p.x,y:.18,z:p.z+.62+.075*Math.sin(2.3*p.z)+Math.max(0,elapsed)*15,vx:0,vz:15}
 stridePose(r,p,0,t,dt,owns,undefined,owns?b:undefined,2.3*p.z)
 if(sync)motion(speed,dt,elapsed<0||elapsed>.32)
 strikePose(r,0,elapsed>=0?Math.max(0,.32-elapsed):0,t>8&&elapsed<0?Math.max(0,1+elapsed/.55):0,t>=8,speed/5,b,dt,sync)
 if(sync&&elapsed>=0&&elapsed<.1)Object.assign(b,displayContact(r,b,.32-elapsed,dt))
 if(j%2)continue
 draw()
 if(t>4.8){
   o.set(305+148*(b.z-p.z),350-155*.21+6.51*(b.z-p.z),0)
   for(let y=0;y<h;y++)for(let x=Math.max(0,Math.floor(o.x)-33);x<Math.min(w,o.x+34);x++){
     let rad=((x-o.x)**2+(y-o.y)**2)/1089
     if(rad>1)continue
     const col=rad>.93||rad<.091||rad>.53&&Math.cos(5*Math.atan2(y-o.y,x-o.x))>.25?27:238
     buf.fill(col,3*(y*w+x),3*(y*w+x)+3)
   }
 }
 if(!process.stdout.write(Buffer.from(buf)))await new Promise(resolve=>process.stdout.once('drain',resolve))
}
