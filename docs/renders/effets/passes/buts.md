# Passes de la famille « buts » : buts, célébrations et tribune

Journal des passes jugées sur images. Les images de travail viennent du [banc](../README.md), en 960 × 540, depuis une copie isolée du dépôt (dernier commit des autres familles + fichiers de travail de celle-ci) tant que les cinq familles s'écrivent en même temps. Les décisions d'art et de code que la mission laissait ouvertes sont à la fin.

## Passe 1 · poser les effets

Regardé : `but-ordinaire`, `but-speciale`, `but-combo-equipe` et le nouveau moment `but-decisif`, six instants chacun (`goal+0.08`, `+0.17`, `+0.3`, `+1.0`, `+1.8`, `+2.6`), de nuit à Biyem-Assi et Douala, de jour à Kribi et Londres ; plus quatre séries intermédiaires pendant le réglage.

Posé dans `src/vfx/familles/buts*.ts` : éclatement en quatre paliers, fête (confettis, serpentins, étoiles, marques, glissade), tribune par stade, force du tir dans le filet, variante de célébration partagée. L'ancien calque 2D (`src/vfx/calque/buts.ts`) est vide.

Défauts vus et corrigés pendant la passe :

- **Anneaux flous.** Premier jet : un grand anneau `ANNEAU` de 3,5 m dans le plan du but. Étiré cinq fois, il devient un beignet flou qui écrase l'image. Remplacé par un anneau épais court (0,9 → 2 m, 0,16 s) et une couronne de dix arcs `ONDE` de 66 cm qui s'écartent : net à toute taille.
- **Éclair absent.** Le cœur additif de 2,6 m dépassait le plafond de surface additive (20 % de l'écran) et le moteur l'écartait. Ramené à 1,35 m (0,9 m en Économie).
- **Gerbe invisible.** Les éclats partaient droit vers le fond, cachés par l'étoile puis trop petits. Ils partent maintenant en couronne dans le plan du but, poussés vers l'arrière, deux fois plus gros.
- **Ballon mordu en lucarne.** Sur le filet même, l'onde passait devant le ballon quand la poche l'emmène 50 cm plus profond et que la caméra est de biais (essai `rien de l’éclatement…`). Toutes les pièces naissent maintenant à 95 cm derrière le ballon le long du rayon caméra → ballon, et s'ouvrent dans le plan du but : aucune n'est plus près du terrain que lui.
- **Confettis trop petits et trop rares.** 15 à 24 cm répartis sur 13 m : dix pixels, comme l'ancien calque. Passés à 24–38 cm, dans un volume qui suit le champ de la caméra de célébration, avec une première volée à mi-hauteur à l'ouverture du plan.
- **Marques devant les visages.** Les motifs du club et les étoiles de signature montaient devant les partenaires. Ils sont derrière le groupe : étoiles en arc bas à 1,3 m, motifs en arche à 3 m et au-dessus des têtes.
- **Paliers confus.** Trois couronnes d'arcs de la même teinte pour un combo d'équipe : une masse verte. Chaque palier ajoute maintenant une pièce d'une autre forme (rayons, motifs, étoiles à cinq branches) et une seule couronne de plus.
- **Allocations.** Émettre à chaque image pendant trois secondes laissait 1 à 2 Ko par image (nombres emballés par V8 tant que le code est interprété) et faisait échouer l'essai du cœur sur deux minutes de match. La famille n'émet plus que trois fois par but, avec des retards : au but (tribune, éclatement en attente du contact), à 0,74 s et à 1,6 s. Entre-temps elle compte, sans rien allouer.

Reste pour la passe 2 : l'étoile et l'éclair durent 0,1 s de trop à cause de l'arrêt sur image, les bouffées de la glissade sont plus grosses que le buste du buteur, rien n'a été regardé en vue de dessus (réactions de tribune à un arrêt, un montant, un combo), ni dans les dix stades, ni en 390 × 844.

## Passe 2 · corriger ce que les images montrent

Regardé : les quatre buts à six instants avec les autres familles en place (leur dernier commit) ; `arret`, `poteau` et le départ de `but-combo-equipe` en vue de dessus (réactions de tribune) ; `celebration-glissade` à Buenos Aires (trois instants) ; `but-combo-equipe` à Naples, Buenos Aires, Tokyo et Paris ; `but-ordinaire` de nuit à Buenos Aires et Tokyo.

- **Étoile et éclair trop longs.** L'arrêt sur image du but gèle aussi l'horloge des effets : l'étoile blanche restait 11 images, l'éclair 0,18 s. Leur vie propre passe à 0,07 s et 0,05 s : cinq images tenues, puis trois à quatre.
- **Glissade.** Les bouffées montaient jusqu'aux avant-bras du buteur. Un tiers plus petites, plus basses, freinées plus tôt ; le choc des genoux garde son onde courte au sol.
- **Tribune hors champ.** Constat sévère : le buteur fête près du milieu du terrain, du côté où il a marqué, donc devant les supporters *adverses*. La moitié de tribune qui réagit est presque toute à gauche du cadre. Deux corrections : le camp qui réagit se serre vers la ligne médiane, comme un kop (douze places les plus proches du milieu), ce qui met deux à quatre drapeaux et un fumigène dans le plan ; et les papiers du public se mêlent à la pluie de confettis autour du buteur, avec la forme et les teintes du stade (papelitos blancs et bleu ciel à Buenos Aires, pétales roses à Tokyo, losanges de pagne à Douala…). L'ambiance du stade se lit ainsi dans le plan de célébration lui-même.
- **Vue de dessus.** La rangée de spectateurs est une bande de vingt pixels sous le tableau de score : drapeaux et fumigènes d'un arrêt, d'un montant ou d'un combo d'équipe y sortent du cadre par le haut. Les papiers sont lancés un peu plus loin vers la touche (sans jamais entrer sur le terrain : essai) pour qu'il en reste quelque chose ; ces réactions se voient surtout en vue trois quarts et de côté. Je ne les ai pas rendues plus fortes : pendant le jeu, la tribune ne doit pas attirer l'œil.
- **Marque d'arrivée des spéciales sur le ballon.** Vu sur `but-speciale` et `but-combo-equipe` : l'anneau blanc et le sceau de la famille « spéciales » se posent devant le ballon dans le filet, à l'instant même de l'éclatement. Ce n'est pas un effet de cette famille : signalé à l'orchestrateur.
- **Buts de séance.** La famille « penalties » laisse à celle-ci l'éclatement d'un but vu en direct, et le reconnaît au son du but demandé au contact. L'ordre des familles garantit qu'elle le voit dans la même image.

Reste pour la passe 3 : 390 × 844, comparaison jour et nuit, minutage sur clips entiers, les dix stades, documents.

## Passe 3 · minutage, hiérarchie, nuit, petit écran

Regardé : `but-ordinaire` du palier B, en vue trois quarts 960 × 540 et en 390 × 844 tactile, de nuit à Paris (`goal+0.1`, `+0.25`, `+2.0`) ; les mesures sous Node des quatre paliers dans trois stades et les deux qualités ; l'essai du cœur sur deux minutes de match, cette famille seule puis toutes ensemble.

- **Étoile décentrée.** En 390 × 844 comme en vue trois quarts, le ballon sortait du trou de l'étoile dès que le filet l'emmenait : la visée prenait le ballon au contact et la caméra de filet à mi-course. Calcul de l'écart apparent ballon–étoile sur quatre tirs et cinq instants : jusqu'à 53 cm à 0,15 s. La visée prend maintenant le milieu de la poche (22 à 30 cm plus profond selon la cage) et la caméra au tiers de sa course : 21 cm au plus du contact à 0,3 s, pour un trou de 40 cm de rayon.
- **Petit écran.** En 390 × 844 l'étoile occupe la largeur de l'écran pendant l'arrêt sur image, le ballon reste entier au centre ; les confettis font 8 à 14 px et restent des rectangles lisibles (taille × 1,15 en portrait). Rien à réduire : le jeu est arrêté.
- **Nuit.** Les effets ne sont pas éclairés par la scène : de nuit ils ressortent plus que de jour. Jugé juste pour un but (c'est le sommet) ; l'éclatement prend la teinte du club la plus claire quand le primaire est presque noir (Londres, Dschang), sinon il se perdrait sur le ciel. Les flashs de téléphone n'existent que la nuit : vu à Tokyo, un éclat blanc de 50 cm dans la rangée, jamais deux dans la même seconde.
- **Hiérarchie.** Formes, surface et durée de l'éclatement strictement croissantes d'un palier au suivant ; particules cumulées et surface de la séquence entière aussi ; un but ordinaire dépasse en pointe, en cumul et en surface le combo d'équipe du banc mesuré jusqu'à son but exclu (essais). Avec les autres familles en place, le but sur spéciale reçoit en plus la marque d'arrivée de la famille « spéciales », posée sur le ballon : à corriger chez elle.
- **Minutage.** Contact à 0,065 s (essai : l'éclatement devient visible à moins de 0,02 s du contact, le son part à la même image) ; étoile blanche cinq images tenues puis 0,07 s ; retombée du but ordinaire finie à 0,52 s après le contact ; rien ne vit à 3,45 s (essai).
- **Mesures** (famille seule, but à Naples, la tribune la plus chargée) : en qualité Élevée, 154 particules en pointe pour un but ordinaire, 195 sur spéciale, 255 sur combo d'équipe, 337 pour un but décisif (plafond 640) ; en Économie 82, 97, 128 et 169 (plafond 224), aucune refusée. Surface additive au plus 7,3 % de l'écran en Élevée (plafond 20 %) et 3,2 % en Économie (plafond 9 %), pendant un dixième de seconde.
- **Allocations.** Sur le match de deux minutes de l'essai du cœur (quatre buts), cette famille seule laisse 12 images « sales » sur 7 200 (0,17 %, limite 0,5 %) : ses deux volées par but. Toutes familles réunies, l'essai échoue (27 % d'images propres) : voir les demandes au cœur dans le rapport, dont `len()` de `build.ts`, qui alloue un nombre par particule étirée, orientée ou posée dans un plan.

## Passe 4 · allocations, après la mesure de l'orchestrateur

Mesure reçue (méthode de l'essai n° 14 du cœur, famille seule) : 614 Ko sur deux minutes, des images de 40 Ko à chaque volée. Ce n'était pas une structure créée en jeu mais le prix d'un émetteur froid : V8 laisse interprété un code qui ne tourne que quelques fois par partie, et un code interprété emballe chaque nombre flottant (environ 400 octets par particule). Une mise à chaud au premier match (160 tours de chaque émetteur, 56 ms) a été essayée puis abandonnée : le compilateur n'optimisait que trois fonctions sur douze et les déclassait au premier appel réel (« wrong call target », « wrong map »).

Solution retenue : les **partitions** (`buts-partitions.ts`). Chaque effet est composé une fois par clé dans une réserve d'atelier, à l'origine du repère, avec des marqueurs à la place des teintes, puis gardé dans un `Float32Array`. En jeu on le rejoue par copie : origine, retournement le long de X (camp), retard, dérive, taille, teintes de la palette, motif du club. La boucle qui rejoue tourne à chaque image sur une partition factice de quatre pièces, dans l'atelier : elle reste compilée.

- Mesure de l'orchestrateur après correction, famille seule : 99,83 % d'images propres (limite 99,5 %), 49 Ko au total (objectif < 100 Ko), 4 Ko hors images de moment, plus grosse image 480 octets (limite 8 Ko), 531 octets en moyenne par image de moment.
- Essai `une partition rejouée vaut l’effet composé sur place` : mêmes pièces, champ par champ, des deux côtés du terrain ; un arc retourné s'écarte toujours du centre et bombe vers l'extérieur.
- Ce que cela change à l'image : deux variantes par clé (rang du but pair ou impair) au lieu d'un tirage par but ; les décalages le long du rayon caméra → ballon propres à chaque pièce (± 15 cm de côté) disparaissent, toutes suivent celui de l'étoile.
- Demandes de l'orchestrateur traitées en même temps : le camp d'une réaction de tribune ne se lit plus sur le dernier tireur (non transmis à l'invité) mais sur le côté du terrain et sur `m.rush.team` ; les essais passent par les vrais événements `rush` et `combo` ; le comportement sur les buts de séance n'a pas changé (le son du but part toujours au contact, c'est lui que la famille « penalties » guette).

## Clips « après »

Filmés depuis le dépôt, toutes familles en place, après la passe 4 : [`apres/A/buts`](../apres/A/buts) (quatre buts), [`apres/A/celebrations`](../apres/A/celebrations) (les cinq variantes), [`apres/stades`](../apres/stades) (l'éclatement à 0,27 s dans les dix stades, de jour et de nuit) et les planches `apres/planches/but-*.webp`.

| Clip | Stade | Particules en pointe | Ballon couvert pendant le jeu (max, moyenne) |
| --- | --- | ---: | --- |
| `but-ordinaire` | Biyem-Assi, nuit | 108 | 0,9 %, 0,04 % |
| `but-speciale` | Douala, nuit | 166 | 70 %, 3,2 % |
| `but-combo-equipe` | Kribi, jour | 254 | 97 %, 3,8 % |
| `but-decisif` | Tokyo, nuit | 331 | 0,9 %, 0,04 % |
| `celebration-glissade` | Tokyo, nuit | 140 | 2,8 %, 0,3 % |
| `celebration-poing-leve` | Londres, jour | 111 | 0 % |
| `celebration-avion` | Rio, nuit | 128 | 1,8 %, 0,2 % |
| `celebration-pas-croises` | Biyem-Assi, jour | 108 | 1 %, 0,1 % |
| `celebration-en-cadence` | Douala, jour | 130 | 1,8 %, 0,2 % |

La mesure de couverture ne porte que sur le jeu (`m.phase==='play'`), donc avant le but : les 70 % et 97 % de `but-speciale` et `but-combo-equipe` viennent du sillage de la spéciale et des marques du combo d'équipe, pas de cette famille (qui ne dessine alors que la tribune, hors du terrain). Aucune particule refusée dans les neuf clips.

Jugement sur les clips et les vingt images de stades : l'étoile blanche est tenue sur l'arrêt sur image avec le ballon dans son trou ; à 0,27 s le ballon a glissé d'une vingtaine de centimètres vers le bord du trou mais reste entier devant tout ; l'anneau épais est encore lourd à cet instant dans les dix stades (il meurt deux images plus tard) ; de jour (Londres, Douala, Biyem-Assi) confettis, drapeaux et fumigène se lisent sans manger les visages ; à Rio de nuit les serpentins jaunes ressortent bien. Défaut vu et laissé : l'image `goal+0.08` du banc montre parfois un tampon périmé pendant l'arrêt sur image (le banc rend lui-même pendant que la scène sort tôt) ; ce n'est pas le jeu.

## Décisions prises sans consigne

| Sujet | Décision | Raison |
| --- | --- | --- |
| But décisif | Séance : le tir marqué qui la clôt. Match chronométré : dans les 30 dernières secondes, le but qui égalise ou donne un but d'avance. « 2-0 du dimanche » : le 2-0. Formats au score : le but qui termine. Jamais à l'entraînement. | Tout se lit dans l'instantané réseau (`score`, `time`, `shootout`, `penaltyScore`, `penaltyShots`) ; un but qui réduit l'écart ou creuse un match plié ne change pas l'issue. |
| Paliers cumulés | Un but décisif porte aussi les pièces du but sur spéciale et sur combo d'équipe, aux couleurs du club. | « Chaque palier ajoute un élément que le précédent n'a pas » : la comparaison stricte des formes, surfaces et durées reste vraie quel que soit le but. |
| Où naît l'éclatement | À 95 cm derrière le milieu de la poche du filet, le long du rayon caméra de filet → ballon, puis dans le plan du but. Pas sur le filet lui-même. | Sur le filet, l'onde passait devant le ballon en lucarne. La caméra de filet se déduit du match (formule de `scene.ts`), donc la position est la même sur les deux appareils. |
| Grand anneau | Remplacé par une couronne de petits arcs. | Une case d'atlas de 128 px étirée sur 3 m est floue : contraire au style. |
| Teintes | Éclatement : la plus claire des deux teintes du club, et pour appoint la signature du buteur (spéciale) ou l'autre teinte du club. Or `#ffcc33` réservé au but décisif, étoile à cinq branches réservée à lui. | Lisibilité de nuit ; un marqueur que les paliers inférieurs n'ont jamais. |
| Émission | Trois fois par but, avec des retards, et par copie d'une partition composée une fois par clé. | Un émetteur rare reste interprété par V8 et alloue ses nombres. La fête est posée d'avance ; le centre suit le buteur qui glisse (loi de `celebration.ts`). |
| Hasard | Générateur propre à la famille (même algorithme que `rng.ts`), tiré par paquets dans un tableau typé, semé par la clé de la partition ; deux variantes par clé. | Une partition doit être la même sur les deux appareils sans rien transmettre. Ni `Math.random`, ni le générateur du match. |
| Âge du but | Compté par la famille sur l'horloge des effets, rattrapé de la durée de l'arrêt sur image qu'elle demande. | `ctx.goal` vaut une constante dans les essais du cœur ; l'horloge des effets s'arrête pendant l'arrêt sur image. |
| Tribune | Places recalculées d'après la règle de `supporters.ts`, sans importer `crowd`. | `crowd` n'est rempli qu'au rendu : sous Node il ne contient que des zéros. |
| Kop | Le camp qui réagit se serre vers la ligne médiane. | La caméra de célébration regarde le milieu du terrain ; l'autre bout de la tribune est hors champ. |
| Papiers du stade dans la fête | Un confetti sur deux à cinq prend la forme et les teintes du stade. | Sans cela l'ambiance propre au stade ne se voyait presque jamais dans le plan de célébration. |
| Réactions en jeu | Arrêt : camp du gardien, niveau 0,55, 1,2 s. Montant : camp du tireur, 0,4, 0,9 s. Combo d'équipe : son camp, 0,7, 1,5 s. Rien n'entre sur le terrain. | La tribune ne doit pas attirer l'œil pendant le jeu. |
| Flashs de téléphone | La nuit seulement, un par seconde au plus de la part de la tribune. | Laisse à l'éclair du but l'autre moitié de la limite commune de deux par seconde. |
| Séance de tirs | L'éclatement part droit vers le fond ; confettis devant la cage pour le seul tir qui gagne la séance. | Pas de plan de célébration en séance ; la famille « penalties » laisse à celle-ci les buts vus en direct. |
| Filet | Force 0 à 1 d'après la vitesse du ballon à l'image d'avant le but (8 à 26 m/s) ; à 0,5 l'animation est celle d'avant. | Les essais du filet restent verts sans les toucher ; la vitesse est dans l'instantané réseau. |
| Variante de célébration | Tirage déduit du rang du but, du buteur, du camp et de l'instant ; variante précédente ignorée au premier but du match. | Deux appareils qui n'ont pas joué le même match avant doivent quand même voir la même première danse. |
