import { decodePacket,framePacket } from '../src/duoProtocol.ts'
import { progress,chargeAt } from '../src/specials/visual.ts'
import { rays } from '../src/specials/rays.ts'
import { cueSpecial } from '../src/specials/sound.ts'
import { createEngine } from '../src/vfx/moteur.ts'
import { createQuality,BUDGETS } from '../src/vfx/quality.ts'
import { STRIDE } from '../src/vfx/pool.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Charge } from '../src/charge.ts'
import { axes } from '../src/specials/catalog.ts'
import { CELEBRATION,Match } from '../src/match.ts'
import { setSquads,squads,techniqueSquads,techniqueClub } from '../src/squads.ts'
import { catalog } from '../src/specials/catalog.ts'
const shots=catalog.filter(s=>s.kind==='shot')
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
function fire(s,n,x,z,aim){
  const {m,p}=fixture(s,n,x,z)
  if(s.id==='bike')m.ball.y=1.58
  if(s.id==='half'){m.sinceBounce=.015;m.ball.vy=2.1}
  m.update(1/120,{...keys,z:aim,shoot:true,boost:true})
  if(m.boostPlayer!==p.id)throw Error(s.id)
  return m
}

function balance(s){
  let goals=0,saves=0,posts=0
  for(let n=0;n<300;n++){
    const [x,z]=[[14,0],[13,-2.5],[13,2.5]][n%3]
    const aim=2*((n*.61803398875+.23)%1)-1
    const m=fire(s,n,x,z,aim)
    for(let j=0;j<270&&m.phase==='play'&&!m.restartKind&&m.owner<0;j++){
      m.update(1/120)
      if(m.events.includes('save')){saves++;break}
      if(m.events.includes('post')){posts++;break}
    }
    if(m.scorer===0)++goals
  }
  return [s.id,goals,saves,posts]
}
function path(s){
  const m=fire(s,7,11.1,0,-.8)
  const points=[]
  for(let i=1;i<=185&&m.phase==='play'&&!m.restartKind&&m.owner<0;i++){
    if(i%6===0)points.push({...m.ball})
    m.update(1/120)
    if(m.events.includes('save')||m.events.includes('post'))break
  }
  return points
}
function pairs(){
  const paths=shots.map(path),pairs=[]
  for(const [i,a] of paths.entries())for(let j=i+1;j<paths.length;j++){
    const b=paths[j],n=Math.min(a.length,b.length)
    let delta=0
    for(let k=0;k<n;k++)delta+=Math.hypot(a[k].x-b[k].x,a[k].y-b[k].y,a[k].z-b[k].z)
    pairs.push([+(delta/n).toFixed(4),shots[i].id,shots[j].id])
  }
  return pairs.sort((a,b)=>a[0]-b[0])
}
const passes=catalog.filter(s=>s.kind==='pass')
function assist(s){
  let success=0, lost=0, other=0
  for(let n=0;n<300;n++){
    const z=[0,-4,4][n%3]
    const {m,p}=fixture(s,n,-17,z)
    const id=p.id===0?1:0,receiver=m.players[id]
    const mateX=s.id==='clear'||s.id==='bowl'?2:s.id==='arc'?-4:-8
    if(s.id==='heel'){
      p.x=-1;m.ball.x=-.39
    }
    const mateZ=s.id==='arc'||s.id==='switch'?Math.sign(-z||1)*7:z+1
    Object.assign(receiver,{x:mateX,z:mateZ,think:0})
    m.trainingSpeed[id]=1
    for(const q of m.players){
      if(q.team===0&&q!==p&&q!==receiver){
        Object.assign(q,{x:s.id==='heel'?4:-19,z:-9+q.id*2.5})
      }
    }
    const near=m.players[3]
    Object.assign(near,{x:mateX,z:mateZ+(2*(n*.61803398875%1)-1)*5,fx:-1,fz:0})
    for(const q of m.players)if(q.team===1&&q!==near)Object.assign(q,{x:14,z:5})
    if(s.id==='skid')for(const q of m.players)if(q.team===0&&q!==p&&q!==receiver)Object.assign(m.players[q.id===2?4:7],{x:q.x+.86,z:q.z})
    if(s.id==='heel')p.fx=1
    if(s.id==='thread')Object.assign(m.players[4],{x:p.x+2,z:p.z,fx:-1,fz:0})
    m.specialPass(p,id)
    const expected=s.id==='wall'?p.id:m.receiver
    for(let i=0;i<375&&m.owner===-1&&m.phase==='play'&&!m.restartKind;i++)m.update(1/120)
    if(m.owner===expected)success++
    else if(m.owner<0||m.players[m.owner].team)lost++
    else other++
  }
  return [s.id,success,lost,other]
}
const carriers=catalog.filter(s=>s.kind==='dribble')
function dribble(s){
  let success=0
  for(let n=0;n<300;n++){
    const z=[0,-4,4][n%3],x=s.kind==='keeper'?-17:-5
    const {m,p}=fixture(s,n,x,z)
    const q=m.players[3]
    Object.assign(q,{x:x+[2,1.2,-1.6][n%3],z:z+5*((n*.61803398875)%1-.5),fx:n%3===2?1:-1,fz:0,think:1})
    m.trainingSpeed[q.id]=1
    m.age=.5
    m.update(1/120,{...keys,x:1,shoot:true,boost:true})
    if(m.boostPlayer!==p.id)throw Error(s.id)
    for(let i=0;i<82&&m.owner===p.id;i++){
      if(i===n%60&&n%2===1&&Math.hypot(q.x-m.ball.x,q.z-m.ball.z)<1.75)m.tackle(q)
      m.update(1/120,{...keys,x:1})
    }
    if(m.owner===p.id&&!m.restartKind)success++
  }
  return [s.id,success]
}
function saves(s,activate){
  let stops=0
  for(let n=0;n<300;n++){
    const target=2.65*(2*(n*.61803398875%1)-1), z=[0,-1.8,1.8][n%3]
    const {m,p}=fixture(s,n,-20.08,0),q=m.players[3]
    m.roaming=false
    m.active=0
    m.owner=3
    Object.assign(q,{x:-13,z,fx:-1})
    Object.assign(m.ball,{x:-13.6,y:.18,z})
    if(activate&&s.condition==='line')m.startMove(p)
    m.launch(q,-21,target,15+n%9,2.5+n%4,-1)
    if(activate&&s.condition==='rush')m.startMove(p)
    for(let i=0;i<120&&m.phase==='play'&&!m.restartKind&&m.owner===-1;i++){
      m.update(1/120)
      if(m.events.includes('save')){stops++;break}
      if(m.events.includes('post'))break
    }
  }
  return stops
}
const guards=catalog.filter(s=>s.role==='Gardien')
function campaign(withAll){
  try{return withAll()}finally{setSquads(0,1)}
}

