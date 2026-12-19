// Famille « buts » des effets (src/vfx/familles/buts*.ts) : quatre
// intensités de but, ballon toujours lisible dans le filet, but décisif,
// variante de célébration partagée, ambiance de chaque tribune, confort
// (éclairs, « Réduire les effets »), plafonds et allocations, et force
// du tir dans l'animation du filet.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Match,DURATION,CELEBRATION } from '../src/match.ts'
import { setSquads,getSquads } from '../src/squads.ts'
import { STADIUMS } from '../src/stadiums.ts'
import { plays } from '../src/combos.ts'
import { limitX } from '../src/perimeter.ts'
import { GoalNet,ballDepth,netDepth,netForce,contact } from '../src/net.ts'
import { nextCelebration,matchCelebration,sharedDraw } from '../src/goalShow.ts'
import { celebrationVariants } from '../src/celebration.ts'
import { createEngine } from '../src/vfx/moteur.ts'
import { createQuality,BUDGETS } from '../src/vfx/quality.ts'
import { makeView,makeBatch } from '../src/vfx/build.ts'
import { familles,nomsDesEffets,cues,nomDuSon } from '../src/vfx/catalogue.ts'
import { cellNamed,used } from '../src/vfx/atlas.ts'
import { F,STRIDE,GLOW,AMBIENT } from '../src/vfx/pool.ts'
import { SPECIAL,TEAM } from '../src/vfx/moments.ts'
import { LIMITS } from '../src/vfx/feel.ts'
import '../src/vfx/familles/buts.ts'
import { decisif,palier,DUREE,FINALE,ORDINAIRE,SPECIALE,EQUIPE,DECISIF,PALIERS } from '../src/vfx/familles/buts-regles.ts'
import { AMBIANCES,PLACES,RECUL_TRIBUNE,RETARD } from '../src/vfx/familles/buts-tribune.ts'
import { SOLS,FIN,DEBIT,vitesseGlissade,GLISSE } from '../src/vfx/familles/buts-fete.ts'
import { MOTIF,MOTIFS } from '../src/vfx/familles/buts-formes.ts'
import { partitions,partition,compose,fin,rejoue,partitionsFrame,palette,marque } from '../src/vfx/familles/buts-partitions.ts'
import { seme } from '../src/vfx/familles/buts-hasard.ts'

const desk={mobile:false,cores:8,memory:16},phone={mobile:true,cores:4,memory:3}
const idle={x:0,z:0,pass:false,shoot:false,swap:false,sprint:false}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const sat=x=>clamp(x,0,1)
const BALL=.423/2

// Les essais propres à la famille ne font tourner qu'elle : les autres
// familles restent enregistrées, mais hors de la liste le temps de l'essai.
function seule(fn){
  const all=familles(),keep=all.slice()
  all.length=0;all.push(...keep.filter(f=>f.name==='buts'))
  try{return fn()}finally{all.length=0;all.push(...keep)}
}
/** Un match à une image du but : ballon lancé vers la cage du camp adverse. */
function avantBut(o={}){
  setSquads(o.clubs?.[0]??0,o.clubs?.[1]??1)
  const m=new Match({difficulty:1,control:'team',rule:o.rule??'timed',seed:o.seed??11,stadium:o.stadium??'biyem'})
  m.series.intro=false;m.owner=-1;m.kickoffPending=false
  const sign=o.team?-1:1,X=m.pitch.halfLength
  Object.assign(m.ball,{x:sign*(X-.08),vx:sign*(o.speed??24),vy:0,vz:0,z:o.z??.5,y:o.y??.6})
  if(o.tier===DECISIF){m.elapsed=Math.round(172*120);m.score[0]=m.score[1]=1}
  return m
}
/**
 * Joue le but comme scene.ts : âge du but, ballon affiché dans le filet,
 * caméra de filet puis point de célébration. `chaque` reçoit chaque image.
 */
function joue(engine,m,o={},chaque){
  const tier=o.tier??ORDINAIRE,frames=o.frames??Math.round((CELEBRATION+.25)*60)
  const X=m.pitch.halfLength,w=m.goalHalfWidth,h=m.crossbar
  const scene={view:0,hero:0,variant:o.variant??1,bx:0,by:0,bz:0,slide:false,slideX:0,slideZ:0,penalty:false,demo:-1,lesson:-1,partner:-1,trauma:0,takeAge:0}
  const options={goal:0,scene,night:!!o.night,reduced:!!o.reduced,top:false}
  // Départ d'une spéciale ou d'un combo d'équipe juste avant le but : les drapeaux du moment en découlent.
  // Ce sont les événements du match qui comptent, comme chez l'invité du Wi-Fi : `rush` puis `combo`
  // pendant le combo d'équipe, `boost` au départ de la spéciale.
  if(tier===SPECIALE||o.special){m.events.push('boost');m.boostPlayer=0}
  if(tier>=EQUIPE){
    m.rush={team:m.ball.vx>0?0:1,club:0,source:0,relay:1,finisher:6,stage:2,since:0}
    m.events.push('rush','combo')
  }
  scene.bx=m.ball.x;scene.by=m.ball.y;scene.bz=m.ball.z
  engine.step(m,1/60,options)
  m.rush=null
  let g=0,hitY=0,sign=1,net=null
  for(let i=0;i<frames;i++){
    m.update(1/60,idle)
    const goal=m.phase==='goal'
    if(goal&&!g){sign=m.scorer===0?1:-1;net=new GoalNet(sign);hitY=Math.max(.22,m.ball.y)}
    g=goal?g+1/60:0
    const cam={x:0,y:0,z:0}
    if(goal){
      const pulse=net.step(w,h,g,m.ball.y,m.ball.z,1/60,false)
      scene.by=clamp(hitY-2.1*Math.max(0,g-.15)**2,.222,h-.26)
      scene.bx=sign*(X+ballDepth(w,h,scene.by,g,pulse))
      scene.bz=clamp(m.ball.z,.26-w,w-.26)
      const t=Math.max(0,g-.69)
      scene.slide=g>.69
      scene.slideX=clamp(m.players[0].x*.49,-7,7)
      scene.slideZ=scene.variant===0?-3.45+2.54*sat(t/.84)+2.23*(1-(1-sat((t-.78)/1.45))**2):-1.6
      const push=o.reduced?.44:1-Math.exp(-4.7*g),across=m.ball.z>0?-1:1
      cam.x=sign*(X-3.05+push*1.49);cam.y=.57+.18*push+hitY*.34;cam.z=across*(1.74+push*.46)*Math.min(1,w/1.92)
    }else{scene.slide=false;scene.bx=m.ball.x;scene.by=m.ball.y;scene.bz=m.ball.z}
    options.goal=g
    engine.step(m,1/60,options)
    chaque?.({i,g,goal,sign,cam,scene,m})
  }
}
const lit=(engine,k,field)=>engine.pool.data[k*STRIDE+field]
/** Surface des particules visibles, en mètres carrés (taille la plus grande de chaque pièce). */
function surface(engine){
  let s=0
  for(let k=0;k<engine.pool.count;k++){
    if(lit(engine,k,F.AGE)<0)continue
    const size=Math.max(lit(engine,k,F.S0),lit(engine,k,F.S1))
    s+=size*size*lit(engine,k,F.LONG)
  }
  return s
}
const moteur=(level='high',device=desk)=>createEngine(createQuality(level,device))

