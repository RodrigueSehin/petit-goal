import { Match, RUSH_RATE, type MatchEvent, type Input, type RestartKind } from './match.ts'
import { attendants, phases as childPhases } from './retrieval.ts'
import { chargeByte, receiveCharge } from './specials/visual.ts'
import { matchRules, sameRules, type MatchRules } from './matchRules.ts'
import { modes } from './shootout/modes.ts'
import { STADIUMS } from './stadiums.ts'
import { squads } from './squads.ts'

// Les règles du match et la reprise après la mi-temps sont communes aux deux postes.
export const PROTOCOL = 9
export const GAME_VERSION = '0.9.0'
export type Duel = 'versus'
export type Setup = {
  mode: Duel, rule: number, level: number, flipped: boolean, rules?:MatchRules,
  fixture: { home: number, away: number, ground: number }
}
export type PeerInput = Input & { shootHeld: boolean }
export const idle = ():PeerInput => ({x:0,z:0,pass:false,shoot:false,sprint:false,swap:false,shootHeld:false})
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x))
const uint=(n:unknown,max:number)=>Number.isInteger(n)&&Number(n)>=0&&Number(n)<=max
export const validClub=(id:unknown)=>uint(id,squads.length-1)
export function validSetup(v:unknown):v is Setup{
  const s=v as Partial<Setup> | null
  return !!(s && s.mode==='versus' && uint(s.rule,modes.length-1) && uint(s.level,2)
    && (s.rules===undefined||s.rules&&sameRules(s.rules,matchRules(modes[s.rule!][0],s.rules)))
    && typeof s.flipped==='boolean' && s.fixture && validClub(s.fixture.home)
    && s.fixture.home!==s.fixture.away && validClub(s.fixture.away) && uint(s.fixture.ground,STADIUMS.length-1))
}
const flags=['pass','shoot','sprint','swap','through','lob','shootHeld'] as const
export function inputPacket(input:PeerInput,seq:number){
  const out=new DataView(new ArrayBuffer(8))
  out.setUint8(0,PROTOCOL)
  out.setUint32(1,seq)
  out.setInt8(5,Math.round(clamp(input.x,-1,1)*127))
  out.setInt8(6,Math.round(clamp(input.z,-1,1)*127))
  out.setUint8(7,flags.reduce((bits,k,i)=>bits|(Number(!!input[k])<<i),0))
  return out.buffer
}

export class PeerKeys {
  seq=0
  private current=idle()
  private aim?:{x:number,z:number}
  private last=0
  private expire(now:number){
    if(now-this.last>450){
      this.current=idle()
      this.aim=undefined
    }
  }
  accept(bytes:ArrayBuffer,now:number){
    if(bytes.byteLength!==8)return false
    const view=new DataView(bytes),seq=view.getUint32(1)
    if(view.getUint8(0)!==PROTOCOL||seq<=this.seq)return false
    this.expire(now)
    this.seq=seq
    this.last=now
    const b=view.getUint8(7),k=this.current
    k.x=clamp(view.getInt8(5)/127,-1,1)
    k.z=clamp(view.getInt8(6)/127,-1,1)
    // Une salve du relais peut contenir la passe puis le retour du stick
    // au neutre. Garder la visée pour le seul pas qui joue l'impulsion.
    for(const [i,key] of flags.entries()){
      const on=!!(b & (1<<i))
      if(on&&(key==='pass'||key==='shoot'||key==='through'||key==='lob'))this.aim={x:k.x,z:k.z}
      k[key]=key==='sprint'||key==='shootHeld'?on:k[key]||on
    }
    // Un tir peut être réorienté jusqu'au relâchement.
    if(k.shoot&&(k.x||k.z))this.aim={x:k.x,z:k.z}
    return true
  }
  read(now:number){
    this.expire(now)
    const value={...this.current,...this.aim}
    this.aim=undefined
    this.current.shoot=this.current.pass=this.current.swap=this.current.through=this.current.lob=false
    return value
  }
}

