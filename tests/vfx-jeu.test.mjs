// Famille « jeu » des effets : hiérarchie mesurée des paliers 0, 1, 2 et 4,
// sols des stades, mises en scène des onze clubs, contacts distincts,
// identité hôte/invité, plafonds, allocation et durée des effets.
// La famille est pilotée seule, comme le fait moteur.ts, pour que ses
// mesures ne dépendent pas des autres familles.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createEngine } from '../src/vfx/moteur.ts'
import { createQuality,BUDGETS } from '../src/vfx/quality.ts'
import { familles,nomsDesEffets,cues } from '../src/vfx/catalogue.ts'
import { kindIndex } from '../src/vfx/moments.ts'
import { SHAKE,STOP } from '../src/vfx/feel.ts'
import { F,STRIDE,GLOW } from '../src/vfx/pool.ts'
import { FILET,ETOILE,ECLAT,ANNEAU_FIN,GOUTTE } from '../src/vfx/formes.ts'
import { STADIUMS,puddles } from '../src/stadiums.ts'
import { plays } from '../src/combos.ts'
import { skills } from '../src/gestes.ts'
import { Match } from '../src/match.ts'
import { squads,techniqueSquads,techniqueClub,setSquads } from '../src/squads.ts'
import { teintes } from '../src/vfx/familles/jeu-teintes.ts'
import { clubOf } from '../src/vfx/familles/buts-regles.ts'
import { MOTIF } from '../src/vfx/familles/buts-formes.ts'
import { nomDuSol,SEMELLE } from '../src/vfx/familles/jeu-sol.ts'
import { RUBANS,MOTIFS,CLUBS } from '../src/vfx/familles/jeu-combos.ts'
import { IMPACT,GESTES } from '../src/vfx/familles/jeu-contacts.ts'
import { appuis } from '../src/vfx/familles/jeu-appuis.ts'

const desk={mobile:false,cores:8,memory:16},phone={mobile:true,cores:4,memory:3}
const jeu=familles().find(f=>f.name==='jeu')

// Match réduit à ce que la famille et les moments lisent.
function faux(stadium='douala'){
  const players=Array.from({length:8},(_,id)=>({id,team:id<3||id===6?0:1,x:-6+id*2.5,z:id%2?4:-4,vx:0,vz:0,fx:1,fz:0,kick:0,lunge:0,slide:0,
    stumble:0,tackleFoot:0,press:0,recovery:0}))
  return {events:[],ball:{x:0,y:.18,z:0,vx:0,vy:0,vz:0},players,lastKicker:0,boosted:false,boostPlayer:-1,shootout:false,penaltyActive:false,
    crossbar:2.6,keeper:-1,owner:-1,receiver:-1,trick:null,comboResult:null,rush:null,link:null,goalPlayer:0,phase:'play',playTick:0,
    stadium:{id:stadium},pitch:{halfLength:21,halfWidth:12,radius:.18},retrieval:null,restartKind:null,restartPlayer:-1,throwAim:-1,throwWindup:0}
}
// Un banc : la famille seule, sur le contexte du moteur.
function banc(level='high',device=desk){
  const quality=createQuality(level,device),engine=createEngine(quality)
  const {ctx,pool,ribbons,feel,moments,rng}=engine
  jeu.reset()
  return {engine,pool,ribbons,feel,ctx,
    pas(m,dt=1/60){
      pool.setLimit(quality.budget.particles);ribbons.setLimit(quality.budget.ribbons,quality.budget.points)
      feel.update(dt)
      ctx.budget=quality.budget;ctx.m=m;ctx.dt=dt;ctx.time+=dt;ctx.goal=m.phase==='goal'?1:0
      const n=moments.read(m,dt)
      for(let i=0;i<n;i++){
        const o=moments.list[i]
        rng.seed(kindIndex(o.kind)+1,o.serial+1,o.actor+2)
        jeu.on(ctx,o)
      }
      jeu.frame(ctx)
      pool.update(dt);ribbons.update(dt)
      m.events.length=0;m.playTick+=2
      return n
    }}
}
const vivantes=pool=>Array.from({length:pool.count},(_,i)=>{
  const o=i*STRIDE,f=pool.data
  return {cell:f[o+F.CELL],size:Math.max(f[o+F.S0],f[o+F.S1])*Math.max(1,Math.abs(f[o+F.LONG])),reste:f[o+F.LIFE]-f[o+F.AGE],
    life:f[o+F.LIFE],rot:f[o+F.ROT],vx:f[o+F.VX],blend:f[o+F.BLEND],r:f[o+F.R],g:f[o+F.G],b:f[o+F.B],x:f[o+F.X],z:f[o+F.Z]}
})
const rubans=b=>b.ribbons.list.filter(r=>r.key>=0)
// Le premier ballon joué d'un match porte l'onde d'engagement : on la consomme avant de mesurer.
function pret(stadium){
  const b=banc(),m=faux(stadium)
  m.events.push('pass');m.players[0].kick=.3;m.ball.vx=6
  b.pas(m)
  m.players[0].kick=0;m.ball.vx=0
  for(let i=0;i<70;i++)b.pas(m)
  assert.equal(b.pool.count,0)
  return {b,m}
}
function frappe(m,vitesse,evenements){
  m.owner=-1;m.players[0].kick=.3;m.players[0].x=m.ball.x-.3;m.players[0].z=m.ball.z
  m.ball.vx=vitesse;m.lastKicker=0
  m.events.push(...evenements)
}
// Formes, taille et durée d'un moment, mesurées à l'image où il survient.
function mesure(b,m){
  b.pas(m)
  const p=vivantes(b.pool)
  return {formes:p.length,taille:Math.max(...p.map(q=>q.size)),duree:Math.max(...p.map(q=>q.reste))+1/60,cells:new Set(p.map(q=>q.cell)),p}
}
const scenes={
  passe(){const {b,m}=pret();m.receiver=1;frappe(m,10,['pass']);return {b,m,...mesure(b,m)}},
  puissante(){const {b,m}=pret();frappe(m,21,['kick']);return {b,m,...mesure(b,m)}},
  petit(){
    const {b,m}=pret()
    m.link={kind:'direct',source:1,target:0,since:0,queued:true,returning:false,length:6};m.receiver=0
    b.pas(m);m.link=null;m.receiver=-1;m.comboResult='direct'
    frappe(m,21.8,['kick','combo'])
    return {b,m,...mesure(b,m)}
  },
  equipe(club=0){
    const {b,m}=pret()
    m.rush={team:0,club,source:0,relay:1,finisher:6,stage:0,since:m.playTick};m.receiver=1;m.comboResult=null
    frappe(m,plays[club].first,['rush','pass'])
    return {b,m,...mesure(b,m)}
  }
}

