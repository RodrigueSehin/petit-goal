import { streetOffset } from './routes/quartier.ts'
import { Highlights } from './stadiumAudio.ts'
import type { LocalPerson } from './extras.ts'
import type { Match } from './match.ts'
import type { StadiumId } from './stadiums.ts'
import { club, matchShirts } from './squads.ts'

export type Attendant = {
  id:number, x:number, z:number, fx:number, fz:number, speed:number, bend:number, raise:number,
  phase:'idle'|'run'|'pickup'|'throw'|'return', stride:number
}
export type CrowdMatch = Match & {
  attendants?:readonly Attendant[], retrieval?:{child:number,elapsed:number,duration:number,spare:boolean,server?:number}|null
}
export type Cue = 'chance'|'score'|'save'|'miss'|'special'
type Habit = 'phone'|'flag'|'drink'|'peanuts'|'bag'|'umbrella'|'scarf'|'talk'|'sit'|'clap'
type Hair = 'puffs'|'cap'|'headwrap'|'waves'|'fade'|'sunhat'|'pony'|'curls'|'braids'|'bonnet'|'crop'|'bob'
type Shape = 'enfant'|'ado'|'mince'|'fort'|'grand'|'aîné'
export type Profile = {
  shape:Shape, female:boolean, tall:number, wide:number, head:number, hair:Hair, habit:Habit,
  jacket:boolean, skirt:boolean, print:number, glasses:boolean, beard:boolean, child:boolean, local?:LocalPerson
}
export type Seat = Profile & {
  id:number, model:number, slot:number, x:number, y:number, z:number, yaw:number, team:number,
  colors:number[], phase:number, delay:number, follow:number, hairBias:number
}

