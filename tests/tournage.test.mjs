import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {build} from 'vite'
import sharp from 'sharp'
test('La prise de vues ne fait pas partie du jeu distribué',async()=>{
 const bundle=await build({logLevel:'error',build:{write:false}})
 for(const b of [bundle].flat())for(const f of b.output){
   assert.doesNotMatch(f.fileName+' '+(f.code??f.source),/tournage|window\.plateau|window\.shotCamera/i)
 }
 if(!existsSync('dist'))return
 for(const file of readdirSync('dist',{recursive:true,withFileTypes:true})){
   if(!file.isFile()||!(/\.(?:js|css|html|json|map|mjs|webmanifest)$/i).test(file.name))continue
   assert.doesNotMatch(readFileSync(join(file.parentPath,file.name),'utf8'),/tournage|window\.plateau|window\.shotCamera/i)
 }
})
test('Deux films de 29 s, aucune image absente ou en double au raccord',()=>{
 const plan=JSON.parse(readFileSync('brand/video/plans.json'))
 let end=0
 for(const s of plan.shots){
  assert.equal(s.from,end);assert.equal(s.to-s.from,s.frames)
  assert.deepEqual(s.formats,['16x9','9x16'])
  assert.ok(s.frames>0&&s.frames<=192)
  end=s.to
 }
 assert.equal(end,1740);assert.equal(end/plan.fps,29)
})

test('Films, affiches et planches de chaque plan sont tous présents',async()=>{
 const dir='brand/video'
 const {shots}=JSON.parse(readFileSync(join(dir,'plans.json')))
 const files=readdirSync(dir,{recursive:true}).map(p=>p.replaceAll('\\','/'))
   .filter(p=>!/^(rushes|reference|gameplay\/(master|rushes|extraits))\//.test(p)&&/\.(mp4|jpg|png|svg)$/.test(p))
 // Only the published trailer and its boards travel with the repository.
 // Local masters and individual capture clips stay in ignored directories.
 const trailer='gameplay/petit-goal-trailer-1440p.mp4'
 const chapters=['ensemble','ouverture','rue','gestes','speciales','combos','gardiens','stades','finale','signature']
 const expected=['planches/zones-sures-9x16.jpg',trailer,'gameplay/niveaux.png','gameplay/poster.jpg',
  ...chapters.map((chapter,i)=>'gameplay/planches/0'+i+'-'+chapter+'.jpg')]
 assert.ok(statSync(join(dir,trailer)).size>0)
 for(const [format,w,h] of [['16x9',1920,1080],['9x16',1080,1920]]){
  const file='petit-goal-presentation-'+format+'.mp4', poster='poster-'+format+'.jpg'
  expected.push(file,poster,'planches/finale-'+format+'.jpg')
  const size=statSync(join(dir,file)).size
  assert.ok(size>0&&size<50_000_000)
  const {width,height}=await sharp(join(dir,poster)).metadata()
  assert.deepEqual([width,height],[w,h])
  for(const s of shots)expected.push('planches/'+format+'/'+s.id+'.jpg')
 }
 assert.deepEqual(files.sort(),expected.sort())
 for(const image of expected.filter(p=>p.includes('planches/')||p==='gameplay/poster.jpg')){
  const {width,height,format}=await sharp(join(dir,image)).metadata()
  assert.ok(format==='jpeg'&&width>0&&height>0,image)
 }
})
