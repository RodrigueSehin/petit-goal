// Effets des penalties (src/vfx/familles/penalties.ts) : une séance
// entière passe par la réalisation (cinema.ts) et le moteur d'effets.
// Déclencheurs, plafonds, reprise au ralenti, invité du Wi-Fi, option
// « Réduire les effets », absence d'allocation et code mort retiré.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../src/match.ts'
import {Cinema} from '../src/shootout/cinema.ts'
import {situation,applySituation} from '../src/shootout/link.ts'
import {idle} from '../src/duoProtocol.ts'
import {createEngine} from '../src/vfx/moteur.ts'
import {createQuality,BUDGETS} from '../src/vfx/quality.ts'
import {makeBatch,makeView} from '../src/vfx/build.ts'
import {nomsDesEffets,cues,nomDuSon} from '../src/vfx/catalogue.ts'
import {cellNamed} from '../src/vfx/atlas.ts'
import {F,STRIDE,GLOW} from '../src/vfx/pool.ts'
import {LIMITS} from '../src/vfx/feel.ts'

const desk={mobile:false,cores:8,memory:16},phone={mobile:true,cores:4,memory:3}
const lire=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const MINE=n=>n.startsWith('penalties.')

// Commandes d'une séance à deux, comme tests/shootout.test.mjs : tirs
// cadrés, hors cadre et plongeons variés selon la graine.
function command(m,side,seed){
  const input=idle(),s=m.spot,n=m.series.history.length
  if(!s||s.result)return input
  if(s.team===side&&s.strike<0&&s.tick>=60&&s.tick<66)input.shot={
    u:[-.78,0,.78,1.12,-.36,1,-1.01][(seed+n*3)%7],v:[.14,.53,.82,.99][(seed+n)%4],
    power:[.65,.5,.8][(seed+n)%3],type:'placed',delayAfterWhistle:.5
  }
  if(s.team!==side&&!s.dive&&s.tick>=78&&s.tick<84)input.dive={u:(seed+n)%3-1,v:(seed+n*2)%3-1,tick:s.tick}
  return input
}
const stage=()=>({view:1,hero:-1,variant:0,bx:0,by:0,bz:0,slide:false,slideX:0,slideZ:0,penalty:true,demo:-1,lesson:-1,partner:-1,trauma:0,takeAge:-1})

/**
 * Une séance filmée comme dans main.ts : simulation, cinéma, puis effets
 * sur le match affiché (la copie du cinéma pendant ralenti et reprise).
 * `guest` : les effets tournent sur un second match, qui ne reçoit que
 * ce que le réseau transporte, vingt fois par seconde.
 */