const {sin,cos,sqrt,max,min,abs,PI}=Math
const TAU=2*PI
const size:Record<Shape,[number,number,number]>={
  enfant:[.77,.775,.9],ado:[.91,.85,.94],mince:[.953,.86,.965],
  fort:[.966,1.20,1.055],grand:[1.063,.99,1],aîné:[.912,.99,.96]
}
const casting:[Shape,boolean,Hair,Habit][]=[
  ['enfant',true,'puffs','clap'],['grand',false,'cap','flag'],['mince',true,'headwrap','bag'],
  ['fort',false,'waves','drink'],['ado',true,'fade','phone'],['aîné',false,'sunhat','sit'],
  ['enfant',false,'crop','peanuts'],['mince',false,'curls','talk'],['grand',true,'braids','scarf'],
  ['fort',true,'bonnet','umbrella'],['ado',false,'pony','clap'],['aîné',true,'bob','sit']
]
const shades=[0x65392f,0x804132,0x9d5039,0xa96041,0xbe724b,0xce8757,0xe09a6b,0xecab80,0xf6bf95,0xf7cfab]
const dyes=[0x241830,0x372033,0x271b28,0x402339,0x4b2734,0x602f25,0x693a24,0x99613e]
type Wardrobe={skin:number[], hair:number[], cloth:number[], fabric:number, cold:number}
// Les tons de rue se mêlent aux couleurs des deux clubs. Les profils ne changent
// ni le camp, ni le comportement d'une personne en fonction de sa carnation.
const wardrobe:Record<StadiumId,Wardrobe>={
  rose:{skin:[1,3,0,4,2,5],hair:[0,2,1,3],cloth:[0xf96872,0xff9a45,0x6d1958,0x08a29a,0xf7ce77],fabric:1,cold:0},
  dakar:{skin:[0,1,2,3,4],hair:[1,0,3],cloth:[0xf9bb24,0x195e7a,0xc2382b,0xf7eac7,0x00a381],fabric:4,cold:0},
  abidjan:{skin:[0,2,3,1,4,5],hair:[2,1,0,3],cloth:[0xf77f00,0x6946b9,0xffdf65,0x009e60,0x327a9f],fabric:2,cold:0},
  atlas:{skin:[3,4,5,7,8,6],hair:[0,2,1,4],cloth:[0x137454,0xe64954,0xf6ebda,0x269b87,0x235774],fabric:5,cold:2},
  // Public de la finale du monde : les couleurs de plusieurs nations dans la même salle.
  salle:{skin:[0,1,2,3,4,5,6,7,8],hair:[0,1,2,3,4],cloth:[0xf77f00,0x009e60,0xffdf00,0x1d4fa0,0xffffff,0xce1126],fabric:3,cold:0},
  quartier:{skin:[0,2,3,1,5,4],hair:[0,1,2,3],cloth:[0xfbb635,0x13a586,0xca3862,0x3765ab,0xffe1ba],fabric:2,cold:0},
  biyem:{skin:[1,2,3,4,0,5],hair:[0,1,2,3],cloth:[0xe9a431,0x248b86,0xc0483c,0x6e4775,0xffe3ad],fabric:1,cold:0},
  douala:{skin:[0,3,2,1,4,6],hair:[0,2,4,1],cloth:[0xeb6135,0x2069a5,0xf6b81d,0x13876c,0xc13784],fabric:2,cold:0},
  dschang:{skin:[2,3,1,0,4,5],hair:[0,2,3],cloth:[0x81403e,0xffcf62,0x7c5499,0x346c58,0x2e415e],fabric:3,cold:6},
  kribi:{skin:[3,1,4,5,2,0],hair:[2,0,1],cloth:[0x31afb5,0xff8a55,0xffedbe,0x005d83,0xce4568],fabric:4,cold:0},
  paris:{skin:[8,6,1,3,7,9,5],hair:[1,0,2,5,7],cloth:[0x2a344a,0xf6cfac,0x42779c,0xa84043,0x54775b],fabric:5,cold:7},
  rio:{skin:[4,6,7,2,3,8],hair:[3,2,1,6],cloth:[0xe68a2c,0x057a9b,0x248877,0xfce34d,0xd64357],fabric:4,cold:0},
  naples:{skin:[7,6,8,4,9,5],hair:[0,1,5,6],cloth:[0x3b8ada,0xe48755,0xe9c457,0xfcebc6,0x3d4195],fabric:1,cold:2},
  buenos:{skin:[5,6,7,8,4,3],hair:[2,4,5,6],cloth:[0x8c3b53,0x447e91,0xf5bc4c,0xe6e1c7,0x40386d],fabric:3,cold:3},
  london:{skin:[1,7,2,3,6,8,9],hair:[0,2,4,7],cloth:[0xff9827,0x18467b,0xa8474a,0x344256,0xf8d16a],fabric:5,cold:12},
  tokyo:{skin:[7,8,6,9,4],hair:[0,2,1,3],cloth:[0x37385a,0xd64996,0xfff2d3,0x5795af,0x653985],fabric:6,cold:5},
  chezln:{skin:[1,2,3,4,0,5],hair:[0,1,2,3],cloth:[0x16b7a9,0xe67833,0xffedc5,0x172b45,0xde9a36],fabric:2,cold:0}
}
const numberOfFans=36
// À la terrasse, les groupes laissent des ouvertures sur la porte et les deux étals.
const streetSpots=[1.82,2.86,4.11,5.19,6.21,8.28,9.32,10.46,11.58,12.61,14.54,15.63,16.65,17.74,19.74,20.8,21.87,23.23]
const terraceSpots=[2.38,3.41,4.46,7.31,8.38,9.45,10.52,12.1,13.16,14.22,15.28,16.34,18.53,19.59,20.65,22.51,23.57,24.63]
export const peopleCount=numberOfFans+6
export const fanSeats:Seat[]=[]
export const crowd:[number,number,number][]=Array.from({length:numberOfFans},()=>[0,0,0])
let focus=-1
export function focusFan(index=-1){focus=index}
export function portraitFilter(){return focus}

