# Personnages de Petit Goal

Première série réalisée le 18 décembre 2026 sous Blender 5.3.1 pour un match à six. Les deux équipes sont mixtes. Les six modèles originaux ont les mêmes pivots et les mêmes proportions de jeu. Une coiffure, une taille de chignon ou une couleur de tenue ne doivent modifier ni les contacts avec le ballon ni les capacités sportives.

## Les six silhouettes

| Racine | Couleur du t-shirt | Personnage | Repères visuels |
| --- | --- | --- | --- |
| P0 | Turquoise profond | Garçon | Torsades courtes rabattues en arrière, bermuda kaki et baskets en toile écrue |
| P1 | Turquoise menthe | Fille | Foulard noué, chignon bouclé et short en jean foncé |
| P2 | Turquoise bleuté | Garçon | Mèches torsadées à pointes ambrées et poches latérales |
| P3 | Corail | Garçon | Boucles libres, manches retournées, denim et baskets crème |
| P4 | Framboise | Fille | Tresses attachées, perles, t-shirt noué et short ocre |
| P5 | Rouge orangé | Garçon | Coupe courte aux pointes éclaircies et short en jean délavé |

La première recherche explorait des tenues de club. À la demande du créateur, les personnages portent désormais des vêtements de tous les jours. Pour évoquer un match improvisé dans le quartier, les t-shirts ont des plis irréguliers, des ourlets de hauteurs différentes et des manches larges ou roulées. Les baskets ont des semelles marquées par la terre. Les nuances turquoise d’un côté, corail et framboise de l’autre, permettent de repérer ses partenaires sans blason, dossard ni numéro. Les visages sont dessinés en volume avec une tête agrandie pour rester expressifs sur un petit écran.

## Détails ajoutés lors de la passe en mouvement

La tête légèrement réduite laisse davantage de place aux épaules. Après essai, le créateur trouvait les épaules encore trop rondes. La dernière passe retire le volume sphérique qui doublait la manche. Le tissu s’amincit progressivement vers le torse. Un retour intérieur ferme l’emmanchure quand le bras monte. La couture suit le pli de chaque revers. Une comparaison des 72 nœuds des deux exports a confirmé que les pivots, les angles au repos et les échelles étaient identiques, y compris pour les bras et les mains utilisés lors des touches.

Les coudes, les mollets et la saillie des rotules sont modelés autour de leurs axes de rotation. De l’index à l’auriculaire, les doigts ont chacun une longueur, une courbure et un petit ongle. Les pouces s’opposent aux quatre autres doigts. Les baskets montrent les coutures latérales, les lacets noués, la languette arrière et les reliefs de la semelle.

## Vêtements et contrôle des coutures

La troisième passe corrige le défaut visible sur la bannière initiale quand la cuisse levée emportait le short au-dessus du t-shirt. La ceinture et le haut du short suivent le bassin. Chaque jambe du short pivote sous cette partie fixe. Le bas du t-shirt dessine une ligne continue à environ 1,02 m du sol au repos, au-dessus de la ceinture. L’arrière des jambes du short est échancré pour laisser passer le mollet quand le genou se plie. Les bras et les cuisses se terminent à l’intérieur des revers. Les parties cachées se recouvrent volontairement pour fermer les raccords.

Les cols contrastants sont ronds ou en V pour P2 et P5. La table `RIBBING` règle les teintes du col et du fil. Les revers bicolores, les surpiqûres, le petit nœud de P4, les cordons à embouts de P0, P2 et P4 ou le bouton des shorts en jean donnent des repères jusque dans les rendus de profil.

La fonction `check_fit` de [scripts/players.py](../scripts/players.py) compare les triangles des surfaces à chaque reconstruction. Elle vérifie les douze jambes dans 21 positions de hanche chacune, de −96° à +35° autour de X avec trois rotations autour de Z. Elle teste aussi les mollets de 0° à 140° et les avant-bras de −95° à 0° par pas de 5°, ainsi que la peau sous les panneaux extérieurs. La génération des deux planches et du duel rejoue ces contrôles sur les angles réellement utilisés. Une intersection détectée interrompt le script.

## Coiffures et matière

La première version des cheveux juxtaposait de grosses mèches. Les retours de jeu signalaient un aspect trop lisse. La dernière version dessine des mèches plus fines, irrégulières et distinctes pour chaque coupe dans `hairdo`.

- Pour P0, P2 et P4, `twist` suit une courbe de Catmull-Rom. Deux reliefs tournent autour du même axe pour dessiner le sillon d’une torsade. Des brins plus fins accrochent la lumière. La queue de cheval de P4 est asymétrique et laisse les épaules dégagées.
- Pour P1, P3 et P5, `puff` distribue de petites boucles sur une base irrégulière. La direction, le rayon, la hauteur, la teinte et la longueur de chaque boucle varient, avec une graine fixe pour pouvoir reproduire la coiffure. Les pointes de P5 tirent vers le cuivre.
- Dans le jeu, le relief vient des maillages et des variations de couleur par sommet. Les brins restent dans le même objet que leur coiffure. Le rendu de contrôle sous Cycles ajoute un grain fin sur les zones marquées par l’attribut `Fibre`. La bannière active aussi l’option `HERO` pour densifier les petits cheveux en contre-jour. Cet enrichissement du gros plan reste dans la scène Blender de l’accueil.

