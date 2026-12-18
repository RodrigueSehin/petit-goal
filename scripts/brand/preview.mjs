// Page autonome, hors de dist/. Seules les balises de la page compilée sont
// lues. Son code n'est jamais exécuté et aucune requête réseau n'est faite.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {SITE_URL} from '../../src/site.ts'

const input=process.argv[2]??'dist/index.html'
const output=process.argv[3]??'portable/Apercu-partage.html'
const head=readFileSync(input,'utf8').split('</head>')[0]
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const tags={}
for(const [tag] of head.matchAll(/<meta\s[^>]*>/gi)){
  const attrs=Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([,k,v])=>[k,v]))
  tags[attrs.property??attrs.name]=attrs.content
}
const page=tags['og:url']??SITE_URL
const host=escape(new URL(page).hostname)
function info(prefix){
  const read=key=>tags[prefix+':'+key]
  const src=read('image')
  let photo='<div class="absent">Aucune image déclarée</div>'
  if(src){
    const name=src.slice(SITE_URL.length)
    if(!src.startsWith(SITE_URL)||!/^[\w-]+\.jpg$/.test(name))throw Error('Image locale inconnue')
    const data=readFileSync(join(dirname(input),name),'base64')
    photo=`<img src="data:image/jpeg;base64,${data}" alt="${escape(read('image:alt')??'')}">`
  }
  const title=escape(read('title')??head.match(/<title>([^<]+)<\/title>/)?.[1]??host)
  const desc=escape(read('description')??tags.description??'')
  return {photo,title,desc}
}
const og=info('og'),x=info('twitter')
mkdirSync(dirname(output),{recursive:true})
writeFileSync(output,`<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Petit Goal · Aperçus de partage</title>
<style>
*{box-sizing:border-box}
body{margin:0;padding:32px 20px;background:#f3f5f7;color:#1b252a;font:15px/1.35 -apple-system,BlinkMacSystemFont,Arial,sans-serif}
main{max-width:1060px;margin:auto}
header{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:0 0 20px}
h1{font-size:26px;letter-spacing:-.5px;margin:0}
h2{font-size:16px;margin:0 0 10px}
p,small{margin:0;color:#596267;font-size:14px}
b,small{display:block}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:25px 30px}
article{background:#fff;box-shadow:0 0 0 1px #d6dadc;border-radius:10px;overflow:hidden}
img,.absent{display:block;width:100%;aspect-ratio:1.91;object-fit:cover}
.absent{background:#dce0e0;display:grid;place-content:center;color:#626b70}
.text{padding:13px 15px}
.wa{background:#efeae2;padding:16px}
.wa section{background:#d9fdd3;padding:4px;border-radius:10px;max-width:361px;margin:auto 0 auto auto;box-shadow:0 1px 1px #0002}
.wa .body{overflow:hidden;background:#cff2c7;border-radius:8px}
.wa .text{padding:9px 11px}
.wa b{font-size:14px;font-weight:600}
.wa p{font-size:13px;margin:3px 0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.wa small{font-size:12px}
.wa span{padding:6px 8px 3px;display:block;color:#027eb5;text-decoration:underline}
.fb .text{background:#f0f2f5;border-top:1px solid #ddd}
.fb small{text-transform:uppercase;font-size:12px}
.fb b{font-size:17px;line-height:1.28;margin:4px 0}
.fb p{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.x{position:relative;border-radius:15px}
.x img,.x .absent{aspect-ratio:2}
.x b{position:absolute;bottom:12px;left:12px;color:white;background:#000b;border-radius:4px;padding:4px 8px;font-size:14px;font-weight:500;max-width:94%}
.x+small{margin:7px 0}
.li{border-radius:0}
.li .text{background:#eef3f8}
.li small{margin-top:5px}
.grid>div{min-width:0}
@media(max-width:795px){main{max-width:520px}.grid{grid-template-columns:1fr}body{padding:24px 15px}}
</style></head>
<body><main>
<header><h1>Aperçus de partage</h1><p>Simulation locale · ${host}</p></header>
<div class="grid">
<div><h2>WhatsApp</h2><article class="wa"><section><div class="body">${og.photo}
  <div class="text"><b>${og.title}</b><p>${og.desc}</p><small>${host}</small></div></div>
  <span>${escape(page)}</span></section></article></div>
<div><h2>Facebook</h2><article class="fb">${og.photo}
  <div class="text"><small>${host}</small><b>${og.title}</b><p>${og.desc}</p></div></article></div>
<div><h2>X</h2><article class="x" title="${x.desc}">${x.photo}<b>${x.title}</b></article><small>De ${host}</small></div>
<div><h2>LinkedIn</h2><article class="li">${og.photo}
  <div class="text"><b>${og.title}</b><small>${host}</small></div></article></div>
</div></main></body></html>\n`)
console.log(output)
