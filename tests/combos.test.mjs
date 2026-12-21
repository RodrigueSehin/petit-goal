import test from 'node:test'
import assert from 'node:assert/strict'
import {Mat4,Vec3} from 'playcanvas'
import {Match,DURATION,CELEBRATION} from '../src/match.ts'
import {setSquads,squads,techniqueClub} from '../src/squads.ts'
import {plays,smallNames,keepers,comboKeys,lessonGuide,smallInstruction,teamInstruction,keeperKey} from '../src/combos.ts'
import {setLanguage} from '../src/i18n.ts'
import {Charge} from '../src/charge.ts'
import {trigger,secondTrigger} from '../src/controls.ts'
import {ComboPractice,lessons,drills,firstTeam,completed} from '../src/training.ts'
import {celebrate,celebrationVariants} from '../src/celebration.ts'
import {device} from './fixtures/inputs.mjs'
import {studio,screen} from './fixtures/rigs.mjs'

const key={x:0,z:0,pass:false,shoot:false,sprint:false,swap:false}
const make=seed=>new Match({difficulty:1,control:'team',rule:'timed',seed})
const kinds=Object.keys(smallNames)
const platforms=['keyboard','ps','xbox','touch']
const keycaps=html=>[...html.matchAll(/data-keycap="([^"]+)"/g)].map(m=>m[1])
const visible=html=>html.replace(/<svg\b[\s\S]*?<\/svg>/g,'').replace(/<[^>]+>/g,'')

test('Guide et leçons · mêmes gestes numérotés, boutons du HUD et changement de langue',()=>{
  const p=new ComboPractice(drills.length+1,1,'ps')
  const names={keyboard:['C','J','K','I','ArrowLeft','O'],ps:['L1','cross','circle','triangle','stick','L1','R1'],xbox:['LB','A','B','Y','stick','LB','RB']}
  try{
    for(const lang of ['fr','en']){
      setLanguage(lang)
      for(const d of platforms){
        p.device=d
        const guide=lessonGuide(d)
        const initial=smallInstruction('return',d)
        assert.ok(p.hint().includes(initial))
        assert.match(initial,lang==='fr'?/pendant la passe/:/as the ball travels/)
        assert.doesNotMatch(visible(guide),/Croix|Cercle|Cross\b|Circle\b|\b(?:L1|R1|LB|RB)\b|1[,.]5 s.*[Cc]roix/)
        for(const kind of kinds){
          const action=smallInstruction(kind,d)
          assert.ok(guide.includes(action))
          assert.match(action,/data-step="1".*<br>.*data-step="2"/)
        }
        const team=teamInstruction(d)
        assert.ok(guide.includes(team))
        assert.ok(new ComboPractice(firstTeam,1,d).hint().includes(team))
        if(d==='touch'){
          assert.match(visible(initial),lang==='fr'?/Maintiens Passe 0,3 s, puis relâche.*Rappuie sur Passe/:/Hold Pass for 0.3 s, then release.*Tap Pass again/)
          assert.match(visible(smallInstruction('heel',d)),lang==='fr'?/Glisse sur Passe/:/Swipe Pass/)
          assert.match(visible(smallInstruction('depth',d)),lang==='fr'?/Percée.*Tir/:/Through.*Shoot/)
          assert.match(visible(keeperKey(0,d)),lang==='fr'?/Dégager/:/Clear/)
          assert.match(visible(keeperKey(2,d)),lang==='fr'?/Tacle/:/Tackle/)
          assert.match(visible(team),/Combo/)
        }else{
          const [call,pass,shot,through,back,...launch]=names[d]
          assert.deepEqual(keycaps(initial),[call,pass,pass])
          assert.deepEqual(keycaps(smallInstruction('direct',d)),[pass,shot])
          assert.deepEqual(keycaps(smallInstruction('depth',d)),[through,shot])
          assert.deepEqual(keycaps(smallInstruction('heel',d)),[back,pass,shot])
          assert.deepEqual(keycaps(team),launch)
          assert.deepEqual(keycaps(keeperKey(2,d)),[shot])
        }
      }
    }
  }finally{setLanguage('fr');setSquads(0,1)}
})