test('la hiérarchie est fermée : passe < frappe puissante < petit combo < combo d’équipe',()=>{
  const passe=scenes.passe(),puissante=scenes.puissante(),petit=scenes.petit(),equipe=scenes.equipe()
  const rangs=[passe,puissante,petit,equipe]
  if(process.env.PG_JEU_MESURES)for(const r of rangs)console.log('palier',r.formes,'formes',r.taille.toFixed(2),'m',r.duree.toFixed(2),'s')
  for(const cle of ['formes','taille','duree'])for(let i=1;i<rangs.length;i++)
    assert.ok(rangs[i][cle]>rangs[i-1][cle],cle+' : '+rangs.map(r=>r[cle].toFixed(2)).join(' < '))
  // Tailles et durées des paliers de la Direction.
  assert.ok(passe.taille<=.6&&puissante.taille<=1.8+1e-6&&petit.taille<=2+1e-6&&equipe.taille<=3+1e-6)
  assert.ok(passe.duree<=.4&&puissante.duree<=.4&&petit.duree<=.6)
  // Marqueurs réservés : pas d'étoile sous le palier 1, pas de motif de club sous le palier 4.
  for(const c of [IMPACT,ETOILE,ECLAT])assert.ok(!passe.cells.has(c),'une passe ne porte pas d’étoile d’impact')
  assert.ok(puissante.cells.has(IMPACT))
  assert.equal(rubans(passe.b).length,0)
  assert.equal(rubans(equipe.b).length,1)
  // Aucun additif dans la famille.
  for(const r of rangs)assert.ok(r.p.every(q=>q.blend!==GLOW))
})

test('une frappe puissante n’ouvre qu’un sillage court et sans motif',()=>{
  for(const vitesse of [17.6,21,26]){
    const {b,m}=pret()
    frappe(m,vitesse,['kick'])
    let longueur=0,images=0
    for(let i=0;i<40;i++){
      m.ball.x+=m.ball.vx/60
      b.pas(m)
      m.players[0].kick=0
      const r=rubans(b)
      assert.ok(r.length<=1)
      for(const s of r){
        images++
        assert.equal(s.cell,FILET,'motif de ruban interdit sous le palier 3')
        assert.equal(s.wave,0);assert.equal(s.lift,0)
        const p=s.p,n=s.n
        longueur=Math.max(longueur,Math.hypot(p[(n-1)*4]-p[0],p[(n-1)*4+2]-p[2]))
      }
    }
    assert.ok(images>0,'le sillage existe')
    assert.ok(images/60<=.3,'sillage éteint en '+(images/60).toFixed(2)+' s')
    assert.ok(longueur<=1.5+vitesse/60+1e-6,'longueur '+longueur.toFixed(2)+' m à '+vitesse+' m/s')
    assert.equal(rubans(b).length,0)
  }
  // Une frappe douce n'en ouvre pas.
  const {b,m}=pret()
  frappe(m,12,['kick']);b.pas(m)
  assert.equal(rubans(b).length,0)
})

