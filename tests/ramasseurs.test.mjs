import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../src/match.ts'
import {framePacket,decodePacket,idle} from '../src/duoProtocol.ts'
import {STADIUMS} from '../src/stadiums.ts'
import {returnLens} from '../src/returnCamera.ts'
import {watchDelivery} from './delivery.mjs'

test('180 débuts de match dans tous les stades, chaque remise rend la balle sans coupure',()=>{
  let longest=0,quickest=0,maxThrow=0,returns=0
  for(let seed=0;seed<180;seed++){
    const check=watchDelivery()
    const opts={rule:'timed',control:'team',difficulty:seed%3,seed,duo:'versus',stadium:STADIUMS[seed%STADIUMS.length].id}
    const m=new Match(opts), guest=new Match(opts)
    const kind=['throw','goalKick','corner'][Math.floor(seed/STADIUMS.length)%3],edge=seed%2?1:-1
    const skip=seed%6<2,far=seed%6>=4
    assert.ok(m.startRetrievalForTesting(kind,edge,far))
    check(m,0)
    const r=m.retrieval
    const dist=c=>Math.hypot(c.x-m.ball.x,c.z-m.ball.z)
    assert.equal(dist(m.attendants[r.child]),Math.min(...m.attendants.map(dist)))
    assert.equal(r.spare,far)
    assert.equal(r.server!==r.child,far)
    const phases=new Set()
    let ticks=0,weight=0
    while(m.retrieval&&ticks<480){
      const lens=returnLens(m,seed%2?390/844:16/9)
      assert.ok(Math.abs(lens.weight-weight)<.09)
      weight=lens.weight
      phases.add(m.attendants[r.child].phase)
      const input=skip&&!ticks?{...idle(),swap:true}:idle()
      m.update(1/120,seed%2?input:idle(),seed%2?idle():input)
      check(m,++ticks/2)
      if(ticks%6!==0)continue
      const bytes=framePacket(m,ticks,0)
      assert.ok(bytes.byteLength<=256)
      assert.ok(decodePacket(guest,bytes))
      assert.equal(guest.retrieval?.child,m.retrieval?.child)
      assert.equal(guest.retrieval?.server,m.retrieval?.server)
      assert.equal(guest.retrieval?.skipped,m.retrieval?.skipped)
      for(const c of m.attendants){
        const q=guest.attendants[c.id]
        assert.equal(q.phase,c.phase)
        assert.ok(Math.hypot(q.x-c.x,q.z-c.z)<.001)
        assert.ok(Math.abs(q.bend-c.bend)<.004)
      }
      assert.ok(Math.hypot(m.ball.x-guest.ball.x,m.ball.z-guest.ball.z)<.001)
    }
    assert.ok(weight<.09)
    assert.equal(m.retrieval,null)
    const p=m.players[m.restartPlayer]
    assert.equal(m.owner,p.id)
    assert.ok(Math.hypot(p.x-m.ball.x,p.z-m.ball.z)<.6)
    if(skip){assert.ok(ticks<=120);quickest=Math.max(quickest,ticks)}
    else{
      assert.ok(ticks>=180&&ticks<=360)
      assert.ok(phases.has('run')&&phases.has('pickup'))
      if(!far)assert.ok(phases.has('throw'))
      longest=Math.max(longest,ticks)
    }
    if(kind==='throw'){
      while(m.restartKind&&ticks<721){m.update(1/120);check(m,++ticks/2)}
      assert.ok(ticks<=(skip?240:720))
      maxThrow=Math.max(maxThrow,ticks)
    }
    if(m.attendants[r.child].phase==='return'||m.attendants[r.child].phase==='idle')returns++
  }
  assert.equal(returns,180)
  console.log('Délais maximaux en secondes', {normal:longest/120,rapide:quickest/120,touche:maxThrow/120})
})

test('la remise arrive face au buste et le lanceur se retourne avec le ballon',()=>{
  for(const side of [-1,1])for(const spare of [false,true]){
    const m=new Match({rule:'timed',control:'team',difficulty:1,seed:73})
    m.startRetrievalForTesting('throw',side,spare)
    const p=m.players[m.restartPlayer]
    let received=false
    while(m.retrieval){
      const r=m.retrieval,prev=r.flight
      m.update(1/120)
      if(prev<1&&r.flight===1){
        const child=m.attendants[r.server]
        assert.ok((child.x-p.x)*p.fx+(child.z-p.z)*p.fz>0)
        assert.equal(r.catch,1)
        assert.ok(Math.hypot(m.ball.x-p.x-.46*p.fx,m.ball.z-p.z-.46*p.fz)<.01)
        assert.equal(m.ball.y,1.22)
        received=true
      }
    }
    assert.ok(received)
    assert.ok(p.fz*side<0)
  }
})
