import * as pc from 'playcanvas'
import {footprint} from './sole'
import type {Shadow} from './fabric'
import { paintCourt } from './stadiumFloor'
import { dust, earthCourt } from './laterite'
import { blades } from './atlasTurf'
import { stadiumById,type HomeBackdrop,type StadiumId } from './stadiums'
import { makeGrass, paintField, PX } from './grass'
import { GoalNet, netDepth } from './net'
import { MARACANA_PITCH, PITCH, SMALL_PITCH, type Pitch } from './match'

// Toutes les textures sont dessinées localement. Même graine à chaque match.
function painter(w: number, h = w, readPixels = false) {
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  return c.getContext('2d',readPixels?{willReadFrequently:true}:undefined)!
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
export function makePitch(app:pc.Application,capacity:number,home:HomeBackdrop) {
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
  const soil=mat('#b57748')
  const outside=obj('plane',soil,0,-.024,-15,125,1,100)
  // Deux sols construits au premier usage. Les modes de rue gardent la latérite.
  function surface(pitch:Pitch){
    const ground=obj('plane',mat('#ffffff',paintField(painter,pitch)),0,0,0,2560/PX,1,1536/PX)
    const edge=new pc.Entity('Lisière')
    app.root.addChild(edge)
    const wind=makeGrass(app,pitch,edge)
    return {ground,wind,show(on:boolean){ground.enabled=edge.enabled=on}}
  }
  const stadium=surface(PITCH)
  let street:ReturnType<typeof surface>|undefined
  // Un seul emplacement GPU pour les autres revêtements.
  const coating=mat('#ffffff')
  const court=obj('plane',coating,0,0,0,2560/PX,1,1536/PX)
  let gravel:pc.Texture|undefined,grass:pc.Texture|undefined
  coating.diffuseDetailMapTiling.set(25,15)
  coating.diffuseDetailMode=pc.DETAILMODE_OVERLAY
  const wraps:pc.Entity[]=[]
  let key=''
  function updateGrass(clock:number,small=false,id:StadiumId=home.id,wide=false){
    const next=id+Number(small)+(wide?'m':'')
    if(next!==key){
      const style=stadiumById(id)
      key=next
      soil.diffuse.fromString(style.soil);soil.update()
      bar.diffuse.fromString(style.post)
      mesh.diffuse.fromString(style.net)
      // Des liens de ruban et un filet couleur ficelle dans les cours de quartier.
      // Un changement de stade ne redimensionne pas toujours les cages.
      const earth=earthCourt(id)
      for(const wrap of wraps)wrap.enabled=!small||!!earth||id==='atlas'
      if(earth){
        bar.emissive.set(.24,.19,.13)
        mesh.emissive.set(.18,.13,.08)
        bands.diffuse.fromString(earth.wrap)
      }else if(id==='atlas'){
        bar.emissive.set(.35,.35,.35)
        mesh.emissive.set(.43,.45,.46)
        bands.diffuse.fromString('#0e7446')
      }else{
        bar.emissive.set(id==='douala'?.05:.31,id==='douala'?.024:.31,id==='douala'?.009:.30)
        mesh.emissive.set(id==='douala'?0:.41,.412,id==='douala'?.095:.395)
        bands.diffuse.fromString(id==='biyem'?'#18664e':id==='douala'?'#eee1a7':style.color)
      }
      bar.update();mesh.update();bands.update()
      // Le grand terrain de Maracana a toujours son revêtement tracé : les lignes de handball y sont peintes.
      court.enabled=id!=='biyem'||wide
      const old=coating.diffuseMap
      coating.diffuseMap=court.enabled?texture(app,paintCourt(painter(1280,768,!!earth||id==='atlas'),wide?MARACANA_PITCH:small?SMALL_PITCH:PITCH,style,PX/2)):null
      coating.diffuseDetailMap=earth?(gravel??=texture(app,dust(painter(256)))):
        id==='atlas'?(grass??=texture(app,blades(painter(256)))):null
      coating.update()
      old?.destroy()
    }
    if(court.enabled){stadium.show(false);street?.show(false);return}
    if(small&&!street)street=surface(SMALL_PITCH)
    stadium.show(!small)
    street?.show(small)
    ;(small?street!:stadium).wind(clock)
  }
  // Le fond, le toit et les deux côtés emploient une seule texture répétée
  // et un seul maillage dynamique par cage. Les nœuds sont plus clairs.
  const net=painter(256)
  const weave=(stroke:string,width:number,bias:number)=>{
    net.strokeStyle=stroke;net.lineWidth=width;net.beginPath()
    for(let i=0;i<8;i++){
      const q=16+32*i+bias
      net.moveTo(q,0);for(let k=1;k<=8;k++)net.lineTo(q+((k+i)%2?2:-2)*Math.sin(k*Math.PI/8),k*32)
      net.moveTo(0,q);net.lineTo(256,q)
    }
    net.stroke()
  }
  weave('#15344790',4,1)
  weave('#fffbebfa',2.9,0)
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
  mesh.emissive.set(.41,.412,.395);mesh.update()
  const bar=mat('#fff7df'), bands=mat('#18664e')
  bar.emissive.set(.31,.31,.3);bar.update()
  const frames=new pc.Entity('Cages')
  app.root.addChild(frames)
  function buildGoal(s:-1|1) {
    const support=new pc.Entity(s<0?'Cage gauche':'Cage droite')
    frames.addChild(support)
    support.setLocalPosition(s*PITCH.halfLength,0,0)
    const hinge=new pc.Entity('Montants et barre')
    support.addChild(hinge)
    function tube(parent:pc.Entity,material=bar,cast=false){
      const part=new pc.Entity('Tube')
      part.addComponent('render',{type:'cylinder',castShadows:cast,material})
      parent.addChild(part)
      return part
    }
    const posts=[-1,1].map(edge=>({
      edge,front:tube(hinge,bar,true),back:tube(support),base:tube(support,bar,true),
      tape:[tube(hinge,bands),tube(hinge,bands)]
    }))
    for(const p of posts)wraps.push(...p.tape)
    const frontBar=tube(hinge,bar,true),backBar=tube(support),baseBar=tube(support,bar,true)
    baseBar.setLocalEulerAngles(90,0,0)
    frontBar.setLocalEulerAngles(90,0,0)
    backBar.setLocalEulerAngles(90,0,0)
    const model=new GoalNet(s)
    const cloth=new pc.Mesh(app.graphicsDevice)
    cloth.clear(true,false)
    cloth.setIndices(model.indices)
    function resize(w:number,h:number){
      const small=w<=1.25, diameter=small?(w>1?.078:.065):.106
      support.setLocalPosition(s*(small?SMALL_PITCH:w===MARACANA_PITCH.goalHalfWidth?MARACANA_PITCH:PITCH).halfLength,0,0)
      const top=netDepth(w,1),foot=netDepth(w,0)
      baseBar.enabled=small
      baseBar.setLocalPosition(s*foot,diameter*.41,0)
      baseBar.setLocalScale(.79*diameter,2*w+.79*diameter,.79*diameter)
      for(const {edge,front,back,tape,base} of posts){
        front.setLocalPosition(0,h*.5,edge*w)
        front.setLocalScale(diameter,h+diameter*.36,diameter)
        base.enabled=small
        base.setLocalPosition(s*foot*.5,diameter*.41,edge*w)
        base.setLocalEulerAngles(0,0,90)
        base.setLocalScale(.8*diameter,foot+diameter*.52,.8*diameter)
        // Entretoise diagonale fine allant du pied arrière à la traverse.
        back.setLocalPosition(s*(foot+top)*.5,h*.5,edge*w)
        back.setLocalEulerAngles(0,0,s*Math.atan2(foot-top,h)*180/Math.PI)
        const brace=small?.027:.043
        back.setLocalScale(brace,Math.hypot(foot-top,h),brace)
        tape.forEach((mark,i)=>{
          mark.setLocalPosition(0,h*(i?.84:.12),edge*w)
          mark.setLocalScale(diameter+.004,h*.105,diameter+.004)
        })
      }
      frontBar.setLocalPosition(0,h,0)
      frontBar.setLocalScale(diameter,2*w+diameter,diameter)
      backBar.setLocalPosition(s*top,h,0)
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
    move(PITCH.goalHalfWidth,PITCH.crossbar,0,0,0,0,0,0)
    const netEntity=new pc.Entity('Filet')
    netEntity.addComponent('render',{meshInstances:[new pc.MeshInstance(cloth,mesh)],castShadows:false})
    support.addChild(netEntity)
    return move
  }
  const left=buildGoal(-1),right=buildGoal(1)
  function netMotion(w:number,h:number,t:number,side:number,y:number,z:number,dt=1/60,post=0){
    return left(w,h,t,side,y,z,dt,post)+right(w,h,t,side,y,z,dt,post)
  }
  const panels=mat('#ffffff',ballPaint())
  // Le même motif sert de réflecteur sous les projecteurs. Les pentagones
  // restent noirs même si la balle passe dans l'ombre du porteur.
  panels.emissiveMap=panels.diffuseMap
  panels.emissive.set(.95,.98,1)
  panels.emissiveIntensity=0
  panels.update()
  const ball=obj('sphere',panels,0,.2,0,.423,.423,.423,true)
  app.on('stadium:lighting',(night:number)=>{
    panels.emissiveIntensity=.42*night*night
    panels.update()
  })
  const disk=painter(128)
  const g=disk.createRadialGradient(64,64,5,64,64,64)
  g.addColorStop(0,'#311736ae');g.addColorStop(1,'#31173600')
  disk.fillStyle=g;disk.fillRect(0,0,128,128)
  const blur=mat('#301932',disk,true)
  blur.opacityMap=blur.diffuseMap;blur.opacityMapChannel='a';blur.blendType=pc.BLEND_NORMAL;blur.depthWrite=false;blur.update()
  // L'ombre du ballon reste indépendante du nombre de joueurs sur le terrain.
  const bodyShade=blur.clone()
  bodyShade.opacity=.53;bodyShade.update()
  const shadows=Array.from({length:capacity},()=>obj('plane',bodyShade,0,.009,0,1.32,1,.83))
  // Hauteur du plan de jeu réellement visible, en tenant compte d’un
  // dénivelé ou d’une translation de la surface dans la scène.
  function groundAt(x:number,z:number){
    const base=court.enabled?court:street?.ground.enabled?street.ground:stadium.ground
    const plane=Math.abs(x)>1024/PX||Math.abs(z)>768/PX?outside:base
    const point=plane.getPosition(),n=plane.up
    return point.y-((x-point.x)*n.x+(z-point.z)*n.z)/n.y
  }
  const sole=painter(64)
  const contact=sole.createRadialGradient(32,32,0,32,32,32)
  contact.addColorStop(0,'#17101fff');contact.addColorStop(.52,'#17101fea');contact.addColorStop(1,'#17101f00')
  sole.fillStyle=contact;sole.fillRect(0,0,64,64)
  const touching=mat('#161426',sole,true)
  touching.opacityMap=touching.diffuseMap;touching.opacityMapChannel='a'
  touching.blendType=pc.BLEND_NORMAL;touching.depthWrite=false;touching.opacity=.47;touching.update()
  const quad=pc.Mesh.fromGeometry(app.graphicsDevice,new pc.PlaneGeometry({widthSegments:1,lengthSegments:1}))
  function pad(owner:pc.Entity):Shadow{
    const shadow=new pc.Entity('Appui')
    const mi=new pc.MeshInstance(quad,touching,shadow)
    shadow.addComponent('render',{meshInstances:[mi],castShadows:false,receiveShadows:false})
    owner.addChild(shadow)
    return (pos,height,floor,yaw)=>{
      const style=footprint(height)
      shadow.enabled=style.opacity>.0001
      if(!shadow.enabled)return
      shadow.setPosition(pos.x,floor+.006,pos.z)
      shadow.setEulerAngles(0,yaw*180/Math.PI,0)
      shadow.setLocalScale(style.width,1,style.length)
      mi.setParameter('material_opacity',style.opacity)
    }
  }
  const ballShadow=obj('plane',blur,0,.016,0,.62,1,.55)
  const circle=painter(256)
  for (const [size,col] of [[20,'#413021'],[11,'#ffed45']] as const){
    circle.lineWidth=size;circle.strokeStyle=col
    circle.beginPath();circle.arc(128,128,114,0,2*Math.PI);circle.stroke()
  }
  const marker=mat('#fffcdf',circle,true)
  marker.emissiveMap=marker.diffuseMap;marker.emissive.set(.59,.59,.55);marker.opacityMap=marker.diffuseMap;marker.opacityMapChannel='a';marker.alphaTest=.3;marker.update()
  const ring=obj('plane',marker,0,.028,0,1.58,1,1.58)
  return {groundAt,pad,ball,shadows,ballShadow,ring,netMotion,frames,updateGrass}
}
