import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {existsSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

// Instrumentation du serveur de test uniquement. Les fins de match sont
// accélérées, le tirage, la navigation et la remise utilisent le vrai jeu.
const fast={name:'cup-test',enforce:'pre',transform(code,id){
  if(id.endsWith('/src/main.ts'))return code.replace('duo.afterLoad()',`duo.afterLoad()
    window.cupTest=()=>({
      ready:count<=0,teams:getSquads(),...game.options,
      arrival:!!scene.app.root.findByName('Avant-match'),
      trophy:!!scene.app.root.findByName('Coupe des Quartiers')?.enabled,
      waiting:game.awaitingKickoff,time:game.time,charge:power.value
    })
    window.resultGroup=()=>game.players.filter(p=>scene.app.root.findByName('P'+p.id).enabled).map(p=>p.id)
    window.fullTime=(won)=>{
      if(game.phase!=='play')throw Error(game.phase)
      game.score[won?0:1]=1
      if(won){game.report.goals[0]=1;game.report.data.points[0]=3}
      game.time=game.rules.seconds
      game.settleMatch()
    }`)
}}
const chrome=[process.env.CHROME_PATH,chromium.executablePath(),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&existsSync(p))

function untouched(match){
  assert.ok(match.waiting,'le ballon doit attendre la première commande à l’engagement')
  assert.equal(match.time,0)
  assert.equal(match.charge,0)
}

async function checkIntro(page,stage,label){
  const button=page.locator('#cupIntro button#cupSkip')
  await button.waitFor({state:'visible'})
  assert.equal(await page.getAttribute('#cupIntro','data-stage'),stage)
  assert.match(await button.textContent(),label)
  assert.ok(await button.evaluate(b=>{
    const {left,top,right,bottom}=b.getBoundingClientRect()
    return left>=0&&top>=0&&right<=innerWidth&&bottom<=innerHeight&&
      b.contains(document.elementFromPoint((left+right)/2,(top+bottom)/2))
  }),'le bouton Passer doit être entièrement accessible')
  await page.waitForFunction(()=>window.cupTest().arrival)
  untouched(await page.evaluate(()=>window.cupTest()))
}

async function kickoff(page){
  // Un appui sur « Passer » doit couper la scène immédiatement, avant le décompte.
  await page.locator('#cupIntro').waitFor({state:'hidden',timeout:2500})
  await page.waitForFunction(()=>window.cupTest().ready||window.cupTest().arrival)
  // Observer aussi les premières lectures des contrôles après le décompte.
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  const playing=await page.evaluate(()=>window.cupTest())
  assert.ok(playing.ready)
  assert.equal(playing.arrival,false,'le décor de la cérémonie doit être démonté')
  assert.equal(playing.trophy,false,'le trophée ne doit pas rester sur la pelouse')
  assert.equal(await page.isVisible('#cupSkip'),false)
  untouched(playing)
  return playing
}

test('Coupe · du tirage au souvenir des champions, reprise et retour au match rapide',{timeout:180000},async t=>{
  const cacheDir=await mkdtemp(join(tmpdir(),'pg-cup-'))
  const server=await createServer({cacheDir,plugins:[fast],logLevel:'error',server:{host:'127.0.0.1',port:0,hmr:false}})
  t.after(async()=>{await server.close();await rm(cacheDir,{recursive:true,force:true})})
  await server.listen()
  const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--enable-unsafe-swiftshader']})
  t.after(()=>browser.close())
  const page=await browser.newPage({viewport:{width:1280,height:800},locale:'fr-CM'})
  await page.addInitScript(()=>{navigator.getGamepads=()=>[]})
  page.setDefaultTimeout(30000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
  const out=process.env.PG_CUP_CAPTURE
  const shot=async name=>{
    if(!out)return
    await page.waitForTimeout(450)
    await page.screenshot({path:join(out,name+'.png')})
  }
  const book=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pg.cup.v1')))
  const act=async name=>page.click('#cupDesk [data-act="'+name+'"]')
  await page.goto(server.resolvedUrls.local[0]+'?mode=mini')
  await page.waitForSelector('#cup:enabled')
  await shot('home')
  await page.click('#cup')
  assert.equal(await page.locator('#cupDesk [data-team]').count(),17)
  assert.equal(await page.textContent('#cupPicked'),'Inter')
  await page.click('#cupDesk [data-team="12"]')
  await page.click('#cupDesk [data-cup-level="2"]')
  await shot('pick')
  await act('draw')
  await page.waitForTimeout(1550)
  await shot('draw')
  const first=(await book()).cup
  assert.equal(first.team,12)
  assert.equal(first.rule,'timed')
  assert.deepEqual(first.rules,{seconds:180,goals:0,halves:false,extra:false,penalties:true})
  assert.equal(await page.locator('.cupGame').count(),15)
  assert.equal(new Set(first.stadiums).size,15)
  assert.deepEqual(await page.locator('.cupTree h3').allTextContents(),
    ['Huitièmes de finale','Quarts de finale','Demi-finales','Finale'])
  for(const [width,height] of [[390,844],[844,390],[1280,800]]){
    await page.setViewportSize({width,height})
    const desk=page.locator('#cupDesk')
    assert.ok(await desk.evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1))
    if(width<height){
      await act('nextRound')
      await page.waitForFunction(()=>document.querySelector('.cupTree').scrollLeft>5)
      await act('prevRound')
    }else{
      const bounds=await page.locator('.cupTree section:last-child article').boundingBox()
      const trophy=await page.locator('.cupHero').boundingBox()
      assert.ok(trophy.y+trophy.height<bounds.y)
    }
  }
  for(let i=0;i<4;i++){
    if(i===2){
      await page.reload()
      await page.waitForSelector('#cup:enabled')
      assert.match(await page.innerText('#cup'),/DEMI-FINALE/i)
      await page.click('#cup')
      assert.deepEqual((await book()).cup.stadiums,first.stadiums)
    }
    const cup=(await book()).cup
    assert.equal(cup.round,i)
    const n=cup.rounds[i].findIndex(g=>g.a===12||g.b===12)
    const g=cup.rounds[i][n]
    await act('play')
    if(i===0||i===3){
      const stage=i===0?'opening':'final'
      await checkIntro(page,stage,/Passer/i)
      // Attendre la descente des premiers joueurs, puis la présentation
      // du trophée en finale, sans faire avancer la simulation du match.
      if(i===0)await page.waitForFunction(()=>{
        const group=window.resultGroup()
        return group.includes(0)&&group.includes(3)&&group.length<8
      })
      else await page.waitForFunction(()=>window.cupTest().trophy)
      untouched(await page.evaluate(()=>window.cupTest()))
      await shot(stage)
      assert.deepEqual((await book()).cup,cup)
      if(i===0)await page.keyboard.press('x')
      else await page.click('#cupSkip')
    }else{
      assert.equal(await page.isVisible('#cupIntro'),false)
    }
    const playing=await kickoff(page)
    assert.equal(playing.stadium,first.stadiums[[0,8,12,14][i]+n])
    assert.deepEqual(playing.teams,[12,g.a===12?g.b:g.a])
    assert.equal(playing.rule,'timed')
    assert.equal(playing.cupRound,i)
    assert.equal(playing.difficulty,2)
    await shot('match'+i)
    if(i===0){
      await page.keyboard.down('ArrowRight')
      await page.waitForFunction(()=>window.cupTest().time>0)
      await page.keyboard.up('ArrowRight')
      await page.click('#pause')
      assert.equal(await page.isVisible('#retry'),false)
      await page.click('#continue')
    }
    await page.evaluate(()=>window.fullTime(true))
    if(i<3){
      await page.waitForSelector('#pgAgain')
      await page.waitForSelector('.pgFinal .pgKit.shown',{state:'attached'})
      assert.equal(await page.locator('.pgFinal .pgKit.shown').count(),2)
      for(let frame=0;frame<5;frame++){
        await page.waitForTimeout(75)
        assert.deepEqual(await page.evaluate(()=>window.resultGroup()),[0,1,2,6],
          'les vignettes ne doivent jamais remplacer le groupe vainqueur')
      }
      await shot('result'+i)
      await page.click('#pgAgain')
      await page.waitForSelector('.cupTree')
      await shot('bracket'+i)
    }
  }
  await page.waitForSelector('#cupPhoto:visible')
  assert.ok(await page.evaluate(()=>window.cupTest().trophy))
  await shot('victory')
  const [file]=await Promise.all([page.waitForEvent('download'),page.click('#cupPhoto')])
  assert.match(file.suggestedFilename(),/Champions\.png/)
  assert.equal(await file.failure(),null)
  if(out)await file.saveAs(join(out,'souvenir.png'))
  await page.click('#cupContinue')
  await page.waitForSelector('.cupRoute')
  await shot('recap')
  await act('records')
  await shot('awards')
  assert.equal(await page.locator('.cupShelf > div').count(),16)
  const {records}=await book()
  assert.equal(records.titles[12],1)
  assert.equal(records.goals[12][0],4)
  await act('back')
  await act('new')
  await act('back')
  await page.click('#start')
  const normal=await kickoff(page)
  assert.deepEqual(normal.teams,[11,12])
  assert.equal(normal.stadium,'quartier')
  assert.equal(normal.rule,'mini')
  assert.equal(normal.cupRound,undefined)
  await page.close()

  // La croix maintenue sur « Play » ne passe pas l'ouverture par inadvertance.
  // Le deuxième appui passe la scène sans déclencher une passe sur le terrain.
  const pad=await browser.newPage({viewport:{width:390,height:844},locale:'en-GB',reducedMotion:'reduce'})
  pad.on('pageerror',e=>errors.push(e.message))
  await pad.addInitScript(()=>{if(!localStorage.getItem('pg.language'))localStorage.setItem('pg.language','en')})
  await pad.addInitScript(()=>{
    window.cross={pressed:false,value:0}
    const gamepad={id:'DualSense Wireless Controller',index:0,connected:true,mapping:'standard',
      axes:[0,0,0,0],buttons:[window.cross]}
    navigator.getGamepads=()=>[gamepad]
  })
  await pad.goto(server.resolvedUrls.local[0])
  await pad.click('#cup:enabled')
  // Les réglages d'une nouvelle coupe sont indépendants du match rapide.
  const settings=pad.getByRole('button',{name:'Cup settings'})
  await settings.click()
  await pad.click('#msMode [data-value="mini"]')
  await pad.click('#msSeconds [data-step="1"]')
  await pad.click('#msGoals [data-step="1"]')
  await pad.click('#msHalves')
  await pad.click('#msExtra')
  assert.equal(await pad.isDisabled('#msPenalties'),true)
  assert.equal(await pad.getAttribute('#msPenalties','aria-checked'),'true')
  await pad.click('#msApply')
  assert.ok(await settings.evaluate(el=>document.activeElement===el))
  assert.match(await pad.textContent('#cupRules'),/Petit Poto.*2 × 1:45.*4 goals.*30 s.*Pens/)
  await settings.click()
  await pad.click('#msReset')
  await pad.click('#msClose')
  assert.match(await pad.textContent('#cupRules'),/4 goals/)
  await pad.click('#cupDesk [data-act="draw"]')
  await pad.reload()
  await pad.click('#cup:enabled')
  assert.equal(await settings.count(),0)
  assert.match(await pad.textContent('.cupNext'),/Petit Poto.*2 × 1:45.*4 goals.*30 s.*Pens/)
  await pad.focus('#cupDesk [data-act="play"]')
  const cross=pressed=>pad.evaluate(down=>{window.cross.pressed=down;window.cross.value=Number(down)},pressed)
  await cross(true)
  await checkIntro(pad,'opening',/Skip/i)
  await cross(false)
  await pad.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  await cross(true)
  const mini=await kickoff(pad)
  assert.equal(mini.rule,'mini')
  assert.deepEqual(mini.rules,{seconds:210,goals:4,halves:true,extra:true,penalties:true})
  await cross(false)
  await pad.evaluate(()=>window.fullTime(true))
  await pad.click('#pgAgain')
  await pad.waitForSelector('.cupTree')
  const next=await pad.evaluate(()=>JSON.parse(localStorage.getItem('pg.cup.v1')).cup)
  assert.equal(next.round,1)
  assert.deepEqual(next.goals,[1,0,0,0])
  assert.equal(next.rule,'mini')
  assert.deepEqual(next.rules,mini.rules)
  assert.deepEqual(errors,[])
})