## Où intervenir

- [scripts/players.py](../scripts/players.py) construit les vêtements, les visages, les coiffures, les membres et la hiérarchie. La table `WARDROBE` indique pour chaque personnage la couleur des pièces et la longueur des coupes. Le générateur fixe les graines aléatoires des boucles et les couleurs.
- [art/players.blend](../art/players.blend) contient le casting éditable dans Blender, réparti dans six collections. Le mode solide utilise les couleurs de sommet.
- [public/models/players.glb](../public/models/players.glb) est l’export autonome destiné au moteur Web. Il ne requiert ni textures externes, ni greffon, ni Blender sur le poste du joueur.

Aucun modèle de personne réelle, logo de club, personnage de la référence vidéo, kit de mouvements externe ou police de caractères n’a servi à fabriquer ces maillages.

## Recréer les personnages

Depuis la racine du dépôt sur macOS, dans un terminal, pour les versions de Blender compatibles avec le script.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup -t 3 --python-exit-code 1 -P scripts/players.py
```

**Cette commande réécrit le fichier Blender et le GLB.** Sauvegarder dans une autre version les retouches manuelles à conserver avant de la relancer. Pour générer une planche de présentation et une seconde planche de course de profil, ajouter `-- /tmp/petit-goal-effectif.png /tmp/petit-goal-course.png` en fin de commande. La fonction `photo` règle chaque pose et le contact des semelles avec le sol uniquement dans ces planches de contrôle. Le rendu Cycles de contrôle intervient après l’enregistrement et laisse les lumières du studio hors du fichier du jeu. Le passage par le mode arrière-plan de Blender permet d’éviter toute modification d’une scène en cours de travail et ne nécessite aucune extension MCP.

Pour retoucher uniquement le modèle dans Blender, conserver les noms et les origines d’objet, les rotations locales nulles au repos et l’attribut de couleur actif `Pigment`. Pour reconstruire le GLB, privilégier le script. L’export utilise l’axe Y vers le haut, les couleurs de sommets actives et le rejet des faces arrière. Les contours utilisent des coques inversées, dans la même primitive que la peau et le tissu. Désactiver le rejet des faces arrière rendrait ces coques opaques. Pour le studio Blender, l’attribut `Ink` distingue les contours afin qu’ils ne masquent pas la lumière dans le rendu Cycles. Ce montage de studio est ajouté après l’export GLB. Les retouches Blender doivent être reportées dans le script si le projet doit rester reproductible.

Les 66 primitives partagent le matériau PBR `Pigments • Petit Goal` de rugosité 0,88 et de métallicité nulle. Pour un rendu en aplats, utiliser `COLOR_0` comme couleur de base et conserver le rejet des faces arrière. Le brun des contours correspond à `#321F30` en sRGB. Les attributs `Ink` et `Fibre` servent au studio Blender.

## Contrat avec le moteur

Les coordonnées sont en mètres. Les six racines sont alignées pour la présentation dans Blender. Le moteur les replace sur le terrain. Les pieds touchent le plan du sol à la pose initiale. Au repos et en comptant les cheveux, les modèles mesurent de 1,91 m à 2,11 m, chignon de P1 compris. Dans Blender, les personnages regardent vers -Y et la verticale est Z. Dans le GLB, ils regardent vers +Z et la verticale est Y. Leur gauche anatomique correspond à +X.

Pour P0, le même schéma se répète pour P1 à P5.

```text
P0
└── P0_Body
    ├── P0_Head   → P0_Hair
    ├── P0_ArmL   → P0_ForearmL
    ├── P0_ArmR   → P0_ForearmR
    ├── P0_ThighL → P0_ShinL
    └── P0_ThighR → P0_ShinR
```

Les cheveux ont un pivot indépendant sous la tête. La racine des cheveux reste solidaire du crâne, les mèches libres, les tresses et les boucles peuvent suivre les accélérations avec un léger retard. [Le rendu du jeu](../src/scene.ts) pilote cet effet par des rotations limitées, sans simulation brin par brin. Le bassin est à 0,91 m. Une rotation négative autour de X avance une cuisse ou un bras, une rotation positive replie le tibia. Les mains suivent les avant-bras et les chaussures suivent les tibias. Le modèle utilise des segments rigides articulés. Il ne contient ni clips d’animation ni simulation automatique du tissu. La pose est pilotée en temps réel par le jeu.

## Visage

