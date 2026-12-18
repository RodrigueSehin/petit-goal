import { progress,chargeAt } from './visual.ts'
import type { Match } from '../match.ts'
import { catalog,type Signature } from './catalog.ts'

// Tracés au trait dans un repère de 24 unités. La pointe regarde vers la
// droite, avant rotation dans la direction du dernier segment projeté.
const ink=[
  'M-7 11 1 0H-6L5-11 2-2H8Z',
  'M-11 8Q-4-10 9-7M-7 10Q-1-3 11-5',
  'M-12-6-6 0-12 6M-4-6 2 0-4 6M4-6 10 0 4 6',
  'M-10-5 9-3M-6 0H12M-8 6 9 3',
  'M0-10Q10 0 0 10M-6-8Q0 0-6 8M6-8Q12 0 6 8',
  'M-7 9Q-12-12 9-8Q9 7-7 9L5-5',
  'M-2 9C-13 8-8-11 3-9S9 10-2 9ZM-10 3L11-4',
  'M-9 6Q-12 2-6 0Q-8-9-1-5Q5-10 7-2Q13 3 8 6Z',
  'M-9-1Q-5-13 9-5L11 1 6 0Q0 0-2 3L-7 9-5 2-11 1Z M2-7 0-1M-3-6-5 0',
  'M-10-6-3 7 0-10 3 7 10-5M-12 10H12',
  'M-11 6Q-3-13 10-6Q3-1 11 6Q3 2 1 7Z',
  'M-7 8-9 1-6-7-2-5-3 2ZM3 2 5-6 9-7 10-1 8 5Z',
  'M-11-5Q-3-10 6-5M-6 0Q0-6 11 0M-11 7Q-4 1 7 6',
  'M0-10 7-4 6 5 0 10-6 5-7-4ZM-6 4 5-5M6 4-5-5',
  'M0-11-6-4H-3L-9 3H-5L-11 8H11L5 3H9L3-4H6Z',
  'M-9 10-5 2-8-6M-5 2 0-3V-11M0-3 6 1 10 9M6 1 8-5M0-3 1 10',
  'M-9-8Q-3-5-7 8M-3-11Q4-3-2 7M4-9Q11-3 7 11',
  'M-11 3Q-3 10 10-7L4 2Q-3 10-11 3Z',
  'M-10-5 5 10M-5-10 10 5M-10 5 5-10M-5 10 10-5M0-10 10 0 0 10-10 0Z',
  'M-10-5Q-6-10-1-5T9-5M-10 1Q-6-4-1 1T9 1M-10 7Q-6 2-1 7T9 7',
  'M-8-8H8V8H-8ZM0 6V10M6 0H10M-10 0H-6M0-6V-10',
  'M-10-5H10M-10 5H10M-6-7V7M0-7V7M6-7V7',
  'M0-10 3-3 10-3 5 2 6 9 0 5-6 9-5 2-10-3-3-3Z',
  'M8-4A9 9 0 1 0 8 4M3-6 8-4 10-9',
  'M0-12 2-2 10 0 2 2 0 12-2 2-10 0-2-2Z',
  'M-9 7 9-7 4-8M9-7 8-2M-9-7 9 7 4 8M9 7 8 2',
  'M-11 1A11 6 0 1 0 11 1A11 6 0 1 0-11 1M-5-7 0-10 5-7',
  'M-10 9Q9 7 10-9M-10 9Q-9-8 10-9',
  'M-8-8 8 8M-8 8 8-8M-5-8 8 5M-5 8 8-5',
  'M0-6A6 6 0 1 1 0 6A6 6 0 1 1 0-6M0-8V-12M0 8V12M8 0H12M-8 0H-12M6 6 9 9M-6 6-9 9M6-6 9-9M-6-6-9-9',
  'M-11-4C-10 9 8 9 11-6Q0 4-11-4Z',
  'M-10-4-1 0 9-7M-1 0H11M-1 0 8 8',
  'M-1 1Q2-4 4 0C7 8-9 8-7-2S13-11 9 5',
  'M-11 7 0-1C0-13 16-10 7-1Q4 3 0-1',
  'M-10 8Q2-17 10 7L4 4M10 7V0',
  'M-11-7Q-1-4 11-7M-8-6-6 7 5 9 8-6M-2-4-3 1',
  'M-11 6-4 2-10-5-2-2 1-11 4-3 11-6 6 1 12 5Z',
  'M-8-8H8V8H-8ZM-3-8V8M3-8V8M-8-3H8M-8 3H8',
  'M-11 6C-4-12 6-11 11 6M-10 10H10',
  'M-10 8-6-8 4-8 6-1-8 1M-2 7H11',
  'M-10 7C2 12 10 1 0 0S-2-12 10-7',
  'M7-8-10 0 7 8M0 0H12',
  'M-11 0Q0-13 11 0Q0 13-11 0ZM-3 0A3 3 0 1 0 3 0A3 3 0 1 0-3 0',
  'M-4 9-6 2-6-6Q-4-12 4-8L5 1 2 9ZM-6-3H4M-4 2H3'
]
const strokes=new Map(catalog.map((s,i)=>[s.id,ink[i]]))
const cache=new Map<string,Path2D>()
type Pixel={x:number,y:number}
const TAU=Math.PI*2

