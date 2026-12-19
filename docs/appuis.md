# Marche, course, conduite et frappe

## Appuis sur le modèle habillé

Le modèle de jeu `motion.glb` contient deux os de chaussure par jambe. Au chargement, `src/sole.ts` lit les sommets de la semelle et des crampons, les indices d’os et les poids de la primitive `Surface`. Un point d’appui avant et un point au talon sont choisis dans cette géométrie. La boucle de rendu reconstruit l’altitude de la semelle complète après déformation, avec la rotation supplémentaire de la pointe.

La hauteur est calculée sous chaque pied à partir de l’équation du plan de sol affiché. Les surfaces de jeu actuelles sont horizontales. Le relief des peintures de sable et de terre reste graphique. Le bassin suit la compression de la foulée, jusqu’à 33 mm de demi-amplitude au sprint. La phase d’appui conserve sa cible au sol pendant que le genou se plie par cinématique inverse. Le talon précède la pointe en course et le déroulé s’inverse au freinage. Le défaut résiduel vertical est compensé à la cheville après déformation. Les rattrapages rapides, les plongeons et les bonds gardent une phase libre.

Chaque pied dispose d’une ellipse de contact, sur un quadrilatère de deux triangles. Son opacité passe de 0,47 au sol à zéro à 25 cm, tandis que sa largeur augmente de 21 à 34 cm. Les pas du joueur actif utilisent le signal de contact du rendu. Le sol meuble produit de la poussière et le sable conserve au plus 72 empreintes pendant trois secondes. Ces effets ne modifient aucune donnée du match.

Les contrôles se relancent avec `node --experimental-strip-types --test tests/pieds.test.mjs`. Ils comparent la hauteur calculée par le rendu à une seconde lecture des matrices et des poids distribués dans le fichier compressé. Ils comprennent 960 mesures au repos ou lors d’une flexion de lancer, cinq allures et un extrait d’une seconde sur 24 matchs à graines fixes. Le seuil de 1 mm est la garde demandée à la correction. L’angle de déroulé est plafonné à 3,15°. Les tests des anciens modèles restent disponibles indépendamment. Les personnages du décor et leurs appuis relèvent des contrôles du public.

## Version 0.6.0

À l’échelle du jeu, un joueur avoisine 1,9 m. Le stick permet la marche à vitesse réduite. Les repères de course et sprint sont 4,35 et 5,8 m/s, réduits de 10 % en conduite. L’accélération varie de 35 à 21 m/s², le freinage de 34 à 44 m/s². Le tacle peut monter à 60 m/s². Une frappe dure 0,32 s. Le rayon de simulation vaut 18 cm et le rayon affiché en match vaut 21,15 cm.

Les pistes d’épaule, coude, poignet et buste sont chargées une fois et partagées. La pose des jambes reste calculée avec le solveur des chaussures. Les chevilles corrigent l’appui dans le référentiel du tibia. Le contact du tir est raccordé visuellement durant les premières dizaines de millisecondes, sans écrire dans la balle du moteur. Voir les [mesures par geste](mesure-appuis.md), les [gardiens](gardien.md) et la [comparaison](decisions.md).

Pour reproduire les deux séquences de mesure, lancer la commande d’en-tête de `scripts/movement-reel.mjs` avec puis sans `--legacy` après le nom du script. La caméra latérale du banc de mesure montre une course, un freinage, un aller-retour, la conduite, une passe et une frappe chargée. L’outil garde la géométrie source dans les deux vues afin de comparer les poses.

## Notes antérieures et détails de construction

Révision 0.5 du 18 décembre 2026. [La simulation](../src/match.ts) détermine les trajectoires et les contacts qui comptent pour le score. [La scène](../src/scene.ts) oriente les personnages, pilote les cheveux et les mains, puis appelle [stridePose](../src/stride.ts) et [strikePose](../src/strike.ts). Ces deux fonctions modifient la pose du modèle et gardent les coordonnées du match intactes.

## Construire une foulée

Les passages étudiés entre 6,4 et 7,4 s et entre 13,9 et 15,06 s montrent le poids du corps qui bascule, le talon qui remonte vers la cuisse et la jambe arrière qui se déplie. La course de Petit Goal reprend ces principes du mouvement avec ses propres courbes et les proportions des huit personnages. Les vidéos de référence restent hors du jeu.

