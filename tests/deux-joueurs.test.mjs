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
import {quick,memoryQuickStore} from '../server/quick.mjs'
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
  assert.equal((await call({...create,mode:'coop'})).status,400)
  assert.equal((await call({...create,club:16})).status,400)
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

async function duoBrowser(t,plugins=[]){
  assert.ok(chrome,'Installer Chrome sur la machine de test ou définir CHROME_PATH.')
  const cacheDir=await mkdtemp(join(tmpdir(),'pg-duo-'))
  const server=await createServer({cacheDir,plugins,logLevel:'error',server:{fs:{allow:[process.cwd(),realpathSync('node_modules')]},host:'127.0.0.1',port:0,open:false,hmr:false}})
  t.after(async()=>{await server.close();await rm(cacheDir,{recursive:true,force:true})})
  await server.listen()
  const url=server.resolvedUrls.local[0]
  const browser=await chromium.launch({executablePath:chrome,headless:true,args:[...(process.platform==='darwin'?['--use-angle=metal']:[]),'--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  return {browser,url}
}

test('Duel local • choix automatique, clavier et manette, deux DualSense, deux Xbox, duo mixte et reconnexion', {timeout:120000}, async t=>{
  const {browser,url}=await duoBrowser(t,[{name:'duel-local',enforce:'pre',transform(code,id){
    if(id.endsWith('/src/main.ts'))return code.replace('duo.afterLoad()',`duo.afterLoad()
      window.localState=()=>({
        fixture:[club(0).name,club(1).name,game.stadium.name],shared:duo.shared,
        ready:count<=0, waiting:game.awaitingKickoff, ports:[controls.physicalPad?.index,duo.secondControls?.physicalPad?.index],
        gold:game.players[game.active]?.vz, cyan:game.players[game.secondActive]?.vz
      })
      window.localPenalty=()=>game.penalty(1)
      window.localFinish=()=>{game.score[0]=1;game.time=180;game.settleMatch()}`)
  }}])
  const page=await browser.newPage({locale:'fr-CM',viewport:{width:1120,height:740}})
  page.setDefaultTimeout(30000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
  await page.addInitScript(()=>{
    window.devices=[]
    window.attachPad=(index,ps)=>{
      const id=ps?'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)':'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)'
      window.devices[index]={index,id,mapping:'standard',connected:true,axes:[0,0,0,0],
        buttons:Array.from({length:ps?18:17},()=>({pressed:false,touched:false,value:0}))}
    }
    window.press=(port,button,on)=>{window.devices[port].buttons[button]={pressed:on,touched:on,value:+on}}
    navigator.getGamepads=()=>window.devices
  })
  await page.goto(url)
  await page.locator('#start:enabled').waitFor()
  const paused=()=>page.locator('body[data-view=pause]').waitFor({state:'attached'})
  const ports=(first,second)=>page.waitForFunction(([a,b])=>{
    const [one,two]=window.localState().ports
    return one===a&&two===b
  },[first,second])
  const run=async(flipped=false)=>{
    await page.waitForFunction(()=>window.localState().ready)
    assert.ok(await page.evaluate(()=>window.localState().waiting),'aucune passe déclenchée par la validation du menu')
    await page.evaluate(()=>{
      const [a,b]=window.localState().ports
      window.devices[a].axes[1]=-1
      window.devices[b].axes[1]=1
    })
    await page.waitForFunction(sign=>{
      const {gold,cyan}=window.localState()
      return gold*sign<-.1&&cyan*sign>.1
    },flipped?-1:1)
    await page.evaluate(()=>window.devices.forEach(p=>{if(p)p.axes[1]=0}))
  }
  async function checkTab(id){
    assert.equal(await page.evaluate(()=>document.activeElement.id),id)
    assert.equal(await page.getAttribute('#'+id,'aria-pressed'),'true')
  }
  const fixture=()=>page.locator('#pgFixture .pgSide>strong,#pgFixture .pgGround strong').allTextContents()
  const pad=button=>page.evaluate(async button=>{
    const frames=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    window.press(1,button,true)
    await frames()
    window.press(1,button,false)
    await frames()
  },button)
  // Échap reste prioritaire si le navigateur révèle une manette sur la même image.
  await page.click('#duo')
  await page.evaluate(()=>window.addEventListener('keydown',()=>window.attachPad(2,true),{capture:true,once:true}))
  await page.keyboard.press('Escape')
  await page.locator('#duoDesk').waitFor({state:'hidden',timeout:3000})
  await page.evaluate(()=>{window.devices=[]})
  await page.click('#clubs')
  await page.click('#pgFixture [data-swap]')
  await page.click('#pgFixture [data-row="2"][data-delta="1"]')
  const initial=await fixture()
  assert.equal((await page.textContent('#pgFixture [data-save]')).trim(),'Valider')
  await page.click('#pgFixture [data-save]')
  // Le premier appui peut révéler la manette après l’ouverture. Un choix
  // explicite du Wi-Fi reste prioritaire jusqu’à la prochaine ouverture.
  await page.click('#duo')
  await checkTab('duoWifi')
  await page.evaluate(()=>{window.attachPad(2,true);window.press(2,0,true)})
  await page.locator('#duoLocal:focus').waitFor()
  await page.evaluate(()=>window.press(2,0,false))
  await checkTab('duoLocal')
  await page.click('#duoWifi')
  await page.evaluate(()=>window.attachPad(1,false))
  await page.waitForFunction(()=>document.getElementById('duoPads').textContent.includes('Deux manettes'))
  await checkTab('duoWifi')
  await page.click('#duoCancel')
  await page.evaluate(()=>{window.devices[1]=null})
  await page.click('#duo')
  await checkTab('duoLocal')
  assert.match(await page.textContent('#duoPads'),/Manette connectée pour J2/)
  assert.equal(await page.locator('.duoTable [data-keycap="cross"]').count(),1)
  assert.match(await page.textContent('#duoGo'),/Choisir les équipes et le terrain/)
  await page.click('#duoGo')
  await page.locator('#pgFixture[open]').waitFor()
  assert.deepEqual(await fixture(),initial)
  assert.deepEqual(await page.locator('.pgSide h3>span:first-child').allTextContents(),['J1 · Or','J2 · Cyan'])
  assert.equal((await page.textContent('#pgFixture [data-save]')).trim(),'Lancer le match')
  assert.equal(await page.evaluate(()=>window.localState().shared),false)
  await page.click('#pgFixture [data-swap]')
  await page.keyboard.press('Escape')
  await page.locator('#duoDesk[open] #duoGo:focus').waitFor()
  assert.equal(await page.getAttribute('#duoLocal','aria-pressed'),'true')
  await page.keyboard.press('Enter')
  assert.deepEqual(await fixture(),initial,'les changements annulés restent isolés')
  for(const key of ['ArrowRight','ArrowDown','ArrowRight','ArrowDown','ArrowRight','ArrowDown'])await page.keyboard.press(key)
  const chosen=await fixture()
  for(let i=0;i<3;i++)assert.notEqual(chosen[i],initial[i])
  await page.keyboard.press('Enter')
  await ports(undefined,2)
  assert.deepEqual(await page.evaluate(()=>window.localState().fixture),chosen)
  await page.waitForFunction(()=>window.localState().ready)
  assert.ok(await page.evaluate(()=>window.localState().waiting))
  await page.keyboard.down('ArrowUp')
  await page.evaluate(()=>window.devices[2].axes[1]=1)
  await page.waitForFunction(()=>{
    const {gold,cyan}=window.localState()
    return gold<-.1&&cyan>.1
  })
  await page.keyboard.up('ArrowUp')
  await page.evaluate(()=>{window.devices[2].axes[1]=0;window.localPenalty()})
  await page.locator('.spotHelp:visible').waitFor()
  const help=await page.locator('.spotHelp [data-keycap]').evaluateAll(nodes=>nodes.map(n=>n.dataset.keycap))
  assert.deepEqual(help,['arrows','K','stick','cross'])
  await page.keyboard.press('Escape')
  await paused()
  await page.click('#leave')
  for(const [first,second] of [[true,true],[false,false],[true,false]]){
    await page.evaluate(([a,b])=>{
      window.devices=[null,null,null,null]
      window.attachPad(1,a)
      window.attachPad(3,b)
    },[first,second])
    await page.click('#duo')
    await checkTab('duoLocal')
    assert.match(await page.textContent('#duoPads'),/Deux manettes/)
    const icons=await page.locator('.duoTable [data-keycap]').evaluateAll(nodes=>nodes.map(n=>n.dataset.keycap))
    assert.deepEqual(icons,['stick','stick',...(first?['cross','circle','L1']:['A','B','LB']),
      ...(second?['cross','circle','L1']:['A','B','LB']),...(first?['square','triangle']:['X','Y']),
      ...(second?['square','triangle']:['X','Y']),first?'R2':'RT',second?'R2':'RT'])
    await pad(13)
    await page.locator('#duoGo:focus').waitFor()
    await pad(0)
    await page.locator('#pgFixture[open]').waitFor()
    if(first&&second){
      await pad(15)
      assert.notDeepEqual(await fixture(),chosen)
      await pad(1)
      await page.locator('#duoDesk[open] #duoGo:focus').waitFor()
      await pad(0)
    }
    assert.deepEqual(await fixture(),chosen)
    await pad(12)
    await page.locator('#pgFixture [data-save]:focus').waitFor()
    await pad(0)
    await ports(1,3)
    assert.deepEqual(await page.evaluate(()=>window.localState().fixture),chosen)
    await run()
    if(first!==second){
      await page.evaluate(()=>{window.devices[3]=null})
      await paused()
      await ports(1,undefined)
      await page.evaluate(()=>{window.attachPad(0,false);window.press(0,9,true)})
      await ports(1,0)
      assert.equal(await page.getAttribute('body','data-view'),'pause')
      await page.evaluate(()=>window.press(0,9,false))
      await page.click('#continue')
      await page.evaluate(()=>window.localFinish())
      const rematch=page.locator('#pgAgain')
      await rematch.waitFor()
      // Croix et A sur la même image doivent compter comme deux votes.
      await page.evaluate(()=>{window.press(1,0,true);window.press(0,0,true)})
      await rematch.waitFor({state:'hidden',timeout:5000})
      await page.evaluate(()=>{window.press(1,0,false);window.press(0,0,false)})
      await ports(1,0)
      await run(true)
      assert.match(await page.textContent('#duoBadge'),/^J1/)
    }
    await page.evaluate(()=>window.press(window.localState().ports[1],9,true))
    await paused()
    await page.evaluate(()=>{window.devices[1]=null})
    await ports(undefined,first===second?3:0)
    assert.equal(await page.getAttribute('body','data-view'),'pause')
    await page.click('#leave')
  }
  await page.evaluate(()=>{window.devices=[]})
  await page.click('#duo')
  await checkTab('duoWifi')
  assert.deepEqual(errors,[])
})

test('Deux navigateurs • invitations et coups d’envoi en anglais et en français dans les deux modes', {timeout:120000}, async t=>{
  const {browser,url}=await duoBrowser(t)
  const a=await browser.newPage({locale:'en-GB',viewport:{width:1120,height:740}})
  const b=await browser.newPage({locale:'fr-CM',viewport:{width:850,height:390},hasTouch:true})
  await a.addInitScript(()=>{if(!localStorage.getItem('pg.language'))localStorage.setItem('pg.language','en')})
  const capture=async(page,stage)=>{
    if(process.env.PG_DUO_CAPTURE!=='1')return
    await page.mouse.move(1,1)
    await page.waitForTimeout(250)
    await page.screenshot({path:'docs/renders/deux-joueurs/apres/'+stage+'.png'})
  }
  const errors=[]
  for(const page of [a,b]){
    // Les sessions réseau démarrent au clavier et au tactile, même quand
    // les deux manettes du duel local sont branchées sur la machine de test.
    await page.addInitScript(()=>{navigator.getGamepads=()=>[]})
    page.setDefaultTimeout(25000)
    page.on('pageerror',e=>errors.push(e.message))
  }
  async function menu(page,mini=false){
    await page.goto(url)
    await page.locator('#start:enabled').waitFor()
    assert.equal(await page.getAttribute('html','lang'),page===a?'en':'fr')
    assert.equal(await page.textContent('#rule'),'La Santé')
    if(mini){
      await page.click('#rules [data-step="1"]')
      assert.equal(await page.textContent('#rule'),'Petit Poto')
    }
    await page.click('#duo')
    assert.equal(await page.textContent('#duoTitle'),page===a?'Two players':'Deux joueurs')
    await inspect(page)
    assert.equal(await page.getAttribute('#duoWifi','aria-pressed'),'true')
    assert.equal(await page.textContent('#duoJoin'),page===a?'Join':'Rejoindre')
    await inspect(page)
  }
  async function kickoff(title){
    const mini=title==='Petit Poto'
    for(const page of [a,b]){
      await page.locator('body.duoPlay[data-view=play]').waitFor({state:'attached'})
      assert.equal((await page.textContent('#timer')).replace(/\s+/g,' '),title+' · 3:00')
      assert.equal(await page.textContent('.score sup'),page===a?'GOLD':'OR')
      assert.match(await page.textContent('#teamSize'),page===a?
        (mini?/No keeper/:/1 keeper/):(mini?/Sans gardien/:/1 gardien/))
    }
  }
  await Promise.all([menu(a),menu(b)])
  await capture(a,'01-creer-rejoindre')
  await b.context().setOffline(true)
  await b.locator('#duoJoin:disabled').waitFor()
  assert.match(await b.innerText('#duoHint'),/Connecte-toi à Internet/)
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
    if(method!=='code')await menu(a,method==='list')
    await a.click('#duoOffer')
    await a.locator('#duoQR').waitFor()
    const code=await a.innerText('#duoCode')
    assert.match(code,codeFormat)
    assert.match(await a.textContent('#duoExplain'),/tap Join or scan this QR code/)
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
      assert.equal(await page.locator('#duoClubs button').count(),16)
      assert.equal(await page.textContent('#duoSide'),page===a?'Head-to-head · Player 1 · Gold':'Face à face · Joueur 2 · Cyan')
      await inspect(page)
    }))
    if(method==='code'){
      await a.click('#duoClubs button[value="1"]')
      await b.click('#duoClubs button[value="2"]')
      await kickoff('La Santé')
    }
    if(method==='qr')await b.click('#duoCancel')
  }
  await capture(b,'04-equipes')
  await b.click('#duoClubs button[value="11"]')
  await a.click('#duoClubs button[value="11"]')
  await b.locator('#duoClubs button[value="11"]:disabled:not([aria-pressed])').waitFor()
  await b.click('#duoClubs button[value="12"]')
  await kickoff('Petit Poto')
  assert.deepEqual(errors,[])
})

