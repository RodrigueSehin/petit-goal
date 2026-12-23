import type { Match, Side } from './match.ts'
import type { StadiumId } from './stadiums.ts'

// Le stade fixe la langue, le camp fixe l'emplacement. Le générateur et le
// jeu partagent les mêmes textes, même en mode muet ou hors connexion.
export const reactions=['chance','score','save','miss','special'] as const
export type Reaction=typeof reactions[number]
export type Highlight={cue:Reaction;team:Side}
// pending : textes de travail, pas encore relus par des locuteurs, donc exclus de la génération des voix.
type Chant={recordedAt?:StadiumId;pending?:true;locale:string;lines:Record<Reaction,[string,string,string]>;wind:number;traffic:number;chime:number}
// Registre du français ivoirien, un jeu de répliques par terrain. Textes de travail,
// à faire relire par des locuteurs avant toute prise de voix (voir PLAN.md, phase 4).
const ivoirien=(locale:string,wind:number,traffic:number,chime:number,lines:Chant['lines']):Chant=>({locale,wind,traffic,chime,lines,pending:true})
// Partager les prises françaises sans scander le nom d'une autre ville.
const neutral:Chant={locale:'fr-FR',wind:340,traffic:1,chime:330,recordedAt:'paris',lines:{
  chance:['Allez !','Vas-y !','Poussez !'],
  score:['Buuut !','Ouiii !','Ça rentre !'],
  save:['Quel arrêt !','Le mur !','Bien joué !'],
  miss:['Oh !','Ooooh…','Oh, dommage !'],
  special:['La classe !','Magique !','Quel geste !']
}}
export const CHANTS:Record<StadiumId,Chant>={
  chezln:ivoirien('fr-CI',340,1,262,{
    chance:['Allez Cocody !','Vas-y, mon frère !','C’est parti !'],
    score:['Buuut !','Cocody, hé !','On est ensemble !'],
    save:['Le mur !','Bien capté !','Doucement, gardien !'],
    miss:['Oh !','Ooooh…','Oh, doucement !'],
    special:['Le show !','C’est chaud !','Quel geste !']
  }),
  biyem:ivoirien('fr-CI',340,1,330,{
    chance:['Allez Abobo !','Vas-y, gars !','Go, go !'],
    score:['Buuut !','Abobo, hé !','On est ensemble !'],
    save:['Le mur !','Bien pris !','Quel arrêt !'],
    miss:['Oh !','Ooooh…','Oh, doucement !'],
    special:['C’est chaud !','Le talent !','Ça joue !']
  }),
  douala:ivoirien('fr-CI',436,1.05,349,{
    chance:['Allez Yop !','Vas-y, mon frère !','Ça vient !'],
    score:['Buuut !','Yop city, hé !','C’est chaud !'],
    save:['Le gardien !','Bien capté !','Quel mur !'],
    miss:['Oh…','Ooooh !','Oh, doucement !'],
    special:['Quel style !','Ça joue !','Le show !']
  }),
  dschang:ivoirien('fr-CI',285,.91,392,{
    chance:['Allez Yakro !','Go, gars !','C’est là !'],
    score:['Buuut !','Yakro, hé !','On est ensemble !'],
    save:['Le mur !','Bien sorti !','Quel arrêt !'],
    miss:['Oh !','Ooooh…','Oh, doucement !'],
    special:['C’est propre !','Le talent !','Ça joue !']
  }),
  kribi:ivoirien('fr-CI',564,0,294,{
    chance:['Allez Bassam !','Go, go !','Vas-y !'],
    score:['Buuut !','Bassam, hé !','Ça rentre !'],
    save:['Bravo !','Solide !','Bel arrêt !'],
    miss:['Oh !','Oh, oh…','Ooooh !'],
    special:['Trop fort !','Quel show !','C’est chaud !']
  }),
  quartier:ivoirien('fr-CI',375,1.16,277,{
    chance:['Allez Adjamé !','Vas-y, mon frère !','Go, go !'],
    score:['Buuut !','Adjamé, hé !','On est ensemble !'],
    save:['Le mur !','Bien capté !','Le gardien !'],
    miss:['Oh !','Ooooh…','Oh, doucement !'],
    special:['Le show !','C’est chaud !','Quel geste !']
  }),
  rose:ivoirien('fr-CI',297,.72,523,{
    chance:['Allez Treich !','Vas-y !','Poussez !'],
    score:['Buuut !','Treich, hé !','Ça rentre !'],
    save:['Quel arrêt !','Bien joué !','Le mur !'],
    miss:['Oh !','Ooooh…','Oh, dommage !'],
    special:['La classe !','Quel geste !','Magique !']
  }),
  abidjan:ivoirien('fr-CI',352,.92,466,{
    chance:['Allez Marcory !','Vas-y, gars !','Go, go !'],
    score:['Buuut !','Marcory, hé !','On est ensemble !'],
    save:['Le mur !','Bien capté !','Quel arrêt !'],
    miss:['Oh !','Ooooh…','Oh, doucement !'],
    special:['Le show !','C’est chaud !','Quel geste !']
  }),
  dakar:{...neutral,locale:'fr-SN',traffic:.49,wind:489,chime:421},
  atlas:{...neutral,locale:'fr-MA',traffic:.3,wind:312,chime:447},
  // Salle couverte : ni circulation ni vent, le public résonne sous le toit.
  salle:{...neutral,locale:'fr-CI',traffic:0,wind:180,chime:392},
  paris:{locale:'fr-FR',wind:262,traffic:.61,chime:370,lines:{
    chance:['Allez !','Vas-y !','Poussez !'],
    score:['Buuut !','Ouiii !','Paris, Paris !'],
    save:['Quel arrêt !','Le mur !','Bien joué !'],
    miss:['Oh !','Ooooh…','Oh, dommage !'],
    special:['La classe !','Magique !','Quel geste !']
  }},
  rio:{locale:'pt-BR',wind:372,traffic:1.16,chime:415,lines:{
    chance:['Vai, vai !','Bora !','Pra cima !'],
    score:['Gooool !','É gol !','Dá-lhe, Rio !'],
    save:['Pegou !','Defesaça !','Goleirão !'],
    miss:['Ô !','Ooooh…','Oh, quase !'],
    special:['Que isso !','Show !','Que jogada !']
  }},
  naples:{locale:'it-IT',wind:407,traffic:1.23,chime:440,lines:{
    chance:['Jamme !','Dai, dai !','Forza !'],
    score:['Gooool !','Napoli, olè !','Che gol !'],
    save:['Paratona !','Grande !','Che parata !'],
    miss:['Oh !','Ooooh…','Oh, no !'],
    special:['Guagliò !','Che magia !','Mamma mia !']
  }},
  buenos:{locale:'es-AR',wind:281,traffic:.73,chime:311,lines:{
    chance:['¡Dale!','¡Vamos, che!','¡Metele!'],
    score:['¡Gooool!','¡Golazo!','¡Vamos, vamos!'],
    save:['¡Atajadón!','¡Qué manos!','¡Bien, che!'],
    miss:['¡Oh!','¡Ooooh!','¡Oh, casi!'],
    special:['¡Qué crack!','¡Olé!','¡Qué lujo!']
  }},
  london:{locale:'en-GB',wind:657,traffic:.58,chime:247,lines:{
    chance:['Come on!','Go on!','Have a go!'],
    score:['Get in!','Yeees!','Here we go!'],
    save:['What a save!','Safe hands!','Keeper!'],
    miss:['Oh!','Ooooh…','Oh, so close!'],
    special:['Class!','Lovely!','What a touch!']
  }},
  tokyo:{locale:'ja-JP',wind:318,traffic:.53,chime:494,lines:{
    chance:['いけー！','いけ、いけ！','今だ！'],
    score:['ゴール！','やったー！','東京、オー！'],
    save:['ナイスセーブ！','止めた！','守った！'],
    miss:['おおっ！','おおーっ…','ああ、惜しい！'],
    special:['うまい！','すごい！','さすが！']
  }}
}

