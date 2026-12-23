// Hors production. Banc de prises de vues des personnages : planches fixes,
// films de 5 s, ralentis, côte à côte et planches-contact.
// Le greffon ne vit que sur le serveur Vite local du tournage. Il remplace
// l'entrée du jeu par un amorçage minimal et expose la caméra et les
// personnages de src/scene.ts. Rien de tout cela n'est livré.
//
//   node scripts/personnages.mjs --tag avant
//   node scripts/personnages.mjs --tag apres --seulement plongeon
//   node scripts/personnages.mjs --lot cote-a-cote
//   node scripts/personnages.mjs --lot apercu --tag apres --seulement tacle --fenetre 1,2.5
// Mode d'emploi et mesures : docs/renders/README.md, section « Personnages ».
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import sharp from 'sharp'
import {mkdirSync,existsSync,writeFileSync,readFileSync,mkdtempSync,rmSync,readdirSync,realpathSync,statSync} from 'node:fs'
import {join,resolve,basename} from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'

const argv=process.argv.slice(2)
const arg=(k,d)=>{const i=argv.indexOf('--'+k);return i<0||i+1>=argv.length?d:argv[i+1]}
const flag=k=>argv.includes('--'+k)
if(flag('aide')||flag('help')){
  console.log(`Banc de prises de vues des personnages.
  --root <dossier>      copie du dépôt à filmer (défaut : dossier courant)
  --tag <nom>           avant, apres ou libre (défaut : apres)
  --out <dossier>       défaut docs/renders/personnages
  --lot <liste>         planches,films,ralentis,apercu,cote-a-cote (défaut : les quatre premiers)
  --seulement <motif>   un film ou une planche : « plongeon », « j0-col », « cheveux-* »
  --suite               ne refait pas les fichiers présents
  --decor               garde le quartier et le public (plus lent, fichiers plus lourds)
  --taille <LxH>        taille des films (défaut 960x540, 640x360 si un film dépasserait 3 min)
  --vignettes <n>       vignettes par planche-contact (défaut 12)
  --fenetre <a,b>       planche-contact limitée à l'intervalle a..b en secondes
  --gauche/--droite     tags comparés par cote-a-cote (défaut avant et apres)
  --cam <az,d,h,y>      autre caméra pour les films : azimut en degrés, distance, hauteur, hauteur visée
  --debit <n>           plafond de débit des films (défaut 950k)
  --qualite <n>         qualité WebP des planches côte à côte (défaut 82)
  --leger               force le niveau de détail léger (tenues basses) ; fichiers suffixés « -leger »
  --effets              garde les effets du jeu (src/vfx : poussière, impacts, éclats) ; masqués par défaut,
                        ils couvrent les appuis et le gardien dans les gros plans
  --images              garde les images des films dans apercus/<tag>/<film>-images/
  --journal             écrit l'état de Match image par image dans apercus/<tag>/<film>.json
  --sans-police         étiquettes dessinées sans police système`)
  process.exit(0)
}
const root=resolve(arg('root','.')),tag=arg('tag','apres'),out=resolve(arg('out','docs/renders/personnages'))
const lots=arg('lot','planches,films,ralentis,apercu').split(',')
for(const l of lots)if(!['planches','films','ralentis','apercu','cote-a-cote','tout'].includes(l))throw Error('Lot inconnu : '+l)
const has=k=>lots.includes(k)||lots.includes('tout')&&k!=='cote-a-cote'
const motifs=arg('seulement','').split(',').filter(Boolean)
  .map(m=>new RegExp('^'+(m.includes('*')?m:'*'+m+'*').split('*').map(s=>s.replace(/[.+?^${}()|[\]\\]/g,'\\$&')).join('.*')+'$'))
const wanted=name=>!motifs.length||motifs.some(r=>r.test(name))
const resume=flag('suite')
// Niveau léger forcé : les fichiers portent « -leger », les prises ordinaires ne changent pas.
const leger=flag('leger'),suffixe=leger?'-leger':''
const dir=(...parts)=>{const d=join(out,...parts);mkdirSync(d,{recursive:true});return d}
const seconds=t=>((Date.now()-t)/1000).toFixed(1)+' s'
const cache=mkdtempSync(join(tmpdir(),'pg-banc-'))

// ───────────────────────────── serveur et greffon ─────────────────────────────
const hooked={scene:false,entry:false}
const html=existsSync(join(root,'index.html'))?readFileSync(join(root,'index.html'),'utf8'):''
const entry=/<script[^>]*type="module"[^>]*src="([^"]+)"/.exec(html)?.[1]??'/src/main.ts'
const handles=['cam','rigs','shadows','ball','ballShadow','lostBall','ring','partnerRing','frames','neighborhood','players']
const plugin={name:'banc-personnages',enforce:'pre',transform(src,id){
  const file=id.split('?')[0]
  if(file.endsWith('/src/scene.ts')){
    // Dernier « return {…app…frame…} » : la valeur rendue par createScene.
    const all=[...src.matchAll(/return\s*\{(?=[^{}]*\bapp\b)(?=[^{}]*\bframe\b)/g)]
    if(!all.length)return
    const at=all.at(-1).index+all.at(-1)[0].length
    hooked.scene=true
    const soft=n=>n+':typeof '+n+"!=='undefined'?"+n+':undefined'
    return src.slice(0,at)+'__banc:{'+handles.map(soft).join(',')+'},'+src.slice(at).replace('preserveDrawingBuffer:false','preserveDrawingBuffer:true')
  }
  if(file.endsWith(entry.replace(/^\.?\//,'/'))){
    hooked.entry=true
    // Système d'effets, s'il existe dans la copie filmée (absent avant la fusion avec main). Import statique :
    // un import dynamique chargerait une seconde copie du module, sans l'instance de la scène.
    const vfx=existsSync(join(root,'src/vfx/index.ts'))
    return (vfx?"import * as vfx from '/src/vfx/index.ts'\n":'const vfx=null\n')+`import {createScene} from '/src/scene.ts'
import {Match} from '/src/match.ts'
import * as squads from '/src/squads.ts'
const style=document.createElement('style')
style.textContent='html,body{margin:0;overflow:hidden;background:#000}body>*:not(canvas){visibility:hidden}'
document.head.append(style)
window.banc={Match,squads,vfx}
try{
  const scene=await createScene(document.getElementById('pitch')??document.querySelector('canvas'),()=>{})
  if(scene?.app)scene.app.autoRender=false
  window.banc.scene=scene??{}
}catch(e){window.banc.error=String(e?.stack??e)}`
  }
}}
let server,browser,address
async function studio(){
  if(browser)return
  if(!existsSync(join(root,'src/scene.ts')))throw Error('Pas de src/scene.ts dans '+root+' (--root attend une copie du dépôt)')
  if(!existsSync(join(root,'node_modules')))throw Error(root+' n’a pas de node_modules : relie celui du dépôt (ln -s …/node_modules '+join(root,'node_modules')+')')
  server=await createServer({root,cacheDir:join(cache,'vite'),plugins:[plugin],logLevel:'error',
    server:{host:'127.0.0.1',port:0,open:false,hmr:false,fs:{allow:[root,join(root,'node_modules'),'node_modules'].filter(existsSync).map(d=>realpathSync(d))}}})
  await server.listen()
  address=server.resolvedUrls.local[0]
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true,
    args:['--enable-unsafe-swiftshader','--enable-webgl','--no-first-run','--disable-background-networking','--disable-component-update','--disable-sync']})
}
let page
// Une page neuve par prise : aucun état de foulée, de tissu ou d'horloge ne
// passe d'un film à l'autre, donc « --seulement » rend la même image que la série.
async function fresh(width,height){
  await studio()
  await page?.close()
  page=await browser.newPage({viewport:{width,height}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|Failed to load resource/.test(m.text()))errors.push(m.text())})
  await page.goto(address)
  try{
    await page.waitForFunction(()=>window.banc?.scene||window.banc?.error,null,{timeout:120000})
  }catch{
    if(!hooked.entry)throw Error('Greffon : l’entrée '+entry+' de index.html n’a pas été servie, le banc ne peut pas s’amorcer.')
    throw Error('La scène ne s’est pas chargée en 120 s. '+errors.slice(0,3).join(' | '))
  }
  if(!hooked.scene)throw Error('Greffon : aucun « return {…app…frame…} » trouvé dans src/scene.ts. Le banc a besoin que createScene rende app et frame.')
  const state=await page.evaluate(()=>{
    const b=window.banc,h=b.scene?.__banc
    return {error:b.error,frame:typeof b.scene?.frame,app:!!b.scene?.app,cam:!!h?.cam?.camera,
      rigs:Array.isArray(h?.rigs)?h.rigs.filter(r=>r?.entity).length:0,match:typeof b.Match,squads:typeof b.squads?.setSquads}
  })
  if(state.error)throw Error('createScene a échoué : '+state.error.slice(0,400))
  const missing=[!state.cam&&'cam (la caméra de la scène)',state.rigs<6&&'rigs[i].entity (les personnages)',state.frame!=='function'&&'frame',!state.app&&'app',state.match!=='function'&&'Match (src/match.ts)'].filter(Boolean)
  if(missing.length)throw Error('Greffon : introuvable dans src/scene.ts → '+missing.join(', ')+'. Vérifie les noms locaux de createScene.')
  const [az,d,h,y]=arg('cam','').split(',').map(Number)
  await page.evaluate(kit,{decor:flag('decor'),leger,effets:flag('effets'),cam:Number.isFinite(y)?{az,d,h,y}:null})
  return page
}
const bytes=data=>Buffer.from(data.slice(data.indexOf(',')+1),'base64')

