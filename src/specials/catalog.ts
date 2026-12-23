import { squads,techniqueSquads,member,techniqueClub,club,sideOf } from '../squads.ts'
import { bi } from '../i18n.ts'
import { englishMoves } from './english.ts'

export type Kind='shot'|'pass'|'dribble'|'defence'|'keeper'
type Pose=[pitch:number,yaw:number,roll:number,arm:number,leg:number]
type Tone=[from:number,to:number,noise:number,pulses:number]
type Tuning={spread?:number,charge?:number,duration?:number,bend?:number,lift?:number,legacy?:number,trigger?:'air'|'bounce'|'line'|'rush'}
const people=new Map(techniqueSquads.flatMap(team=>team.players.map(player=>[player.name,{team:team.id,role:player.role}] as const)))

// Les clés courtes désignent des gestes de simulation. Les textes publics,
// les timbres et les poses sont définis ensemble, sans dépendre du camp.
function art<K extends keyof typeof englishMoves>(id:K,player:string,name:string,kind:Kind,
  effect:string,profile:string,speed:number,trigger:string,counter:string,
  gesture:string,motif:string,hex:string,sound:string,
  pose:Pose,note:Tone,tune:Tuning={}){
  const person=people.get(player)
  if(!person)throw Error('Joueur absent du catalogue '+player)
  const [enEffect,enProfile,enTrigger,enCounter,enGesture,enMotif,enSound]=englishMoves[id]
  return {id,player,...person,club:person.team,name,kind,
    get effect(){return bi(effect,enEffect)},get profile(){return bi(profile,enProfile)},speed,
    get trigger(){return bi(trigger,enTrigger)},get counter(){return bi(counter,enCounter)},
    get gesture(){return bi(gesture,enGesture)},get motif(){return bi(motif,enMotif)},color:'#'+hex,
    get sound(){return bi(sound,enSound)},pose,note,spread:tune.spread??1,charge:tune.charge??.58,duration:tune.duration??.72,bend:tune.bend??0,
    lift:tune.lift??0,legacy:tune.legacy,condition:tune.trigger}
}

