// Encodage par plan. La concaténation vidéo n'implique aucun réencodage.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,existsSync,statSync,mkdirSync,renameSync} from 'node:fs'
import {resolve} from 'node:path'
import {work} from './niveaux8.mjs'
const base='brand/video/gameplay',cards=work+'/cards',out=work+'/cut'
const {shots,black,flash,titles}=JSON.parse(readFileSync(base+'/plans.json'))
const a=base+'/master/petit-goal-trailer-4k.mp4',b=base+'/petit-goal-trailer-1440p.mp4'
const [mode='shots',select='all']=process.argv.slice(2)
for(const dir of [out,base+'/master'])mkdirSync(dir,{recursive:true})
const name=s=>out+'/'+s.id+'.mp4'
const color=['-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709']
const ff=(...args)=>execFileSync('ffmpeg',['-y','-nostdin','-hide_banner','-loglevel','error',...args],{stdio:'inherit'})
const box=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-select_streams','v:0','-show_streams',file])).streams[0]
const validate=(file,s)=>{
  const v=box(file)
  if(v.profile!=='High'||+v.nb_frames!==s.frames||v.width!==3840||v.height!==2160||v.r_frame_rate!=='60/1')throw Error('Invalid take '+file)
}
function sequence(s){
  const end=s.view==='logo'
  const source=end?cards:work+'/master/'+s.take+'/'+s.id
  const mark=source+(end?'/0119.png':'/report.json')
  if(!existsSync(mark))return false
  if(existsSync(name(s))&&statSync(name(s)).mtimeMs>statSync(mark).mtimeMs)return true
  const start=Date.now()
  const input=['-threads','3','-framerate','60','-i',source+'/%04d.png']
  const grade='scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,eq=contrast=1.04:brightness=0.006:saturation=1.055:gamma_r=1.015:gamma_b=0.986'
  const filters=[end?'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p':grade]
  for(const [interval,col] of [[black,'black'],[flash,'white']]){
    const [l,r]=interval
    if(s.from<=l&&s.to>=r)filters.push("drawbox=color="+col+":t=fill:enable='between(n,"+(l-s.from)+","+(r-s.from-1)+")'")
  }
  const title=titles.find(t=>t.from<s.to&&t.to>s.from)
  let graph='[0:v]'+filters.join(',')
  if(title){
    input.push('-framerate','60','-i',cards+'/'+title.from+'.png')
    graph+="[video];[1:v]format=yuva420p[txt];[video][txt]overlay=0:114:repeatlast=1:enable='between(n,"+Math.max(0,title.from-s.from)+','+(title.to-s.from-1)+")'"
  }
  const temp=out+'/'+s.id+'.part.mp4'
  const codec=process.env.SOFTWARE?['-c:v','libx264','-threads','5','-preset','superfast','-crf','14','-bf','0']:
    ['-c:v','h264_videotoolbox','-b:v','110M','-realtime','0','-bf','0','-allow_sw','0']
  ff(...input,'-filter_complex_threads','2','-filter_complex',graph+'[out]','-map','[out]','-an','-frames:v',String(s.frames),
    ...codec,'-profile:v','high','-level:v','5.2','-g','120',...color,'-video_track_timescale','60000',temp)
  validate(temp,s)
  renameSync(temp,name(s))
  console.log(s.id,((Date.now()-start)/1000).toFixed(1)+'s',statSync(name(s)).size)
  return true
}
if(mode==='shots'){
  const missing=[]
  for(const s of shots)if(select==='all'||select.split(',').some(id=>s.id.startsWith(id))){
    if(!sequence(s))missing.push(s.id)
  }
  if(missing.length)console.log('Waiting for',missing.join(' '))
}else if(mode==='master'){
  for(const s of shots){
    if(!sequence(s))throw Error('Missing '+s.id)
    validate(name(s),s)
  }
  writeFileSync(out+'/list.txt',shots.map(s=>"file '"+s.id+".mp4'\nduration "+(s.frames/60).toFixed(8)).join('\n')+'\n')
  ff('-f','concat','-safe','1','-i',out+'/list.txt','-i',work+'/audio/master.wav','-map','0:v','-map','1:a',
    '-c:v','copy','-video_track_timescale','60000','-c:a','aac','-ar','48000','-ac','2','-b:a','256k',
    '-movflags','+faststart','-metadata','title=Petit Goal',a)
  validate(a,{frames:4080})
  console.log(resolve(a),statSync(a).size)
}else if(mode==='web'){
  ff('-threads','4','-i',a,'-map','0:v','-map','0:a','-vf','scale=2560:1440:flags=lanczos',
    '-c:v','libx264','-threads','8','-preset','veryfast','-crf','16','-maxrate','10300k','-bufsize','14200k',
    '-profile:v','high','-level:v','5.1','-g','120',...color,'-c:a','copy','-movflags','+faststart',b)
  if(statSync(b).size>=95e6)throw Error('Web export too large')
  console.log(resolve(b),statSync(b).size)
}else throw Error('shots | master | web')
