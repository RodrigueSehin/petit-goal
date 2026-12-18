import { member } from './squads.ts'
import {commands, guideGlyph, type Device} from './glyphs.ts'
export const devices:Device[]=['keyboard','ps','xbox','touch']
const tabs=['Clavier','PS5','Xbox','Tactile']
const diagrams=[
  '<rect x="3" y="6" width="26" height="17" rx="3"/><path d="M7 11h18m-18 4h18" stroke-dasharray="2 2"/><path d="M10 19h12"/>',
  '<path d="M6 8Q8 5 13 7H19Q25 5 26 9L29 20Q28 26 24 23L19 18H13L8 23Q2 25 3 20Z"/><path d="M8 12h5m-2.5-2.5v5M20 14h1m1-3h1"/>',
  '<rect x="2" y="6" width="28" height="17" rx="4"/><circle cx="9" cy="15" r="3"/><path d="M21 17h1m1-4h1"/>'
]
export function guidePage(tab:number){
  const mode=devices[tab]
  const label=['Déplace-toi avec les flèches ou ZQSD. Pour tirer, utilise K ou la barre d’espace.','DualSense · Stick gauche pour bouger. Croix pour valider, cercle pour revenir.','Xbox · Stick gauche pour bouger. A pour valider, B pour revenir.','Garde le pouce sur le stick et combine-le avec les boutons.'][tab]
  return '<nav aria-label="Type de commande">'+tabs.map((t,i)=>'<button id="input'+i+'" aria-pressed="'+(tab===i)+'"><svg viewBox="0 0 32 29">'+diagrams[[0,1,1,2][i]]+'</svg>'+t+'</button>').join('')+'</nav>'+
    '<p>'+label+'</p><ul>'+commands.map(([a,label])=>'<li><span>'+label+'</span>'+guideGlyph(mode,a)+'</li>').join('')+'</ul>'+
    '<section class="coach"><b>★  Le geste du quartier</b><p>Maintiens '+guideGlyph(mode,'shoot')+' pendant 0,58 s pour ta spéciale (0,25 s avec Zeca). Elle revient après 12 s. Dans Équipes, choisis un portrait pour voir son geste.</p>'+
    '<b>GARDIEN VOLANT</b><p>Passe en retrait à '+member(2).name+', puis avance avec '+guideGlyph(mode,'move')+'. Après un arrêt à la main, passe, dégage ou utilise '+(mode==='touch'?'<b class="finger">Poser</b>':guideGlyph(mode,'swap'))+' pour poser le ballon. Après 3 s il le pose seul. Dès qu’il le perd, il revient au but.</p></section>'+
    '<p>Sur grand terrain, tu joues avec trois joueurs de champ et '+member(2).name+' dans la cage. Sur petit terrain, vous êtes trois sans gardien. Ton équipe attaque vers la droite. La passe change de joueur. Avec le ballon, utilise '+guideGlyph(mode,'swap')+' pour esquiver ou sauter au tacle. En touche, vise puis passe court ou tire long. Au péno, vise en largeur et en hauteur. Cherche la zone verte de la jauge. Au but, attends le dernier appui pour plonger.</p>'+
    (tab===3?'<div>Côté du stick<button id="stickSide"></button></div><div>Taille des boutons<button id="buttonSize"></button></div>':'')
}
