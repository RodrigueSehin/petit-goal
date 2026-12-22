import type { Club } from './squads.ts'
import type { StadiumId } from './stadiums.ts'
import type { Period } from './ui/daylight.ts'
import { localAsset } from './streams.ts'

// Dessins en quatre encres sur les écussons, dans un repère de 80 px.
const symbols=[
  '<g><ellipse cx="40" cy="26" rx="6.5" ry="11"/><ellipse cx="40" cy="26" rx="6.5" ry="11" transform="rotate(72 40 40)"/><ellipse cx="40" cy="26" rx="6.5" ry="11" transform="rotate(144 40 40)"/><ellipse cx="40" cy="26" rx="6.5" ry="11" transform="rotate(216 40 40)"/><ellipse cx="40" cy="26" rx="6.5" ry="11" transform="rotate(288 40 40)"/></g><circle cx="40" cy="40" r="5" fill="var(--badge)"/>',
  '<ellipse cx="21" cy="33" rx="8" ry="12"/><ellipse cx="59" cy="33" rx="8" ry="12"/><ellipse cx="40" cy="33" rx="13" ry="15"/><path d="M35 43h10v15q0 6-5 6t-5-6z"/><path d="M31 47q-6 9-1 14M49 47q6 9 1 14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="34" cy="30" r="2" fill="var(--badge)"/><circle cx="46" cy="30" r="2" fill="var(--badge)"/>',
  '<path d="M14 44h52q-4 10-14 13H28Q18 54 14 44Z"/><path d="M38 14h3v30h-3zM43 14v28h15zM36 22v20H22z"/><path d="M24 62q5-3 9 0t9 0 9 0 5-1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  '<path d="M40 10L45 13L46 24L53 25L59 30L55 35L48 34L47 44L53 48L57 54L52 56L46 51L43 58L40 66L37 58L34 51L28 56L23 54L27 48L33 44L32 34L25 35L21 30L27 25L34 24L35 13Z"/><circle cx="43" cy="20" r="1.7" fill="var(--badge)"/><circle cx="37" cy="20" r="1.7" fill="var(--badge)"/>',
  '<path d="M38 65Q42 46 38 30l5-1Q47 48 45 65z"/><path d="M40 29Q28 16 14 26Q27 21 38 31ZM40 29Q52 16 66 26Q53 21 42 31ZM40 29Q34 12 20 12Q34 15 39 28ZM40 29Q46 12 60 12Q46 15 41 28Z"/><circle cx="36" cy="33" r="2.6"/><circle cx="45" cy="33" r="2.6"/><path d="M26 65h28" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  '<path d="M24 24q0-9 16-9t16 9v20q0 5-5 5H29q-5 0-5-5ZM32 50l-8 9h6l7-9Zm17 0 8 9h-6l-7-9Z"/><path fill="var(--badge)" d="M29 23h9v12h-9Zm13 0h9v12h-9Z"/><circle cx="31" cy="42" r="2" fill="var(--badge)"/><circle cx="49" cy="42" r="2" fill="var(--badge)"/>',
  '<path d="M39 57Q29 54 34 44C38 39 19 38 24 31Q30 23 43 24C56 27 42 40 45 47Q49 60 39 57Z"/><circle cx="27" cy="22" r="5"/><circle cx="38" cy="18" r="4"/><circle cx="47" cy="19" r="3.7"/><circle cx="53" cy="24" r="3"/><circle cx="55" cy="31" r="2.4"/>',
  '<path d="M25 48q7-19 6-27C57 13 56 38 36 39Q55 32 49 25L43 23 35 52Z"/><path d="M47 36l-4 17Q53 46 58 46Q48 50 42 60L35 57Z"/><path stroke="currentColor" stroke-width="2.4" fill="none" d="M20 33Q17 12 40 16M54 29Q60 36 57 41"/>',
  '<path d="M15 19Q40 30 65 18" fill="none" stroke="currentColor" stroke-width="3"/><path d="M27 22l7 1q4 8 10 0l7-1 11 8-5 10-6-4v16H28V35l-6 4-5-9z"/>',
  '<path stroke="currentColor" stroke-width="3.9" fill="none" d="M17 17l39 37M36 16l24 23M19 36l23 22M61 17L24 54M44 16L20 39M61 36L38 58"/>',
  '<path d="M19 39h42v6H19Zm6-10h30q6 0 7 7H19zm16-17 6 14H35zM24 48h32v4H24z"/><circle cx="28" cy="42" r="2" fill="var(--badge)"/><circle cx="52" cy="42" r="2" fill="var(--badge)"/>',
  '<path d="M12 52V28q0-6 6-6h34q7 0 11 9l5 9v12z"/><path fill="var(--badge)" d="M18 28h10v10H18zm14 0h10v10H32zm14 0h7q3 0 5 6v4H46z"/><path d="M20 16h26v4H20z"/><circle cx="26" cy="54" r="5.5" fill="var(--badge)" stroke="currentColor" stroke-width="2.5"/><circle cx="56" cy="54" r="5.5" fill="var(--badge)" stroke="currentColor" stroke-width="2.5"/>',
  '<path d="M17 52h46v5H17zM26 52V20h4v32zM50 52V20h4v32z"/><path d="M28 21L17 50M28 21L44 50M52 21L36 50M52 21L63 50" fill="none" stroke="currentColor" stroke-width="2"/><path d="M24 64q5-3 8 0t8 0 8 0 4-1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  '<circle cx="46" cy="27" r="11"/><path d="M16 35q14-9 27 3t20-2v7q-12 11-25 0t-21-1zM21 49q10-8 21 1t16-1l-4 8q-9 5-16-1t-12-1z"/>',
  '<path d="M40 12l6 17 15-6-11 13 13 11-17-3-6 19-5-19-18 3 12-11-9-13 15 6Z"/><path d="M40 26l6 10-6 9-6-9z" fill="#ed7095"/>',
  '<path d="M15 47 32 21l6 10 6-13 21 29H53l-9-14-5 11-7-10-7 13Z"/><path fill="#d52c49" d="M22 51h36l-18 9z"/>'
]
let flagClips=0
export function badge(team:Club){
  if(team.flag){
    const [a,b,c]=team.flag,clip='pgFlag'+team.id+'-'+(++flagClips)
    const fill=team.flagCode?`<image href="${localAsset('flags/'+team.flagCode+'.svg')}" x="8" y="2" width="64" height="72" preserveAspectRatio="xMidYMid slice"/>`:
      `<rect x="0" y="0" width="31" height="80" fill="${a}"/><rect x="30" y="0" width="21" height="80" fill="${b}"/><rect x="50" y="0" width="30" height="80" fill="${c}"/>`
    return `<svg viewBox="0 0 80 80" class="pgBadge" aria-hidden="true" style="--badge:${team.primary}"><defs><clipPath id="${clip}"><path d="M11 14Q40 3 69 14L64 45Q59 60 40 71Q20 60 16 45Z"/></clipPath></defs>
    <path fill="#08232c" stroke="#fff3cb" stroke-width="2" d="M6 10Q40-3 74 10L69 47Q62 65 40 77Q17 65 11 47Z"/>
    <g clip-path="url(#${clip})">${fill}</g>
    <path d="M12 14Q33 6 57 11L18 48Z" fill="#ffffff16"/></svg>`
  }
  const fg=team.id===9||team.id===10?team.secondary:team.id===1?team.accent:team.secondary
  return `<svg viewBox="0 0 80 80" class="pgBadge" aria-hidden="true" style="--badge:${team.primary};color:${fg}">
    <path fill="#08232c" stroke="#fff3cb" stroke-width="2" d="M6 10Q40-3 74 10L69 47Q62 65 40 77Q17 65 11 47Z"/>
    <path fill="${team.primary}" stroke="${team.accent}" stroke-width="2" d="M11 14Q40 3 69 14L64 45Q59 60 40 71Q20 60 16 45Z"/>
    <g fill="currentColor">${symbols[team.id]}</g><path d="M12 14Q33 6 57 11L18 48Z" fill="#ffffff16"/>
    </svg>`
}