test('les recettes et les cases de la famille sont déclarées, dans le budget d’atlas',()=>{
  const names=nomsDesEffets().filter(n=>n.startsWith('buts.'))
  for(const n of ['buts.eclat','buts.impact','buts.onde','buts.gerbe','buts.rayons','buts.motif','buts.sacre','buts.marque','buts.glissade.appui'])
    assert.ok(names.includes(n),n)
  const cells=['buts-impact','buts-etoile5','buts-drapeau·0','buts-drapeau·1','buts-drapeau·2','buts-serpentin']
  for(const c of cells)assert.ok(cellNamed(c)>=0,c)
  assert.ok(cells.length<=10,'dix grandes cases au plus par famille')
  assert.equal(MOTIFS,plays.length,'un motif par club')
  for(let i=0;i<MOTIFS;i++)assert.equal(cellNamed('buts-motif-'+i),MOTIF+i)
  assert.ok(used().cells<=96&&used().glyphs<=128)
})

test('l’éclatement : quatre paliers strictement croissants en formes, surface et durée',()=>{
  seule(()=>{
    const rows=[]
    for(const tier of [ORDINAIRE,SPECIALE,EQUIPE,DECISIF]){
      const engine=moteur(),m=avantBut()
      engine.step(m,1/60,{})
      const at=engine.ctx.at()
      at.x=m.pitch.halfLength+1.8;at.y=.9;at.z=.4;at.dx=.8;at.dy=0;at.dz=.6;at.power=tier;at.scale=1;at.id=0
      engine.ctx.rng.seed(5)
      engine.ctx.play('buts.eclat',at)
      let area=0,last=0
      for(let k=0;k<engine.pool.count;k++){
        const size=Math.max(lit(engine,k,F.S0),lit(engine,k,F.S1))
        area+=size*size*lit(engine,k,F.LONG)
        last=Math.max(last,lit(engine,k,F.LIFE)-lit(engine,k,F.AGE))
      }
      rows.push({tier,formes:engine.pool.count,area,last})
    }
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i],label=PALIERS[a.tier]+' < '+PALIERS[b.tier]+' : '+JSON.stringify([a,b])
      assert.ok(b.formes>a.formes,'formes, '+label)
      assert.ok(b.area>a.area*1.1,'surface, '+label)
      assert.ok(b.last>a.last+.05,'durée, '+label)
    }
    assert.ok(rows[0].last<=.6,'retombée d’un but ordinaire dans la cage : 0,6 s au plus')
    assert.ok(rows[3].last<=1.5)
  })
})

test('la séquence entière monte avec le palier, et un but ordinaire dépasse un combo d’équipe sans but',()=>{
  const total=tier=>{
    const engine=moteur(),m=avantBut({tier})
    let count=0,area=0,peak=0
    joue(engine,m,{tier},()=>{count+=engine.pool.count;area+=surface(engine);peak=Math.max(peak,engine.pool.count)})
    assert.equal(m.score[0]+m.score[1],tier===DECISIF?3:1)
    return {count,area,peak}
  }
  seule(()=>{
    const rows=[ORDINAIRE,SPECIALE,EQUIPE,DECISIF].map(total)
    for(let i=1;i<4;i++){
      assert.ok(rows[i].count>rows[i-1].count*1.08,'particules, '+PALIERS[i]+' : '+JSON.stringify(rows))
      assert.ok(rows[i].area>rows[i-1].area*1.08,'surface, '+PALIERS[i]+' : '+JSON.stringify(rows))
      assert.ok(rows[i].peak>rows[i-1].peak)
    }
  })
  // Toutes familles réunies : le combo d'équipe du banc (jauge pleine, touche Combo), mesuré jusqu'à son but exclu.
  const ordinary=total(ORDINAIRE)
  setSquads(0,1)
  const m=new Match({difficulty:1,control:'team',rule:'timed',seed:7,stadium:'biyem'})
  m.placeForTraining(0,5,3);m.trainingSpeed.fill(1)
  const place=(id,x,z,more)=>Object.assign(m.players[id],{x,z,vx:0,vz:0,dx:0,dz:0,fx:m.players[id].team?-1:1,fz:0,think:9},more)
  place(1,10.5,0,{think:1.3});place(6,9,6,{think:1.3});place(3,13,-7);place(4,10,9);place(7,6,-8)
  for(const id of [3,4,5,7])m.trainingSpeed[id]=0
  m.meter[0]=30
  const engine=moteur()
  let count=0,area=0,peak=0,rushed=false,frames=0
  for(let i=0;i<400&&m.phase==='play';i++){
    m.update(1/60,{...idle,team:i===30})
    if(m.events.includes('rush'))rushed=true
    if(m.phase!=='play')break
    engine.step(m,1/60,{goal:0})
    if(rushed){count+=engine.pool.count;area+=surface(engine);peak=Math.max(peak,engine.pool.count);frames++}
  }
  assert.ok(rushed&&frames>40,'le combo d’équipe est parti ('+frames+' images)')
  assert.ok(ordinary.peak>peak,'pointe de particules : but '+ordinary.peak+', combo '+peak)
  assert.ok(ordinary.count>count,'particules cumulées : but '+ordinary.count+', combo '+count)
  assert.ok(ordinary.area>area,'surface cumulée : but '+ordinary.area.toFixed(0)+', combo '+area.toFixed(0))
})

