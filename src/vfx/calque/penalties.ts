// Famille « penalties » sur le calque 2D : repère au sol et cible du tireur.
import type { Layer } from './calque.ts'

export function penalties(l:Layer){
  const {c,project,m,goal,k}=l
  const b=m.ball
  if(goal)return
  if(!m.spot&&m.restartKind==='penalty'&&m.restartTeam===0){
    // Repère au sol, dans le même plan que le point de frappe.
    c.save();c.strokeStyle='#ffae35';c.lineWidth=1.5*k;c.beginPath()
    for(let j=0;j<=48;j++){
      const theta=j*Math.PI/24
      const pt=project([b.x+.66*Math.cos(theta),.032,b.z+.66*Math.sin(theta)])
      if(j)c.lineTo(pt.x,pt.y)
      else c.moveTo(pt.x,pt.y)
    }
    c.closePath();c.stroke();c.restore()
    const at=project([m.pitch.halfLength,m.crossbar*.43,m.penaltyAim])
    c.save();c.strokeStyle='#ffe131';c.lineWidth=2.7;c.shadowColor='#121313';c.shadowBlur=3
    c.beginPath();c.arc(at.x,at.y,11*k,0,Math.PI*2);c.stroke();c.fillStyle='#fff';c.fillRect(at.x-2,at.y-2,4,4)
    c.restore()
  }
}
