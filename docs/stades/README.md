# Les seize terrains de Petit Poto

[Le Terrain Rouge](quartier.md) accueille par défaut Inter et Rose en mode Petit Poto. La [planche de repérage](quartier/README.md) présente son implantation.

[Chez DJESS](chezln.md) rejoint la liste après Tokyo. [La planche de la terrasse](chezln/README.md) présente la maison-atelier de Cocody. Le grand terrain compte 64 implantations et 10 lots mobiles pour 865 812 octets de géométrie. Depuis la suppression de l’averse permanente, Londres compte 5 lots mobiles pour 824 652 octets.

## Quatre terrains de club

| Terrain | Club résident | Surface | Étude visuelle |
|---|---|---|---|
| [Rue des Flamboyants](rose.md) | Rose | Terre ocre | [Treichville](rose/README.md) |
| [La Cour des Sables](dakar.md) | Les Sables de Dakar | Sable tassé | [Dakar](dakar/README.md) |
| [Le Maquis](abidjan.md) | Les Éclats de la Lagune | Terre fauve | [Abidjan](abidjan/README.md) |
| [Parc de l’Atlas](atlas.md) | Atlas Casablanca | Pelouse striée | [Casablanca](atlas/README.md) |

Les trois premiers terrains gardent une allée derrière les supporters pour le passage d’un chien. À Casablanca, les gradins occupent le fond. Les quatre rues en contrechamp séparent les véhicules des piétons.

## Version 0.9

Les [dimensions des cages et les dégagements](../buts.md) couvrent les deux extrémités des seize terrains. Les [films de rue](../renders/passants) distinguent la vue en match et la desserte des véhicules. Les fiches par ville décrivent les trajets retenus. On retrouve aussi dans chaque quartier [les répliques du public](../sons.md) et [les remises en jeu](../ramassage.md).

## Inventaire de la version 0.8

Les fiches présentent les choix visuels et sonores. Les planches associent trois photographies publiques de chaque lieu à un croquis de masses original. Les aperçus sont distants et facultatifs. Les scènes restent autonomes hors ligne.

| Fiche | Planche | Objets locaux | Accessoires partagés | Lots mobiles observés | Octets géométrie |
| --- | --- | ---: | ---: | ---: | ---: |
| [Abobo](biyem.md) | [Chez Tantie Adjoua](biyem/) | 44 | 2 | 5 | 352 622 |
| [Yopougon](douala.md) | [Camp Sicogi](douala/) | 48 | 5 | 8 | 1 086 286 |
| [Yamoussoukro](dschang.md) | [Lac aux Caïmans](dschang/) | 48 | 4 | 5 | 1 138 288 |
| [Grand-Bassam](kribi.md) | [Plage de Bassam](kribi/) | 45 | 1 | 5 | 1 201 016 |
| [Paris](paris.md) | [Dupleix](paris/) | 48 | 4 | 5 | 1 102 556 |
| [Rio](rio.md) | [Cantagalo](rio/) | 42 | 4 | 6 | 882 048 |
| [Naples](naples.md) | [Quartieri Spagnoli](naples/) | 45 | 8 | 6 | 978 042 |
| [Buenos Aires](buenos.md) | [Villa Fiorito](buenos/) | 48 | 2 | 5 | 1 102 408 |
| [Londres](london.md) | [Peckham](london/) | 42 | 8 | 5 | 848 832 |
| [Tokyo](tokyo.md) | [Ikebukuro](tokyo/) | 42 | 3 | 6 | 723 834 |

## Lecture des mesures

Les chiffres du grand terrain proviennent du périphérique PlayCanvas sans GPU. Les tests couvrent aussi le petit format. Chaque objet local recensé produit des triangles et possède un ancrage distinct avant regroupement dans les maillages. Plusieurs exemplaires d'une famille, par exemple les jardinières, occupent des positions différentes. Le tableau compte les implantations, pas les modèles uniques. Le taux de réemploi rapporte les accessoires génériques recensés à leur somme avec les implantations locales. Les primitives, les personnages, le ballon et les buts sont hors de ce calcul.

Les lots mobiles changent de transformation entre 0,12 et 0,73 seconde. Le test ne compte ni le vent du shader ni les personnages ni la poussière déclenchée par la course. Trois sondes colorées par terrain modulent les sommets à la construction. Les ombres directes et la brume restent dynamiques. Les sondes emploient des valeurs artistiques, sans simulation des rebonds lumineux.

Les vues basses tournées vers le sud ont leur propre fond de quartier. Les bâtiments et le couvert végétal démarrent derrière la course normale de la caméra. Le test vérifie les éléments en hauteur au sud et la portée des rails jusqu’au dernier essieu à Paris et à Tokyo. Le voile de distance commence entre 38 et 43 mètres de la caméra, selon le quartier et l’heure.

Le code des générateurs est commun au chargement. Seule la ville sélectionnée construit ses maillages. Le changement de lieu libère le groupe précédent. Les octets correspondent aux tampons de sommets et d'indices ajoutés, hors modèles déjà chargés, textures, enseignes sur toile, foule et son. Cette mesure ne valide ni la mémoire totale ni les 60 images par seconde sur téléphone Android.

## Végétation, reflets et points de contrôle

Une planche procédurale de 512 × 512 pixels porte les palmes, bouquets de feuilles, rameaux de pin et fougères. Les villes concernées chargent une seule planche à la fois. Elle occupe 1 Mio en RGBA avant les niveaux de détail de la texture. La découpe des feuilles utilise un seuil d’opacité, sans tri des transparences. Les cartes courbes des palmes partagent la même nervure entre trois segments.

Les quatre flaques de Yopougon gardent la zone de contact de la simulation. Les contours de limon varient autour de cette limite et les rides animées restent dans l’eau. Les contrôles parcourent les sommets des rides à six instants, vérifient la position des deux conducteurs dans leurs cabines et la répartition des cartes de feuillage sur les quatre brosses.

Depuis la racine, lancer `node --experimental-strip-types --test tests/stadium.test.mjs tests/stades.test.mjs`. La vérification des secrets recherche les formes usuelles de clés et appels distants dans les modules des décors.
