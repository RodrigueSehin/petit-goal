// Dessin de face. Les numéros suivent la disposition standard de Gamepad.
// Seuls les deux chapeaux et les deux gâchettes changent de position.
const finish=`<defs>
  <linearGradient id="padIvory" x2=".18" y2="1">
    <stop stop-color="#fff"/><stop offset=".32" stop-color="#edf1fc"/>
    <stop offset=".78" stop-color="#cbd4e5"/><stop offset="1" stop-color="#95a1ba"/>
  </linearGradient>
  <linearGradient id="padGrip" x2=".9" y2=".28">
    <stop stop-color="#aab3c8"/><stop offset=".22" stop-color="#edf0f9"/><stop offset=".57" stop-color="#fff"/><stop offset="1" stop-color="#bbc6db"/>
  </linearGradient>
  <linearGradient id="padCarbon" x2="0" y2="1">
    <stop stop-color="#424b5c"/><stop offset=".48" stop-color="#232a37"/><stop offset="1" stop-color="#10131e"/>
  </linearGradient>
  <radialGradient id="padKey" cx=".41" cy=".23" r=".8">
    <stop stop-color="#626e83"/><stop offset=".58" stop-color="#303643"/><stop offset="1" stop-color="#111420"/>
  </radialGradient>
  <linearGradient id="padLight" x2=".16" y2="1">
    <stop stop-color="#6af6ff"/><stop offset="1" stop-color="#1670ff"/>
  </linearGradient>
</defs>`

const mirror=(part:string)=>part+'<g transform="translate(360) scale(-1 1)">'+part+'</g>'
const metal='url(#padCarbon)',white='url(#padIvory)',black='#080e1b'
const group=(i:number,x:number,y:number,detail:string)=>`<g data-btn="${i}" transform="translate(${x} ${y})">${detail}</g>`
const label=(text:string)=>`<text class="padGlyph" y="5.7" font-size="16" fill="currentColor">${text}</text>`

function shoulders(ps:boolean){
  return [0,1].map(side=>{
    const x=side?288:72,hand=side?'R':'L'
    return group(6+side,x,12,`
      <g class="travel"><rect x="-22" y="-10" rx="11" width="44" height="38" fill="${metal}" stroke="${black}" stroke-width="3"/>
      <rect class="pressure" x="-21" y="-9" rx="10" width="42" height="34" fill="#ffdc40" opacity="0"/>
      ${label(hand+(ps?'2':'T'))}</g>`)+
      group(4+side,x,34,`<rect class="padKey" x="-31" y="-12" width="62" height="26" rx="12" fill="${metal}" stroke="${black}" stroke-width="3"/>${label(hand+(ps?'1':'B'))}`)
  }).join('')
}

function stick(i:number,x:number,y:number){
  return `<g transform="translate(${x} ${y})">
    <circle r="30" fill="${metal}" stroke="#202634" stroke-width="3"/>
    <circle r="26" fill="#090f1b" stroke="#50596b" stroke-width="1.5"/>
    <g data-stick="${i}" data-btn="${10+i}">
      <circle cy="2" r="20.5" fill="#03060d"/>
      <circle class="padKey" r="19.5" fill="url(#padKey)" stroke="#929fb3" stroke-width="1.6"/>
      <circle class="stickCap" r="14.3" fill="${metal}" stroke="#101825" stroke-width="1.7"/>
      <path d="M-10 -9q10-9 20 0" fill="none" stroke="#ffffff47" stroke-width="1.5"/>
      <circle class="stickDot" r="4" fill="#77ffed" opacity="0"/>
    </g>
  </g>`
}

function direction(x:number,y:number,ps:boolean){
  return `<g transform="translate(${x} ${y})">
    <circle r="33" fill="${ps?'#a4aeca':'#060b13'}" stroke="${ps?'#f8faff':'#495365'}" stroke-width="2"/>
    ${[12,15,13,14].map((n,j)=>`<g data-btn="${n}" transform="rotate(${j*90})">
      <path class="padKey" fill="${ps?white:metal}" stroke="${ps?'#495469':black}" stroke-width="2"
        d="M-10-13v-12q0-5 5-5H5q5 0 5 5v12L2-5q-2 2-4 0z"/>
      <path class="padGlyph" d="M-5-17l5-7 5 7z" fill="${ps?'#384352':'#acbed1'}"/>
    </g>`).join('')}
  </g>`
}

const signs=['<path d="M-6-6 6 6M6-6-6 6"/>','<circle r="8"/>','<rect x="-7" y="-7" width="14" height="14" rx=".7"/>','<path d="M0-9 9 7H-9Z"/>']
function face(ps:boolean){
  const colors=ps?['#83c5ff','#ff8282','#f4a4ed','#72f4db']:['#92ec62','#ff786a','#6abaff','#ffda4d']
  return [[0,25],[25,0],[-25,0],[0,-25]].map(([x,y],i)=>group(i,291+x,95+y,`
    <circle cy="1.3" r="14.7" fill="#080e18" stroke="${ps?'#a9b5cd':'#526074'}" stroke-width="1.5"/>
    <circle class="padKey" r="13" fill="url(#padKey)"/>
    <g color="${colors[i]}">${ps?`<g class="padGlyph" fill="none" stroke="currentColor" stroke-width="3.4">${signs[i]}</g>`:label('ABXY'[i])}</g>
  `)).join('')
}

