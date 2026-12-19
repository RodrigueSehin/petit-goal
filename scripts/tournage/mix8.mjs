// node --experimental-strip-types scripts/tournage/mix8.mjs
// 120 bpm, 34 mesures. Une seule horloge, à 800 échantillons par image.
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { yell } from '../../src/terrace.ts'
const root=resolve(process.env.W||'brand/video/gameplay/rushes','audio')
mkdirSync(root,{recursive:true})
const hz=48000,frames=68*hz,track=()=>new Float32Array(frames*2)
const music=track(),crowd=track(),sounds=track(),master=track()
const {sin,cos,exp,PI}=Math, tau=2*PI,db=x=>10**(x/20),clamp=x=>Math.max(0,Math.min(1,x))
const ramp=(x,a,b)=>(1-cos(PI*clamp((x-a)/(b-a))))/2
let seed=8012
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
function voice(bus,at,len,gain,pan,osc){
  const from=Math.round(at*hz),n=Math.round(len*hz)
  const l=gain*cos(PI*(pan+1)/4),r=gain*sin(PI*(pan+1)/4)
  for(let j=Math.max(0,-from);j<n&&j+from<frames;j++){
    const v=osc(j/hz,j/n,j)*clamp(j/50)*clamp((n-j)/145),i=2*(j+from)
    bus[i]+=v*l;bus[i+1]+=v*r
  }
}
function pick(at,f,amp,pan,mute=1){
  const w=tau*f,d=.26*mute
  voice(music,at,Math.min(1.9,6*d),amp,pan,t=>{
    const p=w*t+.13*sin(t*31)
    return (sin(p)+.41*sin(2.002*p)*exp(-11*t)+.26*sin(3*p)*exp(-17*t)
      +.17*sin(5.021*p)*exp(-28*t))*exp(-t/d)*(1-exp(-680*t))
  })
}
function wood(at,f,amp,pan){
  voice(music,at,.82,amp,pan,t=>(sin(tau*f*t)*exp(-5*t)+.24*sin(3.96*tau*f*t)*exp(-31*t)
    +.12*sin(6.1*tau*f*t)*exp(-75*t))*(1-exp(-560*t)))
}
function bass(at,f,len,gain){
  const w=tau*f
  voice(music,at,len,gain,0,(t,u)=>(sin(w*t)+.35*sin(2*w*t)*exp(-3*t)+.09*sin(3*w*t))
    *ramp(t,0,.011)*exp(-1.55*t)*(1-ramp(u,.73,1)))
}
function shaker(at,gain,pan){
  let lp=0
  voice(music,at,.108,gain,pan,t=>{
    const x=rand()-.5;lp+=.6*(x-lp)
    return (x-lp)*exp(-35*t)*clamp(t/.009)
  })
}
const motif=[330,412.5,495,660]
const chords=[motif,[275,346.5,412.5,550],[309.375,371.25,463.125,618.75],[247.5,309.375,371.25,495]]
const progression=[0,0,0,1,2,3,0,1,2,3,0,0,2,1,3,0,2,1,3,0,1,2,3,2,1,0,3,0,1,2,3,0,1,0]
for(let bar=0;bar<34;bar++){
  const start=bar*2,j=progression[bar],tones=chords[j],root=[82.5,68.75,77.34375,61.875][j]
  const full=start>=22&&start<46||start>=54, light=start<4||start>=66
  // Nappe douce, cordes doublées et légèrement désaccordées.
  tones.slice(0,3).forEach((f,i)=>{
    for(const side of [-1,1])voice(music,start-.07,2.44,.22,side*.54,(t,u)=>
      (sin(PI*(f+side*.56)*t+.7*i)+.19*sin(tau*f*t))*ramp(t,0,.21)*(1-ramp(u,.76,1)))
  })
  bass(start,root,.845,.68)
  bass(start+.865,root*1.5,.4,.52)
  bass(start+1.27,root,.59,.62)
  if(!light)bass(start+1.88,root*2,.12,.29)
  const melody=bar%4===0||bar===1||bar>=31?motif:tones
  const notes=bar%2?[[0,2],[.375,1],[.755,0],[1.25,2],[1.63,1]]:[[0,0],[.5,1],[.875,2],[1.5,3]]
  for(const [pos,n] of notes){
    wood(start+pos,melody[n],.48,n%2?.23:-.18)
    pick(start+pos+.016,melody[n]/2,.26,-.35,1.6)
  }
  if(light)continue
  // Contretemps de guitare, tierces brèves et réponse dans le registre aigu.
  for(const pos of [.248,.754,1.249,1.757]){
    pick(start+pos,tones[1],.31,.48,.33)
    pick(start+pos+.012,tones[2],.26,.4,.4)
    if(full)pick(start+pos+.022,tones[0]*2,.16,.28,.31)
  }
  if(full||start>=14&&bar%2)for(const [pos,n] of [[.127,2],[.635,1],[1.015,2],[1.38,1],[1.884,0]])
    pick(start+pos,tones[n]*(n===0?2:1),.25,-.58,.63)
  for(let i=0;i<16;i++)if(i%2||full)
    shaker(start+.125*i+rand()*.008,i%4===2?.19:.09,i%2?-.41:.34)
  for(const pos of full?[0,.754,1,1.63]:[0,1])
    voice(music,start+pos,.34,.7,0,t=>sin(tau*(52*t+1.65*(1-exp(-40*t))))*exp(-13*t))
  for(const pos of [.505,1.505]){
    voice(music,start+pos,.19,.34,.07,t=>(sin(tau*186*t)+.32*sin(tau*284*t)+.64*(rand()-.5))*exp(-27*t))
    if(full)wood(start+pos-.125,165,.22,-.46)
  }
}
// Réflexions discrètes et croisées, sans effet de transition.
for(let i=hz;i<music.length;i++)music[i]+=.103*music[i-18001]+.048*music[i-32005]
const ctx={createBuffer:(_,n)=>{const a=new Float32Array(n);return {getChannelData:()=>a}}}
const fields=['chezln','biyem','kribi','douala','rio','london','tokyo']
for(let k=0;k<4;k++){
  for(let t=-1.6+rand()*.4;t<68;t+=.78+rand()*.52){
    const city=t>=59?'chezln':fields[Math.floor(rand()*fields.length)]
    const arr=yell(ctx,city,(k%2?'score':'save'),Math.floor(rand()*3)).getChannelData()
    const step=16000*(.59+.27*rand())/hz
    let lp=0
    voice(crowd,t,(arr.length-2)/(step*hz),.2,(k-1.5)*.53,(_,u,i)=>{
      const p=i*step,j=Math.floor(p)
      lp+=.19*(arr[j]+(p-j)*(arr[j+1]-arr[j])-lp)
      return lp*ramp(u,0,.13)*(1-ramp(u,.69,1))
    })
  }
}
const goal=3736/60
const cheers=yell(ctx,'chezln','score',2).getChannelData()
voice(crowd,goal,cheers.length/16000,.38,0,(t,u)=>cheers[Math.floor(u*cheers.length)])
const cues=[
  {frame:2814,name:'Gants',reason:'Le filet du gardien de Kribi se referme.'},
  {frame:3677,name:'Frappe de LN',reason:'Le pied part au moment où la musique se tait.'},
  {frame:3741,name:'Maille',reason:'La tension de la lucarne prolonge la frappe.'}
]
for(const [i,cue] of cues.entries()){
  let noise=0
  voice(sounds,cue.frame/60,i===2?.32:.26,[.16,.23,.12][i],[-.18,.08,.24][i],t=>{
    const a=rand()-.5
    noise+=(a-noise)*(i===2?.36:.18)
    if(i===2)return noise*(.55+.45*sin(103*t))*exp(-13*t)
    return (sin(tau*((i?86:147)*t+1.2*(1-exp(-60*t))))+noise*2.5)*exp(-(i?22:29)*t)
  })
}
// Contrôle de gain lent sur la pondération K. Les accents restent joués par les instruments.
function level(bus,target,window){
  const squares=new Float64Array(frames+1)
  for(let ch=0;ch<2;ch++){
    let s1=0,s2=0,h1=0,h2=0
    for(let i=0;i<frames;i++){
      const x=bus[2*i+ch]+1.69065929318241*s1-.73248077421585*s2
      const y=1.53512485958697*x-2.69169618940638*s1+1.19839281085285*s2
      s2=s1;s1=x
      const z=y+1.99004745483398*h1-.99007225036621*h2
      const out=z-2*h1+h2
      squares[i+1]+=out*out;h2=h1;h1=z
    }
  }
  for(let i=0;i<frames;i++)squares[i+1]+=squares[i]
  const half=Math.round(hz*window/2)
  for(let i=0;i<frames;i++){
    const a=Math.max(0,i-half),b=Math.min(frames,i+half)
    const gain=db(target(i/hz)+.691)/Math.sqrt((squares[b]-squares[a])/(b-a)+1e-12)
    bus[2*i]*=gain;bus[2*i+1]*=gain
  }
}
level(music,t=>-18.45+1.5*ramp(t,12,15)+1.1*ramp(t,20,22)-.65*ramp(t,45,47)
  +.81*ramp(t,53,56)-8*ramp(t,59.4,61.22)+9*ramp(t,goal-.01,goal+.09)-2*ramp(t,65,67),1.64)
