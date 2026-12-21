import { Match, type Input, type MatchOptions } from './match.ts'
import { bi, english, onLanguageChange } from './i18n.ts'

const drillNames=()=>english
  ? ['Dribble forward','Find the gap','Yvan’s Flèche','Flying keeper','Aïcha’s Banane','One on one with Brice','Free play']
  : ['Dans le couloir','Le bon décalage','La Flèche d’Yvan','Gardien volant','La Banane d’Aïcha','Duel avec Brice','Jeu libre']
export const drills=drillNames()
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
  // Un changement de langue peut survenir pendant le retour d’une action.
  protected outcome?:()=>string
  get result(){return this.outcome?.()??''}
  won=false
  constructor(step:number,difficulty:MatchOptions['difficulty'],free?:Pick<MatchOptions,'rule'|'stadium'>){
    this.step=step
    const Game=step===freePlay?Match:GuidedMatch
    const m=this.match=new Game({rule:'timed',control:'team',difficulty,seed:1808+step,
      ...(step===freePlay&&free)})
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
      default:return this.match.hasKeepers?
        bi('Jeu libre  ·  3 contre 3 + gardiens','Free play  ·  3 vs 3 + keepers'):
        bi('Jeu libre  ·  3 contre 3 sans gardien','Free play  ·  3 vs 3 without keepers')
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
      this.outcome=()=>success?bi('Bien joué !  ·  ','Well played!  ·  ')+lessons[nextBasic(this.step)]+' →':bi('On reprend !','Try again!')
      this.wait=success?1.35:1
    }
  }
}

import {Charge} from './charge.ts'
import type {Device} from './glyphs.ts'
import {comboKeys,firstAction,keeperKey,keepers,plays,smallInstruction,smallNames,teamInstruction,type Small} from './combos.ts'
import {setSquads,techniqueSquads,techniqueClub} from './squads.ts'

const first=drills.length,starters=Object.keys(smallNames) as Small[]
export const firstTeam=first+1+starters.length,firstKeeper=firstTeam+plays.length
// Le jeu libre est disponible à la demande et à la fin du parcours.
const nextBasic=(step:number)=>step+1===freePlay?first:step+1
const basics=()=>[...drills,bi('La jauge d’équipe','Team meter'),...Object.values(smallNames)]
export const lessons:string[]=[...basics(),
  ...plays.map((p,i)=>techniqueSquads[i].short+' · '+p.name),...keepers.map(s=>s.player+' · '+s.name)]
onLanguageChange(()=>{
  drills.splice(0,drills.length,...drillNames())
  lessons.splice(0,firstTeam,...basics())
})
const lessonKey=(step:number)=>'pg.combo.'+step
export function remember(step:number){
  try{localStorage.setItem(lessonKey(step),'1')}catch{/* Stockage facultatif */}
}
export function completed(step:number){
  try{return localStorage.getItem(lessonKey(step))==='1'}catch{return false}
}

