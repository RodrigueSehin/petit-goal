# Banc de tournage des effets

Films et images de référence de tous les effets du jeu, avant puis après la refonte. L’audit qui s’appuie dessus est dans [docs/effets.md](../../effets.md).

## Plan réduit, décision assumée

Le conteneur de tournage rend en WebGL 2 logiciel (llvmpipe, 2 cœurs, pas de GPU) : 0,35 s par image en 960 × 540, davantage en 1920 × 1080. Filmer chaque moment dans les dix stades, deux heures, deux vues et trois formats demanderait plus de 11 000 prises. Le plan retenu filme tout une fois, puis resserre.

| Palier | Contenu | Prises |
| --- | --- | ---: |
| A | Les 93 moments du catalogue, 960 × 540, vue de dessus. Stades `douala, kribi, tokyo, london, rio, biyem` par rotation sur l’indice du moment, nuit quand `(i + ⌊i/6⌋)` est impair : les douze couples stade-heure apparaissent tous les douze moments. Quelques moments imposent leur stade (poussière à Douala, sortie à Kribi, craie à Biyem-Assi). | 93 |
| B | Douze moments clés : `thunder, switch, turn, magnet, vesuvio, frappe-puissante, poteau, arret, but-ordinaire, but-combo-equipe, penalty-marque, penalty-arrete`. Vue trois quarts en 960 × 540, puis 390 × 844 tactile en vue de dessus, dans `paris, buenos, dschang, naples`, une prise sur deux de nuit. Petit combo et geste technique sont écartés : presque aucun effet à juger. | 24 |
| C | `thunder, but-combo-equipe, arret, penalty-marque` en 1920 × 1080 à Naples, de jour et de nuit. | 8 |
| stades | Image fixe de l’éclatement de but dans les dix stades, de jour et de nuit. | 20 images |

30 images et 60 pas de jeu par seconde, films muets en WebM VP9, deux passes, qualité 36 plafonnée à 300 Ko par prise (900 Ko en 1920 × 1080). L’émulation tactile garde un rapport de pixels de 1 et annonce 8 cœurs, pour ne pas filmer le mode allégé `lightKit`.

## Refaire les clips

Depuis la racine, avec `CHROME_PATH`, Node 22 et FFmpeg. « avant » se filme toujours depuis une copie propre de la 0.9.0, « apres » depuis le dépôt.

```sh
git worktree add ../pg-avant c0f33eb          # une fois ; node_modules est lié par le banc
node scripts/filme-effets.mjs --tag avant --palier A --couverture
node scripts/filme-effets.mjs --tag avant --palier B,C,stades --couverture
node scripts/filme-effets.mjs --tag apres --palier tout --couverture
node scripts/filme-effets.mjs --cote-a-cote --palier A,B,C
```

- `--root dossier` filme une autre copie du code. Par défaut `../pg-avant` pour `avant`, le dépôt pour `apres`.
- `--lot speciales,buts` limite aux familles, `--seul thunder,poteau` aux moments. Une prise déjà présente est sautée, sauf `--force` : un lot interrompu reprend où il s’est arrêté. Un moment en échec est écrit dans `<tag>/journal.txt` et le lot continue.
- `--liste` affiche le catalogue et le nombre de prises par palier.
- Mesuré : 93 s pour une prise de 4,2 s (126 images) en 960 × 540 avec la mesure de couverture, encodage compris. Le palier A demande donc environ 2 h 30, à découper par familles. Les durées en 390 × 844 et en 1920 × 1080 n’ont pas été mesurées : prévoir trois à quatre fois plus en 1920 × 1080.

## Itérer vite sur un effet

```sh
# Images fixes sans film, en 20 s environ : instants en secondes, ou événement + décalage.
node scripts/filme-effets.mjs --tag apres --seul thunder --images 0.85,boost+0.07,boost+0.3 --vers /tmp/vues
node scripts/filme-effets.mjs --tag apres --seul but-ordinaire --images goal+0.3,goal+0.75 --couverture
# Un seul clip, dans un autre stade.
node scripts/filme-effets.mjs --tag apres --seul vesuvio --stade paris --force
# Vue trois quarts ou téléphone : prendre la prise du palier B.
node scripts/filme-effets.mjs --tag apres --palier B --seul thunder --images boost+0.1
# Chronologie des événements sans aucune image, 8 s par essai.
node scripts/filme-effets.mjs --tag apres --essai --seul poteau
node scripts/filme-effets.mjs --tag apres --essai --seul penalty-arrete --graines 1-16
node scripts/filme-effets.mjs --tag apres --essai --seul touche --sonde 'm.restartKind+" "+m.throwAim'
```

`--images` écrit des PNG dans `--vers` (par défaut le dossier temporaire du système, `pg-effets-images/<tag>`), nommés `moment_palier_dossier_instant.png`. Les événements reconnus sont ceux de `m.events` : `kick, pass, boost, rush, combo, trick, tackle, dodge, save, post, goal, out, end, penalty, miss`. Avec `--couverture`, chaque image prise en cours de jeu affiche aussi la part du ballon et du porteur couverte par les effets.

## Sorties