function simulate(c,kind,platform,frame){
  const first=frame===0,second=frame===12
  const control=(code,pad,on)=>{
    if(platform==='keyboard')c.key(code,on)
    else c.pad.buttons[pad].pressed=on
  }
  if(platform==='touch'){
    if(first){
      if(kind==='team'){c.touch('team');c.lift()}
      else if(kind==='keeper')c.touch('shoot')
      else {
        c.touch('pass')
        const swipe=kind==='depth'?45:kind==='heel'?-45:0
        c.move(swipe,0)
        if(kind!=='return')c.lift(swipe)
      }
    }
    if(frame===20&&kind==='return')c.lift()
    if(frame===27&&kind==='return'){c.touch('pass');c.lift()}
    if(second&&['heel','depth','direct'].includes(kind)){c.touch('shoot');c.lift()}
    if(frame===42&&kind==='keeper')c.lift()
  }else{
    if(first&&kind==='team'){
      if(platform==='keyboard')c.key('KeyO')
      else {c.pad.buttons[4].pressed=true;c.pad.buttons[5].pressed=true}
    }else if(first&&kind==='keeper')control('KeyK',1,true)
    else if(first){
      if(kind==='return')control('KeyC',4,true)
      if(kind==='heel'){
        if(platform==='keyboard')c.key('ArrowLeft')
        else c.pad.axes[0]=-1
      }
      if(kind==='depth')control('KeyI',3,true)
      else control('KeyJ',0,true)
    }
    if(frame===1){
      for(const [code,pad] of [['KeyC',4],['KeyO',5],['KeyI',3],['KeyJ',0]])control(code,pad,false)
      c.key('ArrowLeft',false);c.pad.axes[0]=0
    }
    if(second&&kinds.includes(kind)){
      if(kind==='return')control('KeyJ',0,true)
      else control('KeyK',1,true)
    }
    if(frame===13&&kind!=='keeper'){control('KeyK',1,false);control('KeyJ',0,false)}
    if(frame===42&&kind==='keeper')control('KeyK',1,false)
  }
  return c.read(frame*1000/60)
}
test('Appel + Passe, Percée, Tir ou Combo ne déclenchent jamais l’esquive',()=>{
  const codes=[...Object.keys(trigger),...Object.keys(secondTrigger),'KeyE','KeyY','KeyC','KeyX']
  assert.equal(codes.length,new Set(codes).size)
  for(const [button,tap] of [[-1,120],[-1,200],[0,40],[3,40],[1,50],[5,30]]){
    const m=make(3)
    m.placeForTraining(0,4,0)
    const c=device(m),b=c.pad.buttons
    b[4].pressed=true
    assert.equal(c.read(0).swap,false)
    if(button>=0)b[button].pressed=true
    const cmd=c.read(25)
    assert.ok(!cmd.swap&&!cmd.gesture&&!cmd.camera)
    if(button===0)assert.ok(cmd.callRun&&cmd.pass)
    if(button===3)assert.ok(cmd.lob&&!cmd.through)
    if(button===5)assert.ok(cmd.team)
    b[4].pressed=false
    assert.equal(c.read(tap).swap,button<0&&tap<200)
    c.end()
  }
})
// La caméra et le dessin de la consigne peuvent bouger. Le moteur, les
// compteurs et le ballon doivent rester en attente jusqu’à une vraie action.
function waitForInput(p,seconds=15){
  const m=p.match
  const snapshot=()=>JSON.stringify([p.stage,p.elapsed,p.hits,p.attempts,p.result,p.won,p.hint(),
    m.playTick,m.ball,m.players,m.owner,m.active,m.meter,m.score,m.keeperRelease,m.link,m.rush,m.events])
  const before=snapshot()
  for(let i=0;i<60*seconds;i++){
    // Lecture, dérive du stick, direction maintenue, modificateur déjà enfoncé.
    p.update(1/60,i<300?undefined:{...key,x:i<480?.32:-1,shootHeld:true,callRun:true,sprint:true})
    assert.equal(p.observe(1/60),undefined)
  }
  assert.equal(snapshot(),before,lessons[p.step])
  assert.equal(p.result,'')
  assert.equal(p.canShowDemo,true)
}

