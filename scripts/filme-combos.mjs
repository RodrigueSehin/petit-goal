// À lancer depuis la racine avec Chromium Playwright, Node 22 et FFmpeg.
// Le module de tournage reste côté serveur Vite. Aucun point d’entrée en production.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,realpathSync,existsSync,rmSync,renameSync,statSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'

const out='docs/renders/combos/apres'
const temp=mkdtempSync(join(tmpdir(),'pg-combos-'))
const focus=process.argv.slice(2).filter(arg=>arg!=='--encoder')
const transcode=process.argv.includes('--encoder')
const names=['jauge','une-deux','directe','profondeur','talonnade',
  'triangle','bras-de-fer','express','crete','maree','correspondance','escada','patio','vesuvio','underpass','neon',
  'yvan','brice','thierry','armel','cedric','ziad','caue','mati','nino','finn','haru']
const jobs=names.slice(1).map((name,i)=>({name:(i<4?'petits':i<15?'equipes':'gardiens')+'/'+name,step:i+8,device:'clavier',lesson:false}))
for(const device of ['clavier','manette','tactile'])for(const [step,kind] of [[7,'jauge'],[9,'directe'],[12,'equipe'],[26,'gardien']]){
  jobs.push({name:'lecons/'+device+'/'+kind,step,device,lesson:true})
}
const plugin={name:'cour-mado',enforce:'pre',transform(src,id){
  if(id.endsWith('/scene.ts'))return src.replace('preserveDrawingBuffer:false','preserveDrawingBuffer:true')
  if(id.endsWith('/main.ts')){
    const hook='duo.afterLoad()'
    if(!src.includes(hook))throw Error('Point de départ du jeu introuvable')
    return src.replace(hook,hook+`
    if(location.search.includes('filmeCombos')){
      scene.app.autoRender=false
      window.tournage={scene,controls,power,hud,
        charge:(i,d)=>{
          touch=d==='tactile';forcedTouch=touch
          controls.clear();controls.read();tactile()
          training(i)
          document.body.classList.remove('boot')
          return practice
        }}
      return
    }`)
  }
}}
const server=await createServer({cacheDir:temp,server:{host:'127.0.0.1',port:0,hmr:false,
  fs:{allow:[process.cwd(),realpathSync('node_modules')]}},plugins:[plugin],logLevel:'error'})