type Stage='demo'|'passive'|'active'|'done'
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
  stage:Stage='passive'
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
  private reason?:()=>string
  private next:Stage='passive'
  constructor(step:number,difficulty:MatchOptions['difficulty'],device:Device='keyboard',clubs:[number,number]=[0,1]){
    const team=step>=firstKeeper?step-firstKeeper:step>=firstTeam?step-firstTeam:clubs[0]
    const home=step>=firstTeam&&techniqueClub(clubs[0])===team?clubs[0]:team
    setSquads(home,home===clubs[1]?clubs[0]:clubs[1])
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
    this.reason=undefined
    this.charge.clear()
    this.outcome=undefined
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
    if(this.stage==='done')return this.result
    const result=this.result,attempt=result?this.attempts:this.attempts+1
    const phase=this.stage==='demo'?bi('Démo · regarde sans jouer','Demo · watch the moves'):
      this.stage==='passive'?bi('À toi · défense immobile','Your turn · defenders stand still'):
      !attempt?bi('Défense active','Active defence'):
      bi(`Défense active · ${this.hits}/3 réussis · essai ${attempt}/5`,`Active defence · ${this.hits}/3 complete · try ${attempt}/5`)
    return diagram(drawings[this.kind])+'<span class="comboPhase">'+phase+'</span><br>'+(result||this.action())
  }
  private action(){
    const d=this.device,k=this.kind,i=this.team,m=this.match
    if(k==='meter'){
      if(m.link)return bi('Tu gagnes 1 point à la réception de la passe.','You earn 1 point when the pass reaches your teammate.')
      const pass=comboKeys(d).pass
      return bi(`Jauge à ${m.meter[0]}/30 · Appuie sur ${pass} pour passer.`,`Meter at ${m.meter[0]}/30 · Tap ${pass} to pass.`)+
        '<br>'+bi('Gagne le dernier point pour débloquer l’attaque d’équipe.','Earn the last point to unlock your team attack.')
    }
    if(k==='team'){
      if(m.rush)return plays[i].name+' · '+plays[i].steps+bi('. Laisse jouer ton équipe.','. Let your team finish.')
      if(m.teamUsed[0])return bi('Attaque terminée. Une seule par match.','Attack over. You get one per match.')
      if(!m.teamReady(0))return bi('Avance avec le ballon dans le camp adverse.','Take the ball into the opposition half.')
      return bi('30 points · Tu es dans le camp adverse.','30 points · You’re in the opposition half.')+
        '<br>'+teamInstruction(d)
    }
    if(k==='keeper'){
      const s=keepers[i]
      if(this.armed)return s.name+' · '+s.effect
      return s.trigger+' · '+keeperKey(i,d)+'.<br>'+s.effect
    }
    if(m.link?.kind===k)return smallInstruction(k,d,m.link)
    return this.reason?.()??smallInstruction(k,d)
  }
  get canShowDemo(){
    return this.stage==='demo'||(!this.started&&this.stage!=='done')
  }
  // La démo est volontaire. En revenant à l'exercice, conserver la série
  // en cours, sans consommer un essai ni attribuer de réussite.
  toggleDemo(){
    if(!this.canShowDemo)return
    if(this.stage==='demo')this.stage=this.next
    else {this.next=this.stage;this.stage='demo'}
    this.reset()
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
    const key=this.result?rest:this.stage==='demo'?this.demo():input
    if(!this.started){
      // Une direction prépare la visée (notamment la talonnade). Seul
      // l'appui qui joue le ballon met en route les joueurs et le chrono.
      if(!key.team&&!key.pass&&!key.shoot&&!key.through&&!key.lob)return
      power.clear()
      this.started=true
    }
    const k=this.kind,before=m.link,previousKind=before?.kind
    this.elapsed+=dt
    if(this.kind==='keeper'&&keepers[this.team].condition==='line'&&this.elapsed>.85&&!this.launched){
      m.trainingThreat(true)
      this.launched=true
    }
    m.update(dt,power.apply(m,key,dt))
    this.armed ||= m.events.includes('boost')&&m.boostPlayer===2
    if(k==='keeper'||k==='meter'||k==='team'||this.result||this.stage==='demo')return
    // Un lien disparaît à la réception. Un tir à la place du second appui
    // transforme en revanche le même lien d’une-deux en frappe directe.
    if(previousKind===k&&before&&!before.queued&&!m.link&&m.owner===before.target){
      this.reason=()=>bi('Trop tard. ','Too late. ')+this.secondAction(k)
    }else if(k==='return'&&previousKind===k&&m.link?.kind==='direct'){
      this.reason=()=>bi('Tu as demandé un tir. ','You asked for a shot. ')+this.secondAction(k)
    }else if(m.events.includes('pass')&&m.link?.kind!==k){
      this.reason=()=>bi('Mauvaise passe. ','Wrong pass. ')+firstAction(k,this.device)
    }else if(!before&&key.shoot&&!this.reason){
      this.reason=()=>bi('Passe d’abord. ','Pass first. ')+firstAction(k,this.device)
    }
  }
  private secondAction(k:Small){
    const key=comboKeys(this.device)
    return k==='return'?bi(`Rappuie sur ${key.pass} pendant la passe.`,`Tap ${key.pass} again as the ball travels.`):
      bi(`Appuie sur ${key.shot} pendant la passe.`,`Tap ${key.shot} as the ball travels.`)
  }
  override observe(dt:number):number|undefined{
    const m=this.match,k=this.kind
    if(this.stage==='done'){
      this.settle-=dt
      if(this.settle<=0)return this.step>=firstKeeper?freePlay:this.step>=firstTeam?lessons.length:this.step+1
      return
    }
    if(!this.started)return
    if(this.settle>0){
      this.settle-=dt
      if(this.settle<=0){
        this.stage=this.next
        if(this.next==='done'){
          // Après un but, quitter le plan de célébration pour retrouver la
          // carte de validation et les commandes de la leçon suivante.
          this.reset()
          this.outcome=()=>bi('✓ Leçon validée · ','✓ Lesson complete · ')+this.hits+' / '+this.attempts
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
    if(this.stage==='demo'){
      this.outcome=()=>bi('À toi dans un instant','Your turn next')
      return
    }
    this.next=this.stage
    this.outcome=solved?()=>bi('Bien joué !','Well played!'):this.reason??(
      lost?()=>bi('Ligne coupée · vise un autre angle','Lane blocked · try a different angle'):
      m.comboResult?()=>bi('Mauvaise direction','Wrong direction'):
      m.events.includes('kick')?()=>bi('Trop tôt','Too early'):()=>bi('Trop tard · recommence','Too late · try again'))
    if(this.stage==='passive'){
      if(solved){this.outcome=()=>bi('Bien joué ! · La défense va bouger','Well played! · Defenders will move now');this.next='active'}
      return
    }
    this.attempts++
    if(solved)this.hits++
    if(this.hits>=3)this.next='done'
    else if(this.attempts>=5){
      const last=this.outcome
      this.outcome=()=>last()+bi(' · Nouvelle série',' · New set')
      this.hits=this.attempts=0
    }
  }
}