function profile(id:StadiumId,model:number):Profile{
  const child=model>=12
  const [shape,female,cut,habit]=casting[model%12]
  const city=wardrobe[id],headwraps=['rose','dakar','abidjan','biyem','douala','kribi','dschang','chezln','quartier'].includes(id)
  let hair:Hair=child?(['fade','puffs','cap','curls','braids','crop'] as const)[model-12]:cut
  const jacket=(model*7+1)%12<city.cold
  if(!headwraps && hair==='headwrap')hair=jacket?'bonnet':'pony'
  if(!city.cold && hair==='bonnet')hair=headwraps?'braids':'waves'
  if(jacket&&hair==='sunhat')hair='cap'
  if(id==='tokyo'&&hair==='puffs')hair='bob'
  const style=child?'enfant':shape
  const [tall,wide,head]=size[style]
  return {shape:style,female:child?model===13||model===16:female,tall,wide,head,hair,
    habit:child?'talk':habit,jacket,skirt:!child&&[2,9].includes(model)&&!jacket,
    print:child?city.fabric:model%3===2||id==='douala'||model===9?city.fabric:0,
    glasses:!child&&(shape==='aîné'||model===7),beard:!child&&(model===3||model===5),child}
}

export function audience(id:StadiumId,small:boolean){
  let seed=4271
  for(const c of id)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=(a:number[])=>a[Math.floor(rand()*a.length)]
  const city=wardrobe[id],teams=matchShirts().map(s=>parseInt(s.slice(1),16))
  const offset=seed%12
  const result:Seat[]=[]
  for(let i=0;i<peopleCount;i++){
    // Les douze premiers indices sont les portraits, répartis sur les deux camps.
    // La permutation des rangs suivants évite une répétition des mêmes voisins.
    const k=i%12,row=Math.floor(i/12),slot=3*k+row
    const model=i>=36?i-24:(k*5+row*4+offset)%12
    const p=profile(id,model),team=slot<18?0:1
    const spots=p.child?null:id==='chezln'?terraceSpots:id==='quartier'?streetSpots:null
    const x=spots?(team?1:-1)*spots[team?slot-18:17-slot]:(slot-17.5)*(small?.945:1.055)
    const z=spots?-16.36-.33*rand()+(id==='quartier'?streetOffset(small):0):-(small?10:12)-2.29-.31*rand()
    const shirt=teams[team],alt=parseInt(club(team).secondary.slice(1),16)
    const contrast=shirt===alt?parseInt(club(team).accent.slice(1),16):alt
    const skin=shades[pick(city.skin)],hair=p.shape==='aîné'?pick([0xafa099,0x655962,0x77666b]):dyes[pick(city.hair)]
    const fabric=pick(city.cloth)
    const top=p.child?city.cloth[0]:i%3===0||model===1?shirt:fabric
    const band=p.child?city.cloth[2]:top===shirt?contrast:shirt
    const leg=p.skirt?pick(city.cloth):pick([0x274574,0x324960,0x613b4e,0x342e48,0xa3714a])
    const colors=[skin,hair,top,band,leg,pick(city.cloth),shirt,contrast,
      pick([0x6e3622,0x95532d,0x372338,0x855034]),0xfff4df,0x201226,
      p.female&&!p.child?0xa33b42:0x873636,0xffda6b,0xbc7545,0xead4bb,0x36ccd1]
    const tall=p.child?.74+.012*(model-12):p.tall+.04*(rand()-.5)
    result.push({...p,id:i,slot,model,x,y:0,z,yaw:Math.atan2(-x,33)+.13*(rand()-.5),team,
      colors,tall,wide:p.wide+.11*(rand()-.5),head:p.head+.04*(rand()-.5),
      phase:TAU*rand(),delay:.205+.364*((i*23+offset)%37)/36+.004*rand(),
      follow:2.45+rand()*4.2,hairBias:rand()})
  }
  return result
}

