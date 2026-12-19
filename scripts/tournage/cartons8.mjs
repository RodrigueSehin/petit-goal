// Les titres sont rendus à la définition du master, sans police système pour les glyphes.
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import sharp from 'sharp'
const dir=resolve(process.env.W||'brand/video/gameplay/rushes','cards')
mkdirSync(dir,{recursive:true})
const {titles}=JSON.parse(readFileSync('brand/video/gameplay/plans.json'))
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH,args:['--disable-gpu','--mute-audio']})
const png=(s,id)=>writeFileSync(dir+'/'+id+'.png',Buffer.from(s.split(',')[1],'base64'))
try{
  const page=await browser.newPage()
  await page.evaluate(async({font,logo})=>{
    const face=new FontFace('Anton','url(data:font/woff2;base64,'+font+')')
    document.fonts.add(await face.load())
    const symbol=new Image()
    symbol.src='data:image/svg+xml;base64,'+logo
    await symbol.decode()
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
    canvas.width=3840
    function letter(text,x,y,size,side,ink,outline){
      ctx.font=size+'px Anton'
      ctx.textBaseline='middle';ctx.textAlign=side
      ctx.lineJoin='round';ctx.strokeStyle='#071a24'
      ctx.lineWidth=outline;ctx.fillStyle=ink
      ctx.shadowColor='rgba(0, 15, 24, .35)';ctx.shadowBlur=10;ctx.shadowOffsetY=8
      ctx.strokeText(text,x,y);ctx.shadowColor='transparent'
      ctx.fillText(text,x,y)
      return ctx.measureText(text).width
    }
    window.card=({text,align})=>{
      canvas.height=200
      const width=letter(text,align==='right'?3624:216,92,119,align,'#fffef5',19)
      return {width,png:canvas.toDataURL()}
    }
    canvas.height=2160
    const bg=ctx.createRadialGradient(1900,900,230,1900,900,2190)
    bg.addColorStop(0,'#087367');bg.addColorStop(.57,'#06484b');bg.addColorStop(1,'#021923')
    ctx.fillStyle=bg;ctx.fillRect(0,0,3840,2160)
    ctx.save()
    ctx.translate(1920,1080);ctx.rotate(-.166)
    ctx.strokeStyle='rgba(109,239,201,.098)';ctx.lineWidth=12
    ctx.beginPath();ctx.arc(0,0,851,0,2*Math.PI);ctx.stroke()
    ctx.beginPath();ctx.moveTo(0,-1450);ctx.lineTo(0,1450);ctx.stroke()
    for(const side of [-1,1]){
      ctx.beginPath();ctx.rect(side*1660,-890,side*600,1780);ctx.stroke()
      ctx.beginPath();ctx.arc(side*1660,0,16,0,Math.PI*2);ctx.fillStyle=ctx.strokeStyle;ctx.fill()
    }
    ctx.restore()
    const plate=document.createElement('canvas')
    plate.width=3840;plate.height=2160;plate.getContext('2d').drawImage(canvas,0,0)
    window.end=n=>{
      canvas.height=2160
      ctx.drawImage(plate,0,0)
      ctx.save();ctx.translate(1920,851)
      const zoom=1+.053*n/119
      ctx.scale(zoom,zoom);ctx.drawImage(symbol,-1232,-362,2464,724)
      ctx.restore()
      if(n>=12){
        letter('Play in your browser',1920,1374,91,'center','#fffef5',9)
        letter('petitgoal.lndev.me',1920,1552,145,'center','#ffda47',14)
      }
      return canvas.toDataURL()
    }
  },{font:readFileSync('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2').toString('base64'),
    logo:Buffer.from(readFileSync('src/logo.svg','utf8').replace('<svg ','<svg width="2464" height="724" ')).toString('base64')})
  for(const t of titles){
    const {width,png:data}=await page.evaluate(t=>window.card(t),t)
    png(data,t.from)
    const x=t.align==='right'?3624-width:216
    t.box=[x-14,114,x+width+14,314]
  }
  writeFileSync(dir+'/boxes.json',JSON.stringify(titles,null,2))
  for(const [id,background] of [['black','#000'],['white','#fff']]){
    await sharp({create:{width:3840,height:2160,channels:4,background}}).png().toFile(dir+'/'+id+'.png')
  }
  for(let n=0;n<120;n++){
    const data=await page.evaluate(n=>window.end(n),n)
    png(data,String(n).padStart(4,'0'))
    if(n===14)await sharp(dir+'/0014.png').resize(960).jpeg({quality:92}).toFile(dir+'/end.jpg')
  }
}finally{await browser.close()}
