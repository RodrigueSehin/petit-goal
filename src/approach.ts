import type { Match, Input } from './match'

// La dernière foulée se joue pendant le délai d'attente du penalty.
// Le stick du tireur est lu une seule fois et le gardien reste libre de bouger.
export const STEP_IN=.26
export class Approach {
  private remaining=0
  private aim=0
  private kicker=-1
  private current?:Match
  private launched=false

  progress(m:Match){
    if(m.restartKind!=='penalty')return 0
    const t=this.current===m&&this.remaining>0?this.remaining:m.restartTime
    return Math.max(0,Math.min(1,1-t/STEP_IN))
  }
  apply(m:Match,input:Input,dt:number):Input{
    if(this.current!==m||m.restartKind!=='penalty'||this.kicker!==m.restartPlayer){
      this.remaining=0;this.launched=false
      this.current=m;this.kicker=m.restartPlayer
    }
    if(m.restartKind!=='penalty'||m.restartTeam!==0||this.launched)return input
    if(this.remaining<=0){
      if(!input.shoot && m.restartTime>STEP_IN)return input
      this.remaining=Math.min(STEP_IN,m.restartTime)
      this.aim=input.x
    }
    this.remaining=Math.max(0,this.remaining-dt)
    this.launched=this.remaining<=1e-6
    return {...input,x:this.aim,shoot:this.launched}
  }
}
