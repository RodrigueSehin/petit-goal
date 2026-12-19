// Banc de tournage des effets. À lancer depuis la racine, avec Chrome
// (CHROME_PATH), playwright-core, sharp et FFmpeg. Mode d'emploi et plan
// de paliers : docs/renders/effets/README.md.
//   node scripts/filme-effets.mjs --tag avant|apres [--root dossier] [--palier A|B|C|stades|tout]
//     [--lot famille,…] [--seul nom,…] [--force] [--couverture] [--cote-a-cote] [--liste]
//     [--images 0.9,boost+0.1 [--vers dossier]] [--essai [--graines 1-20] [--sonde expression]] [--stade id] [--garde]
// Le greffon n'existe que sur ce serveur local : aucun accès au match
// ni point d'entrée de tournage n'est livré par Vite.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import sharp from 'sharp'
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,realpathSync,existsSync,rmSync,writeFileSync,readFileSync,statSync,symlinkSync,readdirSync,appendFileSync} from 'node:fs'
import {join,dirname,resolve,relative} from 'node:path'
import {tmpdir} from 'node:os'
import {semence,atelier} from './effets/atelier.mjs'
import {moments,plan,STADES,VUES,FORMATS,moment} from './effets/moments.mjs'

const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const oui=k=>process.argv.includes('--'+k)
const depot=process.cwd()
const tag=arg('tag','apres')
if(!['avant','apres'].includes(tag))throw Error('--tag avant ou apres')
// « avant » se filme toujours depuis une copie propre de la 0.9.0 :
//   git worktree add ../pg-avant c0f33eb
const root=resolve(arg('root',tag==='avant'?'../pg-avant':'.'))
const sortie=resolve(arg('out','docs/renders/effets'))
const lots=arg('lot','')?.split(',').filter(Boolean)??[]
const seuls=arg('seul','')?.split(',').filter(Boolean)??[]
const paliers=arg('palier','A')==='tout'?['A','B','C','stades']:arg('palier','A').split(',')
const IPS=30,SOUS_PAS=2,SEUIL=40
const garde=(m)=>(!lots.length||lots.includes(m.famille))&&(!seuls.length||seuls.includes(m.nom))

if(oui('liste')){
  for(const m of moments)console.log(m.famille.padEnd(20),m.nom.padEnd(24),String(m.duree).padStart(4)+' s',m.note??'')
  console.log(moments.length,'moments')
  for(const p of ['A','B','C'])console.log('Palier',p,plan(p).length,'prises')
  process.exit(0)
}

const fichier=(prise,ext,etiquette=tag)=>join(sortie,etiquette,prise.palier,prise.dossier,prise.moment.nom+ext)
if(oui('cote-a-cote')){
  // Assemble les deux versions d'une même prise quand elles existent.
  let n=0
  for(const palier of paliers.filter(p=>p!=='stades'))for(const prise of plan(palier).filter(p=>garde(p.moment))){
    const a=fichier(prise,'.webm','avant'),b=fichier(prise,'.webm','apres')
    if(!existsSync(a)||!existsSync(b))continue
    const dest=join(sortie,'cote-a-cote',prise.palier,prise.dossier,prise.moment.nom+'.webm')
    if(existsSync(dest)&&!oui('force'))continue
    mkdirSync(dirname(dest),{recursive:true})
    execFileSync('ffmpeg',['-y','-loglevel','error','-i',a,'-i',b,'-filter_complex',
      prise.format==='390x844'?'[0:v][1:v]hstack=shortest=1':'[0:v][1:v]vstack=shortest=1',
      '-an','-c:v','libvpx-vp9','-deadline','good','-cpu-used','4','-row-mt','1','-b:v','0','-crf','38','-pix_fmt','yuv420p',dest])
    console.log(relative(depot,dest),Math.round(statSync(dest).size/1024),'Ko');n++
  }
  console.log(n,'assemblages')
  process.exit(0)
}

