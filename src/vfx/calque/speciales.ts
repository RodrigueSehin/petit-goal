// Famille « spéciales » sur le calque 2D : marque du joueur, traînée
// au trait et anneaux de charge.
import { isBallTrail } from '../../specials/visual'
import { SIGNATURES } from '../../signatures'
import { signal } from '../../specials/mark'
import { drawTrail } from '../../trail'
import type { Layer,Point } from './calque.ts'

export function createSpeciales(){
  let stroke=-1,trail:Point[]=[],left=0
  return {
    reset(){trail=[];left=0;stroke=-1},
    draw(l:Layer){
      const {c,project,m,dt,time,goal,charge,k}=l
      const b=m.ball,p=m.players[m.active]
      if(goal)return
      signal(c,m,project,time,k,charge)
      if(m.events.includes('boost')&&stroke!==m.boostPlayer){stroke=m.boostPlayer;trail=[]}
      if(m.boosted&&isBallTrail(m)){left=.19;stroke=m.boostPlayer}
      else left=Math.max(0,left-dt)
      if(left){
        if(m.boosted&&isBallTrail(m)){
          // Échantillons espacés dans le monde pour ne pas raccourcir le
          // sillage sur les écrans rapides ou dans la galerie au ralenti.
          const prev=trail[trail.length-2]
          if(prev&&Math.hypot(b.x-prev[0],b.y-prev[1],b.z-prev[2])<.24)trail.pop()
          trail.push([b.x,b.y,b.z])
          if(trail.length>16)trail.shift()
        }else trail.shift()
        drawTrail(c,trail.map(project),stroke,time,k,left/.19)
      }
      if(charge&&m.chargeTarget()===p.id){
        const at=project([b.x,.22,b.z])
        c.save();c.translate(at.x,at.y);c.rotate(time*9)
        for(let j=0;j<3;j++){
          c.strokeStyle=[SIGNATURES[p.id].color,'#fffde6',SIGNATURES[p.id].color][j]
          c.lineWidth=(2+charge*3)*k;c.beginPath()
          c.arc(0,0,(12+charge*23+j*3)*k,j*2,j*2+1.45);c.stroke()
        }
        c.restore()
      }
    }
  }
}
