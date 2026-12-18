import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {build} from 'vite'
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