const phases=['play','goal','end'] as const
const restarts:(RestartKind|null)[]=[null,'throw','goalKick','corner','penalty']
const roles=['active','secondActive','owner','receiver','scorer','goalPlayer','restartTeam','restartPlayer','thrower','keeper','boostPlayer'] as const
const pairs=['score','penaltyScore','penaltyShots'] as const
const header=56,playerBytes=13
// Instantané complet et indépendant. Une perte ne casse jamais les suivants.
// Vitesses du ballon en 1/3 m/s, des joueurs en 1/14 m/s, positions au millimètre.
export function framePacket(m:Match,seq:number,ack:number,approach=0,round=0,flipped=false){
  const retrieval=m.retrieval
  const moving=m.attendants.filter(c=>c.phase!=='idle')
  const extra=moving.length||retrieval?2+10*moving.length+(retrieval?4:0)+(retrieval?.self?2:0)+(retrieval?.original?6:0):0
  const view=new DataView(new ArrayBuffer(header+playerBytes*m.players.length+extra))
  let i=0
  const byte=(v:number)=>view.setUint8(i++,clamp(Math.round(v),0,255))
  const axis=(v:number)=>view.setInt8(i++,clamp(Math.round(v),-127,127))
  const pos=(v:number)=>{view.setInt16(i,clamp(Math.round(v*1000),-32768,32767));i+=2}
  const wide=(v:number)=>{view.setUint32(i,v);i+=4}
  const d=m.duoPose
  byte(PROTOCOL);wide(seq);wide(ack)
  byte(phases.indexOf(m.phase));byte(restarts.indexOf(m.restartKind))
  byte(+m.shootout|(+m.boosted<<1)|(+d.flight<<2)|(+d.caught<<3)|(+d.running<<4)|(+d.returning<<5)|(+d.pending<<6)|(m.rush?128:0))
  view.setUint16(i,Math.min(65535,Math.round(m.time*120)));i+=2
  for(const k of pairs){byte(m[k][0]);byte(m[k][1])}
  for(const k of roles)axis(m[k])
  byte(m.restartTime*40);byte(m.throwWindup*255);byte(m.throwTime*250);byte(m.missTime*100)
  byte(m.boostCooldown*20);byte(d.away*20);byte(d.age*60);byte(d.stride*40)
  // Avant l'indice corporel, la visée reste privée, même pendant l'élan.
  const hidden=m.spot&&(m.spot.strike<0||!m.spot.committed)
  axis(d.green*127);axis(d.red*127);axis(hidden?0:m.penaltyAim*32);byte(approach*255)
  const b=m.ball
  pos(b.x);pos(b.y);pos(b.z);axis(b.vx*3);axis(b.vy*3);axis(b.vz*3)
  byte(m.throwAim+1);byte(round%256)
  byte(chargeByte(m,flipped))
  byte(+m.secondHalf*128+ +m.extraTime*64+Math.ceil(m.interval*20))
  i=header
  for(const p of m.players){
    pos(p.x);pos(p.z);axis(p.vx*14);axis(p.vz*14)
    axis(Math.atan2(p.fz,p.fx)*40)
    byte(p.kick*255/.32);byte((p.tackleFoot?128:0)|Math.round(p.lunge*200));byte(p.recovery*100)
    byte((p.dodge??0)*600);byte((p.slide??0)*240)
    byte((p.jump?128:0)|((p.tackleFoot??1)<0?64:0)|clamp(Math.round((p.stumble??0)*60),0,63))
  }
  // Uniquement les enfants en mouvement, y compris pendant leur retour.
  // L'invité n'a pas à rejouer la sortie si la première trame s'est perdue.
  if(extra){
    byte(moving.reduce((mask,c)=>mask|(1<<c.id),retrieval?.self?retrieval.method==='foot'?128:64:0))
    const r=retrieval
    byte(r?(1+r.child)|(r.server<<3)|(r.spare?64:0)|(r.skipped?128:0):0)
    if(r){
      byte(r.elapsed*80);byte(r.duration*80);byte(r.catch*255);byte(r.flight*255)
      if(r.self){byte(r.childDuration*80);byte(r.bend*255)}
      if(r.original){pos(r.original.x);pos(r.original.y);pos(r.original.z)}
    }
    for(const c of moving){
      byte(childPhases.indexOf(c.phase))
      pos(c.x);pos(c.z);axis(Math.atan2(c.fz,c.fx)*40)
      byte(c.speed*20);byte(c.bend*255);byte(c.raise*255);byte(c.stride*40)
    }
  }
  return view.buffer
}
export function decodePacket(m:Match,bytes:ArrayBuffer){
  const core=header+playerBytes*m.players.length
  if(bytes.byteLength<core||bytes.byteLength>core+72||bytes.byteLength===core+1)return null
  const view=new DataView(bytes)
  let i=0
  const byte=()=>view.getUint8(i++),axis=()=>view.getInt8(i++)
  const pos=()=>{const v=view.getInt16(i);i+=2;return v/1000}
  const wide=()=>{const v=view.getUint32(i);i+=4;return v}
  if(byte()!==PROTOCOL)return null
  const seq=wide(),ack=wide(),phase=phases[byte()],kind=restarts[byte()],bits=byte()
  if(!phase||kind===undefined)return null
  m.phase=phase;m.restartKind=kind;m.shootout=!!(bits&1);m.boosted=!!(bits&2)
  m.time=view.getUint16(i)/120;i+=2
  for(const k of pairs){m[k][0]=byte();m[k][1]=byte()}
  for(const k of roles){
    const id=axis()
    if(id < (k==='active'?0:-1)||id>=(k==='scorer'||k==='restartTeam'?2:m.players.length))return null
    m[k]=id
  }
  if(m.restartKind && m.restartPlayer<0)return null
  m.restartTime=byte()/40;m.throwWindup=byte()/255;m.throwTime=byte()/250;m.missTime=byte()/100
  m.boostCooldown=byte()/20
  m.duoPose={
    away:byte()/20,age:byte()/60,stride:byte()/40,green:axis()/127,red:axis()/127,
    flight:!!(bits&4),caught:!!(bits&8),running:!!(bits&16),returning:!!(bits&32),pending:!!(bits&64)
  }
  m.penaltyAim=axis()/32
  const approach=byte()/255
  const b=m.ball
  b.x=pos();b.y=pos();b.z=pos();b.vx=axis()/3;b.vy=axis()/3;b.vz=axis()/3
  m.throwAim=byte()-1
  if(m.throwAim>=m.players.length)return null
  const round=byte()
  receiveCharge(m,byte())
  const period=byte()
  m.secondHalf=!!(period&128)
  m.extraTime=!!(period&64)
  m.interval=(period&63)/20
  i=header
  for(const p of m.players){
    p.x=pos();p.z=pos();p.vx=axis()/14;p.vz=axis()/14
    const face=axis()/40
    p.fx=Math.cos(face);p.fz=Math.sin(face)
    p.kick=byte()*.32/255;const tackle=byte();p.lunge=(tackle&127)/200;p.recovery=byte()/100
    p.dodge=byte()/600;p.slide=byte()/240
    const pose=byte()
    p.jump=!!(pose&128);p.tackleFoot=tackle&128?(pose&64?-1:1):0;p.stumble=(pose&63)/60
  }
  m.retrieval=null
  let mask=0
  if(i<bytes.byteLength){
    // Les six bits bas désignent les enfants visibles, les deux bits hauts
    // portent le choix de l'hôte (0 enfant, 1 mains, 2 pied).
    const bits=byte(),role=bits>>6,self=role>0
    mask=bits&63
    const info=byte(),child=(info&7)-1,server=(info>>3)&7,spare=!!(info&64)
    const count=m.attendants.filter(c=>mask&(1<<c.id)).length
    if(role===3||self&&(!info||spare||child!==server)||!mask||bytes.byteLength!==i+count*10+(info?4:0)+(spare?6:0)+(self?2:0))return null
    if(info){
      if(!kind||child<0||child>=6||server>=6||!(mask&(1<<child))||!(mask&(1<<server)))return null
      const elapsed=byte()/80,duration=byte()/80,catching=byte()/255,flight=byte()/255
      if(!duration||elapsed>duration)return null
      const original=spare?{x:pos(),y:pos(),z:pos()}:null
      const childDuration=self?byte()/80:duration,bend=self?byte()/255:0
      m.retrieval={self,method:self?(role===1?'hands':'foot'):null,childDuration,bend,child,server,elapsed,duration,spare,skipped:!!(info&128),catch:catching,flight,original}
    }
  }
  for(const c of m.attendants){
    if(!(mask&(1<<c.id))){
      if(c.phase!=='idle')Object.assign(c,attendants(m.pitch)[c.id])
      continue
    }
    const phase=childPhases[byte()]
    if(!phase||phase==='idle')return null
    c.phase=phase
    c.x=pos();c.z=pos()
    const yaw=axis()/40
    c.fx=Math.cos(yaw);c.fz=Math.sin(yaw)
    c.speed=byte()/20;c.bend=byte()/255;c.raise=byte()/255;c.stride=byte()/40
  }
  return {seq,ack,approach,round,slow:!!(bits&128)}
}

