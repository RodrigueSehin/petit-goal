import test from 'node:test'
import assert from 'node:assert/strict'
import {Vec3} from 'playcanvas'
import {Match} from '../src/match.ts'
import {idle,framePacket,decodePacket} from '../src/duoProtocol.ts'
import {sample,gltf} from '../scripts/skin-sample.mjs'
import {pickupPose} from '../src/pickupPose.ts'
import {handOffset} from '../src/throw.ts'
import {Contact,solePoint} from '../src/sole.ts'
import {watchDelivery} from './delivery.mjs'

const kinds=['throw','goalKick','corner']
function scenario(kind,n=1,far=false,change={},options={}){
  const m=new Match({difficulty:1,control:'team',rule:'timed',duo:'versus',seed:n,...options})
  const line=kind==='throw',goal=kind==='goalKick',e=n%2?1:-1
  const {halfLength:X,halfWidth:Z}=m.pitch
  const x=line?-5.8+n*.23:goal?-X-.18:X+.18
  const z=e*(line?Z+.18:goal?3.6+n*.001:Z-1.4+n*.003)
  Object.assign(m.players[goal?2:0],{x:line?x:goal?-X+1:X-1,z:e*(line?Z-.9:goal?3.2:Z-1.45)})
  Object.assign(m.ball,{x,z,y:.18,vx:line?0:goal?-.8:.9,vz:line?e*(1+n*.016):0,vy:0},change)
  if(far)m.ball.z=e*((line?Z+4.1:goal?Z-1.1:4.4)+n*.008)
  m.out(kind,0,true)
  return m
}
for(const kind of kinds)test(kind+' · 50 proches, 50 lointaines, l’hôte transmet le choix en cours de route',()=>{
  for(let n=0;n<50;n++)for(const far of [true,false]){
    const m=scenario(kind,n,far),r=m.retrieval,guest=new Match(m.options)
    assert.equal(r.self,!far,'cas '+n)
    assert.equal(r.method,far?null:kind==='corner'?'foot':'hands')
    assert.ok(r.duration<=2.98)
    if(r.self)assert.ok(r.duration<r.childDuration&&r.duration<2.6)
    const c=m.attendants[r.child],home=c.place
    let moved=0,steps=0
    while(m.retrieval){
      const p=m.players[m.restartPlayer],x=p.x,z=p.z
      m.update(1/120)
      if(!far)assert.ok(Math.hypot(p.x-x,p.z-z)<.08,'trajet continu, même au dernier pas')
      assert.ok(++steps<=358)
      moved=Math.max(moved,Math.abs(c.place-home))
      if(!m.retrieval||steps%11)continue
      const data=framePacket(m,steps,0)
      assert.ok(data.byteLength<=256)
      assert.ok(decodePacket(guest,data))
      assert.equal(guest.retrieval.self,r.self)
      assert.equal(guest.retrieval.method,r.method)
      assert.ok(Math.abs(guest.retrieval.bend-r.bend)<.004)
      assert.ok(Math.abs(guest.retrieval.childDuration-r.childDuration)<.007)
    }
    if(r.self){
      assert.ok(moved>.13&&moved<.17)
      assert.ok(Math.abs(c.place-home)<1e-5)
    }
    assert.equal(m.owner,m.restartPlayer)
  }
})

test('Distance depuis le ballon de reprise et exclusions, même si le joueur est tout près',()=>{
  for(const distance of [4.4,4.5,4.6]){
    const x=21.18,z=11.73-Math.sqrt(distance**2-.45**2)
    const m=scenario('corner',1,false,{x,z,vx:0})
    assert.ok(Math.abs(Math.hypot(x-20.73,z-11.73)-distance)<1e-10)
    assert.equal(m.retrieval.self,distance<4.5,'distance '+distance)
  }
  for(const input of [{y:1},{vy:6},{vz:6},{z:14.5},{z:16.2},{vz:5.99,z:14.44}]){
    assert.equal(scenario('throw',1,false,input).retrieval.self,false,JSON.stringify(input))
  }
  assert.equal(scenario('throw',1,false,{},{stadium:'london'}).retrieval.self,false)
  assert.equal(scenario('goalKick',1,false,{},{rule:'three'}).retrieval.method,'foot')
  assert.equal(scenario('goalKick',1,false,{vx:-1.53}).retrieval.method,'foot')
})
test('Franchissement réel à 60, 120 et 144 Hz, le choix reste fixé après la sortie',()=>{
  for(const hz of [60,120,144])for(const vz of [1.5,7]){
    const m=new Match({rule:'timed',difficulty:1,control:'team',seed:11})
    m.owner=-1
    m.lastKick=3
    Object.assign(m.ball,{x:3,z:12.10,vz})
    Object.assign(m.players[0],{x:3,z:11.1})
    for(let f=0;f<40&&!m.retrieval;f++)m.update(1/hz)
    assert.equal(m.restartKind,'throw')
    assert.equal(m.retrieval.self,vz===1.5)
    // La vitesse transmise au rendu change à chaque pas et dépasse le
    // seuil durant le lancer. Elle ne peut pas modifier le choix de départ.
    while(m.retrieval){
      assert.equal(m.retrieval.self,vz===1.5)
      m.update(1/hz)
    }
  }
})

