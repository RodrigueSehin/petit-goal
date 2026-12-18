// Système d'effets commun (src/vfx) : hasard propre, réserve et plafonds,
// surface additive, limites de confort, qualité automatique, moments et
// absence d'allocation pendant deux minutes de match.
import test from 'node:test'
import assert from 'node:assert/strict'
import { makeRng } from '../src/vfx/rng.ts'
import { createPool,CAPACITY,GLOW,KEY,AMBIENT,NORMAL,F,STRIDE } from '../src/vfx/pool.ts'
import { createRibbons,POINTS } from '../src/vfx/ribbons.ts'
import { createFeel,LIMITS } from '../src/vfx/feel.ts'
import { createQuality,deviceTier,BUDGETS } from '../src/vfx/quality.ts'
import { build,makeBatch,makeView,MAX_QUADS,VERTEX } from '../src/vfx/build.ts'
import { uv,used,CELLS,GLYPHS } from '../src/vfx/atlas.ts'
import { createMoments,POWER } from '../src/vfx/moments.ts'
import { createEngine } from '../src/vfx/moteur.ts'
import { nomsDesEffets,familles,cues } from '../src/vfx/catalogue.ts'
import { Match } from '../src/match.ts'

const phone={mobile:true,cores:4,memory:3},desk={mobile:false,cores:8,memory:16}
const idle={x:0,z:0,pass:false,shoot:false,swap:false,sprint:false}

test('le hasard des effets est reproductible et ne touche pas Math.random',()=>{
  const real=Math.random
  Math.random=()=>{throw Error('Math.random lu par les effets')}
  try{
    const a=makeRng(),b=makeRng()
    a.seed(3,14,2);b.seed(3,14,2)
    const first=Array.from({length:32},()=>a.next())
    assert.deepEqual(first,Array.from({length:32},()=>b.next()))
    assert.ok(first.every(v=>v>=0&&v<1))
    b.seed(3,15,2)
    assert.notDeepEqual(first.slice(0,4),Array.from({length:4},()=>b.next()))
    assert.ok(Math.abs(first.reduce((s,v)=>s+v,0)/32-.5)<.2)
  }finally{Math.random=real}
})

test('la réserve respecte son plafond et garde les particules importantes',()=>{
  const pool=createPool()
  pool.setLimit(BUDGETS.low.particles)
  for(let i=0;i<1000;i++){const d=pool.draft();d.priority=AMBIENT;d.life=5;pool.add()}
  assert.equal(pool.count,BUDGETS.low.particles)
  assert.equal(pool.refused,1000-BUDGETS.low.particles)
  const d=pool.draft();d.priority=KEY;d.life=5;d.x=42
  assert.equal(pool.add(),true,'une particule clé remplace une particule d’ambiance')
  assert.equal(pool.count,BUDGETS.low.particles)
  let found=0
  for(let i=0;i<pool.count;i++)if(pool.data[i*STRIDE+F.X]===42)found++
  assert.equal(found,1)
  pool.setLimit(99999)
  assert.equal(pool.limit,CAPACITY)
  for(let i=0;i<400;i++)pool.update(1/60)
  assert.equal(pool.count,0,'toutes les particules meurent à la fin de leur vie')
})

test('une particule retardée attend, tombe, rebondit puis disparaît',()=>{
  const pool=createPool()
  const d=pool.draft();d.delay=.1;d.life=1;d.y=1;d.gravity=-9.8;d.floor=0;d.bounce=.5
  pool.add()
  pool.update(.05)
  assert.equal(pool.data[F.Y],1,'immobile pendant le retard')
  let low=1,bounced=false
  for(let i=0;i<60;i++){pool.update(1/60);if(pool.count){low=Math.min(low,pool.data[F.Y]);if(pool.data[F.VY]>0)bounced=true}}
  assert.ok(low>=0&&bounced)
  for(let i=0;i<10;i++)pool.update(1/60)
  assert.equal(pool.count,0)
})

test('les rubans gardent un nombre de points borné et se libèrent',()=>{
  const ribbons=createRibbons()
  ribbons.setLimit(2,16)
  const a=ribbons.open(1),b=ribbons.open(2)
  assert.ok(a&&b)
  assert.equal(ribbons.open(3),null,'pas plus de rubans que le budget')
  assert.equal(ribbons.open(1),a,'la même clé reprend son ruban')
  for(let i=0;i<200;i++){ribbons.feed(a,i*.5,1,0);ribbons.update(1/60)}
  assert.ok(a.n<=16&&a.n<=POINTS)
  ribbons.release(1)
  for(let i=0;i<60;i++)ribbons.update(1/60)
  assert.equal(a.key,-1)
  assert.ok(ribbons.open(3))
})