test('17 • 44 spéciales, une par personne, indépendantes du camp',()=>campaign(()=>{
  assert.equal(catalog.length,44)
  for(const k of ['id','player','name','sound','pose','note']){
    assert.equal(new Set(catalog.map(s=>JSON.stringify(s[k]))).size,44,k)
  }
  for(const s of catalog){
    const id=index(s)
    const g=new Match()
    assert.equal(s.player,squads[s.team].players[id===6?3:id].name)
    assert.equal(g.techniques[id],s)
    setSquads(s.team?0:1,s.team)
    assert.equal(new Match().techniques[id===6?7:id+3],s)
    assert.equal(g.techniques[id],s,'le brouillon ne modifie pas un match en cours')
  }
}))

test('Les 64 joueurs retrouvent leur spéciale des deux côtés, y compris face au club qui partage leur geste',()=>campaign(()=>{
  const players=new Set()
  for(const team of squads){
    const base=techniqueClub(team.id)
    const opponent=team.id===base?(base+1)%techniqueSquads.length:base
    for(const side of [0,1]){
      setSquads(...(side?[opponent,team.id]:[team.id,opponent]))
      const match=new Match()
      for(const [slot,id] of (side?[3,4,5,7]:[0,1,2,6]).entries()){
        const s=match.techniques[id],name=team.players[slot].name
        const model=catalog.find(move=>move.player===techniqueSquads[base].players[slot].name)
        assert.equal(s.player,name)
        assert.equal(s.role,team.players[slot].role)
        assert.equal(s.club,team.id)
        assert.equal(s.team,base)
        assert.equal(s.id,model.id)
        assert.deepEqual(axes(s),axes(model))
        assert.deepEqual(s.pose,model.pose)
        assert.deepEqual(s.note,model.note)
        players.add(s.player)
      }
    }
  }
  assert.equal(players.size,64)
}))

