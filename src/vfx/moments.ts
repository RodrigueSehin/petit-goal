// Traduit l'état du match en « moments » : les instants qui méritent un
// effet. Tout vient de ce que la simulation ou l'instantané réseau
// expose déjà (événements, ballon, possession). Rien n'est tiré au
// hasard ici et rien n'est écrit dans le match. Module pur.
import type { Match } from '../match.ts'
// Math.hypot n'est pas compilé en ligne par V8 et alloue ses arguments.
const len=(x:number,y:number,z:number)=>Math.sqrt(x*x+y*y+z*z)

export const KINDS=['kick','pass','power','boost','arrival','post','bar','save','tackle','dodge','trick','combo',
  'rush','rushEnd','goal','out','kickoff','end','penalty','miss'] as const
export type Kind=typeof KINDS[number]
export type Moment={
  kind:Kind
  /** Rang de ce moment dans la partie, par type. Sert de graine : il est identique sur les deux appareils. */ serial:number
  x:number;y:number;z:number;vx:number;vy:number;vz:number;speed:number
  /** Joueur concerné (-1 si inconnu) et son camp. */ actor:number;team:number
  flags:number
}
// Drapeaux d'un but ou d'une arrivée.
export const SPECIAL=1,TEAM=2,SMALL=4,HIGH=8
/** Vitesse à partir de laquelle une frappe ordinaire compte comme puissante, en m/s. */
export const POWER=17.5
const MAX=12
const index=new Map<string,number>(KINDS.map((k,i)=>[k,i]))
export const kindIndex=(k:Kind)=>index.get(k)!

export function createMoments(){
  const list:Moment[]=Array.from({length:MAX},()=>({kind:'kick' as Kind,serial:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,speed:0,actor:-1,team:0,flags:0}))
  const serials=new Uint32Array(KINDS.length)
  // Durées dans un tableau typé : un flottant de fermeture serait alloué à chaque écriture.
  const since=new Float64Array([9,9,9]),BOOST=0,TEAMPLAY=1,SMALLPLAY=2
  let count=0,last:Match|null=null,boosted=false,rush=false,restarted=true,boostActor=-1,ended=false
  function push(m:Match,kind:Kind,actor:number,flags=0){
    if(count>=MAX)return
    const o=list[count++],b=m.ball
    o.kind=kind;o.serial=serials[kindIndex(kind)]++
    o.x=b.x;o.y=b.y;o.z=b.z;o.vx=b.vx;o.vy=b.vy;o.vz=b.vz;o.speed=len(b.vx,b.vy,b.vz)
    o.actor=actor;o.team=actor>=0&&m.players[actor]?m.players[actor].team:0;o.flags=flags
  }
  /** Change de match. `same` : c'est une copie du même match (reprise, tirs au but), les rangs continuent. */
  function adopt(m:Match,same:boolean){
    if(m===last)return
    last=m;boosted=m.boosted;rush=!!m.rush
    if(same)return
    serials.fill(0);restarted=true;since.fill(9);boostActor=-1;ended=false
  }
  // Le dernier tireur n'est pas transmis à l'invité du Wi-Fi : à défaut, le joueur le plus proche du ballon.
  function kicker(m:Match){
    if(m.lastKicker>=0)return m.lastKicker
    let best=-1,d=1e9
    for(let i=0;i<m.players.length;i++){
      const p=m.players[i],q=(p.x-m.ball.x)*(p.x-m.ball.x)+(p.z-m.ball.z)*(p.z-m.ball.z)
      if(q<d){d=q;best=i}
    }
    return best
  }
  return {
    list,adopt,
    get count(){return count},
    /** Secondes depuis le dernier départ de spéciale (grand si aucun). */
    get sinceBoost(){return since[BOOST]},
    /**
     * À appeler une fois par image après la simulation. Avec `dt` nul
     * (image figée), aucun événement n'est relu.
     */
    read(m:Match,dt:number){
      count=0
      if(m!==last)adopt(m,false)
      if(dt<=0)return 0
      // Après le coup de sifflet final, le match ne vide plus ses événements :
      // on ne les lit qu'une fois.
      if(m.phase==='end'){
        if(ended)return 0
        ended=true
      }else ended=false
      since[BOOST]+=dt;since[TEAMPLAY]+=dt;since[SMALLPLAY]+=dt
      const events=m.events
      for(let i=0;i<events.length;i++){
        const e=events[i]
        if(e==='kick'||e==='pass'){
          const actor=kicker(m)
          if(restarted){restarted=false;push(m,'kickoff',actor)}
          push(m,e,actor)
          if(e==='kick'&&!m.boosted&&!m.shootout&&!m.penaltyActive&&len(m.ball.vx,m.ball.vy,m.ball.vz)>=POWER)push(m,'power',actor)
        }else if(e==='boost'){
          since[BOOST]=0;boostActor=m.boostPlayer
          push(m,'boost',m.boostPlayer)
        }else if(e==='post'){
          push(m,m.ball.y>m.crossbar-.3?'bar':'post',kicker(m))
        }else if(e==='save')push(m,'save',m.keeper>=0?m.keeper:-1,since[BOOST]<2.5?SPECIAL:0)
        else if(e==='tackle')push(m,'tackle',m.owner)
        else if(e==='dodge'||e==='trick')push(m,e,m.trick?m.trick.actor:m.owner)
        else if(e==='combo'){
          if(m.rush||m.comboResult==='team')since[TEAMPLAY]=0
          else since[SMALLPLAY]=0
          push(m,'combo',kicker(m),m.rush||m.comboResult==='team'?TEAM:SMALL)
        }else if(e==='rush'){since[TEAMPLAY]=0;push(m,'rush',m.rush?m.rush.source:m.owner,TEAM)}
        else if(e==='goal'){
          restarted=true
          push(m,'goal',m.goalPlayer,(since[BOOST]<3?SPECIAL:0)|(since[TEAMPLAY]<4?TEAM:0)|
            (since[SMALLPLAY]<3&&since[TEAMPLAY]>=4?SMALL:0)|(m.ball.y>m.crossbar*.6?HIGH:0))
        }else if(e==='out'||e==='end'||e==='penalty'||e==='miss')push(m,e,kicker(m))
      }
      // Fin de vol d'une spéciale : but, arrêt, montant ou simple retombée.
      if(boosted&&!m.boosted)push(m,'arrival',boostActor,SPECIAL)
      boosted=m.boosted
      if(rush&&!m.rush)push(m,'rushEnd',kicker(m),TEAM)
      rush=!!m.rush
      return count
    }
  }
}
export type Moments=ReturnType<typeof createMoments>
