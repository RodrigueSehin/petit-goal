import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {build} from 'vite'
import sharp from 'sharp'
import {SITE_URL} from '../src/site.ts'

// Toujours reconstruire le site depuis le dépôt courant, même si dist existe.
// Aucun serveur HTTP, binaire Chromium ou rendu WebGL n'est requis par ce test.
const outDir=mkdtempSync(join(tmpdir(),'petit-goal-seo-'))
const read=file=>readFileSync(join(outDir,file),'utf8')
const bytes=file=>readFileSync(join(outDir,file))
let head,metas,links
before(async()=>{
  await build({mode:'production',logLevel:'error',build:{outDir,emptyOutDir:false}})
  head=read('index.html').split('</head>')[0]
  const extract=tag=>[...head.matchAll(new RegExp('<'+tag+'\\s([^>]+)>','gi'))].map(([,attrs])=>
    Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(([,key,value])=>[key,value])))
  metas=extract('meta')
  links=extract('link')
})
after(()=>rmSync(outDir,{recursive:true,force:true}))

function one(list,key){
  assert.equal(list.length,1,key+' doit apparaître une seule fois')
  return list[0]
}
function meta(key){
  const item=one(metas.filter(m=>m.name===key||m.property===key),key)
  assert.equal(item[key.startsWith('og:')?'property':'name'],key)
  assert.ok(item.content?.trim(),key)
  return item.content
}
const href=rel=>one(links.filter(link=>link.rel===rel),rel).href
function local(url){
  assert.ok(url.startsWith(SITE_URL),url)
  assert.equal(new URL(url).href,url)
  assert.ok(url.length>SITE_URL.length)
  return url.slice(SITE_URL.length)
}
async function checkImage(data,w,h,format){
  const info=await sharp(data).metadata()
  assert.deepEqual([info.width,info.height,info.format],[w,h,format])
}

test('SEO • une seule page française, un titre et des cartes cohérentes',()=>{
  assert.match(SITE_URL,/^https:\/\/[^/]+\/$/)
  assert.match(head,/<html lang="fr">/)
  assert.match(head.slice(0,1024),/<meta charset="UTF-8">/)
  const title=one([...head.matchAll(/<title>([^<]+)<\/title>/g)],'title')[1]
  assert.match(title,/Petit Poto.*foot/i)
  assert.match(meta('viewport'),/width=device-width/)
  assert.equal(meta('theme-color'),'#042e32')
  assert.equal(href('canonical'),SITE_URL)
  const description=meta('description')
  assert.ok(description.length>=135&&description.length<=165)
  assert.equal(meta('og:url'),SITE_URL)
  assert.equal(meta('og:type'),'website')
  assert.equal(meta('og:locale'),'fr_FR')
  assert.equal(meta('og:site_name'),'Petit Poto')
  assert.equal(meta('twitter:card'),'summary_large_image')
  for(const prefix of ['og','twitter']){
    assert.equal(meta(prefix+':title'),title)
    assert.equal(meta(prefix+':description'),description)
    assert.match(meta(prefix+':image:alt'),/Petit Poto.*tacle/)
  }
  assert.equal(meta('og:image:alt'),meta('twitter:image:alt'))
})

test('SEO • images de partage JPEG, 1200 × 630 et moins de 300 Ko',async()=>{
  assert.equal(meta('og:image:width'),'1200')
  assert.equal(meta('og:image:height'),'630')
  assert.equal(meta('og:image:type'),'image/jpeg')
  for(const key of ['og:image','twitter:image']){
    const image=bytes(local(meta(key)))
    await checkImage(image,1200,630,'jpeg')
    assert.ok(image.length<300000)
  }
  assert.equal(meta('twitter:image'),meta('og:image'))
})

test('SEO • icônes classiques, Apple et manifeste installable',async()=>{
  const icons=links.filter(l=>l.rel==='icon')
  assert.equal(icons.length,2)
  const names=icons.map(i=>local(i.href))
  assert.deepEqual(names.sort(),['favicon.ico','favicon.svg'])
  const ico=bytes('favicon.ico')
  assert.deepEqual([...ico.subarray(0,6)],[0,0,1,0,3,0])
  for(const [i,size] of [16,32,48].entries()){
    const at=6+i*16
    const offset=ico.readUInt32LE(at+12)
    assert.equal(ico[at],size)
    await checkImage(ico.subarray(offset,offset+ico.readUInt32LE(at+8)),size,size,'png')
  }
  assert.equal((await sharp(bytes('favicon.svg')).metadata()).format,'svg')
  await checkImage(bytes(local(href('apple-touch-icon'))),180,180,'png')
  assert.equal(local(href('manifest')),'site.webmanifest')
  const manifest=JSON.parse(read('site.webmanifest'))
  for(const key of ['name','short_name'])assert.equal(manifest[key],'Petit Poto')
  for(const key of ['id','start_url','scope'])assert.equal(manifest[key],SITE_URL)
  assert.equal(manifest.lang,'fr')
  assert.equal(manifest.display,'standalone')
  assert.equal(manifest.theme_color,meta('theme-color'))
  assert.match(manifest.background_color,/^#[\da-f]{6}$/i)
  assert.equal(manifest.icons.length,4)
  for(const purpose of ['any','maskable'])for(const size of [192,512]){
    const icon=one(manifest.icons.filter(i=>i.purpose===purpose&&i.sizes===size+'x'+size),purpose+' '+size)
    assert.equal(icon.type,'image/png')
    const file=local(icon.src)
    await checkImage(bytes(file),size,size,'png')
    assert.ok(bytes(file).equals(readFileSync(join('brand/icone',file))))
  }
})

test('SEO • robots et plan de site ne déclarent que la page publique',()=>{
  const robots=read('robots.txt')
  assert.match(robots,/^User-agent: \*\nAllow: \/$/m)
  assert.doesNotMatch(robots,/Disallow:/i)
  const sitemap=one([...robots.matchAll(/^Sitemap: (\S+)$/gm)],'Sitemap')[1]
  assert.equal(local(sitemap),'sitemap.xml')
  const xml=read('sitemap.xml')
  assert.match(xml,/<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/)
  assert.deepEqual([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]),[href('canonical')])
  assert.match(xml,/<\/urlset>\s*$/)
})

