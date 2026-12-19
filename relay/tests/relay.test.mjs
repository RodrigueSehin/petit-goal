import test from 'node:test'
import assert from 'node:assert/strict'
import {pack, unpack, MAX_FRAME} from '../../src/relayFrames.ts'
import {readPass, validPass} from '../src/pass.ts'
import {relayPass} from '../../neon/lib/relayPass.mjs'

const bytes=(...v)=>new Uint8Array(v).buffer

test('regroupement : texte et binaire reviennent dans l’ordre',()=>{
  const items=['{"kind":"ping"}',bytes(1,2,3),'é',bytes()]
  const frames=pack(items)
  assert.equal(frames.length,1)
  const back=unpack(frames[0])
  assert.equal(back[0],items[0]);assert.equal(back[2],'é')
  assert.deepEqual([...new Uint8Array(back[1])],[1,2,3])
  assert.equal(back[3].byteLength,0)
})

test('regroupement : coupé sous la taille maximale',()=>{
  const big=new Uint8Array(9000).buffer
  const frames=pack([big,big,big])
  assert.equal(frames.length,3)
  assert.ok(frames.every(f=>f.byteLength<=MAX_FRAME))
  assert.throws(()=>pack([new Uint8Array(MAX_FRAME).buffer]))
})

test('regroupement : un message abîmé est refusé',()=>{
  assert.equal(unpack(bytes(1,0,9,1)),null)
  assert.equal(unpack(bytes(7,0,0)),null)
  assert.equal(unpack(bytes(0,0)),null)
})

test('laissez-passer signé par Neon, vérifié par le relais',async()=>{
  const secret='relais-de-test'
  const p=relayPass(secret,'q-salle123','guest')
  const url=new URL(`wss://relais.example/parties/duo/${p.room}?role=${p.role}&exp=${p.exp}&sig=${p.sig}`)
  const read=readPass(url,p.room)
  assert.equal(await validPass(read,secret),true)
  assert.equal(await validPass({...read,role:'host'},secret),false)
  assert.equal(await validPass(read,'autre-secret'),false)
  assert.equal(await validPass(read,secret,(p.exp+1)*1000),false)
  assert.equal(readPass(url,'../x'),null)
})

test('RelayLink : un envoi toutes les 50 ms, dernier instantané seulement',async()=>{
  const sent=[]
  class FakeSocket{
    static OPEN=1
    readyState=1;bufferedAmount=0
    constructor(url){this.url=url;FakeSocket.last=this}
    send(frame){sent.push(frame)}
    close(){}
  }
  globalThis.WebSocket=FakeSocket
  globalThis.window={setTimeout}
  const {RelayLink}=await import('../../src/relayLink.ts')
  const inbox=[]
  const link=new RelayLink({url:'https://relais.example',room:'q-abc',role:'guest',exp:1,sig:'s'},m=>inbox.push(m))
  assert.match(FakeSocket.last.url,/^wss:\/\/relais\.example\/parties\/duo\/q-abc\?role=guest&exp=1&sig=s$/)
  for(let i=0;i<6;i++)link.send(bytes(i))
  link.send(bytes(70),true);link.send(bytes(71),true)
  await new Promise(r=>setTimeout(r,80))
  assert.equal(sent.length,1)
  assert.deepEqual(unpack(sent[0]).map(b=>new Uint8Array(b)[0]),[0,1,2,3,4,5,71])
  FakeSocket.last.onmessage({data:'{"relay":"peer","here":true}'})
  FakeSocket.last.onmessage({data:pack(['{"kind":"hello"}'])[0]})
  assert.deepEqual(inbox,['{"kind":"linked"}','{"kind":"hello"}'])
  link.close()
})
