import {readFileSync,writeFileSync,statSync,openSync,readSync,closeSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {verifyTakes,base} from './prises8.mjs'
import {measure,stems,work} from './niveaux8.mjs'

const plan=JSON.parse(readFileSync(base+'/plans.json'))
const failed=[]
function requireThat(ok,message){if(!ok)failed.push(message)}
const {shots,titles,frames,fps}=plan
assert.equal(fps,60)
assert(frames===4080&&shots.at(-1).to===frames&&shots.every((s,i)=>s.from===(shots[i-1]?.to||0)&&s.to-s.from===s.frames))
assert(shots.filter(s=>s.view==='game').length>=shots.length/5)
assert(new Set(shots.flatMap(s=>s.clubs||[])).size>=6)
assert(titles.every(t=>t.to-t.from>=60))
assert.deepEqual(titles.map(t=>t.text),['Street football.','Skills.','44 specials.','Team plays.','Keepers have powers too.','10 stadiums.'])
const rows=[...'abcd'].flatMap(p=>verifyTakes(p))
const files=[['4k',3840,2160],['1440p',2560,1440]]
const run=(exe,args)=>{
  const p=spawnSync(exe,args,{maxBuffer:4e7})
  if(p.status)throw Error(p.stderr.toString().slice(-620))
  return p
}
function boxes(path){
  const fd=openSync(path,'r'),header=Buffer.alloc(16),types=[]
  for(let i=0;i<statSync(path).size;){
    assert(readSync(fd,header,0,16,i)>=8)
    const size=header.readUInt32BE()
    const len=size===1?Number(header.readBigUInt64BE(8)):size
    types.push(header.toString('ascii',4,8))
    assert(len>=8)
    i+=len
  }
  closeSync(fd)
  assert(types[0]==='ftyp'&&types.indexOf('moov')>0&&types.indexOf('moov')<types.indexOf('mdat'))
  return types
}
const reports={}
for(const [name,w,h] of files){
  const file=base+(name==='4k'?'/master/':'/')+'petit-goal-trailer-'+name+'.mp4'
  const bytes=statSync(file).size
  if(name==='1440p')assert(bytes<95000000)
  const metadata=JSON.parse(run('ffprobe',['-v','error','-of','json','-show_format','-show_streams',file]).stdout)
  const [v,a]=metadata.streams
  assert.equal(v.codec_name,'h264')
  assert.equal(v.profile,'High')
  assert.equal(v.pix_fmt,'yuv420p')
  assert(v.width===w&&v.height===h&&v.r_frame_rate==='60/1'&&+v.nb_frames===frames)
  assert(Math.abs(+metadata.format.duration-68)<.035)
  assert(a.codec_name==='aac'&&+a.sample_rate===48000&&a.channels===2)
  const pts=run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','packet=pts_time','-of','csv=p=0',file])
    .stdout.toString().trim().split('\n').map(Number).sort((a,b)=>a-b)
  assert(pts.length===frames&&pts.every((t,i)=>Math.abs(t-i/60)<.0001),'Video timing '+name)
  const visual=run('ffmpeg',['-nostats','-hide_banner','-threads','4','-i',file,'-an','-vf',
    'scale=640:360:flags=fast_bilinear,blackdetect=d=0:pix_th=.07:pic_th=.99,freezedetect=n=-56dB:d=0.15','-f','null','-']).stderr.toString()
  const blacks=[...visual.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map(([,x,y])=>[Math.round(+x*60),Math.round(+y*60)])
  const still=[...visual.matchAll(/freeze_start:\s*([\d.]+)/g)].map(m=>Math.round(+m[1]*60))
  requireThat(JSON.stringify(blacks)===JSON.stringify([plan.black]),name+' black '+JSON.stringify(blacks))
  requireThat(still.every(n=>n>=3960),name+' freeze '+still)
  const audio=measure(file)
  requireThat(Math.abs(audio.I+16)<=.2&&audio.tp<=-1.5&&Math.abs(audio.jump.d)<=6,name+' levels '+JSON.stringify([audio.I,audio.tp,audio.jump]))
  const sha256=createHash('sha256')
  const fd=openSync(file,'r'),buf=Buffer.alloc(1024*1024)
  for(let n;(n=readSync(fd,buf,0,buf.length,null))>0;)sha256.update(buf.subarray(0,n))
  closeSync(fd)
  const result={file,bytes,sha256:sha256.digest('hex'),boxes:boxes(file),frames,blacks,still,
    I:audio.I,tp:audio.tp,rms:audio.rms,jump:audio.jump,seconds:audio.list.filter(o=>Number.isInteger(o.t))}
  console.log(name,result.bytes,result.I,result.tp,result.jump,blacks,still)
  reports[name]=result
}
const {tracks,...audio}=stems()
const near=(x,t)=>Math.abs(x-t)<=1
requireThat(near(audio.calm[1],-18)&&near(audio.full[1],-16),'Music levels')
requireThat(audio.bed[0]>=-30&&audio.bed[2]<=-26&&audio.goal[2]<=-20,'Crowd')
requireThat(audio.levels.every(c=>c.peak<=-14&&c.peak<=c.bed+3),'Effects')
const lines=['seconde,4k_S_LUFS,1440p_S_LUFS,musique_S_LUFS,tribune_S_LUFS,effets_S_LUFS']
for(let i=0;i<68;i++){
  const v=[reports['4k'].seconds[i],reports['1440p'].seconds[i],...[tracks.music,tracks.crowd,tracks.sounds].map(x=>x.list[10*i+9])]
  lines.push([i+1,...v.map(o=>!o||i<2||o.s<=-100?'':o.s)].join(','))
}
writeFileSync(base+'/niveaux.csv',lines.join('\n')+'\n')
writeFileSync(work+'/checks.json',JSON.stringify({reports,audio,failed},null,2))
const draw=(list,color,key='s')=>'<polyline fill="none" stroke="'+color+'" stroke-width="3" points="'+list.filter(r=>r.t>=(key==='m'?.4:3))
  .map(r=>(92+20*r.t)+','+(56+10*(-r[key]-10))).join(' ')+'"/>'
const graph='<svg width="1536" height="432" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#06272d"/><g fill="#fff8d9" font-family="sans-serif" font-size="21">'+
  [10,15,20,25,30,35,40].map(n=>'<text x="33" y="'+(10*n-36)+'">−'+n+'</text><path stroke="#24525b" d="M92 '+(10*n-44)+'h1360"/>').join('')+
  [0,10,20,30,40,50,60,68].map(n=>'<text x="'+(20*n+80)+'" y="396">'+n+' s</text>').join('')+
  '<text x="90" y="32">LUFS</text><text x="305" y="32" fill="#ffcc47">Mix 400 ms</text><text x="540" y="32" fill="#8df2da">Mix 3 s</text><text x="785" y="32" fill="#dba4ff">Tribune 3 s</text><text x="1230" y="32">But à 62,27 s</text></g>'+
  '<path stroke="#f8f4dc" stroke-dasharray="5 6" d="M1337 50v305"/>'+draw(tracks.master.list,'#ffcc47','m')+draw(tracks.master.list,'#8df2da')+draw(tracks.crowd.list,'#dba4ff')+'</svg>'
await sharp(Buffer.from(graph)).png().toFile(base+'/niveaux.png')
console.log(rows.length+' shots, peak coverage '+Math.max(...rows.map(r=>r.peak)))
if(failed.length)throw Error(failed.join('\n'))