if(!existsSync(join(root,'src','main.ts')))throw Error('Code introuvable dans '+root+
  (tag==='avant'?'. Créer la copie : git worktree add ../pg-avant c0f33eb':''))
if(!existsSync(join(root,'node_modules'))){
  // Les dépendances sont celles du dépôt, y compris pour une autre copie.
  symlinkSync(join(depot,'node_modules'),join(root,'node_modules'),'dir')
  console.log('node_modules lié dans',root)
}
const cache=mkdtempSync(join(tmpdir(),'pg-effets-'))
const journal=join(sortie,tag,'journal.txt')
const note=(...a)=>{
  const ligne=a.join(' ')
  console.log(ligne)
  if(!oui('essai')){mkdirSync(dirname(journal),{recursive:true});appendFileSync(journal,new Date().toISOString().slice(0,19)+' '+ligne+'\n')}
}
const remplace=(src,de,par,ou)=>{
  if(typeof de==='string'?!src.includes(de):!de.test(src))throw Error('Banc des effets : repère « '+de+' » introuvable dans '+ou)
  return src.replace(de,par)
}
const greffon={name:'banc-effets',enforce:'pre',transform(src,id){
  const f=id.split('?')[0]
  if(f.endsWith('/src/scene.ts'))return remplace(remplace(src,'preserveDrawingBuffer:false','preserveDrawingBuffer:true',f),
    /return \{app,frame,/,'return {cam,ball,app,frame,',f)
  if(f.endsWith('/src/main.ts'))return remplace(src,'duo.afterLoad()',`duo.afterLoad()
  if(location.search.includes('filmeEffets'))window.__banc={scene,controls,power,audio,desk,film,ends,Match,setSquads,
    get jeu(){return game},get etat(){return state},get decompte(){return count},
    vue(v){view=v;lens()},entrainer(i){training(i)},
    ouvrir(m,o={}){
      endPractice();audio.stop();audio.enable(false);desk.hide();ends.hide();finishAge=localVotes=0;facePainted=null;replay.hidden=true
      game=m;count=o.decompte??0
      if(count)spin(o.titre??'',o.sous??'',game.stadium);else reveal()
      previous='';mode('play');hud()
      if(!count)audio.start(game)
    }}`,f)
}}
const server=await createServer({root,cacheDir:cache,plugins:[greffon],logLevel:'error',
  server:{host:'127.0.0.1',port:0,open:false,hmr:false,fs:{allow:[root,realpathSync(join(depot,'node_modules'))]}}})
let browser
const contextes=new Map()
async function ouvrePage(prise){
  const f=FORMATS[prise.format]
  if(!f)throw Error('Format inconnu '+prise.format)
  let c=contextes.get(prise.format)
  if(!c){
    c=await browser.newContext({viewport:{width:f.width,height:f.height},deviceScaleFactor:1,hasTouch:!!f.tactile})
    await c.addInitScript(semence)
    contextes.set(prise.format,c)
  }
  const page=await c.newPage()
  const erreurs=[]
  page.on('pageerror',e=>erreurs.push(e.message.slice(0,240)))
  const url=server.resolvedUrls.local[0]+'?filmeEffets&graine='+prise.graine+'&nuit='+(prise.nuit?1:0)
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.__banc,null,{timeout:120000})
  await page.evaluate(async()=>{
    await document.fonts.ready
    try{window.__vfxModule=await import('/src/vfx/index.ts')}catch{window.__vfxModule=null}
  })
  if(erreurs.length)throw Error('Erreur au chargement : '+erreurs[0])
  const m=prise.moment
  await page.evaluate(atelier,{graine:prise.graine,stade:prise.stade,vue:VUES[prise.vue]})
  await page.evaluate(([src,p,d])=>window.__atelier.installe(src,p,d),[m.scene.toString(),{...m.params,...m.parStade?.[prise.stade],...prise.params},m.prelude??0])
  return {page,erreurs,cdp:await c.newCDPSession(page)}
}
async function prelude(page,m,sansScene=false){
  let reste=Math.round((m.prelude??0)*60)
  while(reste>0){const n=Math.min(reste,90);await page.evaluate(([n,s])=>window.__atelier.avance(n,s),[n,sansScene]);reste-=n}
}
const brut=async(buffer)=>sharp(buffer).removeAlpha().raw().toBuffer({resolveWithObject:true})
// Part des pixels modifiés par les effets, dans le disque du ballon et
// dans la boîte du porteur. a et b sont deux découpes du même rectangle.
function compare(a,b,info,zone,disque,boite){
  let dans=0,change=0,dansB=0,changeB=0
  const {width:w,height:h}=info
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*3,X=zone.x+x+.5,Y=zone.y+y+.5
    const diff=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>SEUIL
    if(Math.hypot(X-disque.x,Y-disque.y)<=disque.r){dans++;if(diff)change++}
    if(boite&&X>=boite.x0&&X<=boite.x1&&Y>=boite.y0&&Y<=boite.y1){dansB++;if(diff)changeB++}
  }
  return {ballon:dans?change/dans:0,porteur:dansB?changeB/dansB:null}
}
const stats=v=>v.length?{max:+Math.max(...v).toFixed(4),moyenne:+(v.reduce((s,x)=>s+x,0)/v.length).toFixed(4),mesures:v.length}:{max:0,moyenne:0,mesures:0}
// Deux passes en qualité contrainte : qualité 36 tant que le débit moyen
// tient sous la cible de 300 Ko par prise (900 Ko en 1920×1080).
function encode(dir,file,format,duree){
  const cible=(format==='1920x1080'?900e3:300e3)*Math.max(1,duree/6)
  const debit=Math.floor(cible*8/duree/1000*.93)
  const commun=['-y','-loglevel','error','-framerate',String(IPS),'-i',join(dir,'%04d.jpg'),'-an','-c:v','libvpx-vp9',
    '-row-mt','1','-threads','2','-b:v',debit+'k','-crf','36','-g','90','-pix_fmt','yuv420p','-passlogfile',join(dir,'passe')]
  execFileSync('ffmpeg',[...commun,'-pass','1','-deadline','good','-cpu-used','4','-f','null','-'])
  execFileSync('ffmpeg',[...commun,'-pass','2','-deadline','good','-cpu-used','2',file])
  return debit
}
// Instants clés d'une planche d'après les événements : préparation,
// impact, vol, arrivée. Indices d'images du film.
function instants(evts,total){
  const image=e=>evts.find(x=>x.e===e)?.image
  const impact=image('boost')??image('rush')??image('kick')??image('penalty')??Math.round(total*.25)
  const frappe=evts.find(x=>(x.e==='kick'||x.e==='pass')&&x.image>=impact)?.image??impact
  const fin=evts.find(x=>['goal','save','post','out','miss','tackle','combo'].includes(x.e)&&x.image>frappe+2)?.image??Math.min(total-1,frappe+36)
  const borne=i=>Math.max(0,Math.min(total-1,Math.round(i)))
  const but=image('goal')
  return [borne(impact-7),borne(frappe+2),borne((frappe+fin)/2),borne(but!==undefined?but+9:fin+3)]
}
async function planche(dir,indices,file,format){
  const f=FORMATS[format],h=270,w=Math.round(f.width*h/f.height)
  const vignettes=await Promise.all(indices.map(i=>sharp(join(dir,String(i).padStart(4,'0')+'.jpg')).resize(w,h).toBuffer()))
  mkdirSync(dirname(file),{recursive:true})
  await sharp({create:{width:w*4+6,height:h,channels:3,background:'#101820'}})
    .composite(vignettes.map((input,k)=>({input,left:k*(w+2),top:0}))).webp({quality:74}).toFile(file)
}