test('rien de l’éclatement ne naît ni ne passe entre le ballon et la caméra de filet',()=>{
  seule(()=>{
    let seen=0
    for(const rule of ['timed','mini'])for(const team of [0,1])for(const [y,z] of [[.3,.3],[2.2,-2.4],[1.2,2.5],[.2,-1.5],[.45,0]])
    for(const tier of [ORDINAIRE,SPECIALE,EQUIPE,DECISIF]){
      // Mêmes tirs ramenés à la taille de chaque cage.
      const engine=moteur(),m=avantBut({rule,team,tier,y:rule==='timed'?y:Math.min(y,.45),z:rule==='timed'?z:z*.18})
      let burst=false
      joue(engine,m,{tier,frames:44},({g,goal,sign,cam,scene})=>{
        if(!goal)return
        const bx=scene.bx,by=scene.by,bz=scene.bz
        const dB=Math.hypot(bx-cam.x,by-cam.y,bz-cam.z)
        // L'éclatement est posé dès le but et attend le contact : on le juge à partir de sa première image visible.
        let shown=false
        for(let k=0;k<engine.pool.count;k++)if(sign*lit(engine,k,F.X)>m.pitch.halfLength-.5&&lit(engine,k,F.AGE)>=0)shown=true
        if(!shown)return
        const first=!burst
        burst=true
        if(first)assert.ok(Math.abs(g-contact)<.02,'l’éclatement part au contact du filet : '+g.toFixed(3))
        for(let k=0;k<engine.pool.count;k++){
          const x=lit(engine,k,F.X),py=lit(engine,k,F.Y),pz=lit(engine,k,F.Z)
          // Confettis et tribune vivent ailleurs sur le terrain.
          if(sign*x<m.pitch.halfLength-.5)continue
          seen++
          // À la naissance, même en attente : jamais du côté terrain du plan du ballon.
          if(first)assert.ok(sign*(x-bx)>=-1e-4,`née devant le ballon (${rule}, palier ${tier}) : ${sign*(x-bx)}`)
          if(lit(engine,k,F.AGE)<0)continue
          const dx=x-cam.x,dy=py-cam.y,dz=pz-cam.z,dP=Math.hypot(dx,dy,dz)
          const cos=(dx*(bx-cam.x)+dy*(by-cam.y)+dz*(bz-cam.z))/(dP*dB)
          // Plus loin que le ballon : il la cache, elle ne le cache pas.
          if(dP*cos>=dB-.02)continue
          const off=dP*Math.sqrt(Math.max(0,1-cos*cos)),rb=BALL*dP/dB
          const size=Math.min(lit(engine,k,F.S0),lit(engine,k,F.S1))
          assert.ok(off-rb>=.15*size,
            `pièce ${lit(engine,k,F.CELL)} devant le ballon à ${g.toFixed(2)} s (${rule}, palier ${tier}, ${y}/${z}) : écart ${off.toFixed(2)}, ballon ${rb.toFixed(2)}`)
        }
      })
      assert.ok(burst)
    }
    assert.ok(seen>5000)
  })
})

