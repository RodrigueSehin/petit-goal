// Studio isolé. Lancer à la racine du jeu, hors du serveur habituel.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import sharp from 'sharp'
import {join,dirname,resolve} from 'node:path'
import {readFileSync,mkdirSync,existsSync,writeFileSync,realpathSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {plateau} from './tournage/plateau.mjs'
const root=resolve('brand/video'), plan=JSON.parse(readFileSync(join(root,'plans.json')))
const [format='16x9',selection='all',kind='final']=process.argv.slice(2)
if(!['16x9','9x16'].includes(format))throw Error('Format')
const tall=format==='9x16',proof=kind==='essai',cacheDir=mkdtempSync(join(tmpdir(),'pg-studio-'))
const compare=kind==='controle'
const output=compare?join(cacheDir,'controle'):join(root,'rushes',format,proof?'essais':'')
let folder,limit
const dest=n=>join(folder,String(n+1).padStart(4,'0')+'.png')
const secret='/capture/'+randomUUID()+'/'
const greffon={name:'tournage',enforce:'pre',
 configureServer(vite){
   vite.middlewares.use((req,res,next)=>{
    if(!req.url.startsWith(secret)||req.method!=='POST')return next()
    const n=Number(req.url.slice(secret.length))
    if(!Number.isInteger(n)||n<0||n>=limit){res.writeHead(400);return res.end()}
    const chunks=[]
    req.on('data',b=>chunks.push(b))
    req.on('end',()=>{writeFileSync(dest(n),Buffer.concat(chunks));res.end('ok')})
   })
 },
 transform(src,id){
  if(id.endsWith('/src/duoLink.ts'))return src.replace("iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]","iceServers:[],iceTransportPolicy:'relay'")
  // La matière et le dessin restent ceux du jeu. On échantillonne plus finement
  // le ballon là où la focale le fait apparaître en très gros plan.
  if(id.endsWith('/src/pitch.ts'))return src
    .replace(/function ballPaint\(\)\{[\s\S]*?\n\}/,fn=>fn+'\n'+fn.replace('ballPaint','ballDetail').replaceAll('512','4096').replaceAll('256','2048'))
    .replace("mat('#ffffff',ballPaint())","mat('#ffffff',location.search.includes('detailBallon')?ballDetail():ballPaint())")
  // Les particules du tacle doivent garder le même arrondi lors d’une reprise.
  if(id.endsWith('/src/effects.ts'))return src
    .replace("getContext('2d')","getContext('2d',location.search.includes('poussiere')?{willReadFrequently:true}:undefined)")
    .replace('dpr=Math.min(devicePixelRatio,1.5)','dpr=devicePixelRatio')
  if(id.endsWith('/src/scene.ts'))return src.replace('preserveDrawingBuffer:false',"preserveDrawingBuffer:location.search.includes('tournage')")
    .replace('app.graphicsDevice.maxPixelRatio=scale','app.graphicsDevice.maxPixelRatio=devicePixelRatio')
    .replace('shadowResolution:mobile?1024:2048','shadowResolution:4096')
    .replace('app.start()', "app.start();if(location.search.includes('tournage'))cancelAnimationFrame(app.frameRequestId)")
    .replace('visible=signal||!goal&&','visible=signal||(!goal||lensTime<.7)&&')
    .replace('stroke(m,cam.camera!', 'window.shotCamera?.();stroke(m,cam.camera!')
    .replace('return {app,frame,playerAt','return {cam,rigs,ball,ring,shadows,partnerRing,pc,clockAt:(t)=>{clock=t},app,frame,playerAt')
  if(id.endsWith('/src/main.ts'))return src
    .replace('let mobileTime=0',`if(params.has('tournage')){
      scene.app.autoRender=false
      window.plateau={scene,Match,Charge,controls,setSquads,hud,duo,mode,nav,training,get game(){return game},
      match(seed){play.click();count=0;reveal();previous='';game=new Match({stadium:'biyem',control:'team',rule:'timed',difficulty:1,seed});hud()}}
    }
    let mobileTime=0`)
    .replace('controls.read(game,performance.now(),duo.secondSeat)','controls.read(game,window.studioMs??performance.now(),duo.secondSeat)')
    .replace('menuTime>=1/24','menuTime>=1/60-.00001')
 }}
const server=await createServer({cacheDir,plugins:[greffon],server:{host:'127.0.0.1',port:0,hmr:false,fs:{allow:[process.cwd(),realpathSync('node_modules')]}},logLevel:'error'})
let browser,url
async function open(shot,portrait=tall){
 const dpr=proof?1:portrait?4:2
 const page=await browser.newPage({locale:'fr-CM',viewport:portrait?{width:360,height:640}:{width:1280,height:720},deviceScaleFactor:dpr,isMobile:portrait,hasTouch:portrait,serviceWorkers:'block'})
 page.on('pageerror',e=>console.log('Page',String(e).slice(0,220)))
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,210))})
 await page.addInitScript(seed=>{
  let x=seed
  Math.random=()=>((x=Math.imul(1664525,x)+1013904223>>>0)/4294967296)
  localStorage.setItem('pg.camera','1')
 },shot.seed)
 const origin=new URL(url).origin
 await page.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===origin||['data:','blob:'].includes(u.protocol)?r.continue():r.abort()})
 await page.goto(url+'?tournage'+(shot.id==='peno'?'&penos=1':shot.id==='cour'?'&atelierCombo=9':shot.id==='tacle'?'&poussiere':['filet','volee'].includes(shot.id)?'&detailBallon':''),{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.plateau&&!document.body.classList.contains('boot'),null,{timeout:45000})
 await page.evaluate(async()=>{await document.fonts.ready;document.documentElement.style.cursor='none';document.getElementById('loader').style.setProperty('display','none','important');for(const t of document.getAnimations())if(t.playState==='running'&&isFinite(t.effect.getTiming().iterations))t.finish()})
 return page
}
async function wifi(shot){
 const mac=await open(shot,false),phone=await open(shot,true)
 let room
 for(const page of [mac,phone]){
   await page.route('**/api/duo',r=>{
    const {action,club,mode}=r.request().postDataJSON()
    if(action==='create'){room={club,mode,code:'PG73LN'};return r.fulfill({status:201,json:{code:room.code,key:'local'}})}
    return r.fulfill({json:action==='list'?{rooms:room?[room]:[]}:{}})
   })
   await page.evaluate(()=>{plateau.scene.app.render();for(const id of ['duo','duoWifi'])document.getElementById(id).click()})
 }
 await mac.evaluate(()=>document.getElementById('duoOffer').click())
 await mac.waitForSelector('#duoInvite:visible',{timeout:6000})
 await phone.evaluate(()=>document.getElementById('duoJoin').click())
 await phone.waitForSelector('#duoRooms button:visible',{timeout:6000})
 await phone.waitForTimeout(400)
 const [desktop,mobile]=await Promise.all([mac,phone].map(p=>p.screenshot()))
 await mac.close();await phone.close()
 const w=tall?1440:2560,h=tall?2560:1440
 const parts=await Promise.all([desktop,mobile].map(async(b,i)=>{
   // Recadrer les fonds du site en conservant les deux dialogues entiers.
   const im=sharp(b),{width,height}=await im.metadata()
   const side=i?width:Math.floor(height*1.03)
   const cropped=im.extract({left:Math.floor((width-side)/2),top:i?Math.floor(height*.176):0,width:side,height:i?Math.floor(height*.65):height})
   const {data,info}=await cropped.resize({height:tall?824:1080}).png().toBuffer({resolveWithObject:true})
   return {input:data,left:Math.round((tall?w/2:i?1870:690)-info.width/2),top:tall?i?1196:344:Math.round((h-info.height)/2)}
 }))
 await sharp({create:{width:w,height:h,channels:3,background:'#052e38'}}).composite(parts).png().toFile(dest(0))
 // Le mouvement de ces deux écrans est fait à la table de montage.
 const {copyFileSync}=await import('node:fs')
 for(let n=1;n<limit;n++)if(!proof||n%12===0||n===limit-1)copyFileSync(dest(0),dest(n))
}
// La Santé → Petit Poto → La Santé, puis le dialogue à deux et l’entraînement.
const menu={0:['ArrowUp','ArrowUp'],22:['ArrowRight'],43:['ArrowLeft'],65:Array(4).fill('ArrowUp'),70:['Enter','ArrowRight','ArrowRight','ArrowRight','Enter'],96:['Escape'],98:['ArrowUp','ArrowUp','ArrowUp']}
async function film(shot){
 const page=await open(shot)
 try{
  await page.evaluate(plateau,{shot,secret,portrait:tall})
  for(let n=0;n<limit;n++){
   if(shot.id==='menu'&&n===98)await page.waitForSelector('#duoDesk',{state:'hidden',timeout:3000})
   if(shot.id==='menu')for(const key of menu[n]??[])await page.keyboard.press(key)
   const keep=(!proof||n%Math.max(1,Math.floor(limit/8))===0||n===limit-1)
   const summary=await page.evaluate(([n,keep])=>window.nextImage(n,keep),[n,keep])
   if(shot.hud&&keep)await page.screenshot({path:dest(n),scale:'device',caret:'hide',timeout:15000})
   if(summary)console.log(shot.id,JSON.stringify(summary))
  }
  await page.evaluate(()=>window.flushPNG())
 }finally{await page.close()}
}
async function board(shot){
 const small=tall?[171,304]:[320,180],cs=tall?5:3,rows=tall?2:3
 const frames=Array.from({length:limit},(_,i)=>i).filter(i=>existsSync(dest(i)))
 if(!frames.length)throw Error('Prise absente '+shot.id)
 const pics=[]
 for(let i=0;i<cs*rows;i++){
   const index=frames[Math.round(i*(frames.length-1)/(cs*rows-1))]
   pics.push({input:await sharp(dest(index)).resize(...small).png().toBuffer(),left:(i%cs)*small[0],top:Math.floor(i/cs)*small[1]})
 }
 const dir=proof?join(output,'planches'):join(root,'planches',format)
 mkdirSync(dir,{recursive:true})
 await sharp({create:{width:cs*small[0],height:rows*small[1],channels:3,background:'#052e38'}}).composite(pics).jpeg({quality:90}).toFile(join(dir,shot.id+'.jpg'))
}
try{
 await server.listen();url=server.resolvedUrls.local[0]
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--use-angle=metal','--enable-webgl','--enable-unsafe-swiftshader','--no-first-run','--disable-background-timer-throttling']})
 for(const s of plan.shots){
   if(s.source!=='jeu'||selection!=='all'&&!selection.split(',').includes(s.id))continue
   limit=s.frames;folder=join(output,s.id);mkdirSync(folder,{recursive:true})
   const start=Date.now()
   if(kind!=='planche'&&(!process.env.REPRISE||!existsSync(dest(limit-1))))await (s.id==='wifi'?wifi(s):film(s))
   if(!proof)for(let i=0;i<limit;i++)if(!existsSync(dest(i)))throw Error(s.id+' image absente '+i)
   if(compare){
     const source=join(root,'rushes',format,s.id)
     for(let i=0;i<limit;i++){
       const expected=join(source,String(i+1).padStart(4,'0')+'.png')
       if(!readFileSync(expected).equals(readFileSync(dest(i)))){
         const [a,b]=await Promise.all([expected,dest(i)].map(file=>sharp(file).removeAlpha().raw().toBuffer()))
         let count=0,max=0
         for(let j=0;j<a.length;j++)if(a[j]!==b[j]){count++;max=Math.max(max,Math.abs(a[j]-b[j]))}
         if(count)console.log('Écart',s.id,i+1,count,max)
         if(count)process.exitCode=1
       }
     }
     console.log('Comparaison',format,s.id,limit)
   }else await board(s)
   console.log(format,s.id,limit,Math.round((Date.now()-start)/100)/10+' s')
 }
}finally{await browser?.close();await server.close();rmSync(cacheDir,{recursive:true,force:true})}
