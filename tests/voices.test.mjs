import {test} from 'node:test'
import assert from 'node:assert/strict'
import {appendFileSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {produce,scriptLines} from '../scripts/voices.mjs'

function sandbox(t){
  const dir=fileURLToPath(new URL('.',import.meta.url))
  const root=mkdtempSync(join(dir,'.essai-voix-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  for(const d of ['src','docs'])mkdirSync(join(root,d))
  const docs=readFileSync(new URL('../docs/sons.md',import.meta.url),'utf8')
  const head=docs.split('<!-- registre-tribunes-v1 -->')[1].trimEnd().split('\n').slice(0,3)
  writeFileSync(join(root,'docs/sons.md'),'<!-- registre-tribunes-v1 -->'+head.join('\n')+'\n')
  return root
}
const none=()=>assert.fail('accès réseau inattendu')
test('Prises • sans clé ou en simulation, aucun accès et aucune dépense',async t=>{
  const root=sandbox(t)
  assert.equal(scriptLines.length,150)
  assert.equal(new Set(scriptLines.map(s=>s.filename)).size,150)
  assert.ok(scriptLines.reduce((sum,s)=>sum+s.reserve,400)<=2000)
  await produce({root,dryRun:true,request:none,apiKey:'test'})
  await produce({root,request:none})
  assert.deepEqual(readdirSync(root).sort(),['docs','src'])
  appendFileSync(join(root,'docs/sons.md'),'| date | autre.mp3 | test | 400 | 0 | … | … |\n')
  await assert.rejects(produce({root,request:none,apiKey:'test'}),/Plafond/)
})
test('Prises • génération simulée, empreintes, comptage, cache intégral et refus des suppléments',async t=>{
  const root=sandbox(t)
  const suffix='\n## Effets\n\n| Nom | Durée |\n| --- | --- |\n| Tir | 2 s |\n'
  appendFileSync(join(root,'docs/sons.md'),suffix)
  let count=400,posts=0
  const fake=Buffer.alloc(400)
  fake.write('ID3')
  async function request(url,options){
    assert.equal(options.redirect,'error')
    if(url.endsWith('/subscription'))return Response.json({character_limit:2000,character_count:count})
    if(url.includes('/voices?'))return Response.json({voices:[
      {voice_id:'shared',category:'premade',sharing:{rate:3}},
      {voice_id:'test',category:'premade'}
    ]})
    assert.match(url,/text-to-speech\/test\?output_format=mp3_44100_128$/)
    assert.equal(options.method,'POST')
    const body=JSON.parse(options.body),line=scriptLines[posts++]
    assert.equal(body.text,line.text)
    assert.equal(body.language_code,line.locale.slice(0,2))
    assert.equal(body.model_id,'eleven_flash_v2_5')
    count+=Math.ceil(line.reserve/2)
    return new Response(fake)
  }
  await produce({root,apiKey:'test',request})
  assert.equal(posts,150)
  assert.ok(readFileSync(join(root,'docs/sons.md'),'utf8').endsWith(suffix))
  assert.equal(readdirSync(join(root,'public/tribunes')).length,150)
  assert.ok(count<=2000)
  await produce({root,apiKey:'test',request:none})
  const first=scriptLines[0].filename
  assert.ok(readFileSync(join(root,'src/recordings.ts'),'utf8').includes(first))
  writeFileSync(join(root,'public/tribunes',first),'invalide')
  await assert.rejects(produce({root,apiKey:'test',request:none}),/vérifier/)
})
test('Prises • crédit insuffisant ou réseau coupé, aucun rachat ni nouvel envoi automatique',async t=>{
  const root=sandbox(t)
  let max=401
  const request=async url=>{
    if(url.endsWith('/subscription'))return Response.json({character_limit:max,character_count:400})
    if(url.includes('/voices?'))return Response.json({voices:[{voice_id:'test',category:'premade'}]})
    throw Error('Déconnexion')
  }
  await assert.rejects(produce({root,apiKey:'test',request}),/insuffisants/)
  max=2000
  await assert.rejects(produce({root,apiKey:'test',request}),/Déconnexion/)
  await assert.rejects(produce({root,apiKey:'test',request:none}),/vérifier/)
})
