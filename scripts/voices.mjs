// Seul ce programme de préparation connaît le service de synthèse.
// Le jeu embarque uniquement les noms des fichiers disponibles.
import { parseEnv } from 'node:util'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CHANTS, reactions, recordingKey } from '../src/stadiumAudio.ts'

const model='eleven_flash_v2_5'
const previous=400,limit=2000
const marker='<!-- registre-tribunes-v1 -->'
const script=fileURLToPath(import.meta.url)
const sha=data=>createHash('sha256').update(data).digest('hex')
const heading='// Produit par npm run voices. Une prise absente conserve le chœur Web Audio.\n'
const atomic=(path,bytes)=>{
  writeFileSync(path+'.tmp',bytes,{flush:true})
  renameSync(path+'.tmp',path)
}

const banks=Object.entries(CHANTS).filter(([,city])=>!city.recordedAt&&!city.pending)
export const scriptLines=banks.flatMap(([id,city])=>reactions.flatMap(cue=>
  city.lines[cue].map((text,index)=>{
    const key=recordingKey(id,cue,index)
    const hash=sha(JSON.stringify([model,key,city.locale,text])).slice(0,16)
    return {key,locale:city.locale,text,index,filename:key+'-'+hash+'.mp3',reserve:[...text].length}
  })))

