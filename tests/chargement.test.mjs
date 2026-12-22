import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {chromium} from 'playwright-core'
const html=readFileSync('index.html','utf8')
const section=html.match(/<section id="loader"[\s\S]*?<\/section>/)[0]
const style=html.match(/<style id="pgBoot">[\s\S]*?<\/style>/)[0]
const bytes=Buffer.byteLength(style+section)+['src/logo.webp','src/loading.ts',
  'node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2',
  'node_modules/@fontsource/barlow/files/barlow-latin-600-normal.woff2'].reduce((sum,p)=>sum+statSync(p).size,0)
test('Premier affichage autonome, avant le jeu, sans portrait ni aperçu',()=>{
  assert.ok(bytes<150000)
  assert.ok(html.indexOf(section)<html.indexOf('<main'))
  assert.doesNotMatch(section,/portrait|venueArt|postcard|data:image|canvas|avatars|players|<image(?![^>]*src\/embleme\.webp)/i)
  assert.equal(section.match(/<img\s/g).length,1)
  assert.match(section,/src="\/src\/logo.webp"/)
  assert.match(style,/prefers-reduced-motion:reduce/)
  console.log('Écran et polices (octets)',bytes)
})
test('Chargement en mouvement réduit et premier dessin Chromium local sous 300 ms',async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH})
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
    await page.route('https://terrain.invalid/**',route=>route.request().url().endsWith('.webp')?
      route.fulfill({path:'src/logo.webp',contentType:'image/webp'}):
      route.fulfill({contentType:'text/html',body:'<!doctype html><html><head>'+style+'</head><body class="boot">'+section+'</body></html>'}))
    const values=[]
    for(let i=0;i<3;i++){
      await page.goto('https://terrain.invalid/'+i)
      await page.waitForFunction(()=>performance.getEntriesByName('first-contentful-paint').length>0,null,{timeout:5000})
      const state=await page.evaluate(()=>({
        running:document.getAnimations().length,
        w:document.querySelector('#loader').getBoundingClientRect().width,
        ms:performance.getEntriesByName('first-contentful-paint')[0].startTime
      }))
      assert.equal(state.running,0);assert.equal(state.w,390)
      values.push(state.ms)
    }
    console.log('Premier dessin du composant isolé, ms',values)
    assert.ok(values.sort((a,b)=>a-b)[1]<300)
    await page.emulateMedia({reducedMotion:'no-preference'})
    assert.ok(await page.evaluate(()=>document.getAnimations().length>=3))
  }finally{await browser.close()}
})
