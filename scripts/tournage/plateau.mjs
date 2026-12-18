// Cette fonction est sérialisée par Playwright dans le seul onglet de prise de vues.
export async function plateau({shot,secret,portrait}){
 const {scene:s,Match,Charge,setSquads}=window.plateau
 const {cam,app,pc}=s,{id,offset}=shot
 const q=id==='peno',evening=['soir','dos','filet','trio'].includes(id)
 const pass=['triangle','volee'].includes(id)
 const dual=id==='thierry'||id==='tacle'
 let n=0,i=0,goalAt=-1
 const events=[]
 const a=new Charge(),b=new Charge()
 const mix=(x,y,v)=>x+(y-x)*v
 const clamp=v=>Math.max(0,Math.min(1,v))
 const ease=t=>clamp(t)**2*(3-2*clamp(t))
 const cues={0:['+ArrowDown'],12:['+KeyC','+KeyJ'],14:['-KeyJ','-KeyC','-ArrowDown','+ArrowRight'],36:['+KeyJ'],38:['-KeyJ'],206:['-ArrowRight','+ArrowDown','+KeyE','-KeyE','-ArrowDown','+ArrowRight'],236:['+ArrowUp'],260:['+KeyJ'],262:['-KeyJ']}
 const pending=[]
 const c=document.createElement('canvas'),pitch=document.querySelector('#pitch')
 c.width=pitch.width;c.height=pitch.height
 const ctx=c.getContext('2d',{alpha:false})
 let m,post
 if(shot.hud){
  if(id==='match')window.plateau.match(shot.seed)
  m=window.plateau.game
 }else{
  setSquads(...shot.teams)
  m=new Match({control:'team',rule:'timed',difficulty:1,seed:shot.seed,stadium:shot.stadium,...dual?{duo:'versus'}:{}})
  if(q){
    if(new URLSearchParams(location.search).get('penos')!=='1')throw Error('Mode pénos requis')
    m.startShootoutForTesting()
  }else{
   const [actor,x,z]=pass?[0,10,4]:id==='elan'?[1,6,-1]:evening?[0,2,-1]:['tacle','geste'].includes(id)?[0,1,0]:[0,9,-1]
   m.placeForTraining(actor,x,z);m.training=false
   const put=(j,x,z,k={})=>Object.assign(m.players[j],{x,z,...k})
   if(evening||id==='elan'){put(3,5,-7);put(4,1,4);put(7,6,8)}
   if(pass){put(1,15,-1);put(6,14,6);put(3,12,-7);put(4,11,10);put(7,6,-7);m.meter[0]=30}
   if(id==='tacle'){m.age=1;put(4,6,-8);put(7,10,8);put(3,2.45,3.15,{fx:0,fz:-1,vz:-5.4});m.players[0].vx=3.8}
   if(id==='geste'){m.age=1;put(3,2.7,0,{think:1})}
   if(id==='thierry'){
    m.age=1;m.owner=3;put(3,-16.3,.2,{fx:-1,think:5});Object.assign(m.ball,{x:-16.91,z:.2})
   }
  }
  if(shot.light!=='jour'){
    s.timeOfDay(true)
    for(let j=0;j<(evening?34:16);j++)app.fire('update',.1)
  }
  s.clockAt(id==='paris'?4.6:['douala','rio'].includes(id)?.6:0)
  if(['volee','filet'].includes(id)){
    s.ball.render.meshInstances[0].mesh=pc.Mesh.fromGeometry(app.graphicsDevice,
      new pc.SphereGeometry({radius:.5,latitudeBands:96,longitudeBands:144}))
  }
  post=new pc.CameraFrame(app,cam.camera)
  post.rendering.samples=4
  Object.assign(post.dof,{enabled:true,nearBlur:true,focusRange:2,blurRadius:4,highQuality:true})
  post.bloom.intensity=evening?.045:.018
  post.update()
 }
 const neutral={x:0,z:0,shoot:false,shootHeld:false,sprint:false,pass:false,swap:false}
 function tick(){
  window.studioMs=i*1000/120
  if(shot.hud){
   for(const key of id==='match'?cues[i]??[]:[]){
    const code=key.slice(1)
    window.dispatchEvent(new KeyboardEvent(key[0]==='+'?'keydown':'keyup',{code,key:code.startsWith('Key')?code[3].toLowerCase():code,bubbles:true,cancelable:true}))
   }
   app.update(1/120)
  }else{
   let u={},v={}
   if(pass)u={team:i===0}
   else if(id==='geste')u={x:1,gesture:i===10?'bridge':undefined}
   else if(id==='tacle'){u={x:1};v={sprint:true,z:-1,shoot:i===35}}
   else if(id==='thierry')u={shoot:i===0,shootHeld:i<70}
   else if(q){if(i===913)u={shot:{u:.78,v:.68,power:.65,type:'placed',delayAfterWhistle:1}}}
   else if(shot.stadium!=='biyem')u={x:1,sprint:true}
   else{
     const t=i-(evening?159:0)
     u={x:1,z:t===69?1:0,sprint:true,shoot:t===0,shootHeld:t>=0&&t<70}
   }
   const dt=1/120
   m.update(dt,a.apply(m,{...neutral,...u},dt),dual?b.apply(m,{...neutral,...v},dt,true):undefined)
  }
  if(m.phase==='goal'&&goalAt<0)goalAt=i
  if(m.events.length)events.push([i,...m.events])
  i++
 }
 const vec=(x,y,z)=>new pc.Vec3(x,y,z)
 const aim=(eye,at,fov,range=2,blur=5,focus=0)=>{
  cam.camera.fov=fov
  cam.setPosition(...eye);cam.lookAt(...at)
  const dof=post.dof
  dof.focusDistance=focus||cam.getPosition().distance(vec(...at));dof.focusRange=range;dof.blurRadius=blur
 }
 function lens(){
  const t=n/(shot.frames-1),u=portrait?1:0
  const p=m.players[id==='elan'?1:0],ball=m.phase==='goal'&&id==='tonnerre'?s.ball.getPosition():m.ball
  const x=p.x,z=p.z,y=ball.y
  const k=ease((t-.36)/.64)
  switch(id){
  case 'elan':case 'tonnerre':case 'ambre':{
    const rise=id==='ambre',back=id==='tonnerre'?-1:1
    const gl=rise?ease((t-.29)/.33):id==='tonnerre'?ease((t-.33)/.30):ease((t-.39)/.31)
    const aimX=mix(x+.45,ball.x,gl)
    const aimZ=mix(z,ball.z,gl)
    const dist=(rise?7:3.35)+u*1.52+gl*1.55
    aim([aimX+(1.36-2.15*gl)*back,rise?1.85:.32+.35*gl,aimZ+dist*back],[aimX,.87+gl*(y-.74),aimZ],rise?42:43,1.9,5)
    break
  }
  case 'volee':{
   const l=ease((t-.36+.04*u)/.35)
   aim([20.42+.35*t,.42,3.25+u*1.15],[mix(15.4,21.78,l),mix(.91,1.35,l)+(1-u)*.26*Math.exp(-(((t-.54)/.15)**2)),mix(4.41,1.81,l)],53+u*16,3.2,4)
   break
  }
  case 'tacle':aim([7.3-t*.6+u*2,.75,-1.2-u*.55],[2.77+.5*t,.69,.84-t*1.58],42+u*8,3,4);break
  case 'geste':aim([2.8+t*1.12,1.15,4.1+u*1.8],[x+.36,.78,z],40+u*7,2.6,4);break
  case 'triangle':{
    const tx=mix(11,19,ease(t)),tz=2+Math.cos(t*Math.PI)*1.2
    aim([tx-4,5.8+u*3,11+u*2],[tx,.68,tz],46+u*14,8,2);break
  }
  case 'thierry':aim([-15.4-.65*t,.66,3.7+u*3.3],[-18.3+.45*t,.84,0],42+u*14,2.8,4);break
  case 'peno':aim([8.45+t*.7,1.64,1.43],[19.79,.95,.21],32+u*21,16,2);break
  case 'douala':case 'rio':case 'paris':
    if(id==='paris')aim([t*3-3,2.1,-2],[t*4-1,2.5,-17],47+u*7,15,2)
    else if(id==='douala')aim([t*3-4,3.1,4.2-u*1.5],[t*4-1,1.33,19],42+u*9,16,2)
    else aim([6-2*t,5.9-t*.96,1.98],[t*3,1.45,15],48+u*6,19,2)
    break
  case 'soir':aim(u?[5.8+.32*x,2.55,-17.5]:[x*.6+1.3,2.75,-16.6],[x+.34,.76,-.8],30+u*6,5,9);break
  case 'dos':aim([x-2.75-t,1.49,z-2.54],[x+1.2+3*t,.96,-.72],43+u*15,10,3);break
  case 'trio':{
    const r=s.rigs[0].entity.getPosition()
    aim([r.x+.87-1.72*t,.79+t*.25,r.z+(u?9.8:4.55)],[r.x,1.17,r.z-.36],u?48:34,.72,8,(u?9.8:4.55)+.99*(1-ease(t)))
    break
  }
  }
 }
 if(!shot.hud)window.shotCamera=lens
 function draw(delta,preview){
   const opts={quiet:false,view:1,approach:m.spot?.strike>0?Math.max(0,1-(m.spot.strike-m.spot.tick)/72):0}
   if(m.phase==='goal')Object.assign(opts,{preview:preview??Math.max(.001,(i-goalAt-1)/120),previewVariant:4})
   s.frame(m,delta,opts)
   s.ring.enabled=s.partnerRing.enabled=false
   if(id==='trio'||id==='tonnerre'&&m.phase==='goal')lens()
   if(id==='filet'){
    const b=s.ball.getPosition()
    aim([23.52,1.83,3.38],[b.x,b.y,b.z],21+(portrait?9:0),.48,10)
   }
 }
 for(;i<offset;){tick();if(!shot.hud&&i%2===0&&(!q||i>850))draw(1/60)}
 window.nextImage=async(frame,keep)=>{
  n=frame
  if(id==='filet'){
    // La physique reste à 120 Hz. La courbe continue de déformation et la rotation
    // du ballon sont évaluées entre deux pas, toutes les 1/240 s de jeu.
    if(!(n%2))tick()
    draw(1/240,(n+1)/240)
  }else{
    tick();tick()
    if(!shot.hud)draw(1/60)
  }
  app.autoRender=false;app.renderNextFrame=false
  if(keep){
   post?.update();app.render()
   if(shot.hud){
    for(const anim of document.getAnimations()){if(anim.playState!=='finished'){anim.pause();anim.currentTime=500+n*1000/60}}
   }else{
    ctx.drawImage(pitch,0,0)
    if(!['trio','filet','peno'].includes(id))ctx.drawImage(document.querySelector('#effects'),0,0,c.width,c.height)
    const transfer=new Promise((resolve,reject)=>c.toBlob(blob=>blob?resolve(blob):reject(Error('Image absente')),'image/png'))
       .then(blob=>fetch(secret+frame,{method:'POST',body:blob})).then(r=>{if(!r.ok)throw Error('Export refusé')})
    pending.push(transfer)
    if(pending.length>=4)await pending.shift()
   }
  }
  if(n===shot.frames-1)return {events:events.slice(-16),result:m.spot?.result,score:m.score,goalAt,size:[c.width,c.height]}
 }
 window.flushPNG=()=>Promise.all(pending)
}
