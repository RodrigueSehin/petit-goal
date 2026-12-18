// Mesures optiques dans le moteur du match. Ces accroches Vite restent locales à ce test.
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {realpathSync,mkdirSync,readFileSync,writeFileSync,mkdtempSync,rmSync,readdirSync,statSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {deflateSync,inflateSync} from 'node:zlib'
const option=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i<0?fallback:process.argv[i+1]}
const root=resolve(option('root','.')),out=resolve(option('out','docs/renders/mesures'))
const source=option('avant'),reference=resolve(option('reference',join(root,'scripts/silhouette-v7.json')))
const png=(key,data)=>writeFileSync(join(out,key+'.png'),Buffer.from(data.split(',')[1],'base64'))
const bytes=folder=>readFileSync(join(folder,'public/models/motion.glb'))
const sha=folder=>createHash('sha256').update(bytes(folder)).digest('hex')
const desktop={width:1920,height:1080},phone={width:390,height:844}
mkdirSync(out,{recursive:true})
const plugin={name:'mesures-pixels',enforce:'pre',transform(src,id){
  if(id.endsWith('/src/scene.ts'))return src.replace('preserveDrawingBuffer:false','preserveDrawingBuffer:true')
    .replace('return {app,frame,showcase','return {cam,rigs,sun,pc,app,frame,showcase')
  if(id.endsWith('/src/main.ts'))return src.replace(/\.then\(async scene=>\{/,s=>s+`
    scene.app.autoRender=false
    window.measureScene={scene,Match}
    return
  `)
  if(id.endsWith('/src/shirtPrint.ts'))return src
    .replace('fabric=mix(fabric,mark,','if(pgId>=0.)fabric=mix(fabric,mark,')
    .replace('context.strokeText(String(kit.number)', 'window.beforeNumber?.(context,i,x,y);context.strokeText(String(kit.number)')
    .replace('context.fillText(String(kit.number),x,y)','context.fillText(String(kit.number),x,y);window.afterNumber?.(context,i,x,y)')
}}
async function observe(browser,folder,viewport,test,params){
  const cache=mkdtempSync(join(tmpdir(),'pg-mesures-'))
  const models=join(folder,'public/models')
  const sizes=Object.fromEntries(readdirSync(models).filter(f=>f.endsWith('.glb')).map(f=>[f,statSync(join(models,f)).size]))
  const server=await createServer({root:folder,configFile:false,cacheDir:cache,plugins:[plugin],
    define:{__GLB_BYTES__:JSON.stringify(sizes)},logLevel:'error',
    server:{host:'127.0.0.1',port:0,open:false,hmr:false,fs:{allow:[folder,realpathSync('node_modules')]}}})
  let page
  try{
    await server.listen()
    page=await browser.newPage({viewport,hasTouch:viewport===phone,deviceScaleFactor:1})
    page.on('console',m=>{if(['error','log'].includes(m.type()))console.log(m.text().slice(0,400))})
    page.on('pageerror',err=>console.error(err.message))
    await page.goto(server.resolvedUrls.local[0])
    await page.waitForFunction(()=>window.measureScene!==undefined,null,{timeout:90000})
    await page.evaluate(initialize)
    return await page.evaluate(test,params)
  }finally{await page?.close();await server.close();rmSync(cache,{force:true,recursive:true})}
}
async function initialize(){
  const {scene:s,Match}=window.measureScene
  const {app,cam,rigs,sun,pc}=s
  await document.fonts.load('900 21px "Barlow Condensed"')
  const m=new Match({difficulty:1,control:'team',rule:'timed',seed:73,stadium:'biyem'})
  m.series.intro=false
  Object.assign(m.players[0],{fx:0,fz:-1,vx:0,vz:0})
  s.timeOfDay(false)
  const src=app.graphicsDevice.canvas
  const canvas=document.createElement('canvas'),w=canvas.width=src.width,h=canvas.height=src.height
  if(w!==innerWidth||h!==innerHeight)throw Error('Résolution réelle '+w+' x '+h)
  const context=canvas.getContext('2d',{willReadFrequently:true})
  const shot=()=>{
    app.render()
    context.drawImage(src,0,0)
    return context.getImageData(0,0,w,h).data
  }
  const capture=(effects=false)=>{
    if(effects)context.drawImage(document.getElementById('effects'),0,0,w,h)
    return canvas.toDataURL('image/png')
  }
  const compare=(on,off,width=w,dark=false,skip=null,bounds=null)=>{
    const pixels=[]
    let left=width,right=-1,top=h,bottom=-1
    for(let i=0;i<on.length;i+=4){
      const delta=Math.max(Math.abs(on[i]-off[i]),Math.abs(on[i+1]-off[i+1]),Math.abs(on[i+2]-off[i+2]))
      if(delta<12||skip?.has(i/4)||dark&&.2126*on[i]+.7152*on[i+1]+.0722*on[i+2]>=128)continue
      const x=(i/4)%width,y=Math.floor(i/4/width)
      if(bounds&&(x<bounds[0]||y<bounds[1]||x>bounds[2]||y>bounds[3]))continue
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
      pixels.push(i/4)
    }
    return {pixels,count:pixels.length,box:pixels.length?[left,top,right,bottom]:null,height:pixels.length?bottom-top+1:0}
  }
  const advance=()=>{
    for(let i=0;i<2;i++)s.frame(m,1/60,{view:0,quiet:true})
    app.autoRender=app.renderNextFrame=false
  }
  const freeze=()=>{sun.light.shadowUpdateMode=pc.SHADOWUPDATE_NONE}
  const unfreeze=()=>{sun.light.shadowUpdateMode=pc.SHADOWUPDATE_REALTIME}
  // Enveloppe 3D de P0, assez large pour laisser une marge autour du corps entier.
  // La passe ne doit pas attribuer à P0 les variations de rendu des autres joueurs.
  const bounds=(shirt=false)=>{
    const center=rigs[0].entity.getPosition()
    const v=[],radius=shirt?.4:.8
    for(const x of [-radius,radius])for(const y of (shirt?[.65,1.7]:[-.35,2.45]))for(const z of [-radius,radius])
      v.push(cam.camera.worldToScreen(new pc.Vec3(center.x+x,center.y+y,center.z+z)))
    const xs=v.map(p=>p.x),ys=v.map(p=>p.y)
    return [Math.floor(Math.min(...xs)),Math.floor(Math.min(...ys)),Math.ceil(Math.max(...xs)),Math.ceil(Math.max(...ys))]
  }
  window.test={s,m,cam,bounds,player:rigs[0].entity,w,h,shot,capture,compare,advance,freeze,unfreeze}
}
function silhouette(){
  const {cam,player,shot,capture,compare,advance,freeze}=window.test
  advance()
  shot();freeze()
  const on=shot(),image=capture()
  const noise=compare(on,shot())
  if(noise.count)console.log('Pixels variables exclus',noise.count)
  const camera=[...cam.getPosition().toArray(),...cam.getRotation().toArray(),cam.camera.fov]
  const bounds=window.test.bounds()
  player.enabled=false
  const diff=compare(on,shot(),undefined,false,new Set(noise.pixels),bounds)
  if(!diff.box||diff.box.some((v,i)=>v===bounds[i]))throw Error('Silhouette incomplète')
  return {image,camera,variable:noise.count,...diff}
}
function mobile(){
  const {cam,player,shot,capture,compare,advance,freeze}=window.test
  let previous,hud=null
  const patch=(c,x,y)=>c.getImageData(x-20,y-20,40,40).data
  window.beforeNumber=(c,id,x,y)=>{if(!id)previous=patch(c,x,y)}
  window.afterNumber=(c,id,x,y)=>{
    if(id)return
    const {height,count}=compare(patch(c,x,y),previous,40)
    hud={height,count,x,y}
  }
  advance()
  shot();freeze()
  const on=shot(),image=capture(),overlay=capture(true)
  const mesh=['Jersey','JerseyLow'].map(s=>player.findByName('P0_'+s)).find(e=>e.enabled).render.meshInstances[0]
  const number=mesh.getParameter('pgId').data
  mesh.setParameter('pgId',-1)
  const removed=shot()
  mesh.setParameter('pgId',number)
  const noise=compare(on,shot())
  if(noise.count)console.log('Pixels variables exclus',noise.count)
  const {count,box,height}=compare(on,removed,undefined,false,new Set(noise.pixels),window.test.bounds(true))
  return {image,overlay,number,count,box,height,hud,variable:noise.count}
}
function packed(result,folder){
  const {image,pixels,...meta}=result
  const mask=Buffer.alloc(desktop.width*desktop.height)
  for(const p of pixels)mask[p]=1
  if(!pixels.length)throw Error('Silhouette vide')
  return {...meta,...desktop,glb:sha(folder),mask:deflateSync(mask).toString('base64')}
}
function overlap(before,after){
  if(before.width!==after.width||before.height!==after.height||before.camera.some((x,i)=>Math.abs(x-after.camera[i])>.00001))
    throw Error('Cadrages incompatibles')
  const [a,b]=[before,after].map(m=>inflateSync(Buffer.from(m.mask,'base64')))
  let union=0,intersection=0
  for(let i=0;i<a.length;i++){union+=a[i]|b[i];intersection+=a[i]&b[i]}
  if(a.length!==b.length||a.length!==desktop.width*desktop.height||!union)throw Error('Masque de référence invalide')
  return {before:before.count,after:after.count,intersection,union,iou:intersection/union,
    box:after.box,variable:after.variable}
}
// Le GLB exporte les faces intérieures dans l'ordre du patron, après les faces extérieures.
// Les métadonnées de boucle déterminent la zone étudiée avant toute déformation.
function panels(folder){
  const b=bytes(folder)
  const gltf=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
  return Object.fromEntries(['Jersey','Shorts'].map(part=>[part,gltf.meshes.find(m=>m.name==='P0_'+part).extras]))
}
function openings(spec){
  const {cam,player,shot,capture,compare,advance,freeze,unfreeze}=window.test
  advance()
  const {x,z}=player.getPosition()
  const results={},images={}
  // Six ouvertures, quatre positions de la même caméra de terrain.
  const views=[
    ['col',.80,2.04,0,1.37,[['col','Jersey',/^torse(?:9|1[0-2])$/]]],
    ['mancheL',-.98,.38,.62,1.14,[['mancheL','Jersey',/^mancheL[2-6]$/]]],
    ['mancheR',.98,.38,.62,1.14,[['mancheR','Jersey',/^mancheR[2-6]$/]]],
    ['bas',0,.07,1.19,.79,[['ourlet','Jersey',/^torse[0-3]$/],['shortL','Shorts',/^shortL[2-6]$/],['shortR','Shorts',/^shortR[2-6]$/]]]
  ]
  for(const [view,dx,eye,distance,aim,tests] of views){
    cam.setPosition(x+dx,eye,z-distance)
    cam.lookAt(x,aim,z)
    cam.camera.fov=37
    unfreeze();shot();freeze()
    const on=shot()
    images[view]=capture()
    const noise=new Set(compare(on,shot()).pixels)
    for(const [label,part,pattern] of tests){
      const {counts,loops}=spec[part]
      if(counts[0]!==counts[1])throw Error('Doublure et patron non appariés')
      const region=new Set(Object.entries(loops).filter(([key])=>pattern.test(key)).flatMap(([,a])=>a))
      const mesh=player.findByName('P0_'+part).render.meshInstances[0].mesh
      const ib=mesh.indexBuffer[0],original=new Uint16Array(ib.numIndices)
      ib.readData(original)
      const modified=original.slice()
      const xyz=[]
      mesh.getPositions(xyz)
      const center=(i,k)=>(xyz[3*original[i]+k]+xyz[3*original[i+1]+k]+xyz[3*original[i+2]+k])/3
      let faces=0
      for(let i=0;i<counts[0]*3;i+=3){
        if(!original.subarray(i,i+3).every(v=>region.has(v)))continue
        const j=counts[0]*3+i
        if(Math.hypot(...[0,1,2].map(k=>center(i,k)-center(j,k)))>.009)throw Error('Ordre des faces incompatible')
        modified[j+1]=modified[j+2]=modified[j]
        faces++
      }
      if(!faces)throw Error('Aucune face pour '+label)
      ib.writeData(modified,modified.length)
      const off=shot()
      ib.writeData(original,original.length)
      const {box,count}=compare(on,off,undefined,true,noise)
      results[label]={view,faces,box,count,variable:noise.size}
      console.log('Doublure',label,JSON.stringify(results[label]))
    }
  }
  return {results,images}
}

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,args:['--enable-unsafe-swiftshader','--enable-webgl','--no-first-run']})
try{
  const report={chromium:browser.version(),glb:sha(root)}
  if(source){
    const result=await observe(browser,resolve(source),desktop,silhouette)
    png('avant',result.image)
    const ref=packed(result,resolve(source))
    console.log('Avant',ref.count,ref.box)
    writeFileSync(join(out,'silhouette-v7.json'),JSON.stringify(ref,null,2)+'\n')
  }
  const before=JSON.parse(readFileSync(source?join(out,'silhouette-v7.json'):reference,'utf8'))
  const now=await observe(browser,root,desktop,silhouette)
  png('apres',now.image)
  report.silhouette=overlap(before,packed(now,root))
  console.log('Silhouette',report.silhouette)
  if(!now.box||now.box[2]-now.box[0]>180||now.box[3]-now.box[1]>280)throw Error('Variation hors silhouette')
  const {image,overlay,...number}=await observe(browser,root,phone,mobile)
  png('dossard',image)
  png('rappel',overlay)
  report.number=number
  console.log('Dossard',number)
  if(number.box&&(number.box[2]-number.box[0]>30||number.height>30))throw Error('Variation hors dossard')
  const {results,images}=await observe(browser,root,desktop,openings,panels(root))
  report.openings=results
  for(const [key,data] of Object.entries(images))png(key,data)
  writeFileSync(join(out,'mesures.json'),JSON.stringify(report,null,2)+'\n')
  if(report.silhouette.iou>.9||report.number.height<14||Object.values(results).some(r=>r.count<50))process.exitCode=1
}finally{await browser.close()}
