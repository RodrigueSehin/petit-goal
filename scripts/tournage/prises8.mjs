import {readFileSync,writeFileSync,existsSync,mkdirSync,statSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
import {work} from './niveaux8.mjs'

export const base=resolve('brand/video/gameplay')
const json=f=>JSON.parse(readFileSync(f))
const plan=json(base+'/plans.json')
const prefix=base+'/prises/'
function inspect(s){
  const {id,take,frames}=s
  const path=work+'/master/'+take+'/'+id+'/'
  const r=json(path+'report.json')
  assert.deepEqual(r.size,[3840,2160])
  assert.equal(r.trace.length,frames)
  assert(r.lang==='en'&&r.quality==='high'&&r.id===id&&r.pass===take)
  const titles=json(work+'/cards/boxes.json')
  const action=!['cup','cheer'].includes(s.view)
  const hit=(t,[a,b,c,d])=>t.x+t.r>=a&&t.x-t.r<=c&&t.y+t.r>=b&&t.y-t.r<=d
  let margin=1,sum=0,count=0,peak=0,visible=0,maxStep=0,last
  for(const [i,t] of r.trace.entries()){
    assert.equal(t.n,i)
    const n=s.from+i
    assert(statSync(path+String(i).padStart(4,'0')+'.png').size>10000)
    if(!action||[plan.black,plan.flash].some(([a,b])=>n>=a&&n<b))continue
    assert(t.r>0&&t.edge>0,id+' ball off screen '+i)
    visible++
    margin=Math.min(margin,t.edge)
    if(last)maxStep=Math.max(maxStep,Math.hypot(t.x-last.x,t.y-last.y)/3840)
    last=t
    if(s.view==='game')assert(!hit(t,[195,112,844,250]),'Score overlaps '+id)
    for(const title of titles)if(title.from<=n&&title.to>n){
      assert(!hit(t,title.box),'Title overlaps '+id)
    }
    if(Number.isFinite(t.cover)){
      peak=Math.max(peak,t.cover)
      sum+=t.cover
      count++
    }
  }
  const mean=sum/(count||1)
  if(action)assert(count>0&&mean<=.15&&peak<=.35,id+' coverage '+mean+' '+peak)
  if(id==='d09')assert(r.decisive&&r.score.join('-')==='2-1')
  const round=n=>+n.toFixed(6)
  return {id,take,frames,visible,tests:count,mean:round(mean),peak:round(peak),margin:action?round(margin):null,
    maxStep:round(maxStep),events:r.events,score:r.score,decisive:r.decisive}
}
export function verifyTakes(part,write=false){
  const select=plan.shots.filter(s=>s.id.startsWith(part))
  const file=prefix+part+'.json'
  const stored=existsSync(file)?json(file):[]
  const rows=select.map(s=>{
    if(write||existsSync(work+'/master/'+s.take+'/'+s.id+'/report.json'))return inspect(s)
    return stored.find(r=>r.id===s.id)
  })
  for(const [index,s] of select.entries()){
    const r=rows[index]
    assert(r&&r.frames===s.frames&&r.take===s.take&&r.id===s.id)
    if(!['cup','cheer'].includes(s.view)){
      assert(r.visible>=s.frames-6&&r.margin>0&&r.tests>0&&r.mean<=.15&&r.peak<=.35)
    }
  }
  if(write){
    mkdirSync(prefix,{recursive:true})
    writeFileSync(file,JSON.stringify(rows,null,2)+'\n')
  }else assert.deepEqual(rows,stored)
  return rows
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  for(const p of process.argv.slice(2)){
    for(const r of verifyTakes(p,true))console.log(r.id,r.take,r.visible,r.peak,r.margin)
  }
}
