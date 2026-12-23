import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {invitations} from '../../server/invitations.mjs'
import {testDatabase} from './pglite.mjs'
import {neonStore} from '../lib/store.mjs'
import {endpoint} from '../lib/http.mjs'
import {clean} from '../lib/cleanup.mjs'
import {presence} from '../lib/presence.mjs'
import {quick} from '../lib/quick.mjs'
import {players} from '../lib/players.mjs'
import {matches} from '../lib/matches.mjs'
import {leaderboard} from '../lib/leaderboard.mjs'

const secret='secret-de-test'
const relaySecret='relais-de-test'
const sdp='v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=fingerprint:sha-256 AA:BB\r\n'
const {db,sql}=await testDatabase()
test.after(()=>db.close())

// Requête et réponse façon Vercel (Node).
function call(route,body,{ip='203.0.113.7',method='POST',origin='https://petitgoal.lndev.me'}={}) {
  return new Promise(resolve=>{
    const res={headers:{},setHeader(k,v){this.headers[k]=v},end(text){resolve({status:this.statusCode,body:text?JSON.parse(text):{}})}}
    route({method,body,url:'/api/x',query:method==='GET'?body:undefined,headers:{
      host:'petitgoal.lndev.me',origin,'content-type':'application/json','x-vercel-forwarded-for':ip}},res)
  })
}
const ctx=(body,scope='reseau-a')=>({sql,body,scope,secret,relaySecret})

test('invitations Wi-Fi : même parcours qu’avec Upstash',async()=>{
  const route=invitations(neonStore(sql),secret)
  const made=await call(route,{action:'create',sdp,club:2,mode:'versus'})
  assert.equal(made.status,201)
  const {code,key}=made.body
  assert.deepEqual((await call(route,{action:'list'})).body.rooms,[{code,club:2,mode:'versus'}])
  assert.equal((await call(route,{action:'list'},{ip:'198.51.100.9'})).body.rooms.length,0)
  assert.equal((await call(route,{action:'offer',code},{ip:'198.51.100.9'})).status,403)
  assert.equal((await call(route,{action:'offer',code})).body.sdp,sdp)
  assert.equal((await call(route,{action:'poll',code,key})).status,200)
  assert.equal((await call(route,{action:'answer',code,sdp})).status,200)
  assert.equal((await call(route,{action:'answer',code,sdp})).status,409)
  assert.equal((await call(route,{action:'list'})).body.rooms.length,0)
  assert.equal((await call(route,{action:'poll',code,key})).body.sdp,sdp)
  assert.equal((await call(route,{action:'poll',code,key:'mauvaise'})).status,403)
  assert.equal((await call(route,{action:'close',code,key})).status,200)
  assert.equal((await call(route,{action:'offer',code})).status,404)
})

test('invitation expirée : le code peut resservir',async()=>{
  const store=neonStore(sql)
  const room={scope:'s',code:'ABCDEF',club:1,mode:'coop',sdp,owner:'o'}
  assert.equal(await store.put('pg:room:ABCDEF',room,120),true)
  assert.equal(await store.put('pg:room:ABCDEF',room,120),false)
  await sql`UPDATE duo_rooms SET expires_at = now() - interval '1 second' WHERE code = 'ABCDEF'`
  assert.equal(await store.get('pg:room:ABCDEF'),null)
  assert.equal(await store.put('pg:room:ABCDEF',room,120),true)
  await store.remove('pg:room:ABCDEF','pg:answer:o')
  assert.equal(await store.get('pg:room:ABCDEF'),null)
})

test('limite de débit par minute',async()=>{
  const store=neonStore(sql)
  for (let i=0;i<3;i++) assert.equal(await store.limit('essai',3),true)
  assert.equal(await store.limit('essai',3),false)
})

test('joueurs en ligne',async()=>{
  const v='a'.repeat(22),w='b'.repeat(22)
  assert.equal((await presence(ctx({visitor:v})))[1].online,1)
  const [,row]=await presence(ctx({visitor:w,place:'match'}))
  assert.deepEqual(row,{online:2,playing:1,waiting:0})
  await sql`UPDATE presence SET seen_at = now() - interval '1 minute'`
  assert.equal((await presence(ctx({action:'count'})))[1].online,0)
  assert.equal((await presence(ctx({visitor:'court'})))[0],400)
  await presence(ctx({visitor:v,place:'queue'}))
  assert.equal((await presence(ctx({visitor:v,action:'leave'})))[1].online,0)
})