test('secousses, arrêts sur image et éclairs sont limités par seconde',()=>{
  const feel=createFeel()
  const log={shake:[],stop:[],flash:[]}
  let peak=0
  for(let i=0;i<600;i++){
    feel.update(1/60)
    const t=i/60
    if(feel.shake('strong'))log.shake.push(t)
    if(feel.stop('strong'))log.stop.push(t)
    if(feel.flash())log.flash.push(t)
    peak=Math.max(peak,feel.trauma)
    const o=feel.offset(false)
    assert.ok(Math.abs(o.dx)<=LIMITS.metres*2&&Math.abs(o.roll)<=LIMITS.roll*2)
  }
  const most=times=>Math.max(...times.map(t=>times.filter(u=>u>=t&&u<t+1).length))
  assert.ok(most(log.flash)<=3,'pas plus de trois éclairs par seconde (WCAG 2.3.1)')
  assert.ok(most(log.flash)<=LIMITS.flashes)
  assert.ok(most(log.shake)<=LIMITS.shakes)
  assert.ok(most(log.stop)<=LIMITS.stops)
  assert.ok(peak<=LIMITS.trauma+1e-6)
  assert.ok(feel.refused>0)
})

test('la vue de dessus reste stable : secousse réduite et sans roulis',()=>{
  const feel=createFeel()
  feel.update(.5);feel.shake('strong')
  let side=0,top=0
  for(let i=0;i<12;i++){
    feel.update(1/240)
    const a=feel.offset(false),sx=Math.hypot(a.dx,a.dy)
    const b=feel.offset(true)
    assert.equal(b.roll,0)
    side+=sx;top+=Math.hypot(b.dx,b.dy)
  }
  assert.ok(top<=side*LIMITS.top+1e-9)
})

test('« Réduire les effets » coupe secousse, éclairs, arrêt sur image et ralenti',()=>{
  const feel=createFeel()
  feel.update(2)
  feel.shake('strong');feel.stop('strong');feel.slowFor(.4,1);feel.punch('strong')
  assert.ok(feel.trauma>0&&feel.hold>0&&feel.slow<1)
  feel.reduced=true
  assert.equal(feel.trauma,0);assert.equal(feel.hold,0);assert.equal(feel.slow,1)
  feel.update(2)
  assert.equal(feel.shake('strong'),false)
  assert.equal(feel.stop('strong'),false)
  assert.equal(feel.flash(),false)
  assert.equal(feel.slowFor(.4,1),false)
  assert.equal(feel.punch('strong'),false)
  const o=feel.offset(false)
  assert.deepEqual([o.dx,o.dy,o.roll,o.fov],[0,0,0,1])
})

test('la qualité Auto part de l’appareil, baisse si le débit chute et ne fait pas le va-et-vient',()=>{
  assert.equal(deviceTier(phone),'low')
  assert.equal(deviceTier(desk),'high')
  const q=createQuality('auto',desk)
  assert.equal(q.tier,'high')
  for(let i=0;i<400;i++)q.sample(16.7)
  assert.equal(q.tier,'high','un débit régulier garde la qualité élevée')
  for(let i=0;i<200;i++)q.sample(31)
  assert.equal(q.tier,'low','deux fenêtres lentes font passer en Économie')
  let changes=0,tier=q.tier
  for(let cycle=0;cycle<8;cycle++){
    for(let i=0;i<1300;i++)q.sample(16.7)
    for(let i=0;i<200;i++)q.sample(31)
    if(q.tier!==tier){changes++;tier=q.tier}
  }
  for(let i=0;i<2000;i++)q.sample(16.7)
  assert.equal(q.tier,'low','après deux remontées, la qualité reste en Économie pour la partie')
  const fixed=createQuality('high',phone)
  for(let i=0;i<500;i++)fixed.sample(40)
  assert.equal(fixed.tier,'high','un choix explicite n’est jamais modifié')
  assert.ok(BUDGETS.low.particles<BUDGETS.high.particles&&BUDGETS.high.particles<=CAPACITY)
  assert.ok(BUDGETS.low.additive<BUDGETS.high.additive)
})