// ───────────────────────────── côté page ─────────────────────────────
// Tout ce qui suit s'exécute dans Chrome. Seules dépendances : rigs[i].entity,
// rigs[i].head (ou l'os Head), les positions monde, Match et frame.
function kit(options){
  const B=window.banc,S=B.scene,app=S.app,H=S.__banc
  const {cam,rigs}=H,shadows=H.shadows??[]
  // Les effets du jeu sont masqués : le banc filme les personnages, et de près la poussière couvre les appuis.
  if(!options.effets)B.vfx?.instance?.visible(false)
  // --leger : chaque appel du jeu ou du banc au niveau de détail demande le niveau léger.
  if(options.leger)for(const r of rigs)if(r?.lod){const lod=r.lod;r.lod=()=>lod(true)}
  const rad=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  const bone=(i,...names)=>{
    const e=rigs[i].entity
    for(const n of names){const f=e.findByName('P'+i+'_'+n)??e.findByName(n);if(f)return f}
    return null
  }
  const at=node=>{const p=node.getPosition();return {x:p.x,y:p.y,z:p.z}}
  const mid=(a,b,k=.5)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k})
  // Repères du corps, avec repli quand un os change de nom.
  function landmarks(i){
    const root=at(rigs[i].entity)
    const headNode=rigs[i].head??bone(i,'Head','Tete')
    const head=headNode?at(headNode):{x:root.x,y:root.y+1.5,z:root.z}
    const joint=s=>bone(i,'Arm'+s,'UpperArm'+s,'Shoulder'+s,'Clavicle'+s)
    const l=joint('L'),r=joint('R')
    const shoulders=l&&r?mid(at(l),at(r)):{x:head.x,y:head.y-.2,z:head.z}
    const neck=bone(i,'Neck','Neck1','NeckBase','Cou')
    const collar=neck?mid(at(neck),shoulders,.35):mid(shoulders,head,.3)
    const arm=s=>{
      const a=joint(s),f=bone(i,'Forearm'+s,'Elbow'+s,'LowerArm'+s)
      return a&&f?mid(at(a),at(f),.42):a?at(a):shoulders
    }
    return {root,head,shoulders,collar,armL:arm('L'),armR:arm('R'),body:{x:root.x,y:.93,z:root.z}}
  }
  // Le quartier et le public sont masqués par défaut : trois fois plus rapide
  // en rendu logiciel, fond calme, fichiers légers. Éclairage inchangé.
  let town
  function backdrop(){
    if(options.decor)return
    if(H.neighborhood)H.neighborhood.enabled=false
    if(!town||!town.parent)town=app.root.children.find(c=>c!==H.players&&c!==H.neighborhood&&c.findByName&&(c.findByName('Les tribunes')||c.findByName('Quartier')))
    if(town)town.enabled=false
  }
  function match(control='solo'){
    const m=new B.Match({difficulty:1,control,rule:'timed',seed:73,stadium:'biyem'})
    if(m.series)m.series.intro=false
    return m
  }
  const far=[[-15,-10.6],[-11,-10.6],[-7,-10.6],[7,-10.6],[11,-10.6],[15,-10.6],[-3,-10.6],[3,-10.6]]
  // Hors du plan, les autres joueurs sont figés par le mode entraînement de
  // Match. Les gestes filmés restent ceux du jeu.
  function freeze(m,free){
    m.training=true
    m.kickoffPending=false
    for(const q of m.players){
      const on=free.includes(q.id)
      if(m.trainingSpeed)m.trainingSpeed[q.id]=on?1:0
      if(on)continue
      Object.assign(q,{x:far[q.id][0],z:far[q.id][1],vx:0,vz:0,dx:0,dz:0,fx:0,fz:1,think:9})
    }
  }
  function place(p,x,z,fx=1,fz=0){Object.assign(p,{x,z,vx:0,vz:0,dx:0,dz:0,fx,fz})}
  // keep : le niveau de détail reste celui que frame a choisi (films de match).
  function show(cast,ball,keep=false){
    for(const [i,r] of rigs.entries()){
      if(cast&&!cast.includes(i)){r.entity.enabled=false;if(shadows[i])shadows[i].enabled=false}
      else if(r.entity.enabled&&!keep)r.lod?.(false)
    }
    for(const k of ['ring','partnerRing'])if(H[k])H[k].enabled=false
    if(!ball)for(const k of ['ball','ballShadow','lostBall'])if(H[k])H[k].enabled=false
    backdrop()
  }
  function render(type,quality){
    app.autoRender=false;app.renderNextFrame=false
    app.render()
    return app.graphicsDevice.canvas.toDataURL(type,quality)
  }
  // Cadre une boîte w × h mètres autour d'un point, quel que soit le format.
  function aim(c,w,h,az,el,fov=37){
    const aspect=innerWidth/innerHeight,t=Math.tan(fov*rad/2)
    const d=Math.max(h/(2*t),w/(2*t*aspect))
    cam.camera.fov=fov
    cam.setPosition(c.x+d*Math.sin(az*rad)*Math.cos(el*rad),c.y+d*Math.sin(el*rad),c.z+d*Math.cos(az*rad)*Math.cos(el*rad))
    cam.lookAt(c.x,c.y,c.z)
  }

  // ── planches : une pose, puis le personnage tourne devant une caméra fixe.
  // La caméra reste du côté de la vue de jeu, la lumière ne change donc pas.
  // w × h : boîte cadrée en paysage ; pw : largeur cadrée en portrait.
  const views={
    'face':{yaw:0,on:'body',w:1.5,h:2.3,pw:1.25,el:4},
    'dos':{yaw:180,on:'body',w:1.5,h:2.3,pw:1.25,el:4},
    'profil':{yaw:90,on:'body',w:1.5,h:2.3,pw:1.25,el:4},
    'trois-quarts':{yaw:38,on:'body',w:1.5,h:2.3,pw:1.25,el:4},
    'epaules-face':{yaw:0,on:'shoulders',w:1.1,h:.7,pw:.8,el:7,dy:.03},
    'epaules-dos':{yaw:180,on:'shoulders',w:1.1,h:.7,pw:.8,el:7,dy:.03},
    'col':{yaw:14,on:'collar',w:.56,h:.44,pw:.44,el:12,dy:-.03},
    'manches':{yaw:52,on:'armR',w:.66,h:.62,pw:.5,el:6,dy:.03},
    'visage':{yaw:6,on:'head',w:.6,h:.7,pw:.46,el:2,dy:.17},
    'cheveux-profil':{yaw:90,on:'head',w:.84,h:.9,pw:.6,el:5,dy:.21},
    'cheveux-dos':{yaw:180,on:'head',w:.84,h:.9,pw:.6,el:5,dy:.21},
  }
  B.pose=({id,squads,pose})=>{
    B.squads.setSquads(squads[0],squads[1])
    S.timeOfDay?.(false)
    const m=match(),p=m.players[id]
    if(!p||!rigs[id])throw Error('Pas de joueur '+id)
    freeze(m,[id])
    const run=pose==='course'
    place(p,-9,run?-2.2:0,0,1)
    m.owner=-1;m.active=id
    if(run&&m.isKeeper?.(id))m.roaming=true
    const v=run?4.35:0,n=run?42:30
    for(let i=0;i<n;i++){
      p.vz=v;p.z+=v/60
      Object.assign(m.ball,{x:p.x,y:1.45,z:p.z+4.5,vx:0,vy:0,vz:0})
      S.frame(m,1/60,{view:0,quiet:true})
    }
    B.subject=id
    return true
  }
  B.view=name=>{
    const v=views[name.replace(/^course-/,'')],i=B.subject
    if(!v)throw Error('Vue inconnue '+name)
    rigs[i].entity.setEulerAngles(0,v.yaw,0)
    show([i],false)
    const c={...landmarks(i)[v.on]}
    c.y+=v.dy??0
    aim(c,innerWidth<innerHeight&&v.pw?v.pw:v.w,v.h,0,v.el)
    return render('image/png')
  }
  // Une famille de coupe par fichier : d'abord chez un joueur de champ.
  B.haircuts=()=>{
    const found=new Map(),list=B.squads.squads
    for(const keeper of [false,true])for(const club of list)for(const [slot,who] of club.players.entries()){
      if((slot===2)!==keeper||found.has(who.hair))continue
      found.set(who.hair,{hair:who.hair,squads:[club.id,club.id?0:1],id:[0,1,2,6][slot],who:who.name})
    }
    return [...found.values()].sort((a,b)=>a.hair.localeCompare(b.hair))
  }

  // ── films : une vraie Match à 120 Hz, des entrées écrites à l'avance.
  const N=(o={})=>({x:0,z:0,pass:false,shoot:false,sprint:false,swap:false,...o})
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  // Ballon rendu à un joueur resté hors champ, pour relancer l'action.
  function give(m,id){
    const q=m.players[id]
    m.owner=id;m.receiver=-1
    Object.assign(m.ball,{x:q.x+.5*q.fx,z:q.z+.5*q.fz,y:.18,vx:0,vy:0,vz:0})
  }
  // Le ballon libre qui s'éloigne est arrêté avant la ligne : ni but, ni
  // sortie, ni remise en jeu ne viennent déplacer les joueurs pendant la prise.
  function leash(m,c){
    const b=m.ball,X=m.pitch.halfLength,Z=m.pitch.halfWidth,gx=c.def.goal?.25:1.2
    if(c.def.leash===false||m.owner>=0||m.restartKind||m.phase!=='play')return
    const leaving=Math.abs(b.x)>X-gx&&b.x*b.vx>0||Math.abs(b.z)>Z-1.2&&b.z*b.vz>0
    if(leaving||c.def.reach&&dist(b,c.p)>c.def.reach){
      b.x=clamp(b.x,-X+gx,X-gx);b.z=clamp(b.z,-Z+1.2,Z-1.2)
      b.vx=b.vz=b.vy=0;b.y=.18;m.receiver=-1
    }
  }
  // Sans ballon : il attend loin devant, hors champ, et le regard le suit.
  function park(m,c,input){
    const p=c.p,l=Math.hypot(input.x,input.z)
    const hx=l>.2?input.x/l:p.fx,hz=l>.2?input.z/l:p.fz
    const X=m.pitch.halfLength,Z=m.pitch.halfWidth
    m.owner=-1;m.receiver=-1
    Object.assign(m.ball,{x:clamp(p.x+8*hx,-X+1.5,X-1.5),z:clamp(p.z+8*hz,-Z+1.5,Z-1.5),y:.18,vx:0,vy:0,vz:0})
  }
  const runner=(id,x,input,extra={})=>({id,ball:false,cam:{az:50,d:4.7,h:1.75,y:.9},
    setup(m,c){place(c.p,x,2);freeze(m,[id])},input,...extra})
  const shooter=3
  const PENALTY={shot:{u:.5,v:.3,power:.8},dive:{u:-1,v:0}}
  // Tir de l'adversaire figé, par la fonction de tir du jeu.
  function fire(m,aim){
    const q=m.players[shooter]
    if(m.owner!==shooter)give(m,shooter)
    m.shoot(q,aim,0)
  }
  const keeperShot=(m)=>{
    freeze(m,[2])
    place(m.players[shooter],-11.5,.4,-1,0)
    give(m,shooter)
  }
  const films={
    'repos':runner(0,-6,()=>N()),
    'marche':runner(1,-9,c=>c.t<.4?N():N({x:.31})),
    'course':runner(0,-13,c=>c.t<.4?N():N({x:1})),
    'sprint':runner(6,-15,c=>c.t<.4?N():N({x:1,sprint:true})),
    'freinage':runner(1,-17,c=>c.t<1.1?N({x:1,sprint:true}):c.t<2.5?N():c.t<3.8?N({x:1}):N(),{lead:1.2}),
    'demi-tour':runner(0,-10,c=>N({x:c.t<1.3||c.t>=3.2?1:-1,sprint:true}),{lead:1}),
    'conduite':{id:6,ball:true,cam:{az:50,d:5.6,h:1.9,y:.85},
      setup(m,c){place(c.p,-14,1);freeze(m,[6]);give(m,6)},
      input:c=>c.t<.3?N():c.t<1.6?N({x:1}):c.t<2.5?N({x:.8,z:.6}):c.t<3.4?N({x:.8,z:-.6}):N({x:1,sprint:true})},
    'passe':{id:0,ball:true,cam:{az:50,d:5.8,h:1.9,y:.85},reach:16,
      setup(m,c){place(c.p,-8,0);freeze(m,[0]);place(m.players[1],-1,8.5,-1,0);give(m,0)},
      input(c){
        const {m,t,p}=c,mate=m.players[1],dx=mate.x-p.x,dz=mate.z-p.z,l=Math.hypot(dx,dz)
        if(c.tick(2.1)&&m.owner===1)m.pass(mate,0)
        if(c.tick(.9)||c.tick(3.9))return N({x:dx/l,z:dz/l,pass:true})
        return t<.3?N():N({x:m.owner===0?.7:.45})
      }},
    'frappe':{id:0,ball:true,cam:{az:52,d:6,h:1.9,y:.9},reach:10,
      setup(m,c){place(c.p,3,1);freeze(m,[0]);place(m.players[1],11,9.5,-1,0);give(m,0)},
      input(c){
        const {m,t}=c
        if(c.tick(2)){give(m,1);m.pass(m.players[1],0)}
        if(c.tick(1.1))return N({x:1,z:.5,shoot:true})
        if(c.tick(3.9))return N({x:1,z:-.5,shoot:true})
        return t<.4?N():t<1.1?N({x:1}):t<2?N():N({x:m.owner===0?1:.3})
      }},
    'tacle':{id:0,ball:true,cast:[0,3],cam:{az:24,d:6.2,h:1.8,y:.8},reach:9,
      setup(m,c){place(c.p,-7,1);freeze(m,[0,3]);place(m.players[3],4,1.25,-1,0);give(m,3);c.step=0},
      input(c){
        const {m,t,p}=c,q=m.players[3],b=m.ball
        q.think=9
        // L'adversaire conduit vers le tacleur, puis va rechercher son ballon.
        if(c.step===3)q.dx=q.dz=0
        else if(m.owner===3){q.dx=c.step?-1.2:-3;q.dz=0}
        else{const l=dist(b,q)||1;q.dx=3.6*(b.x-q.x)/l;q.dz=3.6*(b.z-q.z)/l}
        if(t<.3)return N()
        const dx=b.x-p.x,dz=b.z-p.z,l=Math.hypot(dx,dz)||1
        if(c.step===0){
          if(m.owner===3&&l<2.35){c.step=1;c.mark=t;return N({x:dx/l,z:dz/l,sprint:true,shoot:true})}
          return N({x:dx/l,z:dz/l,sprint:true})
        }
        if(c.step===1){
          if(t>c.mark+.6&&!p.slide&&!p.recovery&&!p.cooldown&&m.owner===3)c.step=2
          return N()
        }
        if(c.step===2){
          if(l<1.3){c.step=3;return N({x:dx/l,z:dz/l,shoot:true})}
          return N({x:.8*dx/l,z:.8*dz/l})
        }
        // Ballon récupéré : il repart avec, l'adversaire reste sur place.
        return m.owner===0?N({x:-.7,z:.5}):N()
      }},
    'touche':{id:1,ball:true,control:'team',cam:{az:28,d:5.6,h:1.8,y:1},reach:14,
      setup(m,c){
        freeze(m,[1])
        place(c.p,-4,-10.6,0,-1)
        Object.assign(m.ball,{x:-4,z:-11.9,y:.18,vx:0,vy:0,vz:0})
        m.owner=-1
        m.out('throw',0)
        if(m.restartPlayer!==1)throw Error('La touche n’est pas revenue au joueur 1')
      },
      input:c=>c.tick(1.3)?N({x:1,z:1,pass:true}):c.t>2.5&&c.t<4.1?N({x:.2,z:.8}):N()},
    // Vrai tir, vrai but : la célébration dure 3,55 s dans Match.
    'celebration':{id:0,ball:true,goalCast:null,leash:false,cam:{az:15,d:5.4,h:1.8,y:.9},
      setup(m,c){place(c.p,9.4,.6);freeze(m,[0]);place(m.players[5],19.5,-9.5,-1,0);give(m,0)},
      input:c=>c.tick(.95)?N({x:1,z:.3,shoot:true}):c.t<.95?N({x:1}):N()},
    'gardien-attente':{id:2,ball:true,cast:[2],goal:true,cam:{az:55,d:5,h:1.7,y:.95,rate:4},
      setup(m,c){freeze(m,[2,shooter]);place(m.players[shooter],-9,0,-1,0);give(m,shooter)},
      input(c){
        // Le porteur adverse va et vient devant la surface : le gardien suit l'angle.
        const q=c.m.players[shooter],z=6.5*Math.sin(2*Math.PI*c.t/4.2),x=-9.5+1.5*Math.cos(2*Math.PI*c.t/4.2)
        q.think=9;q.dx=clamp(4*(x-q.x),-4,4);q.dz=clamp(4*(z-q.z),-4,4)
        return N()
      }},
    'gardien-plongeon':{id:2,ball:true,cast:[2],goal:true,cam:{az:55,d:5.6,h:1.7,y:.95,rate:3},
      setup:keeperShot,
      input(c){
        const {m}=c
        // Parade en extension d'un côté, prise en plongeant de l'autre.
        if(c.tick(.7))fire(m,1.65)
        if(c.tick(1.9))give(m,shooter)
        if(c.tick(2.75))fire(m,-1.3)
        return N()
      }},
    'gardien-relance':{id:2,ball:true,cast:[2],goal:true,control:'team',cam:{az:55,d:5.4,h:1.7,y:.95,rate:3},
      setup(m,c){keeperShot(m);place(m.players[0],-11,5.5,-1,0);place(m.players[1],-2,-4,-1,0)},
      input(c){
        const {m}=c
        // Arrêt, relance courte à la main, second arrêt, long dégagement.
        if(c.tick(.25))fire(m,.2)
        if(c.tick(2.3))give(m,shooter)
        if(c.tick(2.7))fire(m,-.25)
        if(c.tick(1.7)&&m.owner===2)return N({x:.6,z:.8,pass:true})
        if(c.tick(4)&&m.owner===2)return N({x:1,z:-.3,shoot:true})
        return N()
      }},
    'ralenti-epaules-face':{id:0,ball:false,slow:.25,lead:1.6,cam:{az:78,d:1.75,h:1.35,y:1.15,rate:30,on:'shoulders'},
      setup(m,c){place(c.p,-14,2);freeze(m,[0])},input:()=>N({x:1})},
    'ralenti-epaules-dos':{id:0,ball:false,slow:.25,lead:1.6,cam:{az:-102,d:1.75,h:1.35,y:1.15,rate:30,on:'shoulders'},
      setup(m,c){place(c.p,-14,2);freeze(m,[0])},input:()=>N({x:1})},
    // Penalty arrêté : le tireur (hors champ) frappe à mi-hauteur à la droite
    // du gardien, qui plonge du bon côté. Garde, appel, plongeon, réception.
    'gardien-penalty':{id:2,ball:true,cast:[2],goal:true,lead:1.1,control:'team',cam:{az:70,d:6.4,h:1.6,y:.85,rate:6},
      setup(m){
        m.penalty(1)
        if(m.spot?.keeper!==2)throw Error('Le gardien du penalty n’est pas le joueur 2')
      },
      input(c){const s=c.m.spot;return s&&s.tick===s.strike-11?{...N(),dive:PENALTY.dive}:N()},
      second:c=>c.n===0?{...N(),shot:PENALTY.shot}:N()},
  }
  // ── prises ajoutées pour la relecture : appuis, distance de match, cheveux.
  // Appuis : caméra immobile à 40 cm du sol, posée sur l'endroit de l'appui
  // décisif (positions lues dans le journal de Match, identiques avant et après).
  const APPUIS={frappe:[5.6,1],freinage:[-3.95,2],demiTour:[3.05,2],course:[-1.07,2],gardien:[-20.08,.2]},MATCH_PACE=.2
  const feet=(x,z,extra={})=>({az:20,d:1.9,h:.4,y:.2,...extra,fixed:{x,z}})
  Object.assign(films,{
    'appuis-frappe':{...films.frappe,slow:.5,skip:.5,cam:feet(APPUIS.frappe[0],APPUIS.frappe[1])},
    'appuis-freinage':{...films.freinage,slow:.5,skip:.7,cam:feet(APPUIS.freinage[0],APPUIS.freinage[1])},
    'appuis-demi-tour':{...films['demi-tour'],slow:.35,skip:.8,cam:feet(APPUIS.demiTour[0],APPUIS.demiTour[1])},
    // Allers-retours : le coureur traverse le champ quatre fois.
    'appuis-course':runner(0,-4,c=>c.t<0?N():N({x:Math.floor(c.t/1.25)%2?-1:1}),{lead:.4,cam:feet(APPUIS.course[0],APPUIS.course[1],{d:2.3})}),
    'appuis-repos':{...films.repos,cam:feet(-6,2,{d:1.6})},
    'appuis-gardien':{...films['gardien-attente'],cam:feet(APPUIS.gardien[0],APPUIS.gardien[1],{az:70,d:2.9,h:.45,y:.25})},
  })
  // Distance de match : les huit joueurs jouent, au ralenti pour les autres
  // (mode entraînement de Match), sous la caméra de frame, vue par défaut.
  function crowd(m,id){
    m.training=true
    m.kickoffPending=false
    // Placement d'attaque placée : les huit joueurs dans le champ de la caméra
    // du jeu, sauf le gardien du camp opposé au ballon.
    for(const [q,x,z,fx] of [[0,-2,0,1],[1,3.5,5.5,1],[2,-18.5,0,1],[6,-7,-4.5,1],[3,5.5,-3.5,-1],[4,9,3.5,-1],[7,13,-4.5,-1],[5,19.3,0,-1]])place(m.players[q],x,z,fx,0)
    for(const q of m.players)if(q.team!==m.players[id].team)m.trainingSpeed[q.id]=MATCH_PACE
    give(m,id)
  }
  const matchFilms={
    'match-course':{id:0,ball:true,cast:null,game:true,lead:.6,setup:m=>crowd(m,0),
      input:c=>c.t<.3?N():c.t<1.5?N({x:1}):c.t<2.4?N({x:1,sprint:true}):c.t<3.1?N():N({x:-1,z:.35})},
    'match-actions':{id:0,ball:true,cast:null,game:true,lead:.6,setup:m=>crowd(m,0),
      input(c){
        const {m,t,p}=c,mate=m.players[1]
        if(c.tick(2.2)&&m.owner===1)m.pass(mate,0)
        if(c.tick(1.2)){const dx=mate.x-p.x,dz=mate.z-p.z,l=Math.hypot(dx,dz)||1;return N({x:dx/l,z:dz/l,pass:true})}
        if(c.tick(3.4))return N({x:1,z:-.2,shoot:true})
        return t<.3||t>3.6?N():N({x:m.owner===0||t>1.4?1:.5})
      }},
  }
  for(const [name,def] of Object.entries(matchFilms))films[name]=films[name+'-mobile']=def
  // Cheveux en course : tête et épaules de trois quarts dos, départ, sprint,
  // freinage, demi-tour. Un film par famille de coupe, profils choisis comme
  // les planches cheveux-<coupe>.
  const slug=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').toLowerCase()
  for(const h of B.haircuts())films['cheveux-course-'+slug(h.hair)]={id:h.id,squads:h.squads,ball:false,lead:.6,
    // Le chignon monte plus haut : visée relevée de 8 cm pour ne pas le couper.
    cam:{az:-125,d:1.55,h:1.72,y:h.hair==='chignon'?1.58:1.5,on:'head',rate:60},
    setup(m,c){place(c.p,-12,1);freeze(m,[h.id]);if(m.isKeeper?.(h.id))m.roaming=true},
    input:c=>c.t<.5?N():c.t<1.2?N({x:1}):c.t<2.5?N({x:1,sprint:true}):c.t<3.3?N():N({x:-1,sprint:true})}
  // ── remise de la coupe (src/cup/ceremony.ts) : posée par scene.ceremony, hors Match. Capitaine (joueur 0),
  // deux partenaires (1 et 6) et le gardien (2). Sans `cam`, la caméra est celle de la cérémonie. `from` : instant
  // de la première image ; `fixe` : pose de la photo en mouvement réduit (durée nulle à chaque image), caméra tournante.
  const ceremonies=S.ceremony?{
    'trophee':{from:.6},
    'trophee-mobile':{from:.6},
    'trophee-capitaine':{from:1.4,cam:{x:0,z:.12,az:24,d:2.5,h:1.75,y:1.55}},
    'trophee-capitaine-dos':{from:1.4,cam:{x:0,z:.12,az:156,d:2.7,h:1.75,y:1.5}},
    'celebration-equipe':{from:.9,cam:{x:.42,z:-.3,az:12,d:5.4,h:1.5,y:1.12}},
    'celebration-equipe-dos':{from:.9,cam:{x:.42,z:-.3,az:168,d:5.6,h:1.6,y:1.12}},
    'trophee-photo':{fixe:true,cam:{x:.3,z:-.2,az:0,d:4.4,h:1.55,y:1.2}},
  }:{}
  let gala
  // Le modèle de la coupe se charge à part : la prise attend qu'il soit là.
  B.ready=async name=>{
    if(!ceremonies[name])return true
    B.squads.setSquads(0,1)
    S.timeOfDay?.(false)
    gala={m:match('team')}
    for(let k=0;k<400;k++){
      if(S.ceremony(gala.m,6,true))return true
      await new Promise(r=>setTimeout(r,50))
    }
    throw Error('La coupe (public/cup/trophy_tchin-tchin.glb) ne s’est pas chargée')
  }
  function ceremony(name,i,rate){
    const def=ceremonies[name],m=gala.m
    if(def.fixe)S.ceremony(m,6,true)
    else{
      if(i===0){
        // frame() range la cérémonie : elle repart de zéro, puis rejoint `from` à 60 Hz sans rendu.
        S.frame(m,1/60,{view:0,quiet:true})
        for(let k=0;k<Math.round(def.from*60);k++)S.ceremony(m,k/60)
      }
      const t=def.from+i/rate
      S.ceremony(m,t-1/60);S.ceremony(m,t)
    }
    show(null,false,true)
    const v=def.cam
    if(v){
      const az=(v.az+(def.fixe?360*i/(rate*5):0))*rad,wide=innerWidth<innerHeight?1.5:1
      cam.camera.fov=37
      cam.setPosition(v.x+v.d*wide*Math.sin(az),v.h,v.z+v.d*wide*Math.cos(az))
      cam.lookAt(v.x,v.y,v.z)
    }
    return render('image/jpeg',.93)
  }
  B.films=()=>[...Object.keys(films),...Object.keys(ceremonies)]
  let take
  function advance(c,dt,steps){
    const {m,def}=c
    for(let k=0;k<steps;k++){
      c.t=c.n/120-(def.lead??.4)
      const input=def.input(c)
      if(def.ball===false)park(m,c,input)
      m.switchLock=1
      m.update(1/120,input,def.second?.(c))
      for(const e of m.events)c.events.push(e)
      if(m.phase==='play'&&!m.restartKind&&m.active!==def.id&&!m.isKeeper?.(def.id))m.active=def.id
      leash(m,c)
      if(m.phase==='goal'&&c.goalAt===undefined)c.goalAt=c.t
      c.n++
    }
    const options={view:0,quiet:true}
    if(c.goalAt!==undefined&&m.phase==='goal'){options.preview=c.t-c.goalAt;options.previewVariant=0}
    S.frame(m,dt,options)
  }
  // i = numéro d'image du film. Deux poses à 60 Hz par image à 30 images/s.
  B.film=(name,i,rate=30)=>{
    if(ceremonies[name])return ceremony(name,i,rate)
    if(i===0){
      const def=films[name]
      if(!def)throw Error('Film inconnu '+name)
      B.squads.setSquads(...(def.squads??[0,1]))
      S.timeOfDay?.(false)
      const m=match(def.control),c={m,def,n:0,t:0,p:m.players[def.id],events:[]}
      c.tick=s=>c.n===Math.round((s+(def.lead??.4))*120)
      def.setup(m,c)
      m.active=def.id
      take=c
      // skip : le film commence plus tard sans décaler le scénario (prises d'appuis).
      for(let k=0;k<Math.round(((def.lead??.4)+(def.skip??0))*60);k++)advance(c,1/60,2)
    }
    const c=take,{m,def}=c,slow=def.slow??1
    if(i>0){
      if(slow<1)for(let k=0;k<Math.round(120*slow/rate);k++)advance(c,1/120,1)
      else for(let k=0;k<60/rate;k++)advance(c,1/60,2)
    }
    // Entre le but et la célébration le jeu masque les joueurs et montre le
    // filet : on garde alors sa caméra.
    const net=m.phase==='goal'&&c.goalAt!==undefined&&c.t-c.goalAt<=.69
    const scored=m.phase==='goal'&&'goalCast' in def
    const seen=net?null:scored?def.goalCast:def.cast===undefined?[def.id]:def.cast
    // Un ballon tenu par un joueur masqué disparaît avec lui.
    show(seen,def.ball&&!(seen&&m.owner>=0&&!seen.includes(m.owner)),!!def.game)
    const fixed=(options.cam?{...def.cam,...options.cam}:def.cam)?.fixed
    if(!net&&def.game){
      // Caméra du jeu : frame l'a déjà posée.
    }else if(!net&&fixed){
      const v=options.cam?{...def.cam,...options.cam}:def.cam
      cam.camera.fov=37
      cam.setPosition(fixed.x+v.d*Math.sin(v.az*rad),v.h,fixed.z+v.d*Math.cos(v.az*rad))
      cam.lookAt(fixed.x,v.y,fixed.z)
    }else if(!net){
      const v=options.cam?{...def.cam,...options.cam}:def.cam,l=landmarks(def.id),target=v.on?l[v.on]:l.root
      const k=c.eye?1-Math.exp(-(v.rate??9)*slow/rate):1
      c.eye??={x:target.x,z:target.z}
      c.eye.x+=(target.x-c.eye.x)*k;c.eye.z+=(target.z-c.eye.z)*k
      const wide=innerWidth<innerHeight?1.5:1
      cam.camera.fov=37
      cam.setPosition(c.eye.x+v.d*wide*Math.sin(v.az*rad),v.h,c.eye.z+v.d*wide*Math.cos(v.az*rad))
      cam.lookAt(c.eye.x,v.y,c.eye.z)
    }
    return render('image/jpeg',.93)
  }
  // Journal des gestes d'une prise, pour vérifier qu'ils ont bien eu lieu.
  B.log=()=>{
    const c=take,m=c.m,p=c.p
    return {t:+c.t.toFixed(2),owner:m.owner,phase:m.phase,restart:m.restartKind,x:+p.x.toFixed(2),z:+p.z.toFixed(2),
      v:+Math.hypot(p.vx,p.vz).toFixed(2),kick:+p.kick.toFixed(2),slide:+(p.slide??0).toFixed(2),lunge:+p.lunge.toFixed(2),
      dive:+(m.keeperDive?.(p.id)??0).toFixed(2),caught:+(m.catchPose??0).toFixed(2),throw:+((m.throwWindup??0)+(m.throwTime??0)).toFixed(2),
      events:c.events.splice(0)}
  }
}

