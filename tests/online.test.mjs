import test from 'node:test'
import assert from 'node:assert/strict'
import {getEventListeners} from 'node:events'
import {setImmediate} from 'node:timers/promises'
import {findOpponent} from '../src/online.ts'
import {InvitationError} from '../src/invitation.ts'
import {RelayLink} from '../src/relayLink.ts'
import {unpack} from '../src/relayFrames.ts'

const reply=(status,body={})=>({status,ok:status<300,json:async()=>body})
const queued=reply(201,{ticket:'first',key:'secret'})
const relay=role=>({role,url:'https://example.test',room:'test',exp:1234,sig:'signed'})

test('Relais · un départ volontaire part avant la fermeture, sans attendre la prochaine trame',t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const events=[],original=globalThis.WebSocket
  t.after(()=>{globalThis.WebSocket=original;delete globalThis.window})
  globalThis.window=globalThis
  globalThis.WebSocket=class {
    static OPEN=1
    readyState=1
    bufferedAmount=0
    send(frame){events.push(...unpack(frame))}
    close(code){events.push(code)}
  }
  const link=new RelayLink(relay('host'),()=>{})
  link.send(new ArrayBuffer(8),true)
  link.send('{"kind":"left"}')
  assert.deepEqual(events,[])
  link.close()
  assert.deepEqual(events,['{"kind":"left"}',1000])
  t.mock.timers.tick(100)
  assert.equal(events.length,2)
})

function queue(t,respond){
  t.mock.timers.enable({apis:['setTimeout']})
  const requests=[],session=new AbortController(),waiting=t.mock.fn()
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'/api/quick')
    const body=JSON.parse(options.body)
    requests.push(body)
    assert.equal(options.keepalive,body.action==='leave')
    return body.action==='leave'?reply(200):respond(body,options.signal)
  })
  return {
    session,waiting,requests,
    find:(mode='versus')=>findOpponent(mode,1,session.signal,waiting),
    tick:async()=>{t.mock.timers.tick(1500);await setImmediate()},
    listeners:()=>getEventListeners(session.signal,'abort').length
  }
}

test('Recherche · annulation préalable ou ancien mode coopératif, aucune inscription',async t=>{
  const q=queue(t)
  await assert.rejects(q.find('coop'),InvitationError)
  q.session.abort()
  await assert.rejects(q.find(),{name:'AbortError'})
  assert.deepEqual(q.requests,[])
})

test('Recherche · le ticket reçu après le départ contre le PC est rendu immédiatement',async t=>{
  const pending=Promise.withResolvers()
  const q=queue(t,()=>pending.promise)
  const result=q.find()
  q.session.abort()
  await assert.rejects(result,{name:'AbortError'})
  pending.resolve(queued)
  await setImmediate()
  assert.deepEqual(q.requests,[
    {action:'join',mode:'versus',rule:1},
    {action:'leave',mode:'versus',rule:1,ticket:'first',key:'secret'}
  ])
  assert.equal(q.waiting.mock.callCount(),0)
  assert.equal(q.listeners(),0)
})

test('Recherche · après une longue attente, un seul retrait et aucun nouvel appel',async t=>{
  const q=queue(t,b=>b.action==='join'?queued:reply(200,{status:'waiting'}))
  const result=q.find()
  await setImmediate()
  const listeners=q.listeners()
  for(let i=0;i<25;i++){
    await q.tick()
    assert.equal(q.listeners(),listeners)
  }
  q.session.abort()
  await assert.rejects(result,{name:'AbortError'})
  await q.tick()
  assert.equal(q.requests.length,27)
  assert.equal(q.requests.at(-1).action,'leave')
  assert.equal(q.listeners(),0)
})

test('Recherche · annulation pendant la relève, un adversaire tardif ne prend pas la main',async t=>{
  const pending=Promise.withResolvers()
  let poll
  const q=queue(t,(b,signal)=>{
    if(b.action==='join')return queued
    poll=signal
    return pending.promise
  })
  const result=q.find()
  await setImmediate()
  await q.tick()
  q.session.abort()
  assert.ok(poll.aborted)
  await assert.rejects(result,{name:'AbortError'})
  pending.resolve(reply(200,{status:'matched',relay:relay('host')}))
  await setImmediate()
  assert.deepEqual(q.requests.map(b=>b.action),['join','poll','leave'])
  assert.equal(q.listeners(),0)
})

test('Recherche · ticket expiré, nouvelle inscription puis match sans retrait parasite',async t=>{
  const responses=[queued,reply(404),reply(201,{ticket:'second',key:'new'}),
    reply(200,{status:'matched',relay:relay('host')}),reply(200,{relay:relay('guest')})]
  const q=queue(t,()=>responses.shift())
  const result=q.find()
  await setImmediate()
  await q.tick()
  await q.tick()
  assert.deepEqual(await result,{role:'host',relay:relay('host')})
  assert.equal(q.requests.at(-1).ticket,'second')
  assert.deepEqual(await q.find(),{role:'guest',relay:relay('guest')})
  assert.equal(q.waiting.mock.callCount(),2)
  assert.equal(q.listeners(),0)
  q.session.abort()
  assert.deepEqual(q.requests.map(b=>b.action),['join','poll','join','poll','join'])
})
