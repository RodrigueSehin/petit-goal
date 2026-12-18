// Les angles de tête écrits par le jeu sont relatifs au bassin. La nuque et
// le haut du buste en reprennent une part, chacun avec son propre retard.
// La couche corps (src/corps/index.ts) appelle cette fonction une fois par
// image et applique le résultat à Neck et à Spine : aucun os n'est écrit ici.
export function nuque(){
 let follow=0,turn=0
 const out={x:0,y:0,z:0,colonne:0}
 /** `x`, `y`, `z` : angles d'Euler de la tête en degrés. Renvoie ceux de la
  * nuque et le lacet de la colonne, en degrés. */
 return (dt:number,x:number,y:number,z:number)=>{
  const goal=Math.max(-70,Math.min(70,y))
  const reset=dt<=0||dt>.15
  follow+= (goal-follow)*(reset?1:1-Math.exp(-dt/.062))
  turn+= (follow-turn)*(reset?1:1-Math.exp(-dt/.091))
  out.x=.3*x;out.y=follow*.34;out.z=.31*z;out.colonne=turn*.081
  return out
 }
}