// Capture le voisinage du ballon avec puis sans effets, au même instant.
async function mesure(page,cdp,r,f){
  const d=r.ballon,q=r.porteur
  const x0=Math.max(0,Math.floor(Math.min(d.x-d.r,q?q.x0:1e9))-1),y0=Math.max(0,Math.floor(Math.min(d.y-d.r,q?q.y0:1e9))-1)
  const x1=Math.min(f.width,Math.ceil(Math.max(d.x+d.r,q?q.x1:-1e9))+1),y1=Math.min(f.height,Math.ceil(Math.max(d.y+d.r,q?q.y1:-1e9))+1)
  if(x1-x0<2||y1-y0<2||d.x<0||d.x>=f.width||d.y<0||d.y>=f.height)return null
  const zone={x:x0,y:y0,width:x1-x0,height:y1-y0,scale:1}
  const prendre=async()=>Buffer.from((await cdp.send('Page.captureScreenshot',{format:'png',clip:zone,optimizeForSpeed:true})).data,'base64')
  const avec=await prendre()
  await page.evaluate(()=>window.__atelier.sans(true))
  const sans=await prendre()
  await page.evaluate(()=>window.__atelier.sans(false))
  const A=await brut(avec),B=await brut(sans)
  if(A.info.width!==B.info.width||A.info.height!==B.info.height)return null
  return {...compare(A.data,B.data,A.info,zone,d,q),avec,sans}
}

