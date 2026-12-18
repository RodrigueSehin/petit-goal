import { makeLanterns } from './lanterns'
import * as pc from 'playcanvas'

// Panorama continu construit une seule fois. Le bruit est périodique sur l’azimut.
// Les nuages partagent leur relief entre le ciel d’après-midi et celui du soir.
const W=2048,H=400
const sat=(v:number)=>Math.max(0,Math.min(1,v))
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
const smooth=(t:number)=>t*t*(3-2*t)
function skyMaps(device:pc.GraphicsDevice) {
  let seed=47291
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const values=Float32Array.from({length:65536},rand)
  function noise(x:number,y:number,period:number){
    const i=Math.floor(x),j=Math.floor(y),a=i%period,b=(i+1)%period
    const row=j*227&65535,next=(j+1)*227&65535
    const u=smooth(x-i)
    return lerp(lerp(values[row+a&65535],values[row+b&65535],u),
      lerp(values[next+a&65535],values[next+b&65535],u),smooth(y-j))
  }
  // Chaque groupe porte un socle étiré et plusieurs bourgeons de vapeur.
  // Les lobes s’unissent dans un champ de relief avant l’érosion de leur bord.
  const relief=new Float32Array(W*H)
  function puff(cx:number,cy:number,rx:number,ry:number){
    for(let y=Math.max(0,Math.floor(cy-ry));y<cy+ry&&y<H;y++){
      const height=1-((y-cy)/ry)**2
      for(let x=Math.floor(cx-rx);x<cx+rx;x++){
        const i=y*W+((x+W)%W)
        const volume=Math.max(0,height-((x-cx)/rx)**2)*ry
        const old=relief[i]
        relief[i]=Math.max(old,volume)+Math.min(old,volume)*.075
      }
    }
  }
  function cumulus(x:number,y:number,w:number,h:number){
    puff(x,y,w,.245*h)
    for(let i=-5;i<=5;i++){
      const u=i*.17
      const r=h*(.18+.45*rand())*(1-.74*u*u)
      const top=y-r*(.52+.48*rand())
      puff(x+u*w,top,r*.96+w*.116,r)
      for(let j=0;j<4;j++){
        const a=rand()*Math.PI
        puff(x+u*w+r*Math.cos(a),top-r*.84*Math.sin(a),r*.4,r*(.27+.22*rand()))
      }
    }
  }
  for(let i=0;i<13;i++)cumulus((i+rand())*W/13,126+rand()*87,62+rand()*87,33+rand()*62)
  for(let i=0;i<21;i++)cumulus((i+rand())*W/21,255+rand()*39,35+rand()*86,21+rand()*38)
  cumulus(885,271,106,58)
  cumulus(1152,257,95,63)
  const cloud=new Float32Array(W*H)
  const sunX=1004,sunY=258
  for(let y=0;y<318;y++){
    for(let x=0;x<W;x++){
      const u=x/W
      const a=noise(u*32,y*.022+46,32)-.5
      const b=noise(u*96,y*.049+11,96)-.5
      const grain=noise(u*288,y*.185+18,288)-.5
      const px=(x+13*a+5*b+3*grain+W)%W,py=Math.max(0,y+9*b+5*a+2*grain)
      const i=Math.floor(px),j=Math.floor(py),next=(i+1)%W,row=j*W
      const density=lerp(lerp(relief[row+i],relief[row+next],px-i),
        lerp(relief[row+W+i],relief[row+W+next],px-i),py-j)
      cloud[y*W+x]=sat(density*.55)*Math.max(0,density+5*a+4*b+3*grain-2.7)
    }
  }
  return [false,true].map(dusk=>{
    const canvas=document.createElement('canvas')
    canvas.width=W;canvas.height=H
    const c=canvas.getContext('2d')!
    const fill=c.createLinearGradient(0,0,0,329)
    const palette=dusk
      ? ['#030824','#06113b','#0c2368','#233e8e','#674894','#de707f','#ffac73']
      : ['#115da5','#1677c4','#3a9bd7','#58b6e5','#92d6ec','#d0ebeb','#ffdfae']
    ;[0,.39,.64,.78,.86,.93,1].forEach((t,i)=>fill.addColorStop(t,palette[i]))
    c.fillStyle=fill;c.fillRect(0,0,W,H)
    const data=c.getImageData(0,0,W,H)
    const halo=dusk?[124,167,246]:[255,248,201]
    const base=dusk?[22,31,79]:[138,166,196]
    const bright=dusk?[84,99,178]:[255,254,231]
    const sunset=[255,138,132]
    for(let y=0;y<317;y++)for(let x=0;x<W;x++){
      const p=y*W+x
      const d=cloud[p]
      const distance=Math.sqrt((x-sunX)**2+(.97*(y-sunY))**2)
      const glow=Math.exp(-distance*(dusk?.022:.011))
      const corona=(dusk?.48:.83)*glow+.19*Math.exp(-.065*distance)
      const disc=smooth(sat((dusk?10.25:12.25)-distance))
      const alpha=smooth(sat(d*.28))*smooth(sat((distance-11)/36))*(dusk?.68:.985)
      const above=y<3?0:cloud[p-3*W]
      const slope=(cloud[p+3*W]-above)*.052
      const light=sat(.68+slope+glow*.47-.007*d)
      const blush=dusk?smooth(sat((y-237)/75))*.62:0
      const dust=(rand()-.5)*2.2
      for(let j=0;j<3;j++){
        const index=4*p+j
        let v=lerp(data.data[index],halo[j],corona)
        const lit=lerp(lerp(base[j],bright[j],light),sunset[j],blush)
        v=lerp(v,lit,alpha)
        data.data[index]=lerp(v,dusk?232+j*11:255-j*9,disc)+dust
      }
    }
    c.putImageData(data,0,0)
    if(dusk){
      // Quelques mers visibles sur le disque, sans bord dur.
      for(const [x,y,r] of [[-4,-3,3],[1,-5,1.95],[-3,2,1.3],[4,2,2.66],[1,5,1.53]]){
        const gradient=c.createRadialGradient(sunX+x,sunY+y,0,sunX+x,sunY+y,r)
        gradient.addColorStop(0,'#778bc852');gradient.addColorStop(1,'#778bc800')
        c.fillStyle=gradient;c.fillRect(sunX+x-r,sunY+y-r,r*2,r*2)
      }
      for(let i=0;i<1930;i++){
        const x=rand()*W,y=rand()*285
        const gap=Math.hypot(x-sunX,y-sunY)
        if(gap<17||(gap>29&&cloud[Math.floor(y)*W+Math.floor(x)]>2))continue
        const power=rand()**5,r=.42+.95*power
        c.globalAlpha=(.58+.42*power)*sat((292-y)/37)
        c.fillStyle=rand()<.21?'#ffe3b9':'#deefff'
        c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
        if(power>.82){
          c.globalAlpha*=.45
          c.fillRect(x-.4,y-3.1,.8,6.2);c.fillRect(x-2.66,y-.4,5.32,.8)
        }
      }
      c.globalAlpha=1
    }
    // La silhouette reste identique quand on bascule la lumière.
    seed=1835
    const ridges=dusk?['#935179','#5a406f','#30355f','#191f43']:['#d1b19f','#9aa7a7','#789694','#537972']
    for(let k=0;k<4;k++){
      const path=new Path2D()
      path.moveTo(0,H)
      c.fillStyle=ridges[k]
      for(let x=0;x<=W;x++){
        const y=316+10*k-17*noise(x/256,51+k*7,8)-12*noise(x/64,92+k*7,32)
          -3*noise(x/8,55+k,256)-rand()*(k+1)*.6
        path.lineTo(x,y)
        if(k>0&&rand()<.085){
          const h=1+rand()*3
          c.fillRect(x,y-h,1+rand()*3,h+3)
          if(rand()<.52){
            c.fillStyle=dusk?'#ffcf81':'#efd0a8'
            c.fillRect(x+.36,y-h+.31,.88,.85)
            c.fillStyle=ridges[k]
          }
        }
      }
      path.lineTo(W,H);path.closePath();c.fill(path)
    }
    const tex=new pc.Texture(device,{width:W,height:H,format:pc.PIXELFORMAT_SRGBA8,mipmaps:true})
    tex.addressU=pc.ADDRESS_REPEAT;tex.addressV=pc.ADDRESS_CLAMP_TO_EDGE
    tex.setSource(canvas)
    return tex
  })
}
export function makeSky(app:pc.Application,sun:pc.Entity,rim:pc.Entity,cam:pc.Entity){
  const maps=skyMaps(app.graphicsDevice)
  const mat=new pc.StandardMaterial()
  mat.useLighting=false;mat.useFog=false;mat.diffuse.set(0,0,0)
  mat.emissive.set(1,1,1);mat.cull=pc.CULLFACE_NONE
  const points:number[]=[],uv:number[]=[],index:number[]=[]
  for(let i=0;i<=96;i++){
    const theta=(i/96-.5)*Math.PI*2,x=57*Math.sin(theta),z=-57*Math.cos(theta)
    points.push(x,57,z,x,-11,z)
    uv.push(i/96,0,i/96,1)
    const j=i*2
    if(i<96)index.push(j,j+1,j+2,j+2,j+1,j+3)
  }
  const pano=new pc.Mesh(app.graphicsDevice)
  pano.setPositions(points);pano.setUvs(0,uv);pano.setIndices(index);pano.update()
  const sky=new pc.Entity('Collines')
  sky.addComponent('render',{meshInstances:[new pc.MeshInstance(pano,mat)],castShadows:false,receiveShadows:false})
  app.root.addChild(sky)
  const bulbs=makeLanterns(app,cam)
  const color=(v:string)=>new pc.Color().fromString(v)
  function timeOfDay(dusk:boolean){
    app.graphicsDevice.scope.resolve('pgNight').setValue(Number(dusk))
    bulbs.enabled=dusk
    mat.emissiveMap=maps[Number(dusk)];mat.update()
    const fog=app.scene.fog
    fog.start=dusk?17:30;fog.end=dusk?66:76
    fog.color=color(dusk?'#273460':'#ffe4c2')
    app.scene.ambientLight=color(dusk?'#364c78':'#a8b1c7')
    cam.camera!.clearColor=color(dusk?'#030824':'#115da5')
    sun.setLocalEulerAngles(dusk?32:48,-42,0)
    sun.light!.color=color(dusk?'#74bdff':'#ffe2b6')
    sun.light!.intensity=dusk?.63:1.67
    sun.light!.shadowIntensity=dusk?.81:.78
    rim.light!.color=color(dusk?'#a3cdff':'#deeaff')
    rim.light!.intensity=dusk?.26:.41
  }
  return timeOfDay
}
