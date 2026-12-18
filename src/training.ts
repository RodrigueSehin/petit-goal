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
  step:number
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

import {Charge} from './charge.ts'
import type {Device} from './glyphs.ts'
import {comboKeys,keeperKey,keepers,plays,smallInstruction,smallNames,type Small} from './combos.ts'
import {setSquads,squads} from './squads.ts'

const first=drills.length,starters=Object.keys(smallNames) as Small[]
const firstTeam=first+1+starters.length,firstKeeper=firstTeam+plays.length
export const lessons:string[]=[...drills,'La jauge d’équipe', ...Object.values(smallNames),
  ...plays.map((p,i)=>squads[i].short+' · '+p.name),...keepers.map(s=>s.player+' · '+s.name)]
const lessonKey=(step:number)=>'pg.combo.'+step
export function completed(step:number){
  try{return localStorage.getItem(lessonKey(step))==='1'}catch{return false}
}

type Stage='explain'|'demo'|'passive'|'active'|'done'
type Frame=Input&{shootHeld:boolean}
const rest:Frame={x:0,z:0,sprint:false,pass:false,swap:false,shoot:false,shootHeld:false}
const drawings={
  meter:'M4 19 L38 4 L72 19',return:'M4 20 L36 4 L59 17',direct:'M4 5 L44 19 L74 4',
  heel:'M51 5 L21 16 L74 20',depth:'M4 19 Q30 -9 54 17 L74 12',
  team:'M4 12 L24 4 L48 20 L74 12',keeper:'M73 10 L18 15 Q6 16 28 6'
}
function diagram(path:string){
  return '<svg width="78" height="24" viewBox="0 0 78 24" aria-hidden="true"><path stroke="#006659" stroke-width="2" fill="none" stroke-dasharray="4 2" d="'+path+'"/><circle r="3.5" fill="#c55910"><animateMotion path="'+path+'" dur="1.8s" repeatCount="indefinite"/></circle></svg>'
}
export class ComboPractice extends Practice {
  stage:Stage='explain'
  elapsed=0
  attempts=0
  hits=0
  readonly kind:Small|'meter'|'team'|'keeper'
  readonly team:number
  device:Device
  private charge=new Charge()
  private settle=0
  private started=false
  private queued=false
  private launched=false
  private armed=false
  private reason=''
  private next:Stage='passive'
  constructor(step:number,difficulty:MatchOptions['difficulty'],device:Device='keyboard'){
    const team=step>=firstKeeper?step-firstKeeper:step>=firstTeam?step-firstTeam:0
    setSquads(team,team===1?0:1)
    super(freePlay,difficulty)
    this.step=step
    this.team=team
    this.device=device
    this.kind=step===first?'meter':step>=firstKeeper?'keeper':step>=firstTeam?'team':starters[step-first-1]
    this.reset()
  }
  private reset(){
    this.elapsed=this.settle=0
    this.started=this.queued=this.launched=this.armed=false
    this.reason=''
    this.charge.clear()
    this.result=''
    const m=this.match,k=this.kind
    const keeper=k==='keeper',guard=keeper&&!!keepers[this.team].condition
    m.placeForTraining(keeper&&!guard?2:0,guard?-5:keeper?-18:k==='heel'?14:5,keeper?0:3,keeper&&!guard)
    m.trainingSpeed.fill(1)
    const place=(id:number,x:number,z:number)=>Object.assign(m.players[id],{x,z,think:1.3})
    place(3,13,-7);place(4,10,9);place(7,6,-8)
    if(this.stage!=='active')for(const i of [3,4,5,7])m.trainingSpeed[i]=0
    if(keeper){
      place(0,-7,-3);place(1,-6,5);place(6,-5,0)
      if(guard){
        m.trainingThreat()
        if(this.stage==='active')place(4,-11,4)
      }else if(this.team===7)place(3,-15.8,.8)
    }else {
      place(1,k==='depth'?9:10.5,0)
      place(6,k==='team'?9:-2,k==='team'?6:8)
    }
    if(k==='meter')m.meter[0]=29
    if(k==='team')m.meter[0]=30
  }
  override hint(){
    const d=this.device,k=this.kind,i=this.team,key=comboKeys(d)
    const aim=k==='meter'?'Passe à un partenaire pour atteindre 30 · '+key.pass:
      k==='team'?plays[i].steps+' · '+key.team:k==='keeper'?keepers[i].trigger+' · '+keeperKey(i,d):smallInstruction(k,d)
    const detail=k==='meter'?'+1 passe · +2 interception · +3 combo · ×2 en fin de match':
      k==='team'?'Contre · '+plays[i].counter:k==='keeper'?'Contre · '+keepers[i].counter:
      k==='return'?'Cours sur la remise de ton partenaire':k==='depth'?'Reprends en volée ou de la tête':
      k==='heel'?'Cherche le partenaire derrière toi':'Frappe à la première touche'
    const label=this.stage==='explain'?detail:this.stage==='demo'?'Regarde la démonstration':
      this.stage==='passive'?'À toi · défense passive':this.stage==='done'?'Leçon validée':
        'Défense active · '+this.hits+' réussites sur '+this.attempts+' · objectif 3 sur 5'
    return diagram(drawings[k])+'<span>'+aim+'</span><br>'+(this.result||label)
  }
  private demo():Frame{
    const k=this.kind
    if(!this.started){
      if(k==='team')return {...rest,team:true}
      if(k==='keeper')return {...rest,shoot:true,shootHeld:true}
      return {...rest,pass:true,through:k==='depth',callRun:k==='return',x:k==='heel'?-1:0}
    }
    if(k==='keeper')return {...rest,shootHeld:this.elapsed<.79}
    if(k!=='meter'&&k!=='team'&&!this.queued&&this.elapsed>=.19){
      this.queued=true
      return {...rest,pass:k==='return',shoot:k!=='return'}
    }
    return rest
  }
  update(dt:number,input:Frame=rest,power=this.charge){
    const m=this.match
    if(this.stage==='done')return
    if(this.stage==='explain'){
      this.elapsed+=dt
      if(this.elapsed>=3){this.stage='demo';this.reset()}
      return
    }
    const key=this.result?rest:this.stage==='demo'?this.demo():input
    if(!this.started){
      if(!key.team&&!key.pass&&!key.shoot&&!key.through&&!key.lob&&Math.hypot(key.x,key.z)<.3)return
      power.clear()
      this.started=true
    }
    if(this.kind!=='keeper'){
      if(key.shoot&&!m.link&&!m.rush)this.reason=this.elapsed?'Trop tard':'Trop tôt'
      if(!this.elapsed&&this.kind==='heel'&&key.x>-.62)this.reason='Mauvaise direction'
      if(this.kind==='depth'&&key.pass&&!key.through&&!key.lob)this.reason='Vise dans la profondeur'
      if(this.kind==='return'&&!this.elapsed&&key.pass&&!key.callRun)this.reason='Appel oublié'
    }
    this.elapsed+=dt
    if(this.kind==='keeper'&&keepers[this.team].condition==='line'&&this.elapsed>.85&&!this.launched){
      m.trainingThreat(true)
      this.launched=true
    }
    m.update(dt,power.apply(m,key,dt))
    this.armed ||= m.events.includes('boost')&&m.boostPlayer===2
  }
  override observe(dt:number):number|undefined{
    const m=this.match,k=this.kind
    if(this.stage==='explain'||this.stage==='done'||!this.started)return
    if(this.settle>0){
      this.settle-=dt
      if(this.settle<=0){
        this.stage=this.next
        if(this.next==='done'){
          // Après un but, quitter le plan de célébration pour retrouver la
          // carte de validation et les commandes de la leçon suivante.
          this.reset()
          this.result='✓ Leçon validée · '+this.hits+' / '+this.attempts
          this.won=true
          try{localStorage.setItem(lessonKey(this.step),'1')}catch{}
          return
        }
        this.reset()
      }
      return
    }
    const solved=k==='meter'?m.meter[0]>=30:k==='keeper'?this.armed&&
      (!keepers[this.team].condition||m.events.includes('save')):m.comboResult===k
    const lost=m.phase==='goal'||m.restartKind||m.events.includes('out')||
      (k!=='keeper'&&m.players[m.owner]?.team===1)
    const limit=k==='keeper'?3:4
    if(!solved&&!lost&&this.elapsed<limit)return
    this.settle=this.stage==='demo'?1.4:1.12
    this.next=this.stage
    if(this.stage==='demo'){
      this.result='À toi dans un instant'
      this.next='passive'
      return
    }
    this.result=solved?'Bien joué !':this.reason||(lost?'Ligne coupée · vise un autre angle':
      m.comboResult?'Mauvaise direction':m.events.includes('kick')?'Trop tôt':'Trop tard · recommence')
    if(this.stage==='passive'){
      if(solved){this.result='Bien joué ! · La défense va bouger';this.next='active'}
      return
    }
    this.attempts++
    if(solved)this.hits++
    if(this.hits>=3)this.next='done'
    else if(this.attempts>=5){
      this.result+=' · Nouvelle série'
      this.hits=this.attempts=0
    }
  }
}