test('27 ateliers · aucune action, démo, sanction ou validation durant la lecture',()=>{
  try{
    for(let i=drills.length;i<lessons.length;i++){
      const p=new ComboPractice(i,1)
      assert.equal(p.stage,'passive')
      waitForInput(p)
      p.toggleDemo()
      assert.equal(p.stage,'demo')
      for(let f=0;f<20;f++){p.update(1/60);p.observe(1/60)}
      p.toggleDemo()
      assert.equal(p.stage,'passive')
      waitForInput(p)
    }
  }finally{setSquads(0,1)}
})

test('Une-deux · la première commande est jouée, chaque nouvel essai attend son propre départ',()=>{
  const p=new ComboPractice(drills.length+1,1,'ps')
  const dt=1/60
  const tick=(pass=false,callRun=false)=>{
    p.update(dt,{...key,pass,callRun,shootHeld:false})
    assert.equal(p.observe(dt),undefined)
  }
  const play=(returnPass=true)=>{
    waitForInput(p)
    tick(true,true)
    assert.equal(p.match.link?.kind,'return')
    assert.equal(p.canShowDemo,false)
    p.toggleDemo()
    assert.notEqual(p.stage,'demo')
    for(let i=1;i<450&&p.elapsed>0;i++)tick(returnPass&&i===12)
    assert.equal(p.elapsed,0)
  }
  play(false)
  assert.equal(p.stage,'passive')
  play()
  assert.equal(p.stage,'active')
  play()
  assert.deepEqual([p.hits,p.attempts],[1,1])
  p.toggleDemo()
  for(let i=0;i<400&&p.stage==='demo';i++)tick()
  assert.equal(p.stage,'active')
  waitForInput(p)
  assert.deepEqual([p.hits,p.attempts],[1,1])
  play(false)
  waitForInput(p)
  assert.deepEqual([p.hits,p.attempts],[1,2])
})

test('Une-deux · la consigne change au départ du ballon, au second appui et à la remise',()=>{
  const p=new ComboPractice(drills.length+1,1,'ps'),m=p.match,c=device(m)
  c.pad.id='DualSense'
  const tick=input=>{p.update(1/60,input);p.observe(1/60)}
  try{
    assert.match(p.hint(),/À toi · défense immobile/)
    p.toggleDemo()
    let demo=false
    for(let f=0;f<420&&p.stage!=='passive';f++){
      tick()
      if(p.stage==='demo'&&m.link){assert.match(p.hint(),/Démo · regarde/);demo=true}
    }
    assert.ok(demo)
    assert.match(p.hint(),/À toi · défense immobile/)
    assert.deepEqual(keycaps(p.hint()),['L1','cross','cross'])
    const phases=new Set()
    for(let frame=0;frame<240&&p.stage==='passive';frame++){
      tick(simulate(c,p.kind,'ps',frame))
      const hint=p.hint()
      if(m.link?.returning){
        phases.add('remise')
        assert.match(hint,/Le ballon revient/)
        assert.deepEqual(keycaps(hint),[])
      }else if(m.link?.queued){
        phases.add('demandée')
        assert.match(hint,/va te rendre le ballon/)
        assert.deepEqual(keycaps(hint),[])
      }else if(m.link){
        phases.add('passe')
        assert.match(hint,/Rappuie.*maintenant/)
        assert.deepEqual(keycaps(hint),['cross'])
      }
    }
    assert.deepEqual([...phases],['passe','demandée','remise'])
    assert.match(p.hint(),/Défense active · 0\/3 réussis · essai 1\/5/)
  }finally{c.end()}
})

test('Une-deux · appel oublié, deuxième appui trop tardif ou tir à la place du retour',()=>{
  for(const error of ['appel','retard','tir']){
    const p=new ComboPractice(drills.length+1,1,'ps')
    for(let i=0;i<120&&!p.result;i++){
      p.update(1/60,{...key,pass:i===0,callRun:i===0&&error!=='appel',shoot:i===12&&error==='tir',shootHeld:false})
      p.observe(1/60)
      if(!p.match.link&&i>12)break
    }
    assert.match(p.hint(),error==='appel'?/Mauvaise passe/:error==='retard'?/Trop tard/:/demandé un tir/)
    assert.deepEqual(keycaps(p.hint()),error==='appel'?['L1','cross']:['cross'])
  }
})