export class Playback {
  private queue:{arrived:number,stamp:number,clock:number,live:boolean,slow:boolean,bytes:ArrayBuffer}[]=[]
  private jitter=0
  private delay=100
  private targetDelay=100
  private latest=0
  private round:number
  private pending:{seq:number,x:number,z:number}[]=[]
  sent(seq:number,k:PeerInput){
    this.pending.push({seq,x:k.x,z:k.z})
    if(this.pending.length>48)this.pending.shift()
  }
  private preview:Match
  private correction={id:-1,x:0,z:0}
  approach=0
  constructor(game:Match,round=0){this.preview=new Match(game.options);this.round=round}
  push(bytes:ArrayBuffer,now:number){
    const packet=decodePacket(this.preview,bytes)
    if(!packet||packet.seq<=this.latest||packet.round!==this.round%256)return false
    this.latest=packet.seq
    // L'horloge du match reste régulière même si plusieurs paquets arrivent
    // ensemble. Elle s'arrête pendant les remises et les célébrations.
    const clock=this.preview.time*1000,prev=this.queue.at(-1),slow=packet.slow
    const live=this.preview.phase==='play'&&!this.preview.interval&&!this.preview.restartKind&&!this.preview.penaltyActive
    let stamp=now
    if(prev){
      // Le temps de jeu s'écoule à 60 % pendant une attaque d'équipe.
      const elapsed=(clock-prev.clock)/(prev.slow?RUSH_RATE:1),interval=now-prev.arrived
      if(interval>350||elapsed>350||elapsed<0){
        this.queue.length=0
        this.correction.id=-1
        this.pending.length=0
        this.jitter=0
        this.delay=this.targetDelay=100
      }else if(live&&prev.live&&elapsed>0){
        const expected=prev.stamp+elapsed
        // Corriger la dérive au plus de deux millisecondes par paquet.
        // Borner aussi le décalage cumulé si l'hôte lui-même perd des images.
        stamp=Math.max(prev.stamp,clamp(expected+clamp((now-expected)*.08,-2,2),now-60,now+60))
        const error=Math.min(120,Math.max(Math.abs(interval-elapsed),elapsed-(prev.slow?50/RUSH_RATE:50)))
        this.jitter+=(error-this.jitter)*(error>this.jitter ? .22 : .06)
        this.targetDelay=Math.min(140,(slow?105:72)+this.jitter*.72)
      }else{
        this.targetDelay=100
        stamp=Math.max(stamp,prev.stamp)
      }
    }
    this.queue.push({arrived:now,stamp,clock,live,slow,bytes})
    if(this.queue.length>12)this.queue.shift()
    return true
  }
  draw(game:Match,now:number,dt:number,keys:PeerInput,who:1|2){
    // Limiter la variation du délai pour ne jamais rejouer une image en arrière.
    this.delay+=clamp(this.targetDelay-this.delay,-dt*40,dt*80)
    const q=this.queue,at=now-this.delay
    while(q.length>1&&q[1].stamp<=at)q.shift()
    if(!q.length)return
    const packet=decodePacket(game,q[0].bytes)!
    this.approach=packet.approach
    while(this.pending.length&&this.pending[0].seq<=packet.ack)this.pending.shift()
    const next=this.preview
    if(q.length>1&&decodePacket(next,q[1].bytes)&&game.phase===next.phase&&game.restartKind===next.restartKind&&
       !game.interval&&!next.interval&&game.secondHalf===next.secondHalf&&game.penaltyActive===next.penaltyActive){
      const mix=clamp((at-q[0].stamp)/Math.max(1,q[1].stamp-q[0].stamp),0,1)
      for(const p of game.players){
        const t=next.players[p.id]
        p.x+=(t.x-p.x)*mix;p.z+=(t.z-p.z)*mix
        p.vx+=(t.vx-p.vx)*mix;p.vz+=(t.vz-p.vz)*mix
      }
      for(const c of game.attendants){
        const q=next.attendants[c.id]
        if(c.phase==='idle' && q.phase==='idle')continue
        for(const k of ['x','z','speed','raise','bend'] as const)c[k]+=(q[k]-c[k])*mix
        const delta=q.stride-c.stride
        c.stride+=Math.atan2(Math.sin(delta),Math.cos(delta))*mix
      }
      const a=game.retrieval,b=next.retrieval
      if(a&&b&&a.child===b.child){
        for(const k of ['elapsed','catch','flight','bend'] as const)a[k]+=(b[k]-a[k])*mix
      }
      for(const k of ['x','y','z'] as const)game.ball[k]+=(next.ball[k]-game.ball[k])*mix
    }
    // Prédiction strictement visuelle. Amortir la correction du propriétaire,
    // jamais celle du score, du tir ou d'une remise en jeu.
    const p=game.players[who===1?game.active:game.secondActive],c=this.correction
    if(!p||game.phase!=='play'||game.interval||game.restartKind||game.awaitingKickoff||game.shootout||game.penaltyActive||p.recovery>0||game.catchPose>0){
      c.id=-1;return
    }
    const speed=(keys.sprint?5.8:4.35)*(game.owner===p.id?.9:1)
    const dx=p.x,dz=p.z
    if(c.id!==p.id||Math.hypot(dx-c.x,dz-c.z)>1.65){
      c.id=p.id;c.x=dx;c.z=dz
    }
    const follow=1-Math.exp(-dt*14)
    const step=speed*dt/Math.max(1,Math.hypot(keys.x,keys.z))
    c.x+=keys.x*step;c.z+=keys.z*step
    // Après acquittement, rejouer au plus 150 ms des déplacements encore
    // en transit pour éviter d’extrapoler à travers une collision.
    let targetX=dx,targetZ=dz
    for(let i=Math.max(this.pending.length-18,0);i<this.pending.length;i++){
      const {x,z}=this.pending[i],stride=speed/(120*Math.max(1,Math.hypot(x,z)))
      targetX+=x*stride;targetZ+=z*stride
    }
    c.x+=(targetX-c.x)*follow;c.z+=(targetZ-c.z)*follow
    p.x=clamp(c.x,-game.pitch.halfLength,game.pitch.halfLength)
    p.z=clamp(c.z,-game.pitch.halfWidth,game.pitch.halfWidth)
    if(game.owner===p.id){game.ball.x+=p.x-dx;game.ball.z+=p.z-dz}
  }
}

// Doublons éliminés même si le dernier accusé s’est perdu.
export class Events {
  private serial=0
  private read=0
  private sent=new Map<number,string>()
  private pending=new Map<number,MatchEvent[]>()
  add(events:MatchEvent[],session='',round=0){
    if(events.length)this.sent.set(++this.serial,JSON.stringify({kind:'events',seq:this.serial,events,session,round}))
  }
  packets(){return this.sent.values()}
  ack(last:number){for(const seq of this.sent.keys())if(seq<=last)this.sent.delete(seq)}
  receive(seq:number,events:MatchEvent[],onEvent:(events:MatchEvent[])=>void){
    if(!uint(seq,this.read+64)||!Array.isArray(events)||events.length>24)return this.read
    if(seq>this.read)this.pending.set(seq,events)
    while(this.pending.has(this.read+1)){
      const item=this.pending.get(++this.read)!
      this.pending.delete(this.read)
      onEvent(item)
    }
    return this.read
  }
}