test('partie rapide en WebRTC : un hôte, un invité, puis un nouvel hôte',async()=>{
  const join={action:'join',transport:'direct',mode:'versus',rule:0,club:3,sdp}
  const [s1,host]=await quick(ctx(join))
  assert.equal(s1,201);assert.equal(host.role,'host')
  assert.deepEqual((await quick(ctx({action:'poll',ticket:host.ticket,key:host.key})))[1],{status:'waiting'})
  const [,guest]=await quick(ctx({...join,club:5}))
  assert.equal(guest.role,'guest');assert.equal(guest.ticket,host.ticket)
  assert.equal(guest.sdp,sdp);assert.equal(guest.club,3)
  const [,third]=await quick(ctx(join))
  assert.equal(third.role,'host')
  assert.deepEqual((await quick(ctx({action:'poll',ticket:host.ticket,key:host.key})))[1],{status:'matched',club:5})
  assert.equal((await quick(ctx({action:'answer',ticket:host.ticket,key:host.key,sdp})))[0],409)
  assert.equal((await quick(ctx({action:'answer',ticket:guest.ticket,key:guest.key,sdp})))[0],200)
  assert.equal((await quick(ctx({action:'answer',ticket:guest.ticket,key:guest.key,sdp})))[0],409)
  assert.equal((await quick(ctx({action:'poll',ticket:host.ticket,key:host.key})))[1].sdp,sdp)
  await quick(ctx({action:'leave',ticket:third.ticket,key:third.key}))
  assert.equal((await quick(ctx({action:'poll',ticket:third.ticket,key:third.key})))[0],404)
})

test('partie rapide : un onglet fermé n’est plus proposé',async()=>{
  const join={action:'join',transport:'direct',mode:'coop',rule:1,club:0,sdp}
  const [,ghost]=await quick(ctx(join))
  await sql`UPDATE quick_tickets SET expires_at = now() - interval '1 second' WHERE id = ${ghost.ticket}`
  assert.equal((await quick(ctx(join)))[1].role,'host')
})

test('partie rapide sur le même réseau seulement',async()=>{
  const join={action:'join',transport:'direct',mode:'versus',rule:1,club:4,sdp,where:'network'}
  await quick(ctx(join,'reseau-a'))
  assert.equal((await quick(ctx(join,'reseau-b')))[1].role,'host')
  assert.equal((await quick(ctx(join,'reseau-a')))[1].role,'guest')
})

test('partie rapide par le relais : même salle et signatures valides',async()=>{
  const join={action:'join',transport:'relay',mode:'versus',rule:0,club:1}
  const [,host]=await quick(ctx(join))
  const [,guest]=await quick(ctx({...join,club:2}))
  const [,polled]=await quick(ctx({action:'poll',ticket:host.ticket,key:host.key}))
  assert.equal(guest.relay.room,polled.relay.room)
  assert.equal(guest.relay.role,'guest');assert.equal(polled.relay.role,'host')
  for (const p of [guest.relay,polled.relay])
    assert.equal(p.sig,createHmac('sha256',relaySecret).update(p.room+'|'+p.role+'|'+p.exp).digest('base64url'))
  assert.equal((await quick({...ctx(join),relaySecret:undefined}))[0],503)
})

test('profils, résultats confirmés par les deux appareils, classements',async()=>{
  const [s,ama]=await players(ctx({action:'create',pseudo:'  Ama  '}))
  assert.equal(s,201);assert.equal(ama.pseudo,'Ama')
  assert.equal((await players(ctx({action:'create',pseudo:'AMA'})))[0],409)
  assert.equal((await players(ctx({action:'create',pseudo:'<b>'})))[0],400)
  const [,bob]=await players(ctx({action:'create',pseudo:'Bob 237'}))
  assert.equal((await players(ctx({action:'rename',id:bob.id,key:'faux',pseudo:'Zed'})))[0],403)
  assert.equal((await players(ctx({action:'rename',id:bob.id,key:bob.key,pseudo:'ama'})))[0],409)

  const result={rule:0,ground:1,clubs:[2,6],score:[3,1],pens:null,seconds:180}
  const report=(side,who,r=result,round=0)=>matches(ctx({action:'report',session:'seance-1',round,side,result:r,player:{id:who.id,key:who.key}}))
  assert.deepEqual(await report(0,ama),[201,{status:'pending'}])
  assert.equal((await report(0,ama))[0],409)
  assert.deepEqual(await report(1,bob,{...result,seconds:182}),[200,{status:'confirmed'}])
  assert.deepEqual(await report(0,ama,result,1),[201,{status:'pending'}])
  assert.deepEqual(await report(1,bob,{...result,score:[1,3]},1),[200,{status:'disputed'}])
  // Nul puis tirs au but gagnés par Bob.
  await report(0,ama,{...result,score:[2,2],pens:[3,4]},2)
  await report(1,bob,{...result,score:[2,2],pens:[3,4]},2)

  const [,board]=await leaderboard(ctx({board:'players',period:'week'}))
  assert.deepEqual(board.rows.map(r=>[r.pseudo,r.points,r.wins,r.losses]),[['Ama',3,1,1],['Bob 237',3,1,1]])
  const [,clubs]=await leaderboard(ctx({board:'clubs',period:'all'}))
  assert.deepEqual(clubs.rows.map(r=>[r.club,r.played,r.goals_for]),[[2,2,5],[6,2,3]])
  assert.equal((await leaderboard(ctx({board:'joueurs'})))[0],400)
  const [,me]=await players(ctx({action:'me',id:ama.id,key:ama.key}))
  assert.deepEqual([me.played,me.wins,me.losses,me.goals_for],[2,1,1,5])
  const [,history]=await matches(ctx({action:'history',player:bob.id}))
  assert.deepEqual(history.matches.map(m=>[m.opponent,m.outcome]),[['Ama',1],['Ama',-1]])
  assert.equal((await matches(ctx({action:'report',session:'x',round:0,side:0,result:{...result,clubs:[2,2]}})))[0],400)
})

test('enveloppe HTTP : même règles que api/duo.js',async()=>{
  const route=endpoint(presence,{sql:()=>sql,secret,cleanup:1})
  assert.equal((await call(route,{action:'count'})).status,200)
  assert.equal((await call(route,{action:'count'},{origin:'https://ailleurs.example'})).status,403)
  assert.equal((await call(route,{action:'count'},{method:'GET'})).status,405)
  assert.equal((await call(route,{action:'count'},{ip:'pas-une-ip'})).status,403)
  assert.equal((await call(endpoint(presence,{sql:()=>sql}),{action:'count'})).status,503)
  const board=endpoint(leaderboard,{method:'GET',sql:()=>sql,secret,cache:'public, s-maxage=60'})
  assert.equal((await call(board,{board:'clubs'},{method:'GET',origin:undefined})).status,200)
})

test('nettoyage des lignes expirées',async()=>{
  await sql`UPDATE rate_limits SET expires_at = now() - interval '1 second'`
  await clean(sql)
  assert.equal((await sql`SELECT count(*)::int AS n FROM rate_limits`)[0].n,0)
})

test('quartiers : points des habitants, plafond de trois matchs par adversaire et par jour',async()=>{
  const [,awa]=await players(ctx({action:'create',pseudo:'Awa',quartier:0}))
  const [,koffi]=await players(ctx({action:'create',pseudo:'Koffi',quartier:1}))
  assert.equal(awa.quartier,0)
  assert.equal((await players(ctx({action:'quartier',id:koffi.id,key:koffi.key,quartier:9})))[0],400)
  const result={rule:0,ground:16,clubs:[3,15],score:[2,0],pens:null,seconds:180}
  for (let round=0;round<5;round++) {
    await matches(ctx({action:'report',session:'quartiers',round,side:0,result,player:{id:awa.id,key:awa.key}}))
    assert.deepEqual(await matches(ctx({action:'report',session:'quartiers',round,side:1,result,player:{id:koffi.id,key:koffi.key}})),[200,{status:'confirmed'}])
  }
  // Koffi déménage : ses anciens matchs restent à Cocody.
  await players(ctx({action:'quartier',id:koffi.id,key:koffi.key,quartier:4}))
  const [,board]=await leaderboard(ctx({board:'quartiers',period:'week'}))
  assert.deepEqual(board.rows.map(r=>[r.quartier,r.played,r.points]),[[0,3,9],[1,3,0]])
  const [,top]=await leaderboard(ctx({board:'players',period:'week'}))
  assert.deepEqual(top.rows.find(r=>r.pseudo==='Awa'),{...top.rows.find(r=>r.pseudo==='Awa'),played:3,wins:3,quartier:0})
})

test('code de transfert : une seule fois, dix minutes, nouvelle clé',async()=>{
  const [,ama]=await players(ctx({action:'create',pseudo:'Transfert',quartier:2}))
  const [s,made]=await players(ctx({action:'transfer',id:ama.id,key:ama.key}))
  assert.equal(s,201);assert.match(made.code,/^[A-HJ-NP-Z2-9]{8}$/)
  const [ok,moved]=await players(ctx({action:'claim',code:made.code.toLowerCase()},'reseau-b'))
  assert.equal(ok,200);assert.deepEqual([moved.id,moved.pseudo,moved.quartier],[ama.id,'Transfert',2])
  assert.notEqual(moved.key,ama.key)
  assert.equal((await players(ctx({action:'claim',code:made.code},'reseau-b')))[0],404)
  assert.equal((await players(ctx({action:'me',id:ama.id,key:ama.key})))[0],403)
  assert.equal((await players(ctx({action:'me',id:ama.id,key:moved.key})))[0],200)
  const [,again]=await players(ctx({action:'transfer',id:ama.id,key:moved.key}))
  await sql`UPDATE player_transfers SET expires_at = now() - interval '1 second'`
  assert.equal((await players(ctx({action:'claim',code:again.code},'reseau-c')))[0],404)
})

test('pseudos grossiers refusés, même déguisés',async()=>{
  for (const pseudo of ['Merde','m3rde','Fuck_you','B.i.t.c.h','PD'])
    assert.equal((await players(ctx({action:'create',pseudo})))[0],400,pseudo)
  assert.equal((await players(ctx({action:'create',pseudo:'Kouadio',quartier:3})))[0],201)
})