test('Percée tactile · le bouton du guide puis Tir suffisent, sans balayage',()=>{
  const p=new ComboPractice(drills.length+3,1,'touch'),c=device(p.match)
  const tick=i=>{p.update(1/60,c.read(i*1000/60));p.observe(1/60)}
  try{
    c.touch('through');c.lift();tick(0)
    assert.equal(p.match.link?.kind,'depth')
    assert.match(visible(p.hint()),/Tir maintenant/)
    for(let i=1;i<12;i++)tick(i)
    c.touch('shoot');c.lift();tick(12)
    assert.match(p.hint(),/va frapper dès la réception/)
    for(let i=13;i<120&&!p.result;i++)tick(i)
    assert.equal(p.match.comboResult,'depth')
    assert.match(p.result,/Bien joué/)
  }finally{c.end()}
})

test('Jauge à 29 et attaques de club · les consignes suivent la passe puis l’action automatique',()=>{
  for(const step of [drills.length,firstTeam]){
    const p=new ComboPractice(step,1,'ps')
    const meter=p.kind==='meter'
    assert.match(p.hint(),meter?/29\/30/:/30 points/)
    assert.deepEqual(keycaps(p.hint()),meter?['cross']:['L1','R1'])
    p.update(1/60,{...key,pass:meter,team:!meter,shootHeld:false})
    p.observe(1/60)
    assert.deepEqual(keycaps(p.hint()),[])
    assert.match(p.hint(),meter?/1 point à la réception/:/Laisse jouer ton équipe/)
    for(let i=1;i<180&&!p.result;i++){p.update(1/60);p.observe(1/60)}
    assert.match(p.result,/Bien joué/)
  }
})

for(const platform of platforms){
  test('27 leçons, déclenchements, défense active et progression · '+platform,()=>{
    const store=new Map()
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}})
    for(let i=drills.length;i<lessons.length;i++){
      const p=new ComboPractice(i,1,platform),m=p.match,c=device(m)
      if(platform==='ps')c.pad.id='DualSense'
      p.toggleDemo()
      let frame=0,stage='',boost=false,solved=0
      const visited=new Set()
      for(let n=0;n<1300&&!p.won;n++){
        if(stage!==p.stage||!p.elapsed&&frame>40){frame=0;stage=p.stage;visited.add(stage)}
        const input=stage==='demo'?undefined:simulate(c,p.kind,platform,frame++)
        if(input)assert.ok(!input.swap&&!input.gesture&&!input.flick)
        p.update(1/60,input)
        assert.ok(!m.events.includes('trick'))
        if(p.kind==='keeper'){
          boost ||= m.events.includes('boost')&&m.boostPlayer===2
          if(m.events.includes('kick'))assert.notEqual(m.lastKick,2)
          if(m.moves[0]?.kind==='fake')assert.ok(m.players[2].x<=-m.boxX&&Math.abs(m.players[2].z)<=m.pitch.boxHalfWidth)
        }
        if(m.events.includes('combo')){
          assert.equal(m.comboResult,p.kind)
          solved++
        }
        p.observe(1/60)
      }
      assert.ok(p.won&&p.hits===3&&p.attempts===3&&completed(i),lessons[i]+' · '+p.stage+' · '+p.hits+' · '+p.result)
      assert.equal(p.observe(.5),undefined)
      assert.equal(p.observe(.9),p.kind==='keeper'?6:p.kind==='team'?lessons.length:i+1)
      assert.equal(m.phase,'play','la célébration doit libérer la carte de validation')
      assert.deepEqual([...visited],['demo','passive','active'])
      if(p.kind==='keeper')assert.ok(boost)
      else if(p.kind!=='meter')assert.ok(solved>=5)
      c.end()
    }
    assert.equal(store.size,27)
    setSquads(0,1)
  })
}

