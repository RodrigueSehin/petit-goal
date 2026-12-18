# Personnages de Petit Goal

Première série réalisée le 18 décembre 2026 sous Blender 5.3.1 pour un match à six. Les deux équipes sont mixtes. Les six modèles originaux ont les mêmes pivots et les mêmes proportions de jeu. Une coiffure, une taille de chignon ou une couleur de tenue ne doivent modifier ni les contacts avec le ballon ni les capacités sportives.

## Les six silhouettes

| Racine | Couleur du t-shirt | Personnage | Repères visuels |
| --- | --- | --- | --- |
| P0 | Turquoise profond | Garçon | Mèches relevées, bermuda kaki et baskets en toile écrue |
| P1 | Turquoise menthe | Fille | Foulard noué, chignon bouclé et short en jean foncé |
| P2 | Turquoise bleuté | Garçon | Mèches torsadées à pointes ambrées et poches latérales |
| P3 | Corail | Garçon | Boucles libres, manches retournées, denim et baskets crème |
| P4 | Framboise | Fille | Tresses attachées, perles, t-shirt noué et short ocre |
| P5 | Rouge orangé | Garçon | Coupe courte aux pointes éclaircies et short en jean délavé |

La première recherche explorait des tenues de club. À la demande du créateur, les personnages portent désormais des vêtements de tous les jours. Pour évoquer un match improvisé dans le quartier, les t-shirts ont des plis irréguliers, des ourlets de hauteurs différentes et des manches larges ou roulées. Les baskets ont des semelles marquées par la terre. Les nuances turquoise d’un côté, corail et framboise de l’autre, permettent de repérer ses partenaires sans blason, dossard ni numéro. Les visages sont dessinés en volume avec une tête agrandie pour rester expressifs sur un petit écran.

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

**Cette commande réécrit le fichier Blender et le GLB.** Sauvegarder dans une autre version les retouches manuelles à conserver avant de la relancer. Pour obtenir en plus un aperçu de face, ajouter `-- /tmp/petit-goal-effectif.png` en fin de commande. Le rendu Cycles de contrôle intervient après l’enregistrement et laisse les lumières du studio hors du fichier du jeu. Le passage par le mode arrière-plan de Blender permet d’éviter toute modification d’une scène en cours de travail et ne nécessite aucune extension MCP.

Pour retoucher uniquement le modèle dans Blender, conserver les noms et les origines d’objet, les rotations locales nulles au repos et l’attribut de couleur actif `Pigment`. Pour reconstruire le GLB, privilégier le script. L’export utilise l’axe Y vers le haut, les couleurs de sommets actives et le rejet des faces arrière. Les contours utilisent des coques inversées, dans la même primitive que la peau et le tissu. Désactiver le rejet des faces arrière rendrait ces coques opaques. Pour le studio Blender, l’attribut `Ink` distingue les contours afin qu’ils ne masquent pas la lumière dans le rendu Cycles. Ce montage de studio est ajouté après l’export GLB. Les retouches Blender doivent être reportées dans le script si le projet doit rester reproductible.

## Contrat avec le moteur

Les coordonnées sont en mètres. Les six racines sont alignées pour la présentation dans Blender. Le moteur les replace sur le terrain. Les pieds touchent le plan du sol à la pose initiale. La hauteur visuelle avoisine 1,95 m et varie légèrement avec les cheveux. Dans Blender, les personnages regardent vers -Y et la verticale est Z. Dans le GLB, ils regardent vers +Z et la verticale est Y. Leur gauche anatomique correspond à +X.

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

## Contrôles et limites

L’export du 18 décembre représente 2 121 768 octets, 100 410 triangles, 72 nœuds, 66 primitives et un matériau mat commun. Le script vérifie les noms, les rotations neutres, le nombre de primitives, la présence de l’attribut `COLOR_0` et la hauteur des six paires de semelles. Les onze primitives par personne limitent le nombre de soumissions au rendu, hors ombres et passes additionnelles. Le coût réel dépend de l’appareil et du moteur.

Les rendus de contrôle de face, de dos, de profil et en foulée ont permis de corriger les mèches, les tempes, les coudes, les encolures et les raccords entre les t-shirts amples et les shorts. Les contrôles dans Blender ne remplacent pas les essais du jeu sur téléphone. En gros plan, les articulations rigides peuvent montrer de légères intersections. Les prochaines améliorations possibles sont un pivot de cheville pour les frappes, un placement des pieds en fonction du sol, des expressions animées et un niveau de détail simplifié pour les appareils les plus modestes.

## Duel de l’accueil

La joueuse P1 et le joueur P3 figurent sur l’illustration du menu. [art/duel.blend](../art/duel.blend) garde la scène montée avec leurs poses, le ballon, la caméra et les éclairages. [scripts/duel.py](../scripts/duel.py) importe les mêmes constructeurs de personnages que le jeu. Il fabrique le ballon à partir d’un icosaèdre et le recouvre de panneaux hexagonaux et pentagonaux. Le fond transparent permet d’intégrer cette image au menu. Elle ne remplace pas les joueurs animés sur le terrain.

Pour reconstruire cette scène et obtenir le rendu PNG de 1 100 × 920 pixels, exécuter depuis la racine du dépôt la commande suivante. Elle réécrit **art/duel.blend**. Il est aussi possible d’ouvrir ce fichier déjà prêt et de lancer le rendu dans Blender.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup -t 3 --python-exit-code 1 -P scripts/duel.py -- /tmp/petit-goal-duel.png
```

Le menu emploie une version compressée, [public/duel.webp](../public/duel.webp). Si les poses ou les couleurs changent, réencoder le fichier après le nouveau rendu. Le rendu s’appuie sur la même géométrie que le match. La lumière et la caméra sont propres à cette illustration.