export function recordingCity(id:StadiumId,cue:Reaction,index:number):StadiumId{
  // La réplique du neutre ne correspond à aucune prise : le chœur synthétique la porte.
  if(CHANTS[id].lines===neutral.lines&&cue==='score'&&index===2)return id
  return CHANTS[id].recordedAt??id
}
export function recordingKey(id:StadiumId,cue:Reaction,index:number){
  return recordingCity(id,cue,index)+'-'+cue+'-'+index
}

export class Variants {
  private last=new Map<string,number>()
  next(id:StadiumId,cue:Reaction){
    const key=id+'/'+cue, old=this.last.get(key)
    const index=old===undefined?Math.floor(Math.random()*3):(old+1+Math.floor(Math.random()*2))%3
    this.last.set(key,index)
    return {index,text:CHANTS[id].lines[cue][index]}
  }
}

const opposite=(team:Side):Side=>team===0?1:0
// Un boost indique une tentative. Pour une passe, attendre le contrôle. Pour
// un dribble, attendre l'esquive ou la fin du geste avec le ballon au pied.
// Un tir et un arrêt spéciaux restent avant tout un but ou un arrêt.
export class Highlights {
  private shot?:Side
  private result=false
  private play?:{actor:number,team:Side,kind:'pass'|'dribble'|'defence',receiver:number}
  private danger=-1
  reaction(m:Match):Highlight|undefined{
    const {events,players,ball:b,owner}=m
    const end:Side=b.x>=0?0:1
    const kicker=m.spot?.team??players[m.lastKicker]?.team
    const holder=players[owner]
    if(events.includes('kick')){
      this.shot=kicker??(b.vx>0?0:1)
      this.result=false
      this.play=undefined
    }
    if(events.includes('penalty')||events.includes('pass')){
      this.result=false
      this.shot=undefined
      this.play=undefined
    }
    const shooter=this.shot??kicker??end
    if(events.includes('boost')&&!m.penaltyActive&&!m.shootout){
      const actor=m.boostPlayer, s=m.techniques[actor], team=players[actor]?.team
      if(s&&team!==undefined&&!events.includes('kick')){
        const kind=s.id==='fake'?'dribble':s.kind
        if(kind==='pass'||kind==='dribble'||kind==='defence')this.play={actor,team,kind,receiver:m.receiver}
      }
    }
    const action=this.play
    const shot=this.shot
    const settled=this.result
    // À Peckham la grille du fond renvoie un tir hors cadre sans sortie.
    const direction=shot===0?1:-1
    const wall=!!m.stadium.fence&&!holder&&b.x*direction>m.pitch.halfLength-.9&&b.vx*direction<0
    const miss=events.includes('post')||events.includes('miss')||
      (shot!==undefined&&(wall||events.includes('out')&&m.restartKind==='goalKick'))
    if(miss||events.includes('save')||events.includes('goal')||events.includes('out')||m.phase!=='play'){
      this.shot=undefined
      this.play=undefined
      this.result=true
      this.danger=-1
      if(events.includes('goal'))return {cue:'score',team:m.scorer===0||m.scorer===1?m.scorer:end}
      // En jeu le gardien peut déjà avoir repoussé le ballon et être devenu
      // le dernier joueur à le toucher. Le côté de la cage fait foi.
      if(events.includes('save'))return {cue:'save',team:players[m.keeper]?.team??opposite(end)}
      if(miss&&!settled&&m.spot?.result!=='save')return {cue:'miss',team:shooter}
      return
    }
    if(m.restartKind)return
    if(action){
      const {actor,team,kind,receiver}=action,move=m.moves[team]
      const controlled=kind==='pass'&&holder&&holder.team===team&&(owner===receiver||receiver<0)
      const carried=kind==='dribble'&&owner===actor&&(move?.evaded||!move&&!m.boosted)
      const stolen=kind==='defence'&&owner===actor&&events.includes('tackle')
      if(controlled||carried||stolen){
        this.play=undefined
        return {cue:'special',team}
      }
      if(kind==='pass'?holder||events.includes('tackle'):!move&&!m.boosted)this.play=undefined
    }
    if(holder||events.includes('tackle'))this.shot=undefined
    if(events.includes('kick'))return {cue:'chance',team:shooter}
    const open=holder&&(holder.team?-1:1)*b.x>m.pitch.halfLength-6.5&&Math.abs(b.z)<m.pitch.boxHalfWidth
    const before=this.danger
    this.danger=open?holder.team:-1
    if(open&&before!==holder.team&&!m.penaltyActive&&!m.shootout)return {cue:'chance',team:holder.team}
  }
}
