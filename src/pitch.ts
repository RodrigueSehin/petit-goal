import * as pc from 'playcanvas'

// Toutes les textures sont dessinées localement. Même graine à chaque match.
function painter(w: number, h = w) {
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  return c.getContext('2d')!
}
function texture(app: pc.Application, ctx:CanvasRenderingContext2D) {
  const {width,height}=ctx.canvas
  const t=new pc.Texture(app.graphicsDevice,{width,height,format:pc.PIXELFORMAT_SRGBA8,mipmaps:true,anisotropy:4})
  t.setSource(ctx.canvas)
  return t
}
function paintField(){
  const c=painter(2048,1536)
  let seed=98
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  c.fillStyle='#cc8048';c.fillRect(0,0,2048,1536)
  // Différentes échelles de grain pour la latérite et les marques d'usure.
  for(const n of [12,32,96,256,700,2048]){
    const q=painter(n,Math.floor(n*.75))
    const data=q.createImageData(q.canvas.width,q.canvas.height)
    for(let i=0;i<data.data.length;i+=4){
      const light=rand()
      data.data[i]=light>.5?255:86;data.data[i+1]=light>.5?214:48;data.data[i+2]=light>.5?135:24
      data.data[i+3]=Math.abs(light-.5)*(n===2048?140:56)
    }
    q.putImageData(data,0,0)
    c.drawImage(q.canvas,0,0,2048,1536)
  }
  c.translate(1024,768);c.scale(48,48)
  // Bordures irrégulières, herbes éparses sur le sol tassé.
  for(let i=0;i<50000;i++){
    const x=rand()*41-20.5,z=rand()*30-15
    const edge=Math.max(Math.abs(x)-14,Math.abs(z)-8)
    const d=rand()
    if(edge>0.98+Math.sin(x*1.5+z*2)*.31 && d<.76){
      c.fillStyle=['#768e3870','#788d3b7a','#a8a44260','#38663864','#b0ae4844'][i%5]
      c.beginPath();c.ellipse(x,z,.08+.36*rand(),.05+.18*rand(),rand()*3,0,Math.PI*2);c.fill()
    } else if (i%3===0) {
      c.fillStyle=d<.55?'#7d3b232f':'#ffeabb4d'
      c.beginPath();c.ellipse(x,z,.02+.075*rand(),.009+rand()*.02,rand()*3,0,Math.PI*2);c.fill()
    }
  }
  for(let j=0;j<4000;j++){
    const x=rand()*35-17.5,z=rand()*21.8-10.9
    if(Math.max(Math.abs(x)-14,Math.abs(z)-8)<.66+rand()*.56)continue
    c.lineWidth=.018
    c.strokeStyle=['#cacf64','#557734','#91b03c','#81a842'][j%4]
    c.beginPath()
    for(let k=0;k<6;k++){
      c.moveTo(x,z)
      c.lineTo(x+rand()*.23-.08,z+rand()*.21-.10)
    }
    c.stroke()
  }
  c.lineWidth=.082;c.strokeStyle='#fff0ccde'
  c.strokeRect(-14,-8,28,16); c.beginPath();c.moveTo(0,-8);c.lineTo(0,8);c.stroke()
  for (const [x,r] of [[0,2.5],[0,.1],[10.7,.07],[-10.7,.07]]){
    c.beginPath();c.arc(x,0,r,0,Math.PI*2);c.stroke()
  }
  for(const sign of [-1,1]){
    c.strokeRect(sign*14,-3.7,-sign*3.3,7.4)
    c.beginPath();c.arc(sign*10.7,0,1.42,sign<0?-Math.PI/2:Math.PI/2,sign<0?Math.PI/2:Math.PI*1.5);c.stroke()
    for (const z of [-8,8]) {
      const a=Math.atan2(-z/8,-sign)
      c.beginPath();c.arc(sign*14,z,.55,a-Math.PI/4,a+Math.PI/4);c.stroke()
    }
  }
  for(let i=0;i<12000;i++){
    c.fillStyle='#ba663f63';c.fillRect(rand()*29-14.5,rand()*17-8.5,rand()*.04,.02)
  }
  // Lumière filtrée par la canopée sur la touche.
  for(let j=0;j<190;j++){
    const x=rand()*34-17,z=(j%2?-1:1)*(6.9+rand()*4.5)
    const gradient=c.createRadialGradient(x,z,0,x,z,1.3)
    gradient.addColorStop(0,'#38234718');gradient.addColorStop(1,'#38234700')
    c.fillStyle=gradient;c.fillRect(x-1.3,z-1.3,2.6,2.6)
    for(let i=0;i<16;i++){
      c.fillStyle=rand()>.63?'#ffea951d':'#331e3e11';c.beginPath()
      c.ellipse(x+rand()*2-1,z+rand()*2-1,rand()*.29+.04,.08+rand()*.06,rand()*.9,0,Math.PI*2);c.fill()
    }
  }
  return c
}
// Les sommets d'un icosaèdre définissent les douze panneaux noirs du ballon.
function ballPaint(){
  const c=painter(512,256), im=c.createImageData(512,256), tau=2*Math.PI
  const verts=[[0,1,0],[0,-1,0]]
  for (let i=0;i<10;i++) verts.push([.894427*Math.cos(tau*i/10),i%2?.447214:-.447214,.894427*Math.sin(tau*i/10)])
  for(let j=0;j<256;j++)for(let i=0;i<512;i++){
    const a=tau*i/512,b=Math.PI*j/256,x=Math.cos(a)*Math.sin(b),y=Math.cos(b),z=Math.sin(a)*Math.sin(b)
    const dots=verts.map(v=>v[0]*x+v[1]*y+v[2]*z).sort((a,b)=>b-a)
    const black=dots[0]-dots[1]>.196, seam=dots[1]-dots[2]<.013
    im.data.set(black?[24,31,47,255]:seam?[166,158,133,255]:[255,253,231,255],4*(j*512+i))
  }
  c.putImageData(im,0,0)
  return c
}
export function makePitch(app:pc.Application) {
  const mat=(hex:string,map?:CanvasRenderingContext2D,flat=false)=>{
    const m=new pc.StandardMaterial()
    m.diffuse.fromString(hex)
    if(map)m.diffuseMap=texture(app,map)
    m.useLighting=!flat;m.gloss=.08;m.update()
    return m
  }
  function obj(kind:'plane'|'box'|'sphere'|'cylinder',m:pc.StandardMaterial,x:number,y:number,z:number,w:number,h:number,d:number,cast=false){
    const e=new pc.Entity(kind)
    e.addComponent('render',{type:kind,castShadows:cast,material:m})
    app.root.addChild(e);e.setPosition(x,y,z);e.setLocalScale(w,h,d)
    return e
  }
  obj('plane',mat('#b57748'),0,-.024,-15,125,1,100)
  obj('plane',mat('#ffffff',paintField()),0,0,0,2048/48,1,1536/48)
  // Fond peint fixé au-delà des immeubles, sans brume additionnelle.
  const air=painter(2048,640)
  const grad=air.createLinearGradient(0,0,0,640)
  grad.addColorStop(0,'#489edd');grad.addColorStop(.44,'#86cde0');grad.addColorStop(.72,'#ffe5b4');grad.addColorStop(1,'#ffaf7a')
  air.fillStyle=grad;air.fillRect(0,0,2048,640)
  for(let i=0;i<28;i++){
    const x=(i*819.3)%2048,y=136+(i*61)%251
    for(let j=0;j<36;j++){
      air.beginPath()
      air.fillStyle=j<15?'#ffe0bc40':'#fffbdd4a'
      air.ellipse(x+Math.sin(j*92+i)*97,y-(j<15?0:18)-Math.cos(j*1.62+i)*12,35+26*Math.sin(j*7.1+i),8+(j*6.3)%21,0,0,Math.PI*2)
      air.fill()
    }
  }
  const sky=mat('#000000',undefined,true)
  sky.emissiveMap=texture(app,air);sky.emissive.set(1,1,1);sky.useFog=false;sky.cull=pc.CULLFACE_NONE;sky.update()
  obj('plane',sky,0,12,-51,166,1,52).setLocalEulerAngles(90,0,0)
  for(const side of [-1,1])obj('plane',sky,side*49,12,0,140,1,52).setLocalEulerAngles(90,90,0)
  const net=painter(512,256)
  net.strokeStyle='#fff2d2da';net.lineWidth=2.25
  for(let i=0;i<=24;i++){
    net.beginPath();net.moveTo(i*512/24,0);net.lineTo(i*512/24,256);net.stroke()
    net.beginPath();net.moveTo(0,i*256/10);net.lineTo(512,i*256/10);net.stroke()
  }
  const mesh=mat('#fffde9',net)
  mesh.opacityMap=mesh.diffuseMap;mesh.opacityMapChannel='a';mesh.depthWrite=false
  mesh.blendType=pc.BLEND_NORMAL;mesh.cull=pc.CULLFACE_NONE;mesh.update()
  const bar=mat('#fff7df'), bands=mat('#18664e')
  const frames=new pc.Entity('Cages')
  app.root.addChild(frames)
  const assemble=(...args:Parameters<typeof obj>)=>{
    const e=obj(...args);e.reparent(frames);return e
  }
  const backs=new Map<number,(y:number,z:number,amp:number)=>void>()
  for(const s of [-1,1]){
    for (const z of [-1.8,1.8]){
      assemble('cylinder',bar,s*14,.735,z,.104,1.47,.104,true)
      assemble('cylinder',bar,s*15,.72,z,.047,1.43,.047)
      for(const h of [.16,1.22])assemble('cylinder',bands,s*14,h,z,.107,.16,.107)
      assemble('plane',mesh,s*14.5,.72,z,1,1,1.44).setLocalEulerAngles(90,0,0)
    }
    assemble('cylinder',bar,s*14,1.46,0,.105,3.7,.105,true).setLocalEulerAngles(90,0,0)
    const cloth=new pc.Mesh(app.graphicsDevice)
    const points:number[]=[],uv:number[]=[],indices:number[]=[],normals:number[]=[]
    for(let j=0;j<=16;j++)for(let i=0;i<=36;i++){
      points.push(s*15,1.45*j/16,3.6*(i/36-.5))
      uv.push(i/36,j/16);normals.push(-s,0,0)
      const p=j*37+i
      if(i*j)indices.push(p-38,p-37,p,p-38,p,p-1)
    }
    cloth.setPositions(points);cloth.setUvs(0,uv);cloth.setNormals(normals);cloth.setIndices(indices);cloth.update()
    const back=new pc.Entity('Filet')
    back.addComponent('render',{meshInstances:[new pc.MeshInstance(cloth,mesh)],castShadows:false})
    frames.addChild(back)
    backs.set(s,(y,z,amp)=>{
      for(let i=0;i<points.length;i+=3){
        const yy=points[i+1],zz=points[i+2]
        const pin=Math.min(1,yy*7,(1.45-yy)*7,(1.8-Math.abs(zz))*5)
        const distance=(yy-y)**2+(zz-z)**2
        points[i]=s*(15+pin*amp*Math.exp(-distance*1.8))
      }
      cloth.setPositions(points);cloth.update()
    })
    assemble('plane',mesh,s*14.5,1.45,0,3.6,1,1).setLocalEulerAngles(0,90,0)
  }
  let last=0,impactY=0,impactZ=0
  function netMotion(w:number,h:number,t:number,side:number,y:number,z:number){
    const sy=h/1.45,sz=w/1.8
    frames.setLocalScale(1,sy,sz)
    if(last && (t<=0||t>1.4||side!==last)){
      backs.get(last)!(0,0,0);last=0
    }
    if(t<=0||t>1.4)return 0
    if(!last){last=side;impactY=Math.max(.2,y)/sy;impactZ=z/sz}
    const x=Math.max(0,t-.065)
    const wave=Math.sin(x*18)*Math.exp(-x*4.95)*.89*(1-Math.max(0,x-1)*3)
    backs.get(side)!(impactY,impactZ,wave)
    return wave
  }
  const ball=obj('sphere',mat('#ffffff',ballPaint()),0,.2,0,.423,.423,.423,true)
  const disk=painter(128)
  const g=disk.createRadialGradient(64,64,5,64,64,64)
  g.addColorStop(0,'#311736ae');g.addColorStop(1,'#31173600')
  disk.fillStyle=g;disk.fillRect(0,0,128,128)
  const blur=mat('#301932',disk,true)
  blur.opacityMap=blur.diffuseMap;blur.opacityMapChannel='a';blur.blendType=pc.BLEND_NORMAL;blur.depthWrite=false;blur.update()
  const shadows=Array.from({length:7},(_,i)=>obj('plane',blur,0,.014,0,i===6?.62:1.32,1,i===6?.55:.83))
  const circle=painter(256)
  for (const [size,col] of [[20,'#413021'],[11,'#ffed45']] as const){
    circle.lineWidth=size;circle.strokeStyle=col
    circle.beginPath();circle.arc(128,128,114,0,2*Math.PI);circle.stroke()
  }
  const marker=mat('#fffcdf',circle,true)
  marker.emissiveMap=marker.diffuseMap;marker.emissive.set(.59,.59,.55);marker.opacityMap=marker.diffuseMap;marker.opacityMapChannel='a';marker.alphaTest=.3;marker.update()
  const ring=obj('plane',marker,0,.028,0,1.58,1,1.58)
  return {ball,shadows,ring,netMotion,frames}
}
