import '@fontsource/anton/latin-400.css'
import {createScene} from '../../src/scene.ts'
import {squads} from '../../src/squads.ts'
import {decisif} from '../../src/vfx/familles/buts-regles.ts'
import {simulation} from './sim8.mjs'
const el=id=>document.getElementById(id)
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v))
function board(ctx,m,shot){
  const [home,away]=shot.teams.map(id=>squads[id])
  ctx.save();ctx.scale(devicePixelRatio,devicePixelRatio)
  ctx.translate(108,62);ctx.transform(1,0,-.075,1,0,0)
  ctx.fillStyle='#031c25';ctx.beginPath();ctx.roundRect(-4,-4,316,65,11);ctx.fill()
  ctx.font='23px Anton';ctx.textAlign='center';ctx.textBaseline='middle'
  for(const [team,index] of [[home,0],[away,1]]){
    const x=index*185
    ctx.fillStyle=team.primary;ctx.fillRect(x,0,123,53)
    ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#041d2b';ctx.fillStyle='#fffdf1'
    const name=team.short.toUpperCase()
    ctx.strokeText(name,x+61,28,108);ctx.fillText(name,x+61,28,108)
    ctx.fillStyle='#fffae5';ctx.fillRect(123+index*32,0,30,53)
    ctx.fillStyle='#041d2b';ctx.fillText(m.score[index],138+32*index,28)
  }
  ctx.restore()
}

