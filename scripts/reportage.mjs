// Hors production. Le studio se greffe au serveur local Vite le temps d'un tournage.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,existsSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {realpathSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import sharp from 'sharp'
const [tag='apres',jobs='buts,rue,penalty,defense,sorties,buts-marques,menu',selection='biyem,douala,dschang,kribi,paris,rio,naples,buenos,london,tokyo,chezln']=process.argv.slice(2)
const cities=selection.split(','),has=k=>jobs.split(',').includes(k)
const cache=mkdtempSync(join(tmpdir(),'pg9-'))
const plugin={name:'plateau-local',enforce:'pre',transform(src,id){
  if(id.endsWith('/scene.ts'))return src.replace('preserveDrawingBuffer:false','preserveDrawingBuffer:true').replace('return {app,frame,','return {setTime:t=>{clock=t},cam,rigs,shadows,ball,ring,app,frame,')
  if(id.endsWith('/main.ts'))return src.replace('duo.afterLoad()',`duo.afterLoad()
  if(location.search.includes("plateau9")){
    scene.app.autoRender=false
    window.pg={scene,controls,Match,desk,panel,showGuide,mode,go:(m)=>{game=m;mode('play');count=0;document.body.classList.remove('boot')}}
    return
  }`)
}}
const server=await createServer({cacheDir:cache,server:{host:'127.0.0.1',port:0,hmr:false,fs:{allow:[process.cwd(),realpathSync('node_modules')]}},plugins:[plugin],logLevel:'error'})
let browser,page
function path(folder,file){const p=join('docs/renders',folder,tag,file);mkdirSync(dirname(p),{recursive:true});return p}
const write=(file,b64)=>writeFileSync(file,Buffer.from(b64.split(',')[1],'base64'))
// Les prises sont indépendantes de la fréquence d'affichage.
function draw({city,kind,n,i,rate,angle,view,device}){
 const a=window.pg,s=a.scene,{cam,app}=s
 const trick=['cut','step','spin','bridge','fake'].includes(kind)
 const neutral={x:0,z:0,shoot:false,pass:false,swap:false,sprint:false}
 if(!i){
  const m=a.m=new a.Match({difficulty:1,control:'team',rule:'timed',seed:1017+n*151231,stadium:city})
  m.series.intro=false;a.chosen=false
  if(kind==='penalty'||angle==='penalty')m.penalty(kind==='penalty'?1:0)
  if(kind==='buts-marques'){m.owner=n%2;m.goal(0)}
  if(trick){
    Object.assign(m.players[3],{x:.96,z:0,think:1})
    m.update(1/120,{...neutral,gesture:kind})
  }
  if(kind==='defense'&&device){
    a.go(m);a.controls.clear();document.body.classList.toggle('touch',device==='touch')
    a.pad={id:'Xbox',mapping:'standard',index:0,buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]}
    navigator.getGamepads=()=>device==='pad'?[a.pad]:[]
    a.controls.read(m)
  }
  if(kind==='defense'){
    m.kickoffPending=false;m.owner=3;m.active=n%3
    Object.assign(m.players[3],{x:1.4+n*.51,z:n-5,fx:-1,fz:0})
    Object.assign(m.ball,{x:m.players[3].x-.4,z:n-5})
  }
  if(kind==='proches'||kind==='loin'){
    const x=-6+n*1.2,edge=n%2?1:-1
    Object.assign(m.players[0],{x,z:edge*11.1})
    Object.assign(m.ball,{x,z:edge*(kind==='proches'?12.18:16.48),y:.18,vx:0,vz:edge*(kind==='proches'?1.4:12),vy:0})
    m.out('throw',0,true)
  }
  if(kind==='buts'&&!angle?.includes('penalty')){
   m.active=m.owner=0;Object.assign(m.players[0],{x:13,z:1.2});Object.assign(m.ball,{x:13.5,z:1.2})
  }
  if(kind==='menu')a.go(m)
  if(kind==='reticule'){
    a.go(m);m.penalty(0);a.desk.prepare(m,0,'keyboard',false)
    for(let u=0;u<305;u++)m.update(1/120)
    a.desk.prepare(m,0,'keyboard',false)
    a.desk.read(m,0,{...neutral,x:1,z:-1,shootHeld:true,shoot:true},.19)
    a.desk.draw(m)
  }
 }
 const m=a.m
 if(i&&!['rue','buts','buts-marques'].includes(kind))for(let j=0;j<120/rate;j++){
  const t=m.spot
  let input=neutral
  if(t&&!a.chosen&&t.strike>0&&t.tick>=t.strike-10){
    const {u,v}=t.shot
    input={...neutral,dive:{u:Math.abs(u)<1/3?0:Math.sign(u),v:v>=.5?1:-1,tick:t.tick}}
    a.chosen=true
  }
  if(kind==='defense'&&i===4&&!j){
    if(!device)input={...neutral,swap:true}
    else{
      const hit=down=>{
        if(device==='pad')a.pad.buttons[4]={pressed:down,value:+down}
        if(device==='keyboard')window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:'KeyL'}))
        if(device==='touch')document.querySelector('[data-action="swap"]').dispatchEvent(new PointerEvent(down?'pointerdown':'pointerup',{pointerId:1,button:0,bubbles:true}))
      }
      hit(true);input=a.controls.read(m);hit(false)
      if(!input.swap)throw Error('Appui absent '+device)
    }
  }
  m.update(1/120,input)
 }
 if(kind==='desserte'||kind==='rue')s.setTime?.(i/rate-1/rate)
 const opts={view,quiet:false,guardView:m.spot?.team===1,approach:m.spot?.strike>0?Math.max(0,1-(m.spot.strike-m.spot.tick)/72):0,...(kind==='buts-marques'?{preview:i/rate,previewVariant:n%5}:{})}
 s.frame(m,1/rate,opts)
 function point(x,y,z,u,v,w,fov){cam.camera.fov=fov;cam.setPosition(x,y,z);cam.lookAt(u,v,w)}
 if(angle==='derriere')point(30,4.3,3,20,1,0,49)
 if(angle==='profil')point(21,3,10,22.7,1.15,0,51)
 if(trick)point(.8,1.86,4.6,.45,.72,0,42)
 if(kind==='desserte'||kind==='rue'){
   a.t0??=performance.now()
   if(kind==='desserte')point(0,3.9,7,0,1.65,22,43)
 }
 if(kind==='rue')point(0,4,6,0,2,-19,39)
 app.autoRender=false;app.renderNextFrame=false;app.render()
 const c=app.graphicsDevice.canvas
 if(kind==='menu')return
 if(angle)return c.toDataURL('image/webp',.88)
 const dst=a.bitmap??=document.createElement('canvas')
 dst.width=c.width;dst.height=c.height
 const ctx=dst.getContext('2d');ctx.drawImage(c,0,0)
 const marks=document.querySelector('#effects')
 if(marks?.width)ctx.drawImage(marks,0,0,dst.width,dst.height)
 return dst.toDataURL('image/jpeg',.85)
}
const resize=async(width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(170)}
async function film(city,kind,episodes,duration,rate,folder=kind,opts={}){
 const name=path(folder,kind+'.webm')
 if(existsSync(name)&&process.env.PG_RESUME)return
 const dir=mkdtempSync(join(cache,'film-'))
 let k=0
 for(let n=0;n<episodes;n++)for(let i=0;i<duration*rate;i++){
  const data=await page.evaluate(draw,{city,kind,n,i,rate,view:0,...opts})
  const dest=join(dir,k+++'.jpg')
  if(opts.device)await page.screenshot({path:dest,quality:87})
  else write(dest,data)
 }
 execFileSync('ffmpeg',['-loglevel','error','-y','-framerate',String(rate),'-i',join(dir,'%d.jpg'),'-c:v','libvpx-vp9','-threads','3','-deadline','realtime','-cpu-used','6','-b:v','0','-crf','34','-pix_fmt','yuv420p',name])
 console.log(name,k);rmSync(dir,{recursive:true})
}
try{
 await server.listen()
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--use-angle=metal','--enable-unsafe-swiftshader','--enable-webgl','--no-first-run']})
 page=await browser.newPage({locale:'fr-CM',viewport:{width:1280,height:720}})
 page.on('pageerror',e=>console.error(e.message.slice(0,160)))
 await page.goto(server.resolvedUrls.local[0]+'?plateau9',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.pg?.scene?.cam,null,{timeout:90000})
 await page.evaluate(()=>document.fonts.ready)
 if(has('pause')||has('camera')){
   const snap=async(file)=>{
     await page.waitForTimeout(285)
     await sharp(await page.screenshot()).webp({quality:91}).toFile(file)
   }
   if(has('camera'))for(const [width,height] of [[1280,800],[390,844],[844,390]]){
     await resize(width,height)
     for(const kind of ['geste','touche','ramasseur','degagement']){
       await page.evaluate(({kind,width})=>{
        const a=window.pg,{scene:s}=a
        const m=new a.Match({rule:'timed',control:'team',difficulty:1,seed:46464,stadium:'biyem'})
        m.series.intro=false;a.go(m)
        document.body.classList.toggle('touch',width<900)
        if(kind==='geste'){
          Object.assign(m.players[3],{x:.96,z:0,think:1})
          m.update(1/120,{x:0,z:0,gesture:'spin'})
        }else m.startRetrievalForTesting(kind==='degagement'?'goalKick':'throw',-1)
        const frames=kind==='geste'?26:kind==='ramasseur'?Math.floor(m.retrieval.duration*60):Math.ceil(m.retrieval.duration*120)+18
        for(let i=0;i<frames;i++)m.update(1/120)
        for(let i=0;i<22;i++)s.frame(m,1/60,{view:1,quiet:false})
        s.app.render()
       },{kind,width})
       await snap(path('camera',kind+'-'+width+'.webp'))
     }
   }
   if(has('pause'))for(const [width,height] of [[1280,800],[390,844],[844,390],[375,667],[768,1024],[1920,1080]]){
     await resize(width,height)
     for(const [city,rule] of [['biyem','timed'],['biyem','mini'],...([1280,390,844].includes(width)?[['tokyo','timed'],['kribi','timed']]:[])]){
       const prefix=city+(rule==='mini'?'-mini':'')+'-'+width
       await page.evaluate(({city,rule,width})=>{
         const a=window.pg,s=a.scene
         const m=new a.Match({rule,control:'team',difficulty:1,seed:7542,stadium:city})
         m.series.intro=false;a.go(m)
         for(let i=0;i<96;i++)m.update(1/120,{x:1,z:.23,sprint:true})
         for(let i=0;i<21;i++)s.frame(m,1/60,{view:1,quiet:false})
         s.app.render()
         a.panel('pause');s.app.render()
         const count=document.querySelectorAll('[data-pause-player]').length
         if(count!==(rule==='mini'?6:8))throw Error('Effectif incomplet '+count)
       },{city,rule,width})
       await snap(path('pause',prefix+'.webp'))
       if(width===844){
         await page.evaluate(()=>{const el=document.getElementById('matchPlayers');el.scrollTop=el.scrollHeight})
         await snap(path('pause',prefix+'-suite.webp'))
       }
       if(width<=390){
         await page.locator('#tabPlayers').click()
         await snap(path('pause',prefix+'-joueurs.webp'))
       }
     }
     console.log('Pause',width)
   }
 }
 // Le format de référence reste identique lorsqu’on enchaîne les séries.
 if(has('buts'))await resize(1280,720)
 if(has('buts'))for(const city of cities){
   for(const angle of ['derriere','profil','jeu','penalty']){
     write(path('buts/'+city,angle+'.webp'),await page.evaluate(draw,{kind:'buts',angle,n:0,i:0,city,rate:60,view:0}))
   }
   console.log(city)
 }
 await resize(640,360)
 if(has('gestes'))for(const k of ['cut','step','spin','bridge','fake'])await film('biyem',k,1,1.5,24,'gestes')
 if(has('appuis')){
   for(const device of ['keyboard','pad','touch']){
     await resize(device==='touch'?844:1024,device==='touch'?390:576)
     await film('biyem','defense',10,1.5,8,'changement/'+device,{device,view:1})
   }
   await resize(640,360)
 }
 if(has('desserte'))for(const city of cities)await film(city,'desserte',1,30,8,'passants/'+city)
 if(has('rue'))for(const city of cities)await film(city,'rue',1,30,6,'passants/'+city)
 if(has('penalty'))await film('biyem','penalty',10,tag==='avant'?6:7,10,'penalty')
 if(has('lecture'))await film('biyem','penalty',3,6,10,'gardien')
 if(has('visee')){
   await resize(1280,720)
   await page.evaluate(draw,{kind:'reticule',n:0,i:0,rate:60,view:0,city:'biyem'})
   await sharp(await page.screenshot()).webp({quality:90}).toFile(path('penalty','visee.webp'))
   await resize(640,360)
 }
 if(has('sorties'))for(const k of ['proches','loin'])await film('biyem',k,10,tag==='avant'?2.5:3.125,8,'ramassage')
 if(has('defense'))await film('biyem','defense',10,1.5,8,'changement')
 if(has('buts-marques'))await film('biyem','buts-marques',tag==='avant'?3:5,3.5,10,'celebrations')
 if(has('mobile')){
    if(tag!=='avant'){
      await page.evaluate(draw,{kind:'menu',city:'biyem',n:0,i:0,rate:60,view:1})
      await page.evaluate(()=>{window.pg.panel('pause');window.pg.scene.app.render()})
    }
    await resize(390,844);await page.evaluate(()=>{window.pg.panel('guide');window.pg.showGuide(3)})
    for(const [width,height] of [[390,844],[844,390]]){
      await resize(width,height);await page.waitForTimeout(340)
      await sharp(await page.screenshot()).webp({quality:89}).toFile(path('commandes','tactile-'+width+'.webp'))
    }
 }
 if(has('menu')){
   const save=async(file)=>{await page.waitForTimeout(410);await sharp(await page.screenshot()).webp({quality:90}).toFile(file);console.log(file)}
   await resize(1440,900)
   await page.evaluate(()=>window.pg.panel('guide'))
   for(const [i,k] of ['clavier','ps','xbox','tactile'].entries()){
     await page.evaluate(i=>window.pg.showGuide(i),i)
     await save(path('commandes',k+'.webp'))
   }
   if(tag==='avant')for(const [w,h] of [[1280,800],[390,844],[844,390]]){
     await resize(w,h)
     await page.evaluate(draw,{city:'biyem',kind:'menu',n:0,i:0,rate:60,view:0})
     await page.evaluate(()=>window.pg.panel('pause'))
     await save(path('pause','biyem-'+w+'.webp'))
   }
 }
}finally{await browser?.close();await server.close();rmSync(cache,{recursive:true,force:true})}
