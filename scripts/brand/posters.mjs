import sharp from 'sharp'
import {readFileSync} from 'node:fs'

// Chaque cadrage place le logo, le centre du ballon et la rupture de couleur.
// Les formats étroits passent sous le titre. Sur YouTube, le bloc complet
// reste dans les 1543 × 422 px communs au mobile, au bureau et au téléviseur.
export const formats={
  partage:[1200,630,'Carte de partage',68,192,511],
  x:[1500,500,'Bannière X',164,101,580],
  youtube:[2560,1440,'Bannière YouTube',550,559,688],
  facebook:[851,315,'Couverture Facebook',93,70,325],
  instagram:[1080,1080,'Publication Instagram',176,35,728],
  story:[1080,1920,'Story verticale',92,278,896],
  'capsule-616':[616,353,'Capsule de boutique',32,111,263],
  'capsule-920':[920,430,'En-tête de boutique',51,122,391]
}
const colors=`<defs>
  <linearGradient id="sky" x1=".05" y1="0" x2=".67" y2=".96">
    <stop stop-color="#073748"/><stop offset=".55" stop-color="#00413f"/><stop offset="1" stop-color="#008865"/>
  </linearGradient>
  <linearGradient id="bolt" x1="0" y1="0" x2=".3" y2="1">
    <stop stop-color="#98ffb2"/><stop offset=".44" stop-color="#00ce91"/><stop offset=".52" stop-color="#04ae82"/>
    <stop offset=".525" stop-color="#ffe55c"/><stop offset=".8" stop-color="#ffcb18"/><stop offset="1" stop-color="#ff872d"/>
  </linearGradient>
  <radialGradient id="dots" cx=".42" cy=".48" r=".64">
    <stop offset=".28" stop-color="black"/><stop offset="1" stop-color="white"/>
  </radialGradient>
  <pattern id="print" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(19)">
    <circle cx="5" cy="5" r="2.6" fill="#46f5b2"/>
  </pattern>
  <mask id="fade"><rect width="1200" height="1100" fill="url(#dots)"/></mask>
  <radialGradient id="light">
    <stop stop-color="#fff6c1" stop-opacity="0"/><stop offset=".69" stop-color="#ffeaa0" stop-opacity=".035"/>
    <stop offset="1" stop-color="#042e37" stop-opacity=".31"/>
  </radialGradient>
</defs>`

function panel(vertical){
  const edge=vertical?'M0 0H1200V905L750 950L828 934L161 1060L252 1027L0 1087Z':
    'M0 0H1200L1096 335L1140 261L1064 546L1111 451L952 1100H0Z'
  return `
    <clipPath id="cut"><path d="${edge}"/></clipPath>
    <g clip-path="url(#cut)">
      <rect width="1200" height="1100" fill="url(#sky)"/>
      <g fill="#098875" opacity=".45">
        <path d="M0 0H410L0 177L106 103L0 135ZM1200 0H752L566 297L629 227L596 292Z"/>
        <path d="M-2 812L270 704L197 747L450 675L0 1004ZM-2 1009L515 763L28 1087H-2Z"/>
        <path d="M1200 1074V348L874 838L930 789L658 1100Z"/>
      </g>
      <path d="M0 0H1200V1100H0Z" fill="url(#print)" opacity=".38" mask="url(#fade)"/>
      <path fill="#0ad89a" d="M0 186L326 14L266 32L347 0H202L0 133ZM0 111L122 34L0 92ZM0 211L134 123L0 192Z"/>
      <path fill="#fff4ac" d="M0 148L196 49L0 158ZM101 1100L367 948L79 1100Z"/>
      <path fill="#ffcf26" d="M0 987L228 914L57 991L423 889L0 1100Z"/>
      <path fill="#ff623d" d="M0 1046L315 938L0 1100Z"/>
      ${vertical?`
        <path fill="url(#bolt)" d="M0 1046L487 958L390 988L1200 836V1100H0Z"/>
        <path fill="#fff8d0" d="M93 1056L517 974L195 1044ZM1130 892L1200 863V878Z"/>`:`
        <path fill="url(#bolt)" d="M1123 0L1177 0L1117 114L1215 0V1100H859L1006 688L976 718L1087 364L1039 412Z"/>
        <path fill="#fff6b3" d="M1178 0L1085 308L1159 0ZM969 835L901 1100H874Z"/>
        <path fill="#ff613a" d="M949 941L904 1100H888Z"/>`}
    </g>`
}

function headline(lang,x,y,width){
  const logo=readFileSync('src/logo.svg','utf8').replace(/^<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'')
  const text=readFileSync('scripts/brand/accroche-'+lang+'.png','base64')
  return `
    <g transform="translate(${x} ${y}) scale(${width/600}) rotate(-3.4 300 100)">
      <g transform="translate(-9 0)">${logo}</g>
      <g transform="translate(-3 11) rotate(1 300 241)">
        <image x="54" y="198" width="492" height="53" preserveAspectRatio="none" xlink:href="data:image/png;base64,${text}"/>
        <path fill="#ffcd1f" d="M284 260Q429 247 545 263L461 261L510 266L404 264L498 271L299 262Z"/>
      </g>
    </g>`
}

export async function poster(name,lang='fr'){
  const [w,h,,x,y,width]=formats[name],vertical=h>=w
  const zoom=w>=1080?1:2
  const size=Math.round((vertical?(name==='story'?1.18:1):w/h>2.4?.536:.576)*w)
  const left=Math.round(vertical?(w-size)/2:w-size)
  const top=name==='instagram'?206:Math.round(vertical?h-size:(h-size)/2)
  const picture=await sharp(name==='youtube'?'scripts/brand/youtube.webp':'scripts/brand/partage.webp').resize(size*zoom)
    .modulate({saturation:1.08})
    .extract({top:Math.max(0,-top)*zoom,left:Math.max(0,-left)*zoom,width:Math.min(w,size)*zoom,height:Math.min(h-Math.max(0,top),size)*zoom})
    .extend({top:Math.max(0,top)*zoom,bottom:0,left:Math.max(0,left)*zoom,right:0,background:'#00413f'})
    .raw().toBuffer({resolveWithObject:true})
  const edge=vertical?(name==='story'?944:492):(w/h>2.4?.598:.585)*w
  const ink=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w*zoom}" height="${h*zoom}" viewBox="0 0 ${w} ${h}">
    ${colors}
    <rect width="${w}" height="${h}" fill="url(#light)"/>
    <g transform="scale(${vertical?w/1200:edge/1200} ${vertical?edge/1100:h/1100})">${panel(vertical)}</g>
    ${headline(lang,x,y,width)}
  </svg>`)
  const flat=await sharp(picture.data,{raw:{width:w*zoom,height:h*zoom,channels:3}}).composite([{input:ink}]).raw().toBuffer({resolveWithObject:true})
  const ceiling=name==='facebook'?100000:name==='partage'?300000:5_000_000
  for(let quality=name==='facebook'?85:name==='partage'?85:93;quality>=65;quality-=4){
    const file=await sharp(flat.data,{raw:flat.info}).resize(w,h).jpeg({quality,chromaSubsampling:'4:4:4',mozjpeg:ceiling<=300000}).toBuffer()
    if(file.length<ceiling)return file
  }
  throw Error('Image trop lourde pour '+name)
}
