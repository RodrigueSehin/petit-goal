import test from 'node:test'
import assert from 'node:assert/strict'
import {presence, memoryPresenceStore} from '../server/presence.mjs'

function call(route,body,{ip='203.0.113.7',type='application/json'}={}) {
  return new Promise(resolve=>{
    const res={setHeader(){},end(text){resolve({status:this.statusCode,body:text?JSON.parse(text):{}})}}
    route({method:'POST',body,headers:{host:'petitgoal.lndev.me',origin:'https://petitgoal.lndev.me','content-type':type,'x-vercel-forwarded-for':ip}},res)
  })
}
const tab=n=>n.toString(16).padStart(32,'0')

test('joueurs en ligne : onglets récents, en match ou non, et départs',async()=>{
  let now=1_000_000
  const route=presence(memoryPresenceStore(),'secret',()=>now)
  assert.deepEqual((await call(route,{action:'ping',visitor:tab(1),place:'menu'})).body,{online:1,playing:0})
  await call(route,{action:'ping',visitor:tab(2),place:'menu'},{ip:'198.51.100.2'})
  assert.deepEqual((await call(route,{action:'ping',visitor:tab(2),place:'match'},{ip:'198.51.100.2'})).body,{online:2,playing:1},'un onglet ne compte qu’une fois')
  // Départ envoyé par sendBeacon, en texte brut.
  assert.equal((await call(route,JSON.stringify({action:'leave',visitor:tab(1)}),{type:'text/plain'})).status,204)
  assert.deepEqual((await call(route,{action:'ping',visitor:tab(3),place:'menu'})).body,{online:2,playing:1})
  now+=76_000
  assert.deepEqual((await call(route,{action:'ping',visitor:tab(3),place:'menu'})).body,{online:1,playing:0},'oublié après 75 s')
})

test('joueurs en ligne : entrées refusées et limite par réseau',async()=>{
  const route=presence(memoryPresenceStore(),'secret')
  assert.equal((await call(route,{action:'ping',visitor:'pas-un-onglet',place:'menu'})).status,400)
  assert.equal((await call(route,{action:'ping',visitor:tab(1),place:'file'})).status,400)
  assert.equal((await call(route,{action:'count'})).status,400)
  assert.equal((await call(presence(null,'secret'),{action:'ping',visitor:tab(1),place:'menu'})).status,503)
  let last
  for (let i=0;i<21;i++) last=await call(route,{action:'ping',visitor:tab(i+10),place:'menu'},{ip:'198.51.100.9'})
  assert.equal(last.status,429)
})

test('compteur de l’accueil : rien sous deux joueurs',async()=>{
  const {presenceText}=await import('../src/presence.ts')
  assert.equal(presenceText(1,0),'')
  assert.match(presenceText(12,0),/^12 /)
  assert.match(presenceText(12,5),/12 .* · 5 /)
})