// ───────────────────────────── planches ─────────────────────────────
const desktop={width:1920,height:1080},phone={width:390,height:844}
const rest=['face','dos','profil','trois-quarts','epaules-face','epaules-dos','col','manches','visage']
const running=['course-epaules-face','course-epaules-dos','course-col','course-manches']
const cast=[['j0',0],['j1',1],['j4',4],['j6',6],['g2',2]]
const ascii=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/gi,'-').toLowerCase()
async function planches(){
  const t0=Date.now(),folder=dir('planches',tag)
  const groups=[]
  for(const [name,id] of cast){
    groups.push({name,id,squads:[0,1],pose:'repos',views:rest})
    groups.push({name,id,squads:[0,1],pose:'course',views:running})
  }
  await fresh(desktop.width,desktop.height)
  for(const h of await page.evaluate(()=>window.banc.haircuts()))
    groups.push({name:'cheveux-'+ascii(h.hair),id:h.id,squads:h.squads,pose:'repos',views:['cheveux-profil','cheveux-dos'],hair:true})
  let count=0
  for(const g of groups){
    const files=g.views.flatMap(v=>[desktop,phone].map(size=>{
      const name=g.name+'-'+(g.hair?v.replace('cheveux-',''):v)+suffixe+(size===phone?'-mobile':'')
      return {v,size,name,path:join(folder,name+'.webp')}
    })).filter(f=>wanted(f.name)&&!(resume&&existsSync(f.path)))
    if(!files.length)continue
    await fresh(desktop.width,desktop.height)
    await page.evaluate(g=>window.banc.pose(g),{id:g.id,squads:g.squads,pose:g.pose})
    for(const size of [desktop,phone]){
      const mine=files.filter(f=>f.size===size)
      if(!mine.length)continue
      if(size===phone){await page.setViewportSize(phone);await page.waitForTimeout(200)}
      for(const f of mine){
        const png=bytes(await page.evaluate(v=>window.banc.view(v),f.v))
        await sharp(png).webp({quality:76,effort:6}).toFile(f.path)
        count++
      }
    }
    console.log('planches',g.name,g.pose,files.length)
  }
  console.log('planches :',count,'images en',seconds(t0))
}

