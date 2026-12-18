import { Match, type Input, type MatchOptions } from './match.ts'

export const drills=['Dans le couloir','Le bon décalage','La Flèche d’Yvan','Gardien volant','La Banane d’Aïcha','Duel avec Brice','Jeu libre'] as const
export const freePlay=drills.length-1
export type Keys={run:string; pass:string; shoot:string; drop?:string}

// La lecture des consignes n'entame ni le délai de relance d'Yvan ni le
// déplacement des partenaires. Charge.apply peut remplir la jauge pendant
// cette attente. La première commande est remise au moteur sans la consommer.
class GuidedMatch extends Match {
  private started=false
  override update(dt:number,input?:Input){
    if(!this.started){
      if(!input)return
      // Dans les mains d'Yvan, une direction seule sert à viser la relance.
      // À ses pieds, elle lance directement la conduite, comme pour LN.
      const held=this.keeperRelease>0
      const move=Math.hypot(input.x,input.z)>=.2&&(!held||input.sprint)
      if(!(move||(held&&input.swap)||input.pass||input.lob||input.through||input.shoot))return
      this.started=true
    }
    super.update(dt,input)
  }
}

export class Practice {
  readonly match:Match
  readonly step:number
  private passed=false
  private boost=false
  private wait=0
  private loose=0
  result=''
  won=false
  constructor(step:number,difficulty:MatchOptions['difficulty']){
    this.step=step
    const Game=step===freePlay?Match:GuidedMatch
    const m=this.match=new Game({rule:'timed',control:'team',difficulty,seed:1808+step})
    const [id,x,z]=[[0,-7,0],[0,-6,2],[2,-18,0],[2,-17,0],[1,11,2.4],[0,12,-1],[0,-1,0]][step]
    m.placeForTraining(id,x,z,step===2)
    if(step===freePlay)return
    // Les trois adversaires de champ laissent le couloir de travail libre.
    for(const i of [3,4,7]){
      Object.assign(m.players[i],{x:i===7?5:14,z:i===3?-9:9})
      m.trainingSpeed[i]=0
    }
    const set=(i:number,x:number,z:number)=>Object.assign(m.players[i],{x,z,think:4})
    set(6,-10,8)
    if(id===2){set(0,-8,-4);set(1,-6,5);set(6,-5,0)}
    else if(id===0)set(1,step===1?2:5,-5)
    else set(0,6,-5)
  }
  hint(k:Keys){
    const m=this.match
    if(this.result)return this.result
    switch(this.step){
      case 0:return 'Conduis vers la droite  ·  '+Math.min(5,Math.max(0,Math.floor(m.players[0].x+7)))+' / 5 m'
      case 1:return k.pass+'  ·  Fais parvenir le ballon à Aïcha'
      case 2:{
        const action='Maintiens '+k.shoot+' pour la Flèche'
        if(!m.keeperRelease)return action+'  ·  Vise un Vert'
        return action+'  ·  '+(k.drop==='Poser'?'Poser au pied':(k.drop??'L')+' pour poser')
      }
      case 3:return 'Franchis la ligne médiane avec Yvan'
      case 4:return 'Maintiens '+k.shoot+' pour enrouler la frappe'
      case 5:return 'Avance, puis '+k.shoot+'  ·  Marque face à Brice'
      default:return 'Jeu libre  ·  3 contre 3 + gardiens'
    }
  }
  // Toujours appeler après match.update, y compris pendant les célébrations.
  observe(dt:number):number|undefined{
    if(this.step===freePlay)return
    const m=this.match
    if(this.result){
      this.wait-=dt
      if(this.wait<=0&&m.phase!=='goal')return this.step+Number(this.won)
      return
    }
    this.passed ||= m.events.includes('pass')
    this.boost ||= m.events.includes('boost')
    this.loose=m.owner<0?this.loose+dt:0
    const owner=m.owner
    const success=[
      owner===0&&m.players[0].x>=-2&&!this.passed,
      this.passed&&owner===1,
      this.boost&&m.players[owner]?.team===0&&owner!==2,
      owner===2&&m.keeperRoaming(2)&&m.players[2].x>0,
      this.boost&&m.boostPlayer===1,
      m.score[0]>0
    ][this.step]
    const wrongPass=this.passed&&(this.step===0||this.step===3||this.step===2&&!this.boost||this.step===4)
    const lost=m.players[owner]?.team===1||this.loose>3||m.restartKind||m.events.includes('out')||m.phase==='goal'||
      (this.step===1&&this.passed&&owner!==-1&&owner!==1)||
      (this.step!==5&&m.events.includes('kick')&&!this.boost)
    if(success||wrongPass||lost){
      this.won=success
      this.result=success?'Bien joué !  ·  '+drills[this.step+1]+' →':'On reprend !'
      this.wait=success?1.35:1
    }
  }
}
