import {bi,english,onLanguageChange} from './i18n.ts'

// Libellés fixes d'index.html, avant l'initialisation des écrans interactifs.
// On conserve les icônes SVG et les espaces autour des balises imbriquées.
const labels:Record<string,string>={
  'Petit Goal, terrain de Biyem-Assi':'Petit Goal, Biyem-Assi pitch',
  'La cour de Mado':'Mado’s yard',
  'Tourne ton téléphone pour mieux voir le terrain':'Turn your phone sideways for a better view',
  'Cameroun':'Cameroon','3 CONTRE 3':'3 VS 3','FACE À L’IA':'AGAINST AI',
  'Choisir les équipes et le terrain':'Choose teams and pitch','Équipes et terrain':'Teams and pitch',
  'Autres modes':'Match modes','Autres modes · Précédent':'Previous mode','Mode suivant':'Next mode',
  '3 de champ + 1 gardien':'3 outfield players + 1 keeper','3 min au chrono. Égalité ? Pénos.':'3 min on the clock. Draw? Penalties.',
  'Niveau de l’IA':'AI difficulty','Débutant':'Beginner','Confirmé':'Intermediate',
  'Chargement…':'Loading…','Entraînement':'Training','Développé par':'Developed by',
  'Petit Goal sur GitHub, nouvel onglet':'Petit Goal on GitHub, opens in a new tab',
  'Galerie':'Gallery','Commandes':'Controls','Couper le son':'Mute sound','Plein écran':'Full screen',
  'Moment de la journée':'Time of day','Jour · Après-midi · Nuit · N':'Day · Afternoon · Night · N','Changer de caméra':'Switch camera',
  'Commandes tactiles':'Touch controls','Spéciale':'Special','Maintiens Tir':'Hold Shoot','Voir le geste':'Watch move',
  'Choisir un personnage':'Choose a player','Personnage précédent':'Previous player','Personnage suivant':'Next player',
  'TOI':'YOU','Geste':'Skill','Passe en profondeur':'Through ball','Percée':'Through','Passe lobée':'Lob pass',
  'Changer':'Switch','Passe':'Pass','Tir':'Shoot','Refaire':'Retry','Suivant':'Next','Jeu libre':'Free play',
  'Joueurs':'Players','Joueurs sur le terrain':'Players on the pitch','Reprendre':'Resume',
  'Recommencer':'Restart','Menu principal':'Main menu'
}

// Conserver les nœuds d'origine pour changer de langue sans toucher aux
// textes ajoutés par la simulation (répliques et noms propres notamment).
const bindings:(()=>void)[]=[]
const texts=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
for(let node=texts.nextNode();node;node=texts.nextNode()){
  if(node.parentElement?.closest('script,style,#loader,svg'))continue
  const text=node as Text,fr=text.data,key=fr.trim()
  if(Object.hasOwn(labels,key))bindings.push(()=>{text.data=english?fr.replace(key,labels[key]):fr})
}
for(const attr of ['aria-label','title']){
  for(const el of document.querySelectorAll('['+attr+']')){
    const key=el.getAttribute(attr)!
    if(Object.hasOwn(labels,key))bindings.push(()=>el.setAttribute(attr,bi(key,labels[key])))
  }
}
const description=document.querySelector<HTMLMetaElement>('meta[name="description"]')
const original=description?.content??''
function apply(){
  document.title=bi('Petit Goal · Le jeu de foot de quartier','Petit Goal · Street football')
  if(description)description.content=bi(original,
    'Play street football in Cameroon. Pick your team and pitch, train, face the AI or play with a friend in La Santé or Petit Goal.')
  for(const bind of bindings)bind()
}
apply()
onLanguageChange(apply)
