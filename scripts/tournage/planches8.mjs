// Six photogrammes par partie, une vue d'ensemble et des extraits de contrôle.
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync} from 'node:fs'
import sharp from 'sharp'
import {base} from './prises8.mjs'
import {work} from './niveaux8.mjs'
const {shots}=JSON.parse(readFileSync(base+'/plans.json'))
const a=base+'/master/petit-goal-trailer-4k.mp4'
const boards=base+'/planches',clips=base+'/extraits'
mkdirSync(boards,{recursive:true})
mkdirSync(clips,{recursive:true})
const parts=[
  ['01-ouverture',0,4,[10,80,148,163,191,233]],
  ['02-rue',4,13,[251,338,452,589,666,744]],
  ['03-gestes',13,22,[823,905,1007,1098,1190,1267]],
  ['04-speciales',22,38,[1394,1524,1640,1776,2120,2245]],
  ['05-combos',38,46,[2315,2365,2478,2540,2631,2695]],
  ['06-gardiens',46,54,[2796,2845,2960,3081,3174,3201]],
  ['07-stades',54,59,[3254,3323,3395,3445,3498,3530]],
  ['08-finale',59,66,[3594,3679,3710,3752,3819,3880]],
  ['09-signature',66,68,[3961,3975,4001,4035,4058,4078]]
]
const ff=(...args)=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-y',...args],{maxBuffer:48e6})
const src=['-threads','4','-i',a]
function still(n,width){
  const s=shots.find(s=>n>=s.from&&n<s.to)
  return ff('-ss',String((n-s.from)/60),'-threads','3','-i',work+'/cut/'+s.id+'.mp4',
    '-frames:v','1','-vf','scale='+width+':-2:flags=lanczos','-c:v','png','-f','image2pipe','-')
}
async function sheet(name,keys,width,cols){
  const height=9*width/16,gap=6,imgs=[]
  for(const [i,n] of keys.entries()){
    imgs.push({input:still(n,width),left:(i%cols)*(width+gap),top:Math.floor(i/cols)*(height+gap)})
  }
  await sharp({create:{width:cols*(width+gap)-gap,height:Math.ceil(keys.length/cols)*(height+gap)-gap,channels:3,background:'#042029'}})
    .composite(imgs).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toFile(boards+'/'+name+'.jpg')
}
const mode=process.argv[2]||'all'
if(mode!=='clips'){
  await sharp(still(3877,3840)).jpeg({quality:96,chromaSubsampling:'4:4:4'}).toFile(base+'/poster.jpg')
  for(const [id,,,keys] of parts){
    await sheet(id,keys,960,3)
    console.log(id)
  }
  const keys=shots.map(s=>s.from+Math.floor(s.frames*({specials:.65,keepers:.68,end:.56}[s.section]||.5)))
  await sheet('00-ensemble',keys,640,5)
}
if(mode!=='boards'){
  for(const [id,start,end] of parts){
    const codec=process.env.SOFTWARE?['-c:v','libx264','-preset','veryfast','-crf','17']:['-c:v','h264_videotoolbox','-b:v','14M']
    ff('-ss',String(start),...src,'-t',String(end-start),'-vf','scale=1920:1080:flags=bicubic',...codec,
       '-profile:v','high','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',clips+'/'+id+'.mp4')
    console.log(id+' 1080p')
  }
}