test('Face à face • terrain pendant la recherche, retour, IA et adversaire trouvé', {timeout:120000}, async t=>{
  const {browser,url}=await duoBrowser(t)
  const a=await browser.newPage({locale:'fr-CM',viewport:{width:1280,height:800}})
  const b=await browser.newPage({locale:'en-GB',viewport:{width:844,height:390},hasTouch:true})
  await b.addInitScript(()=>{if(!localStorage.getItem('pg.language'))localStorage.setItem('pg.language','en')})
  const capture=async(page,name)=>{
    if(!process.env.PG_WARMUP_CAPTURE)return
    await page.mouse.move(1,1)
    await page.waitForTimeout(350)
    await page.screenshot({path:join(process.env.PG_WARMUP_CAPTURE,name+'.png')})
  }
  const errors=[],peers=[]
  const api=quick(memoryQuickStore(),'test',{url:'https://relay.invalid',secret:'test'})
  let offline=false
  for(const page of [a,b]){
    // Les sessions réseau démarrent au clavier et au tactile, même quand
    // les deux manettes du duel local sont branchées sur la machine de test.
    await page.addInitScript(()=>{navigator.getGamepads=()=>[]})
    page.setDefaultTimeout(25000)
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/api/quick',async route=>{
      const body=route.request().postDataJSON()
      if(offline)return route.fulfill({status:503,json:{}})
      const headers={origin:'https://play.invalid',host:'play.invalid','content-type':'application/json','x-vercel-forwarded-for':page===a?'203.0.113.1':'203.0.113.2'}
      const res={setHeader(){},end(data){this.json=JSON.parse(data)}}
      await api({method:'POST',headers,body},res)
      await route.fulfill({status:res.statusCode,json:res.json})
    })
    // Le protocole et les trames sont ceux du jeu. Seul le transport reste local.
    await page.routeWebSocket('wss://relay.invalid/**',ws=>{
      peers.push(ws)
      if(peers.length===2){
        assert.equal(new URL(ws.url()).pathname,new URL(peers[0].url()).pathname)
        for(const [i,p] of peers.entries()){
          p.onMessage(packet=>peers[1-i].send(packet))
          p.send(JSON.stringify({relay:'peer',here:true}))
        }
      }
    })
  }
  const open=async page=>{
    await page.goto(url)
    await page.locator('#start:enabled').waitFor()
    await page.locator('.launch #duo').waitFor()
    await page.locator('#tools #train').waitFor()
    await capture(page,page===a?'home':'home-phone')
    await page.click('#duo')
    assert.equal(await page.locator('#duoCoop, .duoModes').count(),0)
    assert.deepEqual(await page.locator('#duoSelect .duoTabs button').evaluateAll(tabs=>tabs.map(t=>t.id)),['duoWifi','duoOnline','duoLocal'])
    assert.equal(await page.evaluate(()=>document.activeElement.id),'duoWifi')
    assert.equal(await page.isVisible('#duoLan'),true)
  }
  const fits=async page=>{
    const overflow=await page.locator('#duoDesk').evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
    assert.deepEqual(overflow,[0,0])
  }
  const waiting=async page=>{
    await page.click('#duoOnline')
    await page.click('#duoFind')
    await page.locator('#duoWarmup').waitFor()
    for(const id of ['#duoDesk','#timer','.score','#overlay'])assert.equal(await page.isVisible(id),false)
    assert.equal(await page.isVisible('#warmupCpu'),true)
  }
  const left=()=>a.waitForResponse(res=>res.url().endsWith('/api/quick')&&res.request().postDataJSON().action==='leave'&&res.status()===200)
  await open(a)
  await capture(a,'wifi')
  await fits(a)
  await a.keyboard.press('ArrowRight')
  assert.equal(await a.evaluate(()=>document.activeElement.id),'duoOnline')
  await a.keyboard.press('ArrowRight')
  assert.equal(await a.evaluate(()=>document.activeElement.id),'duoLocal')
  await a.keyboard.press('Enter')
  await a.locator('#duoShared').waitFor()
  await capture(a,'local')
  await fits(a)
  await a.setViewportSize({width:696,height:768})
  await capture(a,'local-small')
  await fits(a)
  await a.setViewportSize({width:1280,height:800})
  await a.click('#duoGo')
  await a.locator('#pgFixture[open]').waitFor()
  await capture(a,'local-fixture')
  await a.click('#pgFixture [data-close]')
  await a.locator('#duoDesk[open] #duoGo:focus').waitFor()
  await a.click('#duoGo')
  await a.click('#pgFixture [data-save]')
  await a.locator('body.duoPlay[data-view=play]').waitFor({state:'attached'})
  await open(a)
  await a.bringToFront()
  await a.evaluate(()=>{
    window.pad={id:'DualSense Wireless Controller',index:0,connected:true,mapping:'standard',
      axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))}
    navigator.getGamepads=()=>[window.pad]
  })
  const press=async (index,until)=>{
    await a.evaluate(i=>{window.pad.buttons[i].pressed=true},index)
    await a.waitForSelector(until)
    await a.evaluate(i=>{window.pad.buttons[i].pressed=false},index)
  }
  await a.waitForSelector('#duoLocal:focus')
  await press(14,'#duoOnline:focus')
  await press(0,'#duoNet:visible')
  await a.evaluate(()=>{navigator.getGamepads=()=>[]})
  await waiting(a)
  await capture(a,'warmup')
  const name=await a.textContent('#activeName')
  await a.keyboard.press('KeyJ')
  await a.waitForFunction(n=>document.getElementById('activeName').textContent!==n,name)
  await Promise.all([left(),a.keyboard.press('Escape')])
  await a.locator('#duoDesk[open] #duoFind').waitFor()
  offline=true
  await a.click('#duoFind')
  await a.locator('#warmupRetry').waitFor()
  await capture(a,'failed')
  offline=false
  await a.evaluate(()=>{navigator.getGamepads=()=>[window.pad]})
  await a.waitForSelector('#warmupRetry [data-keycap="L3"]')
  await press(10,'#duoWarmup:not(.failed) #warmupCpu [data-keycap="L2"]')
  await a.locator('#warmupRetry').waitFor({state:'hidden'})
  await a.evaluate(()=>{navigator.getGamepads=()=>[]})
  await a.waitForSelector('#warmupCpu [data-keycap="enter"]')
  await Promise.all([left(),a.keyboard.press('Enter')])
  assert.equal(await a.isVisible('#duoWarmup'),false)
  assert.equal(await a.isVisible('#timer'),true)
  assert.equal(await a.locator('body.duoPlay').count(),0)
  await open(a)
  await open(b)
  await capture(b,'phone-wifi')
  await fits(b)
  await b.click('#duoLocal')
  await capture(b,'phone-local')
  await fits(b)
  await b.click('#duoOnline')
  await capture(b,'phone-online')
  await fits(b)
  await waiting(b)
  await b.locator('#touch #stick').waitFor()
  await capture(b,'phone-warmup')
  await b.setViewportSize({width:390,height:844})
  await capture(b,'portrait')
  const card=await b.locator('#activeCard').boundingBox()
  const cpu=await b.locator('#warmupCpu').boundingBox()
  assert.ok(card.x+card.width<cpu.x||card.y>cpu.y+cpu.height)
  await b.setViewportSize({width:844,height:390})
  await a.click('#duoOnline')
  await a.click('#duoFind')
  for(const page of [a,b]){
    await page.locator('#duoTeams').waitFor()
    assert.equal(await page.isVisible('#duoWarmup'),false)
    await page.click('#duoClubs button[value="'+(page===a?1:0)+'"]')
  }
  for(const page of [a,b]){
    await page.locator('body.duoPlay[data-view=play]').waitFor({state:'attached'})
    assert.equal(await page.isVisible('#duoWarmup'),false)
    assert.equal(await page.textContent('#us'),'0')
    assert.equal(await page.textContent('#them'),'0')
  }
  assert.deepEqual(errors,[])
})
