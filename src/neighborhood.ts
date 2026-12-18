import type { Application, Entity } from 'playcanvas'
import { buildTown } from './stadiumTown.ts'
import { STADIUMS } from './stadiums.ts'
import { PITCH, type Match } from './match.ts'

// Le décor d’origine entoure une aire de 28 × 16. Les figurants ont
// leur propre repère pour conserver leurs proportions et leurs gestes.
export const blockX=PITCH.halfLength/14, blockZ=PITCH.halfWidth/8

// Les indices suivent les appels fan() de scripts/neighborhood.py, de gauche à droite.
// Ce tableau reste stable. Chaque image actualise les coordonnées monde des bulles.
export const crowd: [number,number,number][] = [
  [-14.5461,1.9234,-10.3597],[-13.6482,1.9905,-10.0556],[-12.8007,1.9014,-10.4678],
  [-7.1248,1.9902,-10.5034],[-6.2197,1.7286,-10.08],[-5.5183,2.0292,-10.4851],
  [5.5291,2.0174,-10.407],[6.4499,1.9121,-10.1361],[7.383,1.8539,-10.587],
  [13.2065,2.0579,-10.3762],[13.9654,1.9331,-9.9598],[14.825,1.8667,-10.3389]
]

const gestures = ['clap','wave','arms','phone','hips','cup','clap','goal','arms','cup','wave','arms']
const { sin, cos, max, min } = Math

export function animateNeighborhood(root: Entity,app?: Application) {
  const backdrop=root.children.filter(c=>!/^Fan\d+/.test(c.name)&&!/^Swift\d+/.test(c.name))
  let town:ReturnType<typeof buildTown>|undefined,selected=''
  root.setLocalScale(blockX,1,blockZ)
  const find = (name: string) => root.findByName(name) as Entity | null
  const fans = gestures.map((pose,i) => {
    const name='Fan'+i, feet=find(name)
    const origin=feet?.getLocalPosition().clone()
    return { pose, i, feet, origin, body:find(name+'_Body'), head:find(name+'_Head'),
      armA:find(name+'_A'), armB:find(name+'_B'), bubble:find(name+'_Voice') }
  })
  const leaves = Array.from({length:18},(_,i)=>find('Wind'+i))
  const pennants = Array.from({length:4},(_,i)=>find('Flag'+i)?.render?.meshInstances[0]?.morphInstance)
  const birds = Array.from({length:3},(_,i)=>{
    const node=find('Swift'+i)
    return {node, wings:node?.render?.meshInstances[0]?.morphInstance}
  })
  let wasGoal = false, goalStart = -10
  let reactionStart=-8,hitSide=1
  const gaze=Array(12).fill(0)
  let lastTime=0
  return (time:number,cheer:boolean,m?:Match) => {
    const mix=1-Math.exp(-5*min(.08,time-lastTime))
    lastTime=time
    const id=m?.stadium??STADIUMS[0]
    const small=m?!m.hasKeepers:false
    const key=id.id+Number(small)
    if(app && selected!==key){
      town?.destroy()
      for(const part of backdrop)part.enabled=id.id==='biyem'
      town=buildTown(app,id,small)
      app.fire('stadium:changed',id)
      selected=key
      goalStart=reactionStart=-10
      wasGoal=false
    }
    if(m && m.events.some(e=>['post','boost','tackle','penalty','miss','out','save','dodge'].includes(e))){
      reactionStart=time
      hitSide=Math.sign(m.ball.x)
    }
    if(cheer && !wasGoal) goalStart = time
    wasGoal=cheer
    town?.update(time,time-goalStart,sin(Math.PI*min(1,(time-reactionStart)*1.83)),m)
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
    for (const {i,pose,feet,origin,body,head,armA,armB,bubble} of fans) {
      if(!feet || !origin || !body || !head || !armA || !armB || !bubble) continue
      const p=time*(2.3+.17*(i%4))+i*1.76
      const turn=sin(time*1.07+i*.57), breathe=sin(p)
      // La tête suit la balle, puis le buste réagit au choc du cadre ou au tir fort.
      const heading=m?Math.atan2(m.ball.x-crowd[i][0],max(3,m.ball.z-crowd[i][2]))*180/Math.PI:0
      gaze[i]+=(max(-41,min(41,heading))-gaze[i])*mix*(pose==='phone'?.4:1)
      const startle=(time-reactionStart-.095-.021*(i%4))*2.15
      const gasp=sin(Math.PI*max(0,min(1,startle)))*(hitSide*crowd[i][0]>0?1:.55)
      const reaction=time-goalStart-((7*i+2)%13)*.019
      const energy=max(0,min(1,reaction*5,(1.92-reaction)*2))
      // Un petit temps d'appui entre deux sauts, plutôt qu'un mouvement continu.
      const cycle=max(0,reaction-.1)*(1.65+.075*(i%3))
      const u=min(1,(cycle%1)*1.38)
      const height=pose==='phone'||pose==='cup' ? .045 : .13+.032*(i%3)
      const jump=4*u*(1-u)*height*energy
      feet.setLocalPosition(origin.x,origin.y+jump,origin.z)
      // Le bassin descend légèrement à la reprise d’appui. La taille du buste
      // ne varie pas, le mouvement du haut et celui des appuis sont dissociés.
      const flex=1-energy*.05*max(0,sin(((cycle%1)-.72)*11.22))*(u>=1?1:0)
      feet.setLocalScale(1/blockX,flex,1/blockZ)
      body.setLocalScale(1,1/flex,1)
      body.setLocalEulerAngles(-1.4+breathe*2.3-6*energy-7*gasp,turn*5+.24*gaze[i],3.0*cos(p*.73)+energy*4*sin(p*3))
      head.setLocalEulerAngles(4.8+sin(p*1.17)*4.2-energy*10,12*turn+sin(p*1.05)*4,3*cos(p*.82))
      const cheerWave=sin(p*2.57)
      if(pose==='clap'){
        const spread=(.5+.5*cos(time*(8.5+i*.23)+i))*(11+energy*9)
        armA.setLocalEulerAngles(-4*breathe-20*energy,-spread,-3)
        armB.setLocalEulerAngles(-4*breathe-20*energy,spread,3)
      }else if(pose==='goal'){
        const angle=11+13*sin(p*1.32)+energy*17
        armA.setLocalEulerAngles(10+7*breathe,3,-angle)
        armB.setLocalEulerAngles(9-7*breathe,-3,angle)
      }else if(pose==='wave'){
        armA.setLocalEulerAngles(3*breathe,2*turn,-3)
        armB.setLocalEulerAngles(9+8*breathe,4*turn,7+21*cheerWave+energy*15)
      }else if(pose==='cup'){
        armA.setLocalEulerAngles(-17*max(0,sin(p*.53))**3,4*breathe,-2)
        armB.setLocalEulerAngles(7*breathe,0,3+3*turn+energy*(50+16*cheerWave))
      }else if(pose==='hips'){
        armA.setLocalEulerAngles(3*breathe,0,-3-9*energy)
        armB.setLocalEulerAngles(-2*breathe,0,2+9*energy)
      }
      const at=bubble.getPosition()
      crowd[i][0]=at.x; crowd[i][1]=at.y; crowd[i][2]=at.z
    }
  }
}