// Chaque paire repart des mêmes positions et de la même graine. On alterne le centre et les deux côtés.
function trial(kind,seed,index=0,control=false,block=false){
  const team=typeof kind==='number'
  setSquads(team?kind:0,kind===1?0:1)
  const m=new Match({control:'team',difficulty:1,seed:seed*467+133,rule:'timed'})
  const sx=[10.2,10,10][index]+1.2*(seed*.61803398875%1-.5),sz=[0,-2,2][index]+1.4*(seed*.754877666%1-.5),heel=kind==='heel'
  m.placeForTraining(0,heel?sx+4:sx-5,sz+3)
  m.training=false
  const q=(i,x,z)=>Object.assign(m.players[i],{x,z})
  q(1,kind==='depth'?sx-2:sx,sz)
  q(6,team?sx-1:-2,team?sz+6:8)
  q(3,12,-7)
  q(4,11,10)
  q(7,6,-7)
  if(block){
    const first=team&&plays[kind].order!=='far'?m.players[6]:m.players[1]
    q(3,(m.ball.x+first.x)/2,(m.ball.z+first.z)/2)
  }
  m.meter[0]=team?30:0
  let take=-1,combo=false,cut=false,shot=false
  for(let f=0;f<210;f++){
    const action=f===0?team?{team:true}:{x:heel?-1:0,pass:true,callRun:kind==='return',through:kind==='depth'}:
      f===7&&!control&&!team?kind==='return'?{pass:true}:{shoot:true}:take>=0&&f===take+12?{shoot:true}:{}
    m.update(1/60,{...key,...action})
    if(m.events.includes('combo'))combo=m.comboResult
    if(m.events.includes('kick'))shot=true
    if(!shot&&m.owner>=0&&m.players[m.owner].team===1){cut=true;break}
    if(take<0&&((control&&m.owner===1)||(kind==='return'&&combo&&m.owner===0)))take=f
    if(m.phase==='goal'||m.restartKind||m.events.includes('save')||shot&&m.owner>=0)break
  }
  return {goal:m.score[0],combo,shot,cut}
}