// Images fixes d'un moment, sans film : --images 0.9,boost+0.1,goal+0.3.
// Un nombre est un instant du film en secondes, un nom d'événement
// (kick, pass, boost, rush, combo, trick, tackle, save, post, goal, out,
// end, penalty, miss) attend sa première occurrence, plus un décalage.
async function fige(prise){
  const m=prise.moment,f=FORMATS[prise.format]
  const vers=resolve(arg('vers',join(tmpdir(),'pg-effets-images',tag)))
  const voulus=arg('images').split(',').map(s=>{
    const [,evt,dt]=s.match(/^([a-z]+)?([+-]?[\d.]+)?$/)??[]
    if(evt===undefined&&dt===undefined)throw Error('Instant illisible : '+s)
    return {nom:s,evt,dt:Number(dt??0),image:evt?-1:Math.round(Number(dt)*IPS),fait:false}
  })
  const {page,erreurs,cdp}=await ouvrePage(prise)
  try{
    await prelude(page,m)
    const total=Math.round(m.duree*IPS)
    mkdirSync(vers,{recursive:true})
    for(let n=0;n<total&&voulus.some(v=>!v.fait);n++){
      const du=voulus.filter(v=>!v.fait&&v.image===n)
      const r=await page.evaluate(([k,rendu])=>rendu?window.__atelier.image(k):window.__atelier.saute(k),[SOUS_PAS,du.length>0])
      if(r.erreurs.length||erreurs.length)throw Error(r.erreurs[0]??erreurs[0])
      for(const e of r.evts)for(const v of voulus)if(v.evt===e.e&&v.image<0)v.image=Math.max(n+1,n+Math.round(v.dt*IPS))
      // Un événement sans décalage est pris sur l'image même où il survient.
      const maintenant=voulus.filter(v=>!v.fait&&v.evt&&v.image===n+1&&v.dt<=0&&r.evts.some(e=>e.e===v.evt))
      if(maintenant.length&&!du.length){
        Object.assign(r,await page.evaluate(()=>window.__atelier.image(0)))
        du.push(...maintenant)
      }
      for(const v of du){
        const file=join(vers,[m.nom,prise.palier,prise.dossier,v.nom.replace(/[^a-z0-9.+-]/g,'')].join('_')+'.png')
        writeFileSync(file,Buffer.from((await cdp.send('Page.captureScreenshot',{format:'png'})).data,'base64'))
        v.fait=true
        let c=''
        if(oui('couverture')&&r.jeu){
          const k=await mesure(page,cdp,r,f)
          if(k)c=' · couverture ballon '+k.ballon.toFixed(3)+(k.porteur===null?'':' porteur '+k.porteur.toFixed(3))
        }
        console.log(file+'  (image '+n+', '+(n/IPS).toFixed(2)+' s)'+c)
      }
    }
    for(const v of voulus)if(!v.fait)console.log('NON PRIS',m.nom,v.nom,v.evt&&v.image<0?'événement jamais vu':'hors durée')
  }finally{await page.close().catch(()=>{})}
}