// D'autres sections de la documentation peuvent suivre le registre.
function ledgerTable(text){
  const [before,section,duplicate]=text.split(marker)
  const table=section?.split(/\n#{1,6}[ \t]/,1)[0].trimEnd()
  if(!table?.includes('| Réserve |')||duplicate!==undefined)throw Error('Registre des tribunes absent ou invalide')
  return {table,end:before.length+marker.length+table.length}
}

function addRow(path,row){
  const text=readFileSync(path,'utf8'),{end}=ledgerTable(text)
  atomic(path,text.slice(0,end)+'\n'+row+text.slice(end))
}

function ledger(path){
  const {table}=ledgerTable(readFileSync(path,'utf8'))
  let used=previous
  const existing=new Map()
  for(const line of table.trim().split('\n').slice(2)){
    const [date,filename,voice,reserve,before,after,hash]=line.split('|').slice(1,-1).map(x=>x.trim())
    if(!date||!voice||!/^\d+$/.test(reserve)||!before||!after||!hash)throw Error('Registre incomplet')
    if(after==='…'){
      used+=Number(reserve)
      existing.set(filename,null)
    }else{
      if(!/^\d+$/.test(after)||!/^\d+$/.test(before)||!existing.has(filename))throw Error('Compteurs incomplets')
      used+=Math.max(0,Number(after)-Number(before)-Number(reserve))
      existing.set(filename,hash)
    }
  }
  return {used,existing}
}

const accents={
  'fr-CI':/ivory|ivoir|african|afrique/i,'fr-FR':/french|france/i,
  'it-IT':/napol|neapolitan|italian/i,'en-GB':/british|england|london/i,
  'ja-JP':/japan/i,'pt-BR':/bra[sz]il/i,'es-AR':/argent|rioplatense/i
}

function cast(voices,{locale,index}){
  const safe=voices.filter(v=>v.category==='premade'&&!v.sharing&&/^[\w-]+$/.test(v.voice_id))
  if(!safe.length)throw Error('Aucune voix standard sans supplément')
  const fit=v=>{
    const labels=v.labels??{},verified=v.verified_languages??[]
    if(verified.some(l=>l.locale===locale))return 3
    if(accents[locale].test(labels.accent))return 2
    return Number(labels.language===locale.slice(0,2)||verified.some(l=>l.language===locale.slice(0,2)))
  }
  const best=Math.max(...safe.map(fit))
  const matches=safe.filter(v=>fit(v)===best)
  return matches[index%matches.length].voice_id
}

// Une réservation écrite avant l'envoi reste déduite, même si le réseau
// coupe la réponse. Ne jamais rejouer automatiquement une telle demande.
export async function produce({root,apiKey,dryRun=false,request=fetch}){
  const docs=join(root,'docs/sons.md'),dir=join(root,'public/tribunes')
  const lock=join(root,'.voices.lock')
  const online=!!apiKey&&!dryRun
  if(online)writeFileSync(lock,String(process.pid),{flag:'wx'})
  try{
    const {used,existing}=ledger(docs)
    const recordings={},missing=[]
    for(const line of scriptLines){
      const file=join(dir,line.filename)
      if(existing.has(line.filename)){
        if(!existing.get(line.filename)||!existsSync(file)||sha(readFileSync(file))!==existing.get(line.filename)){
          throw Error('Prise à vérifier dans le journal avant toute reprise '+line.filename)
        }
        recordings[line.key]=line.filename
      }else missing.push(line)
    }
    const reserve=missing.reduce((n,item)=>n+item.reserve,0)
    console.log(scriptLines.length,'prises,',missing.length,'à générer, au plus',reserve,'crédits supplémentaires sur',limit-used,'disponibles au projet.')
    if(used+reserve>limit)throw Error('Plafond de 2 000 crédits, aucun envoi')
    if(!online){
      console.log(dryRun?'Simulation locale.':'ELEVENLABS_API_KEY absente, sons Web Audio conservés.')
      return
    }
    const publish=()=>atomic(join(root,'src/recordings.ts'),heading+
      'export const recordings: Record<string,string> = '+JSON.stringify(recordings,null,2)+'\n')
    if(!missing.length){publish();return}

    const api=async(path,payload)=>{
      const res=await request('https://api.elevenlabs.io/'+path,{
        method:payload?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(45000),
        headers:{'xi-api-key':apiKey,'Content-Type':'application/json'},
        body:payload?JSON.stringify(payload):undefined
      })
      if(!res.ok)throw Error('Échec ElevenLabs HTTP '+res.status)
      return res
    }
    const subscription=async()=>{
      const {character_count:count,character_limit:max}=await (await api('v1/user/subscription')).json()
      if(!Number.isSafeInteger(count)||!Number.isSafeInteger(max)||count<0||max<count)throw Error('Compteur de crédits indisponible')
      return {count,max}
    }
    let counter=await subscription()
    if(counter.count+reserve>counter.max)throw Error('Crédits inclus insuffisants, aucun achat')
    const {voices}=await (await api('v2/voices?voice_type=default&category=premade&page_size=100')).json()
    mkdirSync(dir,{recursive:true})
    for(const line of missing){
      const voice=cast(voices,line)
      const {filename,text,locale,key,reserve}=line
      const before=counter.count
      if(before+reserve>counter.max)throw Error('Crédits inclus insuffisants')
      const log=(after,hash)=>addRow(docs,
        '| '+[new Date().toISOString(),filename,voice,reserve,before,after,hash].join(' | ')+' |')
      log('…','…')
      const response=await api('v1/text-to-speech/'+voice+'?output_format=mp3_44100_128',{
        model_id:model,language_code:locale.slice(0,2),text,
        voice_settings:{stability:.34,similarity_boost:.71,speed:1.06}
      })
      const audio=Buffer.from(await response.arrayBuffer())
      if(audio.length<256||!(audio.toString('ascii',0,3)==='ID3'||audio[0]===255&&(audio[1]&224)===224))throw Error('Réponse MP3 invalide')
      atomic(join(dir,filename),audio)
      counter=await subscription()
      log(counter.count,sha(audio))
      recordings[key]=filename
      publish()
      if(counter.count<before||counter.count-before>reserve)throw Error('Variation inattendue du compteur, vérifier le journal')
    }
    console.log('Cache des tribunes à jour. Reconstruire le jeu après écoute.')
  }finally{
    if(online)unlinkSync(lock)
  }
}

if(process.argv[1]&&resolve(process.argv[1])===script){
  try{
    if(process.argv.slice(2).some(a=>a!=='--dry-run'))throw Error('Option inconnue. Simulation avec npm run voices -- --dry-run')
    const root=dirname(dirname(script))
    let apiKey=process.env.ELEVENLABS_API_KEY?.trim()
    for(const name of ['.env.local','.env']){
      const path=join(root,name)
      if(!apiKey&&existsSync(path))apiKey=parseEnv(readFileSync(path,'utf8')).ELEVENLABS_API_KEY?.trim()
    }
    await produce({root,apiKey,dryRun:process.argv.includes('--dry-run')})
  }catch(error){console.error(error.message);process.exitCode=1}
}
