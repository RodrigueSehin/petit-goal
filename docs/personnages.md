# Personnages de Petit Goal

## Génération en 0.6.0

Les [onze équipes](equipes.md) occupent huit emplacements animés. Le modèle jouable a des os communs pour les membres, les poignets, les pieds et les vêtements. La tête et les cheveux conservent un nom de nœud propre à chacun des huit emplacements pour le pilotage des expressions. La coque pondérée est assemblée depuis les pièces source, sans transfert automatique de proximité Blender. [Visages et coupes](visages-cheveux.md) décrit la personnalisation.

Après `npm ci`, avec Node 22.22 disponible dans le PATH de Blender, lancer depuis la racine du projet les commandes suivantes.

```sh
blender -b --factory-startup -t 3 --python-exit-code 1 -P scripts/players.py
blender -b --factory-startup -t 3 --python-exit-code 1 -P scripts/neighborhood.py
```

La première commande reconstruit le modèle source, les cinq clips, le GLB compressé de jeu et `art/motion.blend`. Le test dans un répertoire vide a reproduit à l’octet près les trois GLB des joueurs. Blender a signalé un échec d’écriture de la vignette dans son cache et a bien sauvegardé les deux projets. Pour le décor déjà exporté, `node scripts/compress-town.mjs` suffit.

## Notes antérieures et détails de construction

Les huit modèles originaux ont été créés le 18 décembre 2026 sous Blender 5.3.1. Les deux équipes mixtes partagent les mêmes pivots et les mêmes proportions de jeu. Une coiffure, une taille de chignon ou une couleur de tenue ne doivent modifier ni les contacts avec le ballon ni les capacités sportives.

## Effectifs selon le terrain

Pour les grands buts, chaque équipe aligne **trois joueurs de champ et un gardien**. Les petits buts conservent le trois contre trois. [La simulation](../src/match.ts) attribue les rôles et les équipes. Les deux renforts s’ajoutent à la fin du fichier pour préserver les identifiants de la première série.

| Terrain | Verts sur le terrain | Gardien vert | Rouges sur le terrain | Gardien rouge |
| --- | --- | --- | --- | --- |
| Grands buts, jeu courant | LN, Aïcha, Nono | Yvan | Loïc, Mélissa, Grâce | Brice |
| Petits buts | LN, Aïcha, Yvan | Aucun | Loïc, Mélissa, Brice | Aucun |

Dans les planches Blender, la liste `PHOTO_ORDER` rassemble les quatre Verts puis les quatre Rouges. L’ordre de présentation diffère de celui des racines `P0` à `P7`. Pour déterminer l’équipe d’un personnage dans le moteur, utiliser `side(id)` de [src/match.ts](../src/match.ts). Pendant les pénaltys, le duel possède sa propre attribution de gardien.

## Les huit silhouettes

| Racine | Nom | T-shirt | Repères visuels |
| --- | --- | --- | --- |
| P0 | LN | Turquoise profond | Mèches relevées sur le côté, sourcil entaillé, bermuda kaki et baskets en toile écrue |
| P1 | Aïcha | Turquoise menthe | Foulard jaune noué, chignon bouclé et short en jean foncé |
| P2 | Yvan | Turquoise bleuté | Frange à pointes ambrées, taches de rousseur et poches latérales |
| P3 | Loïc | Corail | Boucles libres, sourcils froncés, manches retournées, denim et baskets crème |
| P4 | Mélissa | Framboise | Tresses attachées, perles dorées, t-shirt noué et short ocre |
| P5 | Brice | Rouge orangé | Boucles de cuivre et short en jean délavé |
| P6 | Nono | Turquoise émeraude | Crête de torsades à pointes turquoise, tempes rasées, bermuda à poches et baskets écrues à lacets verts |
| P7 | Grâce | Rouge coquelicot | Deux chignons bouclés, attaches jaunes, fines tresses, boucles d’oreille dorées et baskets écrues à lacets rouges |

La première recherche explorait des tenues de club. Pour évoquer un match improvisé dans le quartier, les huit personnages portent désormais des vêtements de tous les jours. Les t-shirts ont des plis irréguliers, des ourlets de hauteurs différentes et des manches larges ou roulées. La terre marque les semelles. Les nuances turquoise d’un côté, corail et framboise de l’autre, permettent de repérer ses partenaires sans blason, dossard ni numéro.

## Deux renforts pour les grands buts

