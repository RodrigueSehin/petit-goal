// Les sources du jeu fournissent la frappe, les signaux de charge, les bruits
// de rue et les tribunes. Le rendu de leurs oscillateurs se fait hors navigateur.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {Sound} from '../../../src/sound.ts'
import {cueSpecial} from '../../../src/specials/sound.ts'
import {catalog} from '../../../src/specials/catalog.ts'
import {streetNoise} from '../../../src/traffic.ts'
import {plays} from '../../../src/combos.ts'
import {CHANTS} from '../../../src/stadiumAudio.ts'
import {recordings} from '../../../src/recordings.ts'
import {yell} from '../../../src/terrace.ts'
import {track,play,room,fade,sample,rate,plans,band,grain,pulse,clamp,tau,sin,exp,random,rand} from './synth.mjs'
const ground=track(), crowd=track(), air=track()

// Les enveloppes de Sound.effect vont jusqu'à 0,0001. Le glissando exponentiel
// de Sound.tone finit à 48 % de la traîne.
function tone(at,pan,from,to,level,tail,attack=.003){
  let phi=0
  const slide=Math.log(to/from),k=Math.log(level/.0001)
  play(ground,at,attack+tail,level,pan,t=>{
    phi+=tau/rate*from*exp(slide*clamp(t/(attack+.48*tail)))
    return sin(phi)*pulse(t,attack,tail/k)
  })
}
function hiss(at,pan,hz,level,tail,attack=.002,q=.8){
  const noise=grain(hz,q),k=Math.log(level/.0001)
  play(ground,at,attack+tail,level,pan,t=>noise()*pulse(t,attack,tail/k))
}
function ball(at,power=1,pan=0){
  // Utiliser exactement la combinaison de deux tons et deux bruits de la frappe.
  const original=Math.random
  Math.random=random
  try{
    Sound.prototype.strike.call({
      tone:(x,delay,...args)=>tone(at+delay,x,...args),
      hiss:(x,delay,...args)=>hiss(at+delay,x,...args),
    },pan,power)
  }finally{Math.random=original}
}
function charge(at,id,pan){
  const technique=catalog.find(s=>s.id===id)
  cueSpecial({players:[{id:0}],techniques:[technique],events:['boost'],boostPlayer:0},1,
    (dt,a,b,g,d)=>tone(at+dt,pan,a,b,g*2.2,d),
    (dt,hz,g,d)=>hiss(at+dt,pan,hz,g*2.2,d))
}
function whistle(at,power){
  // Sifflet d'engagement et ses trois lames (Sound.whistle).
  for(const hz of [2388,2431,2945]){
    let phi=0
    play(ground,at,.21,power,-.1,t=>{
      const f=.89+.11*clamp(t/.021)-.02*clamp((t-.021)/.149)-.12*clamp((t-.17)/.032)
      phi+=tau/rate*hz*f
      return sin(phi)*(.027-.004*clamp((t-.017)/.153))*clamp(t/.017)*clamp((.21-t)/.04)
    })
  }
  hiss(at,-.1,2560,.09*power,.17,.017)
}
function run(from,to,start,end,power=1,step=.154){
  let i=0
  for(let at=from;at<to;at+=step*rand(.92,1.07)){
    const pan=start+(end-start)*(at-from)/(to-from),p=rand(.75,1.24)*power
    hiss(at,pan,rand(420,680),.33*p,.152)
    hiss(at+.01,pan,1920,.143*p,.102)
    tone(at+.002,pan,i++%2?156:139,81,.067*p,.135)
  }
}
// Couche grave du déplacement, puis sifflement plus rapide du ballon.
function rush(at,duration,volume,from,to,hz=620,bus=ground){
  const wind=grain(hz,.91), cut=grain(hz*3,1.8), low=grain(hz*.35,.9)
  play(bus,at,duration,volume,x=>from+(to-from)*x,(t,x)=>{
    const env=sin(Math.PI*x)**1.85
    return env*(1.54*low()+.89*wind()+cut()*(.11+.29*x))
  })
}
function shot(at,pan=0,power=1){
  ball(at,power,pan)
  tone(at+.012,pan,121,43,.35*power,.57)
  hiss(at+.005,pan,3120,.32*power,.133)
  rush(at+.014,.273,.42*power,pan,.48,750)
}
function save(at,pan){
  ball(at,.39,pan)
  hiss(at+.01,pan,950,.25,.14)
  tone(at,pan,138,54,.28,.18)
  hiss(at+.04,pan,1680,.34,.25,.035)
  rush(at-.085,.298,.235,-.26,pan,1200)
}
function net(at,pan,power=1){
  hiss(at,pan,3560,.26*power,.27)
  tone(at,pan,214,68,.21*power,.33)
  for(let i=0;i<33;i++){
    const q=random(), delay=.22*q*q, x=pan+rand(-.23,.23)
    hiss(at+delay,x,rand(1300,5490),power*.175*(1-.73*q),rand(.022,.107),.001,1.28)
  }
}
function wipe(at,dir){
  rush(at-.1,.226,.7,dir*.87,-dir*.87,436)
  rush(at-.067,.18,.28,dir*.74,-dir*.74,1910)
  tone(at,0,186,65,.19,.36)
}
function street(at,kind){
  const [hz,volume]=streetNoise(kind)
  for(let i=0;i<5;i++){
    const gain=volume*(1-.26*Math.abs(i-2))*7, pan=(i-2)*.35
    tone(at+i*.113,pan,hz*(1.06-i*.02),hz*(1.04-i*.02),gain*.43,.19,.1)
    hiss(at+i*.113,pan,hz*1.8,gain,.27,.095)
  }
}
function ambience({start,end,stadium}){
  for(const [frequency,pan] of [[CHANTS[stadium].wind,-.61],[CHANTS[stadium].wind+405,.67]]){
    const breeze=grain(frequency,1.08)
    play(ground,start,end-start,.046,pan,(t,x)=>breeze()*Math.min(1,x*18,(1-x)*18))
  }
}
// Les prises locales sont doublées comme dans Sound.reaction et fondues dans
// le chœur procédural du même quartier. Le groupe reste dans son propre plan.
function stand(id,index,pan){
  const {stadium,start,end}=plans.find(p=>p.id===id)
  const file=recordings[stadium+'-chance-'+index]
  const path=fileURLToPath(new URL('../../../public/tribunes/'+file,import.meta.url))
  const pcm=execFileSync('ffmpeg',['-loglevel','error','-i',path,'-ar',String(rate),'-ac','1','-f','f32le','-'])
  const raw=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.byteLength/4)
  const chorus=yell({createBuffer:(_,length)=>{const a=new Float32Array(length);return {getChannelData:()=>a}}},stadium,'chance',index).getChannelData(0)
  const rms=Math.sqrt(raw.reduce((sum,v)=>sum+v*v,0)/raw.length)
  const gain=Math.min(2,.135/rms,.92/raw.reduce((peak,v)=>Math.max(peak,Math.abs(v)),0))
  function layer(a,speed,dt,level,x){
    const n=dt+start
    const cut=band(1420,.46)
    play(crowd,n,Math.min(end-n,(a.length-1)/speed/rate),level,x,(t,u,i)=>{
      const pos=i*speed,j=Math.floor(pos),v=a[j]+(a[j+1]-a[j])*(pos-j)
      return cut(v)*Math.min(1,t/.019,(1-u)*6)
    })
  }
  layer(chorus,1/3,.004,.49,pan)
  layer(chorus,.317,.047,.29,-pan)
  for(const [speed,dt,level,x] of [[1,.012,.42,pan],[.948,.067,.18,-.47],[1.057,.096,.12,.6]]){
    layer(raw,speed,dt,level*gain,x)
  }
  if(id==='soir'){
    layer(chorus,.315,.81,.53,-.37)
    layer(chorus,.28,.935,.3,.47)
  }
}
function playField(){
  for(const p of plans)if(!['menu','cour','wifi','filet','dos','trio'].includes(p.id)&&p.source==='jeu')ambience(p)
  run(.012,.535,-.42,.18,1.14,.132)
  charge(.126,'bend',-.12)
  shot(.575,-.05,1.1)
  rush(.696,.527,.255,-.26,.86,850)

  whistle(3.2,.62)
  run(3.22,6.15,-.52,.43,.82,.181)
  run(3.64,4.84,.57,-.13,.61,.15)
  for(const [at,x] of [[3.30,-.32],[3.9833,-.07],[5.367,.14]])ball(at,.59,x)
  ball(4.9,.27,.27)
  hiss(4.917,-.1,1750,.18,.18);tone(4.957,-.1,275,530,.049,.12)
  rush(5.87,.39,.175,-.24,.41)

  ball(6.25,.59,-.21)
  shot(6.525,-.04,.87)
  net(6.8333,.44)
  run(7.218,8.14,-.37,.45,1.04,.147)
  ball(7.2833,.48,-.22)
  hiss(7.295,-.2,1750,.22,.18);tone(7.336,-.2,275,530,.063,.12)
  rush(7.297,.32,.314,-.56,.42,940)
  ball(7.85,.33,.28)
  run(8.158,8.475,.46,.12,.91,.125)
  rush(8.34,.47,.387,.53,-.48,1180)
  ball(8.50,.54,.09);hiss(8.50,.09,1540,.39,.23,.016)
  ball(8.765,.28,-.35)
  const drum=plays[0].note
  for(let i=0;i<3;i++){
    tone(9.1+i*.12,0,drum*(1+.23*i),drum*.42,.156,.21)
    hiss(9.1+i*.12,0,640,.056,.1)
  }
  ball(9.1,.59,-.3);ball(9.3,.59,.13)
  shot(9.5917,-.09,.89);net(9.8667,.32,.85)
  run(10.055,10.43,-.28,.16,.96,.135)
  charge(10.077,'thunder',-.18)
  shot(10.4583,-.12);net(10.8417,.37,.75)

  wipe(11,1)
  // Démonstration de la leçon 9, amorcée 348 pas avant le raccord.
  ball(11+13/120,.36,-.19);shot(11+75/120,.16,.56);net(11+140/120,.27,.52)
  wipe(14,1)
  charge(14.025,'rush',.21)
  rush(14.334,.43,.39,.64,-.29,455)
  tone(14.392,.17,175,740,.091,.27);hiss(14.392,.17,1300,.23,.42)
  save(14.8333,-.19)
  whistle(15.102,.7)
  run(15.226,15.49,-.074,.074,.97,.143)
  shot(15.525,0,.81);save(15.8417,.47)
  wipe(16.3,-1)
  street(16.326,'moto');street(17.037,'rail');street(17.773,'moto')
  for(const [id,i,pan] of [['douala',2,-.43],['paris',0,.36],['rio',0,-.38],['soir',0,.34]])stand(id,i,pan)

  run(18.51,19.03,-.42,.12,1.03,.145)
  charge(18.622,'thunder',-.11)
  shot(19.075,-.21,1.06);net(19.4583,.34,.96)
  rush(19.53,.476,.21,-.45,.63,545)
  run(20.022,21.734,-.52,.16,.89,.143)
  charge(21.428,'thunder',-.18)
  shot(21.9,-.025,1.09)
  net(22+17/60,.03,1.47)

  // Après le contact, une noire à 125 BPM ne laisse que le souffle.
  rush(22.32,.48,.099,.32,-.14,530,air)
  rush(22.56,.24,.059,-.29,.33,1600,air)
  for(const [at,gain,x] of [[22.8,.86,-.26],[23,.64,.29],[23.25,.79,-.16],[23.5,1.17,0]]){
    tone(at,x,159,38,.67*gain,.94)
    hiss(at,x,940,.89*gain,.391)
    hiss(at,x,3310,.34*gain,.176)
    rush(at,.22,.48*gain,x-.42,.52-x,557)
  }
  rush(23.591,.238,.296,-.68,.68,1210)
  run(24.855,25.53,-.38,.24,.67,.19)
  run(24.96,25.41,.32,.13,.58,.23)
  rush(26.04,.196,.259,.43,-.19,432)
}
export function field(){
  playField()
  const effects=room(ground,.098,.46,.56)
  fade(effects,22.305,22.32,false)
  effects.fill(0,2*sample(22.32),2*sample(22.8))
  for(let i=0;i<effects.length;i++)effects[i]+=air[i]+crowd[i]
  return {effects,crowd}
}