// ───────────────────────────── films ─────────────────────────────
// Qualité constante plafonnée : le sol texturé qui défile coûterait sinon 3 Mo par film.
const RATE=30,LENGTH=5,BITRATE=arg('debit','950k'),CEREMONIE=/^(trophee|celebration-equipe)/
function encode(frames,dest){
  execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate',String(RATE),'-i',join(frames,'%d.jpg'),'-an',
    '-c:v','libvpx-vp9','-crf','32','-b:v',BITRATE,'-deadline','good','-cpu-used','1','-row-mt','1','-g','150','-pix_fmt','yuv420p','-fflags','+bitexact','-flags:v','+bitexact',dest])
}
let filmSize
async function films(kind){
  const t0=Date.now(),folder=dir('films',tag)
  await fresh(960,540)
  const all=await page.evaluate(()=>window.banc.films())
  const names=all.filter(n=>n.startsWith('ralenti-')===(kind==='ralentis')).filter(n=>wanted(n+suffixe)).filter(n=>!(resume&&existsSync(join(folder,n+suffixe+'.webm'))))
  if(!names.length)return
  if(!filmSize){
    const fixed=/^(\d+)x(\d+)$/.exec(arg('taille',''))
    if(fixed)filmSize={width:+fixed[1],height:+fixed[2]}
    else{
      // Coût mesuré sur quelques images, en rendu logiciel comme sur GPU.
      const t=Date.now()
      for(let i=0;i<6;i++)await page.evaluate(([n,i,r])=>window.banc.film(n,i,r),[all[0],i,RATE])
      const each=(Date.now()-t)/6,total=each*RATE*LENGTH/1000
      filmSize=total>180?{width:640,height:360}:{width:960,height:540}
      console.log('coût mesuré :',Math.round(each),'ms par image, soit',Math.round(total),'s par film →',filmSize.width+'×'+filmSize.height)
    }
  }
  let count=0
  for(const name of names){
    const t=Date.now(),frames=mkdtempSync(join(cache,'film-'))
    // Films de match « -mobile » : format téléphone 390 × 844.
    const size=name.endsWith('-mobile')?phone:filmSize
    await fresh(size.width,size.height)
    const journal=[]
    await page.evaluate(n=>window.banc.ready?.(n),name)
    for(let i=0;i<RATE*LENGTH;i++){
      writeFileSync(join(frames,i+'.jpg'),bytes(await page.evaluate(([n,i,r])=>window.banc.film(n,i,r),[name,i,RATE])))
      if(flag('journal')&&!CEREMONIE.test(name))journal.push(await page.evaluate(()=>window.banc.log()))
    }
    if(flag('journal'))writeFileSync(join(dir('apercus',tag),name+suffixe+'.json'),JSON.stringify(journal).replace(/\},/g,'},\n'))
    encode(frames,join(folder,name+suffixe+'.webm'))
    if(flag('images')){
      const keep=dir('apercus',tag,name+suffixe+'-images')
      for(const f of readdirSync(frames))writeFileSync(join(keep,f.padStart(7,'0')),readFileSync(join(frames,f)))
    }
    rmSync(frames,{recursive:true,force:true})
    count++
    console.log(kind,name+suffixe,seconds(t),Math.round(statSync(join(folder,name+suffixe+'.webm')).size/1024)+' Ko')
  }
  console.log(kind,':',count,'films en',seconds(t0))
}