// Une ligne de toit propre à chaque lieu derrière le nom du terrain.
const skyline={
  // Le dôme du Palais du Maracana, salle de la finale.
  salle:'M7 61V38Q49 12 92 38v23M7 42h85M19 61V46M80 61V46M35 32v29M64 32v29M43 22h13',
  rose:'M9 61V32h80v29M6 30l40-12 47 12M18 61V48a10 10 0 0 1 20 0v13m17 0V48a10 10 0 0 1 20 0v13M80 43V17M64 14Q61 3 76 9q17-9 18 4 1 14-18 10-18 4-12-9Z',
  dakar:'M5 58q12-6 23 0t22 0t22 0t21 0M8 33q33 14 79-6L76 48H24ZM33 36l-9-19m29 15 15-20M9 11l11 16M38 21a12 12 0 0 1 24 0',
  abidjan:'M5 59V39l15-11 18 11v20M17 59V45h10v14m14 8h50M41 37q24 12 48-4M46 35v17m36-21v21M54 32V16h9v16m4 2V7h13v24',
  atlas:'M7 57V34l16-12h54l16 12v23M7 34h86M19 57V44h11v13m11 0V44h16v13m11 0V44h11v13M11 31V9H5v5h13V9h-7m77 22V9h-6v5h13V9h-7',
  quartier:'M4 58h91M6 43V31l16-8 16 8v11M2 33l20-10 20 10M13 42v-7h7v7m5 0v-7h7v6M40 44h21v14M36 58V44h4M66 58a6 6 0 0 1 12 0m3 0a6 6 0 0 1 12 0M56 36V11m-6 4h12m-6 1q20 14 41 0M77 45V33Q53 30 70 19Q87 5 96 26Q96 37 77 33',
  biyem:'M18 61V35h46v26M14 35l5-12h43l6 12M21 25v9m10-9v9m10-9v9m10-9v9m10-9v9M25 49h15v12M48 61V43h10v18M12 40Q4 31 12 22C0 9 24 4 29 16Q36 4 49 18M74 61V36Q57 9 78 12V4Q103 8 84 32Z',
  douala:'M5 60V43l16-8 14 8v17M38 60V21h16v39M35 21L46 5l11 16M44 30h4v7h-4ZM60 61V42h31v19M57 41l6-11h21l10 11M65 53h21M46 3v6',
  dschang:'M3 48Q24 10 44 25Q66-2 96 45M17 58V24l-9 14h5L4 50h21l-6-12h4l-6-14M64 57V14L53 31h5L47 47h34L70 31h5L64 14M29 52h27M54 59h34M11 64h48',
  kribi:'M4 13h60v8l10 3v12h18M11 17v19l-7 8m21-27-1 20-6 6m20-25 4 16 6 4m6-21 3 14 6 3M8 49h23m28-2h30M32 46q20 8 51 2l-8 9H42ZM20 62h71M54 47l17-15',
  paris:'M1 37H97M1 43H97M14 60V43q25 0 25 17m3 0q0-17 28-17v17m7-14v14M5 32v-18h70l14 18ZM12 20h7v6h-7Zm14 0h7v6h-7Zm14 0h7v6h-7Zm14 0h7v6h-7ZM36 14l-8-9h21l-7 9',
  rio:'M4 59V44h19V32h15V21h14V12h16v20h17v12h8v15M5 45h45V30h18m2 3v25M28 33v11m30-25h4m-5 23h6M32 52h5M11 16l10-9 9 9-8 11Z M22 27q-3 5-11 10',
  naples:'M5 59V12H26v47m45 0V6h22v53M11 21h7v9h-7zM78 16h9v8h-9ZM6 42h18M73 43h19M26 15q11 11 45 2M32 20v14l12 3 1-15m8 0v18l12-4V21',
  buenos:'M5 58V31H25V21h14v9h50v28M6 41h17m-18 9h18M11 32v9m7 0v8m-8 1v8M29 54V36h51l4 10v8H29Zm7-13h35m-25-4v9m13-9v9M38 57a4 4 0 1 0 8 0m23 0a4 4 0 1 0 8 0',
  london:'M7 57V17h48l6 8v32ZM7 34h54M14 23h35M14 43h25M47 56V41h8v15M15 57a5 5 0 1 0 10 0m17 0a5 5 0 1 0 10 0M68 57V9m20 48V9M69 14l19 19-19 19M88 14L69 33l19 19',
  tokyo:'M4 54h91M7 50V28h14V13h15v37m5 0V29h13V10h14v40m4 0V22h18v28M25 20h7m-7 9h7m-7 9h7m27-20h5m-5 7h5m-5 7h5m14-3h7m-7 7h7M61 3v7M9 62h79',
  random:'M9 24h21q11 1 18 13t17 9h20m-8-9 8 9-8 9M9 48h13l42-24h21l-8-9m8 9-8 9'
}
// Avant la capture 3D, la maison-atelier de Chez DJESS se reconnaît déjà à la lumière de sa verrière.
function studio(period:Period){
  const dusk=period==='dusk',afternoon=period==='afternoon'
  const palm='<path fill="#113a40" d="M-3 53Q3 23 0 0Q7 19 3 53ZM0 0Q-12-15-24 3Q-12-2 0 2Q-16 0-16 17Q-9 8 0 3Q9 6 13 19Q17 4 4 1Q12-2 23 2Q16-10 3-3Q8-12 13-15Q2-17 0-5Q-6-17-16-12Z"/>'
  return `<svg class="pgScene" style="width:100%;height:100%" viewBox="0 0 240 120" aria-hidden="true">
    <defs><linearGradient id="lnSky" x2="0" y2="1">
      <stop stop-color="${dusk?'#162050':afternoon?'#dc755f':'#47b6e0'}"/><stop offset="1" stop-color="${dusk?'#f08583':afternoon?'#ffd570':'#ffeda7'}"/>
    </linearGradient></defs>
    <path fill="url(#lnSky)" d="M0 0h240v80H0z"/>
    <circle cx="183" cy="${afternoon?39:25}" r="${dusk?9:15}" fill="#fff3bf"/>
    ${dusk?'<path stroke="#fff6dc" d="M16 17h.1M58 8h.1M99 20h.1M134 9h.1M205 17h.1M219 6h.1"/>':'<path fill="#fff9df" d="M53 19q6-7 13-6q8-13 20 0q14 0 18 6ZM154 31q6-7 13-6q6-7 14 1q14-4 21 5Z"/>'}
    <path fill="${dusk?'#4e4573':'#4a9e96'}" d="M0 36Q24 24 52 48T130 50Q156 33 172 45T211 36Q224 26 240 25V85H0Z"/>
    <path fill="${dusk?'#1c3150':'#20665d'}" d="M0 49Q14 39 33 57T97 62Q117 49 147 58T192 52Q216 41 240 52V87H0Z"/>
    <path fill="#ffda7f" d="M4 64h6v3H4zM19 71h4v2h-4zM162 67h6v3h-6zM178 62h5v3h-5zM196 58h3v3h-3zM214 66h7v3h-7zM228 62h4v3h-4z"/>
    <g transform="translate(32 31)">${palm}</g><g transform="translate(210 42) scale(.8)">${palm}</g>
    <path fill="#102b44" d="M47 84V39h112v45ZM53 40V28h99v12h-3v-9H56v9Z"/>
    <path fill="#d66039" d="M43 39h120v4H43zM51 60h23v21H51zM140 60h15v21h-15z"/>
    <path fill="${dusk?'#ffb852':afternoon?'#ffe098':'#96eee3'}" d="M78 60h17v21H78zM98 60h19v21H98zM120 60h16v21h-16z"/>
    <path fill="#fff0c0" opacity=".52" d="M78 72l10-12h5L78 79zm22 9 16-21h-7L98 75v6z"/>
    <path stroke="#ffd467" d="M60 32q22 11 44 0q22 11 40 0"/>
    <text fill="#ffed94" font-family="sans-serif" text-anchor="middle" font-size="15" font-weight="900" x="103" y="57">DJESS</text>
    <path fill="${dusk?'#087461':afternoon?'#89a84b':'#5cb15c'}" d="M0 84h240v36H0z"/>
    <path fill="#103f43" opacity=".36" d="M0 86h154l-62 16H0zM200 95h38l-37 15h-43Z"/>
    <path stroke="#fff8ce" stroke-width="1.3" d="M0 89h240M116 89l-25 31M240 101h-67l12-12"/>
    <ellipse cx="102" cy="106" rx="31" ry="8" stroke="#fff8ce" stroke-width="1.3"/>
    <path stroke="#54ffe2" stroke-width="3" d="M182 94V74h39v20"/>
  </svg>`
}
export function postcard(id:StadiumId|'random',period:Period='day'){
  if(id==='chezln')return studio(period)
  const sky=period==='dusk'?'<path fill="#bbbaff" d="M80 27A17 17 0 0 1 60 6a17 17 0 1 0 20 21Z"/>':
    period==='afternoon'?'<circle cx="71" cy="36" r="19" fill="#ff935c"/>':'<circle cx="66" cy="23" r="19" fill="#ffd66e"/>'
  return `<svg class="pgScene" viewBox="0 0 99 69" aria-hidden="true"><g opacity=".32">${sky}</g><path d="${skyline[id]}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
}
