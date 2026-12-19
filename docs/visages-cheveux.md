# Des visages pour les onze équipes

Les [44 profils](equipes.md) partagent huit emplacements du modèle Blender. Les données de `src/squads.ts` associent à chaque personne une carnation, une couleur de cheveux, une coupe et une carrure. Les paramètres de visage découlent d’une graine stable par personne. La teinte ne détermine ni la morphologie ni les qualités de jeu.

## Silhouettes de Yaoundé

| Personnage | Coupe | Mouvement recherché |
|---|---|---|
| LN | Taper | Dégradé près du crâne, dessus court |
| Aïcha | Chignon | Volume rassemblé avec une petite inertie |
| Yvan | Vanilles | Pointes légèrement décalées dans les changements de direction |
| Loïc | Afro naturel | Masse irrégulière et contour souple |
| Mélissa | Tresses | Retard plus marqué au freinage |
| Brice | Boucles | Rebond intermédiaire |
| Nono | Crête | Ligne haute relativement stable |
| Grâce | Couettes | Deux volumes de part et d’autre de la tête |

## Du modèle au match

1. Le jeu lit une fois les positions et couleurs des sommets dans le GLB. Quand l’affiche change, `src/appearance.ts` repart toujours des valeurs d’origine pour conserver les détails après plusieurs échanges de camps.
2. Dix réglages locaux font varier le crâne, la mâchoire, les pommettes, le nez et son arête, les lèvres, la largeur de bouche, les oreilles, les paupières et la ligne des sourcils. Le diamètre de base des yeux reste commun. Le poids des os et les déformations des expressions sont conservés. Les quatre carrures modulent surtout les épaules et le haut du corps pour respecter la hauteur des appuis.
3. Les huit tenues historiques en position initiale gardent leurs teintes de modèle. Les autres sont repeintes en distinguant les pigments du coton de ceux de la peau. Le relief des plis sert aussi aux motifs des équipes. La palette de peau des nouveaux effectifs part des teintes Monk indiquées dans le cahier des charges et les réchauffe dans la palette du jeu. Le matériau de `src/ink.ts` ajoute des ombres chaudes et un reflet sur le bord des boucles.
4. Visage animé : yeux dans l’orbite (globe 11 mm derrière les paupières, paupière à tranche, ombre portée sur le blanc), six bouches sculptées par `scripts/bouche.mjs` et choisies selon l’action par `src/expression.ts` (repos fermé, souffle en course, lèvres pincées à la frappe, grimace au tacle et au plongeon, rire à la célébration, moue après un but encaissé) ; détail et mesures dans `docs/tenues.md`, section « Visage et cheveux ».
5. Les coiffures sont construites à l’exécution par `src/haircuts.ts` et `src/cheveux/`, dans le repère de la tête, puis posées sur chaque crâne avec la déformation du visage. Une nouvelle coiffure remplace la précédente quand le club change.