test('Les clubs qui partagent une attaque utilisent chacun leur palette pour le ruban et le but',t=>{
  t.after(()=>setSquads(0,1))
  for(const {id} of squads.slice(techniqueSquads.length)){
    const style=techniqueClub(id)
    setSquads(id,style)
    const {b,m}=pret()
    m.techniques=new Match().techniques
    assert.equal(clubOf(m,0),id)
    assert.equal(clubOf(m,1),style)
    m.rush={team:0,club:style,source:0,relay:1,finisher:6,stage:0,since:m.playTick}
    frappe(m,plays[style].first,['rush','pass'])
    const {cells}=mesure(b,m)
    assert.ok(cells.has(MOTIF+style))
    const [r]=rubans(b)
    assert.equal(r.cell,RUBANS[style])
    assert.deepEqual([r.r,r.g,r.b],Array.from(teintes.slice(id*6,id*6+3)))
    assert.ok(vivantes(b.pool).every(q=>[q.r,q.g,q.b].every(Number.isFinite)))
  }
})

test('Chaque attaque a son ruban, son motif et sa ronde, sans compter la couleur',()=>{
  assert.equal(CLUBS,plays.length)
  const signatures=new Set(),couleurs=new Set()
  for(let club=0;club<plays.length;club++){
    const {b,m,cells,formes,taille}=scenes.equipe(club)
    assert.ok(cells.has(MOTIFS[club]),plays[club].name+' sème son motif')
    assert.ok(formes>=10&&taille<=3+1e-6)
    let ronde=0
    for(let i=0;i<12;i++){
      m.ball.x+=m.ball.vx/60;b.pas(m)
      ronde=Math.max(ronde,vivantes(b.pool).filter(q=>q.cell===MOTIFS[club]&&q.life<.05).length)
    }
    const [r]=rubans(b)
    assert.ok(r,'ruban ouvert pour '+plays[club].name)
    assert.equal(r.cell,RUBANS[club])
    signatures.add([r.cell,r.width,r.wave,r.lift,MOTIFS[club],ronde].join('/'))
    couleurs.add([r.r,r.g,r.b].map(v=>v.toFixed(2)).join('/'))
    // Le ruban ne dépasse jamais trois mètres.
    const p=r.p
    assert.ok(Math.hypot(p[(r.n-1)*4]-p[0],p[(r.n-1)*4+2]-p[2])<=3.4)
    // Fin du combo : le ruban se libère et tout s'éteint.
    m.rush=null
    for(let i=0;i<60;i++)b.pas(m)
    assert.equal(rubans(b).length,0);assert.equal(b.pool.count,0)
  }
  assert.equal(signatures.size,plays.length,[...signatures].join('  '))
  assert.equal(new Set(RUBANS.map((c,i)=>c+'/'+[...signatures][i].split('/').slice(1,4))).size,plays.length,'onze rubans distincts')
})

test('le relais et la frappe finale du combo d’équipe se lisent chez l’hôte comme chez l’invité',()=>{
  for(const invite of [false,true]){
    const {b,m}=scenes.equipe(8)
    for(let i=0;i<10;i++)b.pas(m)
    const avant=b.pool.count
    m.rush={...m.rush,stage:1}
    b.pas(m)
    assert.ok(b.pool.count>avant+3,'relais marqué')
    for(let i=0;i<10;i++)b.pas(m)
    m.rush={...m.rush,stage:2}
    // L'invité ne reçoit ni le dernier tireur ni `comboResult`.
    m.comboResult=invite?null:'team';m.lastKicker=invite?-1:6
    m.players[6].kick=.3;m.players[6].x=m.ball.x-.3;m.players[6].z=m.ball.z;m.ball.vx=14.5
    m.events.push('kick','combo')
    const {taille,cells}=mesure(b,m)
    assert.ok(taille>2.5&&taille<=3+1e-6,'grand anneau de la frappe finale : '+taille)
    assert.ok(cells.has(MOTIFS[8]))
  }
})

test('Douala • chaque flaque réagit au pied posé et au tacle, même à petite vitesse',()=>{
  const {b,m}=pret('douala')
  try{
    appuis.rig=true
    for(const [x,z] of puddles){
      // Le buste est sur la terre et la chaussure touche précisément l’eau.
      m.players[0].vx=2
      appuis.x[0]=x;appuis.z[0]=z;appuis.frais[0]=1
      b.pas(m)
      const wet=vivantes(b.pool)
      assert.ok(wet.some(d=>d.cell===ANNEAU_FIN&&Math.hypot(d.x-x,d.z-z)<.01))
      assert.ok(wet.some(d=>d.cell===GOUTTE))
      for(let i=0;i<40;i++)b.pas(m)
      assert.equal(b.pool.count,0)
    }
    const [x,z]=puddles[0]
    Object.assign(m.players[0],{x,z,slide:.3,vx:5})
    b.pas(m)
    assert.ok(vivantes(b.pool).some(d=>d.cell===ANNEAU_FIN))
  }finally{appuis.rig=false;appuis.frais.fill(0)}
})