test('SEO • fiche VideoGame lisible sans exécuter le jeu',()=>{
  const script=one([...head.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)],'JSON-LD')
  const game=JSON.parse(script[1])
  assert.equal(game['@context'],'https://schema.org')
  assert.equal(game['@type'],'VideoGame')
  assert.equal(game.name,'Petit Poto')
  assert.equal(game.description,meta('description'))
  assert.equal(game.url,SITE_URL)
  assert.equal(game.image,meta('og:image'))
  assert.equal(game.inLanguage,'fr')
  assert.deepEqual(game.genre,['Sport','Football'])
  assert.deepEqual(game.gamePlatform,['Navigateur web','Ordinateur','Téléphone'])
  assert.deepEqual(game.playMode,['https://schema.org/SinglePlayer','https://schema.org/MultiPlayer'])
  assert.deepEqual(game.numberOfPlayers,{'@type':'QuantitativeValue',minValue:1,maxValue:2})
  assert.equal(game.publisher.name,'SEHIN')
})

test('SEO • les quatre aperçus hors ligne embarquent les images et les titres du build',()=>{
  const dest=join(outDir,'apercu.html')
  execFileSync(process.execPath,['scripts/brand/preview.mjs',join(outDir,'index.html'),dest])
  const page=read('apercu.html')
  assert.match(page,/default-src 'none'; img-src data:/)
  assert.doesNotMatch(page,/<script|(?:src|href)="https?:/)
  for(const name of ['WhatsApp','Facebook','X','LinkedIn'])assert.ok(page.includes('<h2>'+name+'</h2>'))
  const images=[...page.matchAll(/<img src="data:image\/jpeg;base64,([^"]+)"/g)]
  assert.equal(images.length,4)
  for(const [i,[,img]] of images.entries()){
    const prefix=i===2?'twitter':'og'
    assert.ok(page.includes(meta(prefix+':title')))
    assert.ok(bytes(local(meta(prefix+':image'))).equals(Buffer.from(img,'base64')))
  }
})

test('Marque • chaque entrée de l’inventaire existe avec son poids et ses dimensions',async()=>{
  const index=readFileSync('brand/README.md','utf8')
  const rows=[...index.matchAll(/^\| \[([^\]]+)\]\(([^)]+)\) \| (\d+) × (\d+) \| (\d+) \| (.+) \|$/gm)]
  const files=readdirSync('brand',{recursive:true}).filter(p=>/\.(svg|png|jpg)$/.test(p)).map(p=>p.replaceAll('\\','/'))
    // La bande-annonce, ses planches et ses rushes ont un inventaire dédié dans tournage.test.mjs.
    .filter(path=>!path.startsWith('video/'))
  assert.equal(rows.length,49)
  assert.deepEqual(rows.map(row=>row[1]).sort(),files.sort())
  for(const [,path,link,w,h,size,use] of rows){
    assert.equal(path,link)
    assert.ok(use.trim())
    const data=readFileSync(join('brand',path))
    assert.equal(data.length,Number(size),path)
    await checkImage(data,Number(w),Number(h),path.endsWith('.jpg')?'jpeg':path.split('.').pop())
  }
})

test('Marque • trois logos transparents, deux icônes originales et douze captures',async()=>{
  for(const variant of ['fond-clair','fond-sombre','monochrome']){
    for(const width of [0,256,512,1024,2048]){
      const image=sharp('brand/logos/'+variant+(width?'-'+width+'.png':'.svg'))
      const info=await image.metadata()
      if(width)assert.equal(info.width,width)
      assert.ok(info.hasAlpha)
      const {data}=await image.ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true})
      assert.equal(data[0],0)
      assert.ok(data.includes(255))
    }
  }
  for(const icon of ['icone','maskable'])await checkImage('brand/icone/'+icon+'-1024.png',1024,1024,'png')
  const names=readdirSync('brand/captures')
  for(const [format,n,w,h] of [['paysage',8,1920,1080],['portrait',4,1080,1920]]){
    const captures=names.filter(s=>s.startsWith(format+'-'))
    assert.equal(captures.length,n)
    for(const file of captures)await checkImage('brand/captures/'+file,w,h,'jpeg')
  }
  assert.equal(new Set(names.map(s=>s.split('-')[1])).size,10)
})

test('Marque • huit formats localisés dans chacune des deux langues',async()=>{
  const targets={partage:[1200,630],x:[1500,500],youtube:[2560,1440],facebook:[851,315],
    instagram:[1080,1080],story:[1080,1920],'capsule-616':[616,353],'capsule-920':[920,430]}
  for(const [name,[w,h]] of Object.entries(targets)){
    const variants=['fr','en'].map(code=>readFileSync('brand/reseaux/'+code+'/'+name+'.jpg'))
    assert.ok(!variants[0].equals(variants[1]),name)
    for(const image of variants){
      await checkImage(image,w,h,'jpeg')
      if(name==='partage')assert.ok(image.length<300000)
      if(name==='facebook')assert.ok(image.length<100000)
    }
  }
})
