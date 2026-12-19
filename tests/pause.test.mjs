import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../src/match.ts'
import {pauseRoster,pauseMarkup,freezeFrame} from '../src/pause.ts'

const match=rule=>new Match({rule,control:'team',difficulty:1,seed:51})
test('Le panneau est limité aux deux équipes présentes et suit les commandes',()=>{
  for(const rule of ['timed','mini'])for(const d of ['keyboard','xbox','ps','touch']){
    const g=match(rule)
    const before=JSON.stringify(g)
    const cards=pauseRoster(g,d).flatMap(s=>s.players)
    assert.equal(cards.length,g.hasKeepers?8:6)
    assert.equal(cards.filter(c=>c.active).length,1)
    for(const p of cards){
      assert.ok(p.name&&p.number&&p.role&&p.portrait.includes('<svg')&&p.skill&&p.description&&p.command)
      assert.equal(p.role==='Gardien',g.isKeeper(p.id))
      assert.equal(p.skill,g.techniques[p.id].name)
    }
    assert.equal(pauseMarkup(g,d).split('data-pause-player').length,cards.length+1)
    assert.equal(before,JSON.stringify(g))
  }
})
test('Capture à mi-résolution, un dernier rendu puis arrêt de la scène, aucun changement de simulation',()=>{
  for(const kind of ['jeu','penalty','touche','ramasseur','geste']){
    const m=match('timed')
    if(kind==='penalty')m.penalty(1)
    if(kind==='touche')m.startThrowForTesting(1)
    if(kind==='ramasseur')m.startRetrievalForTesting('throw')
    if(kind==='geste')m.update(1/120,{gesture:'cut',x:0,z:0})
    const before=JSON.stringify(m)
    let render,drawn
    const app={autoRender:true,once:(event,fn)=>{assert.equal(event,'postrender');render=fn}}
    const source={width:1280,height:800},dest={getContext:()=>({drawImage:canvas=>drawn=canvas})}
    freezeFrame(app,source,dest);render()
    assert.equal(drawn,source)
    assert.equal(dest.width,640);assert.equal(dest.height,400)
    assert.equal(app.autoRender,false);assert.ok(app.renderNextFrame)
    pauseMarkup(m,'keyboard');app.autoRender=true
    assert.equal(JSON.stringify(m),before)
  }
})
test('Les illustrations restent en réserve, la mise en arrière-plan passe en pause',()=>{
  const read=f=>readFileSync(new URL('../'+f,import.meta.url))
  for(const suffix of ['jour','nuit'])assert.equal(read('public/images/reserve/fonds-pause/pause-'+suffix+'.webp').toString('ascii',8,12),'WEBP')
  const entry=read('src/main.ts').toString()
  assert.match(entry,/visibilitychange[^\n]+document.hidden\)pause\(\)/)
  assert.doesNotMatch(entry+read('src/signboard.ts')+read('index.html'),/illustrations\/pause-|breakDay|breakNight/)
})

import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
const browserPath=process.env.CHROME_PATH||chromium.executablePath()
test('Six écrans · une seule fiche visible, aucun débordement horizontal, capture non uniforme',{skip:!existsSync(browserPath)},async()=>{
  const browser=await chromium.launch({headless:true,executablePath:browserPath})
  const page=await browser.newPage()
  try{
    const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
    const menu=read('index.html').match(/<section id="overlay"[\s\S]*?<\/section>/)[0].replace(' hidden>',' class="frozen quiet">')
    const css=['style','arcade','matchday','signboard','pauseRoster','course'].map(f=>read('src/'+f+'.css').replace(/@import[^;]+;/g,'')).join('\n')
    await page.setContent('<meta charset="utf-8"><style>'+css+'</style>'+menu)
    await page.evaluate(markup=>{
      document.getElementById('matchPlayers').innerHTML=markup
      document.getElementById('title').textContent='Pause'
      document.getElementById('details').innerHTML='<div class="tally"><span>Mboms</span><b>1</b>–<b>2</b><span>Têtus</span></div><p class="caption">La Santé · Confirmé</p>'
    },pauseMarkup(match('timed'),'touch'))
    assert.equal(await page.locator('.pauseCards > :visible').count(),1)
    const varied=await page.evaluate(freeze=>{
      const src=document.createElement('canvas'),ctx=src.getContext('2d')
      ctx.fillStyle='#075d44';ctx.fillRect(0,0,300,150)
      ctx.fillStyle='#fffffa';ctx.fillRect(142,0,14,150)
      const dest=document.getElementById('frozenMatch')
      const render=Function('return '+freeze)()
      render({once:(evt,fn)=>fn()},src,dest)
      const px=dest.getContext('2d').getImageData(0,0,dest.width,dest.height).data
      return new Set(px.filter((_,i)=>i%4===0)).size
    },freezeFrame.toString())
    assert.ok(varied>2)
    for(const [width,height] of [[375,667],[390,844],[844,390],[768,1024],[1280,800],[1920,1080]]){
      await page.setViewportSize({width,height})
      for(const open of [false,true]){
        const errors=await page.evaluate(open=>{
          document.getElementById('overlay').classList.toggle('playersOpen',open)
          const nodes=document.querySelectorAll('#matchPlayers,.panel,.pauseTabs button,#matchPlayers article,#matchPlayers .bio')
          return Array.from(nodes).filter(e=>{
            const b=e.getBoundingClientRect()
            return b.width>0&&(b.left<-.5||b.right>innerWidth+.5||e.scrollWidth>e.clientWidth+1||
              e.matches('#matchPlayers,.panel,.pauseTabs button')&&(b.top<-.5||b.bottom>innerHeight+.5))
          }).map(e=>[e.className,e.clientWidth,e.scrollWidth])
        },open)
        assert.deepEqual(errors,[],width+' × '+height)
      }
    }
  }finally{await browser.close()}
})
