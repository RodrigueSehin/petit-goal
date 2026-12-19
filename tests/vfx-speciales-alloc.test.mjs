// Effets des 44 spéciales : absence d'allocation. Fichier à part : ces
// mesures veulent un processus neuf. Les autres tests de la famille
// espionnent la réserve et rejouent des états rares, ce qui fait
// recompiler le code des effets et fausse le compte.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { Match,BOOST_COOLDOWN } from '../src/match.ts'
import { setSquads,squads } from '../src/squads.ts'
import { catalog } from '../src/specials/catalog.ts'
import { trace } from '../src/specials/mark.ts'
import { rays,particleCount,trailFrames,measuring } from '../src/specials/rays.ts'
import { decodePacket,framePacket } from '../src/duoProtocol.ts'
import { createEngine } from '../src/vfx/moteur.ts'
import { PUNCH,STOP } from '../src/vfx/feel.ts'
import { createQuality,BUDGETS } from '../src/vfx/quality.ts'
import { makeView,makeBatch } from '../src/vfx/build.ts'
import { familles,nomsDesEffets,cues,nomDuSon } from '../src/vfx/catalogue.ts'
import { cellNamed,used,CELLS } from '../src/vfx/atlas.ts'
import { PLANE,GLOW,F,STRIDE,tint } from '../src/vfx/pool.ts'
import { EFFETS,rangDe,teinte,TIR,PASSE,DRIBBLE,DEFENSE,PARADE,RELANCE } from '../src/vfx/familles/speciales-table.ts'
import { MARQUES } from '../src/vfx/familles/speciales-marques.ts'
import { RETRAIT,CLE,RECHARGE,etat } from '../src/vfx/familles/speciales.ts'

