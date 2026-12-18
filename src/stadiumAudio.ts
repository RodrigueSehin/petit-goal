import type { Match } from './match.ts'
import type { StadiumId } from './stadiums.ts'

// Une ligne par terrain, avec un repli muet pour les navigateurs sans voix locale.
// Ordre stable, vérifié dans le test des dix langues et séries de déclencheurs.
const triggers=['goal','near','bridge','over','dribble','tackle','foul','save'] as const
export type Reaction=typeof triggers[number]
type Chant={locale:string;lines:[string,string,string,string,string,string,string,string];wind:number;traffic:number;chime:number}
export const CHANTS:Record<StadiumId,Chant>={
  biyem:{locale:'fr-CM',wind:340,traffic:1,chime:330,lines:['Quel but !','Ékié !','Petit pont !','Au-dessus !','Iyo !','Bien joué !','Faute !','Quel arrêt !']},
  douala:{locale:'fr-CM',wind:436,traffic:1.05,chime:349,lines:['Boundja !','Ékié !','Zolo !','Ma mammy ye !','Iyo !','Bien pris !','Hé, faute !','Bien gardé !']},
  dschang:{locale:'fr-CM',wind:285,traffic:.91,chime:392,lines:['Quel but !','Tout près !','Petit pont !','Au-dessus !','Beau geste !','Propre !','Doucement !','Bel arrêt !']},
  kribi:{locale:'fr-CM',wind:564,traffic:0,chime:294,lines:['C’est dedans !','Ékié !','Petit pont !','Quel lob !','Bien joué !','Bien pris !','Faute !','Bravo, gardien !']},
  paris:{locale:'fr-FR',wind:262,traffic:.61,chime:370,lines:['Masterclass !','À un rien !','Le petit pont !','Sombrero !','C’est carré !','Propre !','Y a faute !','Quel arrêt !']},
  rio:{locale:'pt-BR',wind:372,traffic:1.16,chime:415,lines:['Uma pintura !','Quase !','Que caneta !','Chapéu !','Foi comprar pão !','Boa !','Falta !','Defesaça !']},
  naples:{locale:'it-IT',wind:407,traffic:1.23,chime:440,lines:['Che gol !','Guagliò !','Tunnel !','Pallonetto !','Jamme bell’, jà !','Grande !','Fallo !','Che parata !']},
  buenos:{locale:'es-AR',wind:281,traffic:.73,chime:311,lines:['¡Golazo!','¡Qué cerca!','¡Caño!','¡Sombrero!','¡Qué gambeta!','¡Bien ahí!','¡Falta!','¡Qué atajada!']},
  london:{locale:'en-GB',wind:657,traffic:.58,chime:247,lines:['Worldie !','So close !','Nutmeg !','Over the top !','Lovely feet !','Well in !','Foul !','What a save !']},
  tokyo:{locale:'ja-JP',wind:318,traffic:.53,chime:494,lines:['ナイスシュート！','惜しい！','股抜き！','うまい！','行け！','ナイス！','ファウル！','ナイスセーブ！']}
}
export function phrase(stadium:StadiumId,key:Reaction){
  return CHANTS[stadium].lines[triggers.indexOf(key)]
}

// Détection purement visuelle, sans modification du score, des contacts ou de l’IA.
// Vérifier le franchissement du plan du défenseur et la largeur du couloir.
export class Highlights{
  private last?:{x:number;y:number;z:number;owner:number}
  private duel=-1
  reaction(m:Match):Reaction|undefined{
    const b=m.ball,prev=this.last
    this.last={x:b.x,y:b.y,z:b.z,owner:m.owner}
    const events:readonly string[]=m.events
    if(events.includes('goal'))return 'goal'
    if(events.includes('save'))return 'save'
    if(events.includes('foul')||(!m.shootout&&events.includes('penalty')))return 'foul'
    if(events.includes('post')||events.includes('miss'))return 'near'
    if(events.includes('tackle'))return 'tackle'
    if(!prev||m.phase!=='play'||m.restartKind||m.penaltyActive||m.shootout){this.duel=-1;return}
    const runner=m.players[m.owner]
    if(!runner||prev.owner!==m.owner)this.duel=-1
    const dx=b.x-prev.x,dz=b.z-prev.z,d2=dx*dx+dz*dz
    if(d2<1e-6||d2>1)return
    for(const p of m.players){
      if(p.team===(runner??m.players[m.receiver])?.team||p.id===prev.owner)continue
      const x=p.x-prev.x,z=p.z-prev.z
      const t=(x*dx+z*dz)/d2
      if(t>=0&&t<=1){
        const d=Math.hypot(x-dx*t,z-dz*t)
        if(d<.44&&b.y>1.79&&m.receiver>=0)return 'over'
        if(d<.16&&b.y<.28&&(m.receiver>=0||runner))return 'bridge'
      }
      if(runner){
        const dist=Math.hypot(p.x-runner.x,p.z-runner.z)
        const along=(runner.x-p.x)*runner.fx+(runner.z-p.z)*runner.fz
        if(dist<1.57&&along<-.21)this.duel=p.id
        if(p.id===this.duel&&along>.69){
          this.duel=-1
          if(dist<2.2&&Math.hypot(runner.vx,runner.vz)>3.7)return 'dribble'
        }
      }
    }
  }
}

// N’utiliser qu’une voix installée sur le périphérique, jamais une voix réseau.
// L'absence d’un timbre correspondant conserve le texte seul. Aucun appel distant.
export class LocalCrowd{
  private active?:SpeechSynthesisUtterance
  private next=0
  stop(){
    if(!this.active)return
    this.active=undefined
    // On ne met en lecture que lorsque la file locale est vide. Un mot
    // encore en attente doit aussi disparaître lorsqu’on coupe le son.
    window.speechSynthesis.cancel()
  }
  say(text:string,locale:string,volume:number,allowRegional=false){
    if(volume<=0||typeof window==='undefined'||!window.speechSynthesis||typeof SpeechSynthesisUtterance==='undefined')return
    const synth=window.speechSynthesis
    if(synth.speaking||synth.pending)return
    const voices=synth.getVoices().filter(v=>v.localService)
    const exact=voices.filter(v=>v.lang.toLowerCase().replace('_','-')===locale.toLowerCase())
    const installed=exact.length||!allowRegional?exact:voices.filter(v=>v.lang.toLowerCase().split(/[-_]/)[0]===locale.split('-')[0])
    if(!installed.length)return
    const line=new SpeechSynthesisUtterance(text)
    line.voice=installed[this.next++%installed.length]
    line.lang=line.voice.lang;line.pitch=.97+.06*Math.random();line.rate=1.065
    line.volume=volume*(.19+.03*Math.random())
    line.onend=line.onerror=()=>{if(this.active===line)this.active=undefined}
    this.active=line
    try{synth.speak(line)}catch{this.active=undefined}
  }
}
