import * as pc from 'playcanvas'
import {Scenery,type XYZ} from './scenery.ts'
const {sin,cos,PI}=Math
// Quatre brosses en niveaux de gris. L'axe du rameau va de gauche à droite.
// La couleur vient du sommet, les nervures et l'opacité du même échantillon.
function leafletMap(device:pc.GraphicsDevice){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')!
  let seed=19781
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const gray=(v:number)=>'rgb('+v+','+v+','+v+')'
  function vein(x:number,y:number,u:number,v:number,w:number,light:number){
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=gray(light);c.lineWidth=w;c.stroke()
  }
  function blade(x:number,y:number,u:number,v:number,w:number,k:number,tone:number){
    const dx=u-x,dy=v-y,r=w/Math.hypot(dx,dy)
    const midX=(x+u)/2-k*dy,midY=(y+v)/2+k*dx
    c.beginPath();c.moveTo(x,y)
    c.quadraticCurveTo(midX-r*dy,midY+r*dx,u,v)
    c.quadraticCurveTo(midX+r*dy,midY-r*dx,x,y)
    c.fillStyle=gray(tone);c.fill()
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(midX,midY,u,v)
    c.lineWidth=1.63;c.strokeStyle=gray(Math.min(255,tone+42));c.stroke()
  }
  for(let k=0;k<4;k++){
    c.save()
    c.translate(k%2*256,Math.floor(k/2)*256)
    c.beginPath();c.rect(3,3,250,250);c.clip()
    vein(1,128,246,128,k===1?9:5,172)
    for(const side of [-1,1]){
      if(k===0)for(let n=0;n<31;n++){
        const u=n/31,x=12+u*227,w=23+sin(PI*(.15+u*.87))*82
        blade(x,128,Math.min(253,x+Math.min(44,w*.47)),128+side*w*(.81+.33*next()),8+next()*7,-side*.12,152+Math.floor(next()*100))
      }
      if(k===1)for(let n=0;n<6;n++){
        const x=16+n*35,y=128+side*(41+46*next())
        vein(x,128,x+47,y,4.1,158)
        for(let j=0;j<9;j++){
          const u=next(),a=x+47*u,b=128+(y-128)*u
          blade(a,b,a+42*next()+22,b+side*(next()*83-25),24+next()*14,.089,146+Math.floor(next()*105))
        }
      }
      if(k===2)for(let n=0;n<14;n++){
        const x=4+n*16,y=128+side*Math.min(97,36+84*next())*(1-n*.038)
        vein(x,128,x+39,y,4,193)
        for(let j=0;j<18;j++){
          const u=j/18,a=x+39*u,b=128+(y-128)*u
          vein(a,b,a+next()*41-14,b+side*(15+next()*18),3+next()*3,Math.floor(158+next()*90))
        }
      }
      if(k===3)for(let n=0;n<15;n++){
        const x=11+n*15,y=128+side*(32+next()*66)*(1-n*.025)
        blade(x,128,x+22+next()*24,y,19+next()*11,.11,165+Math.floor(88*next()))
      }
    }
    c.restore()
  }
  const map=new pc.Texture(device,{name:'Ramures',width:512,height:512,format:pc.PIXELFORMAT_SRGBA8,mipmaps:true,anisotropy:2})
  const pixels=map.lock() as Uint8Array
  pixels.set(c.getImageData(0,0,512,512).data)
  map.unlock()
  return map
}

export class Foliage{
  readonly geometry=new Scenery()
  private uv:number[]=[]
  stripe(k:number,col:number,a:XYZ,b:XYZ,side:XYZ,start=0,end=1){
    const edge=(at:XYZ,t:number):XYZ=>[at[0]+side[0]*t,at[1]+side[1]*t,at[2]+side[2]*t]
    this.geometry.face(col,edge(a,-1),edge(b,-1),edge(b,1),edge(a,1))
    const u=k%2*.5,v=Math.floor(k/2)*.5,l=u+.006+.488*start,r=u+.006+.488*end
    this.uv.push(l,v+.006,r,v+.006,r,v+.494,l,v+.494)
  }
  // Une palme se courbe selon trois segments. Les UV suivent la même nervure.
  crown(x:number,y:number,z:number,h:number,beach:boolean){
    const n=beach?16:18
    for(let i=0;i<n;i++){
      const a=x*.41+i*2.4,raised=i%4===0,dx=cos(a),dz=sin(a)
      const r=h*(raised?.22:.42)*(1+.14*sin(i*3.8+x))
      const rise=raised?1.74:1.09,drop=raised?1.52:-.74+sin(a*6)*.77
      const p=(u:number):XYZ=>[x+dx*u*r,y+drop*u+4*rise*u*(1-u),z+dz*u*r]
      const half=r*(raised?.29:.21),side:XYZ=[dz*half,half*.4*sin(a*3),-dx*half]
      for(let j=0;j<3;j++)this.stripe(0,[0x839b35,0x4e7922,0x386620,0x5d892c][i%4],p(j/3),p((j+1)/3),side,j/3,(j+1)/3)
    }
  }
  pine(x:number,y:number,z:number,h:number){
    const levels=h>4.3?7:5
    for(let j=0;j<levels;j++){
      const t=j/levels,spread=h*(.232-.158*t)
      for(let k=0;k<5;k++){
        const a=k*1.257+j*1.418+x*.8,r=spread*(.88+.31*sin(a*3))
        const u=y+h*(.29+.63*t)
        this.stripe(2,[0x285834,0x2c6837,0x326329,0x4e7232,0x537d37][(k+j)%5],
          [x,u,z],[x+r*cos(a),u+r*(.53*t-.33+.23*sin(a)),z+r*sin(a)],
          [r*.42*sin(a),r*.39,-r*.42*cos(a)])
      }
    }
    this.stripe(2,0x608639,[x,y+h*.76,z],[x,y+h*1.07,z],[h*.086,0,h*.035])
  }
  bush(x:number,y:number,z:number,r:number,k=1){
    for(let j=0;j<9;j++){
      const a=x+j*2.4,dx=cos(a),dz=sin(a),b=sin(a*3)*.39
      this.stripe(k,[0x486827,0x507f2a,0x688c21,0x386220,0x58792a][j%5],[x,y,z],
        [x+dx*r*1.26,y+r*(b+.45),z+dz*r*1.26],[dz*r*.47,r*.57,-dx*r*.47])
    }
  }
  build(app:pc.Application,root:pc.Entity,flutter:pc.StandardMaterial){
    if(!this.geometry.size)return
    const mat=flutter.clone()
    if(typeof document!=='undefined'){
      const map=leafletMap(app.graphicsDevice)
      mat.diffuseMap=mat.opacityMap=map
      mat.opacityMapChannel='a'
      mat.alphaTest=.37
      root.once('destroy',()=>map.destroy())
    }
    mat.update()
    root.once('destroy',()=>mat.destroy())
    this.geometry.build(app,root,'Feuillages',mat,false,this.uv)
  }
}
