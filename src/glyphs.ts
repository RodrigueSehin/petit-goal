import { bi } from './i18n.ts'

// Une seule grille, commune au guide, aux consignes et aux raccourcis en match.
// Les formes des quatre boutons sont des tracés vectoriels, sans glyphe Unicode.
export type Device='keyboard'|'ps'|'xbox'|'touch'
export const touchLabels={
  pass:bi('Passe','Pass'),shoot:bi('Tir','Shoot'),through:bi('Percée','Through'),lob:'Lob',
  swap:bi('Changer','Switch'),sprint:'Sprint',gesture:bi('Geste','Skill'),team:'Combo',
  press:bi('Presser','Press'),tackle:bi('Tacle','Tackle'),clear:bi('Dégager','Clear'),
  drop:bi('Poser','Drop'),dodge:bi('Esquive','Dodge')
}
const mapping={
  move:['arrows','stick','stick','Stick'],
  pass:['J','cross','A',touchLabels.pass],
  shoot:['K','circle','B',touchLabels.shoot],
  through:['I','triangle','Y',touchLabels.through],
  lob:['U','square','X',touchLabels.lob],
  swap:['L','L1','LB',touchLabels.swap],
  sprint:['shift','R2','RT',touchLabels.sprint],
  camera:['V','R1','RB',bi('Caméra','Camera')],
  pause:['esc','options','menu','Pause'],
  light:['N','moon','moon',bi('Lune','Moon')],
  restart:['T','options','menu',bi('Refaire','Retry')],
  skip:['R','options','menu',bi('Suivant','Next')]
} as const
export type Action=keyof typeof mapping
const devices:Device[]=['keyboard','ps','xbox','touch']
const drawing:Record<string,string>={
  cross:'<path d="M11 11l14 14m0-14L11 25"/>',
  circle:'<circle cx="18" cy="18" r="9.3"/>',
  square:'<rect x="10" y="10" width="16" height="16"/>',
  triangle:'<path stroke-linejoin="miter" d="M18 8.9 27.7 25.6H8.3Z"/>',
  stick:'<circle cx="18" cy="18" r="11" opacity=".54"/><circle cx="18" cy="18" r="8.7"/><path d="M16 14v8h5"/>',
  arrows:'<path d="m14.5 10 3.5-3.5 3.5 3.5M18 7v6m-3.5 13 3.5 3.5 3.5-3.5M18 29v-6M10 14.5 6.5 18l3.5 3.5M7 18h6m13-3.5 3.5 3.5-3.5 3.5M29 18h-6"/>',
  shift:'<path d="M18 8 8 19h6v8h8v-8h6z"/>',
  space:'<path d="M8 16v6h20v-6"/>',
  options:'<path d="M18 8v5M10 10l3.5 4M26 10l-3.5 4"/><rect x="14" y="17" width="8" height="12" rx="4"/>',
  menu:'<path d="M10 12h16m0 6H10m0 6h16"/>',
  moon:'<path d="M26.5 21A9.5 9.5 0 0 1 15 9.5 9.5 9.5 0 1 0 26.5 21Z"/>'
}
const labels:Record<string,string>={
  cross:bi('Croix','Cross'),circle:bi('Cercle','Circle'),square:bi('Carré','Square'),triangle:'Triangle',stick:bi('Stick gauche','Left stick'),
  arrows:bi('Flèches','Arrow keys'),shift:bi('Maj','Shift'),space:bi('Espace','Space'),esc:bi('Échap','Escape'),
  options:'Options',menu:'Menu',moon:bi('Bouton jour ou nuit','Day or night button')
}
const cache=new Map<string,string>()
function icon(device:Device,id:string){
  const token=device+'-'+id
  const old=cache.get(token)
  if(old)return old
  const key=device==='keyboard',label=labels[id]??id
  const cap=key?'<rect x="1.5" y="1.5" width="33" height="33" rx="6"/>':
    /^(L1|R1|R2|RT|RB|LB)$/.test(id)?'<path d="M2 13q0-8 8-8h16q8 0 8 8v13q0 5-5 5H7q-5 0-5-5Z"/>':
      '<circle cx="18" cy="18" r="16.5"/>'
  const text=id==='esc'?'ESC':id
  const fill=device==='xbox'?({A:'#8df179',B:'#ff806a',X:'#79ccff',Y:'#ffe76f'} as Record<string,string>)[id]:undefined
  const mark=drawing[id]??'<text x="18" y="18.5" dy=".33em" text-anchor="middle" style="font:700 '+[0,22,17,13][text.length]+'px Barlow,sans-serif" fill="'+(fill||'currentColor')+'" stroke="none">'+text+'</text>'
  const result='<svg class="keycap '+(key?'key':'pad')+'" viewBox="0 0 36 36" role="img" aria-label="'+label+'"><title>'+label+'</title><g class="cap">'+cap+'</g><g class="mark">'+mark+'</g></svg>'
  cache.set(token,result)
  return result
}
export function glyph(device:Device,action:Action){
  const code=mapping[action][devices.indexOf(device)]
  return device==='touch'?code:icon(device,code)
}
export function guideGlyph(device:Device,action:Action){
  if(device==='touch'){
    const dual=action==='pass'?' / '+touchLabels.press:action==='shoot'?' / '+touchLabels.tackle:''
    return '<b class="finger">'+glyph(device,action)+dual+'</b>'
  }
  let icons=glyph(device,action)
  if(device==='keyboard'&&action==='shoot')icons+=' '+icon(device,'space')
  if(device==='keyboard'&&action==='sprint')icons='<small>'+labels.shift+'</small>'+icons
  return '<span class="capGroup">'+icons+'</span>'
}
export const commands:readonly [Action,string][]=[
  ['move',bi('Se déplacer','Move')],['pass',bi('Passe / pressing','Pass / press')],['shoot',bi('Tir / tacle','Shoot / tackle')],['sprint',bi('Accélérer','Sprint')],
  ['through',bi('Profondeur','Through ball')],['lob',bi('Passe lobée','Lob pass')],['swap',bi('Changer / esquiver / poser','Switch / dodge / drop')],['camera',bi('Changer de vue','Change view')],
  ['pause','Pause'],['light',bi('Jour / nuit','Day / night')]
]
export function hints(device:Device,defence:boolean,release:boolean,offer:boolean){
  const actions:Action[]=['move','pass','shoot','swap','sprint']
  const t=touchLabels
  const names=[bi('Bouger','Move'),defence?t.press:t.pass,release?t.clear:defence?t.tackle:t.shoot,release?t.drop:offer?t.dodge:t.swap,t.sprint]
  if(offer){actions.push('through','lob');names.push(t.through,t.lob)}
  return {names,html:actions.map((a,i)=>'<span>'+glyph(device,a)+names[i]+'</span>').join('')}
}
