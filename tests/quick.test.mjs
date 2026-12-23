import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {quick, memoryQuickStore} from '../server/quick.mjs'

const relay={url:'https://petit-goal-relay.example.workers.dev',secret:'relais'}
function call(route,body,{ip='203.0.113.7',origin='https://petitgoal.lndev.me'}={}) {
  return new Promise(resolve=>{
    const res={setHeader(){},end(text){resolve({status:this.statusCode,body:text?JSON.parse(text):{}})}}
    route({method:'POST',body,headers:{host:'petitgoal.lndev.me',origin,'content-type':'application/json','x-vercel-forwarded-for':ip}},res)
  })
}
const signed=p=>createHmac('sha256',relay.secret).update(p.room+'|'+p.role+'|'+p.exp).digest('base64url')

test('en ligne : le premier attend, le second le rejoint dans la même salle du relais',async()=>{
  const route=quick(memoryQuickStore(),'secret',relay)
  const a=await call(route,{action:'join',mode:'versus',rule:0})
  assert.equal(a.status,201);assert.equal(a.body.role,'host')
  const {ticket,key}=a.body
  assert.deepEqual((await call(route,{action:'poll',ticket,key})).body,{status:'waiting'})
  // Une autre règle ne prend pas ce joueur.
  assert.equal((await call(route,{action:'join',mode:'versus',rule:1},{ip:'198.51.100.4'})).body.role,'host')
  const b=await call(route,{action:'join',mode:'versus',rule:0},{ip:'198.51.100.9'})
  assert.equal(b.status,200);assert.equal(b.body.role,'guest')
  const p=await call(route,{action:'poll',ticket,key})
  assert.equal(p.body.status,'matched')
  assert.equal(p.body.relay.room,b.body.relay.room)
  assert.equal(p.body.relay.role,'host');assert.equal(p.body.relay.url,relay.url)
  for(const pass of [p.body.relay,b.body.relay])assert.equal(pass.sig,signed(pass))
  assert.equal((await call(route,{action:'poll',ticket,key:'faux'})).status,403)
})

test('en ligne : un ticket abandonné expire et n’est plus proposé',async()=>{
  let now=0
  const route=quick(memoryQuickStore(()=>now),'secret',relay)
  const a=await call(route,{action:'join',mode:'versus',rule:0})
  now+=31000
  assert.equal((await call(route,{action:'poll',ticket:a.body.ticket,key:a.body.key})).status,404)
  assert.equal((await call(route,{action:'join',mode:'versus',rule:0})).body.role,'host')
})

test('en ligne : quitter la file',async()=>{
  const route=quick(memoryQuickStore(),'secret',relay)
  const a=await call(route,{action:'join',mode:'versus',rule:0})
  assert.equal((await call(route,{action:'leave',ticket:a.body.ticket,key:a.body.key,mode:'versus',rule:0})).status,200)
  assert.equal((await call(route,{action:'join',mode:'versus',rule:0})).body.role,'host')
})

test('en ligne : refusé sans relais configuré ou depuis un autre site',async()=>{
  assert.equal((await call(quick(memoryQuickStore(),'secret',{url:undefined,secret:'x'}),{action:'join',mode:'versus',rule:0})).status,503)
  const route=quick(memoryQuickStore(),'secret',relay)
  assert.equal((await call(route,{action:'join',mode:'versus',rule:0},{origin:'https://ailleurs.example'})).status,403)
  assert.equal((await call(route,{action:'join',mode:'solo',rule:0})).status,400)
  assert.equal((await call(route,{action:'join',mode:'coop',rule:0})).status,400)
})

test('salon privé : un code de six caractères, l’ami entre comme invité, le créateur reprend sa place',async()=>{
  const route=quick(memoryQuickStore(),'secret',relay)
  const made=await call(route,{action:'salon',mode:'versus',rule:2})
  assert.equal(made.status,201)
  const {code,key}=made.body
  assert.match(code,/^[A-HJ-NP-Z2-9]{6}$/)
  assert.equal(made.body.relay.role,'host');assert.equal(made.body.relay.sig,signed(made.body.relay))
  assert.ok(made.body.relay.exp-Date.now()/1000>3*3600-5,'le salon vit trois heures')
  // L'ami est sur un autre réseau : le code suffit, en minuscules aussi.
  const friend=await call(route,{action:'enter',code:code.toLowerCase()},{ip:'198.51.100.20'})
  assert.equal(friend.status,200);assert.equal(friend.body.role,'guest');assert.equal(friend.body.rule,2)
  assert.equal(friend.body.relay.room,made.body.relay.room);assert.equal(friend.body.relay.sig,signed(friend.body.relay))
  const back=await call(route,{action:'enter',code,key})
  assert.equal(back.body.role,'host');assert.equal(back.body.relay.room,made.body.relay.room)
  assert.equal((await call(route,{action:'enter',code,key:'fausse'})).body.role,'guest')
  assert.equal((await call(route,{action:'enter',code:'ZZZZZZ'})).status,404)
  assert.equal((await call(route,{action:'enter',code:'IO01'})).status,400)
  assert.equal((await call(route,{action:'salon',mode:'versus',rule:12})).status,400)
  for (let i=0;i<6;i++) await call(route,{action:'salon',mode:'versus',rule:0},{ip:'198.51.100.30'})
  assert.equal((await call(route,{action:'salon',mode:'versus',rule:0},{ip:'198.51.100.30'})).status,429)
})