test('but décisif • séance gagnée, trente dernières secondes ou troisième but de Petit Goal',()=>{
  assert.equal(DUREE,DURATION)
  assert.equal(FINALE,30)
  const make=(rule,o={})=>{
    const m=new Match({difficulty:1,control:'team',rule,seed:3})
    m.scorer=o.scorer??0;m.time=o.time??60
    m.score[0]=o.score?.[0]??1;m.score[1]=o.score?.[1]??0
    if(o.shots){m.shootout=true;m.penaltyScore[0]=o.pens[0];m.penaltyScore[1]=o.pens[1];m.penaltyShots[0]=o.shots[0];m.penaltyShots[1]=o.shots[1]}
    if(o.training)m.training=true
    return m
  }
  for(const rule of ['timed','mini']){
    assert.equal(decisif(make(rule,{time:40,score:[2,0]})),false)
    assert.equal(decisif(make(rule,{time:100,score:[1,0]})),false,'but d’avance en milieu de match')
    assert.equal(decisif(make(rule,{time:DUREE-FINALE-1/120,score:[2,2]})),false)
    assert.equal(decisif(make(rule,{time:DUREE-FINALE,score:[2,2]})),true,'égalisation à 2 min 30')
    assert.equal(decisif(make(rule,{time:171,score:[2,1]})),true,'but qui donne l’avantage')
    assert.equal(decisif(make(rule,{time:171,score:[1,2],scorer:1})),true,'aussi pour l’adversaire')
    assert.equal(decisif(make(rule,{time:DUREE,score:[2,2],scorer:1})),true,'égalisation au dernier instant')
    assert.equal(decisif(make(rule,{time:171,score:[2,0]})),false,'deux buts d’avance')
    assert.equal(decisif(make(rule,{time:171,score:[1,2]})),false,'réduire l’écart ne suffit pas')
    assert.equal(decisif(make(rule,{time:171,score:[2,1],training:true})),false,'jamais à l’entraînement')
  }
  assert.equal(decisif(make('timed',{time:171,score:[3,1]})),false,'le troisième but d’un match plié')
  assert.equal(decisif(make('mini',{score:[3,1]})),true)
  assert.equal(decisif(make('mini',{score:[3,0],training:true})),false)
  assert.equal(decisif(make('mini',{score:[2,2]})),false)
  assert.equal(decisif(make('mini',{score:[1,3],scorer:1})),true)
  // Séance : le tir marqué qui la clôt.
  assert.equal(decisif(make('timed',{time:180,score:[1,1],pens:[1,0],shots:[1,0]})),false)
  assert.equal(decisif(make('timed',{time:180,score:[1,1],pens:[3,0],shots:[3,2]})),true,'3-0 après deux tirs adverses')
  assert.equal(decisif(make('timed',{time:180,score:[1,1],pens:[4,3],shots:[4,4]})),true,'mort subite')
  assert.equal(decisif(make('timed',{time:180,score:[1,1],pens:[3,3],shots:[4,4]})),false)
  // Paliers : le décisif prime, puis le combo d'équipe, puis la spéciale.
  const calm=make('timed',{time:60}),late=make('timed',{time:175,score:[1,1]})
  assert.deepEqual([0,SPECIAL,TEAM,SPECIAL|TEAM].map(f=>palier(calm,f)),[ORDINAIRE,SPECIALE,EQUIPE,EQUIPE])
  assert.deepEqual([0,SPECIAL,TEAM].map(f=>palier(late,f)),[DECISIF,DECISIF,DECISIF])
  // Un vrai match : le but marqué à 2 min 52 pour passer devant est vu décisif par les effets.
  seule(()=>{
    for(const rule of ['timed','mini']){
      const m=avantBut({rule,tier:DECISIF})
      joue(moteur(),m,{tier:DECISIF,frames:3})
      assert.equal(m.phase,'goal');assert.ok(decisif(m))
    }
  })
})

test('la variante de célébration est la même sur les deux appareils, jamais deux fois de suite',()=>{
  const count=celebrationVariants.length
  let host=-1,guest=3,seen=new Set(),score=[0,0],time=0
  // L'invité arrive avec une autre variante en mémoire (un match joué avant) : le premier but remet d'accord.
  for(let goal=0;goal<400;goal++){
    if(goal%7===0){score=[0,0];time=0}
    const scorer=(goal*5+3)%3?0:1
    score[scorer]++;time+=7.3+goal%11
    const m={score:[...score],scorer,goalPlayer:(goal*3)%8,time:Math.round(time*120)/120}
    // L'instantané réseau porte le temps en 1/120 s sur seize bits et les rôles sur un octet.
    const copy={score:[...m.score],scorer:m.scorer,goalPlayer:m.goalPlayer,time:Math.round(m.time*120)/120}
    const before=host
    host=matchCelebration(host,count,m);guest=matchCelebration(guest,count,copy)
    assert.equal(host,guest,'but '+goal)
    assert.ok(host>=0&&host<count)
    if(score[0]+score[1]>1)assert.notEqual(host,before,'même célébration deux fois de suite au but '+goal)
    seen.add(host)
  }
  assert.equal(seen.size,count,'les cinq variantes sortent')
  const m={score:[2,1],scorer:0,goalPlayer:1,time:83.5}
  assert.equal(sharedDraw(m),sharedDraw({...m}))
  assert.ok(sharedDraw(m)>=0&&sharedDraw(m)<1)
  assert.notEqual(sharedDraw(m),sharedDraw({...m,goalPlayer:0}))
  // Aucune lecture de Math.random : le tirage ne dépend que du match.
  const real=Math.random
  Math.random=()=>{throw Error('Math.random lu par la célébration')}
  try{matchCelebration(2,count,m)}finally{Math.random=real}
  // Le tirage libre de l'atelier reste intact.
  assert.equal(nextCelebration(1,5,()=>.3),2)
})

