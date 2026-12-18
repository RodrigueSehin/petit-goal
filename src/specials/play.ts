import type { Player } from '../match.ts'
import type { Signature } from './catalog.ts'

export type Move={actor:number,kind:Signature['id'],t:number,length:number,x:number,z:number,hand:number,evaded:boolean}
export function begin(p:Player,s:Signature,rival:Player):Move{
  return {actor:p.id,kind:s.id,t:0,length:s.duration,x:p.x,z:p.z,hand:Math.sign(p.z-rival.z)||(p.team?-1:1),evaded:false}
}

// Double appui, pivot, crochets et semelle passent tous par les mêmes
// accélérations et collisions que les déplacements à la manette.
export function carry(p:Player,s:Signature,m:Move){
  const u=m.t/m.length,dir=p.team?-1:1,arc=Math.sin(Math.PI*u)
  let forward=.9,side=0
  switch(m.kind){
    case 'cut':side=Math.sin(3*Math.PI*u);break
    case 'turn':side=Math.cos(Math.PI*u);break
    case 'zig':side=Math.sign(Math.sin(4*Math.PI*u));break
    case 'flip':side=Math.sin(2*Math.PI*u);break
    case 'sole':forward=1-2*Math.min(1,u*4);side=arc*.78;break
    case 'nutmeg':side=Math.cos(Math.PI*u)*.83;break
    case 'waves':forward=.65+.35*Math.cos(6*Math.PI*u);side=.41*arc;break
    case 'fake':side=1.2*Math.sin(2*Math.PI*u);break
    case 'fly':
      if(Math.hypot(p.dx,p.dz)>.3){p.dx*=1.12;p.dz*=1.12;return}
      forward=1;break
  }
  const pace=s.speed/Math.max(1,Math.hypot(forward,side))
  p.dx=dir*pace*forward
  p.dz=m.hand*pace*side
}

export function carryOffset(m:Move,ball:{x:number,z:number},p:Player){
  const u=m.t/m.length,k=Math.sin(Math.PI*u),dir=p.team?-1:1
  if(m.kind==='turn'){
    const a=2*Math.PI*u
    ball.x+=dir*.38*Math.sin(a)
    ball.z+=m.hand*.32*k*Math.cos(a)
  }
  if(m.kind==='flip')ball.z+=m.hand*.6*Math.sin(u*2*Math.PI)
  if(m.kind==='sole')ball.x-=dir*.53*k
  if(m.kind==='nutmeg'){
    ball.x+=dir*.84*k
    ball.z-=m.hand*.58*k
  }
}
