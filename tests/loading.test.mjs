import {test} from 'node:test'
import assert from 'node:assert/strict'
import {modelStreams} from '../src/streams.ts'
import {readFileSync} from 'node:fs'

test('progression proportionnelle aux octets, URL blob et réseau sans Content-Length',async()=>{
 const values=[]
 const read=modelStreams(['a','b'],path=>'data:application/octet-stream,'+(path==='models/a'?'ab':'abcdefgh'),n=>values.push(n),{a:2,b:8})
 await read('a')
 assert.deepEqual(values,[20])
 await read('b')
 assert.deepEqual(values,[20,100])
 await assert.rejects(modelStreams(['a'],()=>'data:,z',()=>{},{a:4})('a'))
})
test('le chargement ne comporte aucun portrait',()=>{
 const html=readFileSync('index.html','utf8').split('id="loader"')[1].split('</section>')[0]
 assert.doesNotMatch(html,/greens|reds|portrait/)
 assert.match(html,/progressbar/)
 assert.match(html,/id="spin"/)
})