// ───────────────────────────── étiquettes, aperçus, côte à côte ─────────────────────────────
function findFont(){
  try{
    const f=execFileSync('fc-match',['-f','%{family}','sans:bold'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).split(',')[0].trim()
    if(f)return f
  }catch{}
  for(const [file,family] of [['/System/Library/Fonts/Helvetica.ttc','Helvetica'],['/System/Library/Fonts/Supplemental/Arial.ttf','Arial'],
    ['C:/Windows/Fonts/arial.ttf','Arial'],['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf','DejaVu Sans']])if(existsSync(file))return family
  return null
}
const font=flag('sans-police')?null:findFont()
// Sans police installée, les lettres sont dessinées en rectangles 5 × 7.
const glyphs=Object.fromEntries(('A0E11111F111111 B1E11111E11111E C0E11101010110E D1E11111111111E E1F10101E10101F F1F10101E101010 G0E11101711110F '+
  'H1111111F111111 I0E04040404040E J0702020202120C K11121418141211 L1010101010101F M111B1515111111 N11191513111111 O0E11111111110E '+
  'P1E11111E101010 Q0E11111115120D R1E11111E141211 S0F10100E01011E T1F040404040404 U1111111111110E V11111111110A04 W1111111515150A '+
  'X11110A040A1111 Y11110A04040404 Z1F01020408101F 00E11131519110E 1040C040404040E 20E11010204081F 31F02040201110E 402060A121F0202 '+
  '51F101E0101110E 60608101E11110E 71F010204080808 80E11110E11110E 90E11110F01020C -0000001F000000 |04040404040404 ,000000000C0408 '+
  '.00000000000C0C').split(' ').map(g=>[g[0],g.slice(1)]))
const rows=ch=>Array.from({length:7},(_,i)=>parseInt((glyphs[ch]??'00000000000000').slice(2*i,2*i+2),16))
async function label(text,width,height,{background='#062731',color='#ffe194',align='middle'}={}){
  let body
  if(font){
    const x=align==='start'?10:width/2
    body='<text x="'+x+'" y="'+Math.round(height*.72)+'" text-anchor="'+align+'" font-family="'+font+'" font-weight="bold" font-size="'+Math.round(height*.62)+'" fill="'+color+'">'+
      text.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</text>'
  }else{
    const plain=text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[—–]/g,'-').toUpperCase()
    const cell=Math.max(1,Math.floor(Math.min(height*.7/7,width*.9/(plain.length*6))))
    const x0=align==='start'?10:Math.round((width-plain.length*6*cell)/2),y0=Math.round((height-7*cell)/2)
    body=[...plain].map((ch,k)=>rows(ch).map((bits,r)=>[0,1,2,3,4].filter(b=>bits&(16>>b)).map(b=>
      '<rect x="'+(x0+(k*6+b)*cell)+'" y="'+(y0+r*cell)+'" width="'+cell+'" height="'+cell+'" fill="'+color+'"/>').join('')).join('')).join('')
  }
  return sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><rect width="100%" height="100%" fill="'+background+'"/>'+body+'</svg>')).png().toBuffer()
}
const probe=file=>{
  const [w,h,d]=execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height:format=duration','-of','csv=p=0:s=,',file],{encoding:'utf8'}).trim().split(/[,\n]/)
  return {width:+w,height:+h,duration:+d}
}
async function sheet(images,captions,dest,{columns=4,width=480,title}={}){
  const meta=await sharp(images[0]).metadata(),height=Math.round(width*meta.height/meta.width),gap=6,bar=26,head=title?34:0
  const lines=Math.ceil(images.length/columns)
  const layers=[]
  if(title)layers.push({input:await label(title,columns*(width+gap)+gap,head,{align:'start'}),left:0,top:0})
  for(const [i,file] of images.entries()){
    const left=gap+(i%columns)*(width+gap),top=head+gap+Math.floor(i/columns)*(height+bar+gap)
    layers.push({input:await sharp(file).resize(width,height,{fit:'contain',background:'#062731'}).toBuffer(),left,top})
    layers.push({input:await label(captions[i],width,bar,{align:'start'}),left,top:top+height})
  }
  await sharp({create:{width:columns*(width+gap)+gap,height:head+gap+lines*(height+bar+gap),channels:3,background:'#062731'}})
    .composite(layers).jpeg({quality:82}).toFile(dest)
}
// Planche-contact : un film devient une image qu'un agent peut ouvrir.
async function apercu(){
  const t0=Date.now(),n=Math.max(2,+arg('vignettes',12)),window=arg('fenetre','').split(',').map(Number)
  const where=join(out,'films',tag)
  let count=0
  if(existsSync(where))for(const file of readdirSync(where).filter(f=>f.endsWith('.webm')).sort()){
    const name=basename(file,'.webm')
    if(!wanted(name))continue
    const ranged=window.length===2&&window.every(Number.isFinite)
    const dest=join(dir('apercus',tag),name+(ranged?'-'+window.join('-'):'')+'.jpg')
    if(resume&&existsSync(dest))continue
    const info=probe(join(where,file)),from=ranged?window[0]:0,to=ranged?Math.min(window[1],info.duration):info.duration
    const frames=mkdtempSync(join(cache,'apercu-')),step=(to-from)/n
    execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',join(where,file),'-vf',
      "select='"+Array.from({length:n},(_,i)=>'eq(n\\,'+Math.round((from+step*(i+.5))*RATE)+')').join('+')+"'",'-vsync','0','-q:v','3',join(frames,'%02d.jpg')])
    const shots=readdirSync(frames).sort().map(f=>join(frames,f))
    const wide=info.width>1200,tall=info.height>info.width
    await sheet(shots,shots.map((_,i)=>(from+step*(i+.5)).toFixed(2).replace('.',',')+' s'),dest,
      tall?{columns:wide?3:6,width:wide?520:260,title:name+' — '+tag+(wide?' (avant | après)':'')}:
      {columns:wide?2:n<=6?3:4,width:wide?960:480,title:name+' — '+tag+(wide?' (avant | après)':'')})
    rmSync(frames,{recursive:true,force:true})
    count++
  }
  // Les planches fixes, regroupées par personnage.
  const still=join(out,'planches',tag)
  if(existsSync(still)&&!arg('fenetre')){
    const files=readdirSync(still).filter(f=>f.endsWith('.webp')).sort()
    const groups=new Map()
    for(const f of files){
      const name=basename(f,'.webp'),mobile=name.endsWith('-mobile')
      const key=(name.startsWith('cheveux-')?'cheveux':name.split('-')[0])+(mobile?'-mobile':'')
      if(!wanted(name)&&!wanted('planches-'+key))continue
      groups.set(key,[...(groups.get(key)??[]),f])
    }
    for(const [key,list] of groups){
      const dest=join(dir('apercus',tag),'planches-'+key+'.jpg')
      if(resume&&existsSync(dest))continue
      const mobile=key.endsWith('-mobile')
      await sheet(list.map(f=>join(still,f)),list.map(f=>basename(f,'.webp').replace(/-mobile$/,'')),dest,
        {columns:tag==='cote-a-cote'?(mobile?4:2):mobile?7:4,width:tag==='cote-a-cote'?(mobile?390:960):mobile?195:480,title:key+' — '+tag})
      count++
    }
  }
  console.log('apercu :',count,'planches-contact en',seconds(t0),'→',join(out,'apercus',tag))
}
// Avant | après : même nom de fichier sous les deux tags.
async function sideBySide(){
  const t0=Date.now(),a=arg('gauche','avant'),b=arg('droite','apres'),bar=40
  const names={avant:'AVANT',apres:'APRÈS'}
  let count=0
  for(const kind of ['planches','films']){
    const left=join(out,kind,a),right=join(out,kind,b)
    if(!existsSync(left)||!existsSync(right))continue
    const dest=dir(kind,'cote-a-cote')
    for(const file of readdirSync(left).filter(f=>existsSync(join(right,f))).sort()){
      const name=file.replace(/\.(webp|webm)$/,'')
      if(!wanted(name)||resume&&existsSync(join(dest,file)))continue
      if(kind==='planches'){
        // Deux moitiés de 960 px au plus : la planche reste lisible et légère.
        const meta=await sharp(join(left,file)).metadata(),w=Math.min(960,meta.width),h=Math.round(w*meta.height/meta.width)
        const half=async f=>sharp(f).resize(w,h,{fit:'contain',background:'#062731'}).toBuffer()
        await sharp({create:{width:2*w+6,height:h+bar,channels:3,background:'#062731'}}).composite([
          {input:await label(names[a]??a,w,bar),left:0,top:0},{input:await label(names[b]??b,w,bar),left:w+6,top:0},
          {input:await half(join(left,file)),left:0,top:bar},{input:await half(join(right,file)),left:w+6,top:bar},
        ]).webp({quality:+arg('qualite',82),effort:5}).toFile(join(dest,file))
      }else{
        const A=probe(join(left,file)),B=probe(join(right,file)),h=Math.min(A.height,B.height),w=Math.round(h*A.width/A.height/2)*2
        const band=join(cache,'bande-'+w+'.png')
        if(!existsSync(band))await sharp({create:{width:2*w,height:bar,channels:3,background:'#062731'}}).composite([
          {input:await label(names[a]??a,w,bar),left:0,top:0},{input:await label(names[b]??b,w,bar),left:w,top:0}]).png().toFile(band)
        execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',join(left,file),'-i',join(right,file),'-i',band,'-filter_complex',
          '[0:v]scale='+w+':'+h+',setsar=1[l];[1:v]scale='+w+':'+h+',setsar=1[r];[l][r]hstack=inputs=2:shortest=1,pad=iw:ih+'+bar+':0:'+bar+':color=0x062731,'+
          'drawbox=x='+(w-1)+':y='+bar+':w=2:h=ih:color=0x062731:t=fill[v];[v][2:v]overlay=0:0[o]',
          '-map','[o]','-an','-r',String(RATE),'-c:v','libvpx-vp9','-crf','33','-b:v',Math.round(parseFloat(BITRATE)*1.7)+'k','-deadline','good','-cpu-used','1','-row-mt','1',
          '-g','150','-pix_fmt','yuv420p','-fflags','+bitexact','-flags:v','+bitexact',join(dest,file)])
      }
      count++
    }
  }
  const both=['planches','films'].some(k=>existsSync(join(out,k,a))&&existsSync(join(out,k,b)))
  console.log('cote-a-cote :',count,'fichiers en',seconds(t0),both?'':'(il faut les deux tags '+a+' et '+b+' dans '+out+')')
}

try{
  if(has('planches'))await planches()
  if(has('films'))await films('films')
  if(has('ralentis'))await films('ralentis')
  await page?.close();await browser?.close();await server?.close()
  browser=server=undefined
  if(lots.includes('cote-a-cote'))await sideBySide()
  if(has('apercu'))await apercu()
}finally{
  await browser?.close();await server?.close();rmSync(cache,{recursive:true,force:true})
}