test('chaque stade a son ambiance de tribune, du côté du camp qui marque',()=>{
  assert.equal(AMBIANCES.length,STADIUMS.length)
  assert.equal(SOLS.length,STADIUMS.length)
  assert.equal(new Set(AMBIANCES.map(a=>a.nom)).size,STADIUMS.length)
  assert.ok(AMBIANCES[STADIUMS.findIndex(s=>s.id==='naples')].smoke>=3,'fumigènes à Naples')
  assert.ok(AMBIANCES[STADIUMS.findIndex(s=>s.id==='buenos')].papers>=12,'papelitos à Buenos Aires')
  seule(()=>{
    const prints=new Set()
    for(const {id} of STADIUMS)for(const team of [0,1]){
      const engine=moteur(),m=avantBut({stadium:id,team,tier:EQUIPE})
      const row=-(m.pitch.halfWidth+RECUL_TRIBUNE),cells=new Map()
      let stand=0,started=9
      joue(engine,m,{tier:EQUIPE,night:true},({g,goal})=>{
        if(!goal)return
        for(let k=0;k<engine.pool.count;k++){
          const z=lit(engine,k,F.Z),x=lit(engine,k,F.X)
          // La tribune : derrière la touche opposée. Les papiers lancés peuvent retomber sur le bord du terrain.
          if(z>row+.6||lit(engine,k,F.PRIO)!==AMBIENT||lit(engine,k,F.AGE)<0)continue
          stand++;started=Math.min(started,g)
          assert.equal(lit(engine,k,F.PRIO),AMBIENT)
          assert.ok(team?x>-1.2:x<1.2,`${id} : la moitié de tribune du camp ${team} réagit (x=${x.toFixed(1)})`)
          assert.ok(Math.abs(x)<PLACES*1.06+1.5)
          const cell=lit(engine,k,F.CELL)
          cells.set(cell,(cells.get(cell)??0)+1)
        }
      })
      assert.ok(stand>60,id+' : la tribune réagit ('+stand+')')
      assert.ok(started>=RETARD-.02&&started<.6,id+' : le public réagit après '+started.toFixed(2)+' s')
      if(!team)prints.add([...cells].sort((a,b)=>a[0]-b[0]).map(([c,n])=>c+':'+Math.round(n/40)).join(' '))
    }
    assert.equal(prints.size,STADIUMS.length,'tribunes différentes : '+[...prints].join(' | '))
  })
})

test('la tribune réagit brièvement à un arrêt, un montant et un départ de combo d’équipe',()=>{
  seule(()=>{
    // Le camp se lit sur le terrain : un arrêt du côté +X est celui du gardien rouge, un montant du côté +X un tir vert.
    for(const [event,team,more] of [['save',1,m=>{m.keeper=5;m.ball.x=19}],['save',0,m=>{m.keeper=2;m.ball.x=-19}],['post',0,m=>{m.ball.x=20.9}],['post',1,m=>{m.ball.x=-20.9}],
      ['rush',0,m=>{m.rush={team:0,club:0,source:0,relay:1,finisher:6,stage:0,since:0}}],['rush',1,m=>{m.rush={team:1,club:1,source:3,relay:4,finisher:7,stage:0,since:0}}]]){
      const engine=moteur(),m=new Match({difficulty:1,control:'team',rule:'timed',seed:5,stadium:'naples'})
      m.series.intro=false
      engine.step(m,1/60,{})
      more(m);m.events.push(event)
      engine.step(m,1/60,{goal:0})
      m.events.length=0;m.rush=null
      let seen=0,last=0
      for(let i=0;i<240;i++){
        engine.step(m,1/60,{goal:0})
        for(let k=0;k<engine.pool.count;k++){
          seen++;last=i/60
          assert.equal(lit(engine,k,F.PRIO),AMBIENT)
          assert.ok(lit(engine,k,F.Z)<-(m.pitch.halfWidth+.3),'hors du terrain : rien ne gêne le jeu')
          assert.ok(team?lit(engine,k,F.X)>-1.2:lit(engine,k,F.X)<1.2,event)
        }
      }
      assert.ok(seen>20,event+' : '+seen)
      assert.ok(last<3.4,event+' : réaction terminée en '+last.toFixed(2)+' s')
    }
  })
})

test('deux éclairs par seconde au plus, flashs de téléphone la nuit seulement',()=>{
  seule(()=>{
    for(const night of [true,false])for(const {id} of STADIUMS){
      const engine=moteur(),m=avantBut({stadium:id,tier:DECISIF})
      const flash=engine.feel.flash,granted=[],halos=[]
      let now=0
      engine.feel.flash=()=>{const ok=flash();if(ok)granted.push(now);return ok}
      const before=new Set()
      joue(engine,m,{tier:DECISIF,night},({i})=>{
        now=i/60
        let glow=0
        for(let k=0;k<engine.pool.count;k++)if(lit(engine,k,F.BLEND)===GLOW&&lit(engine,k,F.AGE)>=0){
          glow++
          assert.ok(lit(engine,k,F.LIFE)<=.1+1e-6,'un éclair additif dure un dixième de seconde au plus')
        }
        if(glow&&!before.has(i-1))halos.push(now)
        if(glow)before.add(i)
      })
      const most=times=>Math.max(0,...times.map(t=>times.filter(u=>u>=t&&u<t+1).length))
      assert.ok(most(granted)<=LIMITS.flashes,id+' : '+granted.map(t=>t.toFixed(2)))
      assert.ok(granted.length>=1,'l’éclair du but')
      if(!night)assert.equal(granted.length,1,id+' de jour : seul l’éclair du but')
      assert.ok(most(halos)<=2)
    }
  })
})

test('« Réduire les effets » garde les formes, sans secousse, éclair ni arrêt sur image',()=>{
  seule(()=>{
    const play=reduced=>{
      const engine=moteur(),m=avantBut({tier:EQUIPE,stadium:'tokyo'})
      let trauma=0,hold=0,glow=0,cage=0,total=0
      joue(engine,m,{tier:EQUIPE,night:true,reduced},({goal,sign})=>{
        trauma=Math.max(trauma,engine.feel.trauma);hold=Math.max(hold,engine.feel.hold)
        total+=engine.pool.count
        for(let k=0;k<engine.pool.count;k++){
          if(lit(engine,k,F.BLEND)===GLOW)glow++
          else if(goal&&sign*lit(engine,k,F.X)>m.pitch.halfLength)cage++
        }
      })
      return {trauma,hold,glow,cage,total}
    }
    const full=play(false),calm=play(true)
    assert.ok(full.trauma>.5&&full.hold>0&&full.glow>0,'le but secoue, fige et éclaire : '+JSON.stringify(full))
    assert.deepEqual([calm.trauma,calm.hold,calm.glow],[0,0,0])
    assert.ok(calm.cage>full.cage*.8,'les formes de l’éclatement restent : '+calm.cage+' contre '+full.cage)
    assert.ok(calm.total>full.total*.8)
  })
})