test('Douala • le ballon au ras de l’eau crée un sillage espacé qui cesse à l’arrêt',()=>{
  for(const id of ['douala','biyem','chezln']){
    const {b,m}=pret(id),[x,z]=puddles[0]
    Object.assign(m.ball,{x,z,y:m.pitch.radius+.01,vx:5})
    b.pas(m)
    assert.equal(b.pool.count,0)
    m.ball.y=.18
    b.pas(m)
    const count=b.pool.count
    if(id!=='douala'){assert.equal(count,0);continue}
    assert.ok(count>1)
    m.ball.x+=.14;b.pas(m)
    assert.equal(b.pool.count,count)
    m.ball.x+=.62;b.pas(m)
    assert.ok(b.pool.count>count)
    m.ball.vx=0
    for(let i=0;i<60;i++)b.pas(m)
    assert.equal(b.pool.count,0)
  }
})

test('chaque stade a son sol',()=>{
  const signatures=new Set(),noms=new Set()
  for(const s of STADIUMS){
    const {b,m}=pret(s.id)
    const p=m.players[0]
    p.vx=6;p.slide=.3
    const vus=new Set()
    for(let i=0;i<40;i++){
      p.x+=p.vx/60;b.pas(m)
      for(const q of vivantes(b.pool))vus.add(q.cell+':'+[q.r,q.g,q.b].map(v=>v.toFixed(2)).join(','))
    }
    assert.ok(vus.size>=2,s.id+' : au moins deux matières ou teintes')
    assert.ok(vivantes(b.pool).every(q=>q.size<=.6+1e-6),'palier 0 : formes de 0,6 m au plus')
    signatures.add([...vus].sort().join(' '))
    assert.ok(nomDuSol(s.id),'sol nommé pour '+s.id)
    noms.add(nomDuSol(s.id))
  }
  assert.equal(signatures.size,STADIUMS.length)
  assert.equal(noms.size,STADIUMS.length)
})

test('la course marque le sol selon sa dureté, et le sable de Kribi garde les traces',()=>{
  const course=(stade,vitesse)=>{
    const {b,m}=pret(stade)
    let formes=0,traces=0
    for(let i=0;i<180;i++){
      for(const p of m.players){p.vx=vitesse;p.x+=vitesse/60}
      const avant=b.pool.count
      b.pas(m)
      // La première seconde est un départ arrêté : un coup de rein marque tous les sols.
      if(i>=60)formes+=Math.max(0,b.pool.count-avant)
      traces=Math.max(traces,vivantes(b.pool).filter(q=>q.cell===SEMELLE).length)
    }
    return {formes,traces,b}
  }
  assert.ok(course('buenos',4.5).formes>0,'la terre sèche se lève en courant')
  assert.equal(course('paris',4.5).formes,0,'le bitume ne lève rien sous une simple course')
  assert.ok(course('paris',6.5).formes>0,'un sprint sur le bitume fait sauter des gravillons')
  assert.equal(course('douala',2).formes,0,'rien en marchant')
  const kribi=course('kribi',3)
  assert.ok(kribi.traces>=8,'traces dans le sable : '+kribi.traces)
  assert.equal(course('douala',3).traces,0)
  // Les traces durent trois secondes au plus, en priorité d'ambiance.
  const m=faux('kribi')
  for(let i=0;i<190;i++)kribi.b.pas(m)
  assert.equal(kribi.b.pool.count,0)
})

