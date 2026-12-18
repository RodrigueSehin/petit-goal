import { blockX, blockZ } from './neighborhood'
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
    const i=x|0,j=y|0,a=i%period,b=(i+1)%period
    const row=j*227&65535,next=(j+1)*227&65535
    const u=smooth(x-i)
    return lerp(lerp(values[row+a&65535],values[row+b&65535],u),
      lerp(values[next+a&65535],values[next+b&65535],u),smooth(y-j))
  }
  const cloud=new Float32Array(W*H)
  for(let y=0;y<337;y++){
    const warp=1+.9*sat((y-130)/165)
    for(let x=0;x<W;x++){
      let d=0
      for(let j=0;j<6;j++){
        const k=18<<j
        d+=noise(x*k/W,(y*warp+77)*k/W,k)*(.53/(1<<j))
      }
      cloud[y*W+x]=sat((d-.515)*7)*sat((339-y)*.021)
    }
  }
  return [false,true].map(dusk=>{
    const canvas=document.createElement('canvas')
    canvas.width=W;canvas.height=H
    const c=canvas.getContext('2d')!
    const fill=c.createLinearGradient(0,0,0,352)
    const palette=dusk?['#293365','#605586','#d17578','#ffbf73','#f89e67']:['#247ec5','#5ab6e6','#9fd8ec','#ffe7b9','#ffdfad']
    ;[0,.34,.64,.85,1].forEach((t,i)=>fill.addColorStop(t,palette[i]))
    c.fillStyle=fill;c.fillRect(0,0,W,H)
    const data=c.getImageData(0,0,W,H)
    const sunX=W*.435,sunY=dusk?263:176
    const halo=dusk?[255,178,96]:[255,249,202]
    const base=dusk?[88,67,101]:[164,191,210]
    const bright=dusk?[255,195,120]:[255,254,232]
    for(let y=0;y<339;y++)for(let x=0;x<W;x++){
      const p=y*W+x
      const d=cloud[p],light=sat(.87-d*.57+(d-cloud[p+4*W])*1.75)
      const distance=Math.sqrt((x-sunX)**2+(y-sunY)**2)
      const glow=Math.exp(-.011*distance)
      const corona=.78*glow+.19*Math.exp(-.045*distance)
      const disc=sat(10-distance)*sat(1-d*1.4)
      const dust=(rand()-.5)*2
      for(let j=0;j<3;j++){
        const index=4*p+j
        let v=lerp(data.data[index],halo[j],corona)
        v=lerp(v,lerp(base[j],bright[j],sat(light+glow*.48)),d*.89)
        data.data[index]=lerp(v,255-j*9,disc)+dust
      }
    }
    c.putImageData(data,0,0)
    // Étage lointain noyé dans la brume, puis petites crêtes boisées et toitures.
    const ridges=dusk?['#bc7374','#81566e','#51455d','#34384a']:['#cca997','#9b9e99','#708e89','#4f7870']
    for(let k=0;k<4;k++){
      const path=new Path2D()
      path.moveTo(0,H)
      c.fillStyle=ridges[k]
      for(let x=0;x<=W;x++){
        const y=269+18*k-31*noise(x/256,51+k*7,8)-19*noise(x/64,92+k*7,32)
          -4*noise(x/8,55+k,256)-rand()*(k+1)*.86
        path.lineTo(x,y)
        if(k>0&&rand()<.043){
          c.fillRect(x,y-1.6,1+rand()*3,5)
          if(rand()<.48){
            c.fillStyle=dusk?'#ffcf81':'#efd0a8'
            c.fillRect(x,y-1.3,.89,.83)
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
  // Mêmes coordonnées que les ampoules de pole() dans scripts/neighborhood.py.
  const bulbs=new pc.Entity('Lampadaires')
  app.root.addChild(bulbs)
  const warm=new pc.StandardMaterial()
  warm.emissive.set(1,.81,.39);warm.useLighting=false;warm.update()
  for(const [x,y,z] of [[-17.09,6.36,-10.21],[-2.23,5.53,-10.86],[21.25,6.24,-9.28]]){
    const lamp=new pc.Entity()
    bulbs.addChild(lamp)
    lamp.setPosition(x*blockX,y-.04,z*blockZ);lamp.setLocalScale(.45,.235,.78)
    lamp.addComponent('render',{type:'sphere',material:warm,castShadows:false})
    lamp.addComponent('light',{type:'omni',range:9.6,intensity:1.7,color:new pc.Color(1,.72,.32),castShadows:false})
  }
  const color=(v:string)=>new pc.Color().fromString(v)
  function timeOfDay(dusk:boolean){
    bulbs.enabled=dusk
    mat.emissiveMap=maps[Number(dusk)];mat.update()
    const fog=app.scene.fog
    fog.start=dusk?24:30;fog.end=dusk?66:76
    fog.color=color(dusk?'#c87e85':'#ffe4c2')
    app.scene.ambientLight=color(dusk?'#8684ab':'#a8b1c7')
    cam.camera!.clearColor=color(dusk?'#293365':'#247ec5')
    sun.setLocalEulerAngles(dusk?27:48,-42,0)
    sun.light!.color=color(dusk?'#ffae73':'#ffe2b6')
    sun.light!.intensity=dusk?1.27:1.67
    rim.light!.color=color(dusk?'#aab5ff':'#deeaff')
    rim.light!.intensity=dusk?.33:.41
  }
  return timeOfDay
}
