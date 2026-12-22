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

async function switchLanguage(page,choice,expected){
  const pitch=await page.locator('#pitch').elementHandle()
  await page.click('#language-'+choice)
  assert.equal(await pitch.evaluate(canvas=>canvas===document.getElementById('pitch')),true)
  await pitch.dispose()
  assert.equal(await page.getAttribute('html','lang'),expected)
  assert.equal(await page.getAttribute('html','data-language'),choice)
  assert.equal(await page.evaluate(()=>localStorage.getItem('pg.language')),choice)
  assert.deepEqual(await page.locator('#language [aria-pressed=true]').evaluateAll(buttons=>buttons.map(b=>b.id)),['language-'+choice])
  assert.equal(await page.getAttribute('#language','aria-label'),expected==='fr'?'Langue':'Language')
  assert.equal(await page.getAttribute('#loader','aria-label'),expected==='fr'?'Chargement de Petit Poto':'Loading Petit Poto')
  assert.equal((await page.textContent('#settingsHeading')).trim(),expected==='fr'?'Réglages':'Settings')
  assert.equal(await page.getAttribute('#mix-music','aria-label'),expected==='fr'?'Musique':'Music')
}

async function checkLiveInputs(page){
  const live=page.locator('#liveInputs')
  const show=page.locator('#showInputs')
  const engraved=async()=>{
    const mark=live.locator('[data-engraving="LN"]')
    assert.equal(await mark.count(),1)
    const shell=await live.locator('svg').boundingBox()
    const logo=await mark.boundingBox()
    assert.ok(logo.width>0 && logo.width<shell.width*.16)
    assert.ok(Math.abs(logo.x+logo.width/2-shell.x-shell.width/2)<shell.width*.02)
    assert.equal(await mark.evaluate(node=>node.closest('[data-btn]')===null),true)
  }
  assert.equal(await live.isVisible(),false)
  await page.click('#pause')
  await page.click('#matchGuide')
  assert.equal(await show.getAttribute('aria-pressed'),'false')
  await show.click()
  assert.equal(await page.evaluate(()=>localStorage.getItem('pg.showInputs')),'1')
  await page.click('#continue')
  await page.click('#continue')
  await page.keyboard.down('ArrowRight')
  await page.waitForSelector('#liveInputs [data-code=ArrowRight][data-down]')
  await page.keyboard.up('ArrowRight')
  await page.waitForSelector('#liveInputs [data-down]',{state:'detached'})
  await page.evaluate(()=>{
    window.pad={id:'DualSense Wireless Controller',index:0,connected:true,mapping:'standard',
      axes:[.5,0,0,-1],buttons:Array.from({length:18},(_,n)=>({pressed:n===2,value:n===7 ? .42 : 0}))}
    navigator.getGamepads=()=>[window.pad]
  })
  await page.waitForSelector('#liveInputs[data-device=ps] [data-btn="2"][data-down]')
  assert.equal(await live.locator('[data-btn]').count(),18)
  await engraved()
  assert.equal(await live.locator('[data-btn="7"] .pressure').getAttribute('opacity'),'0.42')
  assert.deepEqual(await live.locator('[data-stick]').evaluateAll(ns=>ns.map(n=>n.getAttribute('transform'))),
    ['translate(5.5 0)','translate(0 -11)'])
  assert.equal(await live.locator('[data-down]').count(),2)
  await page.evaluate(()=>{
    window.pad.id='Xbox Wireless Controller'
    window.pad.buttons[2].pressed=false
    window.pad.buttons[7].value=0
    window.pad.axes.fill(0)
  })
  await page.waitForSelector('#liveInputs[data-device=xbox]')
  await engraved()
  assert.equal(await live.locator('[data-down]').count(),0)
  assert.equal((await live.locator('[data-btn="2"]').textContent()).trim(),'X')
  await page.evaluate(()=>{navigator.getGamepads=()=>[]})
  await page.waitForSelector('#overlay:not([hidden])')
  assert.equal(await live.isVisible(),false)
  await page.click('#matchGuide')
  assert.equal(await show.getAttribute('aria-pressed'),'true')
  await show.click()
  await page.click('#continue')
  await page.click('#continue')
  assert.equal(await live.isVisible(),false)
}

