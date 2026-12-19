// Caméra et temps des effets (src/vfx/feel.ts) : l'arrêt sur image ne
// touche qu'au rendu, la secousse reste courte et bornée, la vue de
// dessus stable, et « Réduire les effets » coupe tout de bout en bout
// (moteur et familles enregistrées) sans retirer de particules.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {createFeel,LIMITS,SHAKE,PUNCH,STOP} from '../src/vfx/feel.ts'
import {createEngine} from '../src/vfx/moteur.ts'
import {createQuality} from '../src/vfx/quality.ts'
import {makeBatch,makeView} from '../src/vfx/build.ts'
import {cues} from '../src/vfx/catalogue.ts'
import {F,STRIDE,GLOW} from '../src/vfx/pool.ts'
import {Match} from '../src/match.ts'

const desk={mobile:false,cores:8,memory:16}
const idle={x:0,z:0,pass:false,shoot:false,swap:false,sprint:false}
const FORCES=['light','medium','strong']
const lire=f=>readFileSync(new URL(f,import.meta.url),'utf8')

// Une image comme dans src/vfx/index.ts : le moteur avance (feel.update),
// les familles demandent, la caméra lit `offset`, puis `hold` dit si
// l'image est rendue.
function image(feel,dt,ask){
  feel.update(dt)
  const effects=dt*feel.slow
  ask?.()
  const shift=feel.offset(false)
  return {rendered:!(feel.hold>0),effects,shift}
}

test('intensités nommées : trois paliers croissants, dans les plafonds de la direction',()=>{
  for(const table of [SHAKE,PUNCH,STOP])assert.ok(table.light<table.medium&&table.medium<table.strong)
  assert.ok(SHAKE.strong<=LIMITS.trauma&&LIMITS.trauma<=1)
  assert.ok(LIMITS.metres<=.16&&LIMITS.roll<=1.1&&LIMITS.top<=.35,'décalage, roulis et vue de dessus')
  assert.ok(LIMITS.shakes<=2&&LIMITS.stops<=1&&LIMITS.flashes<=2)
  assert.ok(PUNCH.strong<=.05,'jamais plus de 5 % de champ')
  // Deux, trois et cinq images à 60 Hz.
  assert.deepEqual(FORCES.map(f=>Math.ceil(STOP[f]*60)),[2,3,5])
  // Une secousse forte s'éteint en 0,3 s.
  assert.ok(SHAKE.strong/LIMITS.decay<=.3)
})

test('arrêt sur image : l’impact est rendu, puis 2, 3 ou 5 images sont tenues à 60 Hz',()=>{
  for(const [force,frames] of [['light',2],['medium',3],['strong',5]]){
    const feel=createFeel()
    for(let i=0;i<90;i++)image(feel,1/60)
    const hit=image(feel,1/60,()=>assert.equal(feel.stop(force),true))
    assert.equal(hit.rendered,true,force+' : l’image de l’impact est dessinée')
    assert.ok(hit.effects>0,'les effets nés à l’impact prennent leur première pose')
    let held=0,after
    for(let i=0;i<20;i++){
      const f=image(feel,1/60)
      if(!f.rendered){held++;assert.equal(f.effects,0,'les effets attendent pendant l’arrêt');assert.equal(feel.held,true)}
      else{after??=i;assert.ok(f.effects>0)}
    }
    assert.equal(held,frames,force)
    assert.equal(after,frames,'reprise dès la fin de l’arrêt, sans image de plus')
  }
})

test('arrêt sur image : même durée à 120 Hz, borné si le pas de la scène est nul ou ralenti',()=>{
  for(const force of FORCES){
    const fast=createFeel()
    image(fast,2)
    image(fast,1/120,()=>fast.stop(force))
    let held=0
    for(let i=0;i<40;i++)if(!image(fast,1/120).rendered)held++
    assert.ok(Math.abs(held/120-STOP[force])<=1/120+1e-9,force+' à 120 Hz : '+held+' images')
    // Gel du cinéma des tirs au but : le pas vaut zéro. L'arrêt finit quand même.
    const frozen=createFeel()
    image(frozen,2)
    image(frozen,0,()=>frozen.stop(force))
    held=0
    for(let i=0;i<60;i++)if(!image(frozen,0).rendered)held++
    assert.ok(held>0&&held<=Math.ceil(STOP[force]*LIMITS.frames),force+' à pas nul : '+held+' images')
    assert.ok(held/60<=.22,'jamais plus de 0,22 s d’image tenue')
  }
})