Chaque objet `Pn_Head` porte directement trois cibles de déformation. Les poids initiaux valent zéro. Dans Blender, elles se trouvent dans les clés de forme du maillage. Dans le GLB, les noms figurent dans `extras.targetNames`.

| Indice | Cible | Effet entre 0 et 1 |
| --- | --- | --- |
| 0 | `Smile` | Les commissures remontent, la bouche s’ouvre sur les dents et les sourcils se relèvent. |
| 1 | `Blink` | Les yeux se ferment et les paupières dessinent une courbe fine. |
| 2 | `Focus` | Le regard descend vers la balle, les sourcils se resserrent et la bouche se ferme. |

Pour conserver une bouche cohérente, faire décroître le sourire avant d’accentuer la concentration. Le clignement peut se superposer aux deux. Les planches de présentation montrent les poses de joie et de concentration. Le contrôle du GLB le 18 décembre a confirmé des déplacements non nuls sur les 18 cibles. Selon le visage et l’expression, chaque cible déplace de 546 à 750 sommets.

## Contrôles et limites

L’export du 18 décembre représente 4 868 672 octets, 207 652 triangles, 72 nœuds, 66 primitives et un matériau mat commun. Le script vérifie les noms, les rotations neutres, le nombre de primitives, la présence de l’attribut `COLOR_0`, les trois cibles de chaque visage, leurs poids initiaux et la hauteur des six paires de semelles. Les onze primitives par personne limitent le nombre de soumissions au rendu, hors ombres et passes additionnelles. Le coût réel dépend de l’appareil et du moteur.

Lors de la reprise des épaules, le contrôle géométrique sous Blender a repris les calculs de la touche de [src/throw.ts](../src/throw.ts). Pour chaque personnage et chaque bras, il compare les triangles du bras et du torse sur 21 positions entre le début et la fin de l’armé, respiration neutre et épaule relevée de 4,5 cm. Les maillages se croisent aux 252 positions testées. Ce contrôle écarte une séparation complète des pièces dans ces poses. Il ne suffit pas à valider le rendu sous tous les angles.

Les rendus de contrôle de face, de dos, de profil et en foulée ont permis de corriger les mèches, les tempes, les coudes, les encolures et les raccords entre les t-shirts amples et les shorts. Les contrôles dans Blender ne remplacent pas les essais du jeu sur téléphone. Lors de la troisième passe, une vérification complémentaire de 2 400 positions de hanche, comprenant des échantillons du cycle de [course](../src/stride.ts), n’a relevé aucune intersection du short mobile avec le t-shirt. Ces contrôles portent sur des positions échantillonnées. Toute nouvelle animation doit être vérifiée aux angles extrêmes et pendant ses transitions. Les doigts sont sculptés dans une main décontractée et ne disposent pas d’articulations individuelles animables. Les prochaines améliorations possibles sont un pivot de cheville pour les frappes, un placement des pieds en fonction du sol et un niveau de détail simplifié pour les appareils les plus modestes.

## Duel classique de l’accueil

La bannière classique montre P1, à droite au premier plan, qui prend le dessus en conduisant la balle du pied droit. P3 surgit à gauche et tente de la lui disputer. La caméra basse met le ballon en évidence. Le script détermine les angles des coudes et des genoux par cinématique inverse à deux segments. Les deux bustes sont inclinés en pleine foulée, les regards convergent sur le ballon. Le script vérifie la proximité entre la chaussure droite de P1 et le ballon, puis entre le pied droit de P3 et le sol. Lors du dernier rendu, les distances minimales mesurées depuis les sommets étaient respectivement d’environ 5 mm et 1 mm. [art/duel.blend](../art/duel.blend) garde la scène montée avec leurs poses, le ballon, la caméra et les éclairages. [scripts/duel.py](../scripts/duel.py) importe les mêmes constructeurs de personnages que le jeu. Il fabrique le ballon à partir d’un icosaèdre et le recouvre de panneaux hexagonaux et pentagonaux. Le fond transparent permet d’intégrer cette image au menu. Elle ne remplace pas les joueurs animés sur le terrain.

Pour reconstruire cette scène et obtenir le rendu PNG de 1 320 × 1 104 pixels, exécuter depuis la racine du dépôt la commande suivante. Elle réécrit **art/duel.blend**. Il est aussi possible d’ouvrir ce fichier déjà prêt et de lancer le rendu dans Blender.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup -t 3 --python-exit-code 1 -P scripts/duel.py -- /tmp/petit-goal-duel.png
```

La version compressée et transparente se trouve dans [public/duel.webp](../public/duel.webp). La caméra, l’éclairage et les filaments supplémentaires des coiffures sont propres à cette illustration. Si les poses ou les couleurs changent, réencoder le fichier après le nouveau rendu avec `cwebp`.

```sh
cwebp -quiet -mt -q 94 -alpha_q 100 -m 6 /tmp/petit-goal-duel.png -o public/duel.webp
```
