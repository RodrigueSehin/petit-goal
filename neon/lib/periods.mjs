// Périodes des classements (plan produit, phase 3), en temps universel, qui
// est aussi l'heure d'Abidjan. Chaque période est un intervalle [début, fin) :
//   week, month   les 7 ou 30 derniers jours (glissants)
//   all           depuis le début
//   season        la saison en cours : un trimestre civil (janvier, avril, juillet, octobre)
//   weekend       le tournoi du week-end : du vendredi 18 h au lundi 0 h ; avant
//                 vendredi 18 h, c'est le week-end précédent qui s'affiche
//   kings         le mois civil en cours, pour le ROI DU QUARTIER
const DAY=86400000
export const PERIODS=['week','month','all','season','weekend','kings']

export function seasonOf(now=new Date()) {
  const q=Math.floor(now.getUTCMonth()/3)
  return {id:now.getUTCFullYear()+'-T'+(q+1),since:new Date(Date.UTC(now.getUTCFullYear(),q*3,1)),until:new Date(Date.UTC(now.getUTCFullYear(),q*3+3,1))}
}

export function weekendOf(now=new Date()) {
  const monday=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())-((now.getUTCDay()+6)%7)*DAY
  let friday=monday+4*DAY+18*3600000
  if (now.getTime()<friday) friday-=7*DAY
  return {id:new Date(friday).toISOString().slice(0,10),since:new Date(friday),until:new Date(friday+2*DAY+6*3600000)}
}

export function range(period,now=new Date()) {
  if (period==='week') return {since:new Date(now.getTime()-7*DAY),until:null}
  if (period==='month') return {since:new Date(now.getTime()-30*DAY),until:null}
  if (period==='all') return {since:new Date(0),until:null}
  if (period==='season') return seasonOf(now)
  if (period==='weekend') return weekendOf(now)
  if (period==='kings') return {id:now.toISOString().slice(0,7),since:new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)),until:new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,1))}
  return null
}

// Il faut au moins cinq matchs comptés pour être roi d'un quartier ou champion de saison.
export const ELIGIBLE=5