test('un seul arrêt sur image par seconde, et jamais plus de cinq images sautées par seconde',()=>{
  const feel=createFeel()
  const rendered=[]
  for(let i=0;i<60*20;i++)rendered.push(image(feel,1/60,()=>{feel.stop('strong')}).rendered)
  for(let s=0;s+60<=rendered.length;s+=7){
    const skipped=rendered.slice(s,s+60).filter(r=>!r).length
    assert.ok(skipped<=5,'images sautées en une seconde : '+skipped)
  }
  assert.ok(rendered.filter(r=>!r).length>=5*18)
  assert.ok(feel.refused>1000)
})

test('secousse et resserrement se jouent après l’arrêt, pas pendant',()=>{
  const feel=createFeel()
  image(feel,2)
  image(feel,1/60,()=>{feel.stop('strong');feel.shake('strong');feel.punch('strong')})
  const start=feel.trauma
  let frames=0
  while(!image(feel,1/60).rendered)frames++
  assert.equal(frames,5)
  assert.ok(feel.trauma>=start-LIMITS.decay/60-1e-9,'le trauma n’a pas fondu pendant l’arrêt')
  let peak=0
  for(let i=0;i<30;i++)peak=Math.max(peak,1-image(feel,1/60).shift.fov)
  assert.ok(peak>PUNCH.strong*.95,'le resserrement atteint son sommet après la reprise')
})

test('la secousse est courte, bornée, et s’éteint en 0,3 s',()=>{
  for(const force of FORCES){
    const feel=createFeel()
    image(feel,2)
    let far=0,roll=0,last=0
    for(let i=0;i<60;i++){
      const f=image(feel,1/60,i?undefined:()=>feel.shake(force))
      const d=Math.hypot(f.shift.dx,f.shift.dy)
      far=Math.max(far,d);roll=Math.max(roll,Math.abs(f.shift.roll))
      if(d>1e-6||Math.abs(f.shift.roll)>1e-6)last=i
    }
    assert.ok(far>0&&far<=LIMITS.metres*Math.SQRT2,force+' : '+far.toFixed(3)+' m')
    assert.ok(roll<=LIMITS.roll,force+' : '+roll.toFixed(2)+'°')
    assert.ok(last/60<=.3,force+' éteinte après '+(last/60).toFixed(2)+' s')
  }
  // Empilées, les secousses ne dépassent jamais le plafond.
  const feel=createFeel()
  for(let i=0;i<600;i++){
    const f=image(feel,1/60,()=>{feel.shake('strong',i%3?0:1,i%5?0:1);feel.drive(1,i/60)})
    assert.ok(Math.abs(f.shift.dx)<=LIMITS.metres&&Math.abs(f.shift.dy)<=LIMITS.metres&&Math.abs(f.shift.roll)<=LIMITS.roll)
    assert.ok(feel.trauma<=LIMITS.trauma)
  }
})

test('secousse dirigée : un aller-retour dans l’axe du choc, sans roulis propre, comptée dans la limite',()=>{
  const feel=createFeel()
  image(feel,2)
  // Axe horizontal de l'image : le bruit restant est le seul mouvement vertical.
  const path=[]
  for(let i=0;i<40;i++)path.push(image(feel,1/60,i?undefined:()=>assert.equal(feel.shake('medium',3,0),true)).shift.dx)
  const peak=Math.max(...path)
  assert.ok(peak>.02&&peak<=LIMITS.metres,'aller de '+peak.toFixed(3)+' m')
  assert.ok(path.indexOf(peak)<=4,'sommet dans les premières images')
  assert.ok(Math.abs(path[Math.ceil(LIMITS.kick*60)+2])<1e-3,'revenue à sa place')
  // La norme de la direction ne change rien à l'amplitude.
  const a=createFeel(),b=createFeel()
  image(a,2);image(b,2)
  image(a,1/60,()=>a.shake('strong',0,1));image(b,1/60,()=>b.shake('strong',0,40))
  assert.ok(Math.abs(image(a,1/60).shift.dy-image(b,1/60).shift.dy)<1e-12)
  // Deux déclenchements par seconde, dirigés ou non.
  const c=createFeel()
  image(c,2)
  assert.deepEqual([c.shake('light',1,0),c.shake('light'),c.shake('light',0,1)],[true,true,false])
})

