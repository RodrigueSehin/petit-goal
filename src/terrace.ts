import { CHANTS, recordingCity, type Reaction } from './stadiumAudio.ts'
import type { StadiumId } from './stadiums.ts'

type Position={x:number,z:number}
const eye={x:0,z:15}, right={x:1,z:0}
// L'unique caméra peut pivoter pendant le délai de réaction ou la célébration.
export function listenFrom(origin:Position,axis:Position){
  eye.x=origin.x;eye.z=origin.z
  right.x=axis.x;right.z=axis.z
}
export function spatialPan(x:number,z:number){
  const dx=x-eye.x,dz=z-eye.z
  const bearing=(dx*right.x+dz*right.z)/Math.max(1,Math.hypot(dx,dz))
  return Math.max(-.88,Math.min(.88,bearing*1.7))
}

type Cry='effort'|'joy'|'strike'
const shape:Record<Reaction|Cry,[number,number,number,number,number,number]>={
  // effectif, durée, départ, arrivée, deux formants (le « oh » descend)
  chance: [11,.72,165,335,560,1120],
  score:  [24,1.82,210,300,790,1450],
  save:   [17,1.09,265,215,710,1260],
  miss:   [20,1.01,280,130,460,900],
  special:[14,.95,185,375,540,1560],
  effort: [1,.21,140,85,430,1120],
  joy:    [1,.62,192,281,670,1350],
  strike: [1,.24,173,96,510,1390]
}

// Excitation glottique et souffle partagés par deux résonateurs vocaux.
// Mono à la source, afin de placer le groupe entier du bon côté du terrain.
export function yell(ctx:AudioContext,city:StadiumId,cue:Reaction|Cry,index:number){
  const [n,duration,from,to,low,high]=shape[cue]
  const source=cue==='effort'||cue==='joy'||cue==='strike'?city:recordingCity(city,cue,index)
  let seed=CHANTS[source].chime*89+index*47+n
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const rate=16000,length=Math.floor((duration*(.94+.065*index)+.04)*rate)
  const clip=ctx.createBuffer(1,length,rate), data=clip.getChannelData(0)
  for(let k=0;k<n;k++){
    const pitch=(.72+random()*.48)*(.93+index*.068)
    const formant=.89+random()*.22
    const a=1.93*Math.cos(2*Math.PI*low*formant/rate)
    const b=1.88*Math.cos(2*Math.PI*high*formant/rate)
    const offset=k?Math.floor(random()*rate*.16):0
    const samples=Math.floor((length-offset)*(k?.64+.36*random():1))
    let phase=random(),x=0,x1=0,y=0,y1=0
    for(let i=0;i<samples;i++){
      const t=i/samples,burst=Math.min(1,17*t,2.6*(1-t))
      phase+=((from+(to-from)*t+42*Math.min(t*4,1-t))*pitch)/rate
      const pulse=phase>=1?1:0
      phase-=pulse
      const energy=pulse+(random()-.5)*(n===1?.19:.126)
      const nextX=energy+a*x-.932*x1,nextY=energy+b*y-.884*y1
      x1=x;x=nextX;y1=y;y=nextY
      data[offset+i]+=burst*(x+.76*y)
    }
  }
  // Des claquements irréguliers restent sur le même canal que les voix.
  if(cue==='score'||cue==='save'){
    for(let k=0;k<(cue==='score'?28:11);k++){
      const offset=Math.floor((.14+.78*random())*length)
      const energy=7+13*random()
      let low=0
      for(let i=0;i<rate*.065&&i+offset<length;i++){
        const noise=random()-.5
        low+=(noise-low)*.41
        data[offset+i]+=energy*(noise-low)*Math.exp(-i/(.014*rate))
      }
    }
  }
  let peak=1
  for(let i=0;i<length;i++)peak=Math.max(peak,Math.abs(data[i]))
  for(let i=0;i<length;i++)data[i]*=.88/peak
  return clip
}

export class Terrace {
  // Réutiliser les 15 prises locales du terrain courant, quel que soit le camp.
  private city?:StadiumId
  private cache=new Map<string,AudioBuffer>()
  clip(ctx:AudioContext,id:StadiumId,cue:Reaction|Cry,index:number){
    if(id!==this.city){this.city=id;this.cache.clear()}
    const key=cue+index
    let clip=this.cache.get(key)
    if(!clip){clip=yell(ctx,id,cue,index);this.cache.set(key,clip)}
    return clip
  }
}
