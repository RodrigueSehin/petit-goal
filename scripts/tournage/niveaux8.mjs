import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

export const work=resolve(process.env.W||'brand/video/gameplay/rushes')
const dir=work+'/audio/'
export function measure(file,filter=''){
  const p=spawnSync('ffmpeg',['-nostdin','-nostats','-hide_banner','-i',file,'-vn','-af',filter+'ebur128=peak=true,astats=reset=0','-f','null','-'],{maxBuffer:8e6})
  const msg=p.stderr.toString()
  if(p.status!==0)throw Error(msg.slice(-360))
  const list=[...msg.replace(/(M:|S:)\s+(?:nan|-inf)/gi,'$1 -120.7').matchAll(/\bt:\s*([\d.]+).*?M:\s*(-?[\d.]+)\s+S:\s*(-?[\d.]+)/g)]
    .map(([,t,m,s])=>({t:Math.round(+t*10)/10,m:+m,s:+s})).filter(r=>r.t<=68)
  const I=+msg.match(/Integrated loudness:\s+I:\s+(-?[\d.]+)/)?.[1]
  const tp=+msg.match(/True peak:\s+Peak:\s+(-?[\d.]+)/)?.[1]
  const rms=+msg.split('Overall').at(-1).match(/RMS level dB:\s+(-?[\d.]+)/)?.[1]
  const jumps=list.slice(5).map(({t,m},i)=>({t,d:+(m-list[i].m).toFixed(1)})).filter(o=>o.t>=.9)
  const away=jumps.filter(o=>o.t<62.2||o.t>63.2).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d))
  if(![I,tp,rms].every(Number.isFinite)||list.length<679)throw Error('Audio metadata '+file+' '+[I,tp,rms,list.length])
  return {I,tp,rms,jump:away[0],list}
}
function stats(a){
  return [Math.min(...a),+(a.reduce((x,y)=>x+y)/a.length).toFixed(2),Math.max(...a)]
}
const range=(x,a,b)=>stats(x.list.filter(v=>v.t>=a&&v.t<=b).map(v=>v.s))
function decode(id){
  const p=spawnSync('ffmpeg',['-loglevel','error','-i',dir+id+'.wav','-f','f32le','pipe:1'],{maxBuffer:4e7})
  if(p.status)throw Error(p.stderr.toString())
  return new Float32Array(p.stdout.buffer,p.stdout.byteOffset,p.stdout.byteLength/4)
}
export function stems(){
  const tracks=['music','crowd','sounds','master']
  const [m,c,f,y]=tracks.map(decode)
  const cues=JSON.parse(readFileSync(dir+'cues.json'))
  let delta=0,start=-1,last=-1
  const windows=[]
  for(let i=0;i<y.length;i++){
    delta=Math.max(delta,Math.abs(m[i]+c[i]+f[i]-y[i]))
    if(Math.abs(f[i])>1e-6){
      if(start===-1||i-last>9600){start=i;windows.push(start/96000)}
      last=i
    }
  }
  if(delta>1e-6||y.length!==68*96000||windows.length>8||cues.length!==windows.length||
    cues.some((c,i)=>Math.abs(c.frame/60-windows[i])>.01))throw Error('Unexpected effects or stem mismatch')
  const [music,crowd,sounds,master]=tracks.map(id=>measure(dir+id+'.wav'))
  const levels=cues.map(c=>{
    const t=c.frame/60
    const peak=x=>range(x,t,t+3.2)[2]
    const single=spawnSync('ffmpeg',['-nostats','-hide_banner','-ss',String(t),'-t','0.34','-i',dir+'sounds.wav','-af',
      'apad=whole_dur=3.1,ebur128=peak=true','-f','null','-']).stderr.toString()
    const loudest=Math.max(...[...single.matchAll(/\sS:\s*(-?[\d.]+)/g)].map(v=>+v[1]))
    if(!Number.isFinite(loudest))throw Error('No isolated reading '+c.name)
    return {...c,peak:loudest,combined:peak(sounds),bed:Math.max(peak(music),peak(crowd))}
  })
  return {calm:range(music,3,13),full:range(music,25,46),bed:range(crowd,3,62.2),
    goal:range(crowd,62.3,68),levels,delta,mix:master.I,jump:master.jump,tracks:{music,crowd,sounds,master}}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {tracks,...result}=stems()
  console.log(result)
  for(const {t,m,s} of tracks.master.list.filter(r=>r.t>60&&r.t<63&&Math.round(r.t*10)%2===0))console.log(t,m,s)
}
