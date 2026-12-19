// Run from the game root. A single Chromium tab owns one take at a time.
import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import sharp from 'sharp'
import {resolve,join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {readFileSync,mkdirSync,writeFileSync,mkdtempSync,realpathSync,existsSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
const [choice='all',mode='proof',variant=mode==='master'?'selected':'A']=process.argv.slice(2)
const base=resolve('brand/video/gameplay')
const raw=mode==='master'||mode==='test4k'
const cacheDir=mkdtempSync(join(tmpdir(),'studio8-')),route='/capture/'+randomUUID()+'/'
const modules={a:'rue',b:'speciales',c:'combos',d:'finale'}
const library=mode!=='master'? (await Promise.all(Object.values(modules).map(k=>import('./'+k+'8.mjs')))).flatMap(m=>m.shots):JSON.parse(readFileSync(join(base,'plans.json'))).shots
let folder,length
const name=n=>join(folder,String(n).padStart(4,'0')+'.png')
const studio={name:'petit-goal-film',enforce:'pre',
  configureServer(v){
    v.middlewares.use((req,res,next)=>{
      if(req.method!=='POST'||!req.url.startsWith(route))return next()
      const n=Number(req.url.slice(route.length))
      if(!Number.isInteger(n)||n<0||n>=length){res.statusCode=400;return res.end()}
      const parts=[]
      req.on('data',p=>parts.push(p))
      req.on('end',()=>{writeFileSync(name(n),Buffer.concat(parts));res.end('ok')})
    })
  },
  transform(src,id){
    if(id.endsWith('/src/main.ts'))return "import '/scripts/tournage/plateau8.mjs'"
    if(id.endsWith('/src/scene.ts'))return src
      .replace('preserveDrawingBuffer:false','preserveDrawingBuffer:true')
      .replace('app.graphicsDevice.maxPixelRatio=scale','app.graphicsDevice.maxPixelRatio=devicePixelRatio')
      .replace('shadowResolution:mobile?1024:2048','shadowResolution:4096')
      .replace('app.start()','app.start();cancelAnimationFrame(app.frameRequestId);app.autoRender=false')
      .replace('view===TOP&&!inSpot&&!goal&&demo<0','view===TOP&&!inSpot&&(!goal||window.filmTop)&&demo<0')
      .replace('if(goal&&!close){','if(goal&&!close&&!window.filmTop){')
      .replace('protect(m,clock)','window.cadre?.();protect(m,clock)')
      .replace('signal||!goal&&','signal||(!goal||lensTime<.69)&&')
      .replace('return {app,frame,','return {app,pc,rigs,cam,ball,ring,partnerRing,shadows,vfx,podium,ballShadow,frame,')
    if(id.endsWith('/src/effects.ts'))return src.replace('Math.min(devicePixelRatio,1.5)','devicePixelRatio')
    if(id.endsWith('/src/pitch.ts'))return src.replace(/function ballPaint\(\)\{[\s\S]*?\n\}/,fn=>fn.replaceAll('512','4096').replaceAll('256','2048')
      .replace('const dots=verts.map(v=>v[0]*x+v[1]*y+v[2]*z).sort((a,b)=>b-a)',
        'let p=-9,q=-9,r=-9;for(const v of verts){const s=v[0]*x+v[1]*y+v[2]*z;if(s>p){r=q;q=p;p=s}else if(s>q){r=q;q=s}else if(s>r)r=s}const dots=[p,q,r]'))
  }}
const server=await createServer({cacheDir,plugins:[studio],logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false,open:false,fs:{allow:[process.cwd(),realpathSync('node_modules')]}}})
let browser
try{
 await server.listen()
 const url=server.resolvedUrls.local[0]
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--use-angle=metal','--enable-webgl','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--mute-audio','--disable-renderer-backgrounding']})
 for(const shot of library){
   if(shot.view==='logo'||choice!=='all'&&!choice.split(',').some(k=>shot.id===k||k.length===1&&shot.id.startsWith(k)))continue
   const pass=variant==='selected'?shot.take:variant
   const out=resolve(process.env.W||join(base,'rushes'),mode,pass)
   folder=join(out,shot.id);length=shot.frames
   mkdirSync(folder,{recursive:true})
   if(process.env.RESUME&&existsSync(join(folder,'report.json')))continue
   const begin=Date.now()
   const page=await browser.newPage({locale:'en-GB',viewport:{width:1920,height:1080},deviceScaleFactor:raw?2:.5,serviceWorkers:'block'})
   page.on('pageerror',e=>console.log('Page',e.stack?.slice(0,550)))
   page.on('console',m=>{if(m.type()==='error'||m.text().startsWith('Studio'))console.log(m.text().slice(0,270))})
   await page.addInitScript(seed=>{
     let x=seed
     Math.random=()=>((x=Math.imul(1664525,x)+1013904223>>>0)/4294967296)
     localStorage.setItem('pg.language','en')
     localStorage.setItem('pg.effects.quality','high')
     localStorage.setItem('pg.sound','off')
   },shot.seed)
   await page.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===new URL(url).origin||['data:','blob:'].includes(u.protocol)?r.continue():r.abort()})
   await page.goto(url+'?tournage&penos=1',{waitUntil:'domcontentloaded'})
   await page.waitForFunction(()=>!!window.take,null,{timeout:25000})
   const report=await page.evaluate(data=>window.take(data),{shot,route,mode,pass,from:+process.env.FROM||0,to:+process.env.TO||length})
   if(report.size.join('x')!==(raw?'3840x2160':'960x540'))throw Error('Canvas '+report.size)
   await page.close()
   if(process.env.FROM||process.env.TO){
     const start=+process.env.FROM||0,end=+process.env.TO||length
     writeFileSync(join(folder,'part-'+start+'.json'),JSON.stringify({start,end,report}))
     let next=0
     while(next<length&&existsSync(join(folder,'part-'+next+'.json'))){
       const part=JSON.parse(readFileSync(join(folder,'part-'+next+'.json')))
       if(part.end<=next)throw Error('Empty interval')
       report.trace.splice(next,part.end-next,...part.report.trace.slice(next,part.end))
       report.peak=Math.max(report.peak,part.report.peak)
       next=part.end
     }
     if(next<length)continue
   }
   const pics=report.picks
   const mini=await Promise.all(pics.map(async(n,i)=>({input:await sharp(name(n)).resize(352,198).png().toBuffer(),left:i%3*352,top:Math.floor(i/3)*198})))
   await sharp({create:{width:1056,height:Math.ceil(mini.length/3)*198,channels:3,background:'#042729'}}).composite(mini).jpeg({quality:92}).toFile(join(out,shot.id+'.jpg'))
   writeFileSync(join(folder,'report.json'),JSON.stringify(report))
   console.log(shot.id,pass,mode,'secs',((Date.now()-begin)/1e3).toFixed(1),'min margin',report.margin,'peak',report.peak,'events',JSON.stringify(report.events.slice(-8)))
 }
}finally{await browser?.close();await server.close();rmSync(cacheDir,{recursive:true,force:true})}
