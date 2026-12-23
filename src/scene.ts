import {bi} from './i18n.ts'
import {gate,routesFor} from './traffic.ts'
import {pickupPose} from './pickupPose.ts'
import {overhead,TOP} from './camera.ts'
import {trickPose} from './trickPose'
import {trickFrame} from './gestes.ts'
import { listenFrom } from './terrace'
import {paintDraft,member} from './squads.ts'
import { followReturn } from './returnCamera'
import { chargeAt } from './specials/visual'
import {fade,type Take} from './shootout/cinema'
import {diveTime} from './shootout/physics.ts'
import {emotion,plant} from './shootout/direction'
import {signaturePose} from './specials/gesture'
import { modelStreams, localAsset } from './streams'
import { measurements } from './metrics'
import { poseKeeper } from './keeperPose'
import { duelPose } from './duels'
import { locks } from './haircuts'
import * as pc from 'playcanvas'
import { MeshoptDecoder } from 'meshoptimizer'
import { prepareTrophyStage } from './ui/trophyStage.ts'
pc.meshoptInitialize({decoder:MeshoptDecoder})
const legacy=typeof location!=='undefined'&&new URLSearchParams(location.search).get('anim')==='legacy'&&!('__pg' in window)
import { attention, expression,gaze } from './expression'
import { animateNeighborhood } from './neighborhood'
import { grip,throwPose,throwFeet } from './throw'
import { courtyard, courtyardSquads } from './courtyard'
import { matchCelebration } from './goalShow'
import { celebrate, celebrationVariants, celebrationGrip } from './celebration'
import { createEffects } from './effects'
import { createVfx } from './vfx/index.ts'
import { renderScale } from './vfx/quality.ts'
import { annonceBut } from './vfx/ecran.ts'
import type { Stage } from './vfx/catalogue.ts'
import type { Caption } from './sound'
import { protectPlay } from './visibility'
import { shoulderNumbers } from './shirtPrint'
import { makeInk } from './ink'
import { guardLens, penaltyEntry, penaltyLens, penaltyRun } from './penalty'
import { makeSky } from './sky'
import { createRain } from './rain'
import { createReferees } from './referees.ts'
import { movementGraph,readClips } from './locomotion'
import { creerCorps, type Etat } from './corps/index.ts'
import { fabric } from './fabric'
import { strikePose,displayContact } from './strike'
import { stridePose, placeShoe } from './stride'
import { winnerCeremony, lineup } from './cup/ceremony.ts'
import { createArrival } from './cup/arrival.ts'
import type { Shot } from './cup/entrance.ts'
import { resultPose } from './resultPose.ts'
import { result } from './ui/report.ts'
import { makePitch } from './pitch'
import { HOME_STADIUM, type HomeBackdrop } from './stadiums'
import { side, type Match } from './match'
import { ballDepth } from './net'
import { BODIES } from './layout.ts'


async function glb(app:pc.Application,file:string,read:(f:string)=>Promise<ArrayBuffer>){
  const url=URL.createObjectURL(new Blob([await read(file)],{type:'model/gltf-binary'}))
  return new Promise<pc.Entity>((ok,fail)=>{
    app.assets.loadFromUrlAndFilename(url,file,'container',(err,a)=>{
      URL.revokeObjectURL(url)
      if(err||!a) {fail(err ?? file);return}
      const scene=(a.resource as pc.ContainerResource).instantiateRenderEntity({castShadows:true,receiveShadows:true})
      app.root.addChild(scene)
      ok(scene)
    })
  })
}
/** Pour le grand match à douze, les modèles P0 à P3 d'une seconde instance du fichier deviennent P8 à P11.
 * Cette seconde lecture donne des maillages, matériaux et squelettes propres : la peinture des sommets, les
 * yeux et les os de chaque personnage restent donc indépendants. Les noms des os suivent le préfixe. */