level(crowd,t=>-28.65+.46*sin(t*.83)+1.4*ramp(t,58,61)+5.75*ramp(t,goal,goal+.21)-6.9*ramp(t,64,66.3),.66)
// La suspension ne laisse que les tribunes et la dernière frappe.
for(let i=0;i<frames;i++){
  const t=i/hz,f=ramp(t,0,.067)*(1-ramp(t,67.68,68))
  const silence=1-ramp(t,61.11,61.24)+ramp(t,goal,goal+.055)
  for(const s of [2*i,2*i+1]){
    music[s]*=silence*f
    crowd[s]*=f
    master[s]=music[s]+crowd[s]+sounds[s]
  }
}
const pcm=['-f','f32le','-ar','48000','-ac','2','-i','pipe:0']
const run=(x,args)=>{
  const p=spawnSync('ffmpeg',['-loglevel','info','-nostats','-hide_banner','-y',...pcm,...args],{input:x,maxBuffer:8e6})
  if(p.status!==0)throw Error(p.stderr.toString().slice(-400))
  return p.stderr.toString()
}
const read=()=>+run(master,['-af','ebur128=peak=true','-f','null','-']).match(/Integrated loudness:\s+I:\s+(-?[\d.]+)/)[1]
for(let k=0;k<2;k++){
  const delta=-16-read()
  console.log('gain dB',delta)
  if(!delta)break
  const gain=db(delta)
  for(const x of [music,sounds,crowd,master])for(let i=0;i<x.length;i++)x[i]*=gain
}
// Limiteur lié avec anticipation. Reporter le même gain sur les stems pour
// que la somme reste vérifiable à l’échantillon près.
const env=new Float32Array(frames)
let g=1
for(let i=0;i<frames;i++){
  g=Math.min(.735/Math.max(Math.abs(master[2*i]),Math.abs(master[2*i+1])),g+(1-g)/3200)
  env[i]=g
}
for(let i=frames-2;i>=0;i--)env[i]=Math.min(env[i],env[i+1]+.001)
for(const [id,x] of Object.entries({music,crowd,sounds,master})){
  for(let i=0;i<x.length;i++)x[i]*=env[i>>1]
  const info=run(x,['-af','ebur128=peak=true','-c:a','pcm_f32le',root+'/'+id+'.wav'])
  console.log(id,info.split('Summary:').at(-1).trim().split('\n').filter(v=>/I:|Peak:/.test(v)))
}
writeFileSync(root+'/cues.json',JSON.stringify(cues,null,2))