test('500 essais par zone et par combo, contrôle suivi du tir et interception en opposition',()=>{
  for(const kind of kinds){
    let tries=0,goals=0,plain=0,cuts=0
    for(const zone of [0,1,2])for(let i=0;i<500;i++){
      const attempt=trial(kind,i,zone)
      assert.equal(attempt.combo,kind)
      assert.ok(attempt.shot)
      goals+=attempt.goal
      plain+=trial(kind,i,zone,true).goal
      cuts+=+trial(kind,i,zone,false,true).cut
      tries++
    }
    console.log(kind,{goals,plain,cuts,tries})
    const advantage=(goals-plain)/tries
    assert.ok(goals<=.6*tries&&advantage>=.05&&advantage<=.2,kind+' '+advantage)
    assert.ok(cuts>=tries*.5,kind+' '+cuts)
  }
})
test('11 combos · 300 séquences chacune face à une défense normale',()=>{
  const rates=[]
  for(let k=0;k<plays.length;k++){
    let goals=0,cuts=0
    for(let i=0;i<300;i++){
      goals+=trial(k,i).goal
      cuts+=+trial(k,i,0,false,true).cut
    }
    console.log(plays[k].name,goals,'/ 300 buts et',cuts,'interceptions sur la ligne')
    rates.push(goals)
    assert.ok(goals>=105&&goals<=165)
    assert.ok(cuts>=150)
  }
  assert.ok(Math.max(...rates)-Math.min(...rates)<=36)
  setSquads(0,1)
})
test('jauge · les gains doublent sur le dernier quart et chaque combo ne peut partir qu’une fois',()=>{
  for(const factor of [1,2]){
    const m=make(38)
    m.placeForTraining(0,3,0)
    m.time=DURATION*(factor===2?.75:.7)
    Object.assign(m.players[1],{x:10,z:1});m.trainingSpeed.fill(0)
    for(const q of m.players)if(q.team===1)q.z=9
    m.update(1/60,{...key,pass:true})
    m.update(1/60,{...key,shoot:true})
    for(let n=0;n<65&&!m.comboResult;n++)m.update(1/60)
    assert.equal(m.meter[0],4*factor)
  }
  for(const where of ['penalty','shootout','kickoff','throw','own','used']){
    const m=make(5)
    if(where!=='kickoff')m.placeForTraining(0,where==='own'?-6:6,0)
    m.meter[0]=30
    if(where==='penalty')m.restartKind='penalty'
    if(where==='throw')m.restartKind='throw'
    if(where==='shootout')m.shootout=true
    if(where==='used'){
      assert.ok(m.teamReady(0))
      m.update(1/60,{...key,team:true})
      assert.ok(m.teamUsed[0]&&m.events.includes('rush'))
      m.rush=null;m.meter[0]=30;m.owner=m.active=0
    }
    assert.equal(m.startRush(m.players[0]),false,where)
  }
})
test('60, 120 et 144 Hz · même contact et même trajectoire',()=>{
  for(let i=8;i<=22;i++){
    const play=fps=>{
      const p=new ComboPractice(i,1)
      const m=p.match,k=p.kind
      for(let n=0;n<fps*2;n++){
        const first=n===0,next=n===Math.ceil(fps*.17)
        m.update(1/fps,{...key,team:first&&k==='team',pass:first&&k!=='team'||next&&k==='return',
          through:first&&k==='depth',callRun:first&&k==='return',x:first&&k==='heel'?-1:0,shoot:next&&k!=='team'&&k!=='return'})
      }
      return [m.ball,m.owner,m.comboResult,m.meter,m.score,m.playTick]
    }
    const ref=play(120)
    assert.deepEqual(play(60),ref,lessons[i])
    assert.deepEqual(play(144),ref,lessons[i])
  }
  setSquads(0,1)
})
test('200 buts · les trois joueurs sont cadrés et le gardien reste dans la surface',()=>{
  const {camera,shadows,rigs}=studio()
  for(let i=0;i<200;i++){
    const team=i%4<2?0:1
    const m=new Match({rule:'timed',control:'team',difficulty:1,seed:i})
    const id=[0,1,2,6][i%4],hero=team?(id===6?7:id+3):id
    const keeper=m.players[team?5:2]
    m.owner=hero
    Object.assign(keeper,{x:6,z:9})
    m.goal(team)
    assert.ok((team?1:-1)*keeper.x>=m.boxX&&Math.abs(keeper.z)<=m.pitch.boxHalfWidth)
    const w=i%8<4?390:1600,h=i%8<4?844:900
    screen(w,h,()=>{
      for(let n=0;n<=6;n++){
        const t=.69+(CELEBRATION-.69)*n/6
        celebrate(m,rigs,shadows,camera,hero,t,t,i%celebrationVariants.length)
        assert.equal(rigs[keeper.id].entity.enabled,false)
        const shown=rigs.filter(r=>r.entity.enabled)
        assert.equal(shown.length,3)
        const inv=new Mat4().invert(camera.getWorldTransform())
        const f=.5/Math.tan(camera.camera.fov*Math.PI/360)
        for(const r of shown)for(const point of [r.head.getPosition(),r.entity.getPosition()]){
          const v=inv.transformPoint(point,new Vec3())
          assert.ok(v.z<0&&Math.abs(v.x*f*h/(w*v.z))<.5&&Math.abs(v.y*f/v.z)<.5)
        }
      }
    })
  }
})

