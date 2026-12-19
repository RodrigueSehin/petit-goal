// Maillages de décor uniquement. Une façade complète partage son matériau,
// sa couleur vient des sommets. Aucun objet de décor ne participe aux collisions.
import * as pc from 'playcanvas'
export type XYZ=[number,number,number]
const {sin,cos,hypot,PI}=Math
const sub=(a:XYZ,b:XYZ):XYZ=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=(a:XYZ,b:XYZ):XYZ=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=(v:XYZ):XYZ=>{
  const k=1/(hypot(...v)||1)
  return [v[0]*k,v[1]*k,v[2]*k]
}

export type Probe={center:XYZ,radius:number,tint:number,power:number}

export class Scenery {
  // Irradiance locale et occlusion au pied des murs, inscrites dans la couleur
  // avant transfert. La lumière directe et le brouillard restent ceux du ciel.
  illuminate(probes:Probe[],sun:string){
    const rgb=parseInt(sun.slice(1),16)
    for(let i=0,j=0;i<this.xyz.length;i+=3,j+=4){
      const x=this.xyz[i],y=this.xyz[i+1],z=this.xyz[i+2]
      const shade=.99-.18*Math.max(0,1-Math.max(0,y)/1.48)-.096*Math.max(0,-this.normals[i+1])
      for(let c=0;c<3;c++){
        this.colors[j+c]*=shade*(.93+.07*((rgb>>(16-8*c))&255)/255)
      }
      for(const {center,radius,tint,power} of probes){
        const d=((x-center[0])**2+(y-center[1])**2+(z-center[2])**2)/(radius*radius)
        if(d>=1)continue
        const w=power*(1-d)**2
        for(let c=0;c<3;c++)this.colors[j+c]+=w*((tint>>(16-8*c))&255)
      }
    }
  }
  // Laisser une bande libre derrière les deux cages. Les éléments au-delà
  // de la rue conservent leur implantation et leur centre de rotation.
  recess(X:number,Z:number,edge:number){
    for(let j=0;j<this.xyz.length;j+=3){
      const x=Math.abs(this.xyz[j]),z=Math.abs(this.xyz[j+2])
      if(x<X-.5||z>Z+3.25||x>edge+5)continue
      const mix=Math.min(1,(Z+3.25-z)/2.75)
      const mapped=edge+.15+(x-X+.5)*4.85/(edge+5-X+.5)
      this.xyz[j]+=Math.sign(this.xyz[j])*mix*(mapped-x)
    }
  }
  private xyz:number[]=[]
  private colors:number[]=[]
  private normals:number[]=[]
  private triangles:number[]=[]
  private frame?:{x:number;y:number;z:number;c:number;s:number}
  at(x:number,y:number,z:number,angle:number,draw:()=>void){
    const old=this.frame
    this.frame={x,y,z,c:cos(angle),s:sin(angle)}
    draw()
    this.frame=old
  }
  face(color:number,a:XYZ,b:XYZ,c:XYZ,d?:XYZ,shade=1){
    let [nx,ny,nz]=unit(cross(sub(b,a),sub(c,a)))
    const first=this.xyz.length/3
    const f=this.frame
    if(f)[nx,nz]=[f.c*nx+f.s*nz,-f.s*nx+f.c*nz]
    const r=(color>>16)*shade,g=((color>>8)&255)*shade,blue=(color&255)*shade
    for(const [x,y,z] of d?[a,b,c,d]:[a,b,c]){
      if(f)this.xyz.push(f.x+f.c*x+f.s*z,y+f.y,f.z-f.s*x+f.c*z)
      else this.xyz.push(x,y,z)
      this.normals.push(nx,ny,nz)
      this.colors.push(r,g,blue,255)
    }
    this.triangles.push(first,first+1,first+2)
    if(d)this.triangles.push(first,first+2,first+3)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:number){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,k=z-d/2
    this.face(color,[l,b,f],[r,b,f],[r,t,f],[l,t,f])
    this.face(color,[r,b,k],[l,b,k],[l,t,k],[r,t,k])
    this.face(color,[l,t,f],[r,t,f],[r,t,k],[l,t,k])
    this.face(color,[l,b,k],[r,b,k],[r,b,f],[l,b,f],.75)
    this.face(color,[r,b,f],[r,b,k],[r,t,k],[r,t,f],.91)
    this.face(color,[l,b,k],[l,b,f],[l,t,f],[l,t,k],.91)
  }
  panel(x:number,y:number,z:number,w:number,h:number,color:number){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2
    this.face(color,[l,b,z],[r,b,z],[r,t,z],[l,t,z])
  }
  // Petit prisme d'axe arbitraire. Les sections diminuent vers la cime des arbres.
  rod(a:XYZ,b:XYZ,r:number,color:number,end=r,n=6){
    const u=unit(sub(b,a))
    const h=unit(cross(u,Math.abs(u[1])>.99?[0,0,1]:[0,1,0])),v=cross(u,h)
    const point=(base:XYZ,t:number,radius:number):XYZ=>[
      base[0]+radius*(cos(t)*h[0]+sin(t)*v[0]),
      base[1]+radius*(cos(t)*h[1]+sin(t)*v[1]),
      base[2]+radius*(cos(t)*h[2]+sin(t)*v[2])]
    let left=point(a,0,r),right=point(b,0,end)
    for(let i=1;i<=n;i++){
      const t=i*2*PI/n,l=point(a,t,r),k=point(b,t,end)
      this.face(color,left,l,k,right)
      left=l;right=k
    }
  }
  oval(x:number,y:number,z:number,w:number,h:number,d:number,color:number,n=7){
    const point=(t:number,k:number,height:number):XYZ=>[x+w*cos(t)*k,y+h*height,z+d*sin(t)*k]
    for(let i=0;i<n;i++){
      const t=i*2*PI/n,next=t+2*PI/n
      const a=point(t,.85,-.52),b=point(next,.85,-.52),c=point(next,.91,.39),e=point(t,.91,.39)
      this.face(color,a,b,[x,y-h,z],undefined,.83)
      this.face(color,b,a,e,c)
      this.face(color,e,[x,y+h,z],c)
    }
  }
  cable(a:XYZ,b:XYZ,height:number,color:number){
    let last=a
    for(let i=1;i<=12;i++){
      const t=i/12
      const next:XYZ=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-height*t*(1-t)*4,a[2]+(b[2]-a[2])*t]
      this.rod(last,next,.018,color,.018,3)
      last=next
    }
  }
  get size(){return this.triangles.length/3}
  build(app:pc.Application,root:pc.Entity,name:string,material:pc.StandardMaterial,shadows=true,uvs?:number[]){
    const mesh=new pc.Mesh(app.graphicsDevice)
    mesh.setPositions(this.xyz);mesh.setNormals(this.normals)
    if(uvs)mesh.setUvs(0,uvs)
    mesh.setColors32(new Uint8ClampedArray(this.colors));mesh.setIndices(this.triangles);mesh.update()
    const node=new pc.Entity(name)
    root.addChild(node)
    node.addComponent('render',{meshInstances:[new pc.MeshInstance(mesh,material)],castShadows:shadows,receiveShadows:shadows})
    this.xyz=[];this.normals=[];this.triangles=[];this.colors=[]
    return node
  }
}
export function paint(emissive=false){
  const paint=new pc.StandardMaterial()
  paint.diffuse.set(1,1,1)
  paint.diffuseVertexColor=true
  paint.cull=pc.CULLFACE_NONE
  paint.gloss=.02
  if(emissive){
    paint.emissive.set(.93,.93,.93)
    paint.emissiveVertexColor=true
    paint.diffuse.set(0,0,0)
  }
  paint.update()
  return paint
}