test('18 • trois axes au moins, dont un axe de jeu, pour les 946 paires',()=>{
  let count=0
  for(const [i,a] of catalog.entries())for(const b of catalog.slice(i+1)){
    const v=axes(b), diff=axes(a).map((x,j)=>x!==v[j])
    assert.ok(diff.filter(Boolean).length>=3&&diff.slice(0,3).some(Boolean),a.id+' et '+b.id)
    const params=s=>[s.kind,s.speed,s.bend,s.lift,s.duration,s.charge,s.condition]
    assert.ok(JSON.stringify(params(a))!==JSON.stringify(params(b))||a.trigger!==b.trigger)
    count++
  }
  assert.equal(count,946)
})

test('19 • trajectoires à 50 ms, même point de départ et même commande de visée',()=>campaign(()=>{
  const distances=pairs()
  assert.equal(distances.length,105)
  console.log('Paires de tirs',distances.length,'minimum',distances[0])
  for(const [d,a,b] of distances)assert.ok(d>.5,a+' / '+b+' = '+d)
}))

function checkRates(rows){
  const mean=rows.reduce((n,r)=>n+r[1],0)/rows.length
  const gap=Math.max(...rows.map(r=>Math.abs(r[1]-mean)))
  console.log('Succès sur 300',Object.fromEntries(rows.map(r=>r.slice(0,2))),'moyenne',mean/3,'écart',gap/3)
  for(const [id,n] of rows)assert.ok(Math.abs(n-mean)<36,id+' '+n+' / '+mean)
}

test('20 • 300 tirs par geste contre le gardien normal depuis trois positions',()=>campaign(()=>{
  checkRates(shots.map(balance))
}))
test('20 • 300 passes par geste, réception du partenaire ou du retour du une-deux',()=>campaign(()=>{
  checkRates(passes.map(assist))
}))
test('20 • 300 duels par dribble, conserver la balle face à un défenseur',()=>campaign(()=>{
  checkRates(carriers.map(dribble))
}))
test('20 • mêmes tirs ouverts avec et sans spéciale de gardien',()=>campaign(()=>{
  for(const s of guards.filter(s=>s.condition)){
    const base=saves(s,false),active=saves(s,true)
    console.log('Parades sur 300',s.id,base,active)
    assert.ok(Math.abs(base-active)<=45,s.id)
  }
}))
test('21 • six trajectoires du commit 8617ee8, du départ à 600 ms',()=>campaign(()=>{
  setSquads(0,1)
  const ref=JSON.parse(readFileSync(new URL('./fixtures/specials-060.json',import.meta.url),'utf8'))
  assert.equal(ref.points.length,6)
  let peak=0
  for(const [id,frames] of ref.points.entries()){
    const {match:m,release}=Match.showcase(id)
    release()
    for(const [x,y,z] of frames){
      peak=Math.max(peak,Math.hypot(m.ball.x-x,m.ball.y-y,m.ball.z-z))
      for(let t=0;t<6;t++)m.update(1/120)
    }
  }
  console.log('Écart maximal en mètres',peak)
  assert.ok(peak<.05)
}))

test('22 • aucune spéciale au tirage ou pendant une tentative, même avec la charge forcée',()=>campaign(()=>{
  for(const s of catalog){
    index(s)
    const m=new Match({rule:'timed',control:'team',difficulty:1,seed:93,duo:'versus'})
    assert.ok(m.startShootoutForTesting())
    for(let j=0;j<7*120&&m.shootout;j++){
      assert.equal(m.canBoost||m.secondBoost,false)
      assert.equal(m.chargeTarget(),-1)
      assert.equal(m.chargeTarget(true),-1)
      const attempt={...keys,shoot:true,boost:true}
      m.update(1/120,attempt,attempt)
      assert.ok(!m.events.includes('boost'))
    }
  }
}))