// Tacle debout, tacle glissé, interception, duel, arrêt : cinq signatures.
const contacts={
  tacle(m){m.owner=0;m.players[0].lunge=.1;m.players[0].tackleFoot=1},
  glisse(m){m.owner=-1;m.players[0].slide=.2;m.players[0].vx=5;m.ball.vx=6},
  duel(m){m.owner=0},
  interception(m){m.owner=0},
  arret(m){m.owner=-1;m.ball.x=19.5;m.ball.y=1;m.players[5].x=20;m.players[5].z=0}
}
function contact(nom,invite=false){
  const {b,m}=pret()
  m.players[0].x=0;m.players[0].z=0;m.players[3].x=.8;m.players[3].z=0
  if(nom==='interception'){
    m.players[3].kick=.3;m.players[3].x=-4;m.ball.x=-3.8;m.ball.vx=10;m.lastKicker=invite?-1:3;m.receiver=4
    m.events.push('pass');b.pas(m);m.players[3].kick=0
    for(let i=0;i<20;i++){m.ball.x+=10/60;b.pas(m)}
    for(let i=0;i<30;i++)b.pas(m)
    m.ball.x=.2
  }else if(nom!=='arret'){m.owner=3;b.pas(m)}
  contacts[nom](m)
  if(invite)m.lastKicker=-1
  m.events.push(nom==='arret'?'save':'tackle')
  const avant=b.pool.count
  return {b,m,avant,...mesure(b,m)}
}
test('tacle, tacle glissé, interception, duel et arrêt donnent des effets différents',()=>{
  const signatures=new Map()
  for(const nom of Object.keys(contacts)){
    const {p,b,avant}=contact(nom)
    const compte={}
    for(const q of p)compte[q.cell]=(compte[q.cell]||0)+1
    signatures.set(nom,JSON.stringify(Object.entries(compte).sort())+' secousse '+(b.feel.trauma>0)+' arrêt '+(b.feel.hold>0))
    assert.ok(p.length-avant>=3&&p.every(q=>q.size<=1.8+1e-6),nom+' : palier 1, 1,8 m au plus')
  }
  assert.equal(new Set(signatures.values()).size,5,[...signatures].join('\n'))
  // Le tacle glissé lance sa gerbe dans le sens de la glissade.
  const {p}=contact('glisse')
  assert.ok(p.filter(q=>q.vx>0).length>p.length*.7)
  // L'arrêt fige l'image sans secouer ; le tacle secoue sans figer.
  assert.ok(contact('arret').b.feel.hold>0&&contact('arret').b.feel.trauma===0)
  assert.ok(contact('tacle').b.feel.trauma>0&&contact('tacle').b.feel.hold===0)
})

test('poteau et transversale : impact blanc cassé, arrêt sur image et secousse légers ; rien en séance',()=>{
  for(const [haut,nom] of [[false,'poteau'],[true,'barre']]){
    const {b,m}=pret()
    m.ball.x=20.8;m.ball.y=haut?2.55:.9;m.ball.z=2.9
    m.events.push('post')
    const {p,taille}=mesure(b,m)
    assert.ok(p.some(q=>q.cell===ECLAT),nom)
    assert.ok(p.every(q=>q.r>.9&&q.g>.9&&q.b>.8),'blanc cassé')
    assert.ok(taille<=1.8+1e-6)
    assert.ok(Math.abs(b.feel.hold-STOP.light)<1e-9&&Math.abs(b.feel.trauma-SHAKE.light)<1e-9,nom+' : arrêt '+b.feel.hold+', secousse '+b.feel.trauma)
  }
  const {b,m}=pret()
  m.penaltyActive=true;m.ball.x=20.8
  m.events.push('post','save','tackle')
  b.pas(m)
  assert.equal(b.pool.count,0,'la séance appartient à la famille « penalties »')
})

test('les cinq gestes ont chacun leur forme, jouée quand le joueur passe son adversaire',()=>{
  assert.equal(new Set(GESTES).size,skills.length)
  skills.forEach((kind,k)=>{
    const {b,m}=pret()
    m.owner=0
    m.trick={actor:0,kind,ticks:0,length:46,hand:k%2?1:-1,angle:.3,won:true,rival:3}
    m.events.push('trick');b.pas(m)
    assert.equal(b.pool.count,0,'rien au départ du geste')
    let depuis=-1
    for(let i=0;i<60;i++){
      m.trick={...m.trick,ticks:Math.min(46,m.trick.ticks+2)}
      if(m.trick.ticks>=46)m.trick=null
      b.pas(m)
      if(depuis<0&&b.pool.count){
        depuis=i
        const p=vivantes(b.pool)
        assert.ok(p.some(q=>q.cell===GESTES[k]),kind)
        assert.ok(p.every(q=>q.size<=1.8+1e-6&&q.reste<=.3+1e-6),'1,8 m et 0,3 s au plus')
        assert.ok(p.every(q=>Math.hypot(q.x-m.players[0].x,q.z-m.players[0].z)<1.3),'près des pieds')
      }
      if(!m.trick)break
    }
    assert.ok(depuis>=6,'le retour attend le milieu du geste')
    // Geste manqué : rien.
    const raté=pret()
    raté.m.trick={actor:0,kind,ticks:30,length:46,hand:1,angle:0,won:false,rival:3}
    raté.m.events.push('trick')
    for(let i=0;i<10;i++)raté.b.pas(raté.m)
    assert.equal(raté.b.pool.count,0)
  })
})