export function streetActor(person:LocalPerson,index:number,seats:Seat[]):Seat{
  const {role}=person,wall=role==='wall',vehicle=role==='rider'||role==='driver'
  const variant=wall?0:vehicle?1:role==='vendor'?2:7
  const template=seats.find(p=>p.model===variant)!
  const dye=seats[(index*7+4)%36]
  return {...template,local:person,id:peopleCount+index,model:18+index,slot:-1,skirt:false,
    hair:vehicle?'cap':wall?'crop':template.hair,habit:wall||vehicle?'sit':'talk',
    phase:dye.phase,colors:[dye.colors[0],template.colors[1],person.color??dye.colors[5],...dye.colors.slice(3)]}
}

// Une ligne RGBA par personne. 16 os de trois vecteurs ligne, 16 pigments,
// puis les paramètres du visage. Le même repère sert aux trois distances.
export const paletteWidth=68
const rowSize=4*paletteWidth
export type Pose = { gaze:number, pitch:number, action:number, jump:number, blink:number, turn:number, grin:number }
export function poseState():Pose{return {gaze:0,pitch:0,action:0,jump:0,blink:0,turn:0,grin:0}}
export type Pulse={cue:Cue,team:number,at:number}
const highlights=new WeakMap<Match,Highlights>()
export function reaction(m:Match|undefined,goal:boolean,time:number):Pulse|undefined{
  if(!m)return
  let observer=highlights.get(m)
  if(!observer)highlights.set(m,observer=new Highlights())
  const event=observer.reaction(m)
  if(goal)return {cue:'score',team:m.options?.cupRound===3&&m.phase==='end'?0:m.scorer,at:time}
  if(event)return {...event,at:time}
}
export function paintSeat(data:Float32Array,p:Seat){
  let n=p.id*rowSize+192
  for(const c of p.colors){
    data[n++]=(c>>16)/255;data[n++]=((c>>8)&255)/255;data[n++]=(c&255)/255;data[n++]=1
  }
}
const clamp=(x:number,l=0,h=1)=>max(l,min(h,x))
const mix=(a:number,b:number,s:number)=>a+(b-a)*s

// Les matrices sont en coordonnées du monde. L'axe Y local va du premier
// point au second pour les segments. X reste latéral et Z suit l'avant.
class Skeleton {
  data!:Float32Array
  base=0; c=1; s=0; x=0; y=0; z=0
  begin(p:Seat,data:Float32Array){
    this.base=p.id*rowSize;this.data=data
    this.x=p.x;this.y=p.y;this.z=p.z;this.c=cos(p.yaw);this.s=sin(p.yaw)
  }
  bone(index:number,x:number,y:number,z:number,
    ax:number,ay:number,az:number,bx:number,by:number,bz:number,cx:number,cy:number,cz:number){
    const c=this.c,s=this.s,d=this.data
    let n=this.base+index*12
    d[n++]=c*ax+s*az;d[n++]=c*bx+s*bz;d[n++]=c*cx+s*cz;d[n++]=this.x+c*x+s*z
    d[n++]=ay;d[n++]=by;d[n++]=cy;d[n++]=this.y+y
    d[n++]=c*az-s*ax;d[n++]=c*bz-s*bx;d[n++]=c*cz-s*cx;d[n]=this.z+c*z-s*x
  }
  point(index:number,x:number,y:number,z:number,w:number,h=w,depth=w){
    this.bone(index,x,y,z,w,0,0,0,h,0,0,0,depth)
  }
  segment(index:number,x:number,y:number,z:number,u:number,v:number,w:number,width:number){
    // Y va de la cheville au genou, du poignet au coude, etc.
    const a=u-x,b=v-y,c=w-z, l=sqrt(a*a+b*b+c*c)||1
    const side=sqrt(b*b+c*c)
    const sy=side>.0001?b/side:1,sz=side>.0001?c/side:0
    this.bone(index,x,y,z,side/l*width,-sy*a/l*width,-sz*a/l*width,a,b,c,0,-sz*width,sy*width)
  }
}
const skeleton=new Skeleton()

