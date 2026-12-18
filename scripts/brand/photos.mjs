import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import {shoot,lettering} from './capture.mjs'

const matches=[
  ['biyem',0,1,74,.7],['douala',2,0,118,-.3,52],['kribi',4,1,412,.1,85,377],['paris',5,6,152,-.9,110],
  ['rio',6,4,458,.3,47],['buenos',7,10,581,.1,52,596],['london',9,8,726,.3,137],['tokyo',10,9,374,-.2,85,348,true],
  ['biyem',0,1,88,-.5,69],['dschang',3,1,154,.5,92],['naples',8,0,758,-.8,81],['tokyo',10,6,300,.1,111,345]
]
export const slogans={fr:'Le quartier t’attend !',en:'Your street. Your game.'}

export async function photos(save){
  await shoot(async (take,page)=>{
    const font=readFileSync('node_modules/@fontsource/permanent-marker/files/permanent-marker-latin-400-normal.woff2')
    for(const [lang,text] of Object.entries(slogans)){
      const raw=await lettering(page,font,text.toUpperCase())
      await sharp(raw).trim({threshold:1}).png({palette:true}).toFile('scripts/brand/accroche-'+lang+'.png')
    }
    for(const hero of ['partage','youtube']){
      const frame=await take({hero},1520,1520)
      await sharp(frame).webp({quality:97,smartSubsample:true}).toFile('scripts/brand/'+hero+'.webp')
    }
    for(const [i,[stadium,home,away,ticks,veer,pass,shot,night]] of matches.entries()){
      const portrait=i>=8
      const format=portrait?'portrait':'paysage'
      const frame=await take({stadium,clubs:[home,away],ticks,veer,pass,shot,night},portrait?1080:1920,portrait?1920:1080)
      const image=await sharp(frame).jpeg({quality:92,chromaSubsampling:'4:4:4'}).toBuffer()
      await save('captures/'+format+'-'+stadium+'.jpg',image,'Match en vue de dessus · '+format)
    }
  })
}