test('repères au sol : anneau du receveur, lien réservé au petit combo, visée de touche',()=>{
  const {b,m}=pret()
  m.receiver=1;m.ball.x=m.players[0].x
  m.link={kind:'direct',source:0,target:1,since:0,queued:false,returning:false,length:5}
  b.pas(m)
  const simple=vivantes(b.pool)
  assert.ok(simple.length>=1&&simple.length<=2,'anneau du receveur seul')
  assert.ok(simple.every(q=>Math.hypot(q.x-m.players[1].x,q.z-m.players[1].z)<.01))
  m.link={...m.link,queued:true}
  b.pas(m)
  const arme=vivantes(b.pool)
  assert.ok(arme.length>simple.length+2,'pointillés du passeur au receveur une fois le combo commandé')
  assert.ok(arme.every(q=>q.size<=1.9))
  // Dessin immédiat : rien ne s'accumule et tout disparaît avec le lien.
  for(let i=0;i<30;i++)b.pas(m)
  assert.ok(b.pool.count<=arme.length+2)
  m.link=null;m.receiver=-1
  b.pas(m);b.pas(m)
  assert.equal(b.pool.count,0)
  // Image figée : aucune forme ajoutée.
  m.link={kind:'return',source:0,target:1,since:0,queued:false,returning:false,length:5};m.receiver=1
  b.pas(m)
  const n=b.pool.count
  assert.ok(n>4,'une-deux : anneau, flèche et lien')
  for(let i=0;i<5;i++)b.pas(m,0)
  assert.equal(b.pool.count,n)
  m.link=null;m.receiver=-1;b.pas(m);b.pas(m)
  m.restartKind='throw';m.restartPlayer=0;m.throwAim=1
  b.pas(m)
  assert.ok(b.pool.count>=3,'visée de touche')
  m.throwWindup=.2;b.pas(m);b.pas(m)
  assert.equal(b.pool.count,0)
})

test('hôte et invité dessinent les mêmes formes à partir des mêmes événements',()=>{
  const script=[['pass'],['kick'],['tackle'],['post'],['save'],['kick','combo'],['out'],['dodge'],['rush','pass'],['end']]
  const run=invite=>{
    const {b,m}=pret(),out=[]
    for(const [i,events] of script.entries()){
      m.phase=events[0]==='end'?'end':'play'
      m.owner=events[0]==='tackle'||events[0]==='dodge'?0:-1
      m.players[0].kick=events.includes('kick')||events.includes('pass')?.3:0
      m.players[0].x=m.ball.x-.3;m.players[0].z=m.ball.z
      m.ball.vx=events.includes('kick')?21:8
      if(events[0]==='post')m.ball.x=20.8
      if(events[0]==='rush')m.rush={team:0,club:4,source:0,relay:1,finisher:6,stage:0,since:77}
      // L'invité n'a ni dernier tireur, ni `comboResult`, et son compteur de pas est en retard.
      m.lastKicker=invite?-1:0;m.comboResult=invite?null:events.includes('combo')?'direct':null
      if(invite)m.playTick-=1
      m.events.push(...events)
      b.pas(m)
      for(const q of vivantes(b.pool))out.push(i,q.cell,+q.size.toFixed(4),+q.life.toFixed(4),+q.rot.toFixed(4),+q.r.toFixed(3))
      m.rush=null
      for(let k=0;k<80;k++)b.pas(m)
      m.ball.x=0
    }
    return out
  }
  const hote=run(false),invite=run(true)
  assert.ok(hote.length>300)
  assert.deepEqual(invite,hote)
})

test('tout effet des paliers 0 à 2 a disparu 0,6 s après son moment',()=>{
  const moments={
    passe:m=>frappe(m,9,['pass']),frappe:m=>frappe(m,22,['kick']),
    poteau:m=>{m.ball.x=20.8;m.events.push('post')},barre:m=>{m.ball.x=20.8;m.ball.y=2.55;m.events.push('post')},
    arret:m=>{m.ball.x=19.5;m.events.push('save')},esquive:m=>{m.owner=0;m.events.push('dodge')},
    sortie:m=>{m.ball.z=12.2;m.events.push('out')},
    petit:m=>{m.comboResult='depth';frappe(m,22.4,['kick','combo'])},
    retour:m=>{m.comboResult='return';m.ball.vx=9;m.events.push('combo')}
  }
  for(const [nom,pose] of Object.entries(moments)){
    const {b,m}=pret()
    pose(m)
    b.pas(m)
    assert.ok(b.pool.count>0,nom+' émet')
    m.players[0].kick=0;m.ball.vx=0
    for(let i=0;i<36;i++)b.pas(m)
    assert.equal(b.pool.count,0,nom+' : '+b.pool.count+' formes encore là après 0,6 s')
    assert.equal(rubans(b).length,0,nom+' : ruban encore ouvert')
  }
  for(const nom of Object.keys(contacts)){
    const {b,m}=contact(nom)
    m.players[0].slide=0;m.players[0].vx=0;m.ball.vx=0
    for(let i=0;i<36;i++)b.pas(m)
    assert.equal(b.pool.count,0,nom)
  }
  // L'onde d'engagement aussi, et le sifflet final s'éteint en moins de deux secondes.
  const b=banc(),m=faux()
  frappe(m,8,['pass']);b.pas(m)
  assert.ok(b.pool.count>=6,'engagement')
  m.players[0].kick=0;m.ball.vx=0
  for(let i=0;i<36;i++)b.pas(m)
  assert.equal(b.pool.count,0)
  m.phase='end';m.events.push('end','kick');b.pas(m)
  const fin=b.pool.count
  assert.ok(fin>=3)
  // Après la fin, le match ne vide plus ses événements : rien ne se rejoue.
  for(let i=0;i<30;i++){m.events.push('end','kick');b.pas(m)}
  assert.ok(b.pool.count<=fin)
  for(let i=0;i<100;i++){m.events.push('end','kick');b.pas(m)}
  assert.equal(b.pool.count,0)
})

