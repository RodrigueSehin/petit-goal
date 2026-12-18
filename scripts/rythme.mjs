// Mesure locale de la vraie boucle PlayCanvas et de l'interface, sans capture de pixels.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {writeFileSync,realpathSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {STADIUMS} from '../src/stadiums.ts'

const cacheDir=mkdtempSync(join(tmpdir(),'pg-rythme-'))
const tap={name:'rythme',enforce:'pre',transform(src,id){
  if(id.endsWith('/src/main.ts'))return src.replace('duo.afterLoad()',`duo.afterLoad()
    window.measureCity=async(stadium,n)=>{
      const samples=[]
      game=new Match({rule:'timed',stadium,seed:2389,control:'team',difficulty:1})
      game.series.intro=false;practice=null;count=0;film.reset?.()
      mode('play');hud()
      return new Promise(resolve=>{
        let last,first,ticks=-30
        function draw(){
          const now=performance.now()
          if(++ticks===0)last=first=now
          if(ticks>0){
            samples.push(now-last);last=now
            if(samples.length>=n){
              scene.app.off('postrender',draw)
              samples.sort((a,b)=>a-b)
              const pct=q=>+samples[Math.floor((n-1)*q)].toFixed(2)
              const canvas=document.querySelector('#pitch')
              resolve({stadium,width:canvas.width,height:canvas.height,n,fps:+(1000*n/(now-first)).toFixed(2),median:pct(.5),p95:pct(.95),over25:samples.filter(t=>t>25).length})
            }
          }
        }
        scene.app.on('postrender',draw)
      })
    }`)
}}
const server=await createServer({cacheDir,server:{host:'127.0.0.1',port:0,hmr:false,fs:{allow:[process.cwd(),realpathSync('node_modules')]}},plugins:[tap],logLevel:'error'})
let browser
try{
  await server.listen()
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:[...(process.platform==='darwin'?['--use-angle=metal']:[]),'--enable-webgl','--no-first-run']})
  const rows=[]
  for(const mobile of [false,true]){
    const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1})
    page.on('pageerror',e=>console.error(e.message))
    await page.goto(server.resolvedUrls.local[0])
    await page.waitForFunction(()=>window.measureCity!==undefined)
    await page.keyboard.down('ArrowRight')
    for(const {id} of STADIUMS){
      const result=await page.evaluate(async([id,n])=>Promise.race([window.measureCity(id,n),new Promise((_,fail)=>setTimeout(()=>fail(Error('Aucun rendu '+id)),20000))]),[id,Number(process.env.PG_FRAMES??120)])
      console.log(mobile?'tactile':'bureau',id,result.fps,result.p95)
      rows.push({mobile,...result})
    }
    await page.close()
  }
  writeFileSync('docs/frequences-09.json',JSON.stringify(rows,null,2)+'\n')
}finally{
  await browser?.close()
  await server.close()
  rmSync(cacheDir,{recursive:true,force:true})
}
