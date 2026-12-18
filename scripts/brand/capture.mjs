// Seul le serveur de prises de vues expose une caméra et le moteur au pilote.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {mkdtempSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'

const studio={
  name:'petit-goal-photographe',enforce:'pre',
  transform(source,id){
    if(id.endsWith('/src/scene.ts'))return source
      .replace('preserveDrawingBuffer:false','preserveDrawingBuffer:true')
      .replace(/return \{app,frame,playerAt,showcase/,'return {cam,ring,partnerRing,app,frame,playerAt,showcase')
    if(id.endsWith('/src/main.ts'))return `
      import {createScene} from '/src/scene.ts'
      import {Match} from '/src/match.ts'
      import {setSquads} from '/src/squads.ts'
      createScene(document.getElementById('pitch'),()=>{}).then(scene=>{
        scene.app.autoRender=false
        window.studio={scene,Match,setSquads}
      })`
  }
}

export async function shoot(run){
  const cacheDir=mkdtempSync(join(tmpdir(),'petit-goal-marque-'))
  const server=await createServer({cacheDir,plugins:[studio],server:{
    host:'127.0.0.1',port:0,open:false,hmr:false,fs:{allow:[resolve('.'),resolve('node_modules')]}
  },logLevel:'error'})
  let browser
  try{
    await server.listen()
    const origin=server.resolvedUrls.local[0]
    browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,
      args:['--use-angle=metal','--enable-unsafe-swiftshader','--enable-webgl','--no-first-run']})
    const page=await browser.newPage({viewport:{width:1920,height:1080}})
    page.on('pageerror',e=>console.error(e.message))
    await page.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort())
    await page.goto(origin)
    await page.waitForFunction(()=>!!window.studio,null,{timeout:90000})
    await run(async (shot,width=1920,height=1080)=>{
      await page.setViewportSize({width,height})
      const data=await page.evaluate(take,shot)
      return Buffer.from(data.split(',')[1],'base64')
    },page)
  }finally{
    await browser?.close()
    await server.close()
    rmSync(cacheDir,{recursive:true,force:true})
  }
}

function take({stadium='biyem',clubs=[0,1],ticks=120,veer=0,pass=0,shot=0,night=false,hero}){
  const {scene,Match,setSquads}=window.studio
  const {app,cam}=scene
  app.resizeCanvas(innerWidth,innerHeight)
  setSquads(...clubs)
  scene.timeOfDay(night)
  const m=new Match({difficulty:1,control:'team',rule:'timed',seed:73,stadium})
  m.series.intro=false
  const frame=()=>scene.frame(m,1/60,{view:1,quiet:true})
  if(hero){
    // Pose publicitaire sur la pelouse de Chez Mado, avec les modèles et
    // les animations du match, sans redessiner les joueurs ni le ballon.
    const run=(id,x,z,dx,dz,v=5)=>{
      const length=Math.hypot(dx,dz)
      const fx=dx/length,fz=dz/length
      Object.assign(m.players[id],{x,z,fx,fz,vx:v*fx,vz:v*fz})
    }
    run(0,-.45,.15,.7,.8,5.4)
    run(3,2.16,-.30,-.9,.7,5.7)
    Object.assign(m.players[3],{slide:.36,lunge:.13,tackleFoot:1})
    run(1,-3.3,-3.4,1,.35)
    run(4,-2.5,-5,.5,1)
    run(6,2.15,-5,.25,1)
    run(7,8,-3,-.9,.1)
    m.owner=-1
    m.players[0].kick=.215
    Object.assign(m.ball,{x:.36,z:1.15,y:.33,vx:6,vz:7})
    for(let i=0;i<20;i++)frame()
    cam.camera.fov=44
    if(hero==='youtube'){
      cam.setPosition(-2.21,2.19,11.6)
      cam.lookAt(1.45,.85,.1)
    }else{
      cam.setPosition(-1.2,1.76,6.1)
      cam.lookAt(.74,1.05,0)
    }
  }else{
    // Les douze captures de presse proviennent de parties jouées à 120 Hz.
    for(let i=0;i<ticks;i++){
      m.update(1/120,{x:1,z:shot&&i>230?-Math.sign(veer)*.3:veer,pass:i===pass-1,shoot:i===shot-1,sprint:true,swap:false})
      if(i>=ticks-30&&i%2)frame()
    }
  }
  scene.ring.enabled=scene.partnerRing.enabled=false
  app.autoRender=app.renderNextFrame=false
  app.render()
  return app.graphicsDevice.canvas.toDataURL('image/png')
}

// Le moteur de texte de Chromium utilise les mêmes fontes locales que le jeu.
// On conserve la transparence des lettres, sans dépendre des polices de l’hôte.
export async function lettering(page,woff2,text){
  const data=await page.evaluate(async ({font,text})=>{
    const face=new FontFace('Quartier','url(data:font/woff2;base64,'+font+')')
    document.fonts.add(await face.load())
    const canvas=document.createElement('canvas')
    canvas.width=3400
    canvas.height=405
    const c=canvas.getContext('2d')
    c.font='240px Quartier'
    c.fillStyle='#fff9dc'
    c.fillText(text,32,301)
    if(c.measureText(text).width>3320)throw Error('Accroche trop longue')
    return canvas.toDataURL()
  },{font:woff2.toString('base64'),text})
  return Buffer.from(data.split(',')[1],'base64')
}