Nono et Grâce réutilisent le corps articulé des six premiers personnages. Leurs palettes figurent dans `WARDROBE` et `RIBBING` de [scripts/players.py](../scripts/players.py). Nono porte un t-shirt `#0AA99D` à col canard et fil ivoire. Sa crête comporte dix-huit torsades réparties du front à la nuque. Grâce porte un t-shirt `#EF394A` à col bordeaux et fil doré. Deux petits volumes de trente-sept boucles chacun composent ses chignons. Leurs couleurs et les gestes de leurs mains restent intégrés aux primitives existantes.

Le modèle destiné au jeu a été comparé avec le dernier export à six. Les 72 nœuds de P0 à P5 conservent leurs transformations, leur hiérarchie et leurs maillages. Les empreintes SHA-256 des données de positions, de normales, de couleurs, d’indices et de déformations sont identiques. Les deux nouvelles racines complètent la rangée de la scène Blender sans déplacer les six premières.

## Direction artistique de la version 0.4

Le créateur souhaite reconnaître en match les personnages de [l’illustration du duel](../art/duel-anime.png) et des [portraits SVG](../src/portraits.ts). Le premier personnage porte désormais le nom LN dans [la sélection de l’équipe](../src/roster.ts). Les modèles gardent leur silhouette sportive et leur tête légèrement agrandie, avec des mâchoires plus anguleuses, des traits violets, des reflets ambrés et une expression propre à chaque visage.

Les traits suivent les volumes. La fonction `brush` place des bandes effilées sur les plis du coton, y compris au dos des t-shirts, sur les manches et les deux jambes du short. Les ombres longues partent de la couture et s’amincissent vers le milieu du vêtement. La fonction `surface` de `head` suit les sections du visage pour déposer les touches de lumière sur les pommettes, les hachures, les sourcils et les paupières. Les détails restent dans la primitive de la pièce qu’ils décorent.

## Finitions de la version 0.5

Les gros plans de profil ont révélé un défaut à la nuque. La peau traversait la base de plusieurs coiffures. Une section supplémentaire de cuir chevelu suit maintenant le crâne jusqu’à l’arrière des oreilles. La crête de LN comporte un rang intermédiaire, le bandeau d’Aïcha couvre sa ligne de cheveux et le ruban de Mélissa reste attaché aux racines. Le contour de la mâchoire remonte sous l’oreille. Son bord, plus chaud, reste visible de côté.

Les revers ont été raccourcis et découpés en biais pour laisser remonter l’avant-bras au sprint. Les plis de tension et la couture de l’épaule suivent le tissu pendant le balancement du bras. Le coude s’amincit sous le biceps. Les profils du coude et du genou se recouvrent autour du pivot afin de maintenir une silhouette arrondie. Sur la jambe, trois touches de couleur indiquent la rotule, le tendon et l’arête du tibia. Le haut des chaussettes longues suit davantage la cheville pour éviter de toucher le short en grande flexion.

Les planches de présentation, de course et de visages utilisent les mêmes modèles que le match. Les gros plans des mains et des profils ont aussi été examinés pour cette passe. Le jeu peut placer un personnage en gros plan dans la galerie sans charger un second maillage.

## Détails ajoutés lors de la passe en mouvement

La tête légèrement réduite laisse davantage de place aux épaules. Après essai, le créateur trouvait les épaules encore trop rondes. La seconde passe retire le volume sphérique qui doublait la manche. Le tissu s’amincit progressivement vers le torse. Un retour intérieur ferme l’emmanchure quand le bras monte. La couture suit le pli de chaque revers. Une comparaison des 72 nœuds des deux exports a confirmé que les pivots, les angles au repos et les échelles étaient identiques, y compris pour les bras et les mains utilisés lors des touches.

Les coudes, les mollets et la saillie des rotules sont modelés autour de leurs axes de rotation. De l’index à l’auriculaire, les doigts ont chacun une longueur, une courbure et un petit ongle. Les pouces s’opposent aux quatre autres doigts. Les baskets montrent les coutures latérales, les lacets noués, la languette arrière et les reliefs de la semelle.

## Vêtements et contrôle des coutures

La troisième passe corrige le défaut visible sur la bannière initiale quand la cuisse levée emportait le short au-dessus du t-shirt. La ceinture et le haut du short suivent le bassin. Chaque jambe du short pivote sous cette partie fixe. Le bas du t-shirt dessine une ligne continue à environ 1,02 m du sol au repos, au-dessus de la ceinture. L’arrière des jambes du short est échancré pour laisser passer le mollet quand le genou se plie. Les bras et les cuisses se terminent à l’intérieur des revers. Les parties cachées se recouvrent volontairement pour fermer les raccords.

