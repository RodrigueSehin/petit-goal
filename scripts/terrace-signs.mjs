// node scripts/terrace-signs.mjs · Même Chromium et mêmes caractères que les affiches du jeu.
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright-core'
import sharp from 'sharp'

const file=path=>fileURLToPath(new URL('../'+path,import.meta.url))
const data=async(path,mime)=>'data:'+mime+';base64,'+(await readFile(file(path))).toString('base64')
const signs=[
  ['travora.svg','Travora','#103542','#fff1d2','#ec987d',40,84,142,316,69,0],
  ['travora-books.svg','Travora Books','#fff0d7','#123746','#ce3c53',29,75,118,364,66,1],
  ['tchope.webp','Tchope','#fef8f1','#c04913','#ed781d',27,108,140,312,81,0],
  ['shadcn-pages.svg','Shadcn Pages','#172630','#e6e7de','#758888',24,76,115,354,66,2]
]
const marks=await Promise.all(signs.map(([name])=>data('brand/chez-ln/'+name,name.endsWith('svg')?'image/svg+xml':'image/webp')))
const fonts=await Promise.all(['barlow-latin-900-italic','barlow-condensed-latin-800-normal','barlow-condensed-latin-600-normal'].map(name=>
  data('node_modules/@fontsource/'+name.split('-latin')[0]+'/files/'+name+'.woff2','font/woff2')))

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true})
try{
  const page=await browser.newPage()
  const texture=await page.evaluate(async({signs,fonts,marks})=>{
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=1024
    const c=canvas.getContext('2d')
    c.scale(2,2)
    await Promise.all(fonts.map(async(src,i)=>{
      document.fonts.add(await new FontFace('paint'+i,'url('+src+')').load())
    }))
    for(const [i,[,title,base,ink,trim,left,size,x,width,height,font]] of signs.entries()){
      c.fillStyle=base
      c.fillRect(0,0,512,128)
      const mark=new Image()
      mark.src=marks[i]
      await mark.decode()
      c.drawImage(mark,left,(128-size)/2,size,size)
      c.fillStyle=trim
      // Le liseré s'arrête avant les bords pour isoler les mipmaps des enseignes.
      for(const y of [10,115]){
        c.fillRect(16,y,480,3)
        if(i===2)for(const side of [16,468])for(let n=0;n<4;n++)
          c.fillRect(side+8*n,y===10?14:106,5,8)
      }
      for(const edge of [15,497]){
        c.beginPath()
        c.arc(edge,64,3.5,0,Math.PI*2)
        c.fill()
      }
      c.save()
      c.font='160px paint'+font
      const m=c.measureText(title)
      c.translate(x,(128-height)/2)
      c.scale(width/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),height/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))
      c.fillStyle=ink
      c.fillText(title,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent)
      c.restore()
      c.translate(0,128)
    }
    return canvas.toDataURL().split(',')[1]
  },{signs,marks,fonts})
  // Filtrer séparément les quatre bandes pour garder les marges d'une seule couleur.
  const raw=Buffer.from(texture,'base64')
  const strips=await Promise.all(signs.map(async(_,i)=>({
    input:await sharp(raw).extract({left:0,top:i*256,width:1024,height:256}).resize(512).png().toBuffer(),
    left:0,top:i*128
  })))
  const palette=await sharp({create:{width:512,height:512,channels:3,background:'#000'}})
    .composite(strips).png({palette:true,colours:128,dither:0}).toBuffer()
  const image=await sharp(palette).webp({lossless:true,effort:6}).toFile(file('public/chez-ln.webp'))
  console.log('public/chez-ln.webp',image.width,image.height,image.size)
}finally{await browser.close()}
