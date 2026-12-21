import * as pc from 'playcanvas'
import { blockX, blockZ } from './neighborhood'
import { PITCH } from './match'

type Point=[number,number,number]

// Même repère et mêmes rotations que frame() puis add() de neighborhood.py.
// Le glTF est exporté en Y vertical, l'échelle du quartier est horizontale.
function frame(x:number,y:number,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle)
  return (a:number,b:number,h:number):Point=>[
    (x+a*c-b*s)*blockX,h,-(y+b*c+a*s)*blockZ
  ]
}

export function makeLanterns(app:pc.Application,cam:pc.Entity){
  const night=new pc.Entity('Le quartier de nuit')
  app.root.addChild(night)
  night.enabled=false
  const lights:{light:pc.LightComponent;peak:number}[]=[]
  let lamps=0,insects=0
  const device=app.graphicsDevice
  const positions:number[]=[],indices:number[]=[],colors:number[]=[]
  const sparks:{center:Point,radius:number,phase:number}[]=[]
  let seed=46221
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function lamp(center:Point,range:number,intensity:number){
    const e=new pc.Entity('Lumière locale')
    night.addChild(e)
    e.setPosition(...center)
    e.addComponent('light',{type:'omni',range,intensity,color:new pc.Color(1,.715,.32),castShadows:false})
    lights.push({light:e.light!,peak:intensity})
  }

  // Une seule géométrie pour les vitres et les ampoules. La couche
  // lumineuse reste derrière la grille, le meneau et les barreaux du balcon.
  function pane(a:Point,b:Point,h:number,heat:number){
    const i=positions.length/3
    for(const top of [0,1]){
      for(const p of [a,b]){
        positions.push(p[0],p[1]+top*h,p[2])
        colors.push(heat*(top?1:.77),heat*(top?.55:.2),heat*(top?.14:.042),1)
      }
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  function house(x:number,y:number,w:number,d:number,levels:number,angle:number){
    const place=frame(x,y,angle)
    const n=Math.max(2,Math.round(w/2.6))
    for(let k=0;k<levels;k++){
      const floor=k*3.17
      for(let j=0;j<n;j++){
        const u=(j-(n-1)/2)*w/n
        if(j===Math.floor(n/2)){
          // Petit vitrage du battant central.
          if(rand()>.5) pane(place(u-.42,-d/2-.075,floor+1.1),place(u+.1,-d/2-.075,floor+1.1),.74,.56)
        }else if(rand()>.22||n===2){
          const heat=.66+.34*rand()
          for(const side of [-1,1]){
            const mid=u+side*1.22*.24
            const corner=(sign:number)=>place(mid+sign*1.22*.211,-d/2-.05,floor+1.72+.122-1.33*.316)
            pane(corner(-1),corner(1),1.33*.632,heat)
          }
        }
      }
      for(const side of [-1,1])for(const q of [-1,1]){
        if(rand()<.55) continue
        const corner=(sign:number)=>place(side*(w/2+.069),q*d*.216+sign*.516,floor+1.086)
        pane(corner(-1),corner(1),1.18,.43+.38*rand())
      }
    }
  }
  house(-11.5,18.14,8.6,6.6,2,.104)
  house(-4.45,18,5.15,5.6,1,-.128)
  house(-20.8,17.65,7.91,6.22,1,.227)
  house(16.46,18.1,7.35,6.8,2,-.201)
  house(24.21,16.48,6.43,6.91,1,-.23)
  for(const s of [-1,1]){
    house(s*24.9,7.57,7.71,6.15,2,-s*1.381)
    house(s*24.2,-1.67,8.76,5.53,1,-s*1.44)
  }
  function bulb(center:Point,w:number,h:number,d:number,glow:number){
    const [x,y,z]=center,i=positions.length/3
    positions.push(x,y+h,z,x,y-h,z)
    colors.push(1,.89,.52,1,1,.7,.24,1)
    for(let j=0;j<8;j++){
      const t=j*Math.PI/4
      positions.push(x+Math.cos(t)*w,y,z+Math.sin(t)*d)
      colors.push(1,.92,.6,1)
      const a=i+2+j,b=i+2+(j+1)%8
      indices.push(i,a,b,i+1,b,a)
    }
    sparks.push({center,radius:glow,phase:-1})
  }

  // Trois lampadaires du quartier, puis l'auvent de la boutique.
  const world=frame(0,0)
  for(const [x,y,h] of [[-17.92,11.81,6.95],[-3.06,12.46,6.12],[20.42,10.88,6.83]]){
    const p=world(x+.83,y-1.6,h-.645)
    bulb(p,.21*blockX,.117,.38*blockZ,1.78)
    lamp([p[0],p[1]-.22,p[2]],11.8,2.28)
  }
  const shop=frame(8.35,17.52,-.062)
  for(let j=-3;j<=3;j++){
    const x=j*1.055,base=2.32+.014*j*j
    pane(shop(x-.012,-4.706,base),shop(x+.012,-4.706,base),2.69-base,.095)
    bulb(shop(x,-4.706,base),.082,.112,.082,.76)
  }
  for(const x of [-2,1.75])lamp(shop(x,-4.09,2.44),5.5,2.16)
  const material=()=>{
    const m=new pc.StandardMaterial()
    m.useLighting=false;m.useFog=false;m.diffuse.set(0,0,0)
    m.emissive.set(1,1,1);m.emissiveVertexColor=true;m.cull=pc.CULLFACE_NONE
    return m
  }
  function batch(name:string,mesh:pc.Mesh,mat:pc.StandardMaterial){
    mat.update()
    const entity=new pc.Entity(name)
    entity.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,mat)],castShadows:false,receiveShadows:false})
    night.addChild(entity)
  }
  const glass=new pc.Mesh(device)
  glass.setPositions(positions);glass.setColors(colors);glass.setIndices(indices);glass.update()
  const windows=material()
  windows.blendType=pc.BLEND_NORMAL
  windows.depthWrite=false
  batch('Fenêtres et ampoules',glass,windows)

  // Les halos épousent le plan de la caméra. Le test de profondeur conserve
  // les silhouettes des joueurs, les murs et la végétation au premier plan.
  for(let i=0;i<60;i++){
    const side=rand()<.5?-1:1
    const x=i%3?(rand()-.5)*42:side*(PITCH.halfLength+.75+rand()*1.8)
    const z=i%3?side*(PITCH.halfWidth+.75+rand()*.97):(rand()-.5)*22
    sparks.push({center:[x,.17+rand()*.6,z],radius:.19+rand()*.145,phase:rand()*Math.PI*2})
  }
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const c=canvas.getContext('2d')!
  const radial=c.createRadialGradient(32,32,0,32,32,32)
  for(const [r,a] of [[0,1],[.082,.91],[.16,.36],[.34,.105],[.66,.023],[1,0]]){
    radial.addColorStop(r,'rgba(255,255,255,'+a+')')
  }
  c.fillStyle=radial;c.fillRect(0,0,64,64)
  const alpha=new pc.Texture(device,{width:64,height:64,mipmaps:true})
  alpha.addressU=alpha.addressV=pc.ADDRESS_CLAMP_TO_EDGE;alpha.setSource(canvas)
  const halo=material()
  halo.opacityMap=alpha;halo.opacityMapChannel='a';halo.opacityVertexColor=true
  halo.opacityVertexColorChannel='a';halo.blendType=pc.BLEND_ADDITIVEALPHA;halo.depthWrite=false
  const mesh=new pc.Mesh(device)
  mesh.clear(true,false)
  const xyz=new Float32Array(sparks.length*12)
  const rgba=new Float32Array(sparks.length*16)
  const uv:number[]=[],triangles:number[]=[]
  for(let i=0;i<sparks.length;i++){
    const j=4*i
    triangles.push(j,j+1,j+2,j+2,j+1,j+3)
    uv.push(0,0,1,0,0,1,1,1)
  }
  mesh.setIndices(triangles);mesh.setUvs(0,uv)
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  let clock=0
  function update(dt:number){
    if(reduced.matches)dt=0
    clock+=Math.min(dt,.075)
    const r=cam.right,u=cam.up
    for(let i=0;i<sparks.length;i++){
      const {center,radius,phase}=sparks[i]
      const insect=phase>=0,t=phase+clock*(.53+i%5*.079)
      const x=center[0]+(insect?.32*Math.cos(t):0)
      const y=center[1]+(insect?.125*Math.sin(2.43*t):0)
      const z=center[2]+(insect?.24*Math.sin(t):0)
      const power=insect?.04+.96*(.5+.5*Math.sin(t*3.37))**3:.78
      for(let k=0;k<4;k++){
        const a=(k%2?1:-1)*radius,b=(k<2?-1:1)*radius,j=i*4+k
        xyz[j*3]=x+a*r.x+b*u.x
        xyz[j*3+1]=y+a*r.y+b*u.y
        xyz[j*3+2]=z+a*r.z+b*u.z
        rgba[j*4]=1;rgba[j*4+1]=insect?.89:.52;rgba[j*4+2]=insect?.13:.11;rgba[j*4+3]=power*(insect?insects:lamps)
      }
    }
    mesh.setPositions(xyz);mesh.setColors(rgba);mesh.update()
  }
  update(0)
  batch('Halos et lucioles',mesh,halo)
  app.on('update',(dt:number)=>{if(night.enabled)update(dt)})
  return (level:number,sparkle:number)=>{
    if(level===lamps && sparkle===insects)return
    lamps=level;insects=sparkle
    night.enabled=level>0
    for(const {light,peak} of lights)light.intensity=peak*level
    windows.opacity=level
    windows.update()
  }
}
