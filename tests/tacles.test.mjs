import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {Match} from '../src/match.ts'
import {idle,framePacket,decodePacket} from '../src/duoProtocol.ts'

const step=1/120
function duel(seed,difficulty=seed%3){
  const m=new Match({difficulty,rule:'timed',control:'team',duo:'versus',seed})
  m.age=1
  m.kickoffPending=false
  for(const q of m.players)q.think=5
  const p=m.players[0],q=m.players[3]
  const x=seed%2?16.8:1
  Object.assign(p,{x,z:0,fx:1,fz:0})
  Object.assign(m.ball,{x:x+.61,z:0})
  return {m,p,q}
}
function noStop(m){
  assert.equal(m.restartKind,null)
  assert.equal(m.phase,'play')
  assert.equal(m.penaltyActive,false)
  assert.ok(!m.events.some(e=>['card','foul','penalty','out'].includes(e)))
  assert.ok(!('ban' in m)&&!('yellow' in m))
  assert.equal(m.players.length,8)
}

test('500 tacles de face, de côté et de dos, debout et glissés',()=>{
  let sides=0,won=0,backs=0
  for(let i=0;i<500;i++){
    const {m,p,q}=duel(i)
    const angle=(i*137.508%360)*Math.PI/180
    const x=Math.cos(angle),z=Math.sin(angle)
    const speed=i%4<2?3.9:5.4
    Object.assign(q,{x:p.x+1.08*x,z:1.08*z,vx:-x*speed,vz:-z*speed,fx:-x,fz:-z})
    const events=[]
    for(let tick=0;tick<50;tick++){
      m.update(step,idle(),{...idle(),shoot:!tick})
      events.push(...m.events)
      noStop(m)
    }
    if(Math.abs(x)<.32){sides++;won+=Number(events.includes('tackle'))}
    if(x<-.91){backs++;assert.equal(m.owner,0);assert.ok(q.recovery>0)}
  }
  console.log('Tacles latéraux',won,'/',sides,'dos couverts',backs,'sur 500')
  assert.ok(sides>=80&&won>=sides*.8&&backs>=50)
})

test('esquive dans la fenêtre, hors délai et après l’impact, glissade longue comprise',()=>{
  let avoided=0
  for(let i=0;i<180;i++){
    const {m,p,q}=duel(i)
    const long=i%5===0
    const ready=i<120,late=i>=150
    if(!late)for(let j=0;j<(ready?13:34);j++)m.update(step,{...idle(),swap:!j})
    Object.assign(q,{x:p.x+.61,z:long?1.4:1,vx:0,vz:i%2?-5.2:-2,fx:0,fz:-1})
    if(long){
      m.moves[1]={actor:q.id,kind:'slide',t:0,length:1,hand:1,x:q.x,z:q.z}
      m.tackle(q);q.slide=1;q.lunge=.32
    }
    m.update(step,idle(),{...idle(),shoot:!long})
    noStop(m)
    if(ready){
      avoided+=Number(m.events.includes('dodge')&&m.owner===0)
      assert.equal(q.recovery,1.06)
      assert.equal(p.jump,!!q.slide)
      const guest=duel(i).m
      assert.ok(decodePacket(guest,framePacket(m,1,0)))
      assert.equal(guest.players[0].jump,p.jump)
      assert.ok(Math.abs(guest.players[0].dodge-p.dodge)<.002)
    }else{
      assert.ok(m.events.includes('tackle'))
      if(late)m.update(step,{...idle(),swap:true})
      assert.notEqual(m.owner,0)
    }
  }
  console.log('Esquives avant impact',avoided,'/ 120')
  assert.ok(avoided>=84)
})

test('accélération et freinage au dernier appui, fenêtre plus courte en difficile',()=>{
  for(const brake of [true,false])for(const difficulty of [0,1,2]){
    const {m,p,q}=duel(6,difficulty)
    Object.assign(p,{vx:4,dx:4,sprinting:brake})
    m.update(step,{...idle(),x:brake?0:1,sprint:!brake})
    assert.equal(p.evade,[.25,.20,.15][difficulty])
    Object.assign(q,{x:p.x+.61,z:1,fx:0,fz:-1})
    m.update(step,{...idle(),x:brake?0:1,sprint:!brake},{...idle(),shoot:true})
    assert.ok(m.events.includes('dodge'))
    noStop(m)
  }
})

test('aucune sanction dans le moteur, les annonces, le réseau et les écrans',()=>{
  const dirs=readdirSync('src',{recursive:true}).filter(f=>/\.(ts|css)$/.test(f))
  // Seuls les fichiers de la discipline de la Coupe du Monde de Maracana nomment les sanctions.
  const maracana=new Set(['src/discipline.ts','src/ui/gradeLabels.ts','src/maracana/rules.ts'])
  for(const file of ['index.html',...dirs.map(f=>'src/'+f.replaceAll('\\','/'))]){
    if(maracana.has(file))continue
    const code=readFileSync(file,'utf8').replace(/^\s*\/\/.*$/gm,'')
    // Titres du lieu. Les sanctions restent interdites dans tous les fichiers.
    const play=code.replaceAll('Terrain Rouge','')
    assert.doesNotMatch(play,/(?<!\p{L})(cartons?|cards?|jaunes?|rouges?|exclusions?|foul|freeKick|yellow|banned|booked|sanctions?|excluded)(?!\p{L})/iu,file)
  }
})
