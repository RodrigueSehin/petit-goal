# Les seize terrains de Petit Poto

La [version 0.8](stades/README.md) précise les sources de chaque ville, les retouches du décor et les budgets mesurés. Les paragraphes suivants décrivent le premier aménagement.

## Choix et principes

Le changement de règle rétablit le terrain et les équipes du mode choisi. En **Petit Poto**, Inter et Rose se retrouvent sur **Le Terrain Rouge** à Adjamé. En **La Santé**, les Flamboyants de Cocody affrontent les Têtus d’Abobo [Chez DJESS](stades/chezln.md).

Dans les deux modes, **Équipes et terrain** donne accès aux seize équipes et aux seize terrains. **Surprise** tire au sort un nouveau terrain à chaque rencontre. La [Coupe TCHIN-TCHIN](coupe.md) réunit les seize équipes et tire quinze terrains distincts. En entraînement, les exercices guidés restent dans la cour de Mado. Le jeu libre reprend la règle, les équipes et le terrain du menu.

À chaque chargement du jeu, l’accueil tire au sort la terrasse de DJESS ou la cour de Tantie Adjoua avec une chance sur deux pour chacune. Le décor reste le même quand on revient au menu. Le lieu indiqué en haut de l’accueil correspond au prochain match et peut donc différer du décor.

En réseau, l’hôte arrête le tirage avant le match et le transmet à l’autre appareil. Le protocole utilise l’ordre du [catalogue](../src/stadiums.ts), indépendant de l’ordre d’affichage.

Les noms et les intentions viennent du cahier de LN, section 15. Les volumes, distances, façades et couleurs sont des interprétations originales pour la caméra de jeu. Les quatre pancartes de la terrasse de LN reprennent les logos de ses projets. Les deux versions du terrain conservent les dimensions de jeu attendues par les caméras et l’IA.

## Terrain par terrain

Sous le nom de chaque équipe, le bouton avec une maison permet de choisir son terrain en une pression. Les quatre équipes de rue sont Inter, Rose, les Sables de Dakar et les Éclats d’Abidjan. Les douze autres conservent leur tenue de club et leur stade attitré. Chaque terrain accueille les deux formats de match.

Sur les quatre terrains de rue, la craie suit un tracé à la main. Des passages plus effacés alternent avec des portions encore fraîches. Le dessin peut dévier de quelques centimètres et les limites de jeu restent inchangées. La chaux est claire sur les terres de Yaoundé et d’Abidjan, brune sur le sable de Dakar.

La colonne « Frein » donne les paramètres a et b de la décélération au sol, en m/s², selon `a × vitesse + b`. La colonne « Rebond » donne la fraction de vitesse verticale conservée lors d’un impact franc. Ces valeurs sont des réglages de jeu. Les limites sont des lignes de sortie, sauf à Peckham.

| Lieu et équipe à domicile | Sol | Frein a / b | Rebond | Détail visible et mouvement |
| --- | --- | --- | --- | --- |
| Chez Tantie Adjoua, Abobo · Les Têtus d’Abobo | Latérite, herbe | 0,30 / 1,70 | 0,46 | Boutique et manguiers d’origine, vendeur sous l’auvent, coin de grillade, moto, poussière du sprint. |
| Camp Sicogi, Yopougon · Les Sans-Frein de Yopougon | Terre humide | 0,34 / 1,90 | 0,39 | Tour de maquis, bar et murs peints, linge au vent, passants et motos, poteaux couleur bois et filets verts. |
| Le Lac aux Caïmans, Yamoussoukro · Les Caïmans de Yamoussoukro | Herbe rase | 0,33 / 1,80 | 0,43 | Palmiers, marché, basilique et annonceur. La brume glisse sur le lac, un caïman nage, une moto passe, le public se balance. |
| La Plage de Bassam, Grand-Bassam · Les Cocotiers de Bassam | Sable | 0,53 / 3,30 | 0,23 | Fin de journée, ressac en mouvement, maisons coloniales et cocotiers, pirogues qui tanguent, fumée près du stand, phare. |
| Dupleix, Paris · Les Filous du Métro | Bitume | 0,21 / 1,06 | 0,66 | Rame sur le viaduc, vélo et oiseaux, grilles et paniers au-dessus des cages. |
| Cantagalo, Rio · Os Lisos do Morro | Béton peint | 0,22 / 1,22 | 0,63 | Maisons étagées, linge et câbles, trois cerfs-volants, moto dans la pente, mer au fond. |
| Quartieri Spagnoli, Naples · I Lampi del Vicolo | Pavés | 0,26 / 1,45 | 0,56 ± 0,15 | Place inventée, volets, autel, scooter, voisins au balcon, linge suspendu. |
| Villa Fiorito, Buenos Aires · Los Pillos de Fiorito | Terre sèche | 0,31 / 1,93 | 0,40 | Muret de briques, bus peint, chien, poussière et envol des papelitos au but. |
| Peckham, Londres · The Alley Foxes | Béton et cage | 0,22 / 1,15 | 0,64 | Commerces du quartier, bus rouge à étage, renard et pluie. La grille proche de la caméra est réduite au ras du sol pour garder le jeu visible. |
| Ikebukuro, Tokyo · Yoru no Neko | Synthétique | 0,28 / 1,56 | 0,49 | Toit de futsal en soirée, liserés lumineux, enseignes animées, train et avion au loin. |
| [Chez DJESS](stades/chezln.md), Cocody · Les Flamboyants de Cocody | Herbe rase | 0,29 / 1,52 | 0,48 | Atelier vitré, vendeurs sous les arbres, cycliste et chiens au bord de la terrasse. |
| [Le Terrain Rouge](stades/quartier.md), Adjamé · Inter | Terre battue | 0,30 / 1,70 | 0,46 | Pneus en bordure, motos et chiens le long de la touche, panneau de gare routière et cageots de marché. |
| [Rue des Flamboyants](stades/rose.md), Treichville · Roses | Terre ocre | 0,32 / 1,64 | 0,44 | Arcades et jardinières, linge au vent, pétales en suspension. |
| [La Cour des Sables](stades/dakar.md), Dakar · Les Sables de Dakar | Sable tassé | 0,41 / 1,84 | 0,37 | Pirogues peintes, voiles et filets de pêche. |
| [Le Maquis](stades/abidjan.md), Marcory · Les Éclats de la Lagune | Terre fauve | 0,31 / 1,74 | 0,45 | Gril, lampions et bateaux sur la lagune devant le pont. |
| [Parc de l’Atlas](stades/atlas.md), Casablanca · Atlas Casablanca | Pelouse striée | 0,275 / 1,48 | 0,49 | Gradins couverts, projecteurs, mosaïques et bandeaux mobiles. |

