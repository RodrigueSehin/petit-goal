# Petit Goal · Le quartier

**18 décembre 2026.** La place est une interprétation fictive de Biyem-Assi, à Yaoundé. Le tracé des rues, les habitants et la boutique « Chez Mado » ont été imaginés pour le jeu. Les volumes, les lettres de l’enseigne, les motifs et le feuillage sont originaux. La vidéo reçue sert de repère pour la lumière, la profondeur et la densité des détails. Il reste à confronter la proposition aux souvenirs des joueurs du quartier.

Le grand terrain mesure 42 × 24 m. Le moteur écarte les éléments du quartier dans le rapport 21/14 sur la longueur et 12/8 sur la largeur du terrain Blender. Les parties sans gardien utilisent les lignes intérieures d’une aire de 36 × 20 m. Voir [l’éclairage](eclairage.md) pour la nuit. La hauteur reste la même. Les spectateurs reçoivent une compensation pour garder leurs proportions et les points de parole suivent leurs têtes.

## Où intervenir

| Ressource | Rôle |
| --- | --- |
| [scripts/neighborhood.py](../scripts/neighborhood.py) | Générateur Python exécuté dans Blender. La graine principale 237 et les graines locales des brosses rendent les variations reproductibles. |
| [art/neighborhood.blend](../art/neighborhood.blend) | Source modifiable avec les maillages, les pivots des personnages, la planche de feuillage intégrée et les déformations des ailes et fanions. |
| [public/models/neighborhood.glb](../public/models/neighborhood.glb) | Fichier binaire lu par le navigateur. Tous les éléments du quartier et sa texture y sont intégrés. |
| [src/neighborhood.ts](../src/neighborhood.ts) | Animation de la foule, du vent, des fanions et des oiseaux. Actualisation des points d’accroche des bulles. |
| [src/scene.ts](../src/scene.ts) | Chargement du GLB, caméra, lumière et projection dans l’interface du jeu. |
| [src/pitch.ts](../src/pitch.ts) | Sol, limites du terrain, buts et ballon. |

Pour examiner le quartier dans Blender, ouvrir le fichier source et choisir l’aperçu des matériaux. En mode solide, la couleur **Attribut** restitue les teintes des sommets. Les rectangles du feuillage ont besoin de l’aperçu des matériaux pour afficher leurs découpes. Les caméras et les sources de lumière appartiennent au moteur du jeu.

## Évolution et choix visuels

Le premier passage a posé la montée, les murets, les maisons et les premiers arbres. Les vérifications ont révélé une traverse qui cachait le haut de l’enseigne. L’enseigne a été avancée et les bâtiments lointains ont reçu de nouveaux détails. Douze spectateurs et spectatrices ont ensuite rejoint la touche, d’abord immobiles.

À la demande du créateur, la deuxième passe a remplacé une partie des formes arrondies des arbres par des bouquets de feuilles. Une brosse procédurale peint quatre variantes de rameaux et de folioles, avec nervures et dégradés, sur une seule planche PNG de 512 × 512 pixels. Les rameaux découpés entourent un cœur de feuillage opaque. La méthode conserve du volume quand la caméra change de point de vue, limite le nombre de triangles et évite de trier les transparences. Le seuil du masque est fixé à 0,38.

Au premier plan, deux vélos, des glacières, des bouteilles, des tabourets, des plantations et des bougainvilliers donnent une fonction aux abords du terrain. La boutique à droite sert de repère au déplacement de la caméra. Le taxi et la rue centrale créent de la profondeur. Les toits, les antennes, les jardins en hauteur et les collines prennent des teintes plus froides.

| Éléments dans Blender | Fonctions et possibilités de modification |
| --- | --- |
| Objets 01 à 05 | Habitations et boutique. Modifier `house`, `boutique`, `title`, `awning`, `wall` et l’implantation de la rue. |
| Objets 06 à 10 | Troncs et volumes intérieurs des arbres, massifs. Modifier `mango`, `crown`, `palm`, `banana` et `hedge`. |
| Objets 11 à 14 | Fils, relief, taxi et faubourgs. Voir `pole`, `pennants`, `taxi` et les boucles de relief. |
| Objets 15 à 19 | Jardins, mobilier, bicyclettes, détails des façades et bosquets lointains. Voir `bush`, `bicycle` et `facade`. |
| `Wind0` à `Wind17` | Six ramures de manguiers, cinq couronnes de palmiers et sept paires de bananiers. La fonction `atlas` dessine la texture, `spray` dispose les cartes et `emitFoliage` les assemble. |
| `Flag0` à `Flag3` | Quatre guirlandes. Deux formes « Rafale » et « Retour » déplacent les pointes en gardant les attaches sur les câbles. |
| `Swift0` à `Swift2` | Trois oiseaux survolent les toits. Une forme « Battement » agit sur les ailes. |
| `Fan0` à `Fan11` | Quatre groupes de trois personnes. La fonction `fan` définit taille, tenue, carnation, coiffure et pose de départ. |

## Lecture en temps réel et bulles

Chaque unité Blender représente un mètre. Le terrain est centré en (0, 0), avec X entre -14 et 14, Y entre -8 et 8 et le sol à Z = 0. L’export convertit (X, Y, Z) dans Blender en (X, Z, -Y) dans PlayCanvas. Le public se trouve donc derrière la ligne de touche, vers Z = -10 dans le jeu. Placer la racine GLB à l’origine sans rotation ni échelle supplémentaire. Le quartier ne participe pas aux collisions de la simulation.

