// Coupe d'Abidjan (plan produit, phase 3) : une coupe par mois entre les neuf
// quartiers, entièrement asynchrone. Aucun match en direct entre quartiers :
// chaque confrontation se joue sur les points que les joueurs de chaque
// quartier gagnent en ligne pendant la semaine du tour (3 points la victoire,
// 1 le nul, matchs de la vue counted_sides). Rien n'est stocké : tout se
// recalcule à partir des matchs confirmés.
//
// Un tour par semaine, en temps universel (l'heure d'Abidjan) :
//   jours 1-7   barrage        8e contre 9e
//   jours 8-14  quarts         1-(8/9), 4-5, 3-6, 2-7
//   jours 15-21 demi-finales
//   jours 22-fin finale
// Les têtes de série viennent du classement du mois précédent (points, puis
// différence de buts, puis buts, puis ordre des quartiers). Égalité dans un
// tour : la différence de buts, puis la meilleure tête de série.
export const ROUND_IDS=['playoff','quarters','semis','final']
const DAYS=[1,8,15,22]
export const QUARTIERS=9
const zero=()=>({points:0,played:0,diff:0,goals:0})

export const monthId=date=>date.toISOString().slice(0,7)
export const shiftMonth=(id,delta)=>{
  const [y,m]=id.split('-').map(Number),d=new Date(Date.UTC(y,m-1+delta,1))
  return monthId(d)
}

/** Bornes des quatre tours d'un mois : [{since, until}]. */
export function roundWindows(id) {
  const [y,m]=id.split('-').map(Number),next=new Date(Date.UTC(y,m,1))
  return DAYS.map((day,i)=>({since:new Date(Date.UTC(y,m-1,day)),until:i===3?next:new Date(Date.UTC(y,m-1,DAYS[i+1]))}))
}

/** Tour (0 à 3) d'un match daté du jour `day` du mois : utilisé par la requête SQL. */
export const bucketOfDay=day=>day<8?0:day<15?1:day<22?2:3

const better=(a,b)=>a.points-b.points||a.diff-b.diff||a.goals-b.goals

/** Quartiers classés d'après les totaux d'un mois (indice du quartier → 4 tours). */
export function seedsFrom(totals) {
  const sum=q=>(totals?.[q]??[]).reduce((t,r)=>({points:t.points+r.points,played:t.played+r.played,diff:t.diff+r.diff,goals:t.goals+r.goals}),zero())
  return Array.from({length:QUARTIERS},(_,q)=>q).sort((a,b)=>better(sum(b),sum(a))||a-b)
}

/**
 * Coupe d'un mois. totals : {quartier: [tour0, tour1, tour2, tour3]} de ce mois,
 * previous : totaux du mois précédent (pour les têtes de série), now : l'instant.
 */
export function edition(id,totals,previous,now=new Date()) {
  const seeds=seedsFrom(previous),windows=roundWindows(id)
  const status=i=>now>=windows[i].until?'done':now>=windows[i].since?'live':'soon'
  const team=(seed)=>seed==null?null:{seed:seed+1,quartier:seeds[seed]}
  const score=(i,t)=>t?{...zero(),...(totals?.[t.quartier]?.[i]??{})}:null
  // Un tour : chaque confrontation donne ses deux équipes, leurs points et le vainqueur.
  const play=(i,pairs)=>pairs.map(([a,b])=>{
    const open=status(i)!=='soon'||(a&&b)
    const sa=a&&b&&status(i)!=='soon'?score(i,a):null,sb=a&&b&&status(i)!=='soon'?score(i,b):null
    let winner=null
    if (a&&b&&status(i)!=='soon') winner=(better(sa,sb)||b.seed-a.seed)>=0?a:b
    return {a:a&&{...a,...(sa??{})},b:b&&{...b,...(sb??{})},winner:winner?.quartier??null,provisional:winner!=null&&status(i)==='live',open}
  })
  const pickWinner=tie=>tie.winner==null?null:(tie.a?.quartier===tie.winner?{seed:tie.a.seed,quartier:tie.winner}:{seed:tie.b.seed,quartier:tie.winner})
  const rounds=[]
  const add=(i,pairs)=>rounds.push({id:ROUND_IDS[i],since:windows[i].since.toISOString(),until:windows[i].until.toISOString(),status:status(i),ties:play(i,pairs)})
  const winnerOf=(r,k)=>status(r)==='done'?pickWinner(rounds[r].ties[k]):null
  add(0,[[team(7),team(8)]])
  const slot=winnerOf(0,0)
  add(1,[[team(0),slot],[team(3),team(4)],[team(2),team(5)],[team(1),team(6)]])
  add(2,[[winnerOf(1,0),winnerOf(1,1)],[winnerOf(1,2),winnerOf(1,3)]])
  add(3,[[winnerOf(2,0),winnerOf(2,1)]])
  const final=rounds[3]
  return {id,seeds,rounds,champion:final.status==='done'?final.ties[0].winner:null}
}