async function checkSettings(page,capture){
  const pressed=async id=>assert.equal(await page.getAttribute('#'+id,'aria-pressed'),'true',id)
  const shotKeys=async expected=>{
    const icons=page.locator('#shotTip svg[role=img]')
    assert.deepEqual(await icons.evaluateAll(keys=>keys.map(k=>k.dataset.keycap)),expected)
    assert.doesNotMatch(await page.textContent('#shotTip'),/<svg/)
  }
  await pressed('language-fr')
  await shotKeys(['arrows','space','shift','Ctrl'])
  await page.click('#input1')
  await page.click('#guideCombo')
  const comboButtons=()=>page.locator('.comboGuide .comboSteps').first().locator('[data-keycap]').evaluateAll(keys=>keys.map(k=>k.dataset.keycap))
  assert.deepEqual(await comboButtons(),['L1','cross','cross'])
  assert.ok(await page.locator('#guideCombo').evaluate(b=>b.classList.contains('up')))
  await page.click('#input2')
  assert.deepEqual(await comboButtons(),['LB','A','A'])
  assert.ok(await page.locator('#guideBody').evaluate(d=>d.scrollTop>0))
  await page.click('#guideCombo')
  assert.equal(await page.locator('#guideBody').evaluate(d=>d.scrollTop),0)
  await page.click('#input1')
  await pressed('lightChoice-day')
  await page.click('#lightChoice-dusk')
  assert.equal(await page.getAttribute('#dusk','data-period'),'dusk')
  await page.click('#lightChoice-afternoon')
  await page.click('#viewChoice-side')
  await page.click('#quality-low')
  await page.click('#tapAim')
  await page.locator('#mix-music').fill('35')
  const preserved=async()=>{
    await pressed('quality-low')
    await pressed('viewChoice-side')
    await pressed('lightChoice-afternoon')
    assert.equal(await page.getAttribute('#dusk','data-period'),'afternoon')
    assert.equal(await page.evaluate(()=>localStorage.getItem('pg.light')),'afternoon')
    await pressed('tapAim')
    assert.equal(await page.inputValue('#mix-music'),'35')
  }
  for(const lang of ['en','fr']){
    await switchLanguage(page,lang,lang)
    await pressed('input1')
    await shotKeys(['stick','cross','R1','L1'])
    await preserved()
    assert.equal(await page.textContent('#lightChoice-afternoon'),lang==='fr'?'Après-midi':'Afternoon')
    assert.match(await page.getAttribute('#dusk','aria-label'),lang==='fr'?/^Après-midi/:/^Afternoon/)
    const icon=page.locator('#details svg[data-keycap="cross"]').first()
    assert.equal(await icon.getAttribute('aria-label'),lang==='fr'?'Croix':'Cross')
    assert.equal(await page.textContent('#quality-low'),lang==='fr'?'Économie':'Low')
    await capture('settings-'+lang)
  }
  await page.click('#input2')
  await switchLanguage(page,'en','en')
  await pressed('input2')
  await shotKeys(['stick','A','RB','LB'])
  assert.ok(await page.locator('#details svg[data-keycap="A"]').count())

  // La préférence explicite passe avant la langue du navigateur dès le chargeur.
  await page.reload()
  await page.waitForSelector('#start:enabled')
  assert.equal(await page.getAttribute('html','lang'),'en')
  assert.equal((await page.textContent('#start')).trim(),'Play')
  await page.click('#guide')
  await pressed('language-en')
  await preserved()
  await switchLanguage(page,'fr','fr')
  await preserved()

  // Sur un téléphone, la langue change sans fermer les réglages ni perdre l’onglet.
  await page.setViewportSize({width:390,height:844})
  await page.click('#input3')
  await page.click('#showSettings')
  await switchLanguage(page,'en','en')
  assert.ok(await page.isVisible('#gameSettings'))
  assert.ok(await page.isVisible('#touchSettings'))
  await pressed('lightChoice-afternoon')
  await shotKeys([])
  await pressed('input3')
  await capture('settings-phone')
  await switchLanguage(page,'fr','fr')
  await page.click('#showControls')
  await pressed('input3')
  await page.setViewportSize({width:1280,height:800})
}

