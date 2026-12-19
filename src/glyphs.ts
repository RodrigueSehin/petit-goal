import { bi, onLanguageChange } from './i18n.ts'

// Une seule grille, commune au guide, aux consignes et aux raccourcis en match.
// Les formes des quatre boutons sont des tracés vectoriels, sans glyphe Unicode.
export type Device='keyboard'|'ps'|'xbox'|'touch'
const touchNames=()=>({
  pass:bi('Passe','Pass'),shoot:bi('Tir','Shoot'),through:bi('Percée','Through'),lob:'Lob',
  swap:bi('Changer','Switch'),sprint:'Sprint',gesture:bi('Geste','Skill'),team:'Combo',
  press:bi('Presser','Press'),tackle:bi('Tacle','Tackle'),clear:bi('Dégager','Clear'),
  drop:bi('Poser','Drop'),dodge:bi('Esquive','Dodge')
})
export const touchLabels=touchNames()
const bindings=()=>({
  move:['arrows','stick','stick','Stick'],
  pass:['J','cross','A',touchLabels.pass],
  shoot:['K','circle','B',touchLabels.shoot],
  through:['I','triangle','Y',touchLabels.through],
  lob:['U','square','X',touchLabels.lob],
  swap:['L','L1','LB',touchLabels.swap],
  sprint:['shift','R2','RT',touchLabels.sprint],
  camera:['V','R1','RB',bi('Caméra','Camera')],
  pause:['esc','options','menu','Pause'],
  light:['N','touchpad','view',bi('Heure','Time')],
  restart:['T','options','menu',bi('Refaire','Retry')],
  skip:['R','options','menu',bi('Suivant','Next')]
} as const)
let mapping=bindings()
export type Action=keyof typeof mapping
const devices:Device[]=['keyboard','ps','xbox','touch']
const drawing:Record<string,string>={
  cross:'<path d="M11 11l14 14m0-14L11 25"/>',
  circle:'<circle cx="18" cy="18" r="9.3"/>',
  square:'<rect x="10" y="10" width="16" height="16"/>',
  triangle:'<path stroke-linejoin="miter" d="M18 8.9 27.7 25.6H8.3Z"/>',
  stick:'<circle cx="18" cy="18" r="11" opacity=".54"/><circle cx="18" cy="18" r="8.7"/><path d="M16 14v8h5"/>',
  stickR:'<circle cx="18" cy="18" r="11" opacity=".54"/><circle cx="18" cy="18" r="8.7"/><path d="M15.5 22v-8h3a2.2 2.2 0 1 1 0 4.4h-3m3 0 2.8 3.6"/>',
  arrows:'<path d="m14.5 10 3.5-3.5 3.5 3.5M18 7v6m-3.5 13 3.5 3.5 3.5-3.5M18 29v-6M10 14.5 6.5 18l3.5 3.5M7 18h6m13-3.5 3.5 3.5-3.5 3.5M29 18h-6"/>',
  ArrowLeft:'<path d="M28 18H8m8-8-8 8 8 8"/>',
  ArrowRight:'<path d="M8 18h20m-8-8 8 8-8 8"/>',
  ArrowUp:'<path d="M18 28V8m-8 8 8-8 8 8"/>',
  ArrowDown:'<path d="M18 8v20m-8-8 8 8 8-8"/>',
  enter:'<path d="M27 10v10H9m6-6-6 6 6 6"/>',
  shift:'<path d="M18 8 8 19h6v8h8v-8h6z"/>',
  space:'<path d="M8 16v6h20v-6"/>',
  options:'<path d="M18 8v5M10 10l3.5 4M26 10l-3.5 4"/><rect x="14" y="17" width="8" height="12" rx="4"/>',
  touchpad:'<path stroke-dasharray=".15 5.85" d="M9 15h18.2M9 21h18.2"/>',
  view:'<path d="M10 21H8V10h14v2"/><rect x="14" y="16" width="14" height="10"/>',
  menu:'<path d="M10 12h16m0 6H10m0 6h16"/>'
}
const iconLabels=():Record<string,string>=>({
  cross:bi('Croix','Cross'),circle:bi('Cercle','Circle'),square:bi('Carré','Square'),triangle:'Triangle',stick:bi('Stick gauche','Left stick'),
  stickR:bi('Stick droit','Right stick'),enter:bi('Entrée','Enter'),
  ShiftLeft:bi('Maj gauche','Left Shift'),ShiftRight:bi('Maj droite','Right Shift'),
  ArrowLeft:bi('Flèche gauche','Left arrow'),ArrowRight:bi('Flèche droite','Right arrow'),
  ArrowUp:bi('Flèche haut','Up arrow'),ArrowDown:bi('Flèche bas','Down arrow'),
  arrows:bi('Flèches','Arrow keys'),shift:bi('Maj','Shift'),space:bi('Espace','Space'),esc:bi('Échap','Escape'),
  options:'Options',menu:'Menu',
  touchpad:bi('Clic sur le pavé tactile','Touchpad click'),view:bi('Bouton Affichage (View)','View button')
})
const aliases:Record<string,string>={
  Maj:'shift',Shift:'shift',
  Control:'Ctrl',ControlLeft:'Ctrl',ControlRight:'Ctrl',ctrl:'Ctrl',
  Space:'space',Espace:'space',' ':'space',Escape:'esc',Esc:'esc',Échap:'esc',Enter:'enter',stickL:'stick'
}
let labels=iconLabels()
const cache=new Map<string,string>()
function movementKeys(keys:string){
  const positions=[[20,1],[2,19],[20,19],[38,19]]
  const caps=positions.map(([x,y])=>`<rect x="${x}" y="${y}" width="16" height="16" rx="3"/>`).join('')
  const letters=positions.map(([x,y],i)=>`<text x="${x+8}" y="${y+8}" dy=".33em">${keys[i]}</text>`).join('')
  return `<svg class="keycap key" style="width:auto" viewBox="0 0 56 36" role="img" aria-label="${keys}"><title>${keys}</title><g class="cap">${caps}</g><g fill="currentColor" text-anchor="middle" style="font:700 13px Barlow,sans-serif">${letters}</g></svg>`
}
/** Une touche physique, indépendamment de l’action à laquelle elle est attribuée. */
export function buttonIcon(device:Device,code:string):string{
  const id=Object.hasOwn(aliases,code)?aliases[code]:code.replace(/^Key([A-Z])$/,'$1')
  if(device==='touch'||!/^[A-Za-z0-9]{1,10}$/.test(id))return code.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const token=device+'-'+id
  const old=cache.get(token)
  if(old)return old
  if(id==='ZQSD'||id==='WASD'){
    const group=movementKeys(id)
    cache.set(token,group)
    return group
  }
  const key=device==='keyboard',label=labels[id]??id
  const cap=key?'<rect x="1.5" y="1.5" width="33" height="33" rx="6"/>':
    id==='touchpad'?'<path d="M4 7h28q3 0 2.5 3L31 25q-.5 3-4 3H9q-3.5 0-4-3L1.5 10Q1 7 4 7Z"/>':
    /^[LR][12TB]$/.test(id)?'<path d="M2 13q0-8 8-8h16q8 0 8 8v13q0 5-5 5H7q-5 0-5-5Z"/>':
      '<circle cx="18" cy="18" r="16.5"/>'
  const text=id==='esc'?'ESC':id
  const fill=device==='xbox'?({A:'#8df179',B:'#ff806a',X:'#79ccff',Y:'#ffe76f'} as Record<string,string>)[id]:undefined
  const size=[0,22,17,13][text.length]??Math.min(12,Math.floor(46/text.length))
  const mark=drawing[id==='ShiftRight'||id==='ShiftLeft'?'shift':id]??'<text x="18" y="18.5" dy=".33em" text-anchor="middle" style="font:700 '+size+'px Barlow,sans-serif" fill="'+(fill||'currentColor')+'" stroke="none">'+text+'</text>'
  const result='<svg class="keycap '+(key?'key':'pad')+'" viewBox="0 0 36 36" role="img" aria-label="'+label+'" data-keycap="'+id+'"><title>'+label+'</title><g class="cap">'+cap+'</g><g class="mark">'+mark+'</g></svg>'
  cache.set(token,result)
  return result
}
export function glyph(device:Device,action:Action){
  const code=mapping[action][devices.indexOf(device)]
  return buttonIcon(device,code)
}
export function guideGlyph(device:Device,action:Action){
  if(device==='touch'){
    const dual=action==='pass'?' / '+touchLabels.press:action==='shoot'?' / '+touchLabels.tackle:''
    return '<b class="finger">'+glyph(device,action)+dual+'</b>'
  }
  let icons=glyph(device,action)
  if(device==='keyboard'&&action==='move')icons+=' '+buttonIcon(device,bi('ZQSD','WASD'))
  if(device==='keyboard'&&action==='shoot')icons+=' '+buttonIcon(device,'space')
  if(device==='keyboard'&&action==='sprint')icons='<small>'+labels.shift+'</small>'+icons
  return '<span class="capGroup">'+icons+'</span>'
}
const commandNames=():readonly [Action,string][]=>[
  ['move',bi('Se déplacer','Move')],['pass',bi('Passe / pressing','Pass / press')],['shoot',bi('Tir / tacle','Shoot / tackle')],['sprint',bi('Accélérer','Sprint')],
  ['through',bi('Profondeur','Through ball')],['lob',bi('Passe lobée','Lob pass')],['swap',bi('Changer / esquiver / poser','Switch / dodge / drop')],['camera',bi('Changer de vue','Change view')],
  ['pause','Pause'],['light',bi('Moment de la journée','Time of day')]
]
export let commands=commandNames()
onLanguageChange(()=>{
  Object.assign(touchLabels,touchNames())
  mapping=bindings()
  labels=iconLabels()
  commands=commandNames()
  cache.clear()
  if(typeof document==='undefined')return
  for(const svg of document.querySelectorAll<SVGElement>('svg[data-keycap]')){
    const code=svg.dataset.keycap!
    const name=labels[code]??code
    svg.setAttribute('aria-label',name)
    svg.querySelector('title')!.textContent=name
  }
})
export function hints(device:Device,defence:boolean,release:boolean,offer:boolean){
  const actions:Action[]=['move','pass','shoot','swap','sprint']
  const t=touchLabels
  const names=[bi('Bouger','Move'),defence?t.press:t.pass,release?t.clear:defence?t.tackle:t.shoot,release?t.drop:offer?t.dodge:t.swap,t.sprint]
  if(offer){actions.push('through','lob');names.push(t.through,t.lob)}
  return {names,html:actions.map((a,i)=>'<span>'+glyph(device,a)+names[i]+'</span>').join('')}
}
