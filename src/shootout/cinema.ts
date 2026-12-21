import {Match} from '../match.ts'
import {BALL_RADIUS,fly,keeperAt,trajectory,type Spot} from './physics.ts'
import {composure,verdict} from './series.ts'

// Rejouer avec les mêmes tirages que Match. Le film n'a aucune référence
// modifiable vers le ballon, les scores ou les joueurs du match en cours.
export function trace(m:Match,s:Spot,seed:number){
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const sign=s.team?-1:1
  const f=trajectory(s.shot,m.pitch,composure(s.player),r,s.feint&&s.team===1&&m.options.duo!=='versus')
  const spot={...s,tick:s.strike,spin:f.spin,result:null,post:-1,contact:null} as Spot
  const b={x:sign*m.pitch.spot,y:BALL_RADIUS,z:0,vx:sign*f.vx,vy:f.vy,vz:sign*f.vz}
  const frames=[{spot:{...spot},ball:{...b}}]
  let finish=0
  for(let i=1;i<=360&&(!finish||i<=finish+160);i++){
    spot.tick++
    const result=fly(spot,m.pitch,b)
    if(result&&!finish){finish=i;spot.result=result}
    frames.push({spot:{...spot},ball:{...b}})
  }
  return {frames,finish,outcome:spot.result,contact:spot.contact}
}
const bounded=(x:number)=>Math.max(0,Math.min(1,x))
export const fade=(x:number)=>bounded(x)**2*(3-2*bounded(x))
export function reactionTime(u:number,freeze:number){
  if(u<=freeze)return 0
  const t=u-freeze
  const easing=(x:number)=>.7*.08*(bounded(x/.08)**3-.5*bounded(x/.08)**4)
  return .3*Math.min(.6,t)+easing(.08)-easing(.08-t)+easing(t-.52)+Math.max(0,t-.6)
}
export type Take={match:Match;trauma:number;zoom:number;replay:boolean;freeze:number;dt:number;age:number;decision:boolean}
export class Cinema{
  private stamp=''
  private flight?:ReturnType<typeof trace>
  private copy?:Match
  private elapsed=-1
  private last=-1
  private skipped=false
  replay=false
  private owner?:Match
  private setup(m:Match,s:Spot){
    this.owner=m
    this.copy=new Match({...m.options,seed:0})
    this.flight=trace(m,s,m.strikeSeed)
    this.elapsed=this.last=-1
    this.skipped=this.replay=false
  }
  skip(){if(this.replay)this.skipped=true}
  show(m:Match,dt:number,reduced:boolean):Take{
    const shot=m.spot
    const current={match:m,dt,trauma:0,zoom:0,replay:false,freeze:0,age:-1,decision:false}
    this.replay=false
    if(!shot||shot.strike<0||shot.tick<shot.strike||m.phase==='end'){
      this.stamp=''
      return current
    }
    const key=[shot.strike,shot.player,shot.dive?.tick,m.strikeSeed].join('/')
    if(key!==this.stamp||m!==this.owner){this.stamp=key;this.setup(m,shot)}
    const {frames,finish,contact}=this.flight!
    const elapsed=(shot.tick-shot.strike)/120
    const contactAt=contact?(contact.tick-shot.strike)/120:finish/120
    const decision=!!shot.result&&m.shootout&&verdict(m.penaltyScore,m.penaltyShots,m.options.cupRound!==undefined).over
    const impact=shot.contact||shot.result
    if(!impact)return current
    if(this.elapsed<0)this.elapsed=0
    else this.elapsed+=dt
    const age=this.elapsed
    const freeze=contact?.kind==='tip'?.06:.075
    // Montrer aussi le relevé en direct. Sur une parade latérale on
    // resserre la reprise sur le contact, dans la même pause de 3,15 s.
    const replay=!!shot.result&&(shot.result==='save'||decision&&shot.result==='goal')
    const side=replay&&!!shot.dive?.u
    const start=side?1.8:contact?.kind==='catch'?.82:.94
    const duration=side?1.22:2
    if(replay&&!this.skipped&&age>=start&&age<start+duration){
      this.replay=current.replay=true
    }
    current.decision=decision
    current.age=contact?age:-1
    if(!this.replay&&(!contact||age>(side?start:1.78)||reduced))return current
    const t=this.replay?Math.max(0,contactAt-(side?.31:.51)+(age-start)*.5):Math.min(elapsed,contactAt+reactionTime(age,freeze))
    const frame=frames[Math.min(frames.length-1,Math.round(t*120))]
    const view=this.copy!
    view.spot=frame.spot
    view.shootout=m.shootout
    view.secondHalf=m.secondHalf;view.extraTime=m.extraTime
    view.keeper=shot.keeper;view.active=m.active;view.secondActive=m.secondActive
    view.scorer=shot.team;view.goalPlayer=shot.player
    view.owner=-1;view.phase='play'
    Object.assign(view.ball,frame.ball)
    for(const p of view.players)Object.assign(p,m.players[p.id])
    view.players[shot.player].kick=Math.max(0,.32-t)
    const pose=keeperAt(view.spot,m.pitch)
    view.players[shot.keeper].z=pose.hip.z
    current.match=view
    current.dt=this.last<0?0:Math.max(0,Math.min(.05,t-this.last))
    this.last=t
    if(!reduced&&!this.replay){
      current.trauma=Math.max(0,.4-1.5*age)**2
      current.zoom=.08*fade(age/.3)*(1-fade((age-.3)/.36))
      current.freeze=1-fade(age/freeze)
    }
    return current
  }
}