async function tourne(prise){
  const m=prise.moment,file=fichier(prise,'.webm'),fiche=fichier(prise,'.json')
  if(existsSync(file)&&existsSync(fiche)&&statSync(file).size>2000&&!oui('force'))return 'present'
  const debut=Date.now()
  const {page,erreurs,cdp}=await ouvrePage(prise)
  const dir=mkdtempSync(join(cache,'prise-'))
  try{
    await prelude(page,m)
    const total=Math.round(m.duree*IPS),evts=[],ballon=[],porteur=[]
    const f=FORMATS[prise.format]
    let pire={v:-1},dernier=-99
    for(let n=0;n<total;n++){
      const r=await page.evaluate(k=>window.__atelier.image(k),SOUS_PAS)
      if(r.erreurs.length)throw Error(r.erreurs[0])
      if(erreurs.length)throw Error(erreurs[0])
      if(r.etat!=='play')throw Error('Le jeu a quitté le match (état '+r.etat+')')
      for(const e of r.evts)evts.push({e:e.e,image:n})
      if(r.evts.length)dernier=n
      const vue=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:90,optimizeForSpeed:true})
      writeFileSync(join(dir,String(n).padStart(4,'0')+'.jpg'),Buffer.from(vue.data,'base64'))
      // Une image sur trois, et chaque image dans le dixième de seconde qui suit un événement :
      // un impact ne dure que quelques images.
      if(oui('couverture')&&(n%3===0||n-dernier<=3)&&r.jeu){
        const c=await mesure(page,cdp,r,f)
        if(c){
          ballon.push(c.ballon)
          if(c.porteur!==null)porteur.push(c.porteur)
          if(c.ballon>pire.v)pire={v:c.ballon,image:n,avec:c.avec,sans:c.sans}
        }
      }
    }
    const bilan=await page.evaluate(()=>window.__atelier.bilan())
    const manque=m.attendu.filter(e=>!evts.some(x=>x.e===e))
    mkdirSync(dirname(file),{recursive:true})
    const debit=encode(dir,file,prise.format,m.duree)
    const donnees={nom:m.nom,famille:m.famille,palier:prise.palier,tag,stade:prise.stade,heure:prise.nuit?'nuit':'jour',vue:prise.vue,
      format:prise.format,graine:prise.graine,images:total,ips:IPS,duree:m.duree,prelude:m.prelude??0,
      evenements:evts,attendu:m.attendu,ok:!manque.length,manque:manque.length?manque:undefined,note:m.note,
      debitMax:debit,octets:statSync(file).size,vfx:bilan.vfx}
    if(oui('couverture')){
      donnees.couverture={seuil:SEUIL,ballon:stats(ballon),porteur:stats(porteur),imagePire:pire.v>0?pire.image:undefined}
      const preuve=join(sortie,tag,'couverture',prise.palier,prise.dossier,m.nom+'.webp')
      if(pire.v>=.2){
        // Preuve : le pire instant, avec puis sans effets, agrandi trois fois.
        const a=sharp(pire.avec),meta=await a.metadata()
        const w=meta.width*3,h=meta.height*3
        const [g,d]=await Promise.all([pire.avec,pire.sans].map(b=>sharp(b).resize(w,h,{kernel:'nearest'}).toBuffer()))
        mkdirSync(dirname(preuve),{recursive:true})
        await sharp({create:{width:w*2+4,height:h,channels:3,background:'#ff00aa'}}).composite([{input:g,left:0,top:0},{input:d,left:w+4,top:0}]).webp({quality:80}).toFile(preuve)
      }else if(existsSync(preuve))rmSync(preuve)
    }
    writeFileSync(fiche,JSON.stringify(donnees)+'\n')
    if(m.planche&&prise.palier==='A')await planche(dir,instants(evts,total),join(sortie,tag,'planches',m.nom+'.webp'),prise.format)
    const duree=((Date.now()-debut)/1000).toFixed(0)
    note((manque.length?'INCOMPLET ':'ok ')+relative(sortie,file),total+' images',Math.round(donnees.octets/1024)+' Ko',duree+' s',
      prise.stade+'/'+donnees.heure,[...new Set(evts.map(e=>e.e))].join(','),manque.length?'manque '+manque.join(','):'',
      donnees.couverture?'ballon max '+donnees.couverture.ballon.max:'')
    return manque.length?'incomplet':'ok'
  }finally{
    await page.close().catch(()=>{})
    if(!oui('garde'))rmSync(dir,{recursive:true,force:true})
    else console.log('images gardées',dir)
  }
}

