import type { Match, Side } from '../match.ts'
import { sideOf } from '../squads.ts'

type Pair = [number,number]
type Moment = {
  kind:'goal'|'special'
  player:number
  team:Side
  minute:number
  assist?:number
  special?:boolean
}
type ReportData = {
  shots:Pair
  target:Pair
  possession:Pair
  tackles:Pair
  saves:Pair
  points:number[]
  moments:Moment[]
}

const blank=():ReportData=>({
  shots:[0,0],target:[0,0],possession:[0,0],tackles:[0,0],saves:[0,0],
  points:[0,0,0,0,0,0,0,0],moments:[]
})
const priority={goal:2,special:1}
const minute=(time:number)=>Math.max(1,Math.ceil(time/60))
const legal=(id:number)=>Number.isInteger(id)&&id>=0&&id<12
const numeric=(k:unknown):k is number=>typeof k==='number'&&Number.isSafeInteger(k)&&Math.abs(k)<1e7

// L'invité reçoit des indices et des nombres. Noms et libellés restent locaux.
export function validReport(d:ReportData){
  return !!d&&['shots','target','possession','tackles','saves','points'].every(k=>{
    const a=d[k as keyof ReportData]
    return Array.isArray(a)&&(k==='points'?a.length===8||a.length===12:a.length===2)&&a.every(n=>numeric(n)&&(k==='points'||n>=0))
  })&&Array.isArray(d.moments)&&d.moments.length<=6&&d.moments.every(m=>
    m&&typeof m.kind==='string'&&Object.hasOwn(priority,m.kind)&&legal(m.player)&&(m.team===0||m.team===1)&&
    numeric(m.minute)&&(m.assist===undefined||legal(m.assist))&&
    (m.special===undefined||typeof m.special==='boolean'))
}

// Un seul relevé par pas de simulation, même si une image couvre plusieurs pas.
// Aucun appel à l'aléatoire ni écriture dans Match.
export class MatchReport{
  // Les temps forts à l'écran sont limités à six. Le bilan de la coupe
  // inclut aussi les buts et les passes décisives au-delà de cette limite.
  readonly goals=Array<number>(8).fill(0)
  readonly assists=Array<number>(8).fill(0)
  // La Maracana compte douze corps : prolonger les relevés par joueur.
  expand(count:number){
    for(const list of [this.goals,this.assists,this.log.points])while(list.length<count)list.push(0)
  }
  private log=blank()
  get data(){return this.log}
  set data(value:ReportData){if(validReport(value))this.log=value}
  private assist=-1
  private sender=-1
  private special=-1
  private shot=-1
  private receivedBy=-1
  private carryUntil=0
  private intercept:[number,number]=[-1,-1]

  private add(entry:Moment){
    const list=this.data.moments
    list.push(entry)
    list.sort((a,b)=>priority[b.kind]-priority[a.kind]||a.minute-b.minute)
    if(list.length>6)list.pop()
  }

  deadBall(){
    this.assist=this.sender=this.special=this.shot=this.receivedBy=-1
    this.carryUntil=0
    this.intercept[0]=this.intercept[1]=-1
  }

  private onTarget(team:Side){
    const d=this.data
    // Le porteur peut aussi rentrer dans le but balle au pied.
    if(!legal(this.shot)||sideOf(this.shot)!==team)d.shots[team]++
    d.target[team]++
    this.shot=-1
  }

  private receive(id:number,time:number){
    if(!legal(id)||!legal(this.sender)||id===this.sender||sideOf(this.sender)!==sideOf(id))return
    this.assist=this.sender
    this.receivedBy=id
    if(this.special===this.sender)this.success(this.sender,time)
    this.sender=-1
  }

  private success(id:number,time:number){
    if(!legal(id))return
    this.add({kind:'special',player:id,team:sideOf(id),minute:minute(time)})
    this.special=-1
  }

