// Famille « buts » sur le calque 2D : éclatement, confettis, poussière
// de glissade et lumières de la célébration.
import { clamp,type Layer } from './calque.ts'

export function buts(l:Layer){
  const {c,project,goal,w,h,k,slide,contact}=l
  if(goal>.68){
    if(slide){
      const foot=project([slide.x,.06,slide.z])
      const scale=clamp(h/500,.6,2)
      if(slide.drop>.1)for(let i=0;i<35;i++){
        const u=(goal-1.49)-(i%9)*.052
        if(u<=0||u>1.12)continue
        const x=foot.x+(i%2?1:-1)*scale*(36+u*(90+i*4))
        const y=foot.y+scale*(14-Math.sin(u*2.79)*(17+i%7*9))
        const r=(6+u*(27+i%4*12))*scale
        const color=c.createRadialGradient(x,y,0,x,y,r)
        color.addColorStop(0,'rgba(255,207,134,'+(.42*(1-u/1.12))+')')
        color.addColorStop(1,'#e0995400')
        c.fillStyle=color;c.fillRect(x-r,y-r,r*2,r*2)
      }
      c.save();c.globalCompositeOperation='lighter'
      for(let i=0;i<47;i++){
        const x=w*((i*.347+.02*goal)%1)
        const y=h*((i*.231+1-.052*goal)%1)
        const radius=k*(1.5+i%6)
        c.globalAlpha=(.18+.16*Math.sin(i+5*goal))*(Math.abs(x-w/2)<w*.14?.25:1)
        c.fillStyle=i%3?'#ffed92':'#ffddb9'
        c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fill()
      }
      c.restore()
    }
  }
  if(goal&&goal<.62&&contact){
    const {x,y}=project(contact)
    const progress=clamp((goal-.056)/.52,0,1),radius=Math.min(w,h)
    c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
    for(let i=0;i<34;i++){
      c.rotate(2.39996)
      const size=radius*(.092+(.32+i%4*.09)*progress)
      c.globalAlpha=Math.sin(progress*Math.PI)*.71
      c.fillStyle=['#ffb92a','#fffce9','#58ecb7'][i%3]
      c.beginPath();c.moveTo(size,0)
      c.lineTo(size*(1.13+i%5*.13),-k*(2+i%3));c.lineTo(size*1.08,k)
      c.closePath();c.fill()
    }
    c.restore()
  }
  if(goal>=.86&&goal<3.48&&contact){
    c.save()
    for(let i=0;i<48;i++){
      const t=(goal-.86)*.61-(i%11)*.046
      if(t<0||t>1)continue
      const side=i%2?-1:1
      const x=w*(.5+side*(.22+.26*(i*.383%1)+.05*Math.sin(7*t+i)))
      c.fillStyle=['#f7be1a','#ff6046','#4afdc4','#fff7b7'][i%4]
      c.globalAlpha=Math.min(1,5*(1-t))
      c.save();c.translate(x,h*(1.1*t-.04));c.rotate(i+t*9)
      c.fillRect(-4*k,0,10*k,5*k*Math.cos(i+11*t));c.restore()
    }
    c.restore()
  }
}
