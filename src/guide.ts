import {lessonGuide} from './combos.ts'
import { member } from './squads.ts'
import {commands, guideGlyph, type Device} from './glyphs.ts'
export const devices:Device[]=['keyboard','ps','xbox','touch']
const tabs=['Clavier','PS5','Xbox','Tactile']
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
  const data:(string|number)[][]=keyboard?
    [[50,31,'Z'],[27,60,'Q'],[50,60,'S'],[73,60,'D'],[50,100,'Maj'],[132,32,'E · Geste'],[132,71,'P · Gardien'],[132,110,'V · Vue'],[204,31,'I · Percée'],[270,31,'U · Lob'],[204,71,'J · Passe'],[270,71,'K · Tir'],[237,110,'L · Changer']]:
    touch?[[58,89,'Stick'],[200,32,'Geste'],[268,30,'Lob'],[200,71,'Changer'],[265,71,'Tir'],[146,108,'Percée'],[208,108,'Passe'],[265,108,'Sprint']]:
      [[87,18,mode==='ps'?'L1':'LB'],[234,18,mode==='ps'?'R1':'RB'],[115,87,'L'],[204,87,'R'],[240,38,mode==='ps'?'△':'Y'],[222,55,mode==='ps'?'□':'X'],[258,55,mode==='ps'?'○':'B'],[240,72,mode==='ps'?'×':'A']]
  return '<svg class="controlsMap" role="img" aria-label="Schéma des commandes" viewBox="0 0 320 144"><g fill="#03303b" stroke="#72ddbb" stroke-width="1.7">'+body+'</g>'+
   data.map(([x,y,text])=>{
     const w=String(text).length*5.9+13
     return '<g transform="translate('+x+' '+y+')"><rect x="'+(-w/2)+'" y="-10" rx="'+(keyboard?4:10)+'" width="'+w+'" height="20" fill="'+(text==='R'||String(text).includes('Geste')?'#ffdb58':'#eefced')+'"/><text text-anchor="middle" y="4" font-size="11" font-weight="800" fill="#082930">'+text+'</text></g>'
   }).join('')+'</svg>'
}
function skillsGuide(mode:Device){
  const start=mode==='keyboard'?'Maintiens E, indique une direction, puis relâche E.':mode==='touch'?'Glisse dans Geste, puis lève le doigt.':'Oriente le stick droit puis relâche-le.'
  const swap=mode==='keyboard'?'L pour changer, P pour prendre le gardien.':mode==='touch'?'Touche Changer ou directement un coéquipier.':(mode==='ps'?'L1':'LB')+' pour changer, stick droit vers un partenaire ou clic droit du stick pour le gardien.'
  const tricks=[['Crochet','Arrière'],['Passement de jambes','Côté'],['Roulette',mode==='keyboard'?'Deux directions':'Demi-cercle'],['Petit pont','Avant à moins de 2 m'],['Feinte de frappe','Tir puis Passe aussitôt']]
  return '<section class="coach"><b>Geste · ballon au pied</b><p>'+start+' Oriente-toi par rapport à ta course. Attends une seconde entre deux gestes.</p>'+
    tricks.map(([title,key])=>'<p class="skillLine"><strong>'+title+'</strong><span>'+key+'</span></p>').join('')+
    '<b>En défense</b><p>'+swap+' Le chevron creux indique le prochain défenseur. Enchaîne deux appuis en moins de 0,6 s pour passer au suivant.</p></section>'
}
export function guidePage(tab:number){
  const mode=devices[tab]
  const label=['Déplace-toi avec les flèches ou ZQSD. Pour tirer, utilise K ou la barre d’espace.','DualSense · Stick gauche pour bouger. Croix pour valider, cercle pour revenir.','Xbox · Stick gauche pour bouger. A pour valider, B pour revenir.','Garde le pouce sur le stick et combine-le avec les boutons.'][tab]
  return '<nav aria-label="Type de commande">'+tabs.map((t,i)=>'<button id="input'+i+'" aria-pressed="'+(tab===i)+'"><svg viewBox="0 0 32 29">'+diagrams[[0,1,1,2][i]]+'</svg>'+t+'</button>').join('')+'</nav>'+
    '<p>'+label+'</p>'+drawing(mode)+'<ul>'+commands.map(([a,label])=>'<li><span>'+label+'</span>'+guideGlyph(mode,a)+'</li>').join('')+'</ul>'+skillsGuide(mode)+lessonGuide(mode)+
    '<section class="coach"><b>★  Le geste du quartier</b><p>Maintiens '+guideGlyph(mode,'shoot')+' pendant 0,58 s pour ta spéciale (0,25 s avec Zeca). Elle revient après 12 s. Dans Équipes, choisis un portrait pour voir son geste.</p>'+
    '<b>GARDIEN VOLANT</b><p>Passe en retrait à '+member(2).name+', puis avance avec '+guideGlyph(mode,'move')+'. Après un arrêt à la main, passe, dégage ou utilise '+(mode==='touch'?'<b class="finger">Poser</b>':guideGlyph(mode,'swap'))+' pour poser le ballon. Après 3 s il le pose seul. Dès qu’il le perd, il revient au but.</p></section>'+
    '<p>Sur grand terrain, tu joues avec trois joueurs de champ et '+member(2).name+' dans la cage. Sur petit terrain, vous êtes trois sans gardien. Ton équipe attaque vers la droite. La passe change de joueur. Avec le ballon, utilise '+guideGlyph(mode,'swap')+' pour esquiver ou sauter au tacle. En touche, vise puis passe court ou tire long. Au péno, vise en largeur et en hauteur. Cherche la zone verte de la jauge. Au but, prépare ton plongeon pendant l’élan. La frappe donne le signal.</p>'+
    (tab===3?'<div>Côté du stick<button id="stickSide"></button></div><div>Taille des boutons<button id="buttonSize"></button></div>':'')
}
