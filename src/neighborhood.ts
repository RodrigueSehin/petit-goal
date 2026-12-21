import type { Application, Entity } from 'playcanvas'
import { buildStands } from './stands.ts'
import { club } from './squads.ts'
import { buildTown } from './stadiumTown.ts'
import { HOME_STADIUM,type HomeBackdrop } from './stadiums.ts'
import { PITCH, type Match } from './match.ts'

// Le décor d’origine entoure une aire de 28 × 16. Les figurants ont
// leur propre repère pour conserver leurs proportions et leurs gestes.
export const blockX=PITCH.halfLength/14, blockZ=PITCH.halfWidth/8

export { crowd, fanSeats, focusFan } from './supporters.ts'
const {sin,cos,min}=Math

export function animateNeighborhood(root: Entity,app?: Application,home:HomeBackdrop=HOME_STADIUM) {
  const backdrop=root.children.filter(c=>!/^Fan\d+/.test(c.name)&&!/^Swift\d+/.test(c.name))
  let town:ReturnType<typeof buildTown>|undefined,selected=''
  root.setLocalScale(blockX*1.043,1,blockZ)
  const find = (name: string) => root.findByName(name) as Entity | null
  // Le GLB de la boutique contient encore ses silhouettes d'origine.
  // Conserver les ancres (scripts de vérification), sans superposer les rendus.
  for(let i=0;i<12;i++){
    const old=find('Fan'+i)
    for(const part of old?.findComponents('render')??[])part.enabled=false
  }
  let stands:ReturnType<typeof buildStands>|undefined,teams=''
  const leaves = Array.from({length:18},(_,i)=>find('Wind'+i))
  const pennants = Array.from({length:4},(_,i)=>find('Flag'+i)?.render?.meshInstances[0]?.morphInstance)
  const birds = Array.from({length:3},(_,i)=>{
    const node=find('Swift'+i)
    return {node, wings:node?.render?.meshInstances[0]?.morphInstance}
  })
  let wasGoal = false, goalStart = -10
  let reactionStart=-8
  return (time:number,cheer:boolean,m?:Match,gallery=false,accessLane=0) => {
    const id=m?.stadium??home
    const small=m?!m.hasKeepers:false
    const key=id.id+Number(small)
    if(app && selected!==key){
      town?.destroy()
      for(const part of backdrop)part.enabled=id.id==='biyem'
      town=buildTown(app,id,small)
      for(const node of town.root.children)if(/^Public [01]$/.test(node.name))node.enabled=false
      stands=undefined;teams=''
      app.fire('stadium:changed',id)
      selected=key
      goalStart=reactionStart=-10
      wasGoal=false
    }
    // Le couloir des autocars s'ouvre entre la touche et les spectateurs.
    // Les deux décors retrouvent leur position dès le retour sur la pelouse.
    if(town&&town.root.getLocalPosition().z!==-accessLane){
      town.root.setLocalPosition(0,0,-accessLane)
      root.setLocalPosition(0,0,-accessLane)
    }
    const shirts=club(0).id+'/'+club(1).id
    if(app&&town&&shirts!==teams){
      stands?.root.destroy()
      stands=buildStands(app,town.root,id.id,small)
      teams=shirts
    }
    if(m && m.events.some(e=>['post','boost','tackle','penalty','miss','out','save','dodge'].includes(e))){
      reactionStart=time
    }
    if(cheer && !wasGoal) goalStart = time
    wasGoal=cheer
    town?.update(time,time-goalStart,sin(Math.PI*min(1,(time-reactionStart)*1.83)),m)
    stands?.update(time,cheer,m,gallery)
    // Le mouvement suit une rafale qui traverse le terrain de gauche à droite.
    const sweep=sin(1.6*time)+.4*sin(time*.7)
    for(let i=0;i<leaves.length;i++) {
      const tree=leaves[i]
      if (!tree) continue
      const phase=time*(1.31+.057*(i%4))+i*1.47
      const strength=i<6 ? 1.4 : i<11 ? 3.5 : 4.2
      const gust=.57+.29*sin(.81*time+i)+.14*cos(time*3.2)
      tree.setLocalEulerAngles(strength*.48*cos(phase*1.1)*gust,strength*.57*sin(phase*.81),
        strength*(.41*sweep+sin(phase)*gust+.16*cos(phase*2.51)))
    }
    for(let i=0;i<pennants.length;i++) {
      // Seule la pointe des fanions se déplace, le câble reste tendu.
      const phase=time*3.64+i*.9+.32*sweep
      const gust=.77+.21*sin(time*1.83+i)
      pennants[i]?.setWeight(0,cos(phase)*gust)
      pennants[i]?.setWeight(1,sin(phase)*gust)
    }
    // Le vol se décale d'un oiseau à l'autre. Le retour s'effectue hors champ.
    const clock=((time+5.1)%17.4)-5.1
    for (let i=0;i<birds.length;i++) {
      const {node,wings}=birds[i]
      if (!node) continue
      const wave=clock*1.5+i*1.65
      const x=clock*8.2+2.61-i*1.51
      node.setLocalPosition(x,7.29+.48*i+.41*sin(wave),-15.6-i*1.34+1.72*cos(.56*wave))
      node.setLocalEulerAngles(6*sin(wave),10*sin(.56*wave),4*cos(wave))
      wings?.setWeight(0,.14+(.43+.36*cos(time*1.99+i))*(.5+.5*sin(time*29+i)))
    }
  }
}