test('secousse pilotée par le cinéma : son enveloppe, son horloge, les limites communes',()=>{
  const feel=createFeel()
  image(feel,2)
  // Enveloppe du cinéma : (0,4 − 1,5 t)², ramenée à 1 au contact. Le pas de la scène est nul puis ralenti.
  let last=-1,moved=0
  for(let i=0;i<30;i++){
    const age=i/60,level=Math.max(0,.4-1.5*age)**2*6.25
    const f=image(feel,i<5?0:1/200,()=>feel.drive(level,age))
    const d=Math.hypot(f.shift.dx,f.shift.dy)
    if(d>1e-6){last=i;moved++}
    assert.ok(d<=LIMITS.metres*Math.SQRT2&&Math.abs(f.shift.roll)<=LIMITS.roll)
  }
  assert.ok(moved>=10,'la secousse vit pendant le gel, quand le pas de la scène est nul')
  assert.ok(last/60<=.27,'elle finit avec l’enveloppe du cinéma : '+(last/60).toFixed(2)+' s')
  // Non rappelée, elle s'éteint à l'image suivante.
  image(feel,1/60,()=>feel.drive(1,0))
  const quiet=image(feel,1/60).shift
  assert.deepEqual([quiet.dx,quiet.dy,quiet.roll],[0,0,0])
  // Chaque départ compte : pas plus de deux par seconde, secousses ordinaires comprises.
  const b=createFeel()
  image(b,2)
  let starts=0
  for(let i=0;i<60;i++){
    const on=i%6<3
    image(b,1/60,()=>{if(b.drive(on?1:0,i/60)&&i%6===0)starts++})
  }
  assert.equal(starts,LIMITS.shakes)
  assert.equal(b.shake('strong'),false,'la limite est partagée')
  // Vue de dessus : réduite, sans roulis.
  const c=createFeel()
  image(c,2);c.update(1/60);c.drive(1,.02)
  const side=c.offset(false),sx=Math.hypot(side.dx,side.dy)
  const top=c.offset(true)
  assert.equal(top.roll,0)
  assert.ok(Math.hypot(top.dx,top.dy)<=sx*LIMITS.top+1e-12)
})

test('deux resserrements rapprochés ne font pas sauter le champ',()=>{
  const feel=createFeel()
  image(feel,2)
  let before=1,jump=0
  for(let i=0;i<60;i++){
    const f=image(feel,1/60,()=>{if(i===0)feel.punch('light');if(i===7)feel.punch('strong');if(i===15)feel.punch('light')})
    jump=Math.max(jump,Math.abs(f.shift.fov-before));before=f.shift.fov
    assert.ok(f.shift.fov<=1&&f.shift.fov>=1-PUNCH.strong-1e-9)
  }
  assert.ok(jump<PUNCH.strong*.2,'variation d’une image à l’autre : '+jump.toFixed(4))
  assert.equal(before,1)
})

