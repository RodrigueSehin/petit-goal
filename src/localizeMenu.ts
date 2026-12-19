import {english} from './i18n.ts'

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
  'Galerie':'Gallery','Commandes':'Controls','Activer le son':'Turn on sound','Plein écran':'Full screen',
  'Jouer le soir':'Play at night','Jour ou soir · N':'Day or night · N','Changer de caméra':'Switch camera',
  'Commandes tactiles':'Touch controls','Spéciale':'Special','Maintiens Tir':'Hold Shoot','Voir le geste':'Watch move',
  'Choisir un personnage':'Choose a player','Personnage précédent':'Previous player','Personnage suivant':'Next player',
  'TOI':'YOU','Geste':'Skill','Passe en profondeur':'Through ball','Percée':'Through','Passe lobée':'Lob pass',
  'Changer':'Switch','Passe':'Pass','Tir':'Shoot','Refaire':'Retry','Suivant':'Next','Jeu libre':'Free play',
  'Joueurs':'Players','Joueurs sur le terrain':'Players on the pitch','Reprendre':'Resume',
  'Recommencer':'Restart','Menu principal':'Main menu'
}

if(english){
  document.querySelector('meta[name="description"]')?.setAttribute('content',
    'Play street football in Cameroon. Pick your team and pitch, train, face the AI or play with a friend in La Santé or Petit Goal.')
  const texts=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
  for(let node=texts.nextNode();node;node=texts.nextNode()){
    if(node.parentElement?.closest('script,style,#loader,svg'))continue
    const key=node.nodeValue!.trim()
    if(Object.hasOwn(labels,key))node.nodeValue=node.nodeValue!.replace(key,labels[key])
  }
  for(const attr of ['aria-label','title']){
    for(const el of document.querySelectorAll('['+attr+']')){
      const key=el.getAttribute(attr)!
      if(Object.hasOwn(labels,key))el.setAttribute(attr,labels[key])
    }
  }
}
