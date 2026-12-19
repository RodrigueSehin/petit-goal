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
  const actor=m.players[0]
  if(kind==='tenues'){
    const v=frame<rate*.5?0:frame<rate*2?4.35:frame<rate*3.9?5.8:0
    actor.fx=0;actor.fz=1;actor.vz=v;actor.vx=0
  }
  if(kind==='visages'){
    // Cinq temps, comme en match : repos les yeux sur le ballon, sprint, frappe,
    // tacle glissé, récupération. Le visage réagit par src/expression.ts, rien n'est posé à la main.
    const t=frame/rate,run=t>=.85&&t<2.2
    actor.fx=0;actor.fz=1;actor.vx=0;actor.vz=run?5.8:0;actor.sprinting=run
    actor.kick=t>=2.4&&t<2.72?2.72-t:0
    actor.slide=t>=3.3&&t<4.1?1:0;actor.lunge=t>=3.3&&t<3.62?3.62-t:0
    m.ball.x=actor.x+1.4*Math.sin(frame*.13);m.ball.z=actor.z+3;m.ball.y=t<2.2?1.2:.3
  }
  if(kind==='ramasseurs'&&frame>0)for(let i=0;i<120/rate;i++)m.update(1/120)
  if(kind==='public'){
    m.scorer=0;m.events.length=0
    if(frame===rate)m.events.push('goal')
  }
  // La prise des visages suit celle des tenues (sprint) : 12 s de repos rendent le souffle calme avant de filmer.
  if(kind==='visages'&&frame===0){actor.vx=actor.vz=0;for(let i=0;i<720;i++)s.frame(m,1/60,{quiet:false})}
  const steps=['tenues','visages'].includes(kind)?60/rate:1
  for(let i=0;i<steps;i++)s.frame(m,1/rate/steps,{quiet:false})
  if(kind==='visages'||kind==='tenues'){
    const r=s.rigs[0], {x,y,z}=r.head.getPosition()
    s.rigs.forEach((q,i)=>q.entity.enabled=s.shadows[i].enabled=!i)
    s.ring.enabled=s.partnerRing.enabled=s.ball.enabled=s.ballShadow.enabled=false
    if(kind==='visages'){
      cam.setPosition(x+.37*Math.sin(frame/rate*1.5),y+.04,z+1.42)
      cam.lookAt(x,y+.058,z);cam.camera.fov=33
    }else{
      cam.setPosition(actor.x+2.3,1.18,actor.z-1.68)
      cam.lookAt(actor.x,1.02,actor.z);cam.camera.fov=44
    }
  }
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
    const folder=(kind==='tenues'||kind==='visages'?kind:kind+'/'+city),dest=dirname(target(folder,'prise'))+'/'+kind+'.webm'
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