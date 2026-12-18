// Effets des 44 spéciales (src/vfx/familles/speciales*.ts) : table
// complète et motifs distincts, famille des gardiens sans ruban,
// plafonds, identité hôte/invité, ballon dégagé, absence d'allocation.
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

test('chaque signature a une entrée d’effet complète, dans l’ordre du catalogue',()=>{
  assert.equal(EFFETS.length,44)
  assert.equal(catalog.length,44)
  assert.equal(RECHARGE,BOOST_COOLDOWN)
  for(const [i,s] of catalog.entries()){
    const e=EFFETS[i]
    assert.equal(e.id,s.id)
    assert.equal(rangDe(s.id),i)
    // La couleur du catalogue, telle quelle si elle est claire, tirée vers la crème si elle est sombre.
    const [r,g,b]=tint(s.color),light=.3*r+.59*g+.11*b,cream=[1,.968,.878]
    assert.deepEqual([e.r,e.g,e.b],teinte(s.color))
    for(const [k,v] of [[e.r,r],[e.g,g],[e.b,b]].entries()){
      if(light>=.56)assert.equal(v[0],v[1],'couleur de '+s.id)
      else assert.ok(Math.abs(v[0]-v[1])<=.45*Math.abs(cream[k]-v[1])+1e-9,'teinte de '+s.id)
    }
    assert.ok(e.semis>=0&&e.semis<CELLS&&e.nomSemis.length>2,s.id)
    assert.ok(e.rythme.length>8,s.id)
    assert.ok(e.taille>0&&e.taille<=2.5&&e.vie>0&&e.vie<=.8&&e.lot>=1&&e.lot<=3,s.id)
    assert.equal(e.marque,MARQUES[i])
    assert.equal(cellNamed('speciale-'+s.id),e.marque,'glyphe de '+s.id)
    assert.ok(trace(s.id).startsWith('M'),'tracé de '+s.id)
    const keeper=s.role==='Gardien'
    assert.equal(e.genre>=PARADE,keeper,'famille de '+s.id)
    if(keeper){
      assert.equal(e.ruban,-1,s.id+' : un gardien n’a pas de ruban')
      assert.equal(e.nomRuban,'aucun')
    }else{
      assert.equal(e.genre,{shot:TIR,pass:PASSE,dribble:DRIBBLE,defence:DEFENSE}[s.kind])
      assert.ok(e.ruban>=0&&e.ruban<CELLS,s.id)
      assert.ok(e.largeur>=.25&&e.largeur<=.75,s.id)
      assert.ok(e.longueur>=1.2&&e.longueur<=2.5,s.id+' : sillage de 2,5 m au plus')
      assert.ok(e.cadence>=.25&&e.cadence<=2.5,s.id)
    }
  }
  assert.equal(new Set(MARQUES).size,44,'44 marques distinctes dans l’atlas')
  assert.equal(EFFETS.filter(e=>e.genre>=PARADE).length,11)
  assert.equal(EFFETS.filter(e=>e.genre<PARADE).length,33)
})

test('aucune paire de spéciales ne partage le même couple ruban + semis',()=>{
  const seen=new Map()
  for(const e of EFFETS){
    const key=e.ruban+'+'+e.semis
    assert.ok(!seen.has(key),e.id+' et '+seen.get(key)+' ont le même sillage')
    seen.set(key,e.id)
  }
  // Dans un même genre, le ruban seul suffit presque toujours : au plus un doublon de motif par genre.
  for(const genre of [TIR,PASSE,DRIBBLE]){
    const strips=EFFETS.filter(e=>e.genre===genre).map(e=>e.ruban)
    assert.ok(strips.length-new Set(strips).size<=0,'rubans du genre '+genre)
  }
  // Et la silhouette (ruban, largeur, longueur, ondulation) diffère pour toute paire qui partage un motif.
  const field=EFFETS.filter(e=>e.genre<PARADE)
  for(const [i,a] of field.entries())for(const b of field.slice(i+1)){
    if(a.ruban!==b.ruban)continue
    assert.ok(a.semis!==b.semis&&a.maniere!==b.maniere||a.genre!==b.genre,a.id+' et '+b.id)
  }
})

test('l’atlas garde de la place : 24 grandes cases et 44 glyphes au plus pour les spéciales',()=>{
  const own=[...'eclair ruban petales gouttes brume carres tirets croix rayons torsade ecailles maille linge griffes racines croissant pas'.split(' ')
    .map(n=>'speciales-'+n),...'vague aile filet mur aimant oeil'.split(' ').map(n=>'gardien-'+n)]
  for(const n of own)assert.ok(cellNamed(n)>=0,n)
  assert.ok(own.length<=24)
  assert.ok(used().cells<=CELLS)
})

test('la table des effets de docs/specials.md suit le code',()=>{
  const doc=readFileSync(new URL('../docs/specials.md',import.meta.url),'utf8')
  const section=doc.slice(doc.indexOf('## Effets'))
  assert.ok(section.length>2000,'section « Effets » présente')
  for(const [i,s] of catalog.entries()){
    const e=EFFETS[i]
    const line=section.split('\n').find(l=>l.startsWith('| '+s.player+' · **'+s.name+'**'))
    assert.ok(line,'ligne de '+s.id)
    assert.ok((e.ruban<0||line.includes(e.nomRuban))&&line.includes(e.nomSemis)&&line.includes(e.rythme),'ligne à jour pour '+s.id)
  }
})

test('les 33 spéciales de champ ouvrent leur ruban, les 11 gardiens n’en ouvrent aucun',()=>campaign(()=>{
  for(const s of catalog){
    if(s.id==='bike'||s.id==='half')continue // reprises : vérifiées plus bas, avec leur ballon en l'air
    const {mine,ribbons,engine,m}=joue(s,{frames:s.kind==='keeper'?200:110})
    const e=EFFETS[rangDe(s.id)]
    if(e.genre>=PARADE){
      assert.equal(ribbons,0,s.id+' : aucun ruban pour un gardien')
      assert.equal(mine,false)
    }else assert.ok(mine,s.id+' : ruban ouvert')
    assert.equal(etat().departs,1,s.id)
    assert.ok(engine.pool.peak>0,s.id+' : des particules')
    assert.ok(engine.stats.additive<=BUDGETS.high.additive)
    void m
  }
  for(const id of ['bike','half']){
    const s=catalog.find(t=>t.id===id)
    assert.ok(joue(s,{frames:60}).mine,id)
  }
}))

test('un gardien n’emprunte rien aux frappes : ni étoile, ni éclair additif, ni trait de recul',()=>campaign(()=>{
  const etoile=cellNamed('etoile'),eclat=cellNamed('eclat'),halo=cellNamed('halo'),trait=cellNamed('trait')
  for(const s of catalog.filter(t=>t.role==='Gardien')){
    const {log,m}=joue(s,{log:true,frames:s.kind==='keeper'?220:150})
    assert.ok(log.length>3,s.id+' : '+log.length+' formes')
    for(const d of log){
      assert.ok(d.cell!==etoile&&d.cell!==eclat&&d.cell!==halo,s.id+' : forme de frappe '+d.cell)
      assert.notEqual(d.blend,GLOW,s.id+' : aucun additif')
      // Un trait n'apparaît qu'à plat au sol, à la réception d'une relance.
      if(d.cell===trait)assert.ok(d.mode===PLANE&&d.y<=.07,s.id)
    }
    void m
  }
}))

test('rien n’est émis à moins de 0,25 m derrière le ballon pendant le vol, sauf à plat au sol',()=>campaign(()=>{
  assert.ok(RETRAIT>=.25)
  for(const s of catalog.filter(t=>t.role!=='Gardien'&&(t.kind==='shot'||t.kind==='pass'))){
    const heads=[]
    const {log}=joue(s,{log:true,frames:100,each(m,engine){
      const r=engine.ribbons.find(CLE+m.boostPlayer)
      if(!r||r.released||r.n<2||!m.boosted)return
      const o=(r.n-1)*4,b=m.ball,v=Math.hypot(b.vx,b.vy,b.vz)
      if(v>.8)heads.push({along:((r.p[o]-b.x)*b.vx+(r.p[o+1]-b.y)*b.vy+(r.p[o+2]-b.z)*b.vz)/v,dist:Math.hypot(r.p[o]-b.x,r.p[o+1]-b.y,r.p[o+2]-b.z)})
    }})
    assert.ok(heads.length>5,s.id+' : ruban nourri')
    // La tête reste derrière le ballon, à 0,25 m au moins de son centre
    // (au ras du sol elle recule à plat plutôt que de passer sous terre).
    for(const h of heads){
      assert.ok(h.dist>=.25-1e-6,s.id+' : tête du ruban à '+h.dist.toFixed(3)+' m du ballon')
      assert.ok(h.along<=1e-6,s.id+' : tête du ruban devant le ballon ('+h.along.toFixed(3)+' m)')
    }
    let flight=0
    for(const d of log){
      if(!d.boosted)continue
      const ground=d.mode===PLANE&&d.ay>.9&&d.y<=.07
      const v=Math.hypot(d.vx,d.vy,d.vz)
      const dist=Math.hypot(d.x-d.bx,d.y-d.by,d.z-d.bz)
      if(ground)continue
      flight++
      assert.ok(dist>=.25,s.id+' : forme à '+dist.toFixed(2)+' m du ballon')
      if(v>.8&&d.frame>0){
        const along=((d.x-d.bx)*d.vx+(d.y-d.by)*d.vy+(d.z-d.bz)*d.vz)/v
        assert.ok(along<=-.25+Math.max(0,.1-d.by)+1e-6,s.id+' : forme '+d.cell+' à '+along.toFixed(2)+' m devant le retrait (image '+d.frame+')')
      }
    }
    assert.ok(flight>=3,s.id+' : semis en vol')
  }
}))

test('hiérarchie du palier 3 : 14 formes au plus par temps, 2,5 m au plus, resserrement et arrêt moyens',()=>campaign(()=>{
  for(const s of catalog){
    if(s.id==='bike'||s.id==='half')continue
    let punch=1,hold=0
    const {log}=joue(s,{log:true,frames:150,each(m,engine,f){
      if(f<30){punch=Math.min(punch,engine.feel.offset(true).fov);hold=Math.max(hold,engine.feel.hold)}
    }})
    const first=log.filter(d=>d.frame===0)
    assert.ok(first.length>=3&&first.length<=14,s.id+' : '+first.length+' formes au départ')
    for(const d of log)assert.ok(Math.max(d.size,d.grow)*Math.max(1,d.long)<=2.5+1e-6,s.id+' : forme de '+(Math.max(d.size,d.grow)*d.long).toFixed(2)+' m')
    assert.ok(punch<1-PUNCH.light&&punch>=1-PUNCH.medium-1e-6,s.id+' : resserrement moyen, pas plus ('+punch+')')
    if(s.role==='Gardien')assert.equal(hold,0,s.id+' : pas d’arrêt sur image pour un gardien')
    else assert.ok(hold>STOP.light&&hold<=STOP.medium+1e-9,s.id+' : arrêt sur image moyen ('+hold+')')
  }
}))

test('« Réduire les effets » garde particules et sillage, coupe caméra et temps',()=>campaign(()=>{
  const s=catalog.find(t=>t.id==='thunder'),kit=moteur()
  const {m}=declenche(s)
  let peak=0,ribbon=false
  for(let f=0;f<40;f++){
    if(f)m.update(1/60,keys)
    kit.engine.step(m,1/60,{reduced:true})
    kit.engine.draw(kit.view,kit.ink,kit.glow)
    peak=Math.max(peak,kit.engine.pool.count);ribbon||=kit.engine.stats.ribbons>0
    const o=kit.engine.feel.offset(true)
    assert.deepEqual([o.dx,o.dy,o.roll,o.fov,kit.engine.feel.hold],[0,0,0,1,0])
  }
  assert.ok(peak>8&&ribbon)
}))

test('les sons : départ et arrivée pour le champ, « gardien » pour les gardiens, jamais deux fois',()=>campaign(()=>{
  for(const id of ['thunder','switch','cut','magnet','lead']){
    const s=catalog.find(t=>t.id===id),heard=[]
    joue(s,{frames:id==='magnet'?220:150,each(){
      for(let i=0;i<cues.count;i++)heard.push(nomDuSon(cues.id[i]))
      cues.count=0
    }})
    const keeper=s.role==='Gardien'
    assert.equal(heard.filter(n=>n==='depart').length,keeper?0:1,id+' : '+heard)
    assert.equal(heard.filter(n=>n==='gardien').length>=1,keeper,id+' : '+heard)
    assert.ok(heard.filter(n=>n==='arrivee').length<=1,id)
    assert.ok(heard.length<=3,id+' : '+heard)
  }
}))

test('un arrêt pendant une parade : le motif claque une fois, la Sortie et l’Œil s’éteignent',()=>campaign(()=>{
  const onde=cellNamed('onde')
  for(const id of ['rush','grip','read']){
    const s=catalog.find(t=>t.id===id),heard=[]
    let saved=-1,last=-1,shake=0
    const {log,m}=joue(s,{log:true,frames:240,each(game,engine,f){
      for(let i=0;i<cues.count;i++)heard.push(nomDuSon(cues.id[i]))
      cues.count=0
      if(game.events.includes('save')&&saved<0){saved=f;shake=engine.feel.trauma}
    }})
    assert.ok(saved>0,id+' : le tir est arrêté')
    assert.equal(heard.filter(n=>n==='gardien').length,2,id+' : départ puis arrêt')
    const stop=log.filter(d=>d.frame===saved)
    assert.ok(stop.filter(d=>d.cell===onde).length>=2&&stop.some(d=>d.cell===MARQUES[rangDe(id)]),id+' : arcs repoussés et marque à l’arrêt')
    assert.ok(stop.length<=14)
    assert.ok(shake>0,id+' : secousse à l’arrêt')
    for(const d of log)last=Math.max(last,d.frame)
    if(id==='grip')assert.ok(last>saved+30,'le Filet reste tendu après l’arrêt')
    else assert.ok(last<=saved+1,id+' s’éteint sur l’arrêt (dernière forme image '+last+', arrêt image '+saved+')')
    void m
  }
}))

test('trois spéciales enchaînées tiennent les plafonds, dans les deux qualités',()=>campaign(()=>{
  for(const [level,device] of [['high',desk],['low',phone]]){
    const kit=moteur(level,device),budget=BUDGETS[level]
    const trio=['thunder','drive','fall'].map(id=>catalog.find(s=>s.id===id))
    // Même club pour les trois : pas de nouveau match, donc pas de remise à zéro du moteur.
    let peak=0,ribbons=0,m,refused=0
    for(const [k,s] of trio.entries()){
      const next=declenche(s,k)
      m=next.m
      for(let f=0;f<26;f++){
        if(f)m.update(1/60,keys)
        kit.engine.step(m,1/60,{})
        kit.engine.draw(kit.view,kit.ink,kit.glow)
        peak=Math.max(peak,kit.engine.pool.count);ribbons=Math.max(ribbons,kit.engine.stats.ribbons)
        assert.ok(kit.engine.stats.additive<=budget.additive+1e-9)
      }
      refused+=kit.engine.pool.refused
    }
    assert.ok(peak<=budget.particles,level+' : '+peak+' particules')
    assert.ok(peak<=(level==='high'?140:80),level+' : pic de '+peak+' particules pour une spéciale')
    assert.ok(ribbons<=budget.ribbons,level+' : '+ribbons+' rubans')
    assert.equal(refused,0,level+' : aucune particule refusée')
  }
  // Sans changer de match : la recharge remise à zéro, trois départs à la suite.
  const kit=moteur(),s=catalog.find(t=>t.id==='thunder')
  const {m,p}=fixture(s,2,2,0)
  let peak=0,starts=0
  for(let f=0;f<450;f++){
    if(f%150===10){
      m.boostCooldown=0;m.placeForTraining(p.id,2,0)
      for(const q of m.players)if(q.id!==p.id&&q.id!==5&&q.id!==2)Object.assign(q,{x:0,z:-10+2*q.id,think:6})
      m.update(1/120,{...keys,shoot:true,boost:true})
      if(m.events.includes('boost'))starts++
    }else m.update(1/60,keys)
    kit.engine.step(m,1/60,{})
    kit.engine.draw(kit.view,kit.ink,kit.glow)
    peak=Math.max(peak,kit.engine.pool.count)
    assert.ok(kit.engine.stats.ribbons<=1,'un seul ruban à la fois pour le même joueur')
  }
  assert.equal(starts,3)
  assert.equal(etat().departs,3)
  assert.ok(peak<=140,'pic de '+peak)
}))

test('préparation : elle grandit avec la charge, pour le joueur, l’ordinateur et l’invité',()=>campaign(()=>{
  const s=catalog.find(t=>t.id==='thunder')
  const sizes=[]
  for(const load of [.2,.6,1]){
    const kit=moteur(),{m,p}=fixture(s,1,4,0)
    const log=espion(kit.engine,()=>m)
    // Charge de l'ordinateur : `preparation` du match, lue par chargeAt.
    m.preparation={id:p.id,load,target:0,aim:0}
    for(let f=0;f<16;f++){kit.engine.step(m,1/60,{charge:0});kit.engine.draw(kit.view,kit.ink,kit.glow)}
    const mark=log.filter(d=>d.cell===MARQUES[rangDe('thunder')])
    assert.ok(mark.length>=2,'la marque est posée à chaque pose')
    sizes.push([Math.max(...log.map(d=>d.size)),log.length,mark[0].size])
    for(const d of log)assert.ok(d.mode===PLANE&&d.y<=.07,'préparation au sol seulement')
  }
  assert.ok(sizes[0][0]<sizes[1][0]&&sizes[1][0]<sizes[2][0],'taille : '+sizes.map(v=>v[0]))
  assert.ok(sizes[0][1]<sizes[2][1],'nombre de traits : '+sizes.map(v=>v[1]))
  assert.ok(sizes[0][2]<sizes[2][2])
  // Charge locale passée par la scène (ctx.charge) : même dessin.
  const kit=moteur(),{m}=fixture(s,1,4,0)
  const log=espion(kit.engine,()=>m)
  for(let f=0;f<10;f++)kit.engine.step(m,1/60,{charge:.6})
  assert.ok(log.length>=4)
  // Penalties et séance : aucune préparation.
  const pen=moteur(),{m:q}=fixture(s,1,4,0)
  const none=espion(pen.engine,()=>q)
  q.preparation={id:0,load:.8,target:0,aim:0}
  q.shootout=true
  for(let f=0;f<10;f++)pen.engine.step(q,1/60,{})
  assert.equal(none.length,0)
}))

/** Rejoue chez un « invité » les trames réseau d'une spéciale, avec un retard d'état donné. */
function invite(s,delay){
  const host=moteur(),{m}=declenche(s)
  const hostLog=espion(host.engine,()=>m)
  const packets=[],events=[]
  const frames=s.kind==='keeper'?200:130
  for(let f=0;f<frames;f++){
    m.__frame=f
    if(f)m.update(1/60,keys)
    events.push(m.events.slice());packets.push(framePacket(m,f+1,0,0))
    host.engine.step(m,1/60,{})
  }
  const guest=moteur(),view=new Match(m.options)
  const guestLog=espion(guest.engine,()=>view)
  // Avant le départ, l'invité voit l'état d'avant : pas de spéciale en cours.
  for(let f=0;f<frames;f++){
    view.__frame=f
    if(f>=delay)decodePacket(view,packets[f-delay])
    view.events.splice(0,view.events.length,...events[f])
    guest.engine.step(view,1/60,{})
  }
  return {hostLog,guestLog}
}
const shape=d=>[d.cell,d.mode,d.blend,+d.size.toFixed(4),+d.grow.toFixed(4),+d.life.toFixed(4),+d.long.toFixed(3)].join(' ')
test('hôte et invité : mêmes moments, mêmes particules, même avec un état en retard',()=>campaign(()=>{
  for(const id of ['thunder','bend','switch','cut','slide','rush','magnet','lead','fake','top']){
    const s=catalog.find(t=>t.id===id)
    for(const delay of [0,7]){
      const {hostLog,guestLog}=invite(s,delay)
      assert.ok(hostLog.length>4,id+' : '+hostLog.length+' formes chez l’hôte')
      // Les rafales (départ, arrivée) : mêmes formes, mêmes tirages.
      const burst=log=>{
        const by=new Map()
        for(const d of log)by.set(d.frame,(by.get(d.frame)??0)+1)
        const first=log[0].frame
        return log.filter(d=>d.frame===first).map(shape)
      }
      assert.deepEqual(burst(guestLog),burst(hostLog),id+' : départ identique (retard '+delay+')')
      assert.ok(guestLog[0].frame-hostLog[0].frame<=delay+1,id+' : départ au plus '+(delay+1)+' images après l’hôte')
      // Sur toute la spéciale : les mêmes formes, au compte près des semis au mètre.
      const tally=log=>{
        const t=new Map()
        for(const d of log)t.set(d.cell,(t.get(d.cell)??0)+1)
        return t
      }
      const a=tally(hostLog),b=tally(guestLog)
      assert.deepEqual([...b.keys()].sort((x,y)=>x-y),[...a.keys()].sort((x,y)=>x-y),id+' : mêmes cases (retard '+delay+')')
      for(const [cell,n] of a){
        const g=b.get(cell)
        assert.ok(Math.abs(g-n)<=Math.max(3,n*.25),id+' : case '+cell+' '+n+' chez l’hôte, '+g+' chez l’invité (retard '+delay+')')
      }
    }
  }
}))

test('lien de mesure : le compteur d’images de traînée vit toujours, hors navigateur il ne compte pas',()=>campaign(()=>{
  assert.equal(measuring,false)
  assert.equal(particleCount,24)
  const s=catalog.find(t=>t.id==='thunder')
  const {m}=declenche(s)
  const before=JSON.stringify(m)
  assert.equal(rays(m,true),false,'coupé en prise silencieuse')
  assert.equal(rays(m,false),true,'un ballon de spéciale en vol laisse un sillage')
  assert.equal(trailFrames,0)
  assert.equal(JSON.stringify(m),before,'aucune écriture dans le match')
  m.boosted=false
  assert.equal(rays(m,false),false)
}))