// Les quelques lettres de chaque boutique sont dessinées sur une seule pancarte.
export function shopSign(app:pc.Application,root:pc.Entity,x:number,y:number,z:number,width:number,text:string,bg:string,backlit=false){
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=96
  const c=canvas.getContext('2d')!
  c.fillStyle=bg;c.fillRect(0,0,512,96)
  c.strokeStyle='#fff6ce';c.lineWidth=3;c.strokeRect(5,5,502,86)
  c.font='bold italic 56px "Barlow Condensed",sans-serif'
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff7d6';c.fillText(text,256,48,478)
  const tex=new pc.Texture(app.graphicsDevice,{width:512,height:96,format:pc.PIXELFORMAT_SRGBA8,mipmaps:true})
  tex.setSource(canvas)
  const material=new pc.StandardMaterial()
  material.diffuseMap=material.emissiveMap=tex
  if(backlit){
    material.diffuse.set(.12,.12,.12)
    material.emissive.set(.94,.94,.94)
  }else material.emissive.set(.32,.32,.32)
  material.update()
  const e=new pc.Entity(text)
  root.addChild(e)
  e.setLocalScale(width,width*.1875,.07);e.setLocalPosition(x,y,z)
  e.addComponent('render',{type:'box',castShadows:false,material})
  root.once('destroy',()=>{material.destroy();tex.destroy()})
}
