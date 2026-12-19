import {lessonGuide} from './combos.ts'
import { member } from './squads.ts'
import {buttonIcon, commands, glyph, guideGlyph, touchLabels, type Action, type Device} from './glyphs.ts'
import {skillNames} from './gestes.ts'
import {bi} from './i18n.ts'
export const devices:Device[]=['keyboard','ps','xbox','touch']
const diagrams=[
  '<rect x="3" y="6" width="26" height="17" rx="3"/><path d="M7 11h18m-18 4h18" stroke-dasharray="2 2"/><path d="M10 19h12"/>',
  '<path d="M6 8Q8 5 13 7H19Q25 5 26 9L29 20Q28 26 24 23L19 18H13L8 23Q2 25 3 20Z"/><path d="M8 12h5m-2.5-2.5v5M20 14h1m1-3h1"/>',
  '<rect x="2" y="6" width="28" height="17" rx="4"/><circle cx="9" cy="15" r="3"/><path d="M21 17h1m1-4h1"/>'
]
const finger=(text:string)=>'<span class="finger">'+text+'</span>'
function drawing(mode:Device){
  const t=touchLabels
  // Dans un SVG imbriqué, les dimensions du viewport sont des attributs.
  const button=(x:number,y:number,id:string,size=22)=>buttonIcon(mode,id).replace('<svg ',
    `<svg x="${x-size/2}" y="${y-size/2}" width="${size}" height="${size}" `)
  const label=(x:number,y:number,text:string,color='#eefced')=>
    `<text x="${x}" y="${y}" text-anchor="middle" font-size="11" font-weight="800" fill="${color}">${text}</text>`
  const keyboardKey=(x:number,y:number,id:string,caption:string)=>
    button(x,y,id)+label(x,y+23,caption,id==='E'?'#ffdb58':'#eefced')
  const touchButton=(x:number,y:number,text:string)=>{
    const width=text.length*6+14
    return `<rect x="${x-width/2}" y="${y-10}" rx="10" width="${width}" height="20" fill="${text===t.gesture?'#ffdb58':'#eefced'}"/>`+
      label(x,y+4,text,'#082930')
  }
  let body,buttons
  if(mode==='touch'){
    body='<rect x="9" y="8" width="302" height="127" rx="19"/><path d="M160 9v125M10 40h43v60H10m300-60h-43v60h43" opacity=".33"/><circle cx="160" cy="72" r="27" opacity=".33"/><circle cx="58" cy="89" r="31"/>'
    buttons=touchButton(58,89,'Stick')+touchButton(200,32,t.gesture)+touchButton(268,30,t.lob)+
      touchButton(200,71,t.swap)+touchButton(265,71,t.shoot)+touchButton(146,108,t.through)+
      touchButton(208,108,t.pass)+touchButton(265,108,t.sprint)
  }else if(mode==='keyboard'){
    body='<rect x="7" y="6" width="306" height="129" rx="12"/>'
    buttons=button(56,31,bi('Z','W'))+button(30,57,bi('Q','A'))+button(56,57,'S')+button(82,57,'D')+
      keyboardKey(56,103,'Shift',t.sprint)+keyboardKey(131,21,'E',t.gesture)+keyboardKey(131,62,'P',bi('Gardien','Keeper'))+
      keyboardKey(131,103,'V',bi('Vue','View'))+keyboardKey(200,21,'I',t.through)+keyboardKey(270,21,'U',t.lob)+
      keyboardKey(200,62,'J',t.pass)+keyboardKey(270,62,'K',t.shoot)+keyboardKey(235,103,'L',t.swap)
  }else{
    const ps=mode==='ps'
    body='<path d="M63 27Q76 9 113 20L134 28H186L207 20Q244 9 257 27C277 64 291 146 252 132L207 101H113L68 132C29 146 43 64 63 27Z"/>'+
      '<path d="M-12 0h24M0-12v24" transform="translate('+(ps?'78 54':'115 87')+')"/>'
    buttons=button(87,18,ps?'L1':'LB',26)+button(218,18,ps?'R1':'RB',26)+button(249,18,ps?'R2':'RT',26)+
      (ps?button(160,52,'touchpad',42)+button(195,52,'options'):button(137,52,'view')+button(183,52,'menu'))+
      button(ps?115:78,ps?87:54,'stickL',32)+button(204,87,'stickR',32)+
      button(240,40,ps?'triangle':'Y',20)+button(222,57,ps?'square':'X',20)+
      button(258,57,ps?'circle':'B',20)+button(240,74,ps?'cross':'A',20)
  }
  return '<svg class="controlsMap" role="img" aria-label="'+bi('Schéma des commandes','Controls diagram')+'" viewBox="0 0 320 144"><g fill="#03303b" stroke="#72ddbb" stroke-width="1.7">'+body+'</g>'+buttons+'</svg>'
}
function control(mode:Device,action:Action){
  const key=glyph(mode,action)
  return mode==='touch'?finger(key):key
}
function skillsGuide(mode:Device){
  const keyboard=mode==='keyboard',touch=mode==='touch'
  const button=(id:string)=>buttonIcon(mode,id)
  const gesture=touch?finger(touchLabels.gesture):button(keyboard?'E':'stickR')
  const start=keyboard?bi(`maintiens ${gesture}, indique une direction, puis relâche la touche.`,`hold ${gesture}, choose a direction, then release the key.`):
    touch?bi(`glisse sur ${gesture}, puis lève le doigt.`,`swipe on ${gesture}, then lift your finger.`):
    bi(`incline ${gesture}, puis relâche-le.`,`move ${gesture}, then release it.`)
  const change=control(mode,'swap')
  const keeper=button(keyboard?'P':mode==='ps'?'R3':'RS')
  const swap=keyboard?bi(`${change} pour changer, ${keeper} pour prendre le gardien.`,`Press ${change} to switch players or ${keeper} to control the keeper.`):
    touch?bi(`Touche ${change} ou directement un coéquipier.`,`Tap ${change} or tap a teammate.`):
    bi(`Appuie sur ${change} pour changer, oriente ${gesture} vers un partenaire ou enfonce ${keeper} pour le gardien.`,
       `Press ${change} to switch, aim ${gesture} at a teammate or click ${keeper} to control the keeper.`)
  const path=(d:string)=>`<svg aria-hidden="true" width="30" height="24" viewBox="0 0 30 24" style="vertical-align:middle"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  const shot=control(mode,'shoot'),pass=control(mode,'pass')
  const tricks=[
    [skillNames.cut,keyboard?button('ArrowLeft'):path('M26 12H4m7-7-7 7 7 7'),bi('Arrière','Back')],
    [skillNames.step,keyboard?button('ArrowUp')+' / '+button('ArrowDown'):path('M15 3v18M9 9l6-6 6 6M9 15l6 6 6-6'),bi('Côté','Sideways')],
    [skillNames.spin,keyboard?button('ArrowLeft')+bi(' puis ',' then ')+button('ArrowUp'):path('M4 18a11 11 0 0 1 22 0m-5-5 5 5 3-6'),keyboard?bi('Deux directions','Two directions'):bi('Demi-cercle','Half circle')],
    [skillNames.bridge,keyboard?button('ArrowRight'):path('M4 12h22m-7-7 7 7-7 7'),bi('Avant à moins de 2 m','Forward within 2 m')],
    [skillNames.fake,shot+bi(' puis ',' then ')+pass,bi('aussitôt','right away')]
  ]
  return '<section class="coach"><b>'+bi('Gestes · ballon au pied','Skills on the ball')+'</b><p>'+bi('Pour les quatre premiers gestes, ','For the first four moves, ')+start+' '+
    bi('Ces exemples supposent une course vers la droite. Adapte la direction à ta course et attends une seconde entre deux gestes.',
       'These examples assume you’re running to the right. Adjust the direction to match your run and wait one second between moves.')+'</p>'+
    tricks.map(([title,icons,label])=>'<p class="skillLine"><strong>'+title+'</strong><span>'+icons+' '+label+'</span></p>').join('')+
    '<b>'+bi('En défense','Defending')+'</b><p>'+swap+' '+
    bi(`Le chevron creux indique le prochain défenseur. Appuie deux fois sur ${change} en moins de 0,6 s pour passer au suivant.`,
       `The hollow arrow marks the next defender. Press ${change} twice within 0.6 seconds to skip to the one after that.`)+'</p></section>'
}
export function guidePage(tab:number){
  const tabs=[bi('Clavier','Keyboard'),'PS5','Xbox',bi('Tactile','Touch')]
  const mode=devices[tab]
  const shoot=control(mode,'shoot'),move=control(mode,'move'),swap=control(mode,'swap'),pass=control(mode,'pass')
  const drop=mode==='touch'?finger(touchLabels.drop):swap
  const clear=mode==='touch'?finger(touchLabels.clear):shoot
  const other=buttonIcon(mode,bi('ZQSD','WASD')),space=buttonIcon(mode,'Space')
  const label=mode==='touch'?
    bi(`Garde le pouce sur le ${move} et combine-le avec les boutons.`,`Keep your thumb on the ${move} while you tap the buttons.`):
    mode==='keyboard'?
    bi(`Déplace-toi avec ${move} ou ${other}. Pour tirer, utilise ${shoot} ou ${space}.`,`Move with ${move} or ${other}. Shoot with ${shoot} or ${space}.`):
    (mode==='ps'?'DualSense':'Xbox')+' · '+
    bi(`${move} pour bouger, ${pass} pour valider et ${shoot} pour revenir.`,`Move with ${move}. Press ${pass} to confirm or ${shoot} to go back.`)
  const keeper=member(2).name
  return '<nav aria-label="'+bi('Type de commande','Control type')+'">'+tabs.map((t,i)=>'<button id="input'+i+'" aria-pressed="'+(tab===i)+'"><svg viewBox="0 0 32 29">'+diagrams[[0,1,1,2][i]]+'</svg>'+t+'</button>').join('')+'</nav><section id="guideBody">'+
    '<p>'+label+'</p>'+drawing(mode)+'<ul>'+commands.map(([a,label])=>'<li><span>'+label+'</span>'+guideGlyph(mode,a)+'</li>').join('')+'</ul>'+skillsGuide(mode)+lessonGuide(mode)+
    '<section class="coach"><b>★  '+bi('Le geste du quartier','Neighbourhood special')+'</b><p>'+
    bi(`Maintiens ${shoot} pendant 0,58 s pour ta spéciale (0,25 s avec Zeca). Elle revient après 12 s. Dans Équipes, choisis un portrait pour voir son geste.`,
       `Hold ${shoot} for 0.58 seconds to use your special move (0.25 seconds for Zeca). It’s ready again after 12 seconds. Pick a portrait in the Gallery to see that player’s move.`)+'</p>'+
    '<b>'+bi('GARDIEN VOLANT','FLYING KEEPER')+'</b><p>'+
    bi(`Passe en retrait à ${keeper} avec ${pass}, puis avance avec ${move}. Après un arrêt à la main, passe avec ${pass}, dégage avec ${clear} ou pose le ballon avec ${drop}. Après 3 s il le pose seul. Dès qu’il le perd, il revient au but.`,
       `Pass back to ${keeper} with ${pass}, then move upfield with ${move}. After a catch, pass with ${pass}, clear with ${clear} or put the ball down with ${drop}. The keeper drops it automatically after 3 seconds and returns to goal as soon as possession changes.`)+'</p></section>'+
    '<p>'+bi(`Ton équipe attaque vers la droite. La passe change de joueur. Avec le ballon, utilise ${swap} pour esquiver ou sauter au tacle. En touche, vise puis utilise ${pass} pour jouer court ou ${shoot} pour jouer long.`,
       `Your team attacks to the right. Passing switches control to the receiver. On the ball, use ${swap} to dodge or jump over a tackle. For a throw-in, aim and use ${pass} for a short throw or ${shoot} for a long one.`)+'</p></section>'
}