// Essai sans image : chronologie des événements, pour régler une scène
// ou chercher une graine. --graines 1-30 fait varier params.graine.
async function essaie(prise){
  const [a,b]=(arg('graines','')||'').split('-').map(Number)
  const graines=a?Array.from({length:(b||a)-a+1},(_,i)=>a+i):[undefined]
  for(const g of graines){
    const {page,erreurs}=await ouvrePage({...prise,params:g===undefined?{}:{graine:g}})
    try{
      const m=prise.moment
      if(!arg('sonde'))await prelude(page,m,true)
      const base=0
      const sonde=arg('sonde')
      if(sonde){
        // Chronologie d'une expression du match, tous les quarts de seconde.
        for(let t=-(m.prelude??0);;t+=.25){
          console.log('  '+t.toFixed(2).padStart(6),await page.evaluate(s=>window.__atelier.sonde(s),sonde))
          if(t>=m.duree)break
          await page.evaluate(()=>window.__atelier.avance(15,true))
        }
      }else await page.evaluate(n=>window.__atelier.avance(n,true),Math.round(m.duree*60))
      const r=await page.evaluate(()=>{
        const g=window.__banc.jeu
        return {...window.__atelier.bilan(),phase:g.phase,score:g.score.join('-'),penos:g.penaltyScore.join('-'),erreurs:window.__atelier.b.erreurs}
      })
      const manque=m.attendu.filter(e=>!r.evenements.some(x=>x.e===e&&x.i>=base))
      console.log((manque.length?'MANQUE '+manque.join(',')+' ':'ok ').padEnd(8),m.nom.padEnd(22),prise.stade.padEnd(8),g===undefined?'':'graine '+g,
        r.evenements.map(x=>x.e+'@'+((x.i-base)/60).toFixed(2)).join(' '),r.phase,r.score,r.erreurs.concat(erreurs).join(' | '))
    }catch(e){console.log('ERREUR',prise.moment.nom,String(e.message).slice(0,300))}
    finally{await page.close().catch(()=>{})}
  }
}

