// Tirage indépendant du générateur du match. Le but précédent est exclu
// sans répéter le tirage, même si la source de hasard rend toujours zéro.
export function nextCelebration(previous:number,count:number,random=Math.random){
  if(count<=1)return 0
  const skip=previous>=0&&previous<count
  const pick=Math.floor(random()*(skip?count-1:count))
  return skip&&pick>=previous?pick+1:pick
}