// Seule la famille des spéciales tourne ici : les autres ont leurs tests.
{
  const all=familles(),mine=all.filter(f=>f.name==='speciales')
  assert.equal(mine.length,1)
  all.length=0;all.push(...mine)
}
const desk={mobile:false,cores:8,memory:16},phone={mobile:true,cores:4,memory:3}
const keys={x:0,z:0,pass:false,shoot:false,swap:false,sprint:false}
const index=s=>{
  setSquads(s.team,s.team?0:1)
  return [0,1,2,6][squads[s.team].players.findIndex(p=>p.name===s.player)]
}
function fixture(s,n,x,z){
  const i=index(s)
  const m=new Match({difficulty:1,control:'team',rule:'timed',seed:(n+1)*1591549})
  m.placeForTraining(i,x,z)
  for(const q of m.players)if(q.id!==i&&q.id!==5&&q.id!==2)Object.assign(q,{x:0,z:-10+2*q.id,think:6})
  m.trainingSpeed.fill(0);m.trainingSpeed[i]=m.trainingSpeed[5]=1
  return {m,p:m.players[i]}
}
/** Met le match dans l'état où la spéciale `s` vient de partir : `m.events` contient `boost`. */
function declenche(s,n=3){
  const keeper=s.role==='Gardien'
  if(s.kind==='shot'){
    const {m,p}=fixture(s,n,12,1)
    if(s.id==='bike')m.ball.y=1.58
    if(s.id==='half'){m.sinceBounce=.015;m.ball.vy=2.1}
    m.update(1/120,{...keys,z:.4,shoot:true,boost:true})
    return {m,p}
  }
  if(s.kind==='pass'){
    const {m,p}=fixture(s,n,keeper?-18:-12,0)
    const id=p.id===0?1:0,receiver=m.players[id]
    if(s.id==='heel'){p.x=-1;m.ball.x=-.39;p.fx=1}
    Object.assign(receiver,{x:s.id==='heel'?-6:keeper?-2:-3,z:s.id==='switch'||s.id==='arc'?7:2,think:0})
    m.trainingSpeed[id]=1
    for(const q of m.players)if(q.team===1)Object.assign(q,{x:16,z:6})
    if(s.id==='thread')Object.assign(m.players[4],{x:p.x+2,z:p.z,fx:-1,fz:0})
    m.events.length=0
    m.specialPass(p,id)
    return {m,p}
  }
  if(s.kind==='dribble'||s.id==='fake'){
    const {m,p}=fixture(s,n,keeper?-17:-5,0)
    m.age=.5
    m.update(1/120,{...keys,x:1,shoot:true,boost:true})
    return {m,p}
  }
  if(s.kind==='defence'){
    const {m,p}=fixture(s,n,-17,0)
    m.owner=3
    Object.assign(m.players[3],{x:-14,z:0,fx:-1,fz:0,think:2})
    Object.assign(m.ball,{x:-14.61,z:0})
    m.update(1/120,{...keys,x:1,shoot:true,boost:true})
    return {m,p}
  }
  // Parade : un Rouge tire, le gardien arme son geste.
  const {m,p}=fixture(s,n,-20.08,0),q=m.players[3]
  m.roaming=false;m.active=0;m.owner=3
  Object.assign(q,{x:-13,z:1,fx:-1})
  Object.assign(m.ball,{x:-13.6,y:.18,z:1})
  m.events.length=0
  if(s.condition==='line')m.startMove(p)
  m.launch(q,-21,.8,13,2.6,-1)
  if(s.condition==='rush')m.startMove(p)
  return {m,p}
}
const campaign=run=>{try{return run()}finally{setSquads(0,1)}}
const moteur=(level='high',device=desk)=>({engine:createEngine(createQuality(level,device)),view:makeView(),ink:makeBatch(),glow:makeBatch()})
/** Enregistre chaque particule ajoutée : champs du brouillon, plus l'état du ballon à cet instant. */
function espion(engine,get){
  const log=[],add=engine.pool.add
  engine.pool.add=()=>{
    const d=engine.pool.last,m=get()
    log.push({x:d.x,y:d.y,z:d.z,cell:d.cell,mode:d.mode,blend:d.blend,size:d.size,grow:d.grow,life:d.life,long:d.long,ay:d.ay,
      bx:m.ball.x,by:m.ball.y,bz:m.ball.z,vx:m.ball.vx,vy:m.ball.vy,vz:m.ball.vz,boosted:m.boosted,frame:m.__frame??0})
    return add()
  }
  return log
}
/** Joue une spéciale dans un moteur neuf et rend ce qui a été vu. */
function joue(s,o={}){
  const {engine,view,ink,glow}=o.kit??moteur(o.level,o.device)
  const {m,p}=declenche(s,o.n)
  assert.ok(m.events.includes('boost'),'départ de '+s.id)
  const log=o.log?espion(engine,()=>m):null
  let peak=0,ribbons=0,mine=false,boosted=0
  const frames=o.frames??150
  for(let f=0;f<frames;f++){
    m.__frame=f
    if(f)m.update(1/60,keys)
    if(m.boosted)boosted++
    engine.step(m,1/60,{})
    engine.draw(view,ink,glow)
    peak=Math.max(peak,engine.pool.count);ribbons=Math.max(ribbons,engine.stats.ribbons)
    if(engine.ribbons.find(CLE+p.id))mine=true
    o.each?.(m,engine,f)
  }
  return {m,p,engine,log,peak,ribbons,mine,boosted}
}