test('Navigateur • chargeur, réglages, modes, pause et entraînement bilingues', {timeout:150000},async t=>{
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
    // Le scénario de manette installe ses propres ports. Ignorer les appareils de la machine.
    await page.addInitScript(()=>{navigator.getGamepads=()=>[]})
    // Le français est la langue par défaut : les scénarios anglais choisissent l'anglais.
    if(!fr)await page.addInitScript(()=>{if(!localStorage.getItem('pg.language'))localStorage.setItem('pg.language','en')})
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
    assert.equal(await page.getAttribute('#loader','aria-label'),fr?'Chargement de Petit Poto':'Loading Petit Poto')
    await check('start','Jouer','Play')
    await check('train','Entraînement','Training')
    await check('rule','La Santé','La Santé')
    await page.click('#rules [data-step="1"]')
    await check('rule','Petit Poto','Petit Poto')
    await check('desc','3 buts ou 3 min. Nul possible.','3 goals or 3 min. Draws stand.')
    const setup=async(teams,pitch)=>{
      assert.ok((await page.textContent('#home .place')).includes(pitch.toUpperCase()))
      assert.ok((await page.getAttribute('#clubs','aria-label')).includes(teams+' / '+pitch))
    }
    await setup('Inter · Rose','Le Terrain Rouge')
    await capture('petit')
    await page.click('#clubs')
    assert.deepEqual(await page.locator('.pgSide strong').allTextContents(),['Inter','Rose'])
    assert.equal(await page.textContent('.pgGround strong'),'Le Terrain Rouge')
    assert.match(await page.textContent('.pgGround p'),fr?/Terre battue/:/Packed red earth/)
    assert.equal(await page.locator('.pgAutoKit').count(),0)
    await page.click('[data-home-pitch="1"]')
    assert.equal(await page.textContent('.pgGround strong'),'Rue des Flamboyants')
    await page.click('[data-home-pitch="0"]')
    assert.equal(await page.textContent('.pgGround strong'),'Le Terrain Rouge')
    await page.click('#pgFixture [data-swap]')
    await page.click('#pgFixture [data-row="2"][data-delta="-1"]')
    await page.click('#pgFixture [data-save]')
    await setup('Rose · Inter','Ikebukuro')
    await page.click('#rules [data-step="1"]')
    await check('rule','La Santé','La Santé')
    await setup('Les Flamboyants de Cocody · Les Têtus d’Abobo','Chez DJESS')
    await page.click('#guide')
    await check('title','Commandes','Controls')
    await check('input0','Clavier','Keyboard')
    assert.match(await page.innerText('#gameSettings'),fr?/Qualité des effets/i:/Effects quality/i)
    assert.equal(await page.locator('#details .fieldMixer, #details .pgSpotSettings').count(),0)
    if(fr)await checkSettings(page,capture)
    if(locale==='es-MX'){
      await switchLanguage(page,'fr','fr')
      await switchLanguage(page,'en','en')
    }
    await page.click('#continue')
    if(fr){
      await page.keyboard.press('n')
      await page.waitForSelector('#dusk[data-period=dusk]')
      await page.click('#dusk')
      assert.equal(await page.getAttribute('#dusk','data-period'),'day')
      await page.click('#dusk')
      assert.equal(await page.getAttribute('#dusk','data-period'),'afternoon')
    }
    await page.click('#clubs')
    await check('pgFixtureTitle','À l’affiche','Match setup')
    assert.equal((await page.textContent('.pgSide:nth-child(2) .pgAutoKit')).trim(),fr?'Tenue auto':'Auto kit')
    assert.equal(await page.locator('.pgSide:first-child .pgAutoKit').count(),0)
    await page.click('[data-save]')
    const checkResume=async()=>{
      const b=page.locator('#continue')
      await b.waitFor({state:'visible'})
      const {height,top,bottom}=await b.evaluate(e=>({
        height:e.offsetHeight,top:parseFloat(getComputedStyle(e).paddingTop),bottom:parseFloat(getComputedStyle(e).paddingBottom)
      }))
      assert.ok(height>=48&&top>=7&&bottom===top,'La reprise garde de la marge en haut et en bas')
    }
    await page.click('#train')
    await page.waitForSelector('#practice')
    assert.equal(await page.isVisible('#watchCombo'),false)
    await page.click('#pause')
    await check('title','Entraînement','Training')
    await checkResume()
    if(fr){
      await page.click('#chapterPick')
      await page.getByRole('option').nth(1).click()
      await page.click('#startLesson')
      await page.waitForSelector('#watchCombo:visible')
      assert.match(await page.innerText('#task'),/À toi/)
      await page.keyboard.press('h')
      await page.waitForSelector('#watchCombo:has-text("Stop")')
      await page.click('#watchCombo')
      assert.match(await page.innerText('#task'),/À toi/)
      await page.click('#pause')
    }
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
    if(fr)await checkLiveInputs(page)
    await page.click('#pause')
    await page.click('#leave')
    if(!fr)await page.click('#rules [data-step="1"]')
    await page.click('#start')
    await page.waitForSelector('body:not(.boot) #pause')
    await page.click('#pause')
    await page.waitForSelector('#matchPlayers article')
    await checkResume()
    assert.equal(await page.locator('#matchPlayers article').count(),fr?8:6)
    if(locale==='en-GB'){
      const clock=await page.textContent('#timeLeft')
      for(const [choice,lang] of [['fr','fr'],['en','en']]){
        await page.click('#matchGuide')
        await switchLanguage(page,choice,lang)
        await page.click('#continue')
        await page.waitForSelector('#matchPlayers article')
        assert.equal(await page.textContent('#timeLeft'),clock)
        assert.equal(await page.locator('#matchPlayers article').count(),6)
        assert.match(await page.textContent('#details .caption'),lang==='fr'?/Petit Poto.*3 buts/:/Petit Poto.*3 goals/)
        assert.equal((await page.textContent('#continue')).trim(),lang==='fr'?'Reprendre':'Resume')
      }
    }
    assert.equal(await page.locator('.pauseCards > :visible').count(),1)
    await page.locator('#matchPlayers article').last().click()
    assert.equal(await page.locator('#matchPlayers article').last().getAttribute('aria-pressed'),'true')
    await page.waitForTimeout(340)
    await capture('match')
    assert.deepEqual(errors,[])
    await page.close()
  }
})
