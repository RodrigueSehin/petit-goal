import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import { allowed,relay } from '../scripts/duo.mjs'

test('salon limité au même sous-réseau, à son origine et à son ticket temporaire',()=>{
  const guest={role:'guest',host:'192.168.1.4',prefix:24,expires:100,ticket:'/p/abc'}
  const host={...guest,role:'host',host:'127.0.0.1'}
  function request(endpoint,ip,stream=true){
    return {socket:{localAddress:endpoint.host,localPort:23456,remoteAddress:ip},
      method:'GET',url:endpoint.ticket+(stream?'/stream':''),
      headers:{host:endpoint.host+':23456',origin:'http://'+endpoint.host+':23456'}}
  }
  const ok=request(guest,'192.168.1.90')
  assert.ok(allowed(ok,guest,true,50))
  assert.ok(allowed(request(guest,'192.168.1.90',false),guest,false,50))
  assert.ok(allowed(request(host,'127.0.0.1'),host,true,50))
  assert.ok(!allowed(request(host,'192.168.1.90'),host,true,50))
  assert.ok(!allowed(request(guest,'192.168.4.10'),guest,true,50))
  assert.ok(!allowed(ok,guest,true,100))
  assert.ok(!allowed({...ok,url:'/p/bad'},guest,true,50))
  assert.ok(!allowed({...ok,headers:{...ok.headers,origin:'https://elsewhere.invalid'}},guest,true,50))
})

// Essai volontaire en boucle locale exclusivement. Aucun accès au Wi-Fi.
test('deux WebSocket réels, une seule page, paquets binaires et fermeture',{
  skip:process.env.PG_LOOPBACK!=='1',timeout:5000
},async t=>{
  const pair=await relay({host:'127.0.0.1',prefix:24},Buffer.from('Petit Goal'))
  t.after(()=>pair.stop())
  const page=await fetch(pair.guest)
  assert.equal(await page.text(),'Petit Goal')
  assert.equal((await fetch(new URL('/index.html',pair.host))).status,404)
  function dial(raw){
    const url=new URL(raw)
    const sock=new WebSocket('ws://'+url.host+url.pathname+'/stream',{origin:url.origin})
    t.after(()=>sock.terminate())
    return sock
  }
  const a=dial(pair.host)
  await once(a,'open')
  const b=dial(pair.guest)
  const links=await Promise.all([once(a,'message'),once(b,'message')])
  assert.deepEqual(links.map(([v])=>JSON.parse(v).kind),['linked','linked'])
  const next=once(a,'message')
  b.send(Buffer.alloc(8,21))
  assert.deepEqual((await next)[0],Buffer.alloc(8,21))
  const snapshot=once(b,'message')
  a.send(Buffer.alloc(159,3))
  assert.deepEqual((await snapshot)[0],Buffer.alloc(159,3))
  const exit=once(b,'message')
  a.close()
  assert.equal(JSON.parse((await exit)[0]).kind,'left')
})