test('plafonds tenus pendant un but sur combo d’équipe et un but décisif, dans les deux qualités',()=>{
  for(const [level,device] of [['high',desk],['low',phone]])for(const tier of [EQUIPE,DECISIF])for(const stadium of ['buenos','naples','tokyo']){
    const engine=moteur(level,device),m=avantBut({tier,stadium}),view=makeView(),ink=makeBatch(),glow=makeBatch()
    let peak=0,additive=0
    joue(engine,m,{tier,special:true,night:true,variant:0},({goal,cam,scene})=>{
      if(goal&&cam.x){
        // Caméra de filet, puis un plan large sur la fête.
        const dx=scene.bx-cam.x,dy=scene.by-cam.y,dz=scene.bz-cam.z,l=Math.hypot(dx,dy,dz)
        Object.assign(view,{ex:cam.x,ey:cam.y,ez:cam.z,fx:dx/l,fy:dy/l,fz:dz/l,w:960,h:540,focal:831})
      }
      engine.draw(view,ink,glow)
      peak=Math.max(peak,engine.pool.count);additive=Math.max(additive,engine.stats.additive)
      assert.ok(engine.stats.additive<=BUDGETS[level].additive+1e-9)
      assert.ok(cues.count<=12)
    })
    assert.ok(peak<=BUDGETS[level].particles,`${level}, palier ${tier}, ${stadium} : ${peak}`)
    if(level==='high')assert.ok(peak<BUDGETS.high.particles*.75,'marge en qualité élevée : '+peak)
    assert.ok(peak>40)
  }
})

test('rien ne survit à la reprise du jeu, et la fête laisse un couloir devant le buteur',()=>{
  seule(()=>{
    for(const tier of [ORDINAIRE,DECISIF])for(const variant of [0,3]){
      const engine=moteur(),m=avantBut({tier,stadium:'kribi'})
      let after=-1,front=0,all=0,slid=0
      const puff=cellNamed('bouffee·0')
      joue(engine,m,{tier,variant},({goal,g,scene})=>{
        if(!goal&&after<0&&m.score[0]+m.score[1]>(tier===DECISIF?2:0))after=engine.pool.count
        if(!goal||g<1)return
        for(let k=0;k<engine.pool.count;k++){
          const x=lit(engine,k,F.X)-scene.slideX,z=lit(engine,k,F.Z)-scene.slideZ,y=lit(engine,k,F.Y)
          if(lit(engine,k,F.AGE)<0||z<-9)continue
          if(lit(engine,k,F.CELL)===puff&&z>-2){slid++;continue}
          all++
          // Devant le buteur, à hauteur de visage : presque rien.
          if(z>0&&Math.abs(x)<.9&&y>.8&&y<2&&lit(engine,k,F.AGE)<.2)front++
        }
      })
      assert.equal(after,0,'particules à la reprise : '+after)
      assert.ok(all>2000)
      assert.ok(front<=all*.004,'confettis nés devant le visage du buteur : '+front+' sur '+all)
      // La gerbe de la glissade n'existe que pour la variante Glissade.
      if(variant===0)assert.ok(slid>80,'glissade : '+slid)
      else assert.equal(slid,0)
    }
    assert.ok(FIN<CELEBRATION)
    assert.ok(vitesseGlissade(GLISSE.appui)>2&&vitesseGlissade(GLISSE.fin)<.6&&vitesseGlissade(1)===0)
    assert.deepEqual(DEBIT,[...DEBIT].sort((a,b)=>a-b))
  })
})

test('hôte et invité dessinent la même séquence de but',()=>{
  seule(()=>{
    const film=guest=>{
      const engine=moteur(),m=avantBut({tier:EQUIPE,stadium:'rio'}),out=[]
      // L'invité reçoit le ballon avec un léger décalage : positions différentes, mêmes événements.
      if(guest){m.ball.z+=.004;m.ball.y+=.003}
      let before=0
      joue(engine,m,{tier:EQUIPE,night:true},()=>{
        out.push(engine.pool.count)
        for(let k=0;k<Math.min(engine.pool.count,400);k+=7)out.push(lit(engine,k,F.CELL),lit(engine,k,F.LIFE),lit(engine,k,F.S0),lit(engine,k,F.R))
        before=engine.pool.count
      })
      return out
    }
    assert.deepEqual(film(false),film(true))
  })
})