test('la surface additive à l’écran ne dépasse jamais son plafond',()=>{
  for(const tier of ['high','low']){
    const pool=createPool(),ribbons=createRibbons(),view=makeView(),ink=makeBatch(),glow=makeBatch()
    const stats={ink:0,glow:0,additive:0,capped:0}
    for(let i=0;i<300;i++){
      const d=pool.draft();d.blend=GLOW;d.size=d.grow=3;d.life=2;d.priority=i%3;d.x=i%7-3;d.y=0;d.z=-i%5
      pool.add()
    }
    build(pool,ribbons,view,uv,BUDGETS[tier].additive,0,ink,glow,stats)
    assert.ok(stats.additive<=BUDGETS[tier].additive+1e-9,tier+' : '+stats.additive)
    assert.ok(stats.capped>0)
    assert.ok(glow.quads>0&&glow.quads<300)
    assert.ok(ink.quads+glow.quads<=MAX_QUADS)
    for(let i=0;i<glow.quads*4*VERTEX;i++)if(i%VERTEX<5)assert.ok(Number.isFinite(glow.f[i]))
  }
})

test('l’atlas tient dans ses cases et ses coordonnées restent dans la texture',()=>{
  const {cells,glyphs}=used()
  assert.ok(cells>=20&&cells<=CELLS&&glyphs<=GLYPHS)
  for(let i=0;i<cells*4;i++)assert.ok(uv[i]>=0&&uv[i]<=1)
  for(let i=0;i<cells;i++)assert.ok(uv[i*4]<uv[i*4+2]&&uv[i*4+1]<uv[i*4+3])
})

function fake(){
  return {events:[],ball:{x:0,y:.2,z:0,vx:0,vy:0,vz:0},players:Array.from({length:8},(_,id)=>({id,team:id<3||id===6?0:1})),
    lastKicker:0,boosted:false,boostPlayer:-1,shootout:false,penaltyActive:false,crossbar:2.6,keeper:6,owner:0,trick:null,
    comboResult:null,rush:null,goalPlayer:0,phase:'play'}
}
test('les moments suivent les événements, sans relire une image figée',()=>{
  const m=fake(),moments=createMoments()
  m.events.push('kick');m.ball.vx=POWER+2
  assert.equal(moments.read(m,0),0,'image figée : rien')
  assert.equal(moments.read(m,1/60),3)
  assert.deepEqual(moments.list.slice(0,3).map(o=>o.kind),['kickoff','kick','power'])
  m.events.length=0;m.events.push('kick');m.ball.vx=6
  moments.read(m,1/60)
  assert.deepEqual([moments.count,moments.list[0].kind,moments.list[0].serial],[1,'kick',1])
  m.events.length=0;m.events.push('boost');m.boosted=true;m.boostPlayer=2
  moments.read(m,1/60)
  assert.equal(moments.list[0].kind,'boost');assert.equal(moments.list[0].actor,2)
  m.events.length=0;m.events.push('post');m.ball.y=2.55
  moments.read(m,1/60)
  assert.equal(moments.list[0].kind,'bar')
  m.events.length=0;m.events.push('goal');m.boosted=false
  moments.read(m,1/60)
  const kinds=moments.list.slice(0,moments.count).map(o=>o.kind)
  assert.deepEqual(kinds,['goal','arrival'])
  assert.equal(moments.list[0].flags&1,1,'but sur spéciale')
  m.events.length=0;m.events.push('end','kick');m.phase='end'
  assert.ok(moments.read(m,1/60)>0)
  assert.equal(moments.read(m,1/60),0,'après la fin, les événements restés dans le match ne rejouent pas')
})

test('hôte et invité tirent les mêmes graines des mêmes événements',()=>{
  const script=[['kick'],[],['pass'],['tackle'],[],['boost'],['save'],['goal'],['kick','post']]
  const run=()=>{
    const m=fake(),moments=createMoments(),rng=makeRng(),out=[]
    for(const events of script){
      m.events.splice(0,m.events.length,...events)
      // L'invité reçoit l'état avec un léger décalage : le ballon diffère, pas les événements.
      m.ball.x+=Math.random()
      const n=moments.read(m,1/60)
      for(let i=0;i<n;i++){
        const o=moments.list[i]
        rng.seed(o.kind.length,o.serial+1,o.actor+2)
        out.push(o.kind,o.serial,rng.next(),rng.next())
      }
    }
    return out
  }
  assert.deepEqual(run(),run())
})

