import * as pc from 'playcanvas'
import { makeGrass, paintField } from './grass'
import { GoalNet } from './net'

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
  obj('plane',mat('#ffffff',paintField(painter)),0,0,0,2048/48,1,1536/48)
  const updateGrass=makeGrass(app)
  // Le fond, le toit et les deux côtés emploient une seule texture répétée
  // et un seul maillage dynamique par cage. Les nœuds sont plus clairs.
  const net=painter(256)
  const weave=(stroke:string,width:number,bias:number)=>{
    net.strokeStyle=stroke;net.lineWidth=width;net.beginPath()
    for(let i=0;i<8;i++){
      const q=16+32*i+bias
      net.moveTo(q,0);net.lineTo(q,256)
      net.moveTo(0,q);net.lineTo(256,q)
    }
    net.stroke()
  }
  weave('#553f2c56',3.3,1)
  weave('#fff8dcef',2.4,0)
  net.fillStyle='#fffef4'
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    net.beginPath()
    net.ellipse(16+32*i,16+32*j,2.35,1.79,(i+j)%2?-.77:.77,0,Math.PI*2)
    net.fill()
  }
  const mesh=mat('#fffde9',net)
  mesh.diffuseMap!.addressU=mesh.diffuseMap!.addressV=pc.ADDRESS_REPEAT
  mesh.opacityMap=mesh.diffuseMap;mesh.opacityMapChannel='a';mesh.depthWrite=false
  mesh.blendType=pc.BLEND_NORMAL;mesh.cull=pc.CULLFACE_NONE
  mesh.emissive.set(.25,.237,.207);mesh.update()
  const bar=mat('#fff7df'), bands=mat('#18664e')
  const frames=new pc.Entity('Cages')
  app.root.addChild(frames)
  function buildGoal(s:-1|1) {
    const support=new pc.Entity(s<0?'Cage gauche':'Cage droite')
    frames.addChild(support)
    support.setLocalPosition(s*14,0,0)
    const hinge=new pc.Entity('Montants et barre')
    support.addChild(hinge)
    function tube(parent:pc.Entity,material=bar,cast=false){
      const part=new pc.Entity('Tube')
      part.addComponent('render',{type:'cylinder',castShadows:cast,material})
      parent.addChild(part)
      return part
    }
    const posts=[-1,1].map(edge=>({
      edge,front:tube(hinge,bar,true),back:tube(support),
      tape:[tube(hinge,bands),tube(hinge,bands)]
    }))
    const frontBar=tube(hinge,bar,true),backBar=tube(support)
    frontBar.setLocalEulerAngles(90,0,0)
    backBar.setLocalEulerAngles(90,0,0)
    const model=new GoalNet(s)
    const cloth=new pc.Mesh(app.graphicsDevice)
    cloth.clear(true,false)
    cloth.setIndices(model.indices)
    function resize(w:number,h:number){
      const diameter=w>1?.106:.087
      for(const {edge,front,back,tape} of posts){
        front.setLocalPosition(0,h*.5,edge*w)
        front.setLocalScale(diameter,h+diameter*.36,diameter)
        back.setLocalPosition(s,h*.5,edge*w)
        back.setLocalScale(.043,h,.043)
        tape.forEach((mark,i)=>{
          mark.setLocalPosition(0,h*(i?.84:.12),edge*w)
          mark.setLocalScale(diameter+.004,h*.105,diameter+.004)
        })
      }
      frontBar.setLocalPosition(0,h,0)
      frontBar.setLocalScale(diameter,2*w+diameter,diameter)
      backBar.setLocalPosition(s,h,0)
      backBar.setLocalScale(.023,2*w+.04,.023)
      cloth.setUvs(0,model.uv)
    }
    function move(w:number,h:number,t:number,side:number,y:number,z:number,dt:number,post:number){
      const wave=model.step(w,h,s===side?t:0,y,z,dt,s===post)
      if(model.dirty){
        if(model.resized)resize(w,h)
        hinge.setLocalEulerAngles(0,0,model.angle*180/Math.PI)
        cloth.setPositions(model.positions)
        cloth.setNormals(pc.calculateNormals(model.positions,model.indices))
        cloth.update()
      }
      return wave
    }
    move(1.25,1.1,0,0,0,0,0,0)
    const netEntity=new pc.Entity('Filet')
    netEntity.addComponent('render',{meshInstances:[new pc.MeshInstance(cloth,mesh)],castShadows:false})
    support.addChild(netEntity)
    return move
  }
  const left=buildGoal(-1),right=buildGoal(1)
  function netMotion(w:number,h:number,t:number,side:number,y:number,z:number,dt=1/60,post=0){
    return left(w,h,t,side,y,z,dt,post)+right(w,h,t,side,y,z,dt,post)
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
  return {ball,shadows,ring,netMotion,frames,updateGrass}
}
