import { Match } from './match.ts'

// Le ralenti se termine sur la réception, la parade ou le fond du filet.
// Les gestes sont joués par une simulation distincte, sans entrée utilisateur.
export class Showcase {
  readonly match:Match
  readonly id:number
  private readonly release:()=>void
  private age=0
  private landing=0
  private launched=false
  constructor(id:number){
    this.id=id
    const take=Match.showcase(id)
    this.match=take.match
    this.release=take.release
  }
  get prepare(){return this.match.techniques[this.id].charge+.09}
  get charge(){return this.launched?0:this.age/this.prepare}
  get netTime(){return this.match.phase==='goal'?this.landing:0}
  get finished(){return this.landing>=.63||this.age>=7}
  update(dt:number){
    const m=this.match
    this.age+=dt
    if(this.age<this.prepare)return
    if(!this.launched){
      this.launched=true
      this.release()
    }else if(m.boosted&&m.phase==='play'){
      m.update(dt*(m.moves[m.players[this.id].team]?1:m.techniques[this.id].id==='bell'?.52:.29))
    }else{
      this.landing+=dt
      if(m.phase==='play')m.update(dt*.35)
    }
  }
}