test('pas d’allocation notable : chaque effet est une partition rejouée par copie',()=>{
  seule(()=>{
    const engine=moteur()
    const heap=()=>process.memoryUsage().heapUsed
    let base=Infinity
    for(let i=0;i<50;i++){const a=heap(),b=heap();base=Math.min(base,b-a)}
    const scene={view:0,hero:0,variant:0,bx:0,by:0,bz:0,slide:false,slideX:0,slideZ:0,penalty:false,demo:-1,lesson:-1,partner:-1,trauma:0,takeAge:0}
    const options={goal:0,scene,night:false,reduced:false,top:false}
    function play(tier,night){
      const m=avantBut({tier,stadium:'buenos'})
      const grown=[],born=[]
      let g=0,before=0
      options.night=night
      for(let i=0;i<230;i++){
        m.update(1/60,idle)
        g=m.phase==='goal'?g+1/60:0
        scene.bx=m.ball.x;scene.by=m.ball.y;scene.bz=m.ball.z;scene.slide=g>.69;scene.slideZ=-3+g
        options.goal=g
        const start=heap()
        // Le moteur seul : l'écriture des sommets (build.ts) appartient au cœur et a son propre essai.
        engine.step(m,1/60,options)
        grown.push(Math.max(0,heap()-start-base))
        born.push(engine.pool.count>before)
        before=engine.pool.count
      }
      return {grown,born}
    }
    // Premier usage : les partitions se composent (une fois par clé) et le compilateur se met à chaud.
    for(let i=0;i<6;i++)play(DECISIF,i%2===1)
    // Le code d'image (une copie factice par image) est compilé après quelques milliers d'images, comme dans un vrai match.
    const quiet=avantBut({stadium:'buenos'})
    quiet.ball.vx=0
    for(let i=0;i<6000;i++)engine.step(quiet,1/60,options)
    const kept=partitions()
    assert.ok(kept>=3,'les partitions du but décisif sont gardées : '+kept)
    // Une vraie allocation revient à la même image ; le bruit du ramasse-miettes, non.
    for(const night of [false,true]){
      const runs=[play(DECISIF,night),play(DECISIF,night),play(DECISIF,night),play(DECISIF,night)]
      const least=runs[0].grown.map((_,i)=>Math.min(...runs.map(r=>r.grown[i])))
      const emits=runs[0].born.filter(Boolean).length
      if(process.env.PG_MESURE)console.log('alloc',night,emits,least.map(v=>Math.round(v)).join(' '))
      // De jour : le but (tribune et éclatement en attente) puis deux volées. La nuit s'ajoutent les flashs de téléphone.
      assert.ok(emits<=(night?7:3),'images où la famille pose des pièces pendant un but décisif : '+emits)
      const clean=least.filter(v=>v<=64).length/least.length,total=least.reduce((a,b)=>a+b,0)
      assert.ok(Math.max(...least)<8192,'aucune image au-dessus de 8 Ko : '+Math.max(...least))
      assert.ok(clean>=.97,'images sans allocation pendant un but décisif : '+(100*clean).toFixed(1)+' %')
      assert.ok(total<24000,'octets alloués pendant tout un but décisif : '+total)
    }
    assert.equal(partitions(),kept,'rejouer ne compose plus rien')
  })
})

test('une partition rejouée vaut l’effet composé sur place, des deux côtés du terrain',()=>{
  seule(()=>{
    const tints=[.1,.6,.5, 1,.8,.2]
    // Chaque pièce, sans son ordre : les couronnes retournées se parcourent dans l'autre sens.
    const rows=engine=>{
      const out=[]
      for(let k=0;k<engine.pool.count;k++){
        const row=Array.from(engine.pool.data.subarray(k*STRIDE,(k+1)*STRIDE),v=>Math.round(v*1000)/1000+0)
        // Un angle vaut à un tour près ; la priorité alterne le long d'une couronne, donc selon le sens de parcours.
        const turn=((row[F.ROT]%(2*Math.PI))+2*Math.PI)%(2*Math.PI)
        row[F.ROT]=Math.round(turn*100)/100%6.28;row[F.PRIO]=0
        out.push(row.join(' '))
      }
      return out.sort()
    }
    for(const sign of [1,-1])for(const tier of [ORDINAIRE,DECISIF]){
      const club=5,origin=[sign*22.4,1.3,-.8],key=9e6+tier*2+(sign>0?1:0)
      // Sur place : la recette, avec ses vraies teintes, tournée vers le fond de la cage.
      const direct=moteur(),m=avantBut()
      direct.step(m,1/60,{})
      direct.pool.clear()
      const at=direct.ctx.at()
      at.x=origin[0];at.y=origin[1];at.z=origin[2];at.dx=sign;at.power=tier;at.scale=1;at.id=club
      at.r=tints[0];at.g=tints[1];at.b=tints[2];at.r2=tints[3];at.g2=tints[4];at.b2=tints[5]
      seme(31,tier+1,7)
      direct.ctx.play('buts.eclat',at)
      // En partition : composée à l'origine avec des marqueurs de teinte, puis rejouée.
      const replay=moteur()
      replay.step(m,1/60,{})
      assert.equal(partition(key),undefined)
      compose(replay.ctx)
      const zero=replay.ctx.at()
      zero.dx=1;zero.power=tier;zero.scale=1;zero.id=0
      zero.r=marque(0);zero.g=zero.b=0;zero.r2=marque(1);zero.g2=zero.b2=0
      seme(31,tier+1,7)
      replay.ctx.play('buts.eclat',zero)
      const part=fin(replay.ctx,key)
      assert.equal(partition(key),part)
      replay.pool.clear()
      palette.set(tints)
      assert.ok(rejoue(part,origin[0],origin[1],origin[2],sign,0,0,1,club,true))
      partitionsFrame(replay.ctx)
      const a=rows(direct),b=rows(replay)
      assert.equal(b.length,a.length,'autant de pièces')
      assert.ok(a.length>=20)
      // Les arcs posés dans le plan du but : une couronne décalée d'un angle se retrouve en miroir quand on
      // la retourne. On compare donc les autres pièces une à une, et chaque arc à sa règle : il s'écarte du
      // centre et bombe vers l'extérieur (repère de build.ts pour la normale ±X).
      const flat=x=>x.split(' ')[F.MODE]!=='3'
      assert.deepEqual(b.filter(flat),a.filter(flat),`côté ${sign}, palier ${tier}`)
      let arcs=0
      for(let k=0;k<replay.pool.count;k++){
        if(lit(replay,k,F.MODE)!==3)continue
        arcs++
        const oy=lit(replay,k,F.Y)-origin[1],oz=lit(replay,k,F.Z)-origin[2],l=Math.hypot(oy,oz),rot=lit(replay,k,F.ROT),ax=lit(replay,k,F.AX)
        assert.equal(ax,sign)
        assert.ok((ax*Math.sin(rot)*oy-Math.cos(rot)*oz)/l>.999,'un arc bombe vers l’extérieur')
        assert.ok((lit(replay,k,F.VY)*oy+lit(replay,k,F.VZ)*oz)/l>5,'et s’écarte du centre')
        assert.ok(sign*(lit(replay,k,F.X)-origin[0])>.9,'derrière le ballon')
      }
      assert.equal(arcs,a.length-a.filter(flat).length)
      // Un éclair refusé : les mêmes pièces moins l'additive.
      replay.pool.clear()
      rejoue(part,origin[0],origin[1],origin[2],sign,0,0,1,club,false)
      partitionsFrame(replay.ctx)
      assert.equal(replay.pool.count,a.length-1)
      // Retard, dérive et taille s'appliquent à chaque pièce.
      replay.pool.clear()
      rejoue(part,0,0,0,1,.5,2,1.5,club,true)
      partitionsFrame(replay.ctx)
      for(let k=0;k<replay.pool.count;k++){
        const delay=-part[k*STRIDE+F.AGE]
        assert.ok(Math.abs(lit(replay,k,F.AGE)+delay+.5)<1e-5)
        assert.ok(Math.abs(lit(replay,k,F.Z)-part[k*STRIDE+F.Z]-2*delay)<1e-5)
        assert.ok(Math.abs(lit(replay,k,F.S0)-1.5*part[k*STRIDE+F.S0])<1e-5)
      }
    }
  })
})