1. **Démarrage et arrêt.** Une mémoire par personnage suit la vitesse, l’effort, la direction du regard et l’inclinaison du tronc. Le départ projette les épaules vers l’avant. Le freinage redresse le buste et fléchit les jambes. Les yeux précèdent les épaules dans les changements de direction. À l’arrêt, la respiration soulève légèrement les épaules, les deux semelles restent au sol.
2. **Marche et course.** La marche garde le bassin haut, le talon bas et le coude détendu. L’augmentation de vitesse allonge l’appui arrière et amplifie le repli du talon. Les deux jambes sont séparées d’un demi-cycle. Chaque jambe effectue environ 2,17 cycles par seconde à 5,8 m/s en course libre.
3. **Appui.** La chaussure et le tibia sont solidaires dans [le modèle GLB](../public/models/players.glb). La courbe convexe de la semelle fournit la hauteur du genou en fonction de son angle. L’intégrale de cette hauteur décrit le roulement au sol. Les tables sont préparées une fois tous les 0,005 radian. La fonction `solve` cherche l’intersection avec le cercle décrit par la cuisse en gardant l’appui dans le repère du terrain. Si l’appui devient inaccessible, elle choisit la solution la plus proche puis libère le talon.
4. **Retour.** Après la poussée, les neuf poses de `thighArc` et `calfArc` règlent séparément le recul de la cuisse, le repli du talon, la projection du genou puis le retour du pied. L’interpolation est cubique. Le geste se fond progressivement dans l’appui suivant. Une vérification du profil de semelle évite à la pointe de s’enfoncer quand le bassin est bas.
5. **Bras.** Le bras opposé au genou passe vers la poitrine. L’autre main dépasse le bassin en arrière, coude plus ouvert. L’épaule se soulève, puis l’avant-bras change de direction avec un léger retard. Les huit profils de `style` font varier l’amplitude, le retard et l’ouverture. La scène dose la fermeture des doigts via le morph `Grip` de chaque avant-bras.

Un déplacement instantané, un autre joueur ou une interruption prolongée réinitialisent la mémoire des appuis. Le septième argument de `stridePose` peut fixer une phase en cycles pour [les célébrations](celebrations.md). Une pose isolée laisse intacts les appuis du match.

## Conduire et frapper

Les huitième et neuvième arguments de `stridePose` reçoivent le ballon monde et `Match.dribblePhase` en radians. À pleine course, la correction de cadence rapproche progressivement le pied libre du moment où le joueur rattrape la balle. La correction tient compte du demi-cycle de décalage entre les pieds. À faible vitesse, la marche reprend sa cadence propre.

Le solveur `aimToe` vise le bord de la balle dans le repère de la chaussure. La cible dépend de la distance latérale, de la hauteur de la pointe et du rayon visible de 21,15 cm. La loi des cosinus détermine la position du genou et l’inclinaison du tibia sans changer la longueur des segments. L’influence de la balle disparaît avant le prochain appui. Après une perte de balle, la dernière cible locale s’estompe en quelques centièmes de seconde.

Pour le tir et la passe, la course de base continue pendant les 320 ms du geste. Une charge immobile prépare un grand armé. En mouvement, l’armé est limité pour conserver la course. Aïcha et Mélissa privilégient le pied gauche. Lors d’une passe sans armé, la jambe déjà avancée peut prendre le relais. Le geste mémorise la pose de départ et estime le point de libération avec la position et la vitesse du ballon au premier échantillon. L’autre pied se cale au sol. Les épaules tournent, la jambe traverse sa cible puis le bras opposé revient après le bassin. La montée et le déport de la chaussure changent selon la frappe spéciale. Une correction relève le genou si le mélange des poses fait passer la semelle sous le terrain. Le penalty conserve son propre élan dans la scène.

## Contrôles

Depuis la racine du projet, lancer les contrôles de mouvement et de cadrage.

```sh
node --experimental-strip-types --test tests/stride.test.mjs
./node_modules/.bin/tsc --noEmit
```

Les [tests](../tests/stride.test.mjs) reconstruisent les pivots du GLB et relisent les sommets des chaussures. Mesures sur deux secondes de sprint libre de LN à 5,8 m/s et 60 images par seconde.

| Mesure | Résultat arrondi |
| --- | --- |
| Temps d’appui par pied | 28 % |
| Hauteur maximale du genou | 69,5 cm |
| Hauteur du pied le plus bas au sommet de l’envol | 7,5 cm |
| Avancée maximale de la pointe | 51 cm |

En ligne droite à 120 images par seconde, un même sommet qui reste en contact doit glisser de moins de 5 mm par image et de 3 cm cumulés pour les deux chaussures en deux secondes. Le test de conduite isolée utilise la vraie loi de déplacement de la balle à 120 Hz. À 5,2 m/s sur trois secondes, selon le personnage et le rythme d’affichage de 30, 60 ou 120 images par seconde, il relève onze à douze rapprochements à moins de 2,35 cm de la surface visible. Les essais de frappe vérifient le pied d’appui, le passage de la pointe près du point de libération, le prolongement du geste et la reprise de course pour les huit personnages.

Ces mesures concernent un terrain horizontal. Un changement de direction extrême ou une collision peut déplacer un appui. L’abandon du ballon et le début du geste dépendent de la fréquence d’affichage. Le contact visuel reste une approximation, particulièrement lorsque la balle est déjà partie au premier échantillon. Une future séparation de la cheville demandera de revoir le profil et les angles de retour.

## Prompt 6 · Arrêts, demi-tours et pieds tenus

Le solveur d'appuis et l'ancrage des semelles sont gardés. Le prompt 6 leur ajoute ce qui suit, sans changer ni les vitesses, ni les collisions, ni l'instant des contacts avec le ballon : tout part de la position et de la vitesse calculées par `Match`. Les constantes sont nommées entre parenthèses ; les mesures viennent de `node --experimental-strip-types --test tests/pieds.test.mjs`, relevé du 19 décembre 2026.

