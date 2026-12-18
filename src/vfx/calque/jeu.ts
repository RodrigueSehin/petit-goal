// Famille « jeu » sur le calque 2D. Tout ce qui vit sur le terrain est
// passé en 3D (src/vfx/familles/jeu*.ts) : anneau du receveur, flèche,
// lien, combos d'équipe, poussière, traces, étincelles, visée de touche.
// Il ne reste ici que la craie d'entraînement, qui est une consigne
// d'écran (Direction, § 8), et la lecture des appuis de l'animation,
// déposés dans une passerelle pure que la famille relit.
import { prints } from '../../sole.ts'
import { appuis,depose } from '../familles/jeu-appuis.ts'
import { type Layer,type Point } from './calque.ts'

export function createJeu(){
  appuis.rig=true
  return {
    reset(){},
    /** Craie d'entraînement. */
    reperes(l:Layer){
      const {c,project,m,goal,k,lesson,partner}=l
      const p=m.players[m.active]
      if(!goal&&lesson!==undefined&&lesson<6&&!m.restartKind){
        // Craie projetée dans le plan du terrain. Le repère s'efface
        // dès que la consigne est remplie ou que le ballon est en vol.
        c.save();c.lineJoin='round';c.lineCap='round'
        c.shadowColor='#003528';c.shadowBlur=3
        const mark=(path:Point[],color:string,width:number)=>{
          c.strokeStyle=color;c.lineWidth=k*width;c.beginPath()
          for(const [i,pt] of path.entries()){
            const v=project(pt)
            if(i)c.lineTo(v.x,v.y)
            else c.moveTo(v.x,v.y)
          }
          c.stroke()
        }
        const green='#7effd9',gold='#ffe444'
        if((lesson===0||lesson===3)&&m.owner===m.active){
          const target=lesson===0?-2:0
          if(p.x<target){
            for(let i=0;i<3;i++){
              const x=p.x+1.4+i*.69
              if(x>target)break
              mark([[x,.03,p.z-.38],[x+.29,.03,p.z],[x,.03,p.z+.38]],i===1?gold:'#fff9dd',4)
            }
            if(target-p.x<8){
              c.setLineDash([9*k,6*k])
              mark([[target,.04,p.z-2.4],[target,.04,p.z+2.4]],green,5)
            }
          }
        }else if((lesson===1||lesson===2)&&m.owner===m.active){
          const receiver=m.players[lesson===1?1:partner]
          if(receiver){
            const pts:Point[]=[]
            for(let j=0;j<=48;j++){
              const a=j*Math.PI/24
              pts.push([receiver.x+.86*Math.cos(a),.05,receiver.z+.86*Math.sin(a)])
            }
            mark(pts,green,3)
          }
        }else if((lesson===4||lesson===5)&&m.players[m.owner]?.team===0){
          const x=m.pitch.halfLength
          for(const side of [-1,1]){
            const z=m.goalHalfWidth*side
            mark([[x,1.86,z],[x,2.6,z],[x,2.6,z-side*.85]],gold,5)
          }
        }
        c.restore()
      }
    },
    /** Appuis posés par l'animation : relus par la famille « jeu », qui en tire poussière et traces. */
    poussiere(l:Layer){
      const {m,goal,rigs}=l
      for(const q of m.players){
        const print=prints.get(q)
        if(print)prints.delete(q)
        const shown=!!rigs[q.id]?.entity.enabled
        appuis.cache[q.id]=shown?0:1
        if(print&&shown&&!goal)depose(q.id,print.x,print.z,print.yaw)
      }
    }
  }
}