test('60, 120 et 144 Hz, même choix et même durée, passage limité à 340 ms',()=>{
  for(const kind of kinds)for(const far of [true,false]){
    const reference=scenario(kind,17,far).retrieval
    for(const hz of [60,120,144]){
      const m=scenario(kind,17,far)
      let frames=0
      while(m.retrieval){
        assert.equal(m.retrieval.self,reference.self)
        assert.equal(m.retrieval.duration,reference.duration)
        m.update(1/hz)
        assert.ok(++frames<3*hz)
      }
      assert.ok(Math.abs(frames/hz-reference.duration)<1/hz+1/120)
      const skipped=scenario(kind,17,far)
      for(let i=0;i<45;i++)skipped.update(1/120)
      for(let i=0;i<41;i++)skipped.update(1/120,idle(),{...idle(),swap:i===0})
      assert.equal(skipped.retrieval,null)
    }
  }
})

function feet(rig,id){
  const mesh=rig.mesh('Surface')
  return ['L','R'].map((s,i)=>{
    const points=[]
    for(let j=0;j<mesh.points.length;j+=3){
      const [x,y,z]=mesh.points.subarray(j,j+3)
      if(y>=.082||Math.sign(x)!==(i?-1:1))continue
      const joint=gltf.nodes[gltf.skins[id].joints[mesh.bones[4*(j/3)+1]]]
      points.push(solePoint(x,y,z,joint.name.startsWith('Toe')?mesh.weights[4*(j/3)+1]/255:0,i?-1:1))
    }
    return {shin:rig.limbs[i].shin,foot:rig.get('Foot'+s),toe:rig.get('Toe'+s),lock:new Contact(points)}
  })
}
test('GLB distribué · au moins un pied au sol, appui stable, deux paumes tangentes à la balle',t=>{
  let contacts=0,peak=0,drift=0,solePeak=0,blocks=0
  for(const kind of kinds)for(const n of [0,1]){
    const m=scenario(kind,n),id=m.restartPlayer,p=m.players[id]
    const rig=sample(id),legs=feet(rig,id),r=m.retrieval
    const center=new Vec3()
    while(m.retrieval){
      pickupPose(rig,p,m.ball,r)
      let support=0
      for(const l of legs){
        const prev=l.lock.previous.clone(),was=l.lock.locked
        l.lock.place(l.shin,l.foot,l.toe,p,1/120,true,false,()=>0)
        if(!l.lock.locked)continue
        support++
        assert.ok(Math.abs(l.lock.height)<.005)
        if(was)drift=Math.max(drift,Math.hypot(prev.x-l.lock.previous.x,prev.z-l.lock.previous.z))
      }
      assert.ok(support>=1)
      if(r.method==='foot'&&r.bend>.138){
        center.set(m.ball.x,.2115,m.ball.z)
        const l=legs[1]
        solePeak=Math.max(solePeak,Math.abs(l.lock.center.distance(center)-.2115))
        blocks++
      }
      if(r.method==='hands'&&r.catch===1&&m.ball.y<.24){
        center.set(m.ball.x,Math.max(.2115,m.ball.y),m.ball.z)
        for(const [i,l] of rig.limbs.entries()){
          const palm=l.lower.getWorldTransform().transformPoint(handOffset(i?-1:1))
          peak=Math.max(peak,Math.abs(palm.distance(center)-.2115))
        }
        contacts++
      }
      m.update(1/120)
    }
  }
  t.diagnostic(JSON.stringify({contacts,peak,drift,blocks,solePeak}))
  assert.ok(contacts>10&&peak<.01&&drift<.02)
  assert.ok(blocks>=6&&solePeak<.01)
})

if(process.env.PETIT_GOAL_SOAK!=='0')test('180 matchs complets · 6 enfants présents, part des remises selon l’intervenant',t=>{
  const counts={throw:[0,0],corner:[0,0],goalKick:[0,0]}
  let frames=0
  for(const control of ['team','solo'])for(const difficulty of [0,1,2])for(let seed=0;seed<30;seed++){
    const m=new Match({control,difficulty,seed,rule:'timed'}),check=watchDelivery()
    const cast=m.attendants.slice()
    for(let f=0;f<360*60&&m.phase!=='end';f++){
      const release=m.keeperRelease>0&&m.keeperRelease<=2.2
      m.update(1/60,release?{...idle(),pass:true}:m.awaitingKickoff?{...idle(),x:1}:undefined)
      check(m,f)
      assert.equal(m.attendants.length,6)
      for(let i=0;i<6;i++)assert.equal(m.attendants[i],cast[i])
      if(m.events.includes('out')){
        const r=m.retrieval
        assert.ok(r.duration<=2.98)
        if(r.self)assert.ok(r.duration<r.childDuration)
        counts[m.restartKind][Number(r.self)]++
      }
      frames++
    }
    assert.equal(m.phase,'end')
  }
  const [child,self]=Object.values(counts).reduce(([a,b],[c,d])=>[a+c,b+d],[0,0])
  t.diagnostic(JSON.stringify({frames,counts,child,self,percent:100*self/(child+self)}))
  assert.ok(child&&self)
})