  record(m:Match,from:number,dt:number){
    if(m.shootout||m.training)return
    const d=this.data
    if(m.phase==='play'&&!m.restartKind&&!m.penaltyActive&&!m.awaitingKickoff&&m.owner>=0){
      d.possession[sideOf(m.owner)]+=Math.round(120*dt)
      if(this.sender>=0)this.receive(m.owner,m.time)
      if(this.carryUntil>0&&m.time>=this.carryUntil){
        if(m.owner===this.special)this.success(this.special,m.time)
        this.carryUntil=0
      }
    }
    // Une intervention peut se terminer dans le pas où son mouvement
    // est déjà retiré du terrain. On garde l'identité pendant ce seul pas.
    for(let i=from;i<m.events.length;i++){
      const event=m.events[i],id=m.lastKicker
      if(event==='goal'){
        const player=m.goalPlayer,team=m.scorer as Side
        if(!legal(player)||(team!==0&&team!==1))continue
        this.onTarget(team)
        const event:Moment={kind:'goal',player,team,minute:minute(m.time)}
        if(sideOf(player)===team){
          this.goals[player]++
          d.points[player]+=3
          if(this.assist>=0&&this.receivedBy===player&&sideOf(this.assist)===team){
            this.assists[this.assist]++
            d.points[this.assist]+=2
            event.assist=this.assist
          }
          if(this.special===player)event.special=true
        }
        this.add(event)
        this.deadBall()
      }else if(event==='tackle'&&!m.penaltyActive){
        const defender=m.owner>=0?m.owner:id
        if(legal(defender)){
          d.tackles[sideOf(defender)]++
          d.points[defender]++
          if(this.intercept[sideOf(defender)]===defender)this.success(defender,m.time)
        }
        this.deadBall()
      }else if((event==='save'&&!m.spot)||(event==='miss'&&m.spot?.result==='save')){
        const keeper=m.spot?.keeper??(m.keeper>=0?m.keeper:m.owner>=0?m.owner:id)
        if(legal(keeper)){
          const team=sideOf(keeper)
          this.onTarget(team===1?0:1)
          d.saves[team]++
          d.points[keeper]++
          if(this.intercept[team]===keeper)this.success(keeper,m.time)
        }
        this.deadBall()
      }else if(event==='out'||event==='penalty'||event==='miss'){
        this.deadBall()
      }else if(event==='pass'&&legal(id)){
        this.assist=this.receivedBy=this.shot=-1
        this.sender=id
        if(id!==this.special)this.special=-1
      }else if(event==='kick'&&legal(id)){
        this.receive(id,m.time)
        this.shot=id
        d.shots[sideOf(id)]++
      }else if(event==='boost'){
        const skill=m.techniques[m.boostPlayer]
        if(!skill)continue
        if(skill.kind==='defence'||(skill.kind==='keeper'&&m.owner!==m.boostPlayer)){
          this.intercept[sideOf(m.boostPlayer)]=m.boostPlayer
          continue
        }
        this.special=m.boostPlayer
        if(skill.kind==='dribble'||skill.id==='fake')this.carryUntil=m.time+.64
      }
    }
    for(let team=0;team<2;team++){
      const id=m.moves[team]?.actor
      this.intercept[team]=id!==undefined&&['keeper','defence'].includes(m.techniques[id].kind)?id:-1
    }
  }
}

export function result(m:Match) {
  const [a,b]=m.score,[x,y]=m.penaltyScore
  const margin=a-b||(m.shootout?x-y:0)
  const winner:Side|null=margin===0?null:margin>0?0:1
  const d=m.report.data
  const saved=Array(d.points.length).fill(0) as number[]
  const points=d.points.slice()
  const attempts=m.series.history
  // Garder le relevé du temps de jeu intact, y compris à la seconde ouverture.
  const shots=d.shots.slice(),target=d.target.slice(),saves=d.saves.slice()
  for(const s of attempts){
    shots[s.team]++
    if(s.result!=='miss')target[s.team]++
    if(s.result==='save')saves[1-s.team]++
    if(s.result==='save'&&legal(s.keeper)){
      saved[s.keeper]++
      points[s.keeper]++
    }
  }
  const [home,away]=d.possession
  const percent=home+away>0?Math.round(100*home/(home+away)):50
  const qualified=(i:number)=>saved[i]>=2?saved[i]:0
  const best=m.players.map(p=>p.id).sort((a,b)=>
    qualified(b)-qualified(a)||points[b]-points[a]||
    Number(sideOf(b)===winner)-Number(sideOf(a)===winner)||a-b)[0]
  return {winner,score:m.score,penalties:m.shootout?m.penaltyScore:null,
    moments:d.moments,attempts,best,points:points[best],
    stats:[shots,target,[percent,100-percent],d.tackles,saves]}
}
