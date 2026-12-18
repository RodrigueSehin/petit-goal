// Planche de relecture locale. Toutes les vignettes viennent des fichiers livrés.
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,readdirSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {formats} from './posters.mjs'
import {stadiumById} from '../../src/stadiums.ts'

const out=resolve(process.argv[2]??'portable/marque')
mkdirSync(out,{recursive:true})
const data=(path,type)=>'data:'+type+';base64,'+readFileSync(path,'base64')
const picture=(path,title,css='')=>{
  const mime={jpg:'jpeg',svg:'svg+xml',png:'png',ico:'x-icon'}[path.split('.').pop()]
  return `<figure class="${css}"><img src="${data(path,'image/'+mime)}"><figcaption>${title}</figcaption></figure>`
}

const rows=(items,n=4)=>`<div class="grid" style="--cols:${n}">${items.join('')}</div>`
const logos=rows(['fond-clair','fond-sombre','monochrome'].flatMap(style=>
  ['svg',256,512,1024,2048].map(size=>picture('brand/logos/'+style+(size==='svg'?'.svg':'-'+size+'.png'),
    style.replace('-',' ')+' · '+(size==='svg'?'SVG':size+' px'),'logo '+style))),5)
const icons=rows(readdirSync('brand/icone').filter(p=>p.endsWith('.png')).sort().map(file=>
  picture('brand/icone/'+file,file.replace('icone','icône').replace('.png','').replace('-',' · ')+' px','app')).concat(
    ['apple-touch-icon.png','favicon.ico','favicon.svg'].map(file=>picture('public/'+file,file,'app'))),9)
const langs=['fr','en']
const networks=rows(['partage','capsule-616','capsule-920','youtube','facebook','x','instagram','story'].flatMap(key=>{
  const [w,h]=formats[key]
  return langs.map(code=>picture('brand/reseaux/'+code+'/'+key+'.jpg',code.toUpperCase()+' · '+key+' · '+w+' × '+h,key))
}))
const zone=rows(langs.map(code=>picture('brand/reseaux/'+code+'/youtube.jpg',code.toUpperCase()+' · Recadrage YouTube · 1 542 × 422 px','window')),2)
const captures=rows(readdirSync('brand/captures').filter(p=>p.endsWith('.jpg')).sort().map(file=>{
  const [format,id]=file.slice(0,-4).split('-')
  const stadium=stadiumById(id)
  return picture('brand/captures/'+file,stadium.city+' · '+stadium.name,format)
}))

const board=`<!doctype html><html lang="fr"><meta charset="utf-8">
<style>
@font-face{font-family:Anton;src:url(${data('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2','font/woff2')})}
*{box-sizing:border-box}
body{margin:0;background:#f7f5ee;color:#08383a;font:500 20px Arial,sans-serif}
header,section{padding:34px 48px}
header{background:#043a39;color:#fffceb;display:flex;align-items:center;justify-content:space-between}
h1,h2{font:normal 53px/1.25 Anton;text-transform:uppercase;margin:0;letter-spacing:.035em}
h2{font-size:34px;margin:0 0 25px}h2 span{color:#0c8667;margin-right:24px}
header b{color:#ffda36;letter-spacing:.08em;text-transform:uppercase}
section+section{border-top:2px solid #d9d5bf}
.grid{display:grid;grid-template-columns:repeat(var(--cols),1fr);gap:30px 23px;align-items:center}
.grid+.grid{margin-top:35px}
figure{margin:0;text-align:center}
img{display:block;width:100%;object-fit:contain}
figcaption{font-size:19px;margin-top:10px}
.logo img{background:white;padding:16px;height:133px}
.fond-sombre img{background:#042e32}
.monochrome img{background:#ffe3a4}
.app img{height:139px}
.app figcaption{font-size:17px}
.window{overflow:hidden}
.window img{aspect-ratio:1542/422;object-fit:cover;transform:scale(1.66018);clip-path:inset(19.8828%)}
.story img{height:493px}
.portrait img{height:590px}
</style>
<header><h1>Petit Goal · Kit de marque</h1><b>Yaoundé &nbsp; ★ &nbsp; Biyem-Assi</b></header>
<section id="logos"><h2><span>01</span>Logos et icônes</h2>${logos}${icons}</section>
<section id="reseaux"><h2><span>02</span>Réseaux et boutiques</h2>${networks}${zone}</section>
<section id="captures"><h2><span>03</span>Captures en vue de dessus</h2>${captures}</section></html>`
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH})
try{
  const page=await browser.newPage({viewport:{width:2050,height:1200}})
  await page.route('**/*',route=>route.abort())
  const load=async html=>{
    await page.setContent(html)
    await page.evaluate(()=>Promise.all([document.fonts.ready,...[...document.images].map(i=>i.decode())]))
  }
  await load(board)
  const file=key=>({path:join(out,key+'.jpg'),type:'jpeg',quality:94})
  await page.screenshot({...file('planche'),fullPage:true})
  for(const key of ['logos','reseaux','captures'])await page.locator('#'+key).screenshot(file(key))
  await page.setViewportSize({width:1140,height:850})
  for(const [name,path] of [['avant',join(out,'avant.html')],['apres','portable/Apercu-partage.html']]){
    if(name==='avant'&&!existsSync(path))continue
    await load(readFileSync(path,'utf8'))
    await page.screenshot({path:join(out,name+'.png'),fullPage:true})
  }
  await page.setViewportSize({width:390,height:844})
  await page.screenshot({path:join(out,'apres-mobile.png'),fullPage:true})
  console.log(out)
}finally{
  await browser.close()
}
