import type {Pitch} from './match.ts'

// Tonte croisée du parc de Casablanca. Deux passages du rouleau laissent
// quatre intensités de vert et une lisière plus sombre hors de la touche.
export function atlasTurf(c:CanvasRenderingContext2D,pitch:Pitch,px:number,rand:()=>number){
  const {halfLength:X,halfWidth:Z}=pitch,{width:w,height:h}=c.canvas
  const grass=c.getImageData(0,0,w,h),data=grass.data
  for(let i=0;i<data.length;i+=4){
    const x=((i>>2)%w-w/2)/px,z=(Math.floor((i>>2)/w)-h/2)/px
    const border=Math.max(Math.abs(x)-X,Math.abs(z)-Z)
    if(border>1.35)continue
    const dx=6*x/X,dz=4*z/Z
    const cut=(Math.floor(dx+dz)&1)*15+(Math.floor(dx-dz)&1)*11
    const pigment=border>.15?1:border>0?14:cut
    const blades=rand()*12-6+1.7*Math.sin(5*x+z)
    data[i]+=pigment*1.03+blades
    data[i+1]+=14+pigment+.89*blades
    data[i+2]+=.47*pigment+.57*blades
  }
  c.putImageData(grass,0,0)
  // Rosace tondue dans le rond central et frise de zellige en retrait
  // derrière la ligne de touche. Le seul blanc est celui du marquage.
  const star=(x:number,z:number,r:number,paint:string)=>{
    c.beginPath()
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8,k=i%2?r*.706:r
      c.lineTo(x+k*Math.cos(angle),z+k*Math.sin(angle))
    }
    c.closePath();c.fillStyle=paint;c.fill()
  }
  star(0,0,2.43,'#0e514d43')
  star(0,0,1.99,'#baf69f2d')
  star(0,0,1.18,'#0b4f423e')
  for(const s of [-1,1]){
    c.fillStyle='#194e43'
    c.fillRect(-X-3,s*(Z+1.35),2*X+6,s*1.84)
    c.fillStyle='#dbb55f'
    c.fillRect(-X-3,s*(Z+1.6),2*X+6,s*.054)
    for(let j=-X-2;j<=X+2;j++){
      star(j,s*(Z+2.29),.435,j%2?'#359076':'#be9556')
      star(j,s*(Z+2.29),.276,'#184e42')
    }
  }
}

// Brins orientés du gros plan. Même superposition à mi-intensité que la terre.
export function blades(c:CanvasRenderingContext2D){
  const {width:w,height:h}=c.canvas
  let seed=8543
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  c.fillStyle='#bcbcbc';c.fillRect(0,0,w,h)
  for(const tone of ['#375d476c','#eff8b982']){
    c.beginPath();c.strokeStyle=tone;c.lineWidth=1.25
    for(let i=0;i<3700;i++){
      const x=w*rand(),z=h*rand()
      c.moveTo(x,z);c.lineTo(x+rand()*1.7-.6,z-1-4*rand())
    }
    c.stroke()
  }
  return c
}