export const catalog=[
  art('thunder','Kouadio','Tonnerre','shot','Frappe puissante à effet latéral.','forte accélération',24.8,'Ballon au pied','Fermer le côté fort',
    'Épaule en avant','éclair','FFCE46','tonnerre',[7,14,6,20,-8],[90,31,430,3],{legacy:0,bend:12}),
  art('bend','Aïssata','Banane','shot','Enroulé ample qui contourne le défenseur.','courbe précoce',20.1,'Couloir intérieur','Bloquer le pied gauche',
    'Intérieur grand ouvert','ruban','5FFFD6','sifflement montant',[-6,-27,-8,31,13],[390,1530,2800,1],{legacy:1,bend:38}),
  art('lead','Éloi','Flèche','pass','Passe tendue dans la course du partenaire.','ras et tendu',26,'Viser un partenaire','Passer devant le receveur',
    'Fouetté au sol','chevrons','73BEFF','claquement sec',[12,7,-4,-29,5],[830,175,1950,1],{legacy:2,lift:1.48}),
  art('skid','Ange','Relance fusée','pass','Dans ta surface, passe rase au joueur libre. Plus haut, tir rasant.','fusée de dégagement',27.8,'Dans sa propre surface','Marquer le partenaire libre',
    'Balancier bas','sillage','F6FAFF','souffle',[19,-5,10,-45,8],[190,570,1520,1],{legacy:6,lift:1.05}),
  art('drive','Konan','Canon','shot','Frappe droite très rapide à mi-hauteur.','tendu rectiligne',29.5,'Axe dégagé','Rester sur la ligne',
    'Coup de pied bloqué','ondes','FF794A','détonation',[11,-9,-5,36,-13],[170,45,725,1],{legacy:3}),
  art('dip','Amenan','Feuille morte','shot','Le ballon monte puis plonge sous la barre.','plongée à mi-vol',18.7,'Espace devant soi','Attendre la descente',
    'Buste en retrait','pétales','FF7EBD','froissement',[-13,21,8,-31,16],[720,390,3430,4],{legacy:4}),
  art('bell','Mamadou','Cloche','pass','Passe aérienne qui franchit le premier rideau.','lob haut et long',0,'Appel vers l’avant','Anticiper la retombée',
    'Louche du cou-de-pied','anneaux','C79DFF','cloche',[-9,10,-7,-21,-19],[943,940,3100,2],{legacy:5}),
  art('clear','Affoué','Six mètres','pass','Dans ta surface, dégagement avec rebond long. Plus haut, enroulé inversé.','rebond de dégagement',23.6,'Depuis sa propre surface','Reculer au second rebond',
    'Pied qui traverse','poussière','D99B50','double rebond',[-11,-19,-11,48,8],[127,58,320,2],{legacy:7,bend:-42}),

  art('thread','Kouassi','Tunnel','pass','Petit pont vers un partenaire à travers un défenseur proche.','tunnel au sol',16.2,'Défenseur de face à moins de 3 m','Se décaler de profil',
    'Cheville fermée','crevette','FF846B','claque humide',[18,11,4,16,7],[420,180,960,2]),
  art('skip','Mariam','Ricochet','shot','Rebond devant le gardien, puis le ballon accélère.','accélération au premier rebond',19.5,'Tir rasant','Avancer avant le rebond',
    'Talons levés','gerbe','51D7FF','plouf sourd',[16,-13,6,-24,-7],[241,48,690,2]),
  art('rush','Hervé','Sortie de la Lagune','keeper','Sortie de quatre mètres pour se coucher sur le ballon.','jaillissement sur 4 m',8,'Porteur dans la surface','Piquer au-dessus',
    'Plongeon avant','vague','38588C','vague profonde',[25,0,4,-66,24],[216,95,420,3],{duration:.56,trigger:'rush'}),
  art('cut','Lassina','Double crochet','dribble','Double crochet qui emporte un tacleur lancé.','deux temps latéraux',5.75,'Face à un tacleur','Temporiser',
    'Épaules à contretemps','griffures','DC8853','crissement',[12,26,16,-28,15],[1200,2340,3100,2]),

  art('float','Kouamé','Brume','shot','Frappe flottante qui vacille deux fois en vol.','sans rotation',16.1,'Axe ouvert','Se rapprocher du tireur',
    'Cou-de-pied raide','brume','88C7B4','vent vif',[4,-6,2,51,9],[370,620,1530,4],{bend:.4}),
  art('chip','Akissi','Noix de coco','pass','Petit lob par-dessus le premier défenseur.','piqué court',0,'Partenaire à 6–10 m','Suivre le receveur',
    'Pointe sous le ballon','pomme','995635','toc de bois',[-7,5,-13,-11,22],[610,240,790,1]),
  art('reach','Yacouba','Grande envergure','keeper','Bras déployés, portée augmentée de 25 % pendant 1,5 s.','déploiement des bras',0,'Avant une frappe haute','Tirer au ras du sol',
    'Deux bras en croix','pin','26734A','bruissement',[-8,4,0,78,-4],[187,301,1350,5],{duration:1.5,trigger:'line'}),
  art('slide','Narcisse','Racine','defence','Glissade de côté, portée augmentée de 40 %. Un adversaire de dos protège son ballon.','allonge latérale',6.8,'Sans ballon, à hauteur du porteur','Protéger de dos',
    'Jambe tendue de côté','racines','BE532F','craquement',[23,-26,24,-36,-21],[273,93,665,3]),

  art('fall','Désiré','Cascade de Man','shot','Monte au-dessus de la barre et plonge dans les cinq derniers mètres.','plongée tardive',22,'Frappe à distance','Couper avant la montée',
    'Fouetté vertical','cascade','D9F9FF','chute d’eau',[-17,-12,5,23,17],[550,110,1090,4],{lift:1.5}),
  art('switch','Nadège','Pagaie','pass','Longue transversale arquée vers l’aile opposée.','large arc transversal',19,'Partenaire côté opposé','Couvrir l’aile',
    'Balayage horizontal','sillage courbe','00EBCC','coup de pagaie',[5,33,14,-45,-13],[310,76,970,2],{bend:1.6}),
  art('grip','Aristide','Filet de pêcheur','keeper','Bloque sans relâcher chaque tir à sa portée pendant 3 s.','capture immédiate',0,'Avant la frappe','Viser hors de portée',
    'Poignets serrés','maille','E9B520','corde pincée',[7,0,-1,-59,-7],[936,121,1800,2],{duration:3,trigger:'line'}),
  art('waves','Ibrahim','Marée','dribble','Trois vagues d’accélération successives.','trois poussées',7.8,'Couloir libre','Intervenir entre les vagues',
    'Trois foulées explosives','houle','009E92','ressac',[16,7,-5,29,-11],[150,380,833,3],{duration:1.05}),

  art('top','Issa','Lucarne','shot','Tir lent et précis vers la lucarne la plus éloignée.','hausse ajustée',11.3,'Gardien décalé','Se replacer avant le tir',
    'Finition appuyée','carré','FFFAE8','déclic',[-8,17,-3,23,11],[1830,429,2500,1]),
  art('stop','Cléo','Ligne 6','pass','Passe très haute freinée à la retombée.','rétro à la chute',0,'Appel derrière la ligne','Aller au point de chute',
    'Intérieur sous la semelle','rails','8CC345','carillon',[-13,-17,10,-30,24],[660,990,1300,2]),
  art('punch','Ziad','Main ferme','keeper','Dégage du poing un tir aérien à portée.','renvoi du poing',21,'Ballon aérien','Jouer à terre',
    'Poing avant levé','étoile','ED3D57','pouf',[-12,21,-9,-110,-7],[203,59,790,1],{duration:2,trigger:'line'}),
  art('turn','Sacha','Roulette','dribble','Tour complet autour du ballon pour contourner le défenseur.','pivot circulaire',5.6,'Duel de face','Fermer la sortie de tour',
    'Pivot dos au défenseur','cercle','CDD9E5','frottement',[10,22,-14,-52,17],[388,471,1220,3]),

  art('toe','Zeca','Bico','shot','Pointu bas et rapide préparé en 0,25 s.','charge express',26.7,'Défenseur en retard','Presser d’entrée',
    'Pointe brève','étincelle','D7FC42','tac',[15,3,-1,8,-4],[1740,405,2300,1],{charge:.25,lift:.82,spread:2.75}),
  art('wall','Bia','Tabelinha','pass','Le partenaire remet aussitôt le ballon dans ta course.','remise en une touche',15.4,'Ligne de retour ouverte','Intercepter la remise',
    'Passe puis appel','flèches croisées','FFE747','deux touches',[8,12,-8,21,-13],[603,210,1650,2]),
  art('magnet','Cauê','Ímã','keeper','Attire les tirs proches vers ses gants pendant 3 s.','attraction latérale',13,'Avant une frappe dans l’axe','Frapper fort au second poteau',
    'Mains ouvertes','halo vert','4FEE7A','batucada',[21,11,9,23,18],[193,100,650,5],{duration:3,trigger:'line'}),
  art('flip','Nilton','Elástico','dribble','Extérieur puis intérieur du même pied.','inversion d’un pied',5.8,'Un adversaire sur l’appui','Attendre le retour intérieur',
    'Extérieur-intérieur','élastique','33D951','ressort',[15,-32,-15,-41,17],[143,875,540,2]),

  art('cross','Tano','Rabona','shot','Jambe croisée derrière l’appui, frappe à contre-pied.','frappe croisée',17.6,'Angle oblique','Fermer le côté opposé',
    'Jambe derrière l’appui','croix','89DCFF','claque croisée',[14,-36,18,-38,-27],[216,819,1320,1],{bend:1.8}),
  art('bike','Luz','Chilena','shot','Retourné sur un ballon au-dessus de 1,2 m près du but.','volée descendante',24,'Centre haut à moins de 10 m du but','Couper le centre',
    'Retourné aérien','soleil','9DEEFF','vent rapide',[-42,8,-16,-69,-44],[850,230,2630,2],{trigger:'air',spread:2.85}),
  art('fake','Mati','Salida','keeper','Dans sa surface, évite le premier attaquant au pressing.','feinte de sortie',5.5,'Pression sur le gardien','Envoyer un second presseur',
    'Feinte du buste','halo ciel','86C1FF','olé',[6,-26,-21,49,13],[277,554,990,3]),
  art('zig','Dante','Gambeta','dribble','Zigzag qui évite le premier tacle.','alternance rapide',6.1,'Porteur pressé','Défendre à deux',
    'Petits appuis de nandou','empreintes','DCB184','pas rapides',[9,13,17,23,-14],[244,90,588,5]),

  art('spiral','Ciro','Tiraggiro','shot','Arc qui se referme de l’extérieur vers le second poteau.','courbe tardive',21.6,'Frappe depuis l’aile','Presser côté intérieur',
    'Ouverture puis fermeture','spirale','188CEE','sifflement tournant',[-8,31,-12,43,19],[437,1140,1750,3],{bend:2.65,spread:2}),
  art('spoon','Rosa','Cucchiaio','shot','Piqué doux au-dessus du gardien avancé.','cloche courte',9.3,'Gardien sorti','Rester sur la ligne',
    'Cou-de-pied en cuillère','cuillère','BDC5E5','plop',[-14,9,2,-44,18],[621,128,540,1]),
  art('arc','Nino','Rinvio a giro','pass','Relance enroulée vers l’ailier le plus large.','arc de sortie',23,'Relance du gardien','Revenir sur l’aile libre',
    'Lancer en arc de cercle','arc citron','F3F774','souffle aigu',[-6,26,6,58,14],[426,1210,2370,1],{bend:2.4}),
  art('blind','Elio','Vicolo','pass','Passe à l’opposé du regard qui trompe le marquage.','passe masquée',14.5,'Deux options de passe','Lire le corps du receveur',
    'Regard dans le dos','linge','EFD7A9','claquement de linge',[5,-14,8,-56,8],[490,143,2140,2]),

  art('half','Darcy','Demi-volée','shot','Frappe explosive juste après le premier rebond.','reprise au rebond',33,'Ballon qui rebondit','Contester la retombée',
    'Jambe lancée en avant','flash','F3FAFD','craquement bref',[20,-22,8,46,-24],[200,49,1640,1],{trigger:'bounce',spread:3.08}),
  art('rail','Reni','Off the wall','pass','Passe déviée par une bordure vers le partenaire.','ricochet latéral',26,'Le long de la touche','Fermer le point de renvoi',
    'Intérieur vers la ligne','grille','FF9634','grillage',[8,22,12,-23,16],[916,207,3710,3]),
  art('bowl','Finn','Bowling','pass','Lancer par-dessus l’épaule jusqu’au milieu du terrain.','grand lancer aérien',0,'Relance en profondeur','Contester au milieu',
    'Lancer de l’épaule','arc écarlate','F53638','souffle de lancer',[-19,33,-6,-94,19],[263,706,1990,2]),
  art('nutmeg','Jem','Panna','dribble','Petit pont suivi d’une reprise de l’autre côté.','poussée puis reprise',6.5,'Défenseur de face','Resserrer les appuis',
    'Pied piqué entre les jambes','graffiti','E7A35A','clameur',[18,8,-19,-37,10],[278,572,1120,4]),

  art('outside','Sōta','Trivela','shot','Extérieur du pied à courbure inversée.','effet extérieur inversé',23.1,'Face au pied faible','Protéger le poteau opposé',
    'Extérieur en travers','S néon','BE70FF','synthétiseur',[8,-29,9,29,-16],[881,397,1120,3],{bend:-2.1,spread:2.98}),
  art('heel','Mio','Ura','pass','Talonnade aveugle vers le joueur en retrait.','départ à reculons',13.2,'Partenaire derrière','Surveiller la seconde ligne',
    'Dos au partenaire','éclat arrière','FFFCED','clic de talon',[16,-15,7,-40,28],[1266,520,2960,1]),
  art('read','Haru','Œil','keeper','Attend 0,12 s de plus pour lire le prochain tir.','lecture retardée',0,'Guetter une frappe courbée','Viser tôt et fort',
    'Regard par-dessus le poing','iris','EA2238','battement',[16,4,-2,-86,-8],[87,46,290,2],{duration:12,trigger:'line'}),
  art('sole','Rui','Ashiura','dribble','Retrait de la semelle et demi-tour.','freinage puis pivot',5.4,'Pression frontale','Fermer le retour',
    'Semelle en retrait','semelle','2AE8F7','semelle frottée',[20,-25,9,-26,23],[467,770,1940,2]),
]

