import type {Player} from './match.ts'
import {bi} from './i18n.ts'
export const skills=['cut','step','spin','bridge','fake'] as const
export type Skill=typeof skills[number]
export type Flick={x:number;z:number;arc?:boolean}
export type Trick={actor:number;kind:Skill;ticks:number;length:number;hand:number;angle:number;won:boolean;rival:number}
export const skillNames={
  get cut(){return bi('Crochet','Cutback')},
  get step(){return bi('Passement de jambes','Stepover')},
  get spin(){return bi('Roulette','Spin')},
  get bridge(){return bi('Petit pont','Nutmeg')},
  get fake(){return bi('Feinte de frappe','Fake shot')}
}

// Le même tracé sert aux trois périphériques. La rotation accumulée permet
// de reconnaître un demi-cercle, y compris lorsqu'il franchit ±π.
export class Stroke{
  private first?:Flick
  private last=0
  private turn=0
  push(x:number,z:number){
    if(Math.hypot(x,z)<.4)return
    const a=Math.atan2(z,x)
    if(!this.first)this.first={x,z}
    else this.turn+=Math.atan2(Math.sin(a-this.last),Math.cos(a-this.last))
    this.last=a
  }
  end(keys=false){
    const result=this.first?{...this.first,arc:Math.abs(this.turn)>(keys?1.18:2.30)}:undefined
    this.first=undefined;this.turn=0
    return result
  }
  get started(){return !!this.first}
}

export function interpret(p:Player,f:Flick):Skill{
  if(f.arc)return 'spin'
  const forward=p.fx*f.x+p.fz*f.z,lateral=p.fx*f.z-p.fz*f.x
  return Math.abs(lateral)>Math.abs(forward)?'step':forward<0?'cut':'bridge'
}

export function trickFrame(t:Trick){
  const a=Math.min(1,t.ticks/t.length),wave=Math.sin(a*Math.PI),w=wave*wave
  const side=t.hand,angle=t.angle
  const turn=t.kind==='cut'?Math.PI*side*a*a*(3-2*a):0
  const lateral=side*(t.kind==='step'?Math.sin(a*2*Math.PI)*.27:t.kind==='spin'?.26*w:t.kind==='bridge'?.11*w:0)
  const run=t.kind==='bridge'?4.95:t.kind==='fake'?1.12:t.kind==='step'?2.72:2.45
  const stride=t.kind==='bridge'?.46+.27*w:t.kind==='fake'?.46-.17*w:.46
  const yaw=angle+turn
  const rot=yaw+(t.kind==='spin'?a*2*Math.PI*side:0)
  const fx=Math.cos(rot),fz=Math.sin(rot)
  const sway=side*(t.kind==='step'?Math.sin(a*2*Math.PI)*2:t.kind==='bridge'?-3*w:0)
  return {a,w,fx,fz,dx:run*Math.cos(yaw)-fz*sway,dz:run*Math.sin(yaw)+fx*sway,x:fx*stride-fz*lateral,z:fz*stride+fx*lateral}
}
