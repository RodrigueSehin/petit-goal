import { Match, type Input, type MatchOptions } from './match.ts'
import { bi, english } from './i18n.ts'

export const drills=english
  ? ['Dribble forward','Find the gap','Yvan’s Flèche','Flying keeper','Aïcha’s Banane','One on one with Brice','Free play'] as const
  : ['Dans le couloir','Le bon décalage','La Flèche d’Yvan','Gardien volant','La Banane d’Aïcha','Duel avec Brice','Jeu libre'] as const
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
      case 0:return bi('Conduis vers la droite','Dribble to the right')+'  ·  '+Math.min(5,Math.max(0,Math.floor(m.players[0].x+7)))+' / 5 m'
      case 1:return k.pass+bi('  ·  Fais parvenir le ballon à Aïcha','  ·  Pass to Aïcha')
      case 2:{
        const action=bi('Maintiens '+k.shoot+' pour la Flèche','Hold '+k.shoot+' for Flèche')
        if(!m.keeperRelease)return action+bi('  ·  Vise un Vert','  ·  Aim for a teammate in green')
        return action+'  ·  '+(k.drop===bi('Poser','Drop')?bi('Poser au pied','Drop the ball'):(k.drop??'L')+bi(' pour poser',' to drop the ball'))
      }
      case 3:return bi('Franchis la ligne médiane avec Yvan','Cross the halfway line with Yvan')
      case 4:return bi('Maintiens '+k.shoot+' pour enrouler la frappe','Hold '+k.shoot+' to curl the shot')
      case 5:return bi('Avance, puis '+k.shoot+'  ·  Marque face à Brice','Move forward, then '+k.shoot+'  ·  Score past Brice')
      default:return bi('Jeu libre  ·  3 contre 3 + gardiens','Free play  ·  3 vs 3 + keepers')
    }
  }
  // Toujours appeler après match.update, y compris pendant les célébrations.
  observe(dt:number):number|undefined{
    if(this.step===freePlay)return
    const m=this.match
    if(this.result){
      this.wait-=dt
      if(this.wait<=0&&m.phase!=='goal')return this.won?nextBasic(this.step):this.step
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
      if(success)remember(this.step)
      this.result=success?bi('Bien joué !  ·  ','Well played!  ·  ')+lessons[nextBasic(this.step)]+' →':bi('On reprend !','Try again!')
      this.wait=success?1.35:1
    }
  }
}

import {Charge} from './charge.ts'
import type {Device} from './glyphs.ts'
import {comboKeys,keeperKey,keepers,plays,smallInstruction,smallNames,type Small} from './combos.ts'
import {setSquads,squads} from './squads.ts'

const first=drills.length,starters=Object.keys(smallNames) as Small[]
export const firstTeam=first+1+starters.length,firstKeeper=firstTeam+plays.length
// Le jeu libre est disponible à la demande et à la fin du parcours.
const nextBasic=(step:number)=>step+1===freePlay?first:step+1
export const lessons:string[]=[...drills,bi('La jauge d’équipe','Team meter'), ...Object.values(smallNames),
  ...plays.map((p,i)=>squads[i].short+' · '+p.name),...keepers.map(s=>s.player+' · '+s.name)]
const lessonKey=(step:number)=>'pg.combo.'+step
export function remember(step:number){
  try{localStorage.setItem(lessonKey(step),'1')}catch{/* Stockage facultatif */}
}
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
  constructor(step:number,difficulty:MatchOptions['difficulty'],device:Device='keyboard',clubs:[number,number]=[0,1]){
    const team=step>=firstKeeper?step-firstKeeper:step>=firstTeam?step-firstTeam:clubs[0]
    setSquads(team,team===clubs[1]?clubs[0]:clubs[1])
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
    const aim=k==='meter'?bi('Passe à un partenaire pour atteindre 30 · ','Pass to a teammate to reach 30 · ')+key.pass:
      k==='team'?bi('À 30 points, déclenche l’attaque dans le camp adverse','With 30 points, start the attack in the other half')+' · '+key.team:k==='keeper'?keepers[i].trigger+' · '+keeperKey(i,d):smallInstruction(k,d)
    const detail=k==='meter'?bi('+1 passe · +2 interception · +3 combo · ×2 en fin de match','+1 pass · +2 interception · +3 combo · ×2 in the final quarter'):
      k==='team'?plays[i].name+' · '+plays[i].steps:
      k==='keeper'?bi('Contre · ','Counter · ')+keepers[i].counter:
      k==='return'?bi('Cours sur la remise de ton partenaire','Run onto the return pass'):
      k==='depth'?bi('Reprends en volée ou de la tête','Finish with a volley or header'):
      k==='heel'?bi('Cherche le partenaire derrière toi','Find the teammate behind you'):bi('Frappe à la première touche','Shoot first time')
    const label=this.stage==='explain'?detail:this.stage==='demo'?bi('Regarde la démonstration','Watch the demo'):
      this.stage==='passive'?bi('À toi · défense passive','Your turn · passive defence'):this.stage==='done'?bi('Leçon validée','Lesson complete'):
        bi('Défense active · '+this.hits+' réussites sur '+this.attempts+' · objectif 3 sur 5',
           'Active defence · '+this.hits+' of '+this.attempts+' · aim for 3 out of 5')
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
      if(key.shoot&&!m.link&&!m.rush)this.reason=this.elapsed?bi('Trop tard','Too late'):bi('Trop tôt','Too early')
      if(!this.elapsed&&this.kind==='heel'&&key.x>-.62)this.reason=bi('Mauvaise direction','Wrong direction')
      if(this.kind==='depth'&&key.pass&&!key.through&&!key.lob)this.reason=bi('Vise dans la profondeur','Play a through ball')
      if(this.kind==='return'&&!this.elapsed&&key.pass&&!key.callRun)this.reason=bi('Appel oublié','Start your run as you pass')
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
    if(this.stage==='done'){
      this.settle-=dt
      if(this.settle<=0)return this.step>=firstKeeper?freePlay:this.step>=firstTeam?lessons.length:this.step+1
      return
    }
    if(this.stage==='explain'||!this.started)return
    if(this.settle>0){
      this.settle-=dt
      if(this.settle<=0){
        this.stage=this.next
        if(this.next==='done'){
          // Après un but, quitter le plan de célébration pour retrouver la
          // carte de validation et les commandes de la leçon suivante.
          this.reset()
          this.result=bi('✓ Leçon validée · ','✓ Lesson complete · ')+this.hits+' / '+this.attempts
          this.won=true
          this.settle=1.35
          remember(this.step)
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
      this.result=bi('À toi dans un instant','Your turn next')
      this.next='passive'
      return
    }
    this.result=solved?bi('Bien joué !','Well played!'):this.reason||(lost?bi('Ligne coupée · vise un autre angle','Lane blocked · try a different angle'):
      m.comboResult?bi('Mauvaise direction','Wrong direction'):m.events.includes('kick')?bi('Trop tôt','Too early'):bi('Trop tard · recommence','Too late · try again'))
    if(this.stage==='passive'){
      if(solved){this.result=bi('Bien joué ! · La défense va bouger','Well played! · Defenders will move now');this.next='active'}
      return
    }
    this.attempts++
    if(solved)this.hits++
    if(this.hits>=3)this.next='done'
    else if(this.attempts>=5){
      this.result+=bi(' · Nouvelle série',' · New set')
      this.hits=this.attempts=0
    }
  }
}