// Le temps de la simulation ne dépend jamais du débit du navigateur.
// Une leçon montre la démo, le tour passif et les trois tours actifs.
function capture({step,device,lesson,rate,index}){
  const a=window.tournage,{controls,scene,power}=a
  if(!index){
    a.pad={id:'Xbox',index:0,connected:true,mapping:'standard',buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]}
    navigator.getGamepads=()=>device==='manette'?[a.pad]:[]
    Object.assign(a,{p:a.charge(step,device),f:0,stages:[],seen:new Set(),finish:0,serial:0})
    if(!lesson)a.p.elapsed=2.52
  }
  const p=a.p,g=p.match,k=p.kind
  const press=(key,b,button,on)=>{
    if(device==='clavier')window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:key,cancelable:true}))
    else if(device==='manette')a.pad.buttons[b]={pressed:on,value:+on}
    else {
      const t=document.querySelector('[data-action="'+button+'"]')
      const box=t.getBoundingClientRect()
      t.dispatchEvent(new PointerEvent(on?'pointerdown':'pointerup',{pointerId:1,button:0,bubbles:true,cancelable:true,
        clientX:box.x+box.width/2,clientY:box.y+box.height/2}))
    }
  }
  for(let j=0;j<60/rate;j++){
    if(a.stages.at(-1)!==p.stage){a.stages.push(p.stage);a.f=0}
    const play=lesson&&(p.stage==='passive'||p.stage==='active')
    if(play&&!p.elapsed&&a.f>35)a.f=0
    const f=a.f++
    if(play&&!p.result){
      const active=(at,frames,callback)=>{if(f===at||f===at+frames)callback(f===at)}
      if(k==='team')active(18,5,on=>{
        if(device==='manette')a.pad.buttons[4]={pressed:on,value:+on}
        press('KeyO',5,'team',on)
      })
      else if(k==='keeper')active(18,42,on=>press('KeyK',1,'shoot',on))
      else {
        active(18,3,on=>press('KeyJ',0,'pass',on))
        if(k==='direct')active(33,3,on=>press('KeyK',1,'shoot',on))
      }
    }
    const input=controls.read(g,a.serial++*1000/60)
    const dt=(g.rush ? .6 : 1)/60
    p.update(dt,input,power)
    for(const e of g.events)a.seen.add(e)
    p.observe(dt)
    if(p.won||!lesson&&p.stage==='passive')a.finish++
  }
  const target=g.passPreview(0,0,false)
  a.hud(target)
  scene.frame(g,(g.rush ? .6 : 1)/rate,{view:1,quiet:false,partner:target,charge:power.value,lesson:p.step})
  scene.app.autoRender=false;scene.app.renderNextFrame=false;scene.app.render()
  return {device:p.device,done:a.finish>(lesson?47:0),seen:[...a.seen],stages:a.stages,hits:p.hits,stage:p.stage,task:document.getElementById('task').textContent}
}
// Deuxième passe à débit plafonné. Les prises longues privilégient le texte du cours.
function encode(file,job){
  const dir=mkdtempSync(join(temp,'webm-'))
  const output=join(dir,'film.webm')
  const bitrate=job.lesson?'650k':'960k'
  execFileSync('ffmpeg',['-y','-loglevel','error','-i',file,'-an','-c:v','libvpx-vp9',
    '-deadline','realtime','-cpu-used','5','-threads','3','-b:v',bitrate,'-maxrate',bitrate,
    '-minrate',bitrate,'-bufsize','600k','-pix_fmt','yuv420p',output])
  renameSync(output,file)
  rmSync(dir,{recursive:true})
}
async function record(browser,queue){
  const page=await browser.newPage({locale:'fr-CM',viewport:{width:896,height:504},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e);console.error(e.message.slice(0,200))})
  await page.goto(server.resolvedUrls.local[0]+'?filmeCombos',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.tournage,null,{timeout:90000})
  await page.evaluate(()=>document.fonts.ready)
  for(const job of queue){
    const file=join(out,job.name+'.webm')
    if(process.env.PG_RESUME&&existsSync(file)&&statSync(file).size>2000)continue
    mkdirSync(dirname(file),{recursive:true})
    const dir=mkdtempSync(join(temp,'prise-'))
    const rate=job.lesson?10:20
    if(job.device==='tactile'&&page.viewportSize().width!==844){
      await page.setViewportSize({width:844,height:390})
      await page.waitForTimeout(210)
    }
    let r,n=0
    for(;n<rate*(job.lesson?25:5);){
      r=await page.evaluate(capture,{...job,rate,index:n})
      if(errors.length)throw errors[0]
      if(!job.lesson&&r.done)break
      await page.screenshot({path:join(dir,n++ + '.jpg'),type:'jpeg',quality:86,timeout:12000})
      if(r.done)break
    }
    const device={clavier:'keyboard',tactile:'touch',manette:'xbox'}[job.device]
    if(job.lesson){
      const shown=await page.locator('#practice').isVisible()
      if(!shown||!r.task.includes('Leçon validée'))throw Error('Validation invisible '+job.name)
    }
    if(!r.done||r.device!==device||(job.lesson&&r.hits!==3)||(!job.lesson&&!r.seen.includes(job.step>=23?'boost':'combo'))){
      throw Error(job.name+' · '+JSON.stringify(r))
    }
    execFileSync('ffmpeg',['-y','-loglevel','error','-framerate',String(rate),'-i',join(dir,'%d.jpg'),'-an',
      '-c:v','libvpx-vp9','-deadline','realtime','-cpu-used','6','-threads','3','-b:v','0','-crf',job.lesson?'34':'32',
      '-pix_fmt','yuv420p',file])
    encode(file,job)
    console.log(file,n,'images',Math.round(statSync(file).size/1024),'Ko',r.seen.join(','))
    rmSync(dir,{recursive:true})
  }
  await page.close()
}
let browser
try{
  const queue=jobs.filter(j=>!focus.length||focus.some(x=>j.name.startsWith(x)))
  if(!queue.length)throw Error('Aucune prise choisie')
  if(transcode){
    for(const job of queue)encode(join(out,job.name+'.webm'),job)
  }else{
    await server.listen()
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:[
    '--use-angle=metal','--enable-webgl','--enable-unsafe-swiftshader','--no-first-run',
    '--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
    const count=Math.max(1,Math.min(queue.length,Number(process.env.PG_CAMERAS)||3))
    await Promise.all(Array.from({length:count},(_,i)=>record(browser,queue.filter((_,j)=>j%count===i))))
  }
  const total=queue.reduce((sum,j)=>sum+statSync(join(out,j.name+'.webm')).size,0)
  console.log(queue.length,'prises',Math.round(total/1024),'Ko')
  if(total>35000000)throw Error('Les vidéos dépassent 35 Mo')
}finally{
  await browser?.close();await server.close();rmSync(temp,{recursive:true,force:true})
}