test('une partie de deux minutes, la famille seule : 99,5 % d’images sans allocation',()=>{
  // Méthode du test du cœur (tests/vfx.test.mjs) : un match d'échauffement,
  // puis le même match trois fois, minimum par image.
  const kit=moteur(),input={...keys},options={goal:0}
  const heap=()=>process.memoryUsage().heapUsed
  // Calibrage : la médiane résiste à un ramasse-miettes tombé pendant la mesure.
  const samples=[]
  for(let i=0;i<51;i++){const a=heap(),b=heap();samples.push(b-a)}
  const base=samples.sort((a,b)=>a-b)[25]
  function play(seed,stadium){
    const m=new Match({difficulty:1,control:'team',rule:'timed',seed,stadium})
    m.series.intro=false
    const grown=[],burst=[]
    for(let i=0;i<120*60&&m.phase!=='end';i++){
      input.x=i%300<150?1:-1;input.shoot=i%97===0;input.pass=i%53===0;input.sprint=i%7>2
      m.update(1/60,input)
      options.goal=m.phase==='goal'?1:0
      const before=heap()
      kit.engine.step(m,1/60,options)
      kit.engine.draw(kit.view,kit.ink,kit.glow)
      grown.push(Math.max(0,heap()-before-base));burst.push(kit.engine.stats.moments>0)
    }
    return {grown,burst}
  }
  play(29,'kribi')
  const runs=[play(31,'douala'),play(31,'douala'),play(31,'douala')]
  const burst=runs[0].burst
  const least=burst.map((_,i)=>Math.min(...runs.map(r=>r.grown[i])))
  const steady=least.filter((_,i)=>!burst[i])
  const clean=steady.filter(v=>v<=64).length/steady.length
  const total=least.reduce((t,v)=>t+v,0)
  assert.ok(etat().departs>=1,'au moins une spéciale est partie pendant le match')
  assert.ok(clean>=.995,'images sans allocation hors moments : '+(100*clean).toFixed(2)+' %')
  assert.ok(total<60*1024,'total alloué sur deux minutes : '+Math.round(total/1024)+' Ko')
  if(process.env.PG_MESURES)console.log('match',(100*clean).toFixed(2)+' %',Math.round(total/1024)+' Ko')
})

test('aucune allocation notable : rien au repos, quelques nombres seulement pendant une spéciale',()=>campaign(()=>{
  const kit=moteur(),options={charge:0}
  const heap=()=>process.memoryUsage().heapUsed
  let base=Infinity
  for(let i=0;i<50;i++){const a=heap(),b=heap();base=Math.min(base,b-a)}
  const ids=['thunder','spiral','switch','cut','slide','magnet','bell','skip']
  // On mesure le pas des effets (familles, particules, rubans). L'écriture
  // des sommets appartient au cœur du système et a son propre test.
  function run(){
    const idle=[],busy=[]
    for(const id of ids){
      const s=catalog.find(t=>t.id===id)
      // Quarante images à vide dans un match sans spéciale, puis la spéciale dans le sien.
      const calm=fixture(s,3,-4,0).m
      const special=declenche(s).m
      for(let f=0;f<170;f++){
        const m=f<40?calm:special
        if(f!==40)m.update(1/60,keys)
        const before=heap()
        kit.engine.step(m,1/60,options)
        const grown=Math.max(0,heap()-before-base)
        kit.engine.draw(kit.view,kit.ink,kit.glow)
        // L'image d'un nouveau match remet le moteur à zéro : hors mesure.
        if(f===0||f===40)continue
        const active=f>40&&(m.boosted||kit.engine.pool.count>0||kit.engine.stats.ribbons>0)
        ;(active?busy:idle).push(grown)
      }
    }
    return {idle,busy}
  }
  // Le code d'un vol de spéciale est rare : la famille le met à chaud au
  // chargement (echauffer), sur un état factice. Deux passages ici suffisent
  // pour la part qui lit le vrai match.
  for(let i=0;i<2;i++)run()
  const runs=[run(),run(),run()]
  const least=key=>runs[0][key].map((_,i)=>Math.min(...runs.map(r=>r[key][i])))
  const idle=least('idle'),busy=least('busy')
  assert.ok(idle.length>250&&busy.length>400,idle.length+' images au repos, '+busy.length+' en spéciale')
  const clean=idle.filter(v=>v<=64).length/idle.length
  assert.ok(clean>=.99,'images au repos sans allocation : '+(100*clean).toFixed(2)+' %')
  const mean=busy.reduce((t,v)=>t+v,0)/busy.length
  assert.ok(mean<600,'allocation moyenne par image de spéciale : '+mean.toFixed(0)+' octets')
  assert.ok(Math.max(...busy)<24000,'pire image : '+Math.max(...busy)+' octets')
  if(process.env.PG_MESURES)console.log('repos',idle.length,(100*clean).toFixed(2)+' %','spéciale',busy.length,'moyenne',mean.toFixed(0),'pire',Math.max(...busy))
}))
