// Famille « interface » sur le calque 2D : bulles du public.
import { crowd } from '../../neighborhood'
import { penaltyCaption } from '../../penalty'
import type { Caption } from '../../sound'
import { clamp,type Layer } from './calque.ts'

export function createInterface(){
  let fan=-1,prior:Caption|null=null
  return {
    bulles(l:Layer){
      const {c,project,m,goal,w,h,speech}=l
      const b=m.ball
      if(!speech)return
      const visible=(goal>0&&goal<.69)||m.penaltyActive?[]:crowd.map((v,i)=>({...project(v),i}))
        .filter(o=>crowd[o.i][0]*speech.x>0&&o.x>35&&o.x<w-35&&o.y>33&&o.y<h*.84)
      const near=visible.sort((a,b)=>Math.abs(crowd[a.i][0]-speech.x)-Math.abs(crowd[b.i][0]-speech.x))[0]
      const at=prior===speech?visible.find(o=>o.i===fan)??near:near
      fan=at?.i??-1
      prior=speech
      const spot=!goal&&(m.penaltyActive||m.shootout)
      const offset=spot||!at||at.x<0||at.x>w||at.y<20||at.y>h
      const label=offset?'Public  ·  '+speech.text:speech.text
      const size=clamp(h*.023,14,22)
      c.save();c.font='700 '+size+'px "Barlow Condensed",sans-serif'
      const width=c.measureText(label).width+23,height=size*1.65
      let x=offset?(goal&&w>550?w*.24:w*.5):clamp(at!.x,width*.5+8,w-width*.5-8)
      let y=offset?(goal&&w<=550?h*.2:h*.29):Math.max(height+10,at!.y-14)
      if(y<78+height&&(w<=h||x<235||x>w-230))y=82+height
      if(spot){
        const bar=project([Math.sign(b.x)*m.pitch.halfLength,m.crossbar,0])
        const anchor=penaltyCaption(w,h,bar.y,width,height)
        x=anchor.x
        y=anchor.y
      }
      c.translate(x,y);c.rotate(-.045)
      c.fillStyle='#fff1b9';c.strokeStyle='#102e2c';c.lineWidth=2
      c.beginPath();c.roundRect(-width/2,-height,width,height,8);c.stroke();c.fill()
      if(!offset){
        c.beginPath();c.moveTo(-8,-1);c.lineTo(clamp(at!.x-x,-width*.43,width*.43),11);c.lineTo(6,-1)
        c.stroke();c.fill()
      }
      c.fillStyle='#0c3933';c.textAlign='center';c.textBaseline='middle';c.fillText(label,0,-height/2)
      c.restore()
    }
  }
}