export type Signature=typeof catalog[number]
const byPlayer=new Map(catalog.map(skill=>[skill.player,skill]))
// Les gestes sont rattachés aux joueurs par leur nom d'origine : un nom modifié par le joueur
// (src/customNames.ts) ne change pas le répertoire, seulement le nom affiché.
const bornAs=new Map(squads.flatMap(team=>team.players.map(p=>[p,p.name] as const)))
// team sélectionne le répertoire de gestes et le combo. club identifie
// le maillot et la palette du match, même si le menu affiche un autre duo.
// Hériter du geste conserve les textes dynamiques au changement de langue.
const assignments=new Map(squads.flatMap(team=>{
  const base=techniqueSquads[techniqueClub(team.id)]
  return team.players.map((player,i)=>{
    const move=byPlayer.get(bornAs.get(base.players[i])!)!
    // Le club d'origine garde la fiche du catalogue ; son nom de joueur suit un éventuel renommage.
    if(team===base)Object.defineProperty(move,'player',{get:()=>player.name,enumerable:true,configurable:true})
    const skill:Signature=team===base?move:Object.create(move,{
      player:{get:()=>player.name,enumerable:true},club:{value:team.id,enumerable:true}
    })
    return [player,skill] as const
  })
}))
// Les joueurs des équipes nationales empruntent le geste d'un joueur de champ d'un club,
// choisi d'après leur nation et leur poste : chaque effectif garde des gestes variés.
const guests=new Map<object,Signature>()
function guest(id:number){
  const player=member(id),known=guests.get(player)
  if(known)return known
  const team=club(sideOf(id)),slot=team.players.indexOf(player)
  const base=techniqueSquads[(team.id+slot)%techniqueSquads.length]
  const move=byPlayer.get(bornAs.get(base.players[[0,1,3][slot%3]])!)!
  const skill:Signature=Object.create(move,{player:{value:player.name,enumerable:true},club:{value:team.id,enumerable:true}})
  guests.set(player,skill)
  return skill
}
export const signature=(id:number)=>assignments.get(member(id))??guest(id)
export const axes=(s:Signature)=>[s.effect,s.profile,s.trigger+' / '+s.counter,s.gesture,s.motif+s.color,s.sound]