function seance(seed,{level='high',device=desk,reduced=false,guest=false,max=60*200,each}={}){
  const m=new Match({seed,rule:'timed',control:'team',difficulty:1,duo:'versus',stadium:['douala','tokyo','paris'][seed%3]})
  assert.ok(m.startShootoutForTesting())
  const shown=guest?new Match({seed:1,rule:'timed',control:'team',difficulty:1,duo:'versus',stadium:m.stadium.id}):m
  const film=new Cinema(),engine=createEngine(createQuality(level,device))
  const view=makeView(),ink=makeBatch(),glow=makeBatch(),scene=stage(),o={scene,reduced,top:false}
  // Vue du tireur : 24 m derrière la ligne, 6 m de haut.
  Object.assign(view,{ex:m.pitch.halfLength-24,ey:5.98,ez:0,rx:0,ry:0,rz:1,ux:-.26,uy:.966,uz:0,fx:.966,fy:-.26,fz:0,focal:1500,w:960,h:540})
  const log=[],sounds=[],attempts=[],mine=new Set()
  let frame=0,emitted=0,inked=0,mineEmitted=0,mineInked=0,peak=0,shakes=0,held=0,replayFrames=0,wasTrauma=0
  const play=engine.ctx.play
  let playing=''
  engine.ctx.play=(name,at)=>{
    const before=engine.pool.count,outer=playing,asked=cues.count,emittedBefore=emitted,inkedBefore=inked
    playing=name
    play(name,at)
    playing=outer
    if(MINE(name)){
      for(let i=asked;i<cues.count;i++)mine.add(i)
      mineEmitted+=emitted-emittedBefore;mineInked+=inked-inkedBefore
    }
    // Signature du hasard : rotations et vitesses des particules nées de cet effet.
    let mark=0
    for(let i=before;i<engine.pool.count;i++){const o=i*STRIDE;mark+=engine.pool.data[o+F.ROT]+engine.pool.data[o+F.VY]+engine.pool.data[o+F.VZ]}
    log.push({name,frame,x:at.x,y:at.y,z:at.z,id:at.id,power:at.power,shapes:engine.pool.count-before,
      rot:mark,replay:film.replay,attempt:m.series.history.length})
  }
  const add=engine.pool.add
  engine.pool.add=()=>{
    const ok=add()
    if(ok){emitted++;if(engine.pool.last.blend!==GLOW)inked++}
    return ok
  }
  let synced=0
  for(;frame<max&&m.phase!=='end';frame++){
    const seen=m.series.history.length
    m.update(1/60,command(m,0,seed),command(m,1,seed))
    if(m.series.history.length>seen){
      const s=m.spot
      attempts.push({result:s.result,contact:s.contact?.kind??null,post:s.post>=0,dive:!!s.dive?.u,frame})
    }
    if(guest){
      // Les événements partent dès qu'ils existent, par leur propre paquet.
      shown.events.length=0
      for(const e of m.events)shown.events.push(e)
    }
    if(guest&&(frame%3===0||m.events.length)){
      // Ce que l'invité reçoit : la situation de la séance, puis phase, ballon et joueurs du paquet d'image.
      applySituation(shown,JSON.parse(JSON.stringify(situation(m))))
      shown.phase=m.phase;shown.shootout=m.shootout;shown.penaltyScore=[...m.penaltyScore];shown.penaltyShots=[...m.penaltyShots]
      const q=v=>Math.round(v*1000)/1000
      Object.assign(shown.ball,{x:q(m.ball.x),y:q(m.ball.y),z:q(m.ball.z)})
      for(const p of shown.players){p.x=q(m.players[p.id].x);p.z=q(m.players[p.id].z)}
      synced++
    }
    const take=film.show(shown,1/60,reduced)
    const intro=shown.series.intro?shown.series.clock:-1
    scene.trauma=take.trauma;scene.takeAge=take.age
    scene.bx=take.match.ball.x;scene.by=take.match.ball.y;scene.bz=take.match.ball.z
    engine.step(take.match,intro>=0&&intro<.4?0:take.dt,o)
    const shift=engine.feel.offset(false)
    engine.draw(view,ink,glow)
    // `by` : vrai si le son vient d'un effet nommé de la famille ; faux pour une autre famille.
    for(let i=0;i<cues.count;i++)sounds.push({name:nomDuSon(cues.id[i]),frame,replay:film.replay,by:mine.has(i)})
    cues.count=0;mine.clear()
    peak=Math.max(peak,engine.pool.count)
    if(engine.feel.held)held++
    if(film.replay){
      replayFrames++
      assert.equal(engine.feel.trauma,0,'pas de secousse pendant la reprise')
      assert.ok(!engine.feel.held,'pas d’arrêt sur image pendant la reprise')
    }
    const moving=Math.abs(shift.dx)+Math.abs(shift.dy)+Math.abs(shift.roll)>0
    if(moving&&!wasTrauma)shakes++
    wasTrauma=moving
    assert.ok(Math.abs(shift.dx)<=LIMITS.metres&&Math.abs(shift.dy)<=LIMITS.metres&&Math.abs(shift.roll)<=LIMITS.roll)
    assert.ok(engine.stats.additive<=BUDGETS[engine.ctx.budget===BUDGETS.low?'low':'high'].additive+1e-9)
    each?.({m,take,engine,frame,scene})
  }
  assert.equal(m.phase,'end','séance terminée en '+frame+' images')
  return {m,engine,log,sounds,attempts,emitted,inked,mineEmitted,mineInked,peak,shakes,held,replayFrames,frames:frame,synced}
}
const names=(log,filter=()=>true)=>log.filter(e=>MINE(e.name)&&filter(e)).map(e=>e.name)
const count=(list,name)=>list.filter(n=>n===name).length

test('la famille déclare ses effets nommés et trois cases d’atlas',()=>{
  const mine=nomsDesEffets().filter(MINE).sort()
  assert.deepEqual(mine,['penalties.arret','penalties.but','penalties.elan','penalties.frappe','penalties.poteau','penalties.reception','penalties.tension'])
  for(const c of ['penalties-aire','penalties-choc','penalties-vibre'])assert.ok(cellNamed(c)>=0,c)
})