Les cols contrastants sont ronds ou en V pour P2 et P5. La table `RIBBING` règle les teintes du col et du fil. Les revers bicolores, les surpiqûres, le petit nœud de P4, les cordons à embouts de P0, P2, P4 et P6 ou le bouton des shorts en jean donnent des repères jusque dans les rendus de profil.

La fonction `check_fit` de [scripts/players.py](../scripts/players.py) compare les triangles des surfaces à chaque reconstruction. Elle vérifie les seize jambes dans 21 positions de hanche chacune, de −96° à +35° autour de X avec trois rotations autour de Z. Elle vérifie la peau sous les panneaux extérieurs, les genoux de 0° à 145° et les coudes de −115° à 0° par pas de 5°. Deux contrôles supplémentaires atteignent respectivement 148° et −118° autour de X, sans torsion latérale. La génération des deux planches et du duel rejoue ces contrôles sur les angles réellement utilisés. Une intersection détectée interrompt le script.

## Coiffures et matière

Les premiers essais superposaient de grosses mèches lisses. La version 0.3 avait développé la texture des boucles. La 0.4 simplifie leurs volumes et accentue les courbes au premier plan pour conserver une silhouette lisible à distance.

- Pour LN et Yvan, `lock` construit des mèches larges en suivant une courbe dont le profil se resserre à la pointe. Des traits effilés marquent le sens du cheveu. La crête de LN part vers la gauche. La frange d’Yvan redescend par-dessus le front.
- Pour Aïcha, Loïc et Brice, `puff` répartit des spirales en relief sur une base irrégulière. Une ligne sombre souligne le cœur de chaque boucle. Un éclat plus chaud marque son bord. Le nombre, l’inclinaison, la couleur et le volume des boucles dépendent du personnage. Une graine fixe rend les essais reproductibles.
- Pour Mélissa, `twist` fait tourner deux reliefs autour d’une courbe. Le ruban reste solidaire du crâne. Les tresses, les perles et la queue de cheval suivent le pivot `Hair`. Chez Aïcha, le bandeau reste fixe, les pans du nœud accompagnent les déplacements du chignon.

## Où intervenir

- [scripts/players.py](../scripts/players.py) construit les vêtements, les visages, les coiffures, les membres et la hiérarchie. La table `WARDROBE` indique pour chaque personnage la couleur des pièces et la longueur des coupes. Le générateur fixe les graines aléatoires des boucles et les couleurs.
- [art/players.blend](../art/players.blend) contient le casting éditable dans Blender, réparti dans huit collections. Le mode solide utilise les couleurs de sommet.
- [public/models/players.glb](../public/models/players.glb) est l’export autonome destiné au moteur Web. Il ne requiert ni textures externes, ni greffon, ni Blender sur le poste du joueur.

Aucun modèle de personne réelle, logo de club, personnage de la référence vidéo, kit de mouvements externe ou police de caractères n’a servi à fabriquer ces maillages.

## Recréer les personnages

Depuis la racine du dépôt sur macOS, dans un terminal, pour les versions de Blender compatibles avec le script.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup -t 3 --python-exit-code 1 -P scripts/players.py
```

**Cette commande réécrit le fichier Blender et le GLB.** Sauvegarder dans une autre version les retouches manuelles à conserver avant de la relancer. Pour générer la présentation de l’équipe, la course de profil et le gros plan des huit visages, ajouter `-- /tmp/petit-goal-effectif.png /tmp/petit-goal-course.png /tmp/petit-goal-visages.png` en fin de commande. La fonction `photo` règle chaque pose et le contact des semelles avec le sol uniquement dans ces planches de contrôle. Le rendu Cycles de contrôle intervient après l’enregistrement et laisse les lumières du studio hors du fichier du jeu. Le passage par le mode arrière-plan de Blender permet d’éviter toute modification d’une scène en cours de travail et ne nécessite aucune extension MCP.

Pour retoucher uniquement le modèle dans Blender, conserver les noms et les origines d’objet, les rotations locales nulles au repos et l’attribut de couleur actif `Pigment`. Pour reconstruire le GLB, privilégier le script. L’export utilise l’axe Y vers le haut, les couleurs de sommets actives et le rejet des faces arrière. Les contours utilisent des coques inversées, dans la même primitive que la peau et le tissu. Désactiver le rejet des faces arrière rendrait ces coques opaques. Pour le studio Blender, l’attribut `Ink` distingue les contours afin qu’ils ne masquent pas la lumière dans le rendu Cycles. Ce montage de studio est ajouté après l’export GLB. Les retouches Blender doivent être reportées dans le script si le projet doit rester reproductible.

Les 88 primitives partagent le matériau PBR `Pigments • Petit Goal` de rugosité 0,88 et de métallicité nulle. Pour un rendu en aplats, utiliser `COLOR_0` comme couleur de base et conserver le rejet des faces arrière. Le brun des contours correspond à `#321F30` en sRGB. Les attributs `Ink` et `Fibre` servent au studio Blender. La fonction `studio_shader` crée après export une rampe de quatre valeurs calculées d’après la normale et une direction d’éclairage fixe. Les planches Cycles rendent ainsi les aplats de manière reproductible. L’éclairage du terrain et les contours du jeu suivent [le shader de PlayCanvas](../src/ink.ts). Les couleurs et l’épaisseur du trait peuvent donc varier entre la planche de contrôle et le match.