Après chargement, appeler `animateNeighborhood(root)` une fois. Le contrôleur mémorise les nœuds, les positions de départ et les cibles de déformation. À chaque image du jeu, lui passer le temps cumulé en secondes et le booléen de célébration. Suspendre l’horloge en pause. Une horloge active dans le menu permet aussi d’y faire bouger le quartier.

- Le buste et la tête de chaque personne bougent à des rythmes distincts. Les personnages applaudissent, saluent, lèvent les bras ou gardent leur téléphone devant eux. Les bras croisés et ceux qui tiennent le téléphone restent solidaires du torse pour conserver le contact et économiser des appels de rendu.
- Une transition de faux à vrai de la célébration déclenche des sauts décalés et une réception amortie. Les personnes avec un verre ou un téléphone sautent moins haut. L’animation visible dans le jeu résulte du module TypeScript. La pose de repos seule est visible à l’ouverture du fichier Blender.
- Chaque tête porte un repère `FanN_Voice`, placé 12,6 cm au-dessus de la coiffure au repos. Le module met à jour sur place les douze entrées de `crowd` en coordonnées monde, dans l’ordre des personnes de gauche à droite. Pour une réplique, conserver le même indice pendant toute sa durée et relire ses coordonnées après le mouvement, puis reprojeter la bulle avec la caméra. Une copie fixe de la position laisserait le texte derrière la tête lors d’un saut.
- Le vent varie suivant l’espèce et les groupes. Le tronc reste fixe. Les feuilles des manguiers oscillent moins que les grandes palmes. Les rideaux de verdure lointains restent fixes pour réduire le coût par image.
- Les oiseaux traversent le quartier avec un décalage. La boucle de vol recommence hors champ. Les bâtiments, le taxi et les vélos sont fixes.

## Régénération locale

**Sauvegarder les retouches manuelles avant la commande.** Le script remplace le fichier Blender et le GLB, y compris lors de la création d’une vue de contrôle. Pour pérenniser des changements manuels, conserver une copie du fichier de travail ou reporter les modifications dans le générateur.

Depuis la racine du projet sur le Mac de création, utiliser la commande suivante.

```sh
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup \
  -t 3 --python-exit-code 1 --python scripts/neighborhood.py
```

Pour une vue de contrôle, ajouter `-- --preview /tmp/petit-goal-quartier.png` en fin de commande. Ajouter ensuite `--menu`, `--close`, `--fans` ou `--match` pour sélectionner un cadrage. Le sol et la lumière provisoires sont ajoutés après sauvegarde, uniquement dans le rendu de contrôle. Le projet ne requiert aucune extension de Blender ni serveur MCP pour cette étape. Le générateur utilise le Python et le module NumPy fournis avec Blender 5.3.1. L’exécution se fait dans un processus séparé des scènes ouvertes.

## Contrôles effectués

Le générateur valide les maillages, les limites de la zone jouable, les pivots du public, les cibles des guirlandes, le nombre de triangles et les attributs de couleur. Un contrôle de réimportation a montré que l’export automatique de Blender réservait la couche `COLOR_0` au blanc sur les objets texturés et plaçait la teinte réelle dans `COLOR_1`. Forcer le calque nommé **Pigment** a corrigé ce défaut. Le script refuse désormais un export contenant cette double couche ou une teinte uniforme sur les feuillages texturés.

Mesures du GLB final après réimportation dans une scène vide de Blender 5.3.1 et contrôle visuel des matières.

| Mesure | Résultat |
| --- | ---: |
| Maillages et primitives | 96 |
| Triangles | 99 636 |
| Sommets réimportés | 133 811 |
| Matériaux | 2 |
| Images embarquées | 1 |
| Fichiers graphiques externes nécessaires | 0 |
| GLB brut | 5 142 152 octets |
| Simulation gzip locale | 1 934 872 octets |

Un test de 350 images à 60 pas par seconde, à partir des nœuds GLB reconstruits dans des `GraphNode` PlayCanvas, a confirmé que les douze positions de texte suivent leurs repères de tête, que les douze personnages sautent lors d’un but et que les dix-huit groupes de feuillage changent d’orientation. Les poids des guirlandes ont été contrôlés au niveau du script. Ce test ne mesure pas les performances GPU ni la projection finale du texte dans l’interface.

Le poids gzip dépendra du serveur. Les 96 primitives du quartier peuvent être rendues plusieurs fois pour les ombres. Dans le bac à sable de création, Blender n’a pu écrire ni vignette système ni cache des extensions. La sauvegarde des deux fichiers du projet, les rendus de contrôle et la réimportation ont abouti.

## Suite proposée

1. Faire évaluer la place, le nom de la boutique et les réactions du public par des groupes de Yaoundé.
2. Vérifier sur mobile que le texte reste associé au bon spectateur près de chaque bord de l’image, en portrait et en paysage.
3. Relever le temps d’image avec et sans ombres sur les arbres éloignés. Selon les mesures, alléger les faubourgs ou masquer les plans lointains sur les téléphones les moins rapides.
4. Envisager des réactions propres à chaque équipe et une animation des lèvres lorsque la caméra s’approche du public. Prévoir alors un rattachement audio individuel aux personnages.