test('chaque tentative joue tension, élan, frappe puis son issue, une seule fois en direct',()=>{
  const seen={goal:0,save:0,miss:0,post:0,contact:0,land:0}
  for(const seed of [1,2,3,5,8]){
    const run=seance(seed)
    const {log,attempts}=run
    assert.ok(attempts.length>=4,'tentatives : '+attempts.length)
    attempts.forEach((a,k)=>{
      // Une tentative va de la fin de la précédente à 110 images après son issue
      // (le ralenti du cinéma montre l'issue plus tard que la simulation).
      const from=k?attempts[k-1].frame+110:0
      const all=names(log,e=>!e.replay&&e.frame>from&&e.frame<=a.frame+110),live=all
      assert.ok(count(live,'penalties.tension')>=1,'graine '+seed+' tir '+k+' : battement de tension')
      assert.equal(count(live,'penalties.elan'),1,'graine '+seed+' tir '+k+' : un élan')
      assert.equal(count(all,'penalties.frappe'),1,'graine '+seed+' tir '+k+' : une frappe')
      assert.equal(count(all,'penalties.arret'),a.contact?1:0,'graine '+seed+' tir '+k+' : contact '+a.contact)
      assert.equal(count(all,'penalties.poteau'),a.post?1:0,'graine '+seed+' tir '+k+' : montant')
      // Un but vu en direct peut être éclaté par la famille « buts » (elle demande alors le son du but) :
      // un seul éclat dans tous les cas, le nôtre ou le sien.
      const theirs=run.sounds.filter(s=>s.name==='but'&&!s.by&&!s.replay&&s.frame>from&&s.frame<=a.frame+110).length
      assert.equal(count(all,'penalties.but')+Math.min(1,theirs),a.result==='goal'?1:0,'graine '+seed+' tir '+k+' : '+a.result)
      assert.ok(live.indexOf('penalties.elan')<live.indexOf('penalties.frappe')||!live.includes('penalties.frappe'))
      seen[a.result]++;if(a.post)seen.post++;if(a.contact)seen.contact++
    })
    seen.land+=count(names(log,e=>!e.replay),'penalties.reception')
    // Sons : le battement avant la frappe, jamais pendant une reprise.
    assert.ok(run.sounds.some(s=>s.name==='tension'))
    assert.ok(run.sounds.every(s=>!s.replay||s.name==='tension'),'aucun son d’impact rejoué par la reprise')
    assert.ok(run.peak<=BUDGETS.high.particles)
  }
  for(const k of Object.keys(seen))assert.ok(seen[k]>0,'cas couvert : '+k+' '+JSON.stringify(seen))
})

test('la reprise au ralenti rejoue les impacts sans caméra, sans éclair et sans son',()=>{
  let replays=0,replayed=0
  for(const seed of [1,2,3,5,8]){
    const run=seance(seed)
    replays+=run.replayFrames
    const again=run.log.filter(e=>MINE(e.name)&&e.replay)
    replayed+=again.length
    for(const e of again){
      assert.ok(['penalties.frappe','penalties.arret','penalties.but','penalties.poteau','penalties.reception'].includes(e.name),e.name)
      if(e.name!=='penalties.frappe'&&e.name!=='penalties.reception')assert.equal(e.power,0,e.name+' rejoué sans caméra')
    }
  }
  assert.ok(replays>100&&replayed>=3,'reprises vues : '+replays+' images, '+replayed+' effets rejoués')
})

test('formes par effet, plafonds et secousses restent dans les règles, en Élevée comme en Économie',()=>{
  for(const [level,device] of [['high',desk],['low',phone]]){
    const run=seance(4,{level,device})
    for(const e of run.log.filter(e=>MINE(e.name))){
      // Palier 5 d'une séance : quatorze formes au plus, hors débris du sol et losanges du but (jeu arrêté).
      const cap=e.name==='penalties.but'?20:e.name==='penalties.frappe'||e.name==='penalties.reception'?14:14
      assert.ok(e.shapes<=cap,e.name+' : '+e.shapes+' formes')
    }
    assert.ok(run.peak<=BUDGETS[level].particles,level+' : '+run.peak)
    // Deux départs de secousse par seconde au plus : au pire un par tentative et un par issue.
    assert.ok(run.shakes<=run.attempts.length*3,'secousses : '+run.shakes+' pour '+run.attempts.length+' tirs')
    assert.ok(run.held<=run.attempts.length*7,'images tenues : '+run.held)
  }
})

test('autour du gant et du ballon, seules des formes creuses ou des traits : rien ne les couvre',()=>{
  const hollow=new Set(['penalties-choc','anneau','anneau-fin','halo'].map(cellNamed))
  let checked=0
  seance(2,{each({engine,take}){
    const c=take.match.spot?.contact
    if(!c)return
    const f=engine.pool.data
    for(let i=0;i<engine.pool.count;i++){
      const o=i*STRIDE
      if(f[o+F.AGE]<0||f[o+F.S0]<.5)continue
      const d=Math.hypot(f[o+F.X]-c.x,f[o+F.Y]-c.y,f[o+F.Z]-c.z)
      if(d<.3){assert.ok(hollow.has(f[o+F.CELL]),'forme pleine sur le gant : case '+f[o+F.CELL]);checked++}
    }
  }})
  assert.ok(checked>0)
})

