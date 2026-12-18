import {catalog} from './specials/catalog.ts'
import type {Side} from './match.ts'
import type {Device} from './glyphs.ts'

export const smallNames={return:'Une-deux',direct:'Passe et frappe directe',depth:'Profondeur et reprise',heel:'Talonnade et frappe'}
export type Small=keyof typeof smallNames
export type Link={kind:Small;source:number;target:number;since:number;queued:boolean;returning:boolean;length:number}
export type Rush={team:Side;club:number;source:number;relay:number;finisher:number;stage:number;since:number;finish?:number}
function play(name:string,steps:string,counter:string,motif:string,sound:string,
  first:number,second:number,loft:number,curve:number,finish:'drive'|'chip'|'volley'|'low',
  order:'far'|'near'|'wing'|'back',note:number,
  spread:number,speed:number,height:number){
  return {name,steps,counter,motif,sound,first,second,loft,curve,finish,order,note,spread,speed,height}
}
export const plays=[
  play('Triangle du Bloc','Appui court, diagonale et frappe en force','Ferme la diagonale','Éclair','Trois coups de tambour',15,21,.25,0,'drive','near',144,2.34,21.8,1.39),
  play('Bras de fer','Remise en retrait puis passe appuyée et tir bas','Presse le pivot','Ondes','Double choc',22,17,.28,0,'low','back',186,2.1,32,.32),
  play('Express de New Bell','Relais lointain, ballon décroisé et reprise','Suis le coureur','Sillage','Sifflement bref',28,19,.72,-9,'volley','far',412,3.4,21.8,1.45),
  play('Crête du matin','Leurre intérieur, ballon haut et volée','Coupe le second ballon','Brume','Écho montant',17,14,1.39,1,'volley','near',312,3.4,21.8,1.39),
  play('Marée haute','Passe au large, centre en retrait et piqué','Bloque le centre','Vague','Roulis',23,15,.58,12,'chip','wing',243,5.5,14.5,1.82),
  play('Correspondance','Passe masquée, talonnade et frappe rasante','Colle au dernier relais','Rails','Deux notes de quai',19,25,.24,-6,'low','far',625,.33,40,.32),
  play('Escada','Dribble en diagonale, deux appels croisés et frappe','Serre le premier appui','Ruban','Batucada',16,23,.34,9,'drive','back',218,1.35,21.8,1.57),
  play('Patio','Dos au but, déviation de côté et reprise','Ferme le retour','Soleil','Claquements',16,17,1.05,-15,'volley','wing',359,3.4,21.8,1.45),
  play('Vesuvio','Renversement enroulé, remise et ballon piqué','Reste devant le finisseur','Spirale','Sifflet ascendant',25,16,.68,18,'chip','far',494,5.5,14.5,1.82),
  play('Underpass','Relance tendue, rebond et demi-volée','Attaque le rebond','Chevrons','Impact métallique',27,19,.4,0,'volley','back',290,1.95,21.8,1.53),
  play('Néon','Deux relais éclair inversés, extérieur du pied','Ferme le côté ouvert','Zigzag','Impulsion double',24,28,.3,-18,'drive','wing',721,1.35,26,1.55)
]
export function comboKeys(d:Device){
  return d==='keyboard'?{call:'C',pass:'J',through:'I',shot:'K',team:'O'}:
    d==='touch'?{call:'Maintenir 0,3 s',pass:'Passe',through:'Glisser vers le but sur Passe',shot:'Tir',team:'Combo'}:
    d==='ps'?{call:'L1',pass:'Croix',through:'Triangle',shot:'Cercle',team:'L1 + R1'}:
    {call:'LB',pass:'A',through:'Y',shot:'B',team:'LB + RB'}
}
export function smallInstruction(kind:Small,d:Device){
  const k=comboKeys(d)
  if(kind==='return')return (d==='touch'?'Maintiens Passe 0,3 s':k.call+' + '+k.pass)+' puis '+k.pass+' avant 1,5 s'
  if(kind==='depth')return k.through+' puis '+k.shot+' en vol'
  if(kind==='heel')return (d==='touch'?'Glisse en arrière sur Passe':k.pass+' vers l’arrière')+' puis '+k.shot
  return k.pass+' puis '+k.shot+' pendant le trajet'
}

export const keepers=catalog.filter(s=>s.role==='Gardien')
export function keeperKey(i:number,device:Device){
  const s=keepers[i]
  const key=device==='touch'?(s.condition?'Tacle':'Dégager'):comboKeys(device).shot
  return 'Maintiens '+key+' pendant 0,58 s'
}
export function lessonGuide(d:Device){
  const k=comboKeys(d)
  return '<section class="coach"><b>Combos</b><p>En possession, '+
    (d==='touch'?'maintiens Passe 0,3 s pour lancer un appel.':'maintiens '+k.call+' pour un appel. Avec '+k.through+', la passe est lobée.')+
    (d==='ps'||d==='xbox'?' Pour esquiver, relâche '+k.call+' seul en moins de 0,2 s.':'')+'</p>'+
    Object.entries(smallNames).map(([id,name])=>'<p class="skillLine"><strong>'+name+'</strong><span>'+smallInstruction(id as Small,d)+'</span></p>').join('')+
    '<b>Combo d’équipe · '+k.team+'</b><p>+1 par passe, +2 par interception et +3 par combo. Points doublés dans le dernier quart. À 30, joue dans le camp adverse avec le ballon. Une fois par match.</p>'+
    plays.map(p=>'<p><strong>'+p.name+'</strong> · '+p.steps+'. '+p.counter+'.</p>').join('')+
    '<b>Les gardiens</b>'+
    keepers.map((s,i)=>'<p><strong>'+s.player+' · '+s.name+'</strong> · '+s.trigger+'. '+keeperKey(i,d)+'. '+s.effect+' Contre · '+s.counter+'.</p>').join('')+'</section>'
}
