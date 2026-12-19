# Les onze terrains de Petit Goal

La [version 0.8](stades/README.md) précise les sources de chaque ville, les retouches du décor et les budgets mesurés. Les paragraphes suivants décrivent le premier aménagement.

## Choix et principes

Dans **Équipes et terrain**, [Chez LN](stades/chezln.md) apparaît en tête de liste et accueille le premier match. Le jeu conserve ensuite le choix enregistré, y compris **Surprise** qui tire un terrain parmi les onze à chaque rencontre. L’entraînement reste dans la cour de Mado. La [Coupe des Quartiers](coupe.md) tire ses sept terrains au sort.

À chaque chargement du jeu, l’accueil tire au sort la terrasse de LN ou la cour de Mado avec une chance sur deux pour chacune. Le décor reste le même quand on revient au menu. Le lieu indiqué en haut de l’accueil correspond au prochain match et peut donc différer du décor.

En réseau, l’hôte arrête le tirage avant le match et le transmet à l’autre appareil. Le protocole utilise l’ordre du [catalogue](../src/stadiums.ts), indépendant de l’ordre d’affichage.

Les noms et les intentions viennent du cahier de LN, section 15. Les volumes, distances, façades et couleurs sont des interprétations originales pour la caméra de jeu. Les quatre pancartes de la terrasse de LN reprennent les logos de ses projets. Les deux versions du terrain conservent les dimensions de jeu attendues par les caméras et l’IA.

## Terrain par terrain

La colonne « Frein » donne les paramètres a et b de la décélération au sol, en m/s², selon `a × vitesse + b`. La colonne « Rebond » donne la fraction de vitesse verticale conservée lors d’un impact franc. Ces valeurs sont des réglages de jeu. Les limites sont des lignes de sortie, sauf à Peckham.

| Lieu et équipe à domicile | Sol | Frein a / b | Rebond | Détail visible et mouvement |
| --- | --- | --- | --- | --- |
| Chez Mado, Biyem-Assi · Mboms et Têtus | Latérite, herbe | 0,30 / 1,70 | 0,46 | Boutique et manguiers d’origine, vendeur sous l’auvent, moto, poussière du sprint. |
| Camp TSF, Douala · Les Sans-Frein de New Bell | Terre humide | 0,34 / 1,90 | 0,39 | Petit clocher, bar et murs peints, linge au vent, passants et motos, poteaux couleur bois et filets verts. |
| Marché A, Dschang · Les Coupe-Brume | Herbe rase | 0,33 / 1,80 | 0,43 | Pins, marché, fort et annonceur. La brume glisse sur le lac, une moto passe, le public se balance. |
| Chutes de la Lobé, Kribi · Les Talons de Sel | Sable | 0,53 / 3,30 | 0,23 | Fin de journée, écume en mouvement, vagues, pirogues qui tanguent, fumée près du stand, phare. |
| Dupleix, Paris · Les Filous du Métro | Bitume | 0,21 / 1,06 | 0,66 | Rame sur le viaduc, vélo et oiseaux, grilles et paniers au-dessus des cages. |
| Cantagalo, Rio · Os Lisos do Morro | Béton peint | 0,22 / 1,22 | 0,63 | Maisons étagées, linge et câbles, trois cerfs-volants, moto dans la pente, mer au fond. |
| Quartieri Spagnoli, Naples · I Lampi del Vicolo | Pavés | 0,26 / 1,45 | 0,56 ± 0,15 | Place inventée, volets, autel, scooter, voisins au balcon, linge suspendu. |
| Villa Fiorito, Buenos Aires · Los Pillos de Fiorito | Terre sèche | 0,31 / 1,93 | 0,40 | Muret de briques, bus peint, chien, poussière et envol des papelitos au but. |
| Peckham, Londres · The Alley Foxes | Béton et cage | 0,22 / 1,15 | 0,64 | Commerces du quartier, bus rouge à étage, renard et pluie. La grille proche de la caméra est réduite au ras du sol pour garder le jeu visible. |
| Ikebukuro, Tokyo · Yoru no Neko | Synthétique | 0,28 / 1,56 | 0,49 | Toit de futsal en soirée, liserés lumineux, enseignes animées, train et avion au loin. |
| [Chez LN](stades/chezln.md), Yaoundé · Terrain libre | Herbe rase | 0,29 / 1,52 | 0,48 | Atelier vitré, vendeurs sous les arbres, cycliste et chiens au bord de la terrasse. |

