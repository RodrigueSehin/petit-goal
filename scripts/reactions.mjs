import {execFileSync} from 'node:child_process'
import {join,dirname} from 'node:path'
import {writeFileSync,mkdirSync,existsSync} from 'node:fs'
import sharp from 'sharp'

// Filmé image par image avec la physique à 120 Hz, indépendamment du débit du GPU.
function film({city,frame,kind,rate}){
  const store=window.studio8,{scene:s,Match,focusFan}=store
  const {app,cam}=s
  if(frame===0){
    store.m=new Match({difficulty:1,control:'team',rule:'timed',seed:73,stadium:city})
    store.m.series.intro=false
    if(kind==='ramasseurs')store.m.startRetrievalForTesting('throw',-1)
    focusFan?.(-1)
    s.timeOfDay(false)
  }
  const m=store.m
  if(kind==='ramasseurs'&&frame>0)for(let i=0;i<120/rate;i++)m.update(1/120)
  if(kind==='public'){
    m.scorer=0;m.events.length=0
    if(frame===rate)m.events.push('goal')
  }
  s.frame(m,1/rate,{quiet:false})
  if(kind==='public'){
    cam.camera.fov=38
    cam.setPosition(-8,1.5,-8.7)
    cam.lookAt(-8,1,-14.5)
  }
  app.autoRender=false;app.renderNextFrame=false;app.render()
  return app.graphicsDevice.canvas.toDataURL('image/jpeg',.88)
}
export async function reactions(page,cities,cache,target,kind){
  await page.setViewportSize({width:672,height:378})
  await page.waitForTimeout(200)
  const rate=12
  for(const city of cities){
    const folder=kind+'/'+city,dest=dirname(target(folder,'prise'))+'/'+kind+'.webm'
    if(existsSync(dest)&&process.argv.includes('--suite'))continue
    const take=join(cache,city+'-'+kind)
    mkdirSync(take,{recursive:true})
    for(let frame=0;frame<rate*5;frame++){
      const image=await page.evaluate(film,{city,frame,kind,rate})
      const pixels=Buffer.from(image.split(',')[1],'base64')
      writeFileSync(join(take,frame+'.jpg'),pixels)
      const key=(kind==='ramasseurs'?[6,15,20,22,25,28]:[9,16,22,31,43,55]).indexOf(frame)
      if(key>=0)await sharp(pixels).webp({quality:87}).toFile(target(folder,'action-'+(key+1)))
    }
    execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate',String(rate),'-i',join(take,'%d.jpg'),'-an','-c:v','libvpx-vp9','-deadline','realtime','-cpu-used','6','-b:v','0','-crf','31','-pix_fmt','yuv420p',dest])
    console.log(kind,city,'5 s')
  }
}