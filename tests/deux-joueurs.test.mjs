import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,realpathSync} from 'node:fs'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import QR from 'qrcode'
import {memoryStore} from '../server/local.mjs'
import {invitations} from '../server/invitations.mjs'
import {codeFormat} from '../src/invitation.ts'

const sdp='v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\na=fingerprint:sha-256 AB:CD\r\n'
const create={action:'create',sdp,club:0,mode:'versus'}
const client=route=>async(body,ip='203.0.113.10',origin='https://play.invalid')=>{
  const headers={origin,host:'play.invalid','content-type':'application/json','x-vercel-forwarded-for':ip}
  let payload
  const res={setHeader(){},end:data=>{payload=JSON.parse(data)}}
  await route({headers,method:'POST',body},res)
  return {status:res.statusCode,...payload}
}

test('Découverte limitée au réseau, réponse unique et confidentielle, annulation et expiration',async()=>{
  let now=0
  const store=memoryStore(()=>now)
  const host=client(invitations(store,'test'))
  const guest=client(invitations(store,'test'))
  const {code,key,status}=await host(create)
  assert.equal(status,201)
  assert.match(code,codeFormat)
  assert.deepEqual((await guest({action:'list'})).rooms,[{code,club:0,mode:'versus'}])
  assert.deepEqual((await guest({action:'list'},'203.0.113.11')).rooms,[])
  assert.equal((await guest({action:'offer',code},'203.0.113.11')).status,403)
  assert.equal((await guest({action:'offer',code})).sdp,sdp)
  assert.equal((await guest({action:'poll',code,key:'autre'})).status,403)
  assert.equal((await guest({action:'close',code})).status,403)
  const answers=await Promise.all([1,2].map(()=>guest({action:'answer',code,sdp})))
  assert.deepEqual(answers.map(a=>a.status).sort(),[200,409])
  assert.deepEqual((await guest({action:'list'})).rooms,[])
  assert.equal((await host({action:'poll',code,key})).sdp,sdp)
  assert.equal((await host({action:'close',code,key})).status,200)
  assert.equal((await guest({action:'offer',code})).status,404)
  const next=await host(create,'2001:db8:1:2::1')
  assert.equal((await guest({action:'list'},'2001:db8:1:2::2')).rooms[0].code,next.code)
  now+=120001
  assert.equal((await host({action:'poll',code:next.code,key:next.key},'2001:db8:1:2::1')).status,404)
})

test('Refus des requêtes tierces, des médias et des relais, limites et stockage requis',async()=>{
  const call=client(invitations(memoryStore(),'test'))
  assert.equal((await call(create,undefined,'https://elsewhere.invalid')).status,403)
  assert.equal((await call({...create,sdp:sdp+'m=audio 9 RTP\r\n'})).status,400)
  assert.equal((await call({...create,sdp:sdp+'a=candidate:1 1 udp 1 203.0.113.1 5000 typ relay\r\n'})).status,400)
  assert.equal((await call({...create,sdp:sdp+'x'.repeat(17000)})).status,400)
  for(let i=0;i<12;i++)assert.equal((await call(create)).status,201)
  assert.equal((await call(create)).status,429)
  assert.equal((await client(invitations(null))(create)).status,503)
})

async function inspect(page){
  const text=await page.locator('#duoDesk').evaluate(d=>[d.innerText,...[...d.querySelectorAll('input,textarea,button')].filter(e=>e.offsetWidth).flatMap(e=>[e.value,e.placeholder,e.title,e.getAttribute('aria-label')])].join(' '))
  assert.doesNotMatch(text,/\b(?:\d{1,3}\.){3}\d{1,3}\b|\b(?:[0-9a-f]{1,4}:){3,}|::[\da-f]|:\d{2,5}\b|\b(?:port|terminal|npm|node|serveur|WebRTC|WebSocket|localhost|copier|coller|installer|commande)\b|https?:|[a-z\d_+~/-]{21,}/i)
}
const chrome=[process.env.CHROME_PATH,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',chromium.executablePath()].find(p=>p&&existsSync(p))

test('Deux navigateurs • liste, code, QR, équipes et coup d’envoi sans réglage réseau', {timeout:120000}, async t=>{
  assert.ok(chrome,'Installer Chrome sur la machine de test ou définir CHROME_PATH.')
  const cacheDir=await mkdtemp(join(tmpdir(),'pg-duo-'))
  t.after(()=>rm(cacheDir,{recursive:true,force:true}))
  const server=await createServer({cacheDir,logLevel:'error',server:{fs:{allow:[process.cwd(),realpathSync('node_modules')]},host:'127.0.0.1',port:0,open:false}})
  t.after(()=>server.close())
  await server.listen()
  const url=server.resolvedUrls.local[0]
  const browser=await chromium.launch({executablePath:chrome,headless:true,args:[...(process.platform==='darwin'?['--use-angle=metal']:[]),'--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  const a=await browser.newPage({viewport:{width:1120,height:740}})
  const b=await browser.newPage({viewport:{width:850,height:390},hasTouch:true})
  const capture=async(page,stage)=>{
    if(process.env.PG_DUO_CAPTURE!=='1')return
    await page.mouse.move(1,1)
    await page.waitForTimeout(250)
    await page.screenshot({path:'docs/renders/deux-joueurs/apres/'+stage+'.png'})
  }
  const errors=[]
  for(const page of [a,b]){
    page.setDefaultTimeout(25000)
    page.on('pageerror',e=>errors.push(e.message))
  }
  async function menu(page){
    await page.goto(url)
    await page.locator('#start:enabled').waitFor()
    await page.click('#duo')
    await inspect(page)
    await page.click('#duoWifi')
    await inspect(page)
  }
  await Promise.all([menu(a),menu(b)])
  await capture(a,'01-creer-rejoindre')
  await b.context().setOffline(true)
  await b.locator('#duoJoin:disabled').waitFor()
  assert.match(await b.innerText('#duoHint'),/Internet/)
  await inspect(b)
  await b.context().setOffline(false)
  await b.click('#duoJoin')
  await inspect(b)
  await b.fill('#duoText','ZZZZZZ')
  await b.click('#duoSubmit')
  await b.locator('#duoMessage:text("Code introuvable")').waitFor()
  await inspect(b)
  await b.click('#duoCancel')
  for(const method of ['code','qr','list']){
    if(method!=='code')await menu(a)
    await a.click('#duoOffer')
    await a.locator('#duoQR').waitFor()
    const code=await a.innerText('#duoCode')
    assert.match(code,codeFormat)
    await inspect(a)
    if(method==='qr'){
      const invitation=url+'#partie='+code
      const {modules}=QR.create(invitation)
      const pixels=await a.locator('#duoQR').evaluate((canvas,size)=>{
        const ctx=canvas.getContext('2d'),step=canvas.width/(size+8)
        return Array.from({length:size*size},(_,i)=>
          +!ctx.getImageData((i%size+4.5)*step,(Math.floor(i/size)+4.5)*step,1,1).data[0])
      },modules.size)
      assert.deepEqual(pixels,Array.from(modules.data))
      await b.goto('about:blank')
      await b.goto(invitation)
      await b.locator('#duoDesk[open]').waitFor()
    }else{
      if(method==='list'){
        await capture(a,'02-invitation')
        await menu(b)
      }else{
        await b.click('#duo')
        await b.click('#duoWifi')
      }
      await b.click('#duoJoin')
      if(method==='list'){
        await b.locator('#duoRooms button').waitFor()
        assert.ok((await b.innerText('#duoRooms')).includes(code))
        await inspect(b)
        await capture(b,'03-parties')
        await b.click('#duoRooms button')
      }else{
        await b.fill('#duoText',code.toLowerCase())
        await inspect(b)
        await b.click('#duoSubmit')
      }
    }
    await Promise.all([a,b].map(async page=>{
      try{await page.locator('#duoTeams').waitFor()}catch(error){
        console.error(method,page===a?'hôte':'invité',await page.locator('#duoMessage').innerText(),errors)
        throw error
      }
      assert.equal(await page.locator('#duoClubs button').count(),11)
      await inspect(page)
    }))
    if(method!=='list')await b.click('#duoCancel')
  }
  await capture(b,'04-equipes')
  await b.click('#duoClubs button[value="4"]')
  await a.click('#duoClubs button[value="4"]')
  await b.locator('#duoClubs button[value="4"]:disabled:not([aria-pressed])').waitFor()
  await b.click('#duoClubs button[value="8"]')
  for(const page of [a,b])await page.locator('body.duoPlay[data-view=play]').waitFor({state:'attached'})
  assert.deepEqual(errors,[])
})