test('10 000 Flèches de gardien, cage vide · toutes retombent avant la surface adverse',()=>{
  setSquads(0,1)
  for(let n=0;n<10000;n++){
    const m=make(8*n+5)
    m.placeForTraining(2,-20.5+3.8*(n*.61803398875%1),7*(n*.754877666%1-.5),true)
    for(const q of m.players)if(q.id!==2)q.z=10
    Object.assign(m.players[0],{x:20,z:4*(n*.569840296%1-.5)})
    m.specialPass(m.players[2],0)
    assert.ok(m.events.includes('pass')&&!m.events.includes('kick'))
    // Garder les joueurs à leur place pour ne pas masquer une relance trop longue.
    for(let t=0;t<400&&m.owner<0&&(m.ball.vx||m.ball.vz||m.ball.y>.18);t++){
      m.age+=1/120
      m.freeBall()
      assert.ok(m.ball.x<m.boxX)
    }
    assert.equal(m.score[0]+m.score[1],0)
    assert.equal(m.ball.vx,0)
  }
})
test('11 gardiens · aucun tir ni activation en séance et au plus 15 points d’écart sur les arrêts',()=>{
  for(const s of keepers){
    setSquads(s.team,s.team?0:1)
    const m=make(90)
    m.startShootoutForTesting()
    assert.equal(m.chargeTarget(),-1)
    assert.notEqual(s.kind,'shot')
    const stops=active=>{
      let count=0
      for(let n=0;n<300;n++){
        const g=make(n),target=2.65*(2*(n*.61803398875%1)-1)
        g.placeForTraining(0,4,0)
        const k=g.players[2],q=g.players[3]
        for(const p of g.players)if(p!==k&&p!==q)p.z=10
        Object.assign(q,{x:-13,z:[0,-1.8,1.8][n%3],fx:-1})
        Object.assign(g.ball,{x:-13.6,y:.18,z:q.z})
        g.owner=3
        if(active&&s.condition==='line')g.startMove(k)
        g.launch(q,-21,target,15+n%9,2.5+n%4,-1)
        if(active&&s.condition==='rush')g.startMove(k)
        for(let i=0;i<120&&g.owner===-1&&g.phase==='play'&&!g.restartKind;i++){
          g.update(1/120)
          if(g.events.includes('save')){count++;break}
          if(g.events.includes('post'))break
        }
      }
      return count
    }
    const base=stops(false),armed=stops(true)
    console.log(s.player,base,armed)
    assert.ok(Math.abs(base-armed)<=45,s.name)
  }
  setSquads(0,1)
})

if(process.env.PETIT_GOAL_SOAK!=='0')test('180 matchs · disponibilité de la combo pour le camp humain',()=>{
  let matches=0,ready=0,late=0
  for(const control of ['team','solo'])for(const difficulty of [0,1,2])for(let seed=0;seed<30;seed++){
    const m=new Match({control,difficulty,seed,rule:'timed'})
    let first=0
    // Même pilote pour les six configurations. Il conduit 1,5 s, passe
    // et tire dans les douze derniers mètres, sans jamais demander de combo.
    for(let f=0;f<36000&&m.phase!=='end';f++){
      const attack=m.owner===m.active&&m.phase==='play'&&!m.shootout
      const strike=attack&&m.ball.x>9
      const relay=attack&&!strike&&m.age>1.5
      m.update(1/60,m.keeperRelease>0?m.keeperRelease<=2.2?{...key,pass:true}:undefined:
        m.awaitingKickoff?{...key,x:1}:attack?{...key,x:1,pass:relay,shoot:strike}:undefined)
      if(!first&&m.teamReady(0))first=m.time
      assert.ok(!m.teamUsed[0]&&!m.events.includes('rush'))
      if(m.events.includes('combo'))assert.equal(m.players[m.lastKick].team,1)
      if(m.events.includes('trick')&&m.trick)assert.equal(m.players[m.trick.actor].team,1)
    }
    assert.equal(m.phase,'end')
    matches++
    if(first){ready++;if(first>=DURATION*.6)late++}
  }
  console.log('Première disponibilité du camp humain',{matches,ready,late})
  assert.ok(ready>=matches*.5&&ready<=matches*.8&&late>=ready*.7)
})

test('Pause · les deux combos, les deux jauges et les spéciales des gardiens suivent les clubs',async()=>{
  const {pauseMarkup}=await import('../src/pause.ts')
  for(let i=0;i<squads.length;i++){
    const j=(i+1)%squads.length
    setSquads(i,j)
    const m=make(3)
    m.meter=[17,30]
    for(const device of platforms){
      const html=pauseMarkup(m,device)
      const footers=[...html.matchAll(/<footer data-team="([01])">([\s\S]*?)<\/footer>/g)]
      assert.equal(footers.length,2)
      for(const [team,club] of [i,j].entries()){
        assert.equal(+footers[team][1],team)
        assert.ok(footers[team][2].includes(plays[techniqueClub(club)].name))
        assert.ok(footers[team][2].includes(comboKeys(device).team))
        assert.ok(footers[team][2].includes(m.meter[team]+'/30'))
        assert.ok(html.includes('<strong>'+keepers[techniqueClub(club)].name+'</strong>'))
      }
    }
    m.teamUsed[0]=true
    assert.ok(pauseMarkup(m,'keyboard').includes(plays[techniqueClub(i)].name+' · Utilisée'))
  }
  setSquads(0,1)
})