test('hôte et invité voient les mêmes effets, tirés avec le même hasard',()=>{
  for(const seed of [2,5]){
    const host=seance(seed),guest=seance(seed,{guest:true})
    assert.ok(guest.synced<host.frames*.6,'l’invité ne reçoit pas chaque image')
    const key=run=>run.log.filter(e=>MINE(e.name)&&e.name!=='penalties.tension').map(e=>e.name+'@'+e.attempt+(e.replay?'r':'')+':'+e.rot.toFixed(4))
    assert.deepEqual(key(guest),key(host))
    assert.equal(count(names(guest.log),'penalties.tension'),count(names(host.log),'penalties.tension'))
    // Le contact vient de la situation : mêmes coordonnées au bit près.
    const hits=run=>run.log.filter(e=>e.name==='penalties.arret').map(e=>[e.x,e.y,e.z])
    assert.deepEqual(hits(guest),hits(host))
  }
})

test('« Réduire les effets » garde toutes les particules de la séance et coupe caméra, éclairs et arrêts',()=>{
  const full=seance(3),calm=seance(3,{reduced:true,each({engine}){
    const o=engine.feel.offset(false)
    assert.deepEqual([o.dx,o.dy,o.roll,o.fov],[0,0,0,1])
    assert.equal(engine.feel.hold,0);assert.equal(engine.feel.slow,1);assert.equal(engine.feel.trauma,0)
    const f=engine.pool.data
    for(let i=0;i<engine.pool.count;i++){
      const o=i*STRIDE
      assert.ok(f[o+F.BLEND]!==GLOW||f[o+F.S0]<1.2,'aucun éclair additif large')
    }
  }})
  assert.ok(full.shakes>0&&full.held>0,'la séance normale secoue et fige')
  assert.equal(calm.shakes,0);assert.equal(calm.held,0)
  assert.deepEqual(names(calm.log,e=>!e.replay),names(full.log,e=>!e.replay))
  assert.equal(calm.mineInked,full.mineInked,'mêmes particules encrées, éclairs additifs en moins')
  assert.ok(calm.mineEmitted<full.mineEmitted,'les éclairs manquent')
  assert.ok(calm.mineInked>150)
})

test('aucune écriture dans le match, ni lecture de Math.random',()=>{
  const real=Math.random
  let m0
  try{
    Math.random=()=>{throw Error('Math.random lu par les effets')}
    seance(6,{each({m,take,engine,scene}){
      if(take.match!==m)return
      const before=JSON.stringify([m.spot,m.ball,m.players,m.penaltyScore,m.series.history])
      engine.step(m,0,{scene,top:false})
      assert.equal(JSON.stringify([m.spot,m.ball,m.players,m.penaltyScore,m.series.history]),before)
      m0=m
    }})
  }finally{Math.random=real}
  assert.ok(m0)
})

test('aucune allocation en régime permanent pendant une séance',()=>{
  const heap=()=>process.memoryUsage().heapUsed
  let base=Infinity
  for(let i=0;i<50;i++){const a=heap(),b=heap();base=Math.min(base,b-a)}
  // Même séance trois fois : une vraie allocation revient à la même image.
  const runs=[]
  seance(7);seance(9)
  for(let r=0;r<3;r++){
    const grown=[],burst=[]
    let n=0
    seance(7,{each({engine,take,scene}){
      // Mesure d'un pas d'effets supplémentaire à temps nul : mêmes lectures, aucune émission attendue.
      const before=heap()
      engine.step(take.match,0,{scene,top:false})
      grown.push(Math.max(0,heap()-before-base));burst.push(engine.pool.count!==n)
      n=engine.pool.count
    }})
    runs.push({grown,burst})
  }
  const least=runs[0].grown.map((_,i)=>Math.min(...runs.map(r=>r.grown[i]??0)))
  const steady=least.filter((_,i)=>!runs[0].burst[i])
  const clean=steady.filter(v=>v<=64).length/steady.length
  assert.ok(steady.length>2000)
  assert.ok(clean>=.995,'images sans allocation : '+(100*clean).toFixed(2)+' %')
})

test('l’ancien code a disparu : calque 2D vide, secousse et éclats retirés de direction.ts',()=>{
  const calque=lire('../src/vfx/calque/penalties.ts'),direction=lire('../src/shootout/direction.ts'),scene=lire('../src/scene.ts')
  assert.doesNotMatch(calque,/stroke|fill|project\(/)
  assert.doesNotMatch(direction,/export function (shake|flecks)/)
  assert.doesNotMatch(scene,/flecks\(|[^.]shake\(cam/)
  // Le gel et le ralenti de la séance restent ceux du cinéma.
  const cinema=lire('../src/shootout/cinema.ts')
  assert.match(cinema,/freeze=contact\?\.kind==='tip'\?\.06:\.075/)
  assert.match(cinema,/current\.trauma=Math\.max\(0,\.4-1\.5\*age\)\*\*2/)
})