window.take=async({shot,route,mode,pass,from=0,to=shot.frames})=>{
  const {view,id,frames,offset=0,rate=2,light}=shot
  const game=view==='game',cup=view==='cup',cheer=view==='cheer',alternate=pass==='B'
  const pitch=el('pitch'),fx=el('effects')
  for(const canvas of [pitch,fx])Object.assign(canvas.style,{width:'1920px',height:'1080px'})
  window.filmTop=game
  const sim=simulation(shot),{m}=sim
  const s=await createScene(pitch,()=>{})
  const {pc,app,cam,ball,vfx}=s
  await document.fonts.load('23px Anton')
  if(vfx.quality.tier!=='high'||document.documentElement.lang!=='en')throw Error('Wrong quality or language')
  s.timeOfDay(typeof light==='number'?light:({day:0,afternoon:.5,dusk:1})[light])
  for(let j=0;j<60;j++)app.fire('update',.08)
  if(cup){
    const t=s.podium.prepare()
    for(let j=0;j<500&&!t.ready;j++)await new Promise(r=>setTimeout(r,20))
    if(!t.ready)throw Error('Cup GLB')
  }
  ball.render.meshInstances[0].mesh=pc.Mesh.fromGeometry(app.graphicsDevice,new pc.SphereGeometry({radius:.5,latitudeBands:96,longitudeBands:144}))
  const c=document.createElement('canvas'),probe=document.createElement('canvas')
  c.width=pitch.width;c.height=pitch.height
  const ctx=c.getContext('2d',{alpha:false}),read=probe.getContext('2d',{willReadFrequently:true})
  const post=(!game&&view!=='penalty')?new pc.CameraFrame(app,cam.camera):null
  if(post){
    post.rendering.samples=4
    Object.assign(post.dof,{enabled:true,nearBlur:false,focusRange:4,blurRadius:2,highQuality:true})
    post.bloom.intensity=light==='dusk'?.035:.012;post.update()
  }
  let n=0,last,track
  const v=new pc.Vec3(),pt=new pc.Vec3(),right=new pc.Vec3()
  function lens(){
    if(view==='penalty'&&alternate){
      cam.translate(0,.35,-3.5)
      cam.lookAt(m.pitch.halfLength-4,1.3,0)
    }
    if(game||view==='penalty'||cup||cheer)return
    const a=shot.camera||{},p=ball.getPosition(),u=n/frames
    const gain=alternate?1.15:1
    const speed=Math.hypot(m.ball.vx,m.ball.vz)
    if(!track)track={x:p.x,z:p.z}
    track.x+=(p.x-track.x)*.36;track.z+=(p.z-track.z)*.36
    const x=track.x,z=track.z
    const d=(a.distance??5.2)*gain,h=(a.height??1.1)+(alternate?.45:0)
    const f=a.fov??42,dx=(a.dx??-1)+(alternate?.7:0)
    const y=(a.aimY??.87)+Math.max(0,p.y-.65)*.74
    const aim=(eye,target,fov,focus=4,blur=2)=>{
      cam.camera.fov=fov;cam.setPosition(...eye);cam.lookAt(...target)
      post.dof.focusDistance=cam.getPosition().distance(p)
      post.dof.focusRange=focus;post.dof.blurRadius=blur
    }
    if(view==='net'){
      const side=Math.sign(p.x)
      const move=.25*u
      aim([side*(m.pitch.halfLength-(alternate?4:2.85)+move),(alternate?1.39:1.18)+.18*u,alternate?2.56:1.8],[p.x,p.y,p.z],alternate?39:44,2.85,2)
    }else if(view==='back'){
      aim([x-d,h+Math.max(0,p.y-1)*.78,z+dx],[x+1.2,y,z],f,5,2)
    }else if(view==='macro'){
      const pull=clamp((n-145)/65,0,1)
      const arc=pull*pull*(3-2*pull)
      aim([x+dx,h+.36*Math.max(0,p.y-.4),z+d+arc*1.35],[x-.13+arc*.38,a.aimY+Math.max(0,p.y-.32),z],f,1.65,3)
    }else{
      const lead=shot.section==='stadiums'?.42:clamp(m.ball.vx*.008,-.24,.24)
      aim([x+dx,h+Math.max(0,p.y-.85)*.45,z+d],[x+lead,y,z],f,view==='low'?2.4:4,2)
    }
  }
  window.cadre=lens
  const trace=[],pending=[],picks=Array.from({length:9},(_,i)=>Math.round(i*(frames-1)/8))
  function advance(to){
    const batch=[]
    while(sim.time<to){sim.tick();batch.push(...m.events)}
    if(batch.length)m.events.splice(0,m.events.length,...batch)
  }
  function draw(dt){
    app.scene.immediate.onPostRender()
    if(cup){
      s.ceremony(m,(shot.begin||2)+n/60+(alternate?.36:0),false)
      s.rigs[2].entity.enabled=s.shadows[2].enabled=false
    }else{
      s.frame(m,dt,{view:1,quiet:false,charge:sim.charge,
        approach:m.spot?.strike>0?clamp(1-(m.spot.strike-m.spot.tick)/72,0,1):0,
        ...(sim.goalAt>=0&&m.phase==='goal'?{preview:Math.max(.001,(sim.time-sim.goalAt-1)/120),previewVariant:alternate?2:4}:{})})
      s.partnerRing.enabled=false
      if(!game)s.ring.enabled=false
    }
    app.autoRender=false;app.renderNextFrame=false
  }
  const check=(x,y,r)=>{
    const d=Math.max(6,Math.ceil(r*2)+4)
    const sx=Math.round(x-d/2),sy=Math.round(y-d/2)
    probe.width=probe.height=d
    const pixels=source=>{read.drawImage(source,-sx,-sy);return read.getImageData(0,0,d,d).data}
    const on=pixels(c)
    vfx.visible(false);app.render();const off=pixels(pitch);vfx.visible(true)
    let changed=0,all=0
    for(let j=0;j<d;j++)for(let k=0;k<d;k++){
      if((k+.5+sx-x)**2+(j+.5+sy-y)**2>r*r)continue
      const i=(j*d+k)*4;all++
      if(Math.max(Math.abs(on[i]-off[i]),Math.abs(on[i+1]-off[i+1]),Math.abs(on[i+2]-off[i+2]))>40)changed++
    }
    return changed/Math.max(all,1)
  }
  let margin=1,peak=0
  if(cup){
    s.frame(m,1/60,{view:1})
    for(let j=0;j<Math.round(shot.begin*60);j++)s.ceremony(m,j/60,false)
  }else for(let i=0;i<offset;){
    const before=i;i=Math.min(offset,i+2);advance(i)
    if(view!=='penalty'||i>offset-100)draw((i-before)/120)
  }
  for(n=0;n<frames;n++){
    const keep=n>=from&&n<to&&(mode==='master'||picks.includes(n)||mode==='motion')
    if(!cup)advance(offset+Math.round((n+1)*rate))
    draw(rate/120)
    const held=vfx.feel.held&&!cup
    let row={n,phase:m.phase,held,owner:m.owner}
    if(!cup&&!cheer&&ball.enabled){
      const p=ball.getPosition(),r=ball.getLocalScale().x*.5
      cam.camera.onAppPrerender()
      cam.camera.worldToScreen(p,pt,c.width,c.height)
      cam.camera.worldToScreen(v.copy(cam.right).mulScalar(r).add(p),right,c.width,c.height)
      const x=pt.x,y=pt.y,radius=Math.hypot(pt.x-right.x,pt.y-right.y)
      const edge=Math.min((Math.min(x,c.width-x)-radius)/c.width,(Math.min(y,c.height-y)-radius)/c.height)
      margin=Math.min(margin,edge)
      Object.assign(row,{x,y,r:radius,edge})
    }
    if(keep){
      app.render()
      ctx.drawImage(pitch,0,0)
      if(!cup)ctx.drawImage(fx,0,0,c.width,c.height)
      if(!held&&row.r&&(n%3===0||mode!=='master'||m.phase!=='play')){
        row.cover=check(row.x,row.y,row.r);peak=Math.max(peak,row.cover)
      }
      if(game)board(ctx,m,shot)
      const url=route+n
      const work=new Promise((ok,bad)=>c.toBlob(blob=>blob?ok(blob):bad(Error('PNG')),'image/png'))
        .then(blob=>blob.arrayBuffer()).then(body=>fetch(url,{method:'POST',body})).then(r=>{if(!r.ok)throw Error('Transfer')})
      pending.push(work)
      if(pending.length>=2)await pending.shift()
    }
    trace.push(row)
  }
  await Promise.all(pending)
  return {size:[c.width,c.height],id,pass,trace,picks,margin,peak,events:sim.events,
    score:m.score,decisive:decisif(m),quality:vfx.quality.tier,lang:document.documentElement.lang}
}
