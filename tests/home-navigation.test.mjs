import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,realpathSync} from 'node:fs'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
import {homeItems,navigateHome} from '../src/ui/homeNavigation.ts'

test('Accueil • chaque ligne se parcourt dans les deux sens, même sans plein écran',()=>{
  // Le bandeau du profil (plan produit, phase 1) ouvre la colonne de jeu.
  const path=['careerStrip','clubs','rules','levels','start','duo','cup','roster','train','guide','sound','fullscreen','dusk']
  assert.deepEqual(homeItems,path)
  for(const items of [path,path.filter(id=>id!=='fullscreen')]){
    for(const [i,id] of items.entries()){
      const next=items[(i+1)%items.length]
      assert.deepEqual(navigateHome(id,0,1,false,items),{focus:next})
      assert.deepEqual(navigateHome(next,0,-1,false,items),{focus:id})
    }
  }
})

test('Accueil • raccourcis latéraux, réglages et validation',()=>{
  for(const [from,to] of [['clubs','roster'],['start','duo'],['roster','train'],['train','guide']]){
    assert.deepEqual(navigateHome(from,1,0,false),{focus:to})
    assert.deepEqual(navigateHome(to,-1,0,false),{focus:from})
  }
  for(const [row,id] of ['rules','levels'].entries()){
    for(const delta of [-1,1])assert.deepEqual(navigateHome(id,delta,0,false),{row,delta})
    assert.deepEqual(navigateHome(id,0,0,true),{row,delta:1})
  }
  assert.deepEqual(navigateHome('start',0,0,true),{activate:'start'})
  const noFull=homeItems.filter(id=>id!=='fullscreen')
  assert.deepEqual(navigateHome('sound',1,0,false,noFull),{focus:'dusk'})
})

test('Accueil • continuité clavier, souris et DualSense simulée dans Chromium',{timeout:120000},async t=>{
  const chrome=[process.env.CHROME_PATH,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',chromium.executablePath()].find(p=>p&&existsSync(p))
  assert.ok(chrome,'Installer Chrome ou définir CHROME_PATH.')
  const cacheDir=await mkdtemp(join(tmpdir(),'pg-home-'))
  const server=await createServer({cacheDir,logLevel:'error',server:{fs:{allow:[process.cwd(),realpathSync('node_modules')]},host:'127.0.0.1',port:0,open:false,hmr:false}})
  t.after(async()=>{await server.close();await rm(cacheDir,{recursive:true,force:true})})
  await server.listen()
  const browser=await chromium.launch({executablePath:chrome,headless:true,args:[...(process.platform==='darwin'?['--use-angle=metal']:[]),'--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  const page=await browser.newPage({locale:'fr-CM',viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
    window.pad={id:'DualSense Wireless Controller (STANDARD GAMEPAD)',mapping:'standard',index:0,connected:true,
      axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))}
    navigator.getGamepads=()=>window.usePad?[window.pad]:[]
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.locator('#start:enabled').waitFor()
  const active=()=>page.evaluate(()=>[document.activeElement?.id,...Array.from(document.querySelectorAll('.focused'),e=>e.id)])
  async function key(k,id){
    await page.keyboard.press(k)
    assert.deepEqual(await active(),[id,id],k+' → '+id)
  }
  async function close(id){
    await page.keyboard.press('Escape')
    await page.locator('#'+id+':focus.focused').waitFor({timeout:5000})
  }
  const mode=()=>page.textContent('#rule')
  const level=()=>page.getAttribute('[data-level][aria-pressed=true]','data-level')
  const rule=await mode(),difficulty=await level()
  const items=await page.evaluate(items=>items.filter(id=>!document.getElementById(id).hidden),homeItems)
  for(const id of items)await key('Tab',id)
  await page.keyboard.press('Tab')
  assert.equal(await page.locator('.credits a:first-child:focus').count(),1)
  for(const id of [...items].reverse())await key('Shift+Tab',id)
  await key('ArrowRight','roster')
  await key('ArrowLeft','clubs')
  await page.keyboard.press('Enter')
  await page.locator('#pgFixture[open]').waitFor()
  await close('clubs')
  await key('ArrowDown','rules')
  assert.equal(await mode(),rule)
  await page.keyboard.press('Enter')
  await page.locator('#matchSettings[open]').waitFor()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.textContent('#msSeconds output'),'3:30')
  await close('rules')
  assert.match(await page.textContent('#desc'),/^3 min/)
  await page.click('#editRules')
  await page.click('#msSeconds .msEnable')
  assert.equal(await page.textContent('#msSeconds output'),'Libre')
  assert.equal(await page.textContent('#msGoals output'),'3')
  assert.ok(await page.isDisabled('#msHalves'))
  assert.ok(await page.isDisabled('#msPenalties'))
  await page.click('#msGoals [data-step="-1"]')
  await page.click('#msApply')
  assert.equal(await page.textContent('#desc'),'2 buts')
  await key('ArrowRight','rules')
  assert.notEqual(await mode(),rule)
  await key('ArrowLeft','rules')
  assert.equal(await mode(),rule)
  await key('ArrowDown','levels')
  assert.equal(await level(),difficulty)
  await key('ArrowRight','levels')
  assert.notEqual(await level(),difficulty)
  await key('ArrowLeft','levels')
  assert.equal(await level(),difficulty)
  for(const id of ['start','duo','cup','roster','train','guide'])await key('ArrowDown',id)
  await page.keyboard.press('Enter')
  await page.locator('#overlay.manual:not([hidden])').waitFor()
  await close('guide')
  await page.click('[data-level="2"]')
  assert.equal(await level(),'2')
  await key('Tab','start')
  await page.click('[data-step="1"]')
  await key('ArrowDown','levels')
  await page.click('#duo')
  await close('duo')
  await page.click('#cup')
  await close('cup')
  await page.click('#train')
  await page.click('#pause')
  await page.click('#leave')
  assert.deepEqual(await active(),['train','train'])
  await page.click('#roster')
  await page.click('#return')
  assert.deepEqual(await active(),['roster','roster'])
  async function pad(button,expected){
    await page.evaluate(async button=>{
      window.usePad=true
      const frames=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      if(button==='stick')window.pad.axes[1]=1
      else window.pad.buttons[button].pressed=true
      await frames()
      window.pad.axes[1]=0
      for(const b of window.pad.buttons)b.pressed=false
      await frames()
    },button)
    if(expected)assert.deepEqual(await active(),[expected,expected],String(button)+' → '+expected)
  }
  await pad(14,'clubs')
  await pad(0)
  await page.locator('#pgFixture[open]').waitFor()
  await pad(1,'clubs')
  await pad('stick','rules')
  await pad(14,'rules')
  assert.equal(await mode(),rule)
  await pad(0)
  await page.locator('#matchSettings[open]').waitFor()
  await pad(13)
  await pad(0)
  assert.equal(await page.textContent('#msSeconds output'),'3:00')
  await pad(1,'rules')
  assert.equal(await page.textContent('#desc'),'2 buts')
  await pad(13,'levels')
  await pad(14,'levels')
  assert.equal(await level(),'1')
  for(const id of ['start','duo','cup','roster'])await pad(13,id)
  await pad(0)
  await page.locator('#lineup:not([hidden])').waitFor()
  await pad(1,'roster')
  assert.deepEqual(errors,[])
})