test('Tonnerre au troisième but • le sillage s’arrête, seul Petit Goal se termine',()=>campaign(()=>{
  setSquads(0,1)
  for(const rule of ['timed','mini']){
    const m=new Match({rule,control:'team',difficulty:1,seed:7})
    m.score[0]=2
    const x=m.pitch.halfLength-8
    Object.assign(m.players[0],{x,z:0})
    Object.assign(m.ball,{x:x+.6,z:0})
    for(const p of m.players)if(p.team===1)Object.assign(p,{x:p.id,z:p.id%2?-6:6,think:4})
    m.update(1/120,{...keys,shoot:true,boost:true})
    assert.deepEqual(m.events,['kick','boost'])
    assert.ok(rays(m,false))
    for(let i=0;i<120&&m.phase==='play';i++)m.update(1/120)
    assert.equal(m.phase,'goal')
    assert.deepEqual(m.score,[3,0])
    assert.equal(m.report.data.moments[0].special,true)
    assert.equal(rays(m,false),false)
    for(let i=0;i<CELEBRATION*120;i++)m.update(1/120)
    assert.equal(m.phase,rule==='mini'?'end':'play')
    assert.equal(m.shootout,false)
  }
}))

test('Galerie • chaque profil déclenche une démonstration finie et sans coordonnées invalides',()=>campaign(()=>{
  for(const s of catalog){
    const i=index(s)
    const {match:m,release}=Match.showcase(i)
    release()
    assert.equal(m.boostPlayer,i,s.name)
    for(let j=0;j<240;j++){
      m.update(1/120)
      assert.ok(Object.values(m.ball).every(Number.isFinite),s.name)
    }
  }
}))

test('Commande • charge courte du pointu et recharge collective',()=>campaign(()=>{
  const s=catalog.find(t=>t.id==='toe')
  const {m}=fixture(s,1,12,0),charge=new Charge()
  for(let j=0;j<30;j++){
    const action=charge.apply(m,{...keys,shoot:j===0,shootHeld:true},1/120)
    assert.equal(action.shoot,j===29)
    m.update(1/120,action)
  }
  assert.equal(m.boostCooldown,12)
}))

test('Commandes • armement de la parade depuis le défenseur de champ',()=>campaign(()=>{
  for(const s of guards.filter(s=>s.condition)){
    const {m}=fixture(s,1,-20,0)
    m.active=0;m.owner=3;m.roaming=false
    Object.assign(m.players[3],{x:-16.5,z:0,fx:-1,fz:0,think:2})
    Object.assign(m.ball,{x:-17.1,z:0})
    assert.equal(m.chargeTarget(),2)
    m.update(1/120,{...keys,shoot:true,boost:true})
    assert.equal(m.moves[0]?.actor,2)
    assert.equal(m.boostCooldown,12)
  }
}))

test('Relances • Sprint avec une prise active les deux combinaisons sans échange de gardiens',()=>campaign(()=>{
  for(const [team,key] of [[0,'skid'],[1,'clear']]){
    setSquads(team,team?0:1)
    const m=new Match({difficulty:1,rule:'timed',control:'team',seed:14}),power=new Charge()
    m.placeForTraining(2,-19,0,true)
    for(let i=0;i<70;i++){
      const command=power.apply(m,{...keys,shoot:i===0,shootHeld:true,sprint:true},1/120)
      m.update(1/120,command)
    }
    assert.equal(m.lastKicker,2)
    assert.equal(m.boostPlayer,6)
    assert.equal(m.techniques[m.boostPlayer].id,key)
    assert.equal(m.boostCooldown,12)
    assert.ok(m.receiver>=0)
    if(team)assert.ok(m.ball.vy>3)
    else assert.ok(m.ball.y<.4&&m.ball.vx>0)
  }
}))

test('Reprises • le geste aérien et la demi-volée demandent chacun leur fenêtre de contact',()=>campaign(()=>{
  for(const s of shots.filter(s=>s.condition)){
    const {m,p}=fixture(s,37,14,0)
    m.update(1/120,{...keys,shoot:true,boost:true})
    assert.equal(m.boosted,false)
    assert.equal(m.boostCooldown,0)
    m.placeForTraining(p.id,14,0)
    const sender=m.players[p.id===0?1:0]
    m.owner=-1;m.receiver=p.id;m.lastKick=sender.id;m.receiverTime=2
    m.active=p.id
    Object.assign(m.ball,{x:p.x-1.1,y:s.id==='bike'?1.66:.29,z:0,vx:8,vy:-2,vz:0})
    const events=[]
    for(let i=0;i<30;i++){
      m.update(1/120,{...keys,shoot:i===0,boost:i===0})
      events.push(...m.events)
    }
    assert.equal(m.boostPlayer,p.id)
    assert.equal(events.filter(k=>k==='boost').length,1)
  }
}))

