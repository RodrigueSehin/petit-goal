import {catalog} from './specials/catalog.ts'
import type {Side} from './match.ts'
import {buttonIcon,glyph,touchLabels,type Device} from './glyphs.ts'
import {bi} from './i18n.ts'

export const smallNames={
  get return(){return bi('Une-deux','One-two')},
  get direct(){return bi('Passe et frappe directe','Pass and first-time shot')},
  get depth(){return bi('Profondeur et reprise','Through ball and finish')},
  get heel(){return bi('Talonnade et frappe','Backheel and shot')}
}
export type Small=keyof typeof smallNames
export type Link={kind:Small;source:number;target:number;since:number;queued:boolean;returning:boolean;length:number}
export type Rush={team:Side;club:number;source:number;relay:number;finisher:number;stage:number;since:number;finish?:number}
const englishPlays={
  'Triangle de la Riviera':['Short pass, diagonal ball and power shot','Cut off the diagonal','Lightning','Three drumbeats'],
  'Bras de fer':['Lay-off, firm pass and low shot','Press the pivot','Ripples','Double impact'],
  'Express de Yopougon':['Long pass, ball across goal and first-time finish','Track the runner','Wake','Short whistle'],
  'Crête du matin':['Decoy run inside, lofted pass and volley','Cut out the second ball','Mist','Rising echo'],
  'Marée haute':['Pass out wide, cutback and chip','Block the cross','Wave','Rolling surf'],
  Correspondance:['Disguised pass, backheel and low shot','Stay tight to the last passer','Rails','Two station chimes'],
  Escada:['Diagonal dribble, two crossing runs and a shot','Mark the first receiver tightly','Ribbon','Batucada'],
  Patio:['Back to goal, sideways flick and first-time finish','Cut out the return pass','Sun','Claps'],
  Vesuvio:['Curling switch of play, lay-off and chip','Stay in front of the finisher','Spiral','Rising whistle'],
  Underpass:['Driven pass, bounce and half-volley','Attack the bounce','Chevrons','Metallic clang'],
  Néon:['Two quick reverse passes and an outside-foot shot','Cover the open side','Zigzag','Double pulse']
} satisfies Record<string,[steps:string,counter:string,motif:string,sound:string]>
function play(name:keyof typeof englishPlays,steps:string,counter:string,motif:string,sound:string,
  first:number,second:number,loft:number,curve:number,finish:'drive'|'chip'|'volley'|'low',
  order:'far'|'near'|'wing'|'back',note:number,
  spread:number,speed:number,height:number){
  const [enSteps,enCounter,enMotif,enSound]=englishPlays[name]
  return {name,
    get steps(){return bi(steps,enSteps)},get counter(){return bi(counter,enCounter)},
    get motif(){return bi(motif,enMotif)},get sound(){return bi(sound,enSound)},
    first,second,loft,curve,finish,order,note,spread,speed,height}
}
export const plays=[
  play('Triangle de la Riviera','Appui court, diagonale et frappe en force','Ferme la diagonale','Éclair','Trois coups de tambour',15,21,.25,0,'drive','near',144,2.34,21.8,1.39),
  play('Bras de fer','Remise en retrait puis passe appuyée et tir bas','Presse le pivot','Ondes','Double choc',22,17,.28,0,'low','back',186,2.1,32,.32),
  play('Express de Yopougon','Relais lointain, ballon décroisé et reprise','Suis le coureur','Sillage','Sifflement bref',28,19,.72,-9,'volley','far',412,3.4,21.8,1.45),
  play('Crête du matin','Leurre intérieur, ballon haut et volée','Coupe le second ballon','Brume','Écho montant',17,14,1.39,1,'volley','near',312,3.4,21.8,1.39),
  play('Marée haute','Passe au large, centre en retrait et piqué','Bloque le centre','Vague','Roulis',23,15,.58,12,'chip','wing',243,5.5,14.5,1.82),
  play('Correspondance','Passe masquée, talonnade et frappe rasante','Colle au dernier relais','Rails','Deux notes de quai',19,25,.24,-6,'low','far',625,.33,40,.32),
  play('Escada','Dribble en diagonale, deux appels croisés et frappe','Serre le premier appui','Ruban','Batucada',16,23,.34,9,'drive','back',218,1.35,21.8,1.57),
  play('Patio','Dos au but, déviation de côté et reprise','Ferme le retour','Soleil','Claquements',16,17,1.05,-15,'volley','wing',359,3.4,21.8,1.45),
  play('Vesuvio','Renversement enroulé, remise et ballon piqué','Reste devant le finisseur','Spirale','Sifflet ascendant',25,16,.68,18,'chip','far',494,5.5,14.5,1.82),
  play('Underpass','Relance tendue, rebond et demi-volée','Attaque le rebond','Chevrons','Impact métallique',27,19,.4,0,'volley','back',290,1.95,21.8,1.53),
  play('Néon','Deux relais éclair inversés, extérieur du pied','Ferme le côté ouvert','Zigzag','Impulsion double',24,28,.3,-18,'drive','wing',721,1.35,26,1.55)
]
const finger=(label:string)=>'<span class="finger">'+label+'</span>'
export function comboKeys(d:Device){
  const button=(id:string)=>buttonIcon(d,id)
  if(d==='touch')return {
    call:bi('Maintenir 0,3 s','Hold for 0.3 s'),pass:finger(touchLabels.pass),
    through:finger(touchLabels.through),shot:finger(touchLabels.shoot),team:finger(touchLabels.team)
  }
  const call=button(d==='keyboard'?'C':d==='ps'?'L1':'LB')
  const team=d==='keyboard'?button('O'):call+' + '+button(d==='ps'?'R1':'RB')
  return {call,pass:glyph(d,'pass'),through:glyph(d,'through'),shot:glyph(d,'shoot'),team}
}