function spare(source:pc.Entity,root:pc.Entity,count:number){
  const skins=new Set<pc.Skin>()
  for(let k=8;k<count;k++){
    const from=source.findByName('P'+(k-8)) as pc.Entity|null
    if(!from||root.findByName('P'+k))continue
    const prefix='P'+(k-8),next='P'+k
    const swap=(name:string)=>name===prefix||name.startsWith(prefix+'_')?next+name.slice(prefix.length):name
    for(const r of from.findComponents('render') as pc.RenderComponent[])for(const mi of r.meshInstances){
      const skin=mi.mesh?.skin
      if(skin&&!skins.has(skin)){skins.add(skin);skin.boneNames=skin.boneNames.map(swap)}
    }
    const rename=(e:pc.GraphNode)=>{e.name=swap(e.name);for(const c of e.children)rename(c)}
    rename(from)
    root.addChild(from)
    from.enabled=false
  }
  source.destroy()
}
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v))
const follow=(v:number,target:number,s:number)=>v+(target-v)*s
function rig(root:pc.Entity,id:number,pitch:ReturnType<typeof makePitch>) {
  const name='P'+id,entity=root.findByName(name) as pc.Entity
  const get=(part:string)=>(entity.findByName(name+part)??entity.findByName(part.slice(1))) as pc.Entity
  const surface=get('_Surface')
  const skin=get('_Skin')
  const kit=['Jersey','Keeper','Shorts','Socks'].map(name=>[get('_'+name),get('_'+name+'Low')])
  let cheap:boolean|undefined
  function lod(low:boolean){
    if(low===cheap)return
    cheap=low
    for(const [main,small] of kit)if(main&&small){main.enabled=!low;small.enabled=low}
  }
  lod(false)
  for(const surface of [get('_Surface'),skin,...kit.flat()])if(surface?.render){
    surface.render.rootBone=entity
    surface.render.customAabb=new pc.BoundingBox(new pc.Vec3(0,1,0),new pc.Vec3(1.6,1.7,1.6))
  }
  const bodyMorph=surface?.render?.meshInstances[0]?.morphInstance
  const limbs=['L','R'].map(side=>({
    leg:get('_Thigh'+side),shin:get('_Shin'+side),upper:get('_Arm'+side),lower:get('_Forearm'+side)
  }))
  const wrists=['L','R'].map(s=>get('_Hand'+s))
  // Accessoires choisis pour les joueurs des équipes nationales : bandeau au front, poignets aux mains.
  // L'os de la tête a les yeux à 18,6 cm au-dessus de lui (expression.ts) : le bandeau passe au-dessus.
  const band=new pc.StandardMaterial()
  band.gloss=.25;band.update()
  const ring=(parent:pc.Entity|undefined,name:string,x:number,y:number,z:number,w:number,h:number,d:number)=>{
    const e=new pc.Entity(name)
    e.addComponent('render',{type:'cylinder',castShadows:false,material:band})
    parent?.addChild(e)
    e.setLocalPosition(x,y,z);e.setLocalScale(w,h,d)
    e.enabled=false
    return e
  }
  const headband=ring(get('_Head'),'Bandeau',0,.275,.02,.4,.065,.39)
  const cuffs=wrists.map(w=>ring(w,'Poignet',0,-.015,0,.088,.075,.088))
  let worn=''
  function wear(){
    const m=member(id),key=m.accessory+m.band
    if(key===worn)return
    worn=key
    band.diffuse.fromString(m.band);band.update()
    headband.enabled=m.accessory==='headband'||m.accessory==='both'
    for(const c of cuffs)c.enabled=m.accessory==='wristbands'||m.accessory==='both'
  }
  const hands=limbs.map(l=>l.lower.render?.meshInstances[0]?.morphInstance)
  function grip(side:number,value:number){if(bodyMorph)bodyMorph.setWeight(side,value);else hands[side]?.setWeight(0,value)}
  const face=(skin??get('_Head')).render?.meshInstances[0]?.morphInstance
  const mood=expression(face,id),look=attention()
  // La couche corps existe avant le graphe d'allures et le tissu, qui la consultent.
  const corps=creerCorps(entity)
  return {wear,corps,gaze:gaze(entity,get('_Head'),id),down:0,lod,mood,look,grip,entity,wrists,graph:surface?movementGraph(entity):null,cloth:surface?fabric(entity,pitch.groundAt,()=>pitch.pad(entity)):null,body:get('_Body'),head:get('_Head'),hair:get('_Hair'),locks:locks(get('_Hair'),id),limbs,stride:id*2,angle:side(id)===0?Math.PI/2:-Math.PI/2,run:0}
}
export type PlayerRig=ReturnType<typeof rig>
export async function createScene(canvas:HTMLCanvasElement,stage:(percent:number,text:string)=>void,home:HomeBackdrop=HOME_STADIUM) {
  stage(0,bi('On trace les lignes…','Marking out the pitch…'))
  // Le trophée 3D des écrans a sa propre scène : elle se crée avant celle du jeu (voir ui/trophyStage.ts).
  prepareTrophyStage()
  const app=new pc.Application(canvas,{graphicsDeviceOptions:{antialias:true,alpha:false,preserveDrawingBuffer:false}})
  const mobile=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0
  let lowerResolution=false
  const resize=()=>{
    const scale=renderScale(innerWidth,innerHeight,devicePixelRatio,mobile,lowerResolution)
    app.graphicsDevice.maxPixelRatio=scale
    app.setCanvasResolution(pc.RESOLUTION_AUTO)
    app.resizeCanvas(innerWidth,innerHeight)
  }
  app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW)
  window.addEventListener('resize',resize)
  resize()
  const cam=new pc.Entity('Caméra terrain')
  cam.addComponent('camera',{fov:40,nearClip:.18,farClip:100,clearColor:new pc.Color(.44,.79,.98),toneMapping:pc.TONEMAP_LINEAR})
  app.root.addChild(cam)
  app.scene.fog.type=pc.FOG_LINEAR
  const sun=new pc.Entity('Fin de journée')
  sun.addComponent('light',{type:'directional',color:new pc.Color(1,.88,.7),intensity:1.67,castShadows:true,shadowIntensity:.78,shadowResolution:mobile?1024:2048,shadowDistance:45,shadowBias:.14,normalOffsetBias:.04,shadowType:pc.SHADOW_PCF3_32F})
  sun.setLocalEulerAngles(48,-42,0)
  app.root.addChild(sun)
  const rim=new pc.Entity('Ciel')
  rim.addComponent('light',{type:'directional',color:new pc.Color(.87,.93,1),intensity:.41})
  rim.setLocalEulerAngles(-52,-35,0);app.root.addChild(rim)
  const pitch=makePitch(app,BODIES,home)
  const {ball,shadows,ballShadow,ring,netMotion,frames,updateGrass}=pitch
  const lostBall=ball.clone()
  ball.parent!.addChild(lostBall)
  lostBall.enabled=false
  const partnerRing=ring.clone()
  const secondMat=ring.render!.material!.clone() as pc.StandardMaterial
  secondMat.emissive.set(0,.87,1);secondMat.diffuse.set(.1,.73,1);secondMat.update()
  partnerRing.render!.material=secondMat
  ring.parent!.addChild(partnerRing);partnerRing.enabled=false
  const timeOfDay=makeSky(app,sun,rim,cam,home)
  const kit=legacy?'players.glb':'motion.glb'
  const stream=modelStreams([kit,'town.glb','anims.glb'],localAsset,stage)
  // Le fichier des joueurs est lu une fois et décodé deux fois : voir spare().
  const bytes=new Map<string,Promise<ArrayBuffer>>()
  const read=(file:string)=>{if(file!==kit)return stream(file);if(!bytes.has(file))bytes.set(file,stream(file));return bytes.get(file)!}
  const [players,neighborhood,,second]=await Promise.all([
    glb(app,kit,read),glb(app,'town.glb',read),read('anims.glb').then(readClips),
    legacy?Promise.resolve(null):glb(app,kit,read)
  ])
  const animate=animateNeighborhood(neighborhood,app,home)
  // Inscrit avant l'encre et les rigs : le filet de la couche corps et le regard passent ainsi avant les
  // ombres de contact du tissu et la simulation des cheveux, inscrites à la création des rigs.
  let avantRendu=()=>{}
  app.on('prerender',()=>avantRendu())
  if(second)spare(second,players,BODIES)
  const dress=makeInk(players)
  dress()
  const rigs=Array.from({length:second?BODIES:8},(_,i)=>rig(players,i,pitch))
  avantRendu=()=>{
    const eye=cam.getPosition()
    for(const [i,r] of rigs.entries())if(r.entity.enabled){
      // Filet : un personnage visible resté en phase de jeu est remis en place avant le rendu.
      if(r.corps.jeu)incarner(r,i,idleCloth,0)
      r.wear()
      r.gaze.project(eye)
    }
  }
  const lightKit=mobile&&navigator.hardwareConcurrency<=4
  const idleCloth={x:0,z:0,vx:0,vz:0}
  const victoryCloth={...idleCloth,victory:true}
  const labels=shoulderNumbers(cam.camera!,rigs)
  const effects=createEffects(cam.camera!,rigs)
  const vfx=createVfx(app,cam)
  const rain=createRain(app,cam)
  // Arbitres de la Maracana : deux de champ et le suppléant à sa table.
  const referees=createReferees(app)
  const staging:Stage={view:TOP,hero:-1,variant:0,bx:0,by:0,bz:0,slide:false,slideX:0,slideZ:0,penalty:false,demo:-1,lesson:-1,partner:-1,trauma:0,takeAge:0}
  const vfxOptions={goal:0,quiet:false,top:true,charge:0}
  const protect=protectPlay(cam.camera!)
  const playRally=courtyard(rigs,shadows,ball,cam,ballShadow,home)
  let courtTime=0
  const full=new pc.Vec4(0,0,1,1),right=new pc.Vec4(.35,0,.65,1),top=new pc.Vec4(0,.45,1,.55)
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const metrics=new URLSearchParams(location.search).has('appuis')?measurements(app,cam.camera!):null
  const cyan=document.getElementById('cyan')!
  const mesh=(frames.findByName('Filet') as pc.Entity).render!.meshInstances[0].material as pc.StandardMaterial
  const tip=document.querySelector<HTMLElement>('#pointer')!
  const nextTips=['gold','cyan'].map(style=>{
    const marker=document.createElement('i')
    marker.className='nextDefender '+style
    marker.hidden=true;tip.parentElement!.append(marker)
    return marker
  })
  function playerAt(m:Match,x:number,y:number,seat:0|1){
    const id=seat?m.secondActive:m.active
    if(!m.players[id]||m.restartKind||m.phase!=='play'||m.players[m.owner]?.team===m.players[id].team)return
    let best=34,hit:number|undefined
    for(const p of m.players){
      if(p.team!==m.players[id].team||m.isKeeper(p.id))continue
      cam.camera!.worldToScreen(pos.set(p.x,1.04,p.z),projected)
      const d=Math.hypot(projected.x-x,projected.y-y)
      if(d<best){hit=p.id;best=d}
    }
    return hit
  }
  const offer=document.querySelector<HTMLElement>('#offer')!
  let outletMix=0,outletX=0,outletZ=0,spreadX=0,spreadZ=0
  let skyLens:ReturnType<typeof overhead>|undefined
  let pace=0,pan=0,wideMix=0,sideMix=0
  const pos=new pc.Vec3(),projected=new pc.Vec3()
  let variant=-1
  let spotClock=0,taker=-1, lensTime=0, hero=0, trackX=0,trackZ=0,clock=0,wasMenu=true,hitY=0, start:Match|null=null, lastRestart:string|null=null
  // Seul appel de la couche corps : après toutes les poses de jeu d'un
  // personnage, avant le tissu et la correction des appuis.
  const incarner=(r:typeof rigs[number],id:number,p:{vx:number,vz:number},dt:number,libre=false,virage=0,
    regard:{x:number,y?:number,z:number}|null=null,etat:Partial<Etat>={},coupure=false)=>r.corps.appliquer(dt,{id,horloge:clock,
      vitesse:{x:p.vx,z:p.vz},allure:r.run,phase:r.stride,virage,cap:r.angle,regard:regard&&{x:regard.x,y:regard.y??1.45,z:regard.z},libre,coupure,etat,
      loin:r.entity.getPosition().distance(cam.getPosition())})
  app.start()
  const heldBall=new pc.Vec3()
  const goalLabel=document.getElementById('cue')!
  const flare=(document.getElementById('effects') as HTMLCanvasElement).getContext('2d')!
  type Frame = {
    guardView?:boolean;take?:Take;quiet?:boolean
    menu?:keyof typeof courtyardSquads; view?:number; speech?:Caption|null; charge?:number
    partner?:number; approach?:number; preview?:number; previewVariant?:number
    runStudy?:boolean; demo?:number; lesson?:number
  }
  // Hors simulation, comme la galerie. Le décor reste celui de la finale,
  // même si le dernier tir a basculé sur la caméra des penalties.
  const podium=winnerCeremony(app,cam,sun,rigs,shadows,incarner)
  // side : camp de la nation victorieuse à la Maracana (0 ou 1) ; sans objet à la Coupe TCHIN-TCHIN.
  function ceremony(m:Match,elapsed:number,quiet=false,side=0){
    rain.hide();referees.hide()
    const still=quiet||reduced.matches
    const dt=podium.advance(elapsed,still)
    clock+=dt
    const mini=m.options.rule==='mini'
    animate(clock,elapsed>=3.35||still,m,false,0,mini)
    updateGrass(clock,mini,m.stadium.id,m.maracana)
    cam.camera!.rect=full
    frames.enabled=ball.enabled=ballShadow.enabled=lostBall.enabled=ring.enabled=partnerRing.enabled=false
    players.enabled=true
    // À la Maracana, six joueurs de champ par camp et pas de gardien.
    if(mini||m.maracana)dress();else dress(2,5)
    wasMenu=true
    app.autoRender=false
    app.renderNextFrame=true
    return podium.pose(elapsed,dt,still,lineup(m.maracana?'world':mini?'mini':'cup',side))
  }
  let guests:ReturnType<typeof createArrival>|undefined
  function arrival(m:Match,shot:Shot,cut:boolean,dt:number,still:boolean){
    rain.hide();referees.hide()
    podium.hide()
    clock+=dt
    animate(clock,!shot.street,m,true,shot.street?5:0)
    const mini=m.options.rule==='mini'
    updateGrass(clock,mini,m.stadium.id,m.maracana)
    cam.camera!.rect=full
    frames.enabled=ballShadow.enabled=lostBall.enabled=ring.enabled=partnerRing.enabled=false
    players.enabled=true
    if(mini)dress();else dress(2,5)
    guests??=createArrival(app,cam,sun,rigs,shadows,ball,incarner,m.options.cupRound===3?podium.prepare('tchin'):undefined,m.options.rule==='maracana'?'timed':m.options.rule)
    guests.pose(shot,cut,dt,still)
    wasMenu=true
    app.autoRender=false
    app.renderNextFrame=true
  }
  function frame(m:Match,dt:number,options:Frame) {
    if(guests){guests.destroy();guests=undefined}
    podium.hide()
    if(m.options.cupRound===3&&m!==start)podium.prepare('tchin')
    const {menu=false,view=TOP,speech=null,charge=0,preview,partner=-1,approach=0,
      previewVariant=0,runStudy=false,demo=-1}=options
    const {take,quiet=false}=options
    const lower=!menu&&vfx.quality.lowerResolution
    if(lower!==lowerResolution){
      lowerResolution=lower
      resize()
    }
    const intro=m.series.intro,transition=intro?fade((m.series.clock-2.7)/1.5):0
    const s=m.spot
    clock+=dt
    const X=m.pitch.halfLength
    updateGrass(clock,!menu&&!m.hasKeepers,menu?undefined:m.stadium.id,!menu&&m.maracana)
    animate(clock,!menu && m.phase==='goal',menu?undefined:m,demo>=0)
    const ratio=innerWidth/innerHeight
    const portrait=ratio<.98
    const b=m.ball
    const delivery=m.retrieval
    lostBall.enabled=!menu&&!!delivery?.original
    if(delivery?.original){
      const old=delivery.original
      lostBall.setLocalScale(.423,.423,.423)
      lostBall.setPosition(old.x,Math.max(.2115,old.y),old.z)
    }
    let hit:ReturnType<typeof displayContact>=null
    // Le squelette se présente au code de jeu comme avant la 0.10.
    for(const r of rigs)r.corps.reprendre()
    if(menu){
      rain.hide();referees.hide()
      metrics?.hide()
      dress(-1,-1,courtyardSquads[menu])
      players.enabled=ball.enabled=true
      frames.enabled=ring.enabled=partnerRing.enabled=false
      cam.camera!.rect=ratio<=1?top:right
      const step=reduced.matches?0:Math.min(dt,.09)
      courtTime+=step
      playRally(courtTime,ratio,i=>{
        const r=rigs[i]
        incarner(r,i,idleCloth,step,false,0,null,{},!wasMenu)
        r.cloth?.(idleCloth,step,r.stride,false,true)
        if(r.hair)r.locks(step,.4*Math.sin(courtTime*3.31+i),.28*Math.cos(courtTime*4+i))
      })
      for(const r of rigs)if(r.entity.enabled){r.down=r.gaze(clock,sun,menu?ball.getPosition():b);r.lod(lightKit||r.entity.getPosition().distance(cam.getPosition())>26)}
      app.autoRender=false; app.renderNextFrame=true
      wasMenu=true
      return
    }
    cam.camera!.rect=full
    app.autoRender=true
    players.enabled=ball.enabled=ring.enabled=true
    // Les deux renforts du grand terrain ne doivent pas rester dans le
    // prochain match à six, même après une démonstration ou un but.
    for(let i=m.players.length;i<rigs.length;i++)rigs[i].entity.enabled=shadows[i].enabled=false
    const goal=demo<0&&m.phase==='goal'&&!s, sign=s?(s.team?-1:1):m.scorer===0?1:-1
    const a=m.players[m.active]
    const first=wasMenu||start!==m||(!goal&&lensTime>0)||!!(!delivery&&m.restartKind&&lastRestart!==m.restartKind)
    if(goal&&(lensTime===0||start!==m)){
      variant=preview===undefined?matchCelebration(variant,celebrationVariants.length,m):previewVariant
      const team=m.players.filter(p=>p.team===m.scorer&&!m.isKeeper(p.id))
      hero=m.goalPlayer>=0&&!m.isKeeper(m.goalPlayer)&&m.players[m.goalPlayer]?.team===m.scorer?m.goalPlayer:
        team.sort((u,v)=>Math.hypot(u.x-b.x,u.z-b.z)-Math.hypot(v.x-b.x,v.z-b.z))[0].id
      hitY=Math.max(.22,b.y)
    }
    start=m;lastRestart=m.restartKind
    lensTime=goal?(preview??(lensTime+dt)):0
    const close=lensTime>.69
    // Bandeau de but : minutage et écriture dans src/vfx/ecran.ts.
    annonceBut(m,goal?lensTime:0,member(hero).name,variant,quiet||reduced.matches)
    frames.enabled=!close
    const onPost=m.events.includes('post')?Math.sign(b.x):0
    const netTime=s?.result==='goal'?Math.max(.008,((s.tick-s.strike)/120)-.29):demo>=0?preview??0:lensTime
    const practiceHit=m.warmupGoalTime>0
    const wave=netMotion(m.goalHalfWidth,m.crossbar,practiceHit?Math.max(.008,.65-m.warmupGoalTime):netTime,
      practiceHit?Math.sign(b.x):sign,b.y,b.z,dt,onPost)
    goalLabel.classList.toggle('glory',close)
    if(goal){
      goalLabel.style.setProperty('--cue-in',String(Math.min(1,lensTime*8)))
      goalLabel.dataset.scorer=member(hero).name
    }
    const holdId=!delivery?.self&&m.restartKind==='throw'&&(!delivery||delivery.catch>0)?m.restartPlayer:-1
    const wide=view===1
    const penalty=!intro&&(!!s||m.shootout||m.penaltyActive)
    if(s)taker=s.player
    if(penalty&&m.restartKind==='penalty'){taker=m.restartPlayer;spotClock=0}
    else if(penalty)spotClock+=dt
    else {taker=-1;spotClock=0}
    const inSpot=penalty&&!goal
    const behind=(options.guardView??s?.team===1)&&!take?.replay
    const opacity=behind&&(inSpot||transition>0)?.11:1
    if(mesh.opacity!==opacity){mesh.opacity=opacity;mesh.update()}
    const ceremony=penaltyEntry(s?.entry??0)
    const guard=s?.keeper??m.keeper
    const secured=!legacy&&s?.contact?.kind==='catch'
    if(secured)heldBall.set(b.x,b.y,b.z)
    const atGoal=(id:number)=>inSpot?guard===id:m.isKeeper(id)
    const keeper=inSpot?m.players[guard]:undefined
    if(inSpot)dress(keeper?.team===0?keeper.id:-1,keeper?.team===1?keeper.id:-1)
    else if(m.hasKeepers)dress(2,5)
    else dress()
    ring.enabled=!goal&&!penalty&&!delivery
    tip.hidden=goal||penalty||!!delivery
    const focus=first?1:1-Math.exp(-7.3*dt)
    const lens=first?1:1-Math.exp(-6*dt)
    wasMenu=false
    wideMix=follow(wideMix,wide?1:0,lens)
    sideMix=follow(sideMix,view===2?1:0,lens)
    const maxTrack=portrait?X-1.4:X-4.1-wideMix*1.65
    // L'anticipation s'appuie sur la vitesse du porteur. Le petit va-et-vient
    // de la balle entre ses pieds ne doit pas se propager à la caméra.
    const carrier=m.players[m.owner]
    const vx=carrier?.vx??b.vx,vz=carrier?.vz??b.vz
    const speed=clamp((Math.hypot(vx,vz)-2.1)/5,0,1)
    pace=follow(pace,speed,first?1:1-Math.exp(-2.5*dt))
    pan=follow(pan,clamp(vx*.24,-1.9,1.9),first?1:1-Math.exp(-4.8*dt))
    const aim=m.players[m.receiver]??m.players[partner]??a
    const dx=.72*b.x+.16*a.x+.12*aim.x+pan
    trackX=follow(trackX,clamp(dx,-maxTrack,maxTrack),focus)
    trackZ=follow(trackZ,clamp(.68*b.z+.2*a.z+.12*aim.z+clamp(vz*.14,-1.2,1.2),1-m.pitch.halfWidth,m.pitch.halfWidth-1),focus)
    const release=m.keeperRelease>0||m.restartKind==='goalKick'
    const height=portrait?11.45+6.7*wideMix-3.7*sideMix:5.22+8.58*wideMix-1.79*sideMix+.42*pace
    const z=15.3+4.5*wideMix-1.2*sideMix
    cam.camera!.fov=portrait?follow(clamp(51/Math.sqrt(ratio/.65),54,67),clamp(69/Math.sqrt(ratio/.65),63,88),wideMix):clamp((70+3*wideMix)/ratio,42-3*sideMix,58)+1.45*pace
    const facing=m.secondHalf?-1:1
    const shift=portrait?0:(1-sideMix-wideMix)*1.72
    cam.setPosition(trackX*(.81+.11*sideMix)-shift*facing,height,z*facing+trackZ*(.66+.15*sideMix))
    cam.lookAt(trackX,1.29*(1-wideMix)+.38*sideMix,trackZ*(.8+.1*sideMix)-.25*facing)
    // La relance doit montrer le porteur et le partenaire visé jusque dans
    // les formats étroits. Un zoom progressif évite le saut au retour au jeu.
    const wantsOutlet=release&&!!m.players[partner]
    const outlet=m.players[partner]
    if(wantsOutlet){
      const blend=first||outletMix<.01?1:1-Math.exp(-dt*9)
      outletX=follow(outletX,(a.x+outlet.x)*.5,blend)
      outletZ=follow(outletZ,(a.z+outlet.z)*.5,blend)
      spreadX=follow(spreadX,Math.abs(a.x-outlet.x),blend)
      spreadZ=follow(spreadZ,Math.abs(a.z-outlet.z),blend)
    }
    outletMix=follow(outletMix,wantsOutlet?1:0,first?1:1-Math.exp(-dt*6))
    if(outletMix>.003){
      const h=Math.max(10.8,8.7+.33*spreadX+.29*spreadZ)
      const d=Math.max(14.5,(spreadX+5)*.56/Math.max(.33,ratio)/Math.tan(cam.camera!.fov*Math.PI/360))
      const posA=cam.getPosition(),dirA=cam.getRotation().clone()
      const origin=pos.set(posA.x,posA.y,posA.z)
      cam.setPosition(outletX,h,d*facing+outletZ)
      cam.lookAt(outletX,.65,outletZ)
      cam.setPosition(new pc.Vec3().lerp(origin,cam.getPosition(),outletMix))
      cam.setRotation(new pc.Quat().slerp(dirA,cam.getRotation(),outletMix))
    }
    if(delivery && !quiet && !reduced.matches) followReturn(cam,m,ratio)
    if(holdId>=0||m.throwTime>0){
      const th=m.players[holdId>=0?holdId:m.thrower]
      const fade=holdId>=0?Math.min(1,m.throwWindup*3.3):Math.min(1,m.throwTime*3.8)
      const weight=fade*fade*(3-2*fade)
      if(weight>0){
        const original=cam.getPosition().clone(),target=cam.getRotation().clone()
        cam.camera!.fov=follow(cam.camera!.fov,portrait?51:38,weight)
        cam.setPosition(th.x-facing*(portrait?1.6:2.7),2.3,th.z+facing*(portrait?4.3:4.85))
        cam.lookAt(th.x,1.33,th.z)
        cam.setPosition(new pc.Vec3().lerp(original,cam.getPosition(),weight))
        cam.setRotation(new pc.Quat().slerp(target,cam.getRotation(),weight))
      }
    }
    if(view===TOP&&!inSpot&&!goal&&demo<0){
      skyLens=overhead(m,ratio,first?undefined:skyLens,focus)
      const {x,z,eye,offset,fov}=skyLens
      cam.camera!.fov=fov
      cam.setPosition(x,eye,z+offset)
      cam.lookAt(x,0,z)
    }else skyLens=undefined
    const end=intro?(m.series.first?-1:1):s?(s.team?-1:1):Math.sign(b.x)||1
    if(inSpot||transition>0){
      const lens=behind?guardLens(ratio):penaltyLens(ratio)
      const lensFrom=cam.camera!.fov,eyeFrom=cam.getPosition().clone(),angleFrom=cam.getRotation().clone()
      cam.camera!.fov=lens.fov*(1-(take?.zoom??0))
      const swing=quiet?0:ceremony.look
      cam.setPosition(end*(X-lens.distance),lens.eye-.19*swing,end*.44*swing)
      cam.lookAt(end*(X-(behind?1.8:0)),lens.target,0)
      if(transition){
        cam.camera!.fov=follow(lensFrom,lens.fov,transition)
        cam.setPosition(eyeFrom.lerp(eyeFrom,cam.getPosition(),transition))
        cam.setRotation(angleFrom.slerp(angleFrom,cam.getRotation(),transition))
      }else if(take?.replay){
        cam.camera!.fov=portrait?45:33
        cam.setPosition(end*(X-3.45),1.6,6.15*end)
        cam.lookAt(end*(X-1.04),1.13,0)
      }
    }
    if(goal&&!close){
      // Entrer au ras de la ligne en restant du côté ouvert de la cage.
      const push=reduced.matches?.44:1-Math.exp(-4.7*lensTime)
      const across=b.z>0?-1:1
      const width=Math.min(1,m.goalHalfWidth/1.92)
      cam.camera!.fov=(portrait?57:39)-6*push
      cam.setPosition(sign*(X-3.05+push*1.49),.57+.18*push+hitY*.34,across*(1.74+push*.46)*width)
      cam.lookAt(sign*(X+.76),.17+Math.min(hitY,m.crossbar-.17)*.81,b.z*.89)
    }
    if(runStudy){
      cam.camera!.fov=portrait?48:32
      cam.setPosition(a.x+2,1.1,a.z+4.2)
      cam.lookAt(a.x+.3,.93,a.z)
      ring.enabled=partnerRing.enabled=false
      tip.hidden=true
    }
    let demoMate=-1
    if(demo>=0){
      const actor=m.players[demo],dir=actor.team===0?1:-1
      // Les relances de la galerie visent Aïcha ou Mélissa. Pour une
      // frappe, seul le gardien adverse partage le plan avec le tireur.
      demoMate=m.galleryPeer>=0?m.galleryPeer:m.isKeeper(demo)?(actor.team===0?1:4):(actor.team===0?5:2)
      const delta=Math.max(0,dir*(b.x-actor.x)-.6)
      const weight=1-Math.exp(-.28*delta)
      const where=actor.x+dir*(.68+.8*delta)
      cam.camera!.fov=portrait?54:38
      cam.setPosition(where-dir*(1.8+weight*3),1.7+weight*2.1,b.z*.6+(portrait?6:4.9)+weight*2.85)
      cam.lookAt(where,1.03+Math.max(0,b.y-.7)*.59,b.z*.9)
      ring.enabled=partnerRing.enabled=false
      tip.hidden=true
    }
    let slide
    if(close){
      slide=celebrate(m,rigs,shadows,cam,hero,lensTime,clock,variant)
    }
    if(close)for(const [i,rig] of rigs.entries()){
      if(!rig.entity.enabled)continue
      // Joie des buteurs, déception des autres (le héros a déjà son visage, même horloge).
      rig.mood(clock,m.players[i].team===m.scorer?1:0,0,0,m.players[i].team!==m.scorer)
      incarner(rig,i,idleCloth,dt,false,0,null,{celebration:true})
      rig.cloth?.(idleCloth,dt,rig.stride,true,false)
      for(let j=0;j<2;j++)rig.grip(j,celebrationGrip(variant,lensTime,j,i===hero))
    }
    const tick=metrics?performance.now():0
    if(!close)for(const [i,p] of m.players.entries()){
      const r=rigs[i],v=Math.hypot(p.vx,p.vz)
      const rally=s?.result==='save'&&!!take?.decision&&!take.replay&&p.team!==s.team&&i!==guard
      const signal=goal&&p.team===m.scorer&&m.isKeeper(i)
      const visible=(!m.warmup||p.team===0)&&(signal||!goal&&(!inSpot||i===taker||i===guard||rally)&&(demo<0||i===demo||i===demoMate))
      r.entity.enabled=shadows[i].enabled=visible
      if(!visible)continue
      r.run=first?0:follow(r.run,Math.min(1,v/4.65),Math.min(1,dt*14))
      if(delivery?.self&&m.restartPlayer===i){
        r.angle=Math.atan2(p.fx,p.fz)
        pickupPose(r,p,b,delivery)
        for(const [j,wrist] of r.wrists.entries()){
          wrist?.setLocalEulerAngles(0,0,0)
          r.grip(j,delivery.method==='hands'?.21*(1-delivery.catch):.21)
        }
        r.mood(clock,0,.42,0,false,false,r.down)
        incarner(r,i,p,dt,true,0,b,{ramassage:true},first)
        const soles=r.cloth?.(p,first?.2:dt,r.stride,true,true)
        if(metrics&&soles&&i===m.active)metrics.sample(soles)
        shadows[i].setPosition(p.x,.012,p.z)
        continue
      }
      const hold=holdId===i, toss=m.thrower===i?m.throwTime/.34:0
      const caught=m.owner===i?m.catchPose:0
      const keep=i!==demo&&atGoal(i)&&!m.keeperRoaming(i)&&!hold&&m.owner!==i&&m.restartPlayer!==i&&p.kick<=0
      const run=keep||hold?0:r.run
      r.stride+=dt*(5+v*1.77)
      const stride=Math.sin(r.stride)*run
      const turn=Math.atan2(p.fx,p.fz)-r.angle
      r.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*(first?1:Math.min(1,dt*16))
      const strain=demo>=0?(i===demo?charge:0):chargeAt(m,i,charge)
      const strike=p.kick>0?Math.sin(p.kick/.32*Math.PI):0
      const bend=clamp(p.lunge*9,0,1)
      const breath=Math.sin(clock*2.65+i)
      const stance=keep?1:hold?0:.32+.14*breath
      const pose=hold||toss>0?throwPose(m.throwWindup,toss,breath):null
      if(delivery && hold && pose){
        const u=fade((delivery.elapsed-delivery.duration+.30)/.30)
        pose.height=follow(1.22,pose.height,u)
        pose.depth=follow(.46,pose.depth,u)
      }
      const dive=keep?m.keeperDive(i):0
      const reach=keep&&inSpot&&spotClock>0?Math.sin(Math.min(1,spotClock/.45)*Math.PI)*clamp(p.vz*.19,-1,1)*end:dive*(p.team===0?-1:1)
      const lift=hold&&pose?-pose.crouch:-.105*stance-.07*bend-.063*stride*stride+.028*run
      const shooting=inSpot&&i===taker
      const waiting=shooting&&m.restartKind==='penalty'
      const entry=waiting?penaltyRun(approach,ratio):null
      if(entry&&s?.entry){
        entry.back=follow(.5,entry.back,ceremony.retreat)
        entry.z=follow(.08,entry.z,ceremony.retreat)
        entry.step=ceremony.step
        entry.yaw*=ceremony.retreat
      }
      const wind=entry?.bank??0
      const followShot=shooting&&!waiting?Math.exp(-8*spotClock):0
      const px=entry?end*(m.pitch.spot-entry.back):p.x+.03*end*followShot
      const pz=entry?end*entry.z:p.z+.14*end*followShot
      const bounce=entry?.step??0
      r.entity.setLocalPosition(px,lift-.065*Math.abs(reach)-.025*wind+.045*bounce*bounce,pz)
      if(hold)r.angle=Math.atan2(p.fx,p.fz)
      const heading=entry?end*Math.PI/2+entry.yaw:r.angle
      if(entry)r.angle=heading
      r.entity.setLocalEulerAngles(0,heading*180/Math.PI,0)
      const tilt=pose?pose.tilt:5+10*wind+run*14+13*bend+9*stance+8*strain
      const bank=keep?-37*reach-p.vz*(p.team===0?-1:1)*1.15:4*stride-8*strike+Math.sin(turn)*run*8
      r.body.setLocalEulerAngles(tilt,9*stride-11*strain-17*wind+16*strike,bank)
      if(caught)r.entity.getWorldTransform().transformPoint(pos.set(0,1.18+.02*breath,.407),heldBall)
      if(hold&&pose)r.entity.getWorldTransform().transformPoint(pos.set(0,pose.height,pose.depth),heldBall)
      r.head.setLocalEulerAngles(hold?-tilt-7:-tilt*.58+1.8*breath,entry?-27*entry.yaw:-6*stride,-bank*.58)
      r.mood(clock,0,Math.min(1,run*.6+strike+strain+stance*.4+(waiting?.51:0)+(m.owner===i&&!m.isKeeper(i)&&!p.sprinting?.3:0)),
        Math.max(0,run-.51,strike,strain,Math.abs(dive)),p.team!==m.scorer&&goal||s?.result==='miss'&&i===taker,
        !!caught||onPost!==0||s?.result==='save'&&guard===i,r.down,
        Math.max(Math.abs(dive),bend,clamp(1.6*(p.slide??0),0,1),clamp(4*(p.stumble??0),0,1)))
      // Petits ressorts amortis. Les mèches suivent la rotation du crâne avec retard.
      if(r.hair){
        const drag=clamp(Math.sin(turn)*3.5,-1,1)
        const lag=run*Math.cos(2*r.stride)*.95+strike*.7+(pose?Math.cos(m.throwWindup*6)*.42:0)+.085*Math.sin(clock*2+i)
        r.locks(dt,lag,.48*stride+drag)
      }
      r.limbs.forEach(({leg,shin,upper,lower},k)=>{
        r.grip(k,hold||caught||toss||keep?0:.2+.13*run+.14*strain)
        const side=k===0?1:-1, step=stride*side
        const knee=run*Math.max(0,Math.cos(r.stride)*side)
        const volley=(shooting?k===0:k===1)?strike*64+45*bend-33*strain:-9*strike
        const flex=7+stance*38
        let thigh=-tilt-flex*.51+step*40-9*run-20*knee-volley
        let calf=flex+57*knee+11*run+11*strike+strain*(k?41:0)
        let arm=-2-43*step-7*run, elbow=-24-43*run-11*breath
        let spread=4+run*8+strike*37+strain*23
        if(entry){
          const u=entry.strike
          thigh+=side*(8*(1-approach)+33*bounce)+(k? -8*wind : 19*entry.pull-26*u)
          calf+=Math.max(0,side*bounce)*29+(k?wind*9:entry.pull*40)
          arm+=side*wind*31
          spread+=wind*20+u*27
        }else if(followShot&&k===0)thigh-=26*followShot
        if(keep){
          const moving=Math.min(1,Math.abs(p.vz)*.32)
          const shuffling=moving*Math.sin(15*clock)
          thigh+=shuffling*side*12
          calf+=Math.max(0,side*shuffling)*12
          arm=-26+5*breath-14*moving
          spread=32+moving*18+Math.abs(reach)*43
          elbow=-31+17*Math.abs(reach)
        }
        if(toss>0){
          const u=1-toss
          arm=-22-105*toss;elbow=-18+8*Math.sin(Math.PI*u);spread=-6+13*u
          thigh=-tilt-7+side*9;calf=15
        }
        leg.setLocalEulerAngles(Math.max(-96,thigh),-side*4,side*(keep?16:6)-bank*.63)
        shin.setLocalEulerAngles(calf,0,0)
        upper.setLocalPosition(side*.205,.404+(hold?.045:.045*toss),0)
        if(hold&&pose){
          throwFeet(r.body,r.limbs[k],side,pose.crouch)
          grip(upper,lower,side,heldBall,r.entity.getRotation())
          if(delivery && delivery.catch<1){
            const reach=delivery.catch
            for(const [node,angle] of [[upper,-21],[lower,-33]] as const){
              node.setLocalRotation(new pc.Quat().slerp(new pc.Quat().setFromEulerAngles(angle,0,0),node.getLocalRotation(),reach))
              node.setLocalScale(1,follow(1,node.getLocalScale().y,reach),1)
            }
          }
        }
        else{
          upper.setLocalScale(1,1,1);lower.setLocalScale(1,1,1)
          upper.setLocalEulerAngles(arm,-side*7,side*spread)
          lower.setLocalEulerAngles(elbow,side*8,0)
          if(caught&&legacy){
            const restA=upper.getLocalRotation().clone(),restB=lower.getLocalRotation().clone()
            grip(upper,lower,side,heldBall,r.entity.getRotation())
            for(const [bone,rest] of [[upper,restA],[lower,restB]] as const){
              bone.setLocalRotation(new pc.Quat().slerp(rest,bone.getLocalRotation(),caught))
              bone.setLocalScale(1,follow(1,bone.getLocalScale().y,caught),1)
            }
          }
          if(toss>.42 && pose){
            const endA=upper.getLocalRotation().clone(),endB=lower.getLocalRotation().clone()
            const target=r.entity.getWorldTransform().transformPoint(pos.set(0,pose.height,pose.depth))
            grip(upper,lower,side,target,r.entity.getRotation())
            const k=(1-toss)/.58
            for(const [bone,rotation] of [[upper,endA],[lower,endB]] as const){
              bone.setLocalRotation(new pc.Quat().slerp(bone.getLocalRotation(),rotation,k))
              bone.setLocalScale(1,follow(bone.getLocalScale().y,1,k),1)
            }
          }
        }
      })
      const dueling=!penalty&&!hold&&!caught&&!goal&&duelPose(r,p,b)
      if(dueling&&p.slide){
        const contact=Math.min(1,(1-p.slide)*8,p.slide*3.6)
        r.head.rotateLocal(26*contact,0,-(p.tackleFoot??0)*10*contact)
      }
      const guarding=!legacy&&!dueling&&atGoal(i)&&!hold&&toss<=0&&!goal&&(keep||caught>0||p.kick>0)
        &&poseKeeper(r,m,p,clock+(take?.freeze??0)*.1,heldBall,take?.freeze)
      if(!guarding&&!dueling&&!penalty&&!keep&&!caught&&!hold&&toss<=0&&p.lunge<=0&&!goal){
        stridePose(r,p,turn,clock,dt,m.owner===i,undefined,m.owner===i?b:undefined,m.dribblePhase)
        r.graph?.(v,r.stride/(2*Math.PI),dt,turn)
        strikePose(r,i,p.kick,strain,m.boosted&&m.boostPlayer===i,run,b,dt,!legacy)
        if(!legacy&&m.owner===-1&&m.lastKicker===i&&p.kick>.22)hit=displayContact(r,b,p.kick,dt)
      }
      const passing=m.owner===i&&strain===0&&partner>=0
      const target=passing?m.players[partner]:secured&&i===guard?heldBall:b
      if(!hold&&!toss&&!entry&&target){
        const aiming=m.owner===i&&strain>0
        const dx=aiming?(p.team===0?X:-X)-p.x:target.x-p.x
        const dz=aiming?-p.z:target.z-p.z
        const yaw=r.look(dt,heading,dx,dz,first)
        r.head.rotateLocal(0,yaw*(aiming?.78:passing?.68:i===m.owner?.12:.63),0)
      }
      if(!legacy&&(dueling||keep||caught||hold||penalty||toss>0)){
        for(const wrist of r.wrists)wrist?.setLocalEulerAngles(0,0,0)
      }
      if(s&&shooting){
        plant(r,m)
        if(s.entry){
          const w=ceremony.bend
          r.body.rotateLocal(64*w,-8*w,0)
          r.head.rotateLocal(-18*w,-12*ceremony.look,0)
          r.entity.translateLocal(0,-.355*w,0)
          for(const [index,l] of r.limbs.entries()){
            const side=index?-1:1
            placeShoe(r.body,l,.91+r.entity.getPosition().y,.17*side,.03*side-.21*bounce*side,Math.max(0,side*bounce)*.11)
            const hold=1-fade((225-s.entry)/25)
            if(!hold)continue
            const a=l.upper.getLocalRotation().clone(),bRot=l.lower.getLocalRotation().clone()
            grip(l.upper,l.lower,side,pos.set(b.x,.265+ceremony.ball,b.z),r.entity.getRotation())
            for(const [part,rot] of [[l.upper,a],[l.lower,bRot]] as const){
              part.setLocalRotation(new pc.Quat().slerp(rot,part.getLocalRotation(),hold))
              part.setLocalScale(1,follow(1,part.getLocalScale().y,hold),1)
            }
          }
        }
      }
      signaturePose(r,m,i,strain)
      if(signal){
        const u=Math.sin(Math.PI*Math.min(1,lensTime/.73))
        r.limbs[0].upper.setLocalEulerAngles(-25,8,15+132*u)
        r.limbs[0].lower.setLocalEulerAngles(-52,0,0);r.grip(0,.8)
        r.head.rotateLocal(-8*u,26*u,0)
      }
      if(m.contactMove?.id===i&&!goal){
        const u=clamp((m.contactMove.until-m.playTick)/32,0,1)
        const near=m.contactMove.style
        if(near==='head'){
          r.head.rotateLocal(27*u,-11*u,0)
          r.body.rotateLocal(12*u,0,0)
          for(const [j,l] of r.limbs.entries())placeShoe(r.body,l,.91+r.entity.getPosition().y,(j?-1:1)*.17,.08,0)
        }else if(near==='heel'||near==='volley'){
          const j=i===1||i===4?0:1
          placeShoe(r.body,r.limbs[j],.91+r.entity.getPosition().y,(j?-1:1)*(.17+.09*u),
            (near==='heel'?-.4:.46)*u,(near==='heel'?.2:.63)*u)
          r.head.rotateLocal(0,near==='heel'?48*u:0,0)
        }
      }
      const trick=m.trick
      if(trick&&i===trick.actor&&!penalty&&!goal)trickPose(r,p,trick)
      if(trick?.won&&trick.rival===i&&trick.kind==='bridge'){
        const f=trickFrame(trick)
        r.entity.setPosition(p.x,-.13,p.z)
        for(const [j,l] of r.limbs.entries())placeShoe(r.body,l,.78,(j?-1:1)*(.18+.17*f.w),0,0)
      }
      if(s?.result==='goal'&&i===guard){
        const reaction=s.dive?.u?diveTime(s)-1.60:(s.tick-s.strike)/120-1.1
        if(reaction>0)emotion(r,false,reaction,i)
      }
      if(rally){
        const u=fade(((take?.age??0)-.1)/.78),k=m.players[guard]
        const x=follow(p.x,k.x-end*(1+i%3*.5),u),z=follow(p.z,k.z+((i%3)-1)*1.35,u)
        r.entity.setPosition(x,0,z);r.entity.setEulerAngles(0,Math.atan2(k.x-x,k.z-z)*180/Math.PI,0)
        stridePose(r,{...p,x,z,vx:end*4.8*(1-u),vz:0},0,clock,dt,false)
        emotion(r,true,Math.max(0,u-.49),i)
      }
      incarner(r,i,p,dt,!dueling&&!keep&&!caught&&!hold&&!penalty&&!p.kick&&!p.lunge,Math.atan2(Math.sin(turn),Math.cos(turn)),target,
        {gardien:keep||!!guarding,plongeon:dive,tientBallon:hold||!!caught,touche:toss,frappe:strike,charge:strain,
          tacle:Math.max(bend,p.slide?1:0),duel:!!dueling,penalty:penalty&&(i===taker||i===guard),porteur:m.owner===i,ballon:hold?heldBall:null},first)
      const soles=r.cloth?.(p,first?.2:dt,r.stride,true,!dueling&&!keep&&!caught&&!hold&&!penalty&&!p.kick&&!p.lunge,hold||toss>0)
      if(metrics&&soles&&i===m.active)metrics.sample(soles)
      shadows[i].setPosition(r.entity.getLocalPosition().x,.012,r.entity.getLocalPosition().z)
    }
    for(const r of rigs)if(r.entity.enabled){r.down=r.gaze(clock,sun,menu?ball.getPosition():b);r.lod(lightKit||r.entity.getPosition().distance(cam.getPosition())>26)}
    metrics?.record(performance.now()-tick)
    ball.enabled=!close
    const size=s||transition?.22:inSpot?.26:.423
    ball.setLocalScale(size,size,size)
    const by=netTime?clamp((goal?hitY:b.y)-2.1*Math.max(0,netTime-.15)**2,.222,m.crossbar-.26):Math.max(size*.5,b.y-(inSpot?.05:0))
    const bx=netTime?sign*(X+ballDepth(m.goalHalfWidth,m.crossbar,by,netTime,wave)):b.x
    const bz=netTime?clamp(b.z,.26-m.goalHalfWidth,m.goalHalfWidth-.26):b.z
    if(transition)ball.setPosition(follow(b.x,end*m.pitch.spot,transition),.11,follow(b.z,0,transition))
    else if(secured)ball.setPosition(heldBall)
    else if(s)ball.setPosition(b.x,Math.max(.11,b.y)+ceremony.ball,b.z)
    else if(holdId>=0 && (!delivery||delivery.flight>=1))ball.setPosition(heldBall)
    else if(m.catchPose)ball.setPosition(pos.set(follow(bx,heldBall.x,m.catchPose),follow(by,heldBall.y,m.catchPose),follow(bz,heldBall.z,m.catchPose)))
    else if(hit)ball.setPosition(hit.x,hit.y,hit.z)
    else ball.setPosition(bx,by,bz)
    ball.rotate(b.vz*dt*245,0,-b.vx*dt*245)
    ballShadow.setLocalScale(size*1.48,1,size*1.3)
    ballShadow.enabled=!close
    ballShadow.setPosition(ball.getPosition().x,.016,ball.getPosition().z)
    ring.setPosition(a.x,.034,a.z)
    const j2=m.players[m.secondActive]
    partnerRing.enabled=ring.enabled&&!!j2
    cyan.hidden=!partnerRing.enabled
    if(j2&&partnerRing.enabled){
      partnerRing.setPosition(j2.x,.059,j2.z)
      cam.camera!.worldToScreen(pos.set(j2.x,2.33,j2.z),projected)
      cyan.style.transform='translate('+Math.round(clamp(projected.x,13,innerWidth-13))+'px,'+Math.round(clamp(projected.y,20,innerHeight-11))+'px)'
    }
    pos.set(a.x,holdId===a.id?2.65:2.29,a.z)
    cam.camera!.worldToScreen(pos,projected)
    listenFrom(cam.getPosition(),cam.right)
    if(import.meta.env.DEV&&document.body.hasAttribute('data-routes')){
      const routes=routesFor(m.stadium.id,!m.hasKeepers)
      const overlay=flare
      if(overlay){
        overlay.save()
        overlay.fillStyle='#08252cea';overlay.fillRect(8,83,314,30+19*routes.length)
        overlay.font='bold 12px system-ui';overlay.fillStyle='#ffdd45'
        overlay.fillText('F8   •   −160 m                  0                  +160 m',17,100)
        for(const [index,r] of routes.entries()){
          const y=112+index*19
          overlay.fillStyle='#ffe66d';overlay.fillRect(23,y,280,1)
          overlay.fillRect(20,y-3,6,7);overlay.fillRect(301,y-3,6,7)
          overlay.fillStyle='#fff';overlay.fillText(r.kind+'  '+r.speed+' m/s',29,y+12)
        }
        overlay.restore()
      }
      for(const r of routes){
        const color=new pc.Color(1,.93,.09)
        for(const side of [-1,1]){
          const z=r.path+side*r.radius
          app.drawLine(new pc.Vec3(-gate,r.y+.13,z),new pc.Vec3(gate,r.y+.13,z),color,false)
          app.drawLine(new pc.Vec3(side*gate,r.y,z),new pc.Vec3(side*gate,r.y+6,z),color,false)
        }
      }
    }
    protect(m,clock)
    // Appel unique du système d'effets. Vrai : arrêt sur image, au rendu seulement.
    staging.view=view;staging.hero=hero;staging.variant=variant;staging.bx=bx;staging.by=by;staging.bz=bz
    staging.slide=!!slide;staging.slideX=slide?.x??0;staging.slideZ=slide?.z??0;staging.penalty=penalty;staging.demo=demo
    staging.lesson=options.lesson??-1;staging.partner=partner;staging.trauma=take?.trauma??0;staging.takeAge=take?.age??0
    // `quiet` vaut ici « Réduire les effets » : le système lit lui-même l'option et garde particules et sons.
    vfxOptions.goal=lensTime;vfxOptions.top=view===TOP&&!goal&&!penalty;vfxOptions.charge=charge
    if(demo>=0||preview!==undefined||take?.replay||penalty||intro)rain.hide()
    else rain.update(m,m.weatherSeed,quiet||reduced.matches,mobile||vfx.quality.tier==='low',dt)
    referees.update(m,dt,demo<0&&!take?.replay)
    // Arrêt sur image : rien n'est redessiné, ni la scène, ni le calque 2D, ni les repères.
    if(vfx.frame(m,dt,vfxOptions,staging)){app.autoRender=false;return}
    effects(m,dt,goal&&lensTime<1.1?null:speech,charge,clock,lensTime,first,slide,reduced.matches?undefined:[bx,by,bz],options.lesson,partner)
    if(portrait&&!goal&&!penalty&&demo<0)labels(flare,atGoal)
    for(const seat of [0,1] as const){
      const current=seat?m.secondActive:m.active,marker=nextTips[seat]
      marker.hidden=true
      if(!ring.enabled||!m.players[current]||m.options.control==='solo'||m.restartKind||m.players[m.owner]?.team===m.players[current].team)continue
      const q=m.players[m.nextDefender(seat)]
      if(!q||q.id===current)continue
      cam.camera!.worldToScreen(pos.set(q.x,2.13,q.z),projected)
      marker.hidden=false
      marker.style.transform='translate('+Math.round(projected.x)+'px,'+Math.round(projected.y)+'px)'
    }
    pos.set(a.x,holdId===a.id?2.65:2.29,a.z)
    cam.camera!.worldToScreen(pos,projected)
    tip.style.transform='translate('+Math.round(projected.x)+'px,'+Math.round(projected.y)+'px)'
    const target=m.players[partner]
    offer.hidden=!target||demo>=0||goal||penalty||(!release&&(!!m.restartKind||charge>0))||m.throwTime>0
    if(!offer.hidden){
      cam.camera!.worldToScreen(pos.set(target.x,2.15,target.z),projected)
      const x=clamp(projected.x,16,innerWidth-16)
      offer.classList.toggle('outlet',release)
      const direction=projected.x<x?90:projected.x>x?-90:0
      offer.style.transform='translate('+Math.round(x)+'px,'+Math.round(projected.y)+'px) rotate('+direction+'deg)'
    }
  }
  // La galerie utilise les vrais maillages du match, à un mètre du centre.
  function showcase(id:number,dt:number,match?:Match){
    rain.hide();referees.hide()
    podium.hide()
    lostBall.enabled=false
    cam.camera!.rect=full
    app.autoRender=true
    clock+=dt;animate(clock,false,match);updateGrass(clock,!!match&&!match.hasKeepers,match?.stadium.id,!!match?.maracana)
    dress()
    ball.setLocalScale(.423,.423,.423)
    ballShadow.setLocalScale(.62,1,.55)
    frames.enabled=players.enabled=ball.enabled=true
    ring.enabled=partnerRing.enabled=false
    for(const r of rigs)r.corps.reprendre()
    rigs.forEach((r,k)=>{r.entity.enabled=shadows[k].enabled=k===id})
    const r=rigs[id], swing=Math.sin(clock*2.25+id), idle=Math.cos(clock*1.55)
    const x=3.8, z=-1.1
    const tall=innerWidth/innerHeight<1
    cam.camera!.fov=tall?46:36
    cam.setPosition(x+.36*Math.sin(clock*.74),1.25,z+4.48)
    cam.lookAt(x+(tall?0:.32),tall?.87:.78,z)
    shadows[id].setPosition(x,.012,z)
    ballShadow.enabled=true
    ballShadow.setPosition(x-.53,.015,z+.19);ball.setPosition(x-.53,.209,z+.19)
    r.mood(clock,.46+.2*idle,0)
    r.entity.setPosition(x,-.018,z)
    r.entity.setLocalEulerAngles(0,(id%2?1:-1)*14+9*idle,0)
    r.body.setLocalEulerAngles(5+2.2*swing,5*idle,3*swing)
    r.head.setLocalEulerAngles(-3+2.8*idle,-11*idle,3*swing)
    if(r.hair)r.locks(dt,.41*Math.sin(clock*2.25+.45+id),.39*idle)
    for(const [i,l] of r.limbs.entries()){
      const side=i?1:-1
      r.grip(i,.17)
      l.upper.setLocalPosition(-side*.205,.404,0)
      l.upper.setLocalScale(1,1,1);l.lower.setLocalScale(1,1,1)
      l.leg.setLocalEulerAngles(-13+side*11,0,-side*8)
      l.shin.setLocalEulerAngles(14-side*8,0,0)
      l.upper.setLocalEulerAngles(2+12*side*swing,0,-side*(10+1.5*idle))
      l.lower.setLocalEulerAngles(-32-14*idle,0,0)
    }
    r.gaze(clock,sun);r.lod(false)
    incarner(r,id,idleCloth,dt)
    r.cloth?.(idleCloth,dt,r.stride,false,false,true)
    wasMenu=true
  }
  // Un seul rendu de la vraie scène. La copie est faite avant effacement de la
  // surface WebGL, sans deuxième contexte ni simulation supplémentaire.
  function scout(match:Match,destination:HTMLCanvasElement){
    rain.hide();referees.hide()
    podium.hide()
    const small=!match.hasKeepers
    updateGrass(clock,small,match.stadium.id,match.maracana)
    animate(clock,false,match)
    lostBall.enabled=players.enabled=ball.enabled=ballShadow.enabled=ring.enabled=partnerRing.enabled=false
    for(const shadow of shadows)shadow.enabled=false
    frames.enabled=true
    netMotion(match.goalHalfWidth,match.crossbar,0,0,0,0,0,0)
    const width=Math.min(1,2*canvas.height/canvas.width),height=canvas.width*width/(2*canvas.height)
    cam.camera!.rect=new pc.Vec4((1-width)/2,(1-height)/2,width,height)
    if(match.stadium.id==='quartier'){
      cam.camera!.fov=40
      cam.setPosition(5.1,3.85,6.2)
      cam.lookAt(-1.4,1.12,-10)
    }else if(match.stadium.id==='chezln'){
      // Depuis le rond central, garder la terrasse et les collines au-dessus de l'enseigne.
      cam.camera!.fov=34
      cam.setPosition(5.4,3.8,small?3.5:5)
      cam.lookAt(-.8,2.6,-16)
    }else{
      cam.camera!.fov=44
      const x=match.pitch.halfLength
      cam.setPosition(x*.32,small?5.3:6.4,small?10:13.6)
      cam.lookAt(-x*.35,1.4,-3.4)
    }
    app.autoRender=false;app.renderNextFrame=true
    app.once('postrender',()=>{
      if(!destination.isConnected)return
      const ctx=destination.getContext('2d')
      if(!ctx)return
      ctx.drawImage(canvas,(1-width)*canvas.width/2,(1-height)*canvas.height/2,
        width*canvas.width,height*canvas.height,0,0,destination.width,destination.height)
      destination.classList.add('exposed')
    })
    wasMenu=true
  }
  function portrait(id:number,canvasOut:HTMLCanvasElement,match:Match){
    showcase(id,0,match)
    if(match.hasKeepers)dress(2,5)
    const r=rigs[id]
    r.entity.setEulerAngles(0,-12,0)
    r.corps.reprendre()
    r.head.setLocalEulerAngles(3,7,0);incarner(r,id,idleCloth,0);r.mood(clock,.83,0)
    const where=r.head.getPosition()
    cam.setPosition(where.x,where.y+.14,where.z+2.14)
    cam.lookAt(where.x,where.y+.045,where.z)
    const w=canvas.width,h=canvas.height,d=Math.min(w,h)
    cam.camera!.fov=Math.atan(.31*h/d)*360/Math.PI
    app.autoRender=false;app.renderNextFrame=true
    app.once('postrender',()=>{
      canvasOut.getContext('2d')?.drawImage(canvas,(w-d)/2,(h-d)/2,d,d,0,0,canvasOut.width,canvasOut.height)
    })
  }
  function fitting(side:number,destination:HTMLCanvasElement,draft?:[number,number],match?:Match){
    const first=side*3
    const setup=()=>{
      showcase(first,match?0:.11,match)
      ball.enabled=ballShadow.enabled=false
      for(const [j,id] of [first,first+1].entries()){
        const r=rigs[id],turn=Math.sin(clock*2.35+id)
        const x=3.8+(j?.425:-.425)
        r.corps.reprendre()
        r.entity.enabled=shadows[id].enabled=true
        shadows[id].setPosition(x,.012,-1.1)
        r.entity.setPosition(x,0,-1.1)
        r.entity.setEulerAngles(0,(j?165:14)+turn*10,0)
        r.body.setLocalEulerAngles(3,turn*3,turn*1.6)
        r.head.setLocalEulerAngles(2,turn*7,0)
        r.mood(clock,.4,0)
        for(const [i,l] of r.limbs.entries()){
          const sign=i?1:-1
          l.upper.setLocalEulerAngles(4+turn*5*sign,0,-sign*12)
          l.lower.setLocalEulerAngles(-15,0,0)
          l.leg.setLocalEulerAngles(-4+sign*3,0,-sign*6)
          l.shin.setLocalEulerAngles(8,0,0)
        }
        incarner(r,id,idleCloth,0)
      }
    }
    if(draft)paintDraft(draft,setup);else setup()
    const w=canvas.width,h=canvas.height,width=Math.min(w,h*.825),height=width/.825
    cam.camera!.rect=new pc.Vec4((w-width)/(2*w),(h-height)/(2*h),width/w,height/h)
    cam.camera!.fov=38
    cam.setPosition(3.8,1.28,2.29)
    cam.lookAt(3.8,1.05,-1.1)
    app.autoRender=false;app.renderNextFrame=true
    app.once('postrender',()=>{
      if(!destination.isConnected)return
      destination.getContext('2d')?.drawImage(canvas,(w-width)/2,(h-height)/2,width,height,0,0,destination.width,destination.height)
      destination.classList.add('shown')
    })
  }
  // Les trois photos partagent le contexte WebGL du terrain. Leurs postrender
  // sont terminés dans la même image, avant de présenter le plan du groupe.
  let lastFace:HTMLCanvasElement|undefined
  let group:number[]=[],won=false,elapsed=0,pending=0
  window.addEventListener('resize',()=>{pending=1})
  function fullTime(m:Match,face:{canvas:HTMLCanvasElement,id:number},delta:number,quiet:boolean){
    rain.hide();referees.hide()
    const first=face.canvas!==lastFace
    const still=quiet||reduced.matches
    if(first){
      lastFace=face.canvas
      portrait(face.id,face.canvas,m)
      app.render()
      for(const kit of document.querySelectorAll<HTMLCanvasElement>('.pgFinal .pgKit')){
        fitting(Number(kit.dataset.team),kit,undefined,m)
        app.render()
      }
      const {winner}=result(m)
      won=winner!==null
      // En cas de nul, deux joueurs de chaque équipe se partagent le cadre.
      group=won?m.players.filter(p=>p.team===winner).map(p=>p.id):[0,1,3,4]
      elapsed=pending=0
    }
    if(!still)pending+=delta
    if(!first&&pending<1/24)return
    const dt=first||still?0:Math.min(.09,pending)
    pending=0
    clock+=dt;elapsed+=dt
    const mini=m.options.rule==='mini'
    animate(clock,won,m,false,0,mini)
    updateGrass(clock,mini,m.stadium.id,m.maracana)
    cam.camera!.rect=full
    cam.camera!.fov=360/Math.PI*Math.atan(Math.max(2.65,5.45*innerHeight/innerWidth)/10)
    cam.setPosition(3.8,1.03,3.9)
    cam.lookAt(3.8,1.01,-1.1)
    frames.enabled=ring.enabled=partnerRing.enabled=lostBall.enabled=ball.enabled=ballShadow.enabled=false
    players.enabled=true
    if(mini)dress();else dress(2,5)
    for(const [i,r] of rigs.entries()){
      const slot=group.indexOf(i)
      r.entity.enabled=shadows[i].enabled=slot>=0
      if(slot<0)continue
      const lane=slot-(group.length-1)*.5
      const x=3.8+lane*(group.length===3?1.96:1.34),z=-1.1-.23*Math.abs(lane)
      r.corps.reprendre()
      r.run=0
      resultPose(r,slot,elapsed,x,z,-lane*13,won)
      incarner(r,i,idleCloth,dt,false,0,null,{celebration:won},first)
      r.cloth?.(won?victoryCloth:idleCloth,dt,r.stride,false,false,true)
      if(r.hair)r.locks(dt,.22*Math.sin(4*elapsed+slot),.2*Math.cos(3*elapsed+i))
      r.gaze(clock,sun,cam.getPosition());r.lod(false)
      shadows[i].setPosition(x,.012,z)
    }
    wasMenu=true
    app.autoRender=false;app.renderNextFrame=true
  }
  /** Charge à l'avance le trophée de la remise (à la finale), pour qu'il soit prêt au coup de sifflet final. */
  const prepareTrophy=(kind:'tchin'|'maracana')=>void podium.prepare(kind)
  return {app,frame,playerAt,showcase,timeOfDay,scout,fullTime,fitting,ceremony,arrival,prepareTrophy}
}