test('Réception du second poste • charge, signal audio et phase visuelle du crochet',()=>campaign(()=>{
  const trick=carriers.find(s=>s.id==='turn')
  setSquads(0,trick.team)
  const m=new Match({rule:'timed',seed:14,difficulty:1,control:'team',duo:'versus'})
  m.owner=m.secondActive=7
  Object.assign(m.players[0],{x:-11,z:6})
  Object.assign(m.players[7],{x:0,z:0})
  Object.assign(m.ball,{x:-.61,z:0})
  const power=new Charge(),beeps=[],ping=(...args)=>beeps.push(args)
  for(let i=0;i<70;i++){
    const command=power.apply(m,{...keys,shoot:i===0,shootHeld:true},1/120,true)
    if(i===35)assert.ok(chargeAt(m,7,0)>.45)
    m.update(1/120,keys,command)
    cueSpecial(m,0,ping,ping)
    if(i===40)assert.ok(beeps.length)
  }
  assert.equal(m.boostPlayer,7)
  assert.equal(beeps.length,trick.note[3]*2)
  for(let i=0;i<24;i++)m.update(1/120)
  const view=new Match(m.options)
  decodePacket(view,framePacket(m,1,0,0))
  assert.ok(progress(view,7)>0)
  assert.ok(Math.abs(progress(m,7)-progress(view,7))<.08)
}))

test('Projection • sillage 3D borné et désactivable, sans effet sur le match',()=>campaign(()=>{
  // Le tracé de segments a rejoint le système d'effets (src/vfx) : rays ne
  // garde que la condition de vol. Le dessin, ses plafonds et le
  // resserrement du champ sont vérifiés dans tests/vfx-speciales.test.mjs.
  const data=shots.find(t=>t.id==='thunder')
  const m=fire(data,0,14,0,.5)
  const before=JSON.stringify(m)
  assert.equal(rays(m,true),false)
  assert.equal(rays(m,false),true)
  assert.equal(JSON.stringify(m),before)
  const engine=createEngine(createQuality('high',{mobile:false,cores:8,memory:16}))
  engine.step(m,1/60,{quiet:true})
  assert.equal(engine.pool.count,0)
  assert.equal(engine.feel.offset(true).fov,1)
  let narrow=1,peak=0
  for(let i=0;i<24;i++){
    engine.step(m,1/60,{})
    narrow=Math.min(narrow,engine.feel.offset(true).fov)
    peak=Math.max(peak,engine.pool.count)
    for(let j=0;j<engine.pool.count*STRIDE;j++)assert.ok(Number.isFinite(engine.pool.data[j]))
    if(i%2)m.update(1/120)
  }
  assert.ok(peak>0&&peak<=BUDGETS.high.particles)
  assert.ok(narrow<1&&narrow>.97)
  assert.equal(engine.ribbons.list.filter(r=>r.key>=0).length,1)
  m.shootout=true
  assert.equal(rays(m,false),false)
}))

test('Actions de champ • feinte de sortie et la portée de la glissade',()=>campaign(()=>{
  for(const s of catalog.filter(t=>['fake','slide'].includes(t.id))){
    const {m,p}=fixture(s,1,-17,0)
    if(s.id==='slide'){
      m.owner=3
      Object.assign(m.players[3],{x:-14,z:0,fx:-1,fz:0,think:2})
      Object.assign(m.ball,{x:-14.61,z:0})
      assert.equal(m.tackleReach(p),1.13)
    }
    assert.equal(m.chargeTarget(),p.id)
    m.update(1/120,{...keys,x:1,shoot:true,boost:true})
    assert.equal(m.moves[0]?.kind,s.id)
    if(s.id==='slide'){
      assert.ok(p.slide>0)
      assert.equal(m.tackleReach(p),1.13*1.4)
    }else{
      for(let t=0;t<35;t++)m.update(1/120,{...keys,x:1})
      assert.equal(m.owner,p.id)
      assert.ok(p.x>-16.7 && p.x<=-m.boxX)
    }
  }
}))
