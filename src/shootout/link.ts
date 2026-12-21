import type { Input,Match,Side } from '../match.ts'
import {sideOf} from '../squads.ts'
import {cleanDive,cleanShot,keeperAt,newSpot,type Spot} from './physics.ts'
import type {Attempt} from './series.ts'

const int=(v:number,max:number)=>Number.isInteger(v)&&v>=0&&v<=max
const point=(v:{x:number;y:number;z:number})=>v&&[v.x,v.y,v.z].every(n=>Number.isFinite(n)&&Math.abs(n)<40)
export function orderChange(g:Match,team:Side,from:number,to:number){
  if(!g.series.intro||!int(team,1))return
  const max=g.series.order[team].length-1
  if(!int(from,max)||!int(to,max))return
  const a=g.series.order[team].slice()
  a.splice(to,0,a.splice(from,1)[0])
  g.series.arrange(team,a)
}
// Ces messages accompagnent les images du match. Ne jamais envoyer la cible
// libre de l'attaquant, même lorsque les deux participants partagent un LAN.
export function situation(g:Match,delivered?:Spot){
  const s=g.spot,t=g.series
  const action=s&&s.committed&&s!==delivered
  return {
    ticks:t.ticks,first:t.first,intro:t.intro,early:t.early,order:t.order,
    history:t.history.map(h=>[h.team,h.player,h.keeper,h.result]),
    report:g.phase==='end'||t.intro?g.report.data:undefined,
    kick:s?{team:s.team,player:s.player,keeper:s.keeper,tick:s.tick,strike:s.strike,
      entry:s.entry,skipped:s.skipped,shot:action?s.shot:undefined,human:s.human,dive:s.dive,line:s.line,feint:s.feint,feintTick:s.feintTick,cue:s.cue,
      post:s.post,contact:s.contact,result:s.result,spin:s.spin,committed:s.committed,
      seed:s.strike>=0&&s.tick>=s.strike?g.strikeSeed:undefined}:null,
  }
}
type Packet=ReturnType<typeof situation>
export function applySituation(g:Match,d:Packet){
  const player=(id:number,side:number)=>int(id,g.players.length-1)&&sideOf(id)===side
  if(!d||!int(d.first,1)||!int(d.ticks,504)||!Array.isArray(d.order)||d.order.length!==2||
    !d.order.every((a,j)=>Array.isArray(a)&&a.length===g.series.order[j].length&&new Set(a).size===a.length&&a.every(id=>player(id,j)))||
    !Array.isArray(d.history)||d.history.length>20||
    !d.history.every(a=>Array.isArray(a)&&a.length===4&&int(+a[0],1)&&typeof a[0]==='number'&&player(+a[1],a[0])&&
      typeof a[1]==='number'&&typeof a[2]==='number'&&player(a[2],1-a[0])&&['miss','goal','save'].includes(String(a[3]))))return false
  const k=d.kick
  if(k&&(!int(k.team,1)||!player(k.player,k.team)||!player(k.keeper,1-k.team)||
    !int(k.entry??0,300)||!int(k.tick,4096)||!int(k.strike+1,1500)||!Number.isFinite(k.line)||Math.abs(k.line)>2||
    (k.feintTick!==undefined&&!int(k.feintTick+300,k.tick+300))||!Number.isFinite(k.cue)||!Number.isFinite(k.spin)||![null,'miss','goal','save'].includes(k.result)||
    k.contact&&(!point(k.contact)||!int(k.contact.tick,4096)||!['catch','tip','brush','parry'].includes(k.contact.kind)||
      !['left','right'].includes(k.contact.hand))))return false
  if(d.report)g.report.data=d.report
  const t=g.series
  t.ticks=d.ticks;t.first=d.first;t.intro=!!d.intro;t.early=!!d.early
  t.order=d.order
  t.history=d.history.map(([team,player,keeper,result])=>({team,player,keeper,result} as Attempt))
  if(k){
    // Le canal des décisions est fiable et ordonné. Une synchronisation
    // complète renvoie aussi la frappe si la connexion vient de reprendre.
    const prior=g.spot
    const retained=prior&&k.strike>=0&&prior.strike===k.strike&&prior.player===k.player&&k.tick>=prior.tick
    const shot=k.shot?cleanShot(k.shot):retained?prior.shot:newSpot(k.team,k.player,k.keeper).shot
    const s:Spot={...newSpot(k.team,k.player,k.keeper),...k,shot,
      dive:k.dive?{...cleanDive(k.dive,k.tick),tick:int(k.dive.tick!,4096)?k.dive.tick:k.tick}:null}
    const pose=keeperAt(s,g.pitch)
    s.left=pose.left;s.right=pose.right
    if(k.seed!==undefined&&int(k.seed,0xffffffff))g.strikeSeed=k.seed
    g.spot=s
  }else g.spot=null
  return true
}
export function kickCommand(g:Match,side:Side,i:Input){
  const s=g.spot
  if(!s||s.result||g.series.intro||g.options.duo!=='versus')return {}
  if(i.skipEntry&&s.entry&&g.series.history.length)return {skipEntry:true}
  if(side===s.team)return i.shot&&s.strike<0?{shot:cleanShot(i.shot)}:{}
  return {dive:i.dive?cleanDive(i.dive,s.tick):undefined,feint:i.feint===true}
}
