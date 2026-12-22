import {writeFileSync} from 'node:fs'
import sharp from 'sharp'

// Les logos et l'icône viennent du logo Petit Poto livré en PNG transparent.
const LOGO='public/images/Petit_Poto_Logo.png'
const ink='#082b2c'
const vector=(size,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${body}</svg>`

const logoPng=width=>sharp(LOGO).resize({width}).png().toBuffer()

// Fond clair : le logo tel quel. Fond sombre : un contour crème élargi autour
// de la silhouette. Monochrome : les parties claires du logo en une seule encre.
async function wordmark(variant,width){
  const base=await sharp(LOGO).resize({width}).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const {data,info}=base,{width:w,height:h}=info
  if(variant==='fond-clair')return sharp(data,{raw:info}).png().toBuffer()
  if(variant==='monochrome'){
    const out=Buffer.alloc(w*h*4),[r,g,b]=[8,43,44]
    for(let i=0;i<w*h;i++){
      const lum=(data[i*4]*.3+data[i*4+1]*.59+data[i*4+2]*.11)/255
      out[i*4]=r;out[i*4+1]=g;out[i*4+2]=b
      out[i*4+3]=lum>.34?(data[i*4+3]>200?255:data[i*4+3]):0
    }
    return sharp(out,{raw:info}).png().toBuffer()
  }
  // Fond sombre : halo crème obtenu en floutant puis en seuillant l'alpha.
  const alpha=await sharp(data,{raw:info}).extractChannel(3).blur(Math.max(2,width/180)).threshold(20).raw().toBuffer()
  const halo=Buffer.alloc(w*h*4)
  for(let i=0;i<w*h;i++){halo[i*4]=255;halo[i*4+1]=247;halo[i*4+2]=217;halo[i*4+3]=alpha[i]}
  return sharp(halo,{raw:info}).composite([{input:await sharp(data,{raw:info}).png().toBuffer()}]).png().toBuffer()
}

// Le ballon du O, avec son anneau orange, devient l'emblème de l'application.
// Pour le masque adaptatif, il tient dans un disque de 40 % de la largeur.
async function emblem(maskable){
  const ball=await sharp(LOGO).extract({left:1340,top:185,width:240,height:240}).png().toBuffer()
  const disc=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><circle cx="120" cy="121" r="119" fill="#fff"/></svg>')
  const round=await sharp(ball).composite([{input:disc,blend:'dest-in'}]).png().toBuffer()
  const size=maskable?560:700
  const ballLayer=await sharp(round).resize(size).png().toBuffer()
  const back=vector(1024,`
    <defs><linearGradient id="g" x2=".6" y2="1"><stop stop-color="#064a38"/><stop offset=".6" stop-color="#009e60"/><stop offset="1" stop-color="#03402f"/></linearGradient></defs>
    <path fill="url(#g)" d="M0 0h1024v1024H0z"/>
    <path fill="#f77f00" d="M0 610L1024 28v268L0 818z"/>
    <path fill="#fff" d="M0 773l1024-538v149L0 891z"/>
    <path fill="#05382c" d="M0 865l1024-573v48L0 968z"/>
    <circle cx="512" cy="512" r="${size/2+28}" fill="#032a22"/>
    <circle cx="512" cy="512" r="${size/2+12}" fill="#fff"/>`)
  return sharp(Buffer.from(back),{density:72}).composite([{input:ballLayer,left:Math.round(512-size/2),top:Math.round(512-size/2)}]).png().toBuffer()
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

export async function emblems(save){
  for(const variant of ['fond-clair','fond-sombre','monochrome']){
    const usage=variant==='monochrome'?'Impression une couleur':'Sur '+variant.replace('-',' ')
    const big=await wordmark(variant,2048)
    // Le SVG enveloppe le PNG : le logo livré est une image, pas un tracé.
    const h=Math.round(2048*725/2170)
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1024" height="${Math.round(h/2)}" viewBox="0 0 2048 ${h}"><image width="2048" height="${h}" xlink:href="data:image/png;base64,${(await sharp(big).resize({width:1024}).png({compressionLevel:9}).toBuffer()).toString('base64')}"/></svg>`
    await save('logos/'+variant+'.svg',Buffer.from(svg),usage+' · SVG enveloppant le PNG')
    for(const w of [256,512,1024,2048])await save('logos/'+variant+'-'+w+'.png',await wordmark(variant,w),usage)
  }
  for(const mask of [false,true]){
    const master=await emblem(mask)
    for(const size of [192,512,1024]){
      const file=(mask?'maskable':'icone')+'-'+size+'.png'
      const png=await sharp(master).resize(size).png({palette:true,quality:90,effort:8}).toBuffer()
      await save('icone/'+file,png,(mask?'Icône adaptative':'Icône standard')+(size===1024?' · original':' · manifeste'))
      if(size!==1024)writeFileSync('public/'+file,png)
    }
    if(mask)continue
    writeFileSync('public/apple-touch-icon.png',await sharp(master).resize(180).png({palette:true,quality:90}).toBuffer())
  }
  // Le ballon seul reste lisible dans un onglet de 16 pixels.
  const ball=await sharp(await emblem(false)).resize(60).png().toBuffer()
  const favicon=vector(60,`<image width="60" height="60" xlink:href="data:image/png;base64,${ball.toString('base64')}" xmlns:xlink="http://www.w3.org/1999/xlink"/>`)
  writeFileSync('public/favicon.svg',favicon)
  const pages=await Promise.all([16,32,48].map(async size=>({size,png:await sharp(await emblem(false)).resize(size).png().toBuffer()})))
  writeFileSync('public/favicon.ico',ico(pages))
}