const step=(n:number,text:string)=>'<span class="comboStep" data-step="'+n+'">'+n+'. '+text+'</span>'
export function firstAction(kind:Small,d:Device){
  const k=comboKeys(d)
  if(kind==='return')return d==='touch'?
    bi(`Maintiens ${k.pass} 0,3 s, puis relâche.`,`Hold ${k.pass} for 0.3 s, then release.`):
    bi(`Maintiens ${k.call} et appuie sur ${k.pass} pour passer et courir.`,`Hold ${k.call} and tap ${k.pass} to pass and run.`)
  if(kind==='heel'){
    if(d==='touch')return bi(`Glisse sur ${k.pass} vers ton but pour talonner.`,`Swipe ${k.pass} towards your own goal to backheel.`)
    const back=buttonIcon(d,d==='keyboard'?'ArrowLeft':'stick')
    return d==='keyboard'?bi(`Maintiens ${back} et appuie sur ${k.pass} pour talonner.`,`Hold ${back} and tap ${k.pass} to backheel.`):
      bi(`Incline ${back} vers ton but et appuie sur ${k.pass}.`,`Push ${back} towards your goal and tap ${k.pass}.`)
  }
  if(kind==='depth')return bi(`Appuie sur ${k.through} pour passer dans la course.`,`Tap ${k.through} to lead your teammate.`)
  return bi(`Appuie sur ${k.pass} pour passer à un partenaire.`,`Tap ${k.pass} to pass to a teammate.`)
}

// Le receveur doit encore attendre le ballon. Dès que la commande est
// mémorisée, inviter à appuyer à nouveau risquerait de changer le geste.
export function smallInstruction(kind:Small,d:Device,link?:Link|null){
  if(link?.returning)return bi('Le ballon revient vers toi.','The ball is coming back to you.')
  if(link?.queued)return kind==='return'?
    bi('Ton partenaire va te rendre le ballon.','Your teammate will pass it back.'):
    bi('Ton partenaire va frapper dès la réception.','Your teammate will shoot first time.')
  const k=comboKeys(d)
  if(link)return kind==='return'?
    bi(`Rappuie sur ${k.pass} maintenant pour recevoir le ballon !`,`Tap ${k.pass} again now for the return pass!`):
    bi(`Appuie sur ${k.shot} maintenant pour tirer sans contrôler !`,`Tap ${k.shot} now for a first-time shot!`)
  const finish=kind==='return'
    ? bi(`Rappuie sur ${k.pass} pendant la passe. Le ballon te revient.`,`Tap ${k.pass} again as the ball travels. You get it back.`)
    : bi(`Appuie sur ${k.shot} pendant la passe pour frapper sans contrôler.`,`Tap ${k.shot} as the ball travels to shoot first time.`)
  return step(1,firstAction(kind,d))+'<br>'+step(2,finish)
}