test('« Réduire les effets » garde les formes et coupe caméra et temps',()=>{
  const {b,m}=pret()
  b.feel.reduced=true
  frappe(m,22,['kick']);b.pas(m)
  assert.ok(b.pool.count>=5)
  assert.equal(b.feel.trauma,0)
  m.ball.x=20.8;m.events.push('post');b.pas(m)
  assert.equal(b.feel.hold,0)
  b.feel.reduced=false
})

function partie(b,seed,stadium,secondes,suivi){
  const m=new Match({difficulty:1,control:'team',rule:'timed',seed,stadium})
  m.series.intro=false
  const input={x:0,z:0,pass:false,shoot:false,swap:false,sprint:false}
  for(let i=0;i<secondes*60&&m.phase!=='end';i++){
    input.x=i%300<150?1:-1;input.shoot=i%97===0;input.pass=i%53===0;input.sprint=i%7>2
    m.update(1/60,input)
    suivi(m,i)
  }
  return m
}
// Comme `pas`, sans vider les événements : le match s'en charge.
function image(b,m,quality){
  const {ctx,pool,ribbons,feel}=b
  const {moments,rng}=b.engine
  pool.setLimit(quality.particles);ribbons.setLimit(quality.ribbons,quality.points)
  feel.update(1/60)
  ctx.budget=quality;ctx.m=m;ctx.dt=1/60;ctx.time+=1/60;ctx.goal=m.phase==='goal'?1:0
  const n=moments.read(m,1/60)
  for(let i=0;i<n;i++){
    const o=moments.list[i]
    rng.seed(kindIndex(o.kind)+1,o.serial+1,o.actor+2)
    jeu.on(ctx,o)
  }
  jeu.frame(ctx)
  pool.update(1/60);ribbons.update(1/60)
  return n
}

test('la famille tient ses plafonds sur un match entier, dans les deux qualités et sur le sable',()=>{
  for(const [level,device,stadium] of [['high',desk,'kribi'],['low',phone,'kribi'],['high',desk,'buenos'],['high',desk,'douala'],['low',phone,'douala']]){
    const b=banc(level,device),budget=BUDGETS[level]
    let peak=0,rub=0,sons=0
    cues.count=0
    partie(b,11,stadium,180,m=>{
      image(b,m,budget)
      peak=Math.max(peak,b.pool.count);rub=Math.max(rub,rubans(b).length)
      sons=Math.max(sons,cues.count);cues.count=0
    })
    // La famille seule reste sous la moitié de la réserve : les autres familles gardent la leur.
    assert.ok(peak<=budget.particles*.5,level+' '+stadium+' : '+peak+' particules en pointe')
    assert.ok(peak>10,'le match a bien produit des effets')
    if(process.env.PG_JEU_MESURES)console.log('pointe',level,stadium,peak)
    assert.ok(rub<=2,'rubans ouverts ensemble : '+rub)
    assert.equal(b.pool.refused,0)
    assert.ok(sons<=3,'sons demandés dans une image : '+sons)
  }
})

