import type {Pitch} from './match.ts'
import {puddles,type Stadium} from './stadiums.ts'

// Cartographie métrique commune avec la simulation, à une résolution moindre
// pour les revêtements minéraux. Les reflets des flaques suivent le grand axe.
export function paintCourt(c:CanvasRenderingContext2D,pitch:Pitch,stadium:Stadium,px:number){
  const {halfLength:X,halfWidth:Z,spot,boxDepth,boxHalfWidth}=pitch
  const id=stadium.id
  let seed=id.charCodeAt(1)*2039
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const tau=Math.PI*2
  const oval=(x:number,z:number,w:number,h:number,color:string,r=0)=>{
    c.fillStyle=color;c.beginPath();c.ellipse(x,z,w,h,r,0,tau);c.fill()
  }
  const line=(points:number[],color:string,width:number)=>{
    c.strokeStyle=color;c.lineWidth=width;c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.stroke()
  }
  c.fillStyle=stadium.soil;c.fillRect(0,0,c.canvas.width,c.canvas.height)
  c.translate(c.canvas.width/2,c.canvas.height/2);c.scale(px,px)
  if(id==='naples'){
    for(let j=-60;j<60;j++)for(let i=-49;i<49;i++){
      const x=(i+(j%2)*.5)*.57,z=j*.34
      c.fillStyle=['#675e5e','#74696b','#766b67','#706469','#826e64'][Math.floor(rand()*5)]
      c.fillRect(x,z,.557,.325)
      c.fillStyle='#ffdfdb4f';c.fillRect(x,z,.54,.022)
      c.fillStyle='#332739aa';c.fillRect(x+.55,z,.025,.33)
    }
  }else if(id==='tokyo'||id==='paris'||id==='rio'||id==='london'){
    const blue=id==='tokyo',rio=id==='rio'
    c.fillStyle=blue?'#087763':rio?'#78a696':'#718089';c.fillRect(-X,-Z,X*2,Z*2)
    for(let i=0;i<12;i++){
      c.fillStyle=i%2?'#fdf9c410':'#16142b09'
      c.fillRect(-X+i*X/6,-Z,X/6,2*Z)
    }
    for(const s of [-1,1]){
      c.fillStyle=blue?'#244d75':rio?'#117e95':id==='paris'?'#467f83':'#5e6b7a'
      c.fillRect(s*X,-boxHalfWidth,-s*boxDepth,2*boxHalfWidth)
      if(id==='paris'){
        c.beginPath();c.arc(s*(X-1),0,5.5,s>0?.5*Math.PI:-.5*Math.PI,s>0?1.5*Math.PI:.5*Math.PI)
        c.lineWidth=.071;c.strokeStyle='#ffc76fbd';c.stroke()
        line([s*(X-1),0,s*(X-1.8),0],'#ffc76fbd',.08)
      }
    }
    oval(0,0,2.91,2.91,blue?'#087763':rio?'#f3cb68':'#53757e')
  }else{
    for(let i=0;i<4800;i++){
      const x=(rand()-.5)*54,z=(rand()-.5)*40
      const size=.09+rand()**4*1.42
      const grass=(id==='buenos'||id==='dschang')&&Math.abs(z)>Z-1.4+rand()*2
      const bare=id==='dschang'&&((Math.abs(x)-X+1.3)**2+z*z<11||x*x+z*z<6)
      oval(x,z,size,size*(.1+.64*rand()),grass?'#56712bc0':bare?'#ad5b37be':rand()<.5?'#fff69827':'#58272e1d',rand()*.8)
      if(id==='kribi'&&i%3===0)line([x,z,x+.45,z+.11,x+1,z+.14],'#ffe0a950',.032)
    }
    if(id==='douala')for(const [x,z,w,h] of puddles){
      oval(x,z,w+.14,h+.09,'#593029d6')
      oval(x,z,w,h,'#81a9b0')
      oval(x,z-.18*h,w*.91,h*.8,'#789292')
      for(let n=0;n<12;n++){
        const u=x+(rand()-.5)*w,v=z+(rand()-.5)*h*1.2
        line([u-.11,v,u+rand()*.42,v],'#e4f7efa8',.023)
      }
    }
  }
  for(let j=0;j<900;j++){
    const x=(rand()-.5)*2*X,z=(rand()-.5)*2*Z,a=rand()*tau
    oval(x,z,.12,.041,'#11203321',a)
    oval(x+.14*Math.cos(a),z+.14*Math.sin(a),.046,.036,'#11203324',a)
  }
  const paint=id==='kribi'?'#a94827':'#fff5dfed'
  c.strokeStyle=paint;c.lineWidth=.102;c.strokeRect(-X,-Z,2*X,2*Z)
  line([0,-Z,0,Z],paint,.087)
  for(const [x,r] of [[0,2.9],[0,.095],[spot,.09],[-spot,.09]]){
    c.beginPath();c.arc(x,0,r,0,tau);c.stroke()
  }
  for(const s of [-1,1]){
    c.strokeRect(s*X,-boxHalfWidth,-s*boxDepth,2*boxHalfWidth)
    c.beginPath();c.arc(s*(X-boxDepth),0,1.48,s>0?.5*Math.PI:-.5*Math.PI,s>0?1.5*Math.PI:.5*Math.PI);c.stroke()
    for(const z of [-Z,Z]){
      const a=Math.atan2(-z/Z,-s)
      c.beginPath();c.arc(s*X,z,.55,a-Math.PI/4,a+Math.PI/4);c.stroke()
    }
  }
  // Grain d’enrobé, de terre ou de sable. Le bruit reste fixé au terrain.
  const data=c.getImageData(0,0,c.canvas.width,c.canvas.height)
  for(let i=0;i<data.data.length;i+=4){
    const k=(rand()-.5)*(id==='kribi'?33:23)
    data.data[i]+=k;data.data[i+1]+=k;data.data[i+2]+=k
  }
  c.putImageData(data,0,0)
  return c
}
