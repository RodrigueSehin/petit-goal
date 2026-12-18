# Petit Goal · Le quartier

**Version du 18 décembre 2026.** L’équipe a imaginé une place en pente inspirée de Biyem-Assi, à Yaoundé. Le tracé des rues, les habitants et la boutique « Chez Mado » sont fictifs. Les volumes, les couleurs, les motifs et les lettres ont été construits pour le jeu, sans extraire de personnage, de texture ou de décor de la vidéo de référence. Il reste à confronter la proposition avec des habitants et des joueurs de quartier.

## Où intervenir

| Ressource | Rôle |
| --- | --- |
| [scripts/neighborhood.py](../scripts/neighborhood.py) | Générateur Python exécuté dans Blender. Graine 237 pour reproduire les variations de végétation et d’architecture. |
| [art/neighborhood.blend](../art/neighborhood.blend) | Source Blender modifiable. Les 16 maillages portent des noms numérotés en français. |
| [public/models/neighborhood.glb](../public/models/neighborhood.glb) | Ressource glTF binaire servie au navigateur. Elle contient le décor et les spectateurs. |
| [src/scene.ts](../src/scene.ts) | Chargement, caméra et lumière du jeu. |
| [src/pitch.ts](../src/pitch.ts) | Sol, limites du terrain, buts et ballon. |

Le fichier Blender ne contient ni caméra de rendu ni source lumineuse imposée. La vue 3D ouvre le mode solide avec couleurs de sommets. Pour retrouver les couleurs dans une autre configuration de Blender, choisir la couleur **Attribut** en mode solide ou afficher l’aperçu des matériaux. Le matériau « Pigments vernis mats » lit l’attribut de couleur **Pigment**, exporté en **COLOR_0**.

## Choix de réalisation

Les façades forment trois plans. Au bord du terrain, le motif peint des murets, le linge, les fleurs et les bancs donnent l’échelle. La rue centrale et son taxi jaune créent de la profondeur. À droite, l’enseigne et l’auvent rayé servent de repère pendant les déplacements de caméra. Plus loin, les toits, les réservoirs, les antennes et les collines prennent une teinte plus froide.

| Objets | Contenu et fonction de départ |
| --- | --- |
| 01 à 05 | Habitations et boutique. Modifier `house`, `boutique`, `title`, `awning`, `wall` et l’implantation de la rue. |
| 06 à 10 | Manguiers, palmiers, bananiers et hibiscus. Ajuster `mango`, `crown`, `palm`, `banana` et `hedge`. |
| 11 à 14 | Câbles, fanions, relief, taxi et faubourgs. Voir `pole`, `pennants`, `taxi` et les boucles de relief. |
| 15 et 16 | Douze personnes réparties en quatre groupes. La fonction `fan` choisit leur taille, leur posture, leur tenue et leur coiffure. |

La palette des spectateurs évite les aplats de couleur des deux équipes. Les poses évoquent des réactions de bord de terrain, dont une prise de vue au téléphone. Les spectateurs, le taxi, les feuilles et les fanions restent immobiles dans cette version.

Chaque unité Blender représente un mètre. Le terrain est centré en (0, 0), avec X entre -14 et 14, Y entre -8 et 8, et le sol à Z = 0. L’export convertit le point Blender (X, Y, Z) en (X, Z, -Y) côté jeu. Le public se trouve donc derrière la ligne de touche, vers Z = -10 dans PlayCanvas. Placer la racine GLB à l’origine, sans appliquer de rotation ou d’échelle supplémentaire. Le quartier ne fait pas partie des collisions de la simulation.

## Régénération locale

**Sauvegarder les retouches manuelles avant la commande.** Le générateur remplace le fichier Blender et le GLB, y compris lorsqu’une vue de contrôle est demandée. Pour pérenniser des changements manuels, conserver une copie du fichier de travail ou reporter les modifications dans le générateur.

Depuis la racine du projet sur le Mac qui a servi à la création, exécuter la commande suivante.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
  -t 3 --python-exit-code 1 --python scripts/neighborhood.py
```

Pour une vue de contrôle, ajouter `-- --preview /tmp/petit-goal-quartier.png` en fin de commande. Ajouter ensuite `--close` pour la boutique, `--fans` pour les spectateurs ou `--match` pour un exemple de vue en hauteur. Blender crée le sol provisoire et la lumière de contrôle après l’export. Le rendu du navigateur doit être vérifié séparément.

La génération s’effectue dans un processus Blender isolé. Aucun module supplémentaire, service réseau, jeton d’API ou serveur MCP n’est nécessaire. Elle ne modifie pas les scènes déjà ouvertes dans l’application.

## Contrôles effectués

Le script vérifie la validité des maillages, les dégagements du terrain, le nombre de triangles et la présence de l’attribut de couleur dans chaque primitive. Le test final a réimporté le GLB dans une scène vide avec Blender 5.3.1.

| Mesure | Résultat |
| --- | ---: |
| Maillages et primitives | 16 |
| Triangles | 88 628 |
| Sommets réimportés | 115 397 |
| Matériaux | 1 |
| Images ou textures externes | 0 |
| GLB brut | 4 700 116 octets |
| Simulation gzip locale | 1 576 540 octets |

Le poids gzip est une mesure de compression sur fichier. Le transfert réel dépendra des en-têtes HTTP et des ressources chargées en parallèle. Les 16 primitives ne préjugent pas du nombre total d’appels de rendu, notamment avec les ombres.

Le contrôle visuel a révélé une traverse de toiture qui recouvrait l’enseigne et des façades trop uniformes. L’enseigne a été avancée et les plans lointains détaillés. Le lissage des feuillages réduit la duplication des sommets. Dans l’environnement restreint de création, Blender n’a pu écrire ni vignette système ni cache des extensions. La sauvegarde des deux fichiers du projet, le rendu des aperçus et la réimportation ont abouti.

## Suite proposée

1. Faire évaluer l’identité du quartier, le nom de la boutique et la place des spectateurs par des groupes de Yaoundé.
2. Vérifier le contraste du ballon à chaque extrémité de la caméra sur un téléphone de référence. Relever le temps d’image avec et sans ombres sur les collines.
3. Si le budget de rendu le permet, isoler les bras de quelques spectateurs et déclencher une réaction au but validé. Garder les autres groupes assemblés pour limiter le coût sur mobile.
4. Avant d’ajouter un deuxième terrain, mesurer le poids du transfert à froid, vérifier la mise en cache et envisager un niveau de détail réduit pour les faubourgs.
