// Exécuter après npm run portable. Le navigateur démarre hors connexion.
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:[...(process.platform==='darwin'?['--use-angle=metal']:[]),'--enable-webgl','--no-first-run']})
const target=process.argv[2]
if(target)mkdirSync(target,{recursive:true})
try {
  for(const [width,height,hasTouch] of [[1280,800,false],[844,390,true],[390,844,true]]){
    const page=await browser.newPage({locale:'fr-CM',viewport:{width,height},hasTouch,isMobile:hasTouch,offline:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('HTTP '+r.url().slice(0,60))})
    await page.addInitScript(()=>{
      // Ces scénarios pilotent le clavier et le tactile, même avec une manette connectée.
      navigator.getGamepads=()=>[]
      // Observer le contexte du jeu sans le démarrer à sa place.
      window.AudioContext=class extends AudioContext {
        constructor(...args){super(...args);window.pgAudio=this}
      }
    })
    await page.goto(pathToFileURL(resolve('portable/Petit-Poto.html')).href)
    const start=page.locator('#start:enabled')
    const sound=page.locator('#sound')
    const toggleSound=()=>hasTouch?sound.tap():sound.click()
    async function checkSound(on){
      assert.equal(await sound.getAttribute('aria-label'),on?'Couper le son':'Activer le son')
      assert.equal(await sound.locator('use').getAttribute('href'),on?'#speaker':'#silent')
    }
    await start.waitFor({timeout:20000})
    await checkSound(true)
    if(target&&!hasTouch){
      await page.locator('#loader').waitFor({state:'hidden'})
      await page.screenshot({path:resolve(target,'Accueil.png')})
    }
    const files=await page.evaluate(()=>Object.keys(window.__pg))
    assert.ok(files.includes('chez-djess.webp'))
    assert.equal(files.filter(name=>name.startsWith('tribunes/')).length,150)
    assert.deepEqual(files.filter(name=>name.startsWith('models/')).sort(),['models/anims.glb','models/motion.glb','models/town.glb'])
    assert.deepEqual(files.filter(name=>name.startsWith('cup/')).sort(),['cup/spin.webp','cup/trophy.webp','cup/trophy_tchin-tchin.glb'])
    assert.deepEqual(files.filter(name=>name.startsWith('maracana/')).sort(),['maracana/trophy.glb'])
    await page.click('#cup')
    await page.waitForFunction(()=>document.querySelector('.cupHero img')?.naturalWidth>0)
    await page.click('[data-act="draw"]')
    assert.equal(await page.locator('.cupGame').count(),15)
    await page.click('#cupDesk [data-act="back"]')
    const rule=page.locator('#rule'),next=page.locator('#rules [data-step="1"]')
    assert.equal(await rule.textContent(),'La Santé')
    for(const title of ['Petit Poto','La Santé']){
      if(hasTouch)await next.tap()
      else await next.click()
      assert.equal(await rule.textContent(),title)
    }
    if(hasTouch)await start.tap()
    else await start.click()
    await page.waitForTimeout(4300)
    assert.equal(await page.evaluate(()=>window.pgAudio?.state),'running')
    await page.keyboard.down('ArrowRight')
    await page.waitForTimeout(620)
    await page.keyboard.up('ArrowRight')
    const suffix=hasTouch?'-'+width:''
    if(target)await page.screenshot({path:resolve(target,'Match'+suffix+'.png')})
    const button=page.locator('#pause')
    if(hasTouch)await button.tap({timeout:6000})
    else await button.click({timeout:6000})
    await page.waitForTimeout(475)
    if(target)await page.screenshot({path:resolve(target,'Pause'+suffix+'.png')})
    const players=page.locator('[data-pause-player]')
    assert.equal(await players.count(),8)
    if(width<500)await page.locator('#tabPlayers').tap()
    await players.first().waitFor({state:'visible',timeout:3000})
    if(width<500&&target)await page.screenshot({path:resolve(target,'Equipe'+suffix+'.png')})
    await page.keyboard.press('Escape')
    await players.first().waitFor({state:'hidden',timeout:3000})
    await toggleSound()
    await checkSound(false)
    assert.equal(await page.evaluate(()=>localStorage.getItem('pg.sound')),'off')
    await page.reload()
    await start.waitFor({timeout:20000})
    await checkSound(false)
    await toggleSound()
    await checkSound(true)
    await page.waitForFunction(()=>window.pgAudio?.state==='running',null,{timeout:5000})
    assert.deepEqual(errors,[])
    await page.close()
    console.log(width+' × '+height+' · coupe, jeu, pause, 8 fiches, reprise et son hors connexion OK')
  }
}finally{await browser.close()}