test('le filet se creuse selon la force du tir, sans jamais toucher l’intérieur du ballon',()=>{
  const sizes=[[2.9,2.6],[1.25,1.1],[.825,.85]]
  const depth=(w,h,force)=>{
    if(force===undefined)netForce();else netForce(force)
    const net=new GoalNet(1)
    net.step(w,h,0,0,0,1/60,false)
    net.step(w,h,contact,.8*h/2,0,1/60,false)
    return net.step(w,h,.185,.8*h/2,0,1/60,false)
  }
  try{
    for(const [w,h] of sizes){
      const soft=depth(w,h,0),mid=depth(w,h,.5),hard=depth(w,h,1)
      assert.ok(soft<mid&&mid<hard,'poche croissante avec la force')
      assert.ok(Math.abs(depth(w,h)-mid)<1e-9,'sans réglage, la poche de référence')
      assert.ok(hard/soft>1.25&&hard<.85,'écart lisible, poche bornée : '+soft.toFixed(2)+' → '+hard.toFixed(2))
      assert.equal(depth(w,h,9),hard);assert.equal(depth(w,h,-3),soft);assert.ok(Math.abs(depth(w,h,NaN)-mid)<1e-9)
      for(const force of [0,1])for(const [y,z] of [[.18,w-.18],[h-.18,.18-w],[h-.18,0],[.18,0]]){
        netForce(force)
        const net=new GoalNet(1)
        for(const t of [.065,.09,.12,.185,.215,.24,.27,.32,.38,.46,.59,.68]){
          const pulse=net.step(w,h,t,y,z,1/60,false)
          const by=clamp(y-2.1*Math.max(0,t-.15)**2,.222,h-.26),bx=ballDepth(w,h,by,t,pulse),bz=clamp(z,.26-w,w-.26)
          const p=net.positions
          for(let i=0;i<p.length;i+=3)assert.ok((p[i]-bx)**2+(p[i+1]-by)**2+(p[i+2]-bz)**2>=BALL**2,'un sommet du filet touche l’intérieur du ballon')
          assert.ok(bx+.18<=netDepth(w,by/h)+pulse+.001)
        }
        // Retour au repos : la force ne laisse aucune trace.
        const rest=new GoalNet(1);rest.step(w,h,0,0,0,1/60,false)
        net.step(w,h,0,0,0,1/60,false)
        assert.deepEqual(net.positions,rest.positions)
      }
    }
    // Le ballon reste devant le premier obstacle de chaque stade, même au fond de la poche la plus creuse.
    netForce(1)
    for(const {id} of STADIUMS){
      const net=new GoalNet(1)
      for(let i=1;i<=120;i++){
        const t=i/120,pulse=net.step(2.9,2.6,t,.33,.06,1/120,false)
        assert.ok(21+ballDepth(2.9,2.6,.33,t,pulse)+.18<limitX(id,21),id)
      }
    }
    // La famille règle la force d'après la vitesse du ballon à l'image d'avant le but.
    seule(()=>{
      const pocket=speed=>{
        const m=avantBut({speed})
        joue(moteur(),m,{frames:3})
        const net=new GoalNet(1)
        net.step(2.9,2.6,contact,1,0,1/60,false)
        return net.step(2.9,2.6,.185,1,0,1/60,false)
      }
      const slow=pocket(9),fast=pocket(30)
      assert.ok(fast>slow*1.2,'tir fort '+fast.toFixed(2)+' m, tir doux '+slow.toFixed(2)+' m')
    })
  }finally{netForce();setSquads(...getSquads())}
})

test('le son du but et celui de la tribune partent avec l’image',()=>{
  seule(()=>{
    const engine=moteur(),m=avantBut()
    const heard=[]
    joue(engine,m,{frames:40},({g})=>{
      for(let i=0;i<cues.count;i++)heard.push([nomDuSon(cues.id[i]),g])
      cues.count=0
    })
    const but=heard.find(h=>h[0]==='but'),tribune=heard.find(h=>h[0]==='tribune')
    assert.ok(but&&Math.abs(but[1]-contact)<.03,'son du but au contact du filet : '+JSON.stringify(heard))
    assert.ok(tribune&&tribune[1]>=RETARD-.02&&tribune[1]<.45)
    assert.equal(heard.filter(h=>h[0]==='but').length,1)
  })
})