function seal(c:CanvasRenderingContext2D,s:Signature,size:number){
  if(typeof Path2D==='undefined')return
  let path=cache.get(s.id)
  if(!path){path=new Path2D(strokes.get(s.id));cache.set(s.id,path)}
  c.save()
  c.scale(size,size)
  c.lineJoin=c.lineCap='round'
  c.strokeStyle='#071C27';c.lineWidth=4.2;c.stroke(path)
  c.strokeStyle=s.color;c.lineWidth=2.1;c.stroke(path)
  c.restore()
}

export function flourish(c:CanvasRenderingContext2D,s:Signature,points:Pixel[],t:number,k:number,fade:number){
  const n=points.length
  if(n<2)return
  c.save()
  c.globalAlpha=fade*.9
  for(let i=n-2;i>0;i-=5){
    const a=points[i],b=points[i+1],f=i/n
    c.save();c.translate(a.x,a.y)
    c.rotate(Math.atan2(b.y-a.y,b.x-a.x)+Math.sin(6*t+i)*.25)
    seal(c,s,k*(.36+.7*f));c.restore()
  }
  c.restore()
}

type Point=[number,number,number]
export function signal(c:CanvasRenderingContext2D,m:Match,project:(p:Point)=>Pixel,time:number,k:number,charge:number){
  if(m.penaltyActive||m.shootout)return
  for(const p of m.players){
    const phase=progress(m,p.id)
    const preview=chargeAt(m,p.id,charge)
    const active=phase>0
    const hit=m.boostPlayer===p.id&&p.kick>0&&m.boosted
    if(!preview&&!active&&!hit)continue
    const s=m.techniques[p.id]
    const weight=preview?preview:active?Math.min(1,6*(1-phase)):p.kick/.32
    const radius=(preview?.43+.47*preview:s.kind==='keeper'?.98:.74)
    const at=project([p.x,s.kind==='keeper'?1.18:.13,p.z])
    c.save()
    c.lineCap='round'
    // Éclats projetés depuis le sol, communs aux caméras du jeu et de la galerie.
    for(let j=0;j<14;j++){
      const a=(j/14+time*.16)*TAU,phase=(j*.63+time*1.36)%1
      const dx=Math.cos(a)*radius,dz=Math.sin(a)*radius
      const y=.045+phase*weight*(s.kind==='keeper'?1.6:.44)
      const u=project([p.x+dx,y,p.z+dz]),v=project([p.x+dx*.79,y*.67,p.z+dz*.79])
      c.globalAlpha=weight*(1-phase)
      c.strokeStyle=j%4?s.color:'#fff6cf';c.lineWidth=(j%4?3:2)*k
      c.beginPath();c.moveTo(u.x,u.y);c.lineTo(v.x,v.y);c.stroke()
    }
    c.globalAlpha=Math.min(1,weight*2)
    c.translate(at.x,at.y);c.rotate(Math.sin(time*5)*.12)
    seal(c,s,k*(.76+.72*weight))
    c.restore()
    if(s.id==='top'&&preview){
      const corner=-Math.sign(m.players[p.team?2:5]?.z||1)
      const aim=project([(p.team?-1:1)*m.pitch.halfLength,m.crossbar*.84,corner*m.goalHalfWidth*.8])
      c.save();c.translate(aim.x,aim.y);seal(c,s,k);c.restore()
    }
  }
}