export function teamInstruction(d:Device){
  const keys=comboKeys(d).team
  return d==='ps'||d==='xbox'
    ? bi(`Appuie sur ${keys} en même temps pour lancer l’attaque.`,`Press ${keys} together to start the attack.`)
    : bi(`Appuie sur ${keys} pour lancer l’attaque.`,`Tap ${keys} to start the attack.`)
}

export const keepers=catalog.filter(s=>s.role==='Gardien')
export function keeperKey(i:number,d:Device){
  const key=d==='touch'?finger(keepers[i].condition?touchLabels.tackle:touchLabels.clear):comboKeys(d).shot
  return bi(`Maintiens ${key} pendant 0,58 s`,`Hold ${key} for 0.58 s`)
}
export function lessonGuide(d:Device){
  const k=comboKeys(d)
  const lob=d==='touch'
    ? bi(`Pour une passe lobée, touche ${finger(touchLabels.lob)}.`,`For a lobbed pass, tap ${finger(touchLabels.lob)}.`)
    : bi(`Pour lober, maintiens ${k.call} et appuie sur ${k.through}.`,`For a lob, hold ${k.call} and tap ${k.through}.`)
  const dodge=d==='ps'||d==='xbox'
    ? bi(` Pour esquiver, relâche ${k.call} seul en moins de 0,2 s.`,` To dodge, press and release ${k.call} alone in under 0.2 s.`):''
  return '<section class="coach comboGuide"><b>Combos</b><p>'+
    bi('Passe à un joueur de champ. Fais le deuxième geste dès que le ballon part, avant que ton partenaire le reçoive.',
      'Pass to an outfield player. Press the next button as soon as the ball leaves your foot, before your teammate receives it.')+'</p>'+
    Object.entries(smallNames).map(([id,name])=>'<p class="comboSteps"><strong>'+name+'</strong>'+(id==='return'?bi(' · Le passeur part vers le but.',' · The passer runs towards goal.'):'')+'<br>'+smallInstruction(id as Small,d)+'</p>').join('')+
    '<p>'+lob+dodge+'</p>'+
    '<b>'+bi('Attaque d’équipe','Team attack')+'</b><p>'+
    bi('Une passe réussie vaut 1 point, une interception 2 et un combo 3. Les points doublent dans le dernier quart du match.',
      'Earn 1 point per completed pass, 2 per interception and 3 per combo. Points double in the final quarter.')+'</p>'+
    '<p class="comboSteps">'+step(1,bi('À 30 points, avance avec le ballon dans le camp adverse.','At 30 points, take the ball into the opposition half.'))+'<br>'+
    step(2,teamInstruction(d))+'<br>'+
    bi('Ton équipe enchaîne les passes et le tir automatiquement. Une fois par match.',
      'Your team passes and shoots automatically. Once per match.')+'</p>'+
    plays.map(p=>'<p><strong>'+p.name+'</strong> · '+p.steps+bi('. En défense, ','. To defend, ')+p.counter.toLowerCase()+'.</p>').join('')+
    '<b>'+bi('Les gardiens','Keepers')+'</b>'+
    keepers.map((s,i)=>'<p><strong>'+s.player+' · '+s.name+'</strong> · '+s.trigger+'. '+keeperKey(i,d)+'. '+s.effect+bi(' Contre · ',' Counter · ')+s.counter+'.</p>').join('')+'</section>'
}
