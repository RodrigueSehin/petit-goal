import type {GraphNode} from 'playcanvas'

// Les angles de tête sont déjà relatifs au bassin. La nuque et le haut
// du buste ont chacun leur propre retard, sans perturber l’IK des bras.
export function neckMotion(root:GraphNode,head:GraphNode){
 const neck=root.findByName('Neck'),shoulders=root.findByName('Spine')
 let follow=0,turn=0
 return (dt:number)=>{
  if(!neck||!shoulders)return
  const {x,y,z}=head.getLocalEulerAngles()
  const goal=Math.max(-70,Math.min(70,y))
  const reset=dt<=0||dt>.15
  follow+= (goal-follow)*(reset?1:1-Math.exp(-dt/.062))
  turn+= (follow-turn)*(reset?1:1-Math.exp(-dt/.091))
  neck.setLocalEulerAngles(.3*x,follow*.34,.31*z)
  shoulders.setLocalEulerAngles(0,turn*.081,0)
 }
}
