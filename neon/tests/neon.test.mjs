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

import {seasonOf, weekendOf, range} from '../lib/periods.mjs'

test('périodes : saison au trimestre, tournoi du vendredi 18 h au lundi 0 h',()=>{
  assert.equal(seasonOf(new Date('2027-02-14T10:00:00Z')).id,'2027-T1')
  assert.equal(seasonOf(new Date('2027-10-01T00:00:00Z')).since.toISOString(),'2027-10-01T00:00:00.000Z')
  // Samedi : le week-end en cours. Jeudi : le précédent, encore affiché.
  const sat=weekendOf(new Date('2027-01-09T12:00:00Z'))
  assert.equal(sat.since.toISOString(),'2027-01-08T18:00:00.000Z');assert.equal(sat.until.toISOString(),'2027-01-11T00:00:00.000Z')
  assert.equal(weekendOf(new Date('2027-01-14T12:00:00Z')).id,'2027-01-08')
  assert.equal(weekendOf(new Date('2027-01-15T18:00:00Z')).id,'2027-01-15')
  assert.equal(range('kings',new Date('2027-03-31T23:00:00Z')).id,'2027-03')
  assert.equal(range('autre'),null)
})

test('ROI DU QUARTIER, saison, week-end et Hall of Fame',async()=>{
  await sql`DELETE FROM matches`
  const mk=async(pseudo,quartier)=>(await players(ctx({action:'create',pseudo,quartier},'phase3-'+pseudo)))[1]
  const [yao,adjoua,ibrahim]=[await mk('Yao',5),await mk('Adjoua',5),await mk('Ibrahim',6)]
  let round=0
  const play=async(home,away,score,at)=>{
    const result={rule:0,ground:1,clubs:[1,2],score,pens:null,seconds:180},session='phase3'
    // Une portée par manche : la limite de 20 envois par minute et par réseau ne gêne pas le test.
    await matches(ctx({action:'report',session,round,side:0,result,player:{id:home.id,key:home.key}},'phase3-'+round))
    await matches(ctx({action:'report',session,round,side:1,result,player:{id:away.id,key:away.key}},'phase3-'+round))
    await sql`UPDATE matches SET confirmed_at = ${at} WHERE session = ${session} AND round = ${round}`
    round++
  }
  // Janvier 2027 : Yao bat Ibrahim cinq fois sur deux jours (plafond de trois par jour).
  for (const day of ['2027-01-08T19:00:00Z','2027-01-09T19:00:00Z'])
    for (let k=0;k<3;k++) await play(yao,ibrahim,[2,0],new Date(new Date(day).getTime()+k*60000))
  // Février : Adjoua gagne deux fois contre Yao, Yao en gagne cinq contre Ibrahim.
  for (let k=0;k<2;k++) await play(adjoua,yao,[1,0],new Date(Date.UTC(2027,1,3,20,k)))
  for (let k=0;k<5;k++) await play(yao,ibrahim,[3,1],new Date(Date.UTC(2027,1,4+k,20)))
  const now=new Date('2027-02-20T12:00:00Z')
  const board=async body=>(await leaderboard({sql,body,now}))[1]

  const kings=await board({board:'kings'})
  assert.equal(kings.id,'2027-02')
  const koumassi=kings.rows.find(r=>r.quartier===5)
  assert.deepEqual([koumassi.pseudo,koumassi.points,koumassi.played,koumassi.eligible],['Yao',15,7,true])
  assert.equal(kings.rows.find(r=>r.quartier===6).eligible,true,'Ibrahim mène Marcory, cinq matchs joués')

  const hall=await board({board:'hall'})
  assert.deepEqual(hall.kings.map(k=>[k.month,k.quartier,k.pseudo,k.points]),[['2027-01',5,'Yao',18],['2027-01',6,'Ibrahim',0]])
  assert.deepEqual(hall.champions,[],'la saison 2027-T1 n’est pas terminée')
  const later=(await leaderboard({sql,body:{board:'hall'},now:new Date('2027-04-02T00:00:00Z')}))[1]
  assert.deepEqual(later.champions.map(c=>[c.season,c.pseudo,c.points]),[['2027-T1','Yao',33]])

  const season=await board({board:'players',period:'season'})
  assert.equal(season.id,'2027-T1');assert.equal(season.rows[0].pseudo,'Yao')
  const weekend=await board({board:'players',period:'weekend'})
  assert.equal(weekend.id,'2027-02-19');assert.deepEqual(weekend.rows,[])
  const [,me]=await players({...ctx({action:'me',id:yao.id,key:yao.key}),now})
  assert.deepEqual([me.season.id,me.season.points,me.season.played],['2027-T1',33,13])
  assert.equal((await leaderboard({sql,body:{board:'players',period:'kings'},now}))[0],400)
  // Titres permanents : roi de janvier, podiums des week-ends terminés (pas celui en cours).
  assert.deepEqual(me.awards,[{kind:'king',period:'2027-01',quartier:5},{kind:'weekend',period:'2027-01-08',rank:1},{kind:'weekend',period:'2027-02-05',rank:1}])
  const [,ibra]=await players({...ctx({action:'me',id:ibrahim.id,key:ibrahim.key}),now})
  assert.deepEqual(ibra.awards.map(a=>a.kind+':'+a.period+':'+(a.rank??a.quartier)),['king:2027-01:6','weekend:2027-01-08:2','weekend:2027-02-05:2'])
  assert.deepEqual(hall.weekends.map(w=>[w.weekend,w.pseudo]),[['2027-02-05','Yao'],['2027-01-08','Yao']])
  const [,afterSeason]=await players({...ctx({action:'me',id:yao.id,key:yao.key}),now:new Date('2027-04-02T00:00:00Z')})
  assert.ok(afterSeason.awards.some(a=>a.kind==='champion'&&a.period==='2027-T1'))
})

import {edition, roundWindows, seedsFrom, shiftMonth} from '../lib/cup.mjs'

test('Coupe d’Abidjan : têtes de série, tours de la semaine, tableau et champion',()=>{
  assert.equal(shiftMonth('2027-01',-1),'2026-12')
  assert.deepEqual(roundWindows('2027-02').map(w=>w.since.toISOString().slice(0,10)),['2027-02-01','2027-02-08','2027-02-15','2027-02-22'])
  assert.equal(roundWindows('2027-02')[3].until.toISOString().slice(0,10),'2027-03-01')
  // Têtes de série : le mois précédent, puis l'ordre des quartiers.
  assert.deepEqual(seedsFrom({4:[{points:9,played:3,diff:5,goals:6}],2:[{points:9,played:3,diff:2,goals:4}]}).slice(0,3),[4,2,0])
  const pts=(points,diff=0)=>({points,played:1,diff,goals:diff})
  // Barrage gagné par le 9e, quart serré gagné à la différence de buts, demi sans match : la tête de série passe.
  const totals={8:[pts(3),pts(0),pts(0),pts(0)],0:[pts(0),pts(3,2),pts(0),pts(0)],7:[pts(0),pts(3,1),pts(0),pts(0)]}
  const live=edition('2027-02',totals,{},new Date('2027-02-10T09:00:00Z'))
  assert.deepEqual(live.rounds.map(r=>r.status),['done','live','soon','soon'])
  assert.equal(live.rounds[0].ties[0].winner,8,'9e tête de série devant le 8e : 3 points contre 0')
  const quarters=live.rounds[1].ties
  assert.deepEqual([quarters[0].a.quartier,quarters[0].b.quartier,quarters[0].winner,quarters[0].provisional],[0,8,0,true])
  assert.equal(live.rounds[2].ties[0].a,null,'les demies ne sont pas connues avant la fin des quarts')
  assert.equal(live.champion,null)
  const done=edition('2027-02',totals,{},new Date('2027-03-02T09:00:00Z'))
  assert.deepEqual(done.rounds.map(r=>r.status),['done','done','done','done'])
  assert.equal(typeof done.champion,'number')
  assert.equal(done.rounds[3].ties[0].provisional,false)
})

test('Coupe d’Abidjan : points des quartiers par semaine, d’après les matchs confirmés',async()=>{
  await sql`DELETE FROM matches`
  const mk=async(pseudo,quartier)=>(await players(ctx({action:'create',pseudo,quartier},'cup-'+pseudo)))[1]
  const yao=await mk('YaoCoupe',5),ibra=await mk('IbraCoupe',6)
  let round=0
  const play=async(a,b,score,at)=>{
    const result={rule:0,ground:1,clubs:[1,2],score,pens:null,seconds:180},session='coupe'
    await matches(ctx({action:'report',session,round,side:0,result,player:{id:a.id,key:a.key}},'cup-a'+round))
    await matches(ctx({action:'report',session,round,side:1,result,player:{id:b.id,key:b.key}},'cup-b'+round))
    await sql`UPDATE matches SET confirmed_at = ${at} WHERE session = ${session} AND round = ${round}`
    round++
  }
  // Février 2027 : Yao (quartier 5) gagne un match pendant la semaine des quarts, Ibra (quartier 6) rien.
  await play(yao,ibra,[2,0],new Date('2027-02-10T20:00:00Z'))
  const board=async now=>(await leaderboard({sql,body:{board:'cup'},now}))[1]
  const cup=await board(new Date('2027-02-12T09:00:00Z'))
  assert.equal(cup.id,'2027-02')
  const [, , ties]=[0,1,cup.rounds[1].ties]
  const yaoTie=ties.find(t=>[t.a,t.b].some(x=>x?.quartier===5)),ibraTie=ties.find(t=>[t.a,t.b].some(x=>x?.quartier===6))
  assert.equal(yaoTie.winner,5,'3 points contre 0 pour le quartier adverse')
  assert.equal([yaoTie.a,yaoTie.b].find(x=>x.quartier===5).points,3)
  assert.notEqual(ibraTie.winner,6)
  assert.equal(cup.rounds[1].status,'live')
  // Le mois suivant, la coupe de février est terminée et entre dans le Hall of Fame.
  const hall=(await leaderboard({sql,body:{board:'hall'},now:new Date('2027-03-05T09:00:00Z')}))[1]
  // Octobre, novembre, décembre et janvier : personne n'a joué, donc pas de champion.
  assert.equal(hall.cups.length,1);assert.equal(hall.cups[0].month,'2027-02');assert.equal(typeof hall.cups[0].champion,'number')
  assert.equal((await leaderboard({sql,body:{board:'cup',period:'week'},now:new Date('2027-02-12T09:00:00Z')}))[0],200)
})