test('le moteur tient ses plafonds de particules sur un match entier, dans les deux qualités',()=>{
  for(const [level,device] of [['high',desk],['low',phone]]){
    const engine=createEngine(createQuality(level,device)),view=makeView(),ink=makeBatch(),glow=makeBatch()
    const m=new Match({difficulty:1,control:'team',rule:'timed',seed:11,stadium:'douala'})
    m.series.intro=false
    let peak=0
    for(let i=0;i<60*60&&m.phase!=='end';i++){
      m.update(1/60,{...idle,x:i%240<120?1:-1,shoot:i%95===0,pass:i%61===0,sprint:true})
      engine.step(m,1/60,{goal:m.phase==='goal'?1:0})
      engine.draw(view,ink,glow)
      peak=Math.max(peak,engine.pool.count)
      assert.ok(engine.stats.additive<=BUDGETS[level].additive+1e-9)
    }
    assert.ok(peak<=BUDGETS[level].particles,level+' : '+peak)
    assert.ok(cues.count<=12)
  }
})

test('aucune structure créée par les effets pendant deux minutes de match, allocations résiduelles bornées',()=>{
  const engine=createEngine(createQuality('high',desk)),view=makeView(),ink=makeBatch(),glow=makeBatch()
  const input={...idle},options={goal:0}
  const heap=()=>process.memoryUsage().heapUsed
  // Coût propre de la mesure, retranché ensuite.
  const calibration=[]
  for(let i=0;i<101;i++){const a=heap(),b=heap();calibration.push(b-a)}
  // Médiane : un passage du ramasse-miettes pendant le calibrage fausserait un minimum.
  const base=calibration.sort((x,y)=>x-y)[50]
  // Un premier match de deux minutes met le compilateur à chaud : tant
  // qu'une fonction est interprétée, V8 alloue chaque nombre flottant.
  // Le second match, d'une autre graine, est mesuré image par image.
  // Les images où un moment émet des particules sont comptées à part :
  // ce code rare reste interprété, mais ne crée ni objet ni tableau.
  function play(seed,stadium){
    const m=new Match({difficulty:1,control:'team',rule:'timed',seed,stadium})
    m.series.intro=false
    const grown=[],burst=[]
    for(let i=0;i<120*60&&m.phase!=='end';i++){
      input.x=i%300<150?1:-1;input.shoot=i%97===0;input.pass=i%53===0;input.sprint=i%7>2
      m.update(1/60,input)
      options.goal=m.phase==='goal'?1:0
      const before=heap()
      engine.step(m,1/60,options)
      engine.draw(view,ink,glow)
      grown.push(Math.max(0,heap()-before-base));burst.push(engine.stats.moments>0)
    }
    return {grown,burst}
  }
  play(29,'kribi')
  // Le même match trois fois : une vraie allocation revient à la même
  // image, le bruit du compilateur et du ramasse-miettes non. On garde
  // le minimum par image.
  const runs=[play(31,'douala'),play(31,'douala'),play(31,'douala')]
  const {burst}=runs[0]
  assert.deepEqual(runs[1].burst,burst,'les mêmes moments aux mêmes images')
  const least=burst.map((_,i)=>Math.min(...runs.map(r=>r.grown[i])))
  const steady=least.filter((_,i)=>!burst[i]),bursts=least.filter((_,i)=>burst[i])
  assert.ok(least.length>=120*50,'le match a duré '+least.length+' images')
  // Aucun objet, tableau ni fermeture n'est créé en jeu. Il reste les nombres
  // temporaires que V8 alloue tant qu'un chemin rare (un départ de spéciale,
  // un appui dans le sable) est interprété : quelques centaines d'octets sur
  // une image sur vingt. Trois bornes : presque toutes les images à zéro,
  // aucune image lourde (signe d'une structure créée), total négligeable.
  const clean=steady.filter(v=>v<=64).length/steady.length
  assert.ok(clean>=.9,'images sans allocation hors moments : '+(100*clean).toFixed(2)+' %')
  const worst=Math.max(...least)
  assert.ok(worst<16384,'image la plus lourde : '+worst+' octets')
  const total=least.reduce((t,v)=>t+v,0)
  assert.ok(total<768*1024,'total alloué par les effets en deux minutes : '+Math.round(total/1024)+' Ko')
  const mean=bursts.reduce((t,v)=>t+v,0)/Math.max(1,bursts.length)
  assert.ok(bursts.length>20,'moments vus : '+bursts.length)
  assert.ok(mean<4096,'allocation moyenne par image de moment : '+mean.toFixed(0)+' octets')
})

test('chaque effet du catalogue et chaque famille portent un nom unique',()=>{
  const names=nomsDesEffets()
  assert.equal(new Set(names).size,names.length)
  const f=familles().map(x=>x.name)
  assert.equal(new Set(f).size,f.length)
})
