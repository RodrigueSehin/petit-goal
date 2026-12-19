// Le greffon n'est installé que sur le serveur local de prise de vues.
// Aucune caméra de contrôle ni accès au match n'est livré par Vite.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import sharp from 'sharp'
import {mkdirSync,existsSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {reactions} from './reactions.mjs'
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]}
const root=resolve(arg('root','.')), tag=arg('tag','apres'),out=resolve(arg('out','docs/renders'))
const want=arg('lot','tout').split(','),has=k=>want.includes('tout')||want.includes(k)
const cache=mkdtempSync(join(tmpdir(),'petit-goal-'))
const plugin={name:'studio',enforce:'pre',transform(src,id){
  if(id.endsWith('/scene.ts'))return src.replace('preserveDrawingBuffer:false','preserveDrawingBuffer:true')
    .replace('return {app,frame,showcase','return {cam,rigs,shadows,ball,ballShadow,ring,partnerRing,app,frame,showcase')
  if(id.endsWith('/main.ts'))return src.replace(/\.then\(async scene=>\{/,s=>s+`
    if(location.search.includes("studio8")){
      const {setSquads}=await import('/src/squads.ts')
      const {crowd,focusFan}=await import('/src/neighborhood.ts')
      scene.app.autoRender=false
      window.studio8={scene,Match,setSquads,crowd,focusFan}
      return
    }`)
}}
const server=await createServer({root,cacheDir:cache,plugins:[plugin],server:{host:'127.0.0.1',port:0,open:false,hmr:false,fs:{allow:[root,resolve('node_modules')]}},logLevel:'error'})
let browser
const target=(folder,name)=>{const file=join(out,folder,tag,name+'.webp');mkdirSync(dirname(file),{recursive:true});return file}
const encoded=data=>Buffer.from(data.split(',')[1],'base64')
const cities=arg('villes','biyem,douala,dschang,kribi,paris,rio,naples,buenos,london,tokyo').split(',')
const desktop={width:1920,height:1080},phone={width:390,height:844}
async function take({view,pose,actor,team,city,fan,elapsed}){
  const {scene:s,Match,setSquads,crowd,focusFan}=window.studio8
  const {app,cam,rigs,shadows}=s
  focusFan?.(view==='fan'?fan:-1)
  s.timeOfDay(false)
  setSquads(team,team+1)
  const m=new Match({difficulty:1,control:'team',rule:'timed',seed:73,stadium:city})
  m.series.intro=false
  const p=m.players[actor]
  let speed=pose==='course'?4.35:['sprint','arret','virage'].includes(pose)?5.8:0
  Object.assign(p,{fx:0,fz:1,vx:0,vz:speed})
  if(pose==='frappe')p.kick=.16
  if(pose==='tacle'){p.slide=.42;p.lunge=.13;p.tackleFoot=1;m.owner=-1;Object.assign(m.ball,{x:p.x+.21,z:p.z+1.06,y:.12})}
  if(pose==='touche'){m.restartKind='throw';m.restartPlayer=actor;m.throwWindup=.48}
  if(pose==='plongeon'){
    p.fx=1;p.fz=0;m.owner=-1;m.age=.24;m.receiver=-1;m.keeperDive=()=>.94
    Object.assign(m.ball,{x:p.x+.56,z:p.z+1.04,y:.43,vx:-12,vz:0,vy:0})
  }
  if(pose==='but'){m.phase='goal';m.scorer=0;m.goalPlayer=actor}
  const ticks=speed?22:2
  for(let i=0;i<ticks;i++){
    if(i===15&&pose==='arret')p.vz=0
    if(i===15&&pose==='virage')Object.assign(p,{fx:1,fz:0,vx:5.8,vz:0})
    s.frame(m,1/60,{view:0,quiet:true,preview:1.64,previewVariant:0})
  }
  app.autoRender=false;app.renderNextFrame=false
  const fixed={large:[0,11,27,0,.7,-4],coin:[-16,1.7,10,1,1,-4],cage:[-21,2.8,2,0,.8,0],tribune:[5,2,-10,0,1,1],public:[0,2,2,0,1,-12]}
  const point=(x,y,z,a,b,c,fov=42)=>{cam.camera.fov=fov;cam.setPosition(x,y,z);cam.lookAt(a,b,c)}
  if(fixed[view])point(...fixed[view])
  else if(view!=='match'){
    const r=rigs[actor].entity
    for(const [j,o] of rigs.entries())o.entity.enabled=shadows[j].enabled=j===actor
    for(const e of [s.ball,s.ring,s.partnerRing,s.ballShadow])e.enabled=false
    if(['touche','tacle','plongeon'].includes(pose))s.ball.enabled=true
    let {x,y,z}=r.getPosition()
    if(view==='fan'){
      const [a,,c]=crowd[fan]
      shadows[actor].setPosition(a+1.04,.01,c);r.setPosition(a+1.04,0,c);r.setEulerAngles(0,-10,0)
      point(a+.52,1.24,c+4.06,a+.52,1.18,c,38)
    }else{
      const angle=pose==='plongeon'?90:pose==='touche'&&view==='profil'?26:pose==='tacle'?68:({dos:180,profil:90,troisquarts:38})[view]??0
      const [h,d]=({pieds:[.3,1.32],buste:[1.42,1.92],visage:[1.7,1.19]})[view]??[1,3.65]
      const t=angle*Math.PI/180,l=pose==='tacle'||pose==='plongeon'?(innerWidth<innerHeight?6.6:view==='pieds'?2.62:3.65):(pose==='touche'&&d>3?4.26:d)*(innerWidth<innerHeight?1.34:1)
      if(!['but','plongeon'].includes(pose))r.setEulerAngles(0,0,0)
      if(view==='visage'){
        const head=rigs[actor].head.getPosition()
        x=head.x;z=head.z;y=head.y
      }

      if(pose==='tacle')z+=.47
      if(pose==='plongeon')z+=.46
      const y0=view==='visage'?y+.05:pose==='touche'&&d>3?1.24:pose==='tacle'?.6:pose==='plongeon'?.71:h
      point(x+l*Math.sin(t),y0+.08,z+l*Math.cos(t),x,y0,z,37)
    }
  }
  app.render()
  if(view==='match'&&innerWidth<innerHeight){
    const canvas=document.createElement('canvas'),src=app.graphicsDevice.canvas
    canvas.width=src.width;canvas.height=src.height
    const c=canvas.getContext('2d')
    c.drawImage(src,0,0)
    const fx=document.getElementById('effects')
    if(fx.width&&fx.height)c.drawImage(fx,0,0,canvas.width,canvas.height)
    return canvas.toDataURL('image/webp',.88)
  }
  return app.graphicsDevice.canvas.toDataURL('image/webp',.84)
}
try{
  await server.listen()
  const url=server.resolvedUrls.local[0]
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader','--enable-webgl','--no-first-run']})
  const open=async viewport=>{
    const page=await browser.newPage({locale:'fr-CM',viewport,hasTouch:viewport.width===390})
    page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250))})
    page.on('pageerror',e=>console.error(e.message.slice(0,180)))
    return page
  }
  if(['tenues','pieds','visages','stades','public','tacles','ramasseurs','supporters','mouvements'].some(has)){
    const page=await open(desktop)
    await page.goto(url+'?studio8')
    console.log('page prête')
    await page.waitForFunction(()=>window.studio8!==undefined,null,{timeout:90000})
    console.log('studio prêt')
    for(const size of [desktop,phone]){
      const mobile=size===phone,suffix=mobile?'-mobile':''
      if(mobile){await page.setViewportSize(size);await page.waitForTimeout(180)}
      const snap=async(folder,name,view,pose='repos',actor=0,team=0,city='biyem',fan=-1)=>{
        const path=target(folder,name+suffix)
        if(process.argv.includes('--gestes')&&!['tacle','touche','plongeon','visage-2','visage-5'].includes(name))return
        if(existsSync(path)&&process.argv.includes('--suite'))return
        const data=await page.evaluate(take,{view,pose,actor,team,city,fan})
        writeFileSync(path,encoded(data))
        console.log(path.slice(out.length+1))
      }
      if(has('tenues'))for(const v of ['face','dos','profil','troisquarts','buste','match'])await snap('tenues',v,v)
      if(has('pieds'))for(const v of ['pieds','profil'])await snap('pieds',v,v,'course')
      for(const [i,pose] of ['repos','course','sprint','arret','virage','frappe','tacle','touche','plongeon','but'].entries()){
        const who=[0,1,3,4,6,7,0,1,2,0][i],team=i%4<2?0:2
        if(has('tenues'))await snap('tenues',pose,'troisquarts',pose,who,team)
        if(has('pieds'))await snap('pieds',pose,'pieds',pose,who,team)
        if(has('tacles')&&['touche','tacle'].includes(pose))await snap('tacles',pose,'profil',pose,who,team)
        if(has('visages')&&i<8)await snap('visages','visage-'+i,'visage','repos',i,i%2*2)
      }
      for(const city of cities){
        if(has('stades'))for(const v of mobile?['match']:['match','large','coin','cage','tribune'])await snap('stades/'+city,v,v,'repos',0,0,city)
        if(has('public')&&!mobile){
          await snap('public/'+city,'ensemble','public','repos',0,0,city)
          for(let f=0;f<12;f++)await snap('public/'+city,'place-'+f,'fan','repos',0,0,city,f)
        }
      }
    }
    if(has('mouvements'))for(const kind of ['tenues','visages'])await reactions(page,['biyem'],cache,target,kind)
    if(has('ramasseurs'))await reactions(page,cities,cache,target,'ramasseurs')
    if(has('supporters'))await reactions(page,cities,cache,target,'public')
    await page.close()
  }
  if(has('film-charge')){
    const page=await open({width:960,height:540})
    await page.route('**/*.glb*',route=>route.abort().catch(()=>{}))
    await page.route('**/src/main.ts*',route=>route.fulfill({contentType:'application/javascript',body:"import '/src/style.css';import '/src/horizon.css';import {stage} from '/src/loading.ts';window.stage=stage"}))
    await page.goto(url)
    await page.waitForFunction(()=>typeof window.stage==='function')
    await page.evaluate(async()=>{await document.fonts.ready;document.getAnimations().forEach(a=>a.pause())})
    for(let i=0;i<120;i++){
      await page.evaluate(n=>{
        document.getAnimations().forEach(a=>a.currentTime=n*1000/24)
        window.stage(Math.floor(n*100/119),n<45?'On ouvre le terrain…':n<85?'Les équipes arrivent…':n<119?'On installe les cages…':'Le terrain est prêt')
      },i)
      await page.screenshot({path:join(cache,i+'.jpg'),type:'jpeg',quality:92})
    }
    const dest=dirname(target('chargement','film'))
    execFileSync('ffmpeg',['-loglevel','error','-y','-framerate','24','-i',join(cache,'%d.jpg'),'-c:v','libvpx-vp9','-deadline','realtime','-cpu-used','6','-b:v','0','-crf','30','-pix_fmt','yuv420p',join(dest,'chargement.webm')])
    await page.close()
  }
  if(has('chargement')||has('deux-joueurs')||has('clubs'))for(const size of [desktop,phone]){
    const page=await open(size),suffix=size===phone?'-mobile':''
    const photo=async(folder,name)=>sharp(await page.screenshot()).webp({quality:88}).toFile(target(folder,name+suffix))
    if(has('chargement'))await page.route('**/*.glb*',async route=>{await new Promise(r=>setTimeout(r,1400));await route.continue()})
    await page.goto(url,{waitUntil:'domcontentloaded'})
    if(has('chargement')){await page.waitForTimeout(600);await photo('chargement','chargement')}
    await page.waitForFunction(()=>!document.body.classList.contains('boot'),null,{timeout:90000})
    await page.waitForTimeout(500)
    if(has('chargement'))await photo('chargement','menu')
    if(has('deux-joueurs')){
      const click=async id=>page.evaluate(id=>document.getElementById(id)?.click(),id)
      await click('duo');await click('duoWifi');await page.waitForTimeout(400)
      await photo('deux-joueurs','choix');await click('duoCancel');await page.waitForTimeout(250)
    }
    if(has('clubs')){
      await page.evaluate(()=>document.getElementById('clubs').click())
      await page.waitForSelector('.pgKit.shown',{timeout:20000})
      await page.waitForTimeout(900)
      await photo('tenues','equipes')
    }
    await page.close()
  }
}finally{
  await browser?.close();await server.close();rmSync(cache,{recursive:true,force:true})
}