// Éclatement de but dans chaque stade, de jour et de nuit : image fixe.
async function dixStades(){
  const m=moment('but-ordinaire')
  for(const stade of STADES)for(const nuit of [false,true]){
    const file=join(sortie,tag,'stades',stade+'-'+(nuit?'nuit':'jour')+'.webp')
    if(existsSync(file)&&!oui('force'))continue
    const prise={moment:m,palier:'stades',graine:1,stade,nuit,vue:'dessus',format:'960x540'}
    const {page,cdp}=await ouvrePage(prise)
    try{
      // Avancer pas à pas jusqu'au but, puis jusqu'au plein de l'éclatement.
      let but=-1
      for(let n=0;n<240&&but<0;n++){
        const r=await page.evaluate(()=>{window.__atelier.avance(1);const g=window.__banc.jeu;return g.events.includes('goal')})
        if(r)but=n
      }
      if(but<0)throw Error('Pas de but à '+stade)
      await page.evaluate(()=>window.__atelier.avance(16))
      await page.evaluate(()=>window.__atelier.image(1))
      const vue=await cdp.send('Page.captureScreenshot',{format:'png'})
      mkdirSync(dirname(file),{recursive:true})
      await sharp(Buffer.from(vue.data,'base64')).webp({quality:82}).toFile(file)
      note('ok',relative(sortie,file),Math.round(statSync(file).size/1024)+' Ko')
    }catch(e){note('ECHEC',relative(sortie,file),String(e.message).slice(0,200))}
    finally{await page.close().catch(()=>{})}
  }
}

function recapitule(){
  // Récapitulatif de couverture de toutes les fiches présentes pour ce tag.
  const lignes=[]
  const parcours=d=>{
    for(const f of readdirSync(d,{withFileTypes:true})){
      const p=join(d,f.name)
      if(f.isDirectory())parcours(p)
      else if(f.name.endsWith('.json')&&f.name!=='couverture.json'){
        const j=JSON.parse(readFileSync(p,'utf8'))
        if(j.couverture)lignes.push({clip:relative(join(sortie,tag),p).replace(/\.json$/,''),stade:j.stade,heure:j.heure,vue:j.vue,format:j.format,
          ballonMax:j.couverture.ballon.max,ballonMoyenne:j.couverture.ballon.moyenne,mesures:j.couverture.ballon.mesures,
          porteurMax:j.couverture.porteur.max,porteurMoyenne:j.couverture.porteur.moyenne,imagePire:j.couverture.imagePire})
      }
    }
  }
  for(const p of ['A','B','C'])if(existsSync(join(sortie,tag,p)))parcours(join(sortie,tag,p))
  if(!lignes.length)return
  lignes.sort((a,b)=>b.ballonMax-a.ballonMax||a.clip.localeCompare(b.clip))
  writeFileSync(join(sortie,tag,'couverture.json'),JSON.stringify({tag,seuil:SEUIL,
    methode:'Une image sur trois pendant le jeu. Part des pixels du disque du ballon, puis de la boîte tête-pieds du porteur, dont une composante RVB change de plus du seuil entre la capture normale et la capture sans #effects, #goalFlash, #teamAction, #rush ni lignes 3D.',
    clips:lignes},null,1)+'\n')
  console.log('couverture.json',lignes.length,'clips')
}

try{
  await server.listen()
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,
    args:['--enable-unsafe-swiftshader','--enable-webgl','--no-first-run','--disable-background-networking','--disable-sync','--disable-component-update','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  const bilan={ok:0,incomplet:0,present:0,echec:0}
  for(const palier of paliers){
    if(palier==='stades'){if(!oui('essai')&&!arg('images'))await dixStades();continue}
    for(const prise of plan(palier).filter(p=>garde(p.moment))){
      if(arg('stade'))prise.stade=arg('stade')
      if(oui('essai')){await essaie(prise);continue}
      if(arg('images')){
        try{await fige(prise)}catch(e){console.log('ECHEC',prise.moment.nom,String(e.message).slice(0,300))}
        continue
      }
      try{bilan[await tourne(prise)]++}
      catch(e){
        bilan.echec++
        note('ECHEC',prise.palier+'/'+prise.dossier+'/'+prise.moment.nom,String(e.message).slice(0,300))
      }
    }
  }
  if(!oui('essai')&&!arg('images')){
    recapitule()
    note('bilan',tag,paliers.join('+'),JSON.stringify(bilan))
  }
}finally{
  await browser?.close();await server.close()
  if(!oui('garde'))rmSync(cache,{recursive:true,force:true})
}
