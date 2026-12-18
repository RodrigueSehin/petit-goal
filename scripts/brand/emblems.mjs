import {readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'

const original=readFileSync('src/logo.svg','utf8')
const ink='#082b2c'
const ball=original.match(/<g transform="translate\(398 51\) skewX\(8\)">([\s\S]+?)<\/g>/)[1]
const star=original.match(/<path d="M282 99.+?\/>/)[0]
const vector=(size,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${body}</svg>`

// Le O du menu devient l'emblème de l'application. Pour le masque, le ballon
// et l'étoile tiennent dans un disque centré de rayon 40 % de la largeur.
function emblem(maskable){
  return vector(1024,`
    <defs>
      <linearGradient id="lagoon" x2=".6" y2="1">
        <stop stop-color="#073747"/><stop offset=".56" stop-color="#008264"/><stop offset="1" stop-color="#002e34"/>
      </linearGradient>
      <linearGradient id="mango" x2=".15" y2="1">
        <stop stop-color="#fff769"/><stop offset=".55" stop-color="#ffdb27"/><stop offset="1" stop-color="#ff9e13"/>
      </linearGradient>
    </defs>
    <path fill="url(#lagoon)" d="M0 0h1024v1024H0z"/>
    <path fill="#09544c" d="M0 0h1024v42L0 646z"/>
    <path fill="#0dd7a4" d="M0 399L938 0h86v116L0 674z"/>
    <path fill="#ff5e3a" d="M0 610L1024 28v268L0 818z"/>
    <path fill="#ffd126" d="M0 773l1024-538v149L0 891z"/>
    <path fill="#05373e" d="M0 865l1024-573v48L0 968z"/>
    <path fill="#fff4c6" d="M0 521l209-116L0 542zM1024 118L857 204l167-109z"/>
    <g transform="translate(512 512) scale(${maskable?.78:1})">
      <g transform="translate(0 -48)">
        <circle cy="22" r="409" fill="#032830"/>
        <circle r="409" fill="url(#mango)" stroke="#082b2c" stroke-width="26"/>
        <g transform="rotate(-12) scale(12)">${ball}</g>
      </g>
      <g transform="translate(0 366) scale(4.8) translate(-282 -123)" stroke-linejoin="round">${star}</g>
    </g>`)
}

// Une encre unique laisse apparaître le support dans le ballon et les lettres.
function wordmark(variant){
  let logo=original
  if(variant==='fond-sombre'){
    const outline='<use href="#letters" transform="translate(2 5)" fill="#fff7d9" stroke="#fff7d9" stroke-width="33"/>'
    logo=logo.replace('<use href="#letters"',outline+'<use href="#letters"')
  }
  if(variant==='monochrome'){
    const paths=ball.slice(ball.indexOf('<path')).replaceAll('#0b3636',ink)
    logo=original.slice(0,original.indexOf('<use href="#letters"'))+`
    <g fill="${ink}">
      <use href="#pet"/><use href="#gol"/>
      <path fill-rule="evenodd" d="M398 -1a35 52 0 1 0 .01 0Z M398 27a24 24 0 1 0 .01 0Z"/>
      <g transform="translate(398 51) skewX(8)">${paths}</g>
      <path d="M-4 121L240 116L254 130L-18 128ZM322 116L568 122L552 126L311 131Z"/>
      ${star.replace('#ffdf3f',ink)}
    </g></g></svg>`
    logo=logo.replace(/<linearGradient.*?<\/linearGradient>/g,'')
  }
  // Préserver la pointe de l'étoile, y compris hors du viewBox du menu.
  const [x,y,w,h]=variant==='monochrome'?[9,17,592,166]:variant==='fond-sombre'?[9,5,605,178]:[9,11,600,172]
  return logo.replace('viewBox="0 0 616 181"',`width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}"`)
}

function ico(images){
  const head=Buffer.alloc(6+16*images.length)
  head.writeUInt16LE(1,2)
  head.writeUInt16LE(images.length,4)
  let offset=head.length
  images.forEach(({size,png},i)=>{
    const row=6+i*16
    head[row]=head[row+1]=size
    head.writeUInt16LE(1,row+4)
    head.writeUInt16LE(32,row+6)
    head.writeUInt32LE(png.length,row+8)
    head.writeUInt32LE(offset,row+12)
    offset+=png.length
  })
  return Buffer.concat([head,...images.map(i=>i.png)])
}

const raster=(svg,width)=>sharp(Buffer.from(svg),{density:288}).resize(width).png().toBuffer()
export async function emblems(save){
  for(const variant of ['fond-clair','fond-sombre','monochrome']){
    const svg=wordmark(variant)
    const usage=variant==='monochrome'?'Impression une couleur':'Sur '+variant.replace('-',' ')
    await save('logos/'+variant+'.svg',Buffer.from(svg),usage+' · vectoriel')
    for(const w of [256,512,1024,2048])await save('logos/'+variant+'-'+w+'.png',await raster(svg,w),usage)
  }
  for(const mask of [false,true]){
    const svg=emblem(mask)
    for(const size of [192,512,1024]){
      const file=(mask?'maskable':'icone')+'-'+size+'.png'
      const png=await raster(svg,size)
      await save('icone/'+file,png,(mask?'Icône adaptative':'Icône standard')+(size===1024?' · original':' · manifeste'))
      if(size!==1024)writeFileSync('public/'+file,png)
    }
    if(mask)continue
    writeFileSync('public/apple-touch-icon.png',await raster(svg,180))
  }
  // Conserver le signe historique très lisible dans un onglet de 16 pixels.
  const favicon=vector(60,'<circle cx="30" cy="30" r="29" fill="#054a37"/><path d="M30 8L35 24L52 24L38 34L43 51L30 41L16 51L22 34L8 24L25 24Z" fill="#ffd534"/>')
  writeFileSync('public/favicon.svg',favicon)
  const pages=await Promise.all([16,32,48].map(async size=>({size,png:await raster(favicon,size)})))
  writeFileSync('public/favicon.ico',ico(pages))
}