// One recessed monogram, cut into the touch surface or the dark shell.
// The two edge highlights remain visible at recording size without fonts.
function engraving(ps:boolean){
  const cut='M-20-10h6V5h9v5h-15ZM-2-10h5L13 1v-11h6v20h-5L4-1v11h-6Z'
  return `<g data-engraving="SGR" transform="translate(180 ${ps?70:139}) skewX(-9)" pointer-events="none">
    <path d="${cut}" transform="translate(0 1.6)" fill="${ps?'#ffffff':'#657083'}"/>
    <path d="${cut}" fill="${ps?'#77859e':'#0b111c'}" stroke="${ps?'#576483':'#050911'}" stroke-width=".85"/>
    <path d="M-19-9h4M-1-9h3l11 12M14-9h4" stroke="${ps?'#4b5672':'#020411'}" stroke-width="1.4" fill="none"/>
  </g>`
}

function dualSense(){
  return `
    <path d="M46 55Q65 29 180 40Q295 29 314 55Q374 218 325 241L308 242Q302 240 281 187Q273 169 257 169H103Q87 169 79 187Q58 240 52 242L35 241Q-14 218 46 55Z"
          fill="${metal}" stroke="${black}" stroke-width="4"/>
    ${mirror(`
      <path d="M110 39Q62 42 47 47C29 55-2 169 7 215Q12 241 38 241Q44 242 54 212C75 149 111 124 119 105Z"
            fill="url(#padGrip)" stroke="#17202e" stroke-width="3"/>
      <path d="M47 51C31 63 5 165 12 207" fill="none" stroke="#ffffff9c" stroke-width="3"/>
      <path d="M109 42L119 93Q122 108 140 108" fill="none" stroke="url(#padLight)" stroke-width="7"/>
    `)}
    ${group(17,180,0,`<path class="padKey" d="M-67 42Q-66 36-57 36Q0 33 57 36Q66 36 67 42L58 91Q56 104 43 104H-43Q-56 104-58 91Z" fill="${white}" stroke="#8492a9" stroke-width="1.5"/>`)}
    ${engraving(true)}
    ${[8,9].map((i,j)=>group(i,j?261:99,59,`<rect class="padKey" x="-5" y="-10" width="10" height="20" rx="5" fill="${white}" stroke="#536079" stroke-width="1.7" transform="rotate(${j?12:-12})"/>`)).join('')}
    <path d="M-14 114h28m-24 6h20" transform="translate(180)" stroke="${black}" stroke-width="3.1" stroke-dasharray=".5 5"/>
    ${group(16,180,138,`<path class="padKey" d="M0-10 3-3 11-3 5 2 7 10 0 5-7 10-5 2-11-3-3-3Z" fill="#b1bace" stroke="${black}"/>`)}
    <rect x="170" y="154" width="20" height="3" rx="1.5" fill="#636e83"/>
    ${direction(69,95,true)}${stick(0,122,137)}${stick(1,238,137)}${face(true)}
  `
}

function xbox(){
  return `
    <path d="M52 48C75 35 124 43 180 43S285 35 308 48C339 65 376 219 343 237Q318 253 289 211Q270 179 253 177H107Q90 179 71 211Q42 253 17 237C-16 219 21 65 52 48Z"
      fill="${metal}" stroke="${black}" stroke-width="4"/>
    ${mirror(`<path d="M16 229Q-2 183 39 73Q56 39 112 46" stroke="#ffffff45" fill="none" stroke-width="3"/>`)}
    ${group(16,180,67,`<circle class="padKey" r="16" fill="#eaf6ff" stroke="${black}" stroke-width="3"/><path d="M-10 9Q-1-5 8-10M10 9Q1-5-8-10" stroke="#1d293a" stroke-width="4" fill="none"/>`)}
    ${[8,9].map((i,j)=>group(i,j?204:156,99,`<circle class="padKey" r="12" fill="${metal}" stroke="${black}"/><path class="padGlyph" d="${j?'M-5-4H5M-5 0H5M-5 4H5':'M-3-2h9v7h-9zM-6 2v-7h9'}" fill="none" stroke="#fff"/>`)).join('')}
    ${engraving(false)}
    ${stick(0,69,94)}${direction(120,146,false)}${stick(1,240,144)}${face(false)}
  `
}

export function controllerArt(ps:boolean){
  return `<svg viewBox="-1 -2 362 250" aria-hidden="true">${finish}${shoulders(ps)}${ps?dualSense():xbox()}</svg>`
}
