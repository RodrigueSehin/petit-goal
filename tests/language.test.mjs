import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'

const chrome=[process.env.CHROME_PATH,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',chromium.executablePath()].find(p=>p&&existsSync(p))

test('Navigateur • chargeur, menus, modes, pause et entraînement bilingues', {timeout:120000},async t=>{
  const cacheDir=await mkdtemp(join(tmpdir(),'pg-ui-'))
  t.after(()=>rm(cacheDir,{recursive:true,force:true}))
  const server=await createServer({cacheDir,logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false}})
  t.after(()=>server.close())
  await server.listen()
  const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  const url=server.resolvedUrls.local[0]
  for(const locale of ['fr-CM','en-GB','es-MX']){
    const fr=locale==='fr-CM'
    const page=await browser.newPage({locale,viewport:{width:1280,height:800}})
    page.setDefaultTimeout(25000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(url)
    await page.waitForSelector('#start:enabled')
    const check=async(id,f,e)=>assert.equal((await page.textContent('#'+id)).trim(),fr?f:e,locale+' '+id)
    const capture=async(name)=>{
      if(process.env.PG_UI_CAPTURE){
        await page.waitForTimeout(550)
        await page.screenshot({path:join(process.env.PG_UI_CAPTURE,locale+'-'+name+'.png')})
      }
    }
    assert.equal(await page.getAttribute('html','lang'),fr?'fr':'en')
    assert.equal(await page.getAttribute('#loader','aria-label'),fr?'Chargement de Petit Goal':'Loading Petit Goal')
    await check('start','Jouer','Play')
    await check('train','Entraînement','Training')
    await check('rule','La Santé','La Santé')
    await page.click('#rules [data-step="1"]')
    await check('rule','Petit Goal','Petit Goal')
    assert.match(await page.textContent('#desc'),fr?/Nul possible/:/Draws stand/)
    await capture('petit')
    await page.click('#rules [data-step="1"]')
    await check('rule','La Santé','La Santé')
    await page.click('#guide')
    await check('title','Commandes','Controls')
    await check('input0','Clavier','Keyboard')
    assert.match(await page.innerText('#details'),fr?/Qualité des effets/i:/Effects quality/i)
    await page.click('#continue')
    await page.click('#clubs')
    await check('pgFixtureTitle','À l’affiche','Match setup')
    await page.click('[data-save]')
    await page.click('#train')
    await page.waitForSelector('#practice')
    await page.click('#pause')
    await check('title','Entraînement','Training')
    assert.equal(await page.locator('#matchPlayers article').count(),0)
    assert.equal(await page.locator('select').count(),0)
    await page.click('#chapterPick')
    assert.equal(await page.getByRole('option').count(),5)
    await capture('chapters')
    await page.getByRole('option').nth(2).click()
    await page.click('#drillPick')
    assert.equal(await page.getByRole('option').count(),3)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Escape')
    await page.waitForSelector('.pgOptions',{state:'hidden'})
    await check('drillPick','Presser le porteur','Press the ball carrier')
    await page.waitForTimeout(360)
    await capture('training')
    if(fr){
      for(const [width,height] of [[844,390],[568,320],[390,844],[320,568],[768,1024]]){
        await page.setViewportSize({width,height})
        await page.waitForTimeout(120)
        if(width<700&&width<height)await page.click('#tabPlayers')
        const overflow=await page.evaluate(()=>[...document.querySelectorAll('#drillPicker,.lessons .panel,#startLesson,#leave')].filter(el=>{
          const r=el.getBoundingClientRect()
          return r.width&&(r.left< -1||r.right>innerWidth+1||r.top< -1||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+1)
        }).map(e=>e.id||e.className))
        await capture('training-'+width)
        assert.deepEqual(overflow,[],width+' × '+height)
        if(width<700&&width<height)await page.click('#tabMenu')
      }
      await page.setViewportSize({width:1280,height:800})
    }
    await page.click('#chapterPick')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.click('#drillPick')
    assert.equal(await page.getByRole('option').count(),11)
    await page.keyboard.press('End')
    assert.equal(await page.evaluate(()=>document.activeElement.parentElement.scrollTop>0),true)
    await capture('club-list')
    await page.keyboard.press('Enter')
    await page.click('#chapterPick')
    await page.getByRole('option').nth(2).click()
    await page.click('#startLesson')
    assert.match(await page.textContent('#course'),fr?/Défense/:/Defence/)
    await page.keyboard.press('j')
    await page.waitForFunction(()=>/14 \/ 15/.test(document.getElementById('course').textContent))
    await page.click('#pause')
    await page.click('#practiceFree')
    assert.ok(await page.locator('body.freestyle').count())
    await page.click('#pause')
    await page.click('#leave')
    if(!fr)await page.click('#rules [data-step="1"]')
    await page.click('#start')
    await page.waitForSelector('body:not(.boot) #pause')
    await page.click('#pause')
    await page.waitForSelector('#matchPlayers article')
    assert.equal(await page.locator('#matchPlayers article').count(),fr?8:6)
    assert.equal(await page.locator('.pauseCards > :visible').count(),1)
    await page.locator('#matchPlayers article').last().click()
    assert.equal(await page.locator('#matchPlayers article').last().getAttribute('aria-pressed'),'true')
    await page.waitForTimeout(340)
    await capture('match')
    assert.deepEqual(errors,[])
    await page.close()
  }
})