## Contrat avec le moteur

Les coordonnées sont en mètres. Les huit racines sont alignées pour la présentation dans Blender. Le moteur les replace sur le terrain. Les pieds touchent le plan du sol à la pose initiale. Au repos et en comptant les cheveux, les modèles mesurent de 1,92 m à 2,14 m, chignon de P1 compris. Dans Blender, les personnages regardent vers -Y et la verticale est Z. Dans le GLB, ils regardent vers +Z et la verticale est Y. Leur gauche anatomique correspond à +X.

La hiérarchie de P0 se répète pour P1 à P7.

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

## Animation des mains

Les seize objets `Pn_ForearmL` et `Pn_ForearmR` portent chacun une cible de déformation `Grip` à l’indice 0. Le poids initial vaut zéro. Dans [src/scene.ts](../src/scene.ts), la main gauche et la main droite reçoivent leur poids séparément. Les valeurs suivantes servent de repères pour les animateurs.

| Poids de `Grip` | Pose |
| --- | --- |
| 0 | Main ouverte sur le ballon, prise du gardien ou remise en touche |
| 0,15 à 0,30 | Doigts détendus à l’arrêt |
| 0,35 à 0,65 | Main semi-fermée pendant la course |
| 1 | Poing fermé pour une célébration |

Dans [scripts/players.py](../scripts/players.py), `forearm` construit d’un seul tenant l’avant-bras, le poignet et la paume. La fonction `hand` parcourt les mêmes sections de doigts à l’ouverture et à la fermeture. Le pouce passe devant l’index, les extrémités des quatre autres doigts reviennent vers la paume. Les ongles et les plis suivent les phalanges. Le poignet et le centre de la paume restent fixes dans les deux poses.

Le point de prise de [src/throw.ts](../src/throw.ts) reste à ±0,045 m en X, −0,271 m en Y et +0,097 m en Z par rapport au coude dans le GLB. Pendant une prise, remettre `Grip` à zéro avant de placer les deux avant-bras. Chaque main s’anime comme un ensemble. Les doigts ne disposent pas de commandes indépendantes.

## Visage

Chaque objet `Pn_Head` porte directement trois cibles de déformation. Les poids initiaux valent zéro. Dans Blender, elles se trouvent dans les clés de forme du maillage. Dans le GLB, les noms figurent dans `extras.targetNames`.

| Indice | Cible | Effet entre 0 et 1 |
| --- | --- | --- |
| 0 | `Smile` | Les commissures remontent, la bouche s’ouvre sur les dents et les sourcils se relèvent. |
| 1 | `Blink` | Les yeux se ferment et les paupières dessinent une courbe fine. |
| 2 | `Focus` | Les yeux et les sourcils s’inclinent vers le ballon. La bouche se resserre ou esquisse un sourire en coin. |

La fonction `eye` dessine une ouverture en amande. L’iris et la pupille sont découpés selon les deux bords de l’œil. Les deux reflets suivent les déformations. Lors d’un clignement, les couches colorées se rabattent derrière le trait des cils. La fonction `lips` règle l’ouverture de la bouche, l’arc des dents et la langue pour chaque humeur.

Pour conserver une bouche cohérente, faire décroître le sourire avant d’accentuer la concentration. Le clignement peut se superposer aux deux. Les planches de présentation montrent les poses de joie et de concentration. Le contrôle du GLB le 18 décembre a confirmé des déplacements non nuls sur les 24 cibles du visage. Selon le visage et l’expression, chaque cible déplace de 480 à 672 sommets.