// Mesure d'allocation, lancée dans un processus à part (PG_JEU_ALLOC) :
// les faux matchs des tests ci-dessus ont d'autres formes d'objet que le
// vrai, ce qui rend les lectures polymorphes et fait allouer V8 là où
// le jeu, lui, n'alloue pas. Ici la famille ne voit que de vrais matchs.
function mesureAllocation(){
  const b=banc(),budget=BUDGETS.high
  const heap=()=>process.memoryUsage().heapUsed
  let base=Infinity
  for(let i=0;i<50;i++){const a=heap(),c=heap();base=Math.min(base,c-a)}
  // Mise à chaud. Tant qu'une fonction est interprétée, V8 alloue chaque
  // nombre flottant : les repères rares (lien armé, une-deux, visée de
  // touche, marques du combo d'équipe, glissade) sont joués assez
  // longtemps pour être compilés, comme après quelques minutes de jeu.
  const chaud=new Match({difficulty:1,control:'team',rule:'timed',seed:5,stadium:'kribi'})
  chaud.series.intro=false
  const etats=[
    m=>{m.link={source:0,target:1,kind:'direct',queued:true,since:0,length:6,returning:false};m.receiver=1},
    m=>{m.link={source:0,target:1,kind:'return',queued:false,since:0,length:6,returning:false};m.receiver=1},
    m=>{m.link=null;m.receiver=-1;m.restartKind='throw';m.restartPlayer=0;m.throwAim=1;m.throwWindup=0;m.retrieval=null},
    m=>{m.restartKind=null;m.throwAim=-1;m.rush={team:0,club:3,source:0,relay:1,finisher:6,stage:0,since:4};m.ball.vx=12},
    m=>{m.rush=null;m.ball.vx=0;m.players[0].slide=.3;m.players[0].vx=5},
    m=>{m.players[0].slide=0;for(const p of m.players)p.vx=5}
  ]
  for(const pose of etats){
    pose(chaud)
    for(let i=0;i<4000;i++){
      chaud.ball.x=(i%60)*.2;chaud.owner=-1
      for(const p of chaud.players)p.x=(p.x+p.vx/60)%15
      image(b,chaud,budget);chaud.playTick+=2
    }
  }
  // Même mise à chaud pour l’entrée dans l’eau et le sillage du ballon.
  const pluie=new Match({difficulty:1,control:'team',rule:'timed',seed:5,stadium:'douala'})
  pluie.series.intro=false
  pluie.ball.vx=6
  pluie.players[0].vx=5
  for(let i=0;i<4000;i++){
    pluie.players[0].x=pluie.ball.x=-12+i%60*.1
    pluie.players[0].z=pluie.ball.z=-4.6
    image(b,pluie,budget);pluie.playTick+=2
  }
  const joue=(seed,stadium)=>{
    const grown=[],burst=[]
    partie(b,seed,stadium,120,m=>{
      const before=heap()
      const n=image(b,m,budget)
      grown.push(Math.max(0,heap()-before-base));burst.push(n>0)
      cues.count=0
    })
    return {grown,burst}
  }
  joue(29,'kribi');joue(30,'biyem')
  // Le même match trois fois, sur terre puis sur sable : on garde le minimum par image.
  const out={}
  for(const stadium of ['douala','kribi']){
    const runs=[joue(31,stadium),joue(31,stadium),joue(31,stadium)]
    const {burst}=runs[0]
    const least=burst.map((_,i)=>Math.min(...runs.map(r=>r.grown[i]??0)))
    const steady=least.filter((_,i)=>!burst[i]),bursts=least.filter((_,i)=>burst[i])
    out[stadium]={images:least.length,clean:steady.filter(v=>v<=64).length/steady.length,moments:bursts.length,
      mean:bursts.reduce((t,v)=>t+v,0)/Math.max(1,bursts.length)}
  }
  return out
}
if(process.env.PG_JEU_ALLOC){
  process.stdout.write('ALLOC '+JSON.stringify(mesureAllocation())+'\n')
  process.exit(0)
}
test('aucune allocation notable de la famille pendant deux minutes de match, sur terre et sur sable',()=>{
  // Compilation synchrone : sur une machine chargée, la compilation en arrière-plan
  // arrive trop tard et le code encore interprété fausse la mesure.
  const sortie=execFileSync(process.execPath,['--no-concurrent-recompilation',...process.execArgv.filter(a=>!a.startsWith('--test')),fileURLToPath(import.meta.url)],
    {env:{...process.env,PG_JEU_ALLOC:'1',NODE_TEST_CONTEXT:''},encoding:'utf8',stdio:['ignore','pipe','ignore']})
  const ligne=sortie.split('\n').find(l=>l.startsWith('ALLOC '))
  assert.ok(ligne,'mesure rendue par le processus fils')
  const mesures=JSON.parse(ligne.slice(6))
  for(const [stadium,r] of Object.entries(mesures)){
    assert.ok(r.images>=120*50,stadium+' : '+r.images+' images')
    assert.ok(r.clean>=.995,stadium+' : images sans allocation hors moments : '+(100*r.clean).toFixed(2)+' %')
    assert.ok(r.moments>20&&r.mean<4096,stadium+' : allocation moyenne par image de moment : '+r.mean.toFixed(0)+' octets')
  }
})

test('les recettes de la famille sont nommées et la passerelle des appuis reste éteinte sous Node',()=>{
  const noms=nomsDesEffets().filter(n=>n.startsWith('jeu.'))
  assert.ok(noms.length>=20,noms.join(' '))
  assert.equal(appuis.rig,false)
})
