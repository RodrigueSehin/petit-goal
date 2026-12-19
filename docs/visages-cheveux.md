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
4. Visage animé : yeux dans l’orbite (globe 11 mm derrière les paupières, paupière à tranche, ombre portée sur le blanc), six bouches sculptées par `scripts/bouche.mjs` et choisies selon l’action par `src/expression.ts` (repos fermé, souffle en course, lèvres pincées à la frappe, grimace au tacle et au plongeon, rire à la célébration, moue après un but encaissé) ; détail et mesures dans `docs/tenues.md`, section « Visage et cheveux ». Les dents des bouches ouvertes se lisent gris foncé sur les visages 3 et 6, aux peaux les plus foncées : leur couleur suit l’éclairage du visage.
5. Les huit coiffures d’origine restent disponibles à leurs emplacements de départ. Ailleurs, `src/haircuts.ts` construit les volumes opaques dans le repère de la tête. Les nattes suivent des rangées, les tresses et locks des tubes effilés. Des boucles saillantes et des variations de rayon brisent la silhouette de l’afro. Les douze familles de coupes utilisent chacune le même emplacement de rendu. Une nouvelle coiffure remplace la précédente quand le club change. Les deux ressorts de la scène modulent le rebond selon la coupe.

La lecture du [guide Code My Crown, Dove et Open Source Afro Hair Library](https://hive-beta.unilever.com/files/code-my-crown-dove-unilever-guide.pdf) a guidé le dessin des mèches et de leurs silhouettes. Les maillages sont produits pour Petit Goal.

## Ce qui reste à contrôler

La variation des profils se fait dans PlayCanvas pour éviter d’embarquer 44 corps supplémentaires. Une coupe sur une autre base peut garder des détails de la coiffure courte du modèle. Les cheveux actuels utilisent des volumes opaques et les deux ressorts communs. Le travail sur les cartes de fibres et leurs normales précalculées dans Cycles, les chaînes de ressorts par mèche et les collisions aux épaules reste à faire.

Les tests de `tests/squads.test.mjs` contrôlent le nombre de profils, les teintes, les limites des maillages et le retour aux tampons initiaux sur le modèle compressé. Ils ne mesurent ni la durée GPU ni le scintillement. Vérifier de face et de dos les coupes longues à pleine course, les profils extrêmes des visages pendant la parole et les onze palettes en transition jour-nuit sur téléphone.