test('lien de mesure ouvert : les images de traînée sont comptées et la réserve est chargée',()=>{
  // `measuring` se lit à l'import, dans l'adresse de la page : un processus à part la simule.
  const script=`
    globalThis.location={search:'?mesure=1&particules='+process.argv[1]}
    const {Match}=await import('./src/match.ts')
    const rays=await import('./src/specials/rays.ts')
    const {createEngine}=await import('./src/vfx/moteur.ts')
    const {createQuality}=await import('./src/vfx/quality.ts')
    const m=new Match({difficulty:1,control:'team',rule:'timed',seed:4776647})
    m.placeForTraining(0,6,1)
    for(const q of m.players)if(q.id!==0&&q.id!==5&&q.id!==2)Object.assign(q,{x:0,z:-10+2*q.id,think:6})
    m.update(1/120,{x:0,z:.4,pass:false,shoot:true,swap:false,sprint:false,boost:true})
    const engine=createEngine(createQuality('high',{mobile:false,cores:8,memory:16}))
    let peak=0,flight=0
    for(let f=0;f<40;f++){
      if(f)m.update(1/60)
      if(m.boosted)flight++
      engine.step(m,1/60,{})
      peak=Math.max(peak,engine.pool.count)
    }
    console.log(JSON.stringify({measuring:rays.measuring,count:rays.particleCount,frames:rays.trailFrames,peak,flight,refused:engine.pool.refused}))`
  const run=n=>JSON.parse(spawnSync(process.execPath,['--experimental-strip-types','--input-type=module','-e',script,String(n)],
    {cwd:new URL('..',import.meta.url),encoding:'utf8'}).stdout.trim().split('\n').pop())
  const light=run(24),heavy=run(300)
  assert.deepEqual([light.measuring,light.count,heavy.count],[true,24,300])
  assert.ok(light.frames>=10&&light.frames<=light.flight,'images de traînée comptées : '+light.frames+' sur '+light.flight)
  assert.equal(heavy.frames,light.frames)
  assert.ok(light.peak<120,'charge ordinaire : '+light.peak)
  assert.ok(heavy.peak>=light.peak+200&&heavy.peak<=BUDGETS.high.particles,'réserve chargée : '+heavy.peak+' contre '+light.peak)
})

test('rien n’écrit dans le match et aucun hasard global n’est lu',()=>campaign(()=>{
  const real=Math.random
  Math.random=()=>{throw Error('Math.random lu par les effets des spéciales')}
  try{
    for(const id of ['thunder','turn','grip','bowl']){
      const s=catalog.find(t=>t.id===id),kit=moteur()
      const {m}=declenche(s)
      for(let f=0;f<40;f++){
        const before=JSON.stringify(m)
        kit.engine.step(m,1/60,{})
        kit.engine.draw(kit.view,kit.ink,kit.glow)
        assert.equal(JSON.stringify(m),before,id+' image '+f)
        Math.random=real
        m.update(1/60,keys)
        Math.random=()=>{throw Error('Math.random lu par les effets des spéciales')}
      }
    }
  }finally{Math.random=real}
}))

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
  // Le compilateur se met à chaud sur le code de chaque image ; le code
  // d'un vol de spéciale, rare, reste interprété : V8 y alloue ses nombres
  // temporaires, jamais un objet ni un tableau.
  for(let i=0;i<12;i++)run()
  const runs=[run(),run(),run()]
  const least=key=>runs[0][key].map((_,i)=>Math.min(...runs.map(r=>r[key][i])))
  const idle=least('idle'),busy=least('busy')
  assert.ok(idle.length>250&&busy.length>400,idle.length+' images au repos, '+busy.length+' en spéciale')
  const clean=idle.filter(v=>v<=64).length/idle.length
  assert.ok(clean>=.99,'images au repos sans allocation : '+(100*clean).toFixed(2)+' %')
  const mean=busy.reduce((t,v)=>t+v,0)/busy.length
  assert.ok(mean<2048,'allocation moyenne par image de spéciale : '+mean.toFixed(0)+' octets')
  assert.ok(Math.max(...busy)<24000,'pire image : '+Math.max(...busy)+' octets')
  if(process.env.PG_MESURES)console.log('repos',idle.length,(100*clean).toFixed(2)+' %','spéciale',busy.length,'moyenne',mean.toFixed(0),'pire',Math.max(...busy))
}))

test('les effets nommés des spéciales sont au catalogue',()=>{
  const names=nomsDesEffets()
  for(const n of ['speciales.preparation','speciales.pret','speciales.depart','speciales.semis','speciales.marque','speciales.rebond',
    'speciales.arrivee','gardien.preparation','gardien.depart','gardien.balise','gardien.fin'])assert.ok(names.includes(n),n)
})
void F;void STRIDE;void RELANCE