La lecture du [guide Code My Crown, Dove et Open Source Afro Hair Library](https://hive-beta.unilever.com/files/code-my-crown-dove-unilever-guide.pdf) a guidé le dessin des mèches et de leurs silhouettes. Les maillages sont produits pour Petit Goal.

## Cheveux

### Familles

| Famille | Construction | Mouvement |
|---|---|---|
| Afro, boucles | masse de 46 à 52 touffes inégales (35 à 74 mm) sur une coque, frisottis sur cartes au bord | un os, frémissement (butée 1,5° et 2,6°) |
| Chignon, couettes | pompons de touffes sur une boule | un os par pompon (butées 10° et 24°) |
| Tresses, queue | 13 tresses ou 12 mèches qui passent par l’attache puis pendent ; la queue se resserre à l’attache (6 cm), s’ouvre puis s’effile | 6 et 5 chaînes de 3 os (butées 58° et 55°) |
| Locks | 28 mèches de calibres inégaux, bouts ronds, en rangs décalés | 6 chaînes de 3 os (butée 46°) |
| Vanilles, crête | 22 torsades à deux brins qui rayonnent du sommet, sur le chemin des coiffures d’origine (21a26ac) : gerbe large qui retombe (vanilles), étroite d’avant en arrière (crête) | vanilles : 9 chaînes de 2 os, butée 18° ; crête immobile |
| Court, taper | petites touffes couchées sur le dessus ; taper : 25 mèches hautes jetées vers l’avant | immobiles |
| Nattes collées | 13 rangées en arcs du front à la nuque | immobiles |

### Calotte et teintes

La calotte du maillage de tête est repeinte par coupe (`cuirChevelu`, `src/cheveux/crane.ts`). Toutes les coupes la gardent pleine et sombre jusqu’à la lisière, comme le modèle d’origine, sauf le taper. La teinture d’un profil est ramenée sur le crâne au niveau du pigment du GLB (luminance 0,0165 avant éclaircissement) et, moins fortement, sur les mèches (0,028 au plus) : une teinture rousse ou magenta se lit dans les mèches et les reflets, la tête reste foncée.

### Dégradé du taper

La calotte du GLB n’a qu’un rang de sommets tous les 25 à 70 mm (150 mm sur les têtes de base féminines, emplacements 1, 4 et 7) et des rainures sculptées. Le fondu est donc porté par un voile : une grille de 23 colonnes et 12 rangs posée à 3 mm du crâne, des tempes à la nuque, de 12 mm sous la lisière à 62 mm au-dessus, rangs de 4 à 16 mm, collée de plus près au-dessus des oreilles. Couverture de cheveux ras (`fonduTaper`, `src/cheveux/crane.ts`) : la peau à 9 mm sous la lisière, 30 % à 3 mm sous elle, 55 % à 4 mm au-dessus, 75 % à 15 mm, 92 % à 30 mm, pleine à 40 mm, avec un grain de ±13 %. Il n’y a donc plus de bande couleur peau : le fondu se joue sur les derniers millimètres de la nuque et des tempes. Le voile n’a pas de coque d’encre et ses sommets portent une fibre de −2 : le shader l’éclaire comme la peau. Ses bords plongent de 8 mm sous la surface.

### Chaînes, collisions, cartes

Les chaînes sont simulées à 120 Hz (`src/cheveux/chaines.ts`) : inertie, frottement de l’air, rappel vers la pose de repos, pesanteur stylisée, butée angulaire, collisions avec le crâne, le cou, les épaules et le haut du dos. Les nœuds sont créés sous le nœud Hair ; la coiffure est skinnée par le moteur. Au plus 18 nœuds par joueur. Les cartes de mèches (atlas 256 × 256 dessiné à l’exécution, 8 vignettes) sont découpées par alpha-à-couverture, deux faces, sans tri.

### Niveau léger

Au-delà de 26 m ou sur téléphone à quatre cœurs logiques ou moins, les cartes sont masquées. Les chaînes, la masse, le voile et la coque d’encre restent.

### Mesures

1 330 à 2 422 triangles hors coque (taper, voile compris), 0 à 18 nœuds, 0 à 31 cartes. Pointe d’une tresse : 0,215 m de retard au départ, 0,049 m de traîne en course, 0,303 m de dépassement au freinage, revenue au repos 6 s après l’arrêt. Sur 15 840 poses de gestes et les 44 implantations, les cheveux restent à 53,6 mm au moins du maillot des épaules. Simulation des huit coiffures à chaînes les plus chargées : 0,041 ms par image sur le poste de travail (rendu logiciel, deux cœurs). Tests : `tests/cheveux.test.mjs`, relevé du 19 décembre 2026.

## Ce qui reste à contrôler

La variation des profils se fait dans PlayCanvas pour éviter d’embarquer 44 corps supplémentaires. Une coupe sur une autre base peut garder des détails de la coiffure courte du modèle. La calotte reste celle du modèle (casque anguleux, rainures sculptées) sous toutes les coupes sauf dans la bande du taper. Les touffes crépues gardent des facettes de près. Les vanilles bougent peu (butée 18°, étirement maximal des arêtes × 1,46) : les mèches éloignées des guides suivent moins. Le frémissement de l’afro (butée 1,5°) ne se voit pas sur les prises. L’alpha-à-couverture des cartes n’a été vu qu’en rendu logiciel, jamais sur un processeur graphique de téléphone ou d’ordinateur.

Les tests de `tests/squads.test.mjs` contrôlent le nombre de profils, les teintes, les limites des maillages et le retour aux tampons initiaux sur le modèle compressé. Ils ne mesurent ni la durée GPU ni le scintillement. Vérifier de face et de dos les coupes longues à pleine course, les profils extrêmes des visages pendant la parole et les onze palettes en transition jour-nuit sur téléphone.