- **Douala** utilise quatre ellipses communes au dessin, aux collisions et aux sons. Dans l’eau, le frein du ballon passe à 1,32 / 5,40 et le rebond à 0,11. Un ballon en vol ne ralentit pas en passant au-dessus. La résistance augmente progressivement vers le centre de chaque flaque. Elle atteint environ 6 % de la vitesse de course et 10,5 % au sprint. Les deux équipes et l’IA subissent le même effet. Les appuis et les glissades projettent des gouttes. Le ballon laisse une ride tous les 64 cm environ au contact de l’eau.
- **Kribi** limite la vitesse de course à 90 % pour les deux camps.
- **Naples** calcule le relief à partir des coordonnées d’impact. Deux impacts au même endroit donnent le même résultat. Le calcul ne consomme aucun tirage de l’IA.
- **Londres** restitue 76 % de la composante normale du tir au contact d’un grillage, y compris dans les angles. Les ouvertures des buts restent franchissables. Les pénalties conservent leurs règles habituelles.

## Fabrication et budget

- [Catalogue](../src/stadiums.ts), [règles](../src/match.ts) et [dessin au sol](../src/stadiumFloor.ts) partagent les réglages. Le sol historique conserve son dessin et ses constantes. Les cages conservent le maillage de filet déformable et les dimensions de chaque mode.
- [Décor](../src/stadiumTown.ts), [éléments de rue](../src/stadiumDetails.ts) et [construction des maillages](../src/scenery.ts) produisent les façades, passants et véhicules au choix du terrain. Les façades sont regroupées par matériau, avec couleurs aux sommets. Le vent sur le linge et les feuillages est calculé par le GPU. Un groupe mobile peut contenir plusieurs passagers, une rame entière ou plusieurs supporters.
- [Quartier](../src/neighborhood.ts) conserve les douze supporters articulés du modèle commun. Deux groupes de trois personnes s’y ajoutent. Les mouvements du public réagissent aux événements, sans modifier les déplacements ni le ballon. Après 150 images de jeu sous 42 images/s en moyenne, l’animation secondaire passe à 24 mises à jour/s et quelques objets optionnels sont masqués. Quinze supporters restent visibles. Le passage à un autre stade repart en pleine qualité.
- [L’éclairage](eclairage.md) applique une hauteur de soleil, une lumière et une brume propres au lieu. Le bouton permet de passer du jour à l’après-midi puis à la nuit. Une pluie fine peut survenir dans les onze stades.
- La scène commune compressée `town.glb` contient la boutique de Mado. Les autres lieux n’ajoutent pas de téléchargement de modèle. Leurs fonctions font partie du JavaScript commun. Seul le décor choisi est créé, puis détruit au changement. Le sol supplémentaire utilise un seul emplacement de texture 1 024 × 768. Il représente environ 3,15 Mo en mémoire RGBA avant mipmaps, sans transfert réseau.
- Mesure du 18 décembre 2026 sur le périphérique de test PlayCanvas sans GPU, grand terrain. Les buffers supplémentaires de géométrie varient d’environ 0,15 Mo à 0,92 Mo, hors textures, boutique, rendu commun et sons. Ce test vérifie la construction et la destruction des groupes. Il ne mesure ni le poids total d’une partie en mémoire ni les images par seconde sur Android.
- À vérifier sur appareil, surtout la lisibilité des filets et des enseignes latérales et le temps d’apparition du premier terrain. Les couleurs distinguent les buts sans modifier leur intégrité. Le filet de Douala reste complet et les chaussures sont conservées à Rio. La mise en lots utilise des géométries partagées par matériau. Les terrains procéduraux n’emploient pas d’atlas KTX2.

## Vérification

`node --experimental-strip-types --test tests/stadium.test.mjs` compare la référence de Biyem-Assi, les flaques et les sols, les quatre murs et les cages de Londres, les deux dimensions, le nombre de groupes animés, l’allègement et les changements de terrain. Pour le son et les langues, voir [sons](sons.md).
