import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {promisify} from 'node:util'
import sharp from 'sharp'

// Le greffon de tournage est injecté après coup dans main.ts. Le compilateur
// du jeu ne voit donc pas les références devenues obsolètes dans ce script.
test('Le banc des effets ouvre un match et capture un but dans Chromium',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'pg-test-effets-'))
  t.after(()=>rm(dir,{recursive:true,force:true}))
  const {stdout}=await promisify(execFile)(process.execPath,[
    'scripts/filme-effets.mjs','--seul','but-ordinaire','--images','goal+0.1','--vers',dir,'--out',dir
  ],{timeout:150000})
  assert.doesNotMatch(stdout,/ECHEC|NON PRIS/,stdout)
  const image=await sharp(join(dir,'but-ordinaire_A_buts_goal+0.1.png')).metadata()
  assert.deepEqual([image.width,image.height],[960,540])
})
