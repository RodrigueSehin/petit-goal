import type { Match } from '../match.ts'

type Device={value:number}
const devices=new WeakMap<Match,Array<Device|undefined>>()
// Les deux postes peuvent préparer un geste simultanément. La lecture de
// l'affichage ne change jamais la valeur retenue par la simulation.
export function bind(m:Match,second:boolean,d:Device){
  let local=devices.get(m)
  if(!local)devices.set(m,local=[])
  local[+second]=d
}
// Instantané Wi-Fi, sans effet sur les commandes. Les trois bits de poids
// fort identifient le joueur, y compris un gardien appelé sans ballon.
const remote=new WeakMap<Match,number>()
export function chargeByte(m:Match,second:boolean){
  if(m.phase!=='play'||m.shootout||m.penaltyActive||m.spot)return 0
  const ai=m.preparation
  const load=ai?.load??devices.get(m)?.[+second]?.value??0
  if(!load)return 0
  const id=ai?.id??m.chargeTarget(second)
  if(id<0||id>7)return 0
  // Conserver le seuil sonore de 18 % malgré la quantification.
  const level=Math.round(load*31)
  return (id<<5)|(load<=.18?Math.min(5,Math.max(1,level)):Math.max(6,level))
}
export function receiveCharge(m:Match,packed:number){
  remote.set(m,packed)
}

export function chargeAt(m:Match,id:number,fallback:number){
  const packed=remote.get(m)
  if(packed&&(packed>>5)===id)return (packed&31)/31
  if(m.preparation?.id===id)return m.preparation.load
  const local=devices.get(m)
  if(id===m.chargeTarget())return local?.[0]?.value??(local?0:fallback)
  if(local?.[1]&&id===m.chargeTarget(true))return local[1].value
  return 0
}

export function progress(m:Match,id:number){
  const p=m.players[id],move=m.moves[p.team]
  if(move?.actor===id)return move.t/move.length
  if(!m.options.duo||!m.boosted||id!==m.boostPlayer)return 0
  // L'invité ne rejoue pas la physique de l'hôte. Son instantané contient
  // la dernière recharge par équipe au vingtième de seconde près.
  const s=m.techniques[id]
  if(s.kind==='pass'||s.kind==='shot')return 0
  const t=12-(p.team?m.duoPose.away:m.boostCooldown)
  return t>=0&&t<s.duration?t/s.duration:0
}

export function isBallTrail(m:Match){
  const s=m.techniques[m.boostPlayer]
  return !!s&&(s.kind==='pass'||s.kind==='shot'||s.kind==='dribble'||s.id==='fake'||s.id==='fly')
}
