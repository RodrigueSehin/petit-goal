import { Charge } from './charge.ts'
import { glyph, touchLabels, type Device } from './glyphs.ts'
import { bi, onLanguageChange } from './i18n.ts'
import type { Input, MatchOptions } from './match.ts'
import { Practice, freePlay, lessons, remember } from './training.ts'

const names=()=>[
  bi('Presser le porteur','Press the ball carrier'),
  bi('Couper une passe','Intercept a pass'),
  bi('Tacler au bon moment','Time your tackle')
]
export const defenceNames=names()
onLanguageChange(()=>defenceNames.splice(0,defenceNames.length,...names()))
const drills=['press','intercept','tackle'] as const
type Frame=Input&{shootHeld:boolean}
const rest:Frame={x:0,z:0,sprint:false,swap:false,pass:false,shoot:false,shootHeld:false}

export class DefencePractice extends Practice {
  device:Device
  readonly kind:typeof drills[number]
  private charge=new Charge()
  private started=false
  private pressing=false
  private elapsed=0
  private feedback=0

  constructor(step:number,difficulty:MatchOptions['difficulty'],device:Device='keyboard'){
    super(freePlay,difficulty)
    this.step=step
    this.device=device
    this.kind=drills[step-lessons.length]
    const m=this.match,intercept=this.kind==='intercept'
    m.placeForTraining(0,intercept?-2:this.kind==='press'?-4:-4.8,intercept?1.75:0)
    m.trainingThreat()
    m.trainingSpeed.fill(0)
    m.trainingSpeed[0]=1
    const place=(id:number,x:number,z:number)=>Object.assign(m.players[id],{x,z})
    place(1,-10,-7);place(6,-10,7);place(7,10,-7)
    place(4,intercept?-7:8,intercept?0:7)
    const carrier=place(3,intercept?5:0,0)
    Object.assign(m.ball,{x:carrier.x-.61,z:0})
    if(intercept){
      // Après 2,8 s de possession, l’IA joue la passe ouverte. Elle prendra
      // sa décision au premier mouvement, après lecture de la consigne.
      for(let i=0;i<12;i++)m.update(.25)
      carrier.think=0
      m.trainingSpeed[carrier.id]=1
    }
  }

  override hint(){
    if(this.result)return this.result
    const d=this.device
    if(this.kind==='press'){
      const key=d==='touch'?touchLabels.press:glyph(d,'pass')
      return key+bi(' · Reprends le ballon sans tacler',' · Win the ball back without tackling')
    }
    const move=glyph(d,'move')
    if(this.kind==='intercept')return move+bi(' ↑ · Monte pour couper la passe',' ↑ · Move up to cut out the pass')
    const tackle=d==='touch'?touchLabels.tackle:glyph(d,'shoot')
    const p=this.match.players[0],b=this.match.ball
    if(Math.hypot(b.x-p.x,b.z-p.z)<=2.3)return tackle+bi(' · Maintenant !',' · Now!')
    return move+' → · '+bi('Approche, puis tacle avec ','Move closer, then tackle with ')+tackle
  }

  update(dt:number,input:Frame=rest,power=this.charge){
    const m=this.match
    if(this.result){m.events.length=0;return}
    if(!this.started){
      if(!input.pass&&!input.shoot&&Math.hypot(input.x,input.z)<.25)return
      power.clear()
      this.started=true
    }
    this.elapsed+=dt
    this.pressing=m.players[0].press>0||input.pass
    m.update(dt,power.apply(m,input,dt))
  }

  override observe(dt:number):number|undefined{
    if(!this.started)return
    if(this.result){
      this.feedback-=dt
      if(this.feedback<=0)return this.step+Number(this.won)
      return
    }
    const m=this.match,p=m.players[0]
    // Le moteur émet « tackle » pour toute récupération. Le compteur de
    // points distingue une interception et le délai de tacle un geste engagé.
    const contact=m.events.includes('tackle')
    const recovered=contact&&m.owner===p.id
    const won=this.kind==='press'?recovered&&this.pressing&&!p.cooldown:
      this.kind==='intercept'?recovered&&m.meter[0]>=2:
      contact&&p.cooldown>0&&(m.owner===p.id||m.lastKicker===p.id)
    if(won){
      this.won=true
      remember(this.step)
      this.outcome=()=>this.kind==='press'?bi('Ballon récupéré !','Ball won back!'):
        this.kind==='intercept'?bi('Passe interceptée !','Pass intercepted!'):bi('Tacle réussi !','Great tackle!')
    }else if(this.kind==='intercept'&&m.owner===4){
      this.outcome=()=>bi('Passe reçue · coupe la trajectoire','Pass completed · step into its path')
    }else if(this.kind==='tackle'&&p.recovery>0){
      this.outcome=()=>bi('Trop tôt · approche encore','Too early · get closer')
    }else if(contact||this.elapsed>=4||m.restartKind||m.phase!=='play'){
      this.outcome=()=>this.kind==='press'?bi('Recommence avec le pressing','Press the ball carrier this time'):
        this.kind==='tackle'?bi('Tacle avant de toucher le ballon','Tackle before you reach the ball'):
        bi('Place-toi sur la trajectoire','Move into the passing lane')
    }else return
    this.feedback=1.2
  }
}
