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
    await page.goto(pathToFileURL(resolve('portable/Petit-Goal.html')).href)
    const start=page.locator('#start:enabled')
    await start.waitFor({timeout:20000})
    assert.equal(await page.locator('#sound').getAttribute('aria-label'),'Activer le son')
    const files=await page.evaluate(()=>Object.keys(window.__pg))
    assert.equal(files.filter(name=>name.startsWith('tribunes/')).length,150)
    assert.deepEqual(files.filter(name=>name.startsWith('models/')).sort(),['models/anims.glb','models/motion.glb','models/town.glb'])
    assert.deepEqual(files.filter(name=>name.startsWith('cup/')).sort(),['cup/spin.webp','cup/trophy.glb','cup/trophy.webp'])
    await page.click('#cup')
    await page.waitForFunction(()=>document.querySelector('.cupHero img')?.naturalWidth>0)
    await page.click('[data-act="draw"]')
    assert.equal(await page.locator('.cupGame').count(),7)
    await page.click('#cupDesk [data-act="back"]')
    const rule=page.locator('#rule'),next=page.locator('#rules [data-step="1"]')
    assert.equal(await rule.textContent(),'La Santé')
    for(const title of ['Petit Goal','La Santé']){
      if(hasTouch)await next.tap()
      else await next.click()
      assert.equal(await rule.textContent(),title)
    }
    if(hasTouch)await start.tap()
    else await start.click()
    await page.waitForTimeout(4300)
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
    assert.deepEqual(errors,[])
    await page.close()
    console.log(width+' × '+height+' · coupe, jeu, pause, 8 fiches et reprise hors connexion OK')
  }
}finally{await browser.close()}