- **Jambe au bout de sa longueur** (`APPUI`, `src/sole.ts`). Une jambe n'est jamais tendue au-delà de 99,2 % de sa longueur : quand l'appui est plus loin, le pied roule sur l'avant-pied (talon levé) ou sur le talon, jusqu'à 40°, au lieu d'étirer la cheville.
- **Rassemblement à l'arrêt** (`PAS`). Après l'arrêt, les pieds restent 0,22 s où le freinage les a mis, talon arrière levé. Puis un pied resté à plus de 15 cm de sa place la rejoint en un pas de 0,2 s, levé de 38 mm, un pied à la fois.
- **Appui déplacé pendant qu'il est tenu** (`REPRISE`). Quand la foulée déplace un appui tenu (demi-tour, départ arrêté, joueur poussé), le pied le rejoint en un pas de 0,1 s, levé de 22 mm, au lieu de sauter de 10 cm en une image.
- **Suite du mouvement** (`FREIN`, `ELAN`, `src/stride.ts`). La vitesse perdue laisse une trace de 0,8 s : bassin abaissé de 12 cm et dos cabré pour un arrêt à pleine vitesse. Le départ laisse une trace de 0,3 s : bassin abaissé de 3,5 cm, buste plongé de 6°. Accroupi, les genoux s'écartent de 5 cm (`GENOUX`).
- **Demi-tour sur pied d'appui** (`VOLTE`). Il se déclenche quand le joueur freine à plus de 22 m/s² pendant que le cap voulu s'écarte de plus de 0,15 rad. Le pied en l'air se plante au point d'arrêt prévu (v²/88 + 5 cm devant, 22 cm sur le côté du virage, pointe tournée de 70°). Le corps ne tourne que de 35° pendant le freinage, puis pivote en 0,16 s sur ce pied quand la vitesse s'inverse ; le pied d'appui tourne sur l'avant-pied, l'autre pied passe autour, et le pied d'appui part en dernier.
- **Genoux de leur côté** (`GENOU`, `HANCHE`). Un genou reste à 7,5 cm au moins de l'axe du bassin, de son côté : sinon la jambe tourne autour de l'axe hanche-cheville, ce qui ne déplace pas la cheville. La cuisse ne suit la rotation du pied que jusqu'à 35° vers l'intérieur et 45° vers l'extérieur ; au-delà, la cheville prend le reste.

| Geste, couche corps active | Images | Semelle posée | Glissement par image (pire) | Cheville étirée de plus de 2 cm | Talon ou pointe levés |
| --- | ---: | --- | --- | ---: | ---: |
| Repos | 14 302 | 0,8 à 1,0 mm | 0,01 mm (4 mm) | 0 | 0 % |
| Marche | 11 370 | 0,8 à 1,0 mm | 0,44 mm (9 mm) | 4 | 1 % |
| Course | 44 766 | 0,8 à 1,0 mm | 1,09 mm (9 mm) | 1 | 1 % |
| Sprint | 13 154 | 0,8 à 1,0 mm | 1,52 mm (9 mm) | 0 | 1 % |
| Frappe | 1 500 | 1,0 mm | 0,49 mm (92 mm) | 0 | 2 % |
| Duel | 688 | 1,0 mm | 1,24 mm (83 mm) | 0 | 5 % |
| Tacle glissé | 970 | 1,0 mm | 7,07 mm (100 mm) | 1 | 3 % |
| Touche | 1 264 | 1,0 mm | 0,00 mm (0 mm) | 26 | 17 % |
| Gardien | 27 186 | 1,0 mm | 1,41 mm (100 mm) | 0 | 0 % |

Dans chaque geste, 100 % des semelles posées sont entre −3 et +5 mm du sol. Les glissements de 83 à 100 mm au pire sont des appuis repris par la foulée ou les pas chassés du gardien, pas des pieds qui patinent pendant un appui.

- Arrêt après sprint, 16 cas : 24 pas de rassemblement, dernier pied reposé 0,58 s après l'arrêt au plus, pied levé de 38 mm au plus, cheville étirée de 3,5 mm au plus, jamais deux pieds en l'air.
- Demi-tour synthétique (vitesse inversée en 0,08 s), 18 cas : un pied posé pendant la rotation dans 11 cas (2 avant le tour de corrections) ; pied tenu déplacé de 9 mm au pire, tourné de 6° par image au plus.
- Demi-tour du jeu, 4 cas de la simulation : pied d'appui posé pendant 100 % du pivot, glissement de 3,2 à 4,2 mm au pire, cheville étirée de 6,9 mm au plus, corps en retard de 44 à 61° sur le cap pendant le freinage.

Ce qui reste : à la touche, la cheville est étirée de plus de 2 cm sur 26 images sur 1 264 ; au demi-tour, quand le pied d'appui est planté à 22 cm sur le côté et que le corps pivote de 180°, les pieds peuvent finir croisés ([tenues.md](tenues.md#traversées-en-match)). Les prises en caméra fixe (`appuis-*`, [renders/README.md](renders/README.md#personnages-prompt-6)) servent à juger le glissement à l'œil.
