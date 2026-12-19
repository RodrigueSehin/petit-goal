import {lessonGuide} from './combos.ts'
import { member } from './squads.ts'
import {commands, guideGlyph, touchLabels, type Device} from './glyphs.ts'
import {skillNames} from './gestes.ts'
import {bi} from './i18n.ts'
export const devices:Device[]=['keyboard','ps','xbox','touch']
const tabs=[bi('Clavier','Keyboard'),'PS5','Xbox',bi('Tactile','Touch')]
const diagrams=[
  '<rect x="3" y="6" width="26" height="17" rx="3"/><path d="M7 11h18m-18 4h18" stroke-dasharray="2 2"/><path d="M10 19h12"/>',
  '<path d="M6 8Q8 5 13 7H19Q25 5 26 9L29 20Q28 26 24 23L19 18H13L8 23Q2 25 3 20Z"/><path d="M8 12h5m-2.5-2.5v5M20 14h1m1-3h1"/>',
  '<rect x="2" y="6" width="28" height="17" rx="4"/><circle cx="9" cy="15" r="3"/><path d="M21 17h1m1-4h1"/>'
]
function drawing(mode:Device){
  const keyboard=mode==='keyboard',touch=mode==='touch'
  const body=touch?'<rect x="9" y="8" width="302" height="127" rx="19"/><path d="M160 9v125M10 40h43v60H10m300-60h-43v60h43" opacity=".33"/><circle cx="160" cy="72" r="27" opacity=".33"/><circle cx="58" cy="89" r="31"/>':
    keyboard?'<rect x="7" y="6" width="306" height="129" rx="12"/>':
      '<path d="M63 27Q76 9 113 20L134 28H186L207 20Q244 9 257 27C277 64 291 146 252 132L207 101H113L68 132C29 146 43 64 63 27Z"/><circle cx="115" cy="87" r="18"/><circle cx="204" cy="87" r="18"/><path d="M77 41v25m-12-12h25"/>'
  const t=touchLabels
  const data:(string|number)[][]=keyboard?
    [[50,31,bi('Z','W')],[27,60,bi('Q','A')],[50,60,'S'],[73,60,'D'],[50,100,bi('Maj','Shift')],
      [132,32,'E · '+t.gesture],[132,71,bi('P · Gardien','P · Keeper')],[132,110,bi('V · Vue','V · View')],
      [204,31,'I · '+t.through],[270,31,'U · Lob'],[204,71,'J · '+t.pass],[270,71,'K · '+t.shoot],[237,110,'L · '+t.swap]]:
    touch?[[58,89,'Stick'],[200,32,t.gesture],[268,30,t.lob],[200,71,t.swap],[265,71,t.shoot],[146,108,t.through],[208,108,t.pass],[265,108,t.sprint]]:
      [[87,18,mode==='ps'?'L1':'LB'],[234,18,mode==='ps'?'R1':'RB'],[115,87,'L'],[204,87,'R'],[240,38,mode==='ps'?'△':'Y'],[222,55,mode==='ps'?'□':'X'],[258,55,mode==='ps'?'○':'B'],[240,72,mode==='ps'?'×':'A']]
  return '<svg class="controlsMap" role="img" aria-label="'+bi('Schéma des commandes','Controls diagram')+'" viewBox="0 0 320 144"><g fill="#03303b" stroke="#72ddbb" stroke-width="1.7">'+body+'</g>'+
   data.map(([x,y,text])=>{
     const w=String(text).length*5.9+13
     return '<g transform="translate('+x+' '+y+')"><rect x="'+(-w/2)+'" y="-10" rx="'+(keyboard?4:10)+'" width="'+w+'" height="20" fill="'+(text==='R'||String(text).includes(t.gesture)?'#ffdb58':'#eefced')+'"/><text text-anchor="middle" y="4" font-size="11" font-weight="800" fill="#082930">'+text+'</text></g>'
   }).join('')+'</svg>'
}
function skillsGuide(mode:Device){
  const start=mode==='keyboard'?bi('Maintiens E, indique une direction, puis relâche E.','Hold E, choose a direction, then release E.'):
    mode==='touch'?bi('Glisse dans Geste, puis lève le doigt.','Swipe on Skill, then lift your finger.'):
    bi('Oriente le stick droit puis relâche-le.','Move the right stick, then release it.')
  const key=mode==='ps'?'L1':'LB'
  const swap=mode==='keyboard'?bi('L pour changer, P pour prendre le gardien.','Press L to switch players or P to control the keeper.'):
    mode==='touch'?bi('Touche Changer ou directement un coéquipier.','Tap Switch or tap a teammate.'):
    bi(key+' pour changer, stick droit vers un partenaire ou clic droit du stick pour le gardien.',
       'Press '+key+' to switch, point the right stick at a teammate or click it to control the keeper.')
  const tricks=[
    [skillNames.cut,bi('Arrière','Back')],
    [skillNames.step,bi('Côté','Sideways')],
    [skillNames.spin,mode==='keyboard'?bi('Deux directions','Two directions'):bi('Demi-cercle','Half circle')],
    [skillNames.bridge,bi('Avant à moins de 2 m','Forward within 2 m')],
    [skillNames.fake,bi('Tir puis Passe aussitôt','Shoot, then Pass right away')]
  ]
  return '<section class="coach"><b>'+bi('Geste · ballon au pied','Skills on the ball')+'</b><p>'+start+' '+
    bi('Oriente-toi par rapport à ta course. Attends une seconde entre deux gestes.','Directions are relative to your run. Wait one second between moves.')+'</p>'+
    tricks.map(([title,key])=>'<p class="skillLine"><strong>'+title+'</strong><span>'+key+'</span></p>').join('')+
    '<b>'+bi('En défense','Defending')+'</b><p>'+swap+' '+
    bi('Le chevron creux indique le prochain défenseur. Enchaîne deux appuis en moins de 0,6 s pour passer au suivant.',
       'The hollow arrow marks the next defender. Press twice within 0.6 seconds to skip to the one after that.')+'</p></section>'
}
export function guidePage(tab:number){
  const mode=devices[tab]
  const label=[
    bi('Déplace-toi avec les flèches ou ZQSD. Pour tirer, utilise K ou la barre d’espace.','Move with the arrow keys or WASD. Shoot with K or Space.'),
    bi('DualSense · Stick gauche pour bouger. Croix pour valider, cercle pour revenir.','DualSense · Move with the left stick. Press Cross to confirm or Circle to go back.'),
    bi('Xbox · Stick gauche pour bouger. A pour valider, B pour revenir.','Xbox · Move with the left stick. Press A to confirm or B to go back.'),
    bi('Garde le pouce sur le stick et combine-le avec les boutons.','Keep your thumb on the stick while you tap the buttons.')
  ][tab]
  const shoot=guideGlyph(mode,'shoot'),move=guideGlyph(mode,'move'),swap=guideGlyph(mode,'swap')
  const drop=mode==='touch'?'<b class="finger">'+touchLabels.drop+'</b>':swap
  const keeper=member(2).name
  return '<nav aria-label="'+bi('Type de commande','Control type')+'">'+tabs.map((t,i)=>'<button id="input'+i+'" aria-pressed="'+(tab===i)+'"><svg viewBox="0 0 32 29">'+diagrams[[0,1,1,2][i]]+'</svg>'+t+'</button>').join('')+'</nav>'+
    '<p>'+label+'</p>'+drawing(mode)+'<ul>'+commands.map(([a,label])=>'<li><span>'+label+'</span>'+guideGlyph(mode,a)+'</li>').join('')+'</ul>'+skillsGuide(mode)+lessonGuide(mode)+
    '<section class="coach"><b>★  '+bi('Le geste du quartier','Neighbourhood special')+'</b><p>'+
    bi(`Maintiens ${shoot} pendant 0,58 s pour ta spéciale (0,25 s avec Zeca). Elle revient après 12 s. Dans Équipes, choisis un portrait pour voir son geste.`,
       `Hold ${shoot} for 0.58 seconds to use your special move (0.25 seconds for Zeca). It’s ready again after 12 seconds. Pick a portrait in the Gallery to see that player’s move.`)+'</p>'+
    '<b>'+bi('GARDIEN VOLANT','FLYING KEEPER')+'</b><p>'+
    bi(`Passe en retrait à ${keeper}, puis avance avec ${move}. Après un arrêt à la main, passe, dégage ou utilise ${drop} pour poser le ballon. Après 3 s il le pose seul. Dès qu’il le perd, il revient au but.`,
       `Pass back to ${keeper}, then move upfield with ${move}. After a catch, pass, clear or use ${drop} to put the ball down. The keeper drops it automatically after 3 seconds and returns to goal as soon as possession changes.`)+'</p></section>'+
    '<p>'+bi(`Dans La Santé, tu joues avec trois joueurs de champ et ${keeper} dans la cage. En cas d’égalité après 3 min, place aux pénos. Dans Petit Goal, vous êtes trois sans gardien. La première équipe à 3 buts gagne. Sinon, le score à la fin des 3 min est définitif, même en cas de nul.`,
             `In La Santé, you have three outfield players and ${keeper} in goal. If the scores are level after 3 minutes, you go to penalties. In Petit Goal, each team has three players and no keeper. First to 3 goals wins. Otherwise, the score after 3 minutes stands, even if it’s a draw.`)+' '+
    bi(`Ton équipe attaque vers la droite. La passe change de joueur. Avec le ballon, utilise ${swap} pour esquiver ou sauter au tacle. En touche, vise puis passe court ou tire long. Au péno, vise en largeur et en hauteur. Cherche la zone verte de la jauge. Au but, prépare ton plongeon pendant l’élan. La frappe donne le signal.`,
       `Your team attacks to the right. Passing switches control to the receiver. On the ball, use ${swap} to dodge or jump over a tackle. For a throw-in, aim and use Pass for a short throw or Shoot for a long one. On penalties, aim across the goal and adjust the height. Try to hit the green zone on the meter. In goal, prepare your dive during the run-up. Dive as the striker kicks.`)+'</p>'+
    (mode==='touch'?'<div>'+bi('Côté du stick','Stick side')+'<button id="stickSide"></button></div><div>'+bi('Taille des boutons','Button size')+'<button id="buttonSize"></button></div>':'')
}
