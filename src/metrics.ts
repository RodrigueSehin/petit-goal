import {bi} from './i18n.ts'
import { Vec3, type Application,type CameraComponent } from 'playcanvas'
import type { FootLock } from './grounding'

export function measurements(app:Application,cam:CameraComponent){
 const panel=document.createElement('aside')
 panel.style.cssText='position:fixed;z-index:19;left:7px;bottom:7px;background:#021920df;color:white;font:12px/1.4 monospace;padding:6px;white-space:pre;pointer-events:none'
 const dots=[0,1].map(()=>{
   const dot=document.createElement('span')
   dot.style.cssText='position:fixed;inset:-4px auto auto -4px;width:8px;height:8px;border-radius:100%;outline:1px solid black'
   panel.appendChild(dot)
   return dot
 })
 const line=document.createTextNode('')
 panel.appendChild(line);document.body.appendChild(panel)
 const v=new Vec3()
 let seconds=0,total=0,n=0,ms=0,display=0,prev=0,slow=0
 const frames:number[]=[]
 return {
  hide(){panel.hidden=true;prev=0},
  sample(legs:{lock:FootLock}[]){
    for(const [i,l] of legs.entries()){
      cam.worldToScreen(l.lock.previous,v)
      dots[i].style.transform='translate('+v.x+'px,'+v.y+'px)'
      dots[i].style.background=l.lock.locked?'#1eff72':'#ff673e'
    }
  },
  record(cpu:number){
    const now=performance.now(),delta=now-prev
    prev=now;panel.hidden=false
    if(document.hidden||delta>1000||delta<=0||seconds>=120)return
    seconds+=delta/1000;n++;ms+=cpu;frames.push(delta)
    if(delta>20)slow++
    if(now-display>400||seconds>=120){
      total=n/seconds
      line.textContent=seconds.toFixed(1)+' / 120 s  ·  '+total.toFixed(1)+bi(' i/s  ·  ',' fps  ·  ')+(1000/total).toFixed(2)+bi(' ms/image\n',' ms/frame\n')+
       'Poses '+(ms/n).toFixed(2)+' ms  ·  '+app.stats.drawCalls.total+bi(' appels  ·  ',' draw calls  ·  ')+(slow*100/n).toFixed(1)+' % > 20 ms'
      if(seconds>=120)line.textContent+='\nP95 '+frames.sort((a,b)=>a-b)[Math.floor(n*.95)].toFixed(1)+' ms'
      display=now
    }
  }
 }
}