// Deux minutes de match avec toutes les familles enregistrées. `force`
// ajoute des arrêts sur image et des secousses à chaque seconde.
function partie({reduced=false,force=false,engineOn=true,seed=23,frames=60*120}={}){
  const engine=engineOn?createEngine(createQuality('high',desk)):null
  const view=makeView(),ink=makeBatch(),glow=makeBatch(),o={goal:0,reduced}
  const m=new Match({difficulty:1,control:'team',rule:'timed',seed,stadium:'douala'})
  m.series.intro=false
  const states=[],input={...idle}
  let emitted=0,inked=0,held=0,moved=0,narrow=0,slowed=0,flashes=0,stops=0
  if(engine){
    const add=engine.pool.add
    engine.pool.add=()=>{
      const ok=add()
      if(ok){emitted++;if(engine.pool.last.blend!==GLOW)inked++}
      return ok
    }
  }
  for(let i=0;i<frames&&m.phase!=='end';i++){
    input.x=i%300<150?1:-1;input.z=i%170<60?.6:-.3;input.shoot=i%97===0;input.pass=i%53===0;input.sprint=i%7>2
    m.update(1/60,input)
    states.push([m.ball.x,m.ball.y,m.ball.z,m.owner,m.score[0],m.score[1],m.phase,m.events.join(),m.players[0].x,m.players[4].z,m.time].join('|'))
    if(!engine)continue
    o.goal=m.phase==='goal'?1:0
    const before=JSON.stringify([m.ball,m.players,m.score,m.events,m.owner,m.rush,m.link])
    engine.step(m,1/60,o)
    if(force&&i%20===0){
      if(engine.feel.stop('strong'))stops++
      engine.feel.shake('strong');engine.feel.punch('strong');engine.feel.slowFor(.5,.2)
    }
    const shift=engine.feel.offset(i%2===0)
    engine.draw(view,ink,glow)
    assert.equal(JSON.stringify([m.ball,m.players,m.score,m.events,m.owner,m.rush,m.link]),before,'les effets n’écrivent pas dans le match')
    if(engine.feel.hold>0)held++
    if(shift.dx||shift.dy||shift.roll)moved++
    if(shift.fov!==1)narrow++
    if(engine.feel.slow!==1)slowed++
    if(engine.stats.glow>0)flashes++
    cues.count=0
  }
  return {states,emitted,inked,held,moved,narrow,slowed,flashes,stops,engine,m}
}

test('la simulation ne dépend pas des arrêts sur image : mêmes états avec, sans, et sans effets du tout',()=>{
  const bare=partie({engineOn:false}),plain=partie(),forced=partie({force:true})
  assert.ok(forced.stops>=60,'arrêts : '+forced.stops)
  // Cinq images par arrêt fort demandé ici ; les familles en demandent d'autres, plus courts.
  assert.ok(forced.held>=forced.stops*5&&forced.held<=forced.stops*5+60*5,'images tenues : '+forced.held+' pour '+forced.stops+' arrêts')
  assert.ok(bare.states.length>=60*100)
  // Ce que le Wi-Fi transporte vient de ces états : identiques, l'invité reste synchrone.
  assert.deepEqual(plain.states,bare.states)
  assert.deepEqual(forced.states,bare.states)
})

test('« Réduire les effets », de bout en bout : ni secousse, ni éclair, ni arrêt, ni ralenti, ni resserrement',()=>{
  const full=partie({force:true}),calm=partie({reduced:true,force:true})
  assert.ok(full.held>0&&full.moved>0&&full.narrow>0&&full.slowed>0,'le témoin secoue, fige, resserre et ralentit')
  assert.deepEqual([calm.held,calm.moved,calm.narrow,calm.slowed,calm.stops],[0,0,0,0,0])
  assert.equal(calm.engine.feel.flash(),false)
  assert.equal(calm.engine.feel.trauma,0)
  // Les particules restent. Seuls manquent les éclairs additifs que `flash` refuse ;
  // les émetteurs continus suivent l'horloge des effets, que les arrêts du témoin retiennent.
  const plain=partie(),reduced=partie({reduced:true})
  assert.ok(plain.inked>0||plain.emitted===0)
  assert.ok(Math.abs(reduced.inked-plain.inked)<=Math.max(4,plain.inked*.04),'particules encrées : '+reduced.inked+' réduites, '+plain.inked+' normales')
  assert.ok(reduced.emitted<=plain.emitted)
  assert.deepEqual(reduced.states,plain.states)
})

test('seul feel.ts touche à la caméra et au temps dans les familles',()=>{
  const dir=new URL('../src/vfx/familles/',import.meta.url)
  for(const f of readdirSync(dir).filter(f=>f.endsWith('.ts'))){
    const src=readFileSync(new URL(f,dir),'utf8')
    assert.doesNotMatch(src,/translateLocal|rotateLocal|autoRender|performance\.now|Date\.now|setTimeout|\.fov\s*[-+*\/]?=/,f)
  }
  // index.ts applique le décalage et rend l'arrêt à scene.ts, qui saute alors le rendu.
  const index=lire('../src/vfx/index.ts'),scene=lire('../src/scene.ts')
  assert.match(index,/feel\.offset\(ctx\.top\)/)
  assert.match(index,/return feel\.(hold>0|held)/)
  assert.match(scene,/if\(vfx\.frame\(m,dt,vfxOptions,staging\)\)/)
})