- **Yopougon** utilise quatre ellipses communes au dessin, aux collisions et aux sons. Dans l’eau, le frein du ballon passe à 1,32 / 5,40 et le rebond à 0,11. Un ballon en vol ne ralentit pas en passant au-dessus. La résistance augmente progressivement vers le centre de chaque flaque. Elle atteint environ 6 % de la vitesse de course et 10,5 % au sprint. Les deux équipes et l’IA subissent le même effet. Les appuis et les glissades projettent des gouttes. Le ballon laisse une ride tous les 64 cm environ au contact de l’eau.
- **Kribi** limite la vitesse de course à 90 % pour les deux camps.
- **Naples** calcule le relief à partir des coordonnées d’impact. Deux impacts au même endroit donnent le même résultat. Le calcul ne consomme aucun tirage de l’IA.
- **Londres** restitue 76 % de la composante normale du tir au contact d’un grillage, y compris dans les angles. Les ouvertures des buts restent franchissables. Les pénalties conservent leurs règles habituelles.

## Fabrication et budget

- [Catalogue](../src/stadiums.ts), [règles](../src/match.ts) et [dessin au sol](../src/stadiumFloor.ts) partagent les réglages. Le sol historique conserve son dessin et ses constantes. Les cages conservent le maillage de filet déformable et les dimensions de chaque mode.
- [Décor](../src/stadiumTown.ts), [éléments de rue](../src/stadiumDetails.ts) et [construction des maillages](../src/scenery.ts) produisent les façades, passants et véhicules au choix du terrain. Les façades sont regroupées par matériau, avec couleurs aux sommets. Le vent sur le linge et les feuillages est calculé par le GPU. Un groupe mobile peut contenir plusieurs passagers, une rame entière ou plusieurs supporters.
- [Quartier](../src/neighborhood.ts) conserve les douze supporters articulés du modèle commun. Deux groupes de trois personnes s’y ajoutent. Les mouvements du public réagissent aux événements, sans modifier les déplacements ni le ballon. Après 150 images de jeu sous 42 images/s en moyenne, l’animation secondaire passe à 24 mises à jour/s et quelques objets optionnels sont masqués. Quinze supporters restent visibles. Le passage à un autre stade repart en pleine qualité.
- [L’éclairage](eclairage.md) applique une hauteur de soleil, une lumière et une brume propres au lieu. Le bouton permet de passer du jour à l’après-midi puis à la nuit. Une pluie fine peut survenir dans les seize stades.
- La scène commune compressée `town.glb` contient la boutique de Mado. Les autres lieux n’ajoutent pas de téléchargement de modèle. Leurs fonctions font partie du JavaScript commun. Seul le décor choisi est créé, puis détruit au changement. Le sol supplémentaire utilise un seul emplacement de texture 1 024 × 768. Il représente environ 3,15 Mo en mémoire RGBA avant mipmaps, sans transfert réseau.
- Mesure du 18 décembre 2026 sur le périphérique de test PlayCanvas sans GPU, grand terrain. Les buffers supplémentaires de géométrie varient d’environ 0,15 Mo à 0,92 Mo, hors textures, boutique, rendu commun et sons. Ce test vérifie la construction et la destruction des groupes. Il ne mesure ni le poids total d’une partie en mémoire ni les images par seconde sur Android.
- À vérifier sur appareil, surtout la lisibilité des filets et des enseignes latérales et le temps d’apparition du premier terrain. Les couleurs distinguent les buts sans modifier leur intégrité. Le filet de Douala reste complet et les chaussures sont conservées à Rio. La mise en lots utilise des géométries partagées par matériau. Les terrains procéduraux n’emploient pas d’atlas KTX2.

## Vérification

`node --experimental-strip-types --test tests/stadium.test.mjs` compare la référence de Biyem-Assi, les flaques et les sols, les quatre murs et les cages de Londres, les deux dimensions, le nombre de groupes animés, l’allègement et les changements de terrain. Pour le son et les langues, voir [sons](sons.md).
