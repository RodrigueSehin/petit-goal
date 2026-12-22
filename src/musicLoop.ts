// Boucle musicale originale d'inspiration zouglou et coupé-décalé, entièrement
// synthétisée avec Web Audio : aucun échantillon, aucune reprise. Elle joue sur
// le bus « musique », à 0 % par défaut. La fondamentale vient du carillon du terrain.
const BPM=124
const STEP=60/BPM/4
const AHEAD=.32
// Seize double-croches par mesure, quatre mesures par boucle.
const KICK=[0,3,6,10]
const CLAP=[4,12]
const HAT=[0,2,4,6,8,10,12,14]
const ACCENT=[2,6,10,14]
const CONGA=[7,9,15]
const BASS:[number,number][]=[[0,0],[3,0],[6,7],[10,5],[11,3]]
const STAB=[2,5,8,11,14]
// Accords mineurs sur i, bVII, bVI, V (en demi-tons au-dessus de la fondamentale).
const CHORDS=[[0,3,7],[-2,2,5],[-4,0,3],[-5,-1,2]]
const LEAD=[[0,12],[3,15],[7,19],[10,12]] as const

type Params={setValueAtTime(v:number,t:number):unknown,linearRampToValueAtTime(v:number,t:number):unknown,
  exponentialRampToValueAtTime(v:number,t:number):unknown}

export class MusicLoop{
  private next=0
  private step=0
  private ctx:AudioContext
  private bus:AudioNode
  private noise:AudioBuffer
  private root:number
  constructor(ctx:AudioContext,bus:AudioNode,noise:AudioBuffer,root:number){
    this.ctx=ctx;this.bus=bus;this.noise=noise;this.root=root
  }
  setRoot(root:number){this.root=root}
  reset(){this.next=0;this.step=0}
  // À appeler à chaque image. Ne programme rien quand la musique est coupée.
  tick(on:boolean){
    const ctx=this.ctx
    if(!on||ctx.state!=='running'){this.next=0;return}
    const now=ctx.currentTime
    if(this.next===0||this.next<now-.5)this.next=now+.08
    while(this.next<now+AHEAD){
      this.play(this.step,this.next)
      this.step=(this.step+1)%64
      this.next+=STEP
    }
  }
  private env(g:GainNode,at:number,level:number,attack:number,tail:number){
    const p=g.gain as unknown as Params
    p.setValueAtTime(0,at)
    p.linearRampToValueAtTime(level,at+attack)
    p.exponentialRampToValueAtTime(.0001,at+attack+tail)
  }
  private tone(type:OscillatorType,hz:number,to:number,at:number,level:number,attack:number,tail:number){
    const ctx=this.ctx,osc=ctx.createOscillator(),g=ctx.createGain()
    osc.type=type
    osc.frequency.setValueAtTime(hz,at)
    if(to!==hz)osc.frequency.exponentialRampToValueAtTime(to,at+attack+tail*.5)
    this.env(g,at,level,attack,tail)
    osc.connect(g).connect(this.bus)
    osc.start(at);osc.stop(at+attack+tail+.02)
  }
  private hiss(hz:number,q:number,at:number,level:number,tail:number){
    const ctx=this.ctx,src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
    src.buffer=this.noise
    f.type='bandpass';f.frequency.value=hz;f.Q.value=q
    this.env(g,at,level,.002,tail)
    src.connect(f).connect(g).connect(this.bus)
    src.start(at,(this.step*.173)%2);src.stop(at+tail+.02)
  }
  private play(n:number,at:number){
    const i=n%16,bar=Math.floor(n/16)
    const hz=(semi:number,octave=0)=>this.root*2**((semi+12*octave)/12)
    if(KICK.includes(i))this.tone('sine',132,46,at,.2,.002,.2)
    if(CLAP.includes(i)){this.hiss(1750,.9,at,.085,.11);this.hiss(950,1.2,at+.012,.05,.09)}
    if(HAT.includes(i))this.hiss(7800,1.4,at,ACCENT.includes(i)?.045:.02,ACCENT.includes(i)?.07:.035)
    if(CONGA.includes(i))this.tone('sine',i===9?250:196,i===9?190:150,at,.07,.003,.13)
    for(const [step,semi] of BASS)if(step===i)this.tone('triangle',hz(semi+CHORDS[bar][0],-2),hz(semi+CHORDS[bar][0],-2),at,.15,.006,.2)
    if(STAB.includes(i))for(const semi of CHORDS[bar])this.tone('triangle',hz(semi,0),hz(semi,0),at,.02,.004,.14)
    // Un motif de marimba revient aux mesures 2 et 4.
    if(bar%2===1){
      const lead=LEAD.find(([step])=>step===i)
      if(lead)this.tone('sine',hz(lead[1]+CHORDS[bar][0]),hz(lead[1]+CHORDS[bar][0]),at,.04,.004,.22)
    }
  }
}
