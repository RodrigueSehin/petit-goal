import { SIGNATURES } from './signatures.ts'

type Pixel={x:number,y:number}
const {sin,cos,PI}=Math

// Un même trajet projeté reçoit six motifs. Les coordonnées restent dans
// le repère de l'écran, même si la caméra pivote pendant une passe lobée.
export function drawTrail(c:CanvasRenderingContext2D,points:Pixel[],id:number,time:number,k:number,fade:number){
  const n=points.length
  if(n<2||!SIGNATURES[id])return
  const color=SIGNATURES[id].color
  const last=points[n-1], prev=points[n-2]
  const theta=Math.atan2(last.y-prev.y,last.x-prev.x)
  c.save()
  c.lineCap='round';c.lineJoin='round'
  c.shadowColor=color;c.shadowBlur=k*9
  for(let j=1;j<n;j++){
    const f=j/(n-1), a=points[j-1], b=points[j]
    c.globalAlpha=fade*(.2+f*.76)
    const bold=id===3?19:id===2?7:13
    c.strokeStyle=color;c.lineWidth=(1+bold*f)*k
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()
  }
  c.shadowBlur=0
  const tick=Math.floor(time*21)
  c.translate(last.x,last.y);c.rotate(theta)
  const line=(x:number,y:number,s:number)=>{
    c.beginPath();c.moveTo(x-s,y-s);c.lineTo(x,y);c.lineTo(x-s,y+s);c.stroke()
  }
  c.globalAlpha=.86*fade
  c.strokeStyle='#fffddd';c.lineWidth=2.1*k
  if(id===2)for(let j=0;j<3;j++)line((-20-15*j)*k,0,(11-2*j)*k)
  if(id===3||id===5)for(let j=0;j<3;j++){
    const a=(time*4+j/3)%1
    c.beginPath();c.strokeStyle=j===0?'#fff':color
    c.ellipse(-a*74*k,0,(3+5*a)*k,(8+a*21)*k,id===3?0:.4,0,PI*2);c.stroke()
  }
  c.rotate(-theta);c.translate(-last.x,-last.y)
  for(let j=1;j<n;j++){
    const f=j/(n-1), a=points[j-1], b=points[j]
    const warp=(i:number)=>{
      if(id===0)return Math.sign(sin(i*13.1+tick))*(3+8*Math.abs(cos(i*21.3+tick)))
      if(id===1)return 13*sin(i*.48+time*17)
      return 3*sin(i*.61+time*11)
    }
    c.globalAlpha=f*fade
    c.lineWidth=k*(1+2*f)
    for(const side of (id===0||id===1?[-1,1]:[0])){
      c.strokeStyle=side>0?color:'#fffbe5'
      c.beginPath()
      c.moveTo(a.x,a.y+k*side*warp(j-1))
      c.lineTo(b.x,b.y+k*side*warp(j))
      c.stroke()
    }
    if(j%2===1&&(id===4||id===5||id===3)){
      const phi=j*2.5+time*7,x=b.x+cos(phi)*13*k,y=b.y+sin(phi)*22*k
      c.fillStyle=j%4===1?color:'#fffadc'
      c.beginPath();c.ellipse(x,y,(id===4?7:3)*k,2*k,phi,0,PI*2);c.fill()
    }
  }
  c.restore()
}