## Contrôles et limites

L’export du 18 décembre représente 7 975 164 octets, 296 137 triangles, 96 nœuds, 88 primitives et un matériau mat commun. Le script vérifie les noms, les rotations neutres, le nombre de primitives, la présence de l’attribut `COLOR_0`, les trois cibles de chaque visage, la cible de chaque main, leurs poids initiaux et la hauteur des huit paires de semelles. Les onze primitives par personne limitent le nombre de soumissions au rendu, hors ombres et passes additionnelles. Les deux renforts ajoutent 1 962 796 octets et 75 030 triangles au GLB commun. Dans un match à six, masquer les deux racines supplémentaires évite de les dessiner, mais le fichier complet est toujours chargé. Le coût réel dépend de l’appareil et du moteur.

La version 0.5 garde les 72 transformations locales au repos. La comparaison des positions des sommets situés sous 8,8 cm au repos retrouve les mêmes douze semelles. Les maillages du haut des jambes, des bras et des mains ont changé.

Le GLB contient 40 cibles animées, dont 24 pour les visages et 16 pour les mains. L’export inclut les variations de normales pour que l’éclairage suive la flexion des doigts. Blender active le stockage épars glTF lorsqu’il réduit la taille des données. L’exporteur relit les valeurs, les indices et les poids initiaux. Chaque cible déplace plus de 150 sommets. Les 80 canaux de positions et de normales ont aussi été décodés avec `GltfAccessor` de PlayCanvas.

Un contrôle complémentaire a rejoué des rotations produites par [src/stride.ts](../src/stride.ts) pendant des accélérations et des virages, avec et sans ballon. Sur 80 instants par personnage, les huit modèles, les deux côtés et trois paires de surfaces ont fourni 3 840 comparaisons de triangles. Aucune traversée détectée entre le short mobile et le t-shirt, le mollet et le revers du short, ou l’avant-bras et la manche. La même vérification a été répétée sur les cinq [célébrations](../src/celebration.ts) à raison de seize instants par variante et par buteur. Ces 3 840 comparaisons supplémentaires n’ont pas non plus montré de traversée. Ces deux contrôles échantillonnés ont été effectués pendant la révision. Les contrôles intégrés à chaque reconstruction sont ceux de `check_fit`.

Pour contrôler les appuis et les prises de balle depuis les données du GLB dans le projet, exécuter les tests avec Node 22.22.2.

```sh
node --experimental-strip-types --test tests/stride.test.mjs tests/pose.test.mjs
```

Lors de la reprise des épaules, le contrôle géométrique sous Blender a repris les calculs de la touche de [src/throw.ts](../src/throw.ts). Pour chaque personnage et chaque bras, il compare les triangles du bras et du torse sur 21 positions entre le début et la fin de l’armé, respiration neutre et épaule relevée de 4,5 cm. Les maillages se croisent aux 252 positions testées. Ce contrôle écarte une séparation complète des pièces dans ces poses. Il ne suffit pas à valider le rendu sous tous les angles.

Les rendus de contrôle de face, de dos, de profil et en foulée ont permis de corriger les mèches, les tempes, les coudes, les encolures et les raccords entre les t-shirts amples et les shorts. Les contrôles dans Blender ne remplacent pas les essais du jeu sur téléphone. Lors des versions 0.3 et 0.4, une vérification complémentaire de 2 400 positions de hanche, comprenant des échantillons du cycle de [course](../src/stride.ts), n’a relevé aucune intersection du short mobile avec le t-shirt. Ces contrôles portent sur des positions échantillonnées. Toute nouvelle animation doit être vérifiée aux angles extrêmes et pendant ses transitions. Les prochaines améliorations possibles sont un pivot de cheville pour les frappes, un placement des pieds en fonction du sol et un niveau de détail simplifié pour les appareils les plus modestes.

## Illustration de l’accueil et archives

L’accueil de la 0.4 utilisait [le duel illustré](../public/duel-anime.webp), avec [sa source PNG](../art/duel-anime.png). Les personnages du match restent des modèles animés en 3D.

La première composition du duel en 3D est archivée dans [art/duel.blend](../art/duel.blend). Aïcha y conduit la balle du pied droit tandis que Loïc la rattrape sur la gauche. [Le script du duel](../scripts/duel.py) utilise les constructeurs de personnages en vigueur au moment de l’exécution. Le relancer avec la 0.5 produirait une nouvelle variante et remplacerait la scène archivée. La version conservée dans Blender permet de revoir la composition antérieure sans reconstruction.