export function poseFan(data:Float32Array,p:Seat,s:Pose,t:number,dt:number,
  bx:number,by:number,bz:number,event?:Pulse,runner?:Attendant,spare=false){
  const phase=p.phase,tall=p.tall,wide=p.wide,head=p.head
  const beat=t*(1.93+.42*p.hairBias)+phase,breath=sin(beat),sway=sin(beat*.69)
  const local=p.local,walk=local?.role==='passer',drive=local?.role==='rider'||local?.role==='driver'
  const active=!!runner&&runner.phase!=='idle'||walk||drive
  if(local){
    p.x=local.x;p.z=local.z;p.yaw=local.yaw
    p.y=local.y-(drive||local.role==='wall'?.412*tall:0)
  }
  if(runner){
    p.x=runner.x;p.z=runner.z;p.yaw=Math.atan2(runner.fx,runner.fz)
  }
  const age=event&&!p.child?t-event.at-p.delay:-10
  const score=event?.cue==='score',special=event?.cue==='special',winner=event?.team===p.team
  const stop=score?2.6:special?1.48:1.1
  const action=s.action=clamp(min(age*6,(stop-age)*2.5))
  const joy=score&&winner?action:0,shock=score&&!winner?action:0
  const period=max(0,age-.06)*(1.58+.36*p.hairBias)
  const u=clamp((period%1)*1.38)
  const hug=joy*Number(p.slot%6===2||p.slot%6===3)*clamp((age-.78)*3)
  const partner=p.slot%6===2?1:-1
  const jump=s.jump=4*u*(1-u)*(.112+.08*p.hairBias)*(joy-hug)
  const chat=p.habit==='talk'&&!p.child?clamp(2*sin(beat*.42))*(1-action):0
  const call=p.habit==='phone'?clamp(.6+.89*sin(beat*.62))*(1-action):0
  const nibble=p.habit==='peanuts'||p.habit==='drink'?clamp(sin(beat*.53)*2-1)*(1-action):0
  const seat=drive||local?.role==='wall'?1:p.habit==='sit'?clamp(.54+sin(beat*.32))*(1-action):0
  const run=runner?clamp(runner.speed/3.5):walk?(local.speed??0)/2.4:0
  const bend=runner?.bend??0,raise=runner?.raise??0,step=runner?.stride??(walk?t*2.4*3.76+phase:0)
  const heading=Math.atan2(bx-p.x,bz-p.z)-p.yaw
  const gaze=clamp(Math.atan2(sin(heading),cos(heading)),-.97,.97)
  const lag=1-Math.exp(-clamp(dt,0,.16)*p.follow)
  s.gaze+=(gaze-s.gaze)*lag
  s.pitch+=(clamp(Math.atan2(1.58*tall-by,Math.hypot(bx-p.x,bz-p.z)),-.52,.48)-s.pitch)*lag
  s.turn=active?0:s.gaze*(1-chat)*(1-call)+.82*chat-.27*call+.048*sin(beat*1.45)
  const blinkPeriod=4.37+2.12*p.hairBias
  s.blink=clamp(1-abs(((t+phase)%blinkPeriod)-.105)/.09)
  s.grin=clamp(.05+.19*(1+breath)+joy+chat*.55+action*(special?1:.5))
  const lean=event?.cue==='chance'?action:0
  const hipX=(.042*sway*(1-run)+partner*hug*.15)*wide
  const hipY=(.873-.012*breath-.34*seat-.366*bend-.05*run+.052*run*cos(2*step))*tall+jump
  const hipZ=(-.31*seat-.123*bend-.043*lean)*tall
  const tilt=.035+.038*breath+.18*seat+.24*lean+.12*call+.28*run+1.08*bend-.15*joy
  const roll=.043*sway+.02*breath+partner*.17*hug
  const cr=cos(roll),sr=sin(roll),c=cos(tilt),v=sin(tilt)
  const rig=skeleton
  rig.begin(p,data)
  rig.bone(0,hipX,hipY,hipZ,wide*cr,-wide*sr,0,tall*sr*c,tall*cr*c,tall*v,
    -wide*sr*v,-wide*cr*v,wide*c)
  const nx=hipX+.621*tall*sr*c,ny=hipY+.621*tall*cr*c,nz=hipZ+.621*tall*v
  const pitch=active?.09+.25*bend+.12*raise:s.pitch*.76+.38*call+.032*cos(beat)-.15*joy+.11*shock
  const gy=cos(s.turn),gx=sin(s.turn),gc=cos(pitch),gs=sin(pitch)
  // L'axe de rotation du cou reste dans le crâne même à la flexion maximale.
  rig.bone(1,nx,ny,nz,head*gy,0,-head*gx,head*gs*gx,head*gc,head*gs*gy,
    head*gc*gx,-head*gs,head*gc*gy)
  if(!p.child&&!local){
    const at=crowd[p.id],n=p.id*rowSize+12
    at[0]=data[n+3]+.43*data[n+1];at[1]=data[n+7]+.43*data[n+5];at[2]=data[n+11]+.43*data[n+9]
  }
  rig.point(2,0,.005,0,wide,tall,wide)
  const n=p.id*rowSize+256
  data[n]=s.blink;data[n+1]=s.grin;data[n+2]=active?0:.009*s.gaze;data[n+3]=.007*s.pitch
  data[n+4]=.92+.08*p.hairBias;data[n+5]=breath;data[n+6]=sin(beat*2.3);data[n+7]=jump

  for(let side=-1;side<=1;side+=2){
    const a=side===1?6:3,leg=side===1?12:9
    const stride=step+(side===1?PI:0)
    const cycle=(stride/TAU+.125)%1
    // Le pied recule de la distance parcourue pendant le contact (un quart
    // de cycle), puis son retour aérien est une interpolation cubique.
    const flight=clamp((cycle-.25)/.75),arc=sin(PI*flight)
    const travel=.25*PI/3.76-cycle*TAU/3.76+flight*flight*(3-2*flight)*TAU/3.76
    const ankleX=side*(.155-.045*run+.033*bend)*wide
    const crank=(local?.crank??0)+(side===1?PI:0)
    const ankleY=local?.cycle?.01+.147*sin(crank):(.094+.26*run*arc*arc)*tall+jump
    const ankleZ=local?.cycle?.19+.147*cos(crank):.023*side*tall+run*travel
    const hx=hipX+side*.1*wide,hy=hipY,hz=hipZ
    const dy=hy-ankleY,dz=hz-ankleZ,length=sqrt(dy*dy+dz*dz)||1
    const fold=sqrt(max(.0006,tall*tall*(p.skirt?.392:.399)**2-length*length*.25))/length
    const kx=(hx+ankleX)*.5+side*.045*bend,ky=(hy+ankleY)*.5-fold*dz,kz=(hz+ankleZ)*.5+fold*dy
    rig.segment(leg,kx,ky,kz,hx,hy,hz,wide)
    rig.segment(leg+1,ankleX,ankleY,ankleZ,kx,ky,kz,wide)
    rig.point(leg+2,ankleX,ankleY,ankleZ,wide,tall,tall)
    const sx=hipX+side*.206*wide*cr+.492*tall*sr*c,sy=hipY-side*.206*wide*sr+.492*tall*cr*c,sz=hipZ+.492*tall*v
    const clap=event?.cue==='save'?action:p.habit==='clap'?(1-action)*clamp(.4+.77*cos(beat*.68)):0
    let x=side*(.34+.017*breath),y=-.568+.07*sin(beat+side),z=.13+.05*breath
    if(p.habit==='flag'||p.habit==='umbrella'){
      if(side>0){x=.37+.063*sway;y=-.062+.076*breath;z=.27}
    }else if(side<0&&(p.habit==='drink'||p.habit==='peanuts')){
      x=-.175+.139*nibble;y=-.24+.428*nibble;z=.32-.091*nibble
    }else if(p.habit==='phone'){
      x*=.29;y=-.26+.23*call;z=.37
    }else if(p.habit==='sit'){
      x=side*.19;y=-.47;z=.24+.12*seat
    }else if(chat&&side>0){
      x+=.19*chat;y+=.52*chat;z+=.088*chat
    }
    if(clap){
      x=mix(x,side*(.043+.15*(.5+.5*cos(beat*5.4))),clap)
      y=mix(y,.012,clap);z=mix(z,.421,clap)
    }
    if(joy||special&&winner){
      const up=joy||action
      x=mix(x,side*(.43+.16*cos(beat*3+side)),up)
      y=mix(y,.55+.058*sin(beat*3.3+side),up)
      z=mix(z,.126,up)
      if(side===partner){x=mix(x,side*.89,hug);y=mix(y,.005,hug);z=mix(z,-.15,hug)}
    }else if(shock||event?.cue==='miss'&&winner){
      const o=shock||action
      x=mix(x,side*.159*head/wide,o);y=mix(y,.37*head/tall,o);z=mix(z,.06,o)
    }
    let wx=hipX+x*wide,wy=sy+y*tall,wz=sz+z*tall
    if(drive){
      wx=side*.23*wide;wy=sy-.22*tall;wz=sz+.46*tall
    }
    if(walk){wx=side*.27;wy=sy-.52;wz=sz+.19*sin(stride)}
    if(runner){
      wx=mix(wx,side*.23,run);wy=mix(wy,sy-.207+.11*cos(stride),run)
      wz=mix(wz,sz+.25*sin(stride),run)
      if(runner.phase==='pickup'||runner.phase==='throw'){
        const contact=runner.phase==='pickup'?clamp(bend*1.9):1
        wx=mix(wx,side*.163,contact)
        const palm=spare?(runner.phase==='pickup'?.18:.82+.42*raise):.18+1.06*raise
        wy=mix(wy,palm,contact)
        wz=mix(wz,.36,contact)
      }
    }
    const dx=wx-sx,ey=wy-sy,ez=wz-sz,reach=sqrt(dx*dx+ey*ey+ez*ez)||1
    const bow=sqrt(max(.0005,(.325*tall)**2-.25*reach**2))
    const ux=side*(.27+.59*shock),uy=-.69,uz=-.68
    const dot=(dx*ux+ey*uy+ez*uz)/(reach*reach)
    const b=bow/(Math.hypot(ux-dot*dx,uy-dot*ey,uz-dot*ez)||1)
    const ex=sx+.5*dx+b*(ux-dot*dx),elbowY=sy+.5*ey+b*(uy-dot*ey),elbowZ=sz+.5*ez+b*(uz-dot*ez)
    rig.segment(a,ex,elbowY,elbowZ,sx,sy,sz,wide)
    rig.segment(a+1,wx,wy,wz,ex,elbowY,elbowZ,wide)
    if(p.habit==='flag'||p.habit==='umbrella'||p.habit==='drink'||p.habit==='peanuts'||p.habit==='phone'){
      rig.point(a+2,wx,wy,wz,wide)
    }else{
      const length=wide/(Math.hypot(ex-wx,elbowY-wy,elbowZ-wz)||1)
      rig.segment(a+2,wx,wy,wz,wx+(ex-wx)*length,wy+(elbowY-wy)*length,wz+(elbowZ-wz)*length,wide)
    }
  }
  rig.point(15,hipX,hipY,hipZ,wide,tall,wide)
}