- `<tag>/<palier>/<dossier>/<nom>.webm` et `.json` : stade, heure, vue, format, graine, événements vus avec leur image, événements attendus, couverture, statistiques `vfx` quand le nouveau système est présent.
- `<tag>/planches/<nom>.webp` : préparation, impact, vol, arrivée, pour les spéciales, les combos d’équipe, les buts et les penalties du palier A.
- `<tag>/stades/<stade>-jour|nuit.webp`, `<tag>/couverture.json`, `<tag>/couverture/…webp` (pire instant avec puis sans effets, agrandi trois fois, quand le ballon est couvert à plus de 20 %), `<tag>/journal.txt`.
- `cote-a-cote/<palier>/<dossier>/<nom>.webm` : avant au-dessus, après en dessous. Côte à côte en portrait.

## Déterminisme

- Le pilote arrête la boucle du moteur et avance lui-même `app.update(1/60)`, deux pas par image filmée, puis `app.render()`. Seul le dernier pas d’une image garde ses lignes 3D.
- Avant chaque pas, le pilote invalide la matrice de vue de la caméra, comme le fait un rendu (`onAppPrerender`). Sans cela `worldToScreen` garderait la caméra du dernier rendu et tout le calque 2D glisserait par rapport à la scène dès que la caméra bouge.
- `Math.random` est remplacé avant le chargement par un générateur à graine (`graine` de la prise, 1 par défaut). `performance.now`, `Date.now`, `setTimeout`, `setInterval` et `requestAnimationFrame` suivent une horloge que le pilote avance. Les animations CSS sont mises en pause et calées sur ce temps.
- Chaque prise recharge la page. Le stockage local est vidé, la lumière vient de `pg.light`, les trois rappels de première partie sont désactivés.
- La variante de célébration est imposée par moment (option `preview` de `scene.frame`), pour que « avant » et « après » montrent la même danse quel que soit l’usage du hasard par les effets.

## Mesure de couverture

Une image filmée sur trois, tant que `m.phase==='play'` : découpe PNG autour du ballon et du porteur, puis même découpe du même instant sans effets. La simulation n’avance pas. Sont masqués `#effects`, `#goalFlash`, `#teamAction`, `#rush`, les lignes 3D de `rays.ts` (vidées par le moteur après chaque rendu) et le nouveau système (`instance.visible(false)` de `src/vfx/index.ts`). La mesure donne la part des pixels dont une composante RVB change de plus de 40, dans le disque écran du ballon et dans la boîte tête-pieds du porteur.

Limite : le calque `#effects` porte aussi des repères de jeu (anneau du receveur, visée de touche, craie, repères de penalty, bulle du public, numéros d’épaule en portrait). Ils comptent comme des effets.

## Catalogue et ajout d’un moment

[scripts/effets/moments.mjs](../../../scripts/effets/moments.mjs) exporte `moments`, `moment(nom)` et `plan(palier)`. Un moment est un objet `{nom, famille, duree, prelude?, params, scene, attendu, stade?, nuit?, planche?, parStade?, note?}`.

- `scene(b,p)` s’exécute dans la page. Elle est sérialisée : elle ne doit rien capturer du fichier. Elle construit le match, impose les entrées et finit par `b.ouvre(m)`.
- `prelude` est un temps joué sans image avant le film. Les instants de `b.script` et `b.a` sont comptés depuis le début du film et peuvent être négatifs.
- `attendu` liste les événements qui doivent survenir pendant le film. S’il en manque, la prise est gardée et marquée `INCOMPLET`.
- `parStade` remplace des paramètres dans un stade donné, pour une graine par exemple.

L’atelier `b` ([scripts/effets/atelier.mjs](../../../scripts/effets/atelier.mjs)) :

| Appel | Rôle |
| --- | --- |
| `b.match({clubs,regle,graine,difficulte})` | Choisit les deux clubs et crée le match dans le stade de la prise. |
| `b.cour(m,id,x,z,tenu)` | Situation d’atelier du jeu (`placeForTraining`) : ballon au joueur vert `id`, chrono arrêté. |
| `b.place(m,id,x,z,autre)`, `b.fige(m,…ids)`, `b.donne(m,id)` | Place un joueur, l’immobilise, lui donne le ballon. |
| `b.script([{de,a,e}])` | Entrées de manette imposées entre deux instants. Sans `a`, une seule impulsion. |
| `b.a(t,m=>…)` | Action directe sur le match à l’instant `t` (`m.launch`, `m.pass`…). Ses événements sont rendus au jeu. |
| `b.portance(d,vitesse,y0,y1)` | Vitesse verticale pour arriver à la hauteur `y1` après `d` mètres. |
| `b.celebration=k`, `b.penalty={shot}` | Variante de célébration imposée, commande de penalty imposée. |
| `b.banc` | Accès du greffon : `scene, controls, power, audio, desk, film, ends, Match, setSquads, jeu, etat, vue(v), entrainer(i), ouvrir(m,o)`. |

Pour ajouter un moment : écrire ou réutiliser une scène, ajouter l’entrée dans `moments`, régler avec `--essai`, vérifier une image avec `--images`, puis filmer avec `--seul`.

Le greffon Vite s’accroche à trois repères du code filmé : `preserveDrawingBuffer:false` et `return {app,frame,` dans `src/scene.ts`, `duo.afterLoad()` dans `src/main.ts`. S’ils changent, le banc s’arrête avec le nom du repère manquant.
