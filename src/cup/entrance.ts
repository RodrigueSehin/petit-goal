import type {Rule} from '../matchRules.ts'

// Horloge de réalisation, indépendante du temps et du générateur du match.
export type Prelude='opening'|'final'
export function preludeFor(round?:number):Prelude|undefined{
  return round===0?'opening':round===3?'final':undefined
}
export const lineupAt=6.8
export const streetZ=-14.45
const stop=2.12
export const clamp01=(x:number)=>Math.max(0,Math.min(1,x))
export function ease(x:number){const u=clamp01(x);return u*u*(3-2*u)}
export function runningTime(stage:Prelude,still:boolean){
  return still?(stage==='final'?5.8:4.6):(stage==='final'?12.8:10.8)
}

// En mouvement réduit, trois photographies de l'arrivée et un plan de groupe.
// La finale intercale une photographie du trophée.
export function shotAt(stage:Prelude,elapsed:number,still:boolean){
  const final=stage==='final'
  const t=still?(elapsed<1.1?2.11:elapsed<2.2?3.77:elapsed<3.3?5.07:
    final&&elapsed<4.5?7.95:final?12.65:10.65):elapsed
  const shot=t<2.46?'convoy':t<4.67?'home':t<lineupAt?'away':final&&t<8.84?'trophy':'teams'
  return {t,shot,street:t<lineupAt}
}
export type Shot=ReturnType<typeof shotAt>

// Chaque autocar s'immobilise au droit de son tapis. Le second finit
// de freiner un peu après le premier, sans jamais le rattraper.
export function busPath(t:number,side:number){
  const park=stop-.22*side
  const remaining=8.4*(1-clamp01(t/park))**2
  const x=(side?5.8:-5.8)-3.2-remaining
  return {x,travel:8.4-remaining,open:ease((t-park)/.45)}
}

// En Petit Goal, 2 et 5 descendent comme joueurs de champ. Les renforts
// 6 et 7 de La Santé n’occupent donc aucun rang dans le cortège.
export const entranceOrder={
  timed:[[0,1,6,2],[3,4,7,5]],
  mini:[[0,1,2],[3,4,5]]
} as const
export function walkers(frame:Shot,final:boolean,side:number,rank:number,rule:Rule='timed'){
  const line=entranceOrder[rule][side]
  const id=line[rank],sign=side?1:-1,t=frame.t
  if(frame.street){
    const speed=1.5,door=(t-3.03-rank*.83-side*.16)*speed
    // Premier appui droit devant la marche. Courbe de rayon constant
    // vers le terrain, puis marche rectiligne de l'autre côté du tapis.
    const straight=.68,radius=3.55,arc=Math.min(Math.max(0,door-straight),radius*.49)
    const angle=arc/radius,after=Math.max(0,door-straight-arc)
    const x=sign*(5.8-radius*(1-Math.cos(angle))-after*Math.sin(angle))
    const z=streetZ+1.25+Math.min(door,straight)+radius*Math.sin(angle)+after*Math.cos(angle)
    const wave=rank===0?ease((door-.8)/.76)*(1-ease((door-3.3)/1.15)):0
    return {id,visible:door>=-.8,x,z,yaw:-sign*angle,distance:door+.8,speed,wave,door}
  }
  // Raccord sur l'entrée au rond central. Les capitaines encadrent
  // le socle, le dernier joueur ferme la haie. Freinage progressif.
  const duration=(final?4.74:2.79)+rank*.12
  const u=clamp01((t-lineupAt)/duration),coast=.64
  const v=clamp01((1-u)/(1-coast))
  const speed=1.4*v
  const remaining=1.4*duration*(u<coast?(coast-u)+(1-coast)/2:(1-coast)*v*v/2)
  const drift=.04*rank
  const yaw=sign*(drift*v-.19*(1-v))
  const x=sign*(1.07+rank*1.04-remaining*Math.sin(drift))
  const z=.04-rank*.125-remaining*Math.cos(drift)
  const wave=(rank===1||rank===line.length-1)?.9*ease((u-.59)/.25):.13
  return {id,visible:true,x,z,yaw,speed,distance:1.4*duration*(1+coast)/2-remaining,wave,door:undefined}
}
