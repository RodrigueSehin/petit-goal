# Famille « spéciales » : choix et passes

Journal de la refonte des effets des 44 spéciales (prompt 7, section 7.1). Chaque passe est jugée sur des images du [banc de tournage](../README.md), en 960 × 540 et vue de dessus sauf mention. Les preuves gardées sont dans [speciales/](speciales/).

## Choix de direction et de code

| Choix | Raison |
| --- | --- |
| La famille des gardiens se définit par le poste (`role==='Gardien'`), pas par `kind==='keeper'`. | Le catalogue compte 7 gestes de genre `keeper` et 4 relances de genre `pass` tenues par des gardiens (Flèche, Cloche, Rinvio a giro, Bowling). La mission parle de 11 spéciales de gardien et de 33 de champ : c'est le compte par poste. Les relances n'ont donc ni ruban ni étoile. |
| Une relance de gardien laisse des **balises au sol** sous la trajectoire, pas un sillage en l'air. | Une relance sans aucun signe ne se lirait pas comme une spéciale. La balise est posée, défensive, et ne ressemble pas à une frappe. Les gardiens écrivent au sol et autour de la cage, les joueurs de champ écrivent en l'air derrière le ballon. |
| Skid et Clear (appuis) gardent un sillage de champ, même joués par le relais du gardien. | La signature affichée est celle de l'appui (`boostPlayer`). Le point d'impact est celui du vrai frappeur, retrouvé par `kick > 0`. |
| La visée de la Lucarne quitte le calque 2D. | Ce n'est pas une consigne d'écran : c'est un point de la cage, que le montant doit pouvoir cacher. Le calque 2D des spéciales est vide. |
| Tout ce qui est grand est **à plat au sol** (étoile de départ, anneaux, marque), le reste est **derrière le ballon**. | Le ballon, en l'air, passe devant un dessin au sol grâce à la profondeur. C'est ce qui ramène la couverture du ballon à zéro sans rapetisser l'impact. |
| La marque du joueur est posée au sol **derrière ses talons**, à 1,25 m, de la charge au départ. | Sous le joueur, son centre serait caché. Devant lui, elle serait sous le ballon. |
| Le rythme d'un semis se compte **en mètres**, pas en secondes. | Il se lit sur une image fixe et en gris, et ne dépend ni du débit d'images ni du ralenti de la galerie. |
| Le ruban est nourri par pas d'un point, plusieurs fois par image. | À 30 m/s le ballon parcourt un demi-mètre par image : avec un point par image le motif s'étirait cinq fois et le sillage faisait 7 m. |
| Le départ attend la confirmation de l'état : `boosted`, ou la recharge d'équipe repartie de 12 s. | Chez l'invité l'événement `boost` précède l'état d'un dixième de seconde, et `boostPlayer` est encore celui de la spéciale d'avant. Un tir adverse peut aussi remettre `boosted` à faux entre l'événement d'une parade et son état. La recharge est transmise et ne ment pas. |
| Les parades suivent une horloge partie du départ, bornée par `duration`. | L'invité ne reçoit pas `m.moves`. `progress` ne sert donc à aucune forme. |
| Le retard mesuré entre l'événement et son état sert aussi aux événements suivants (`save`, `goal`). | Sinon la Sortie du Wouri s'arrêtait sept images plus tôt chez l'invité. |
| Arrivée dans le but : la marque seule, sans secousse. | Le but a sa propre secousse forte, une seule fois (famille « buts »). La spéciale reste sous le but dans la hiérarchie. |
| Réception d'une passe : secousse légère. Gardien, montant, contre : secousse moyenne. | Une passe reçue n'est pas un choc. |
| Gardiens : resserrement moyen au départ, pas d'arrêt sur image. | L'arrêt sur image dit « impact ». Une parade armée n'en est pas un. |
| `catalog.ts` n'est pas touché. La table des effets est dans `speciales-table.ts`, indexée par identifiant. | Aucun risque pour les réglages de jeu. |
| `src/trail.ts` reste, sans appelant dans le jeu. | `tests/pose.test.mjs`, hors de mes fichiers, l'importe encore. À supprimer avec ce test. |
| `rays.ts` garde `measuring`, `particleCount`, `trailFrames` et devient pur. `rays(m, quiet)` rend vrai quand un sillage est dessiné et compte l'image. | Le lien de mesure continue de compter. Avec `particules` différent de 24, le vol charge la réserve de 276 petites formes de plus. |

## Passe 1 : poser les quatre temps

Regardé : `thunder` et `bend` (0,9 s, puis 0,02, 0,12 et 0,3 s après le départ), `switch`, `cut`, `turn`, `slide`, `rush`, `magnet` (0,9 s, puis 0,05, 0,3 et 0,6 s après le départ). Douala, Kribi de nuit, Tokyo de nuit, Londres, Rio.

Ce qui tient :

- **Ballon dégagé.** Couverture mesurée à 0,000 sur les 28 images de jeu, 0,010 au pire pendant la charge de `bend`. Porteur : 0,10 au pire (départ de `cut`).
- **Tirs.** Le motif se lit : l'éclair brisé de `thunder`, les lentilles vrillées de `bend`. L'étoile, l'anneau et la marque du départ sont nets et restent sous le ballon. [Image](speciales/passe1-thunder-bend.webp).
- **Passe.** `switch` : la vague et les coups de pagaie alternés au sol se lisent même caméra reculée. [Image](speciales/passe1-switch.webp).

Défauts vus, par gravité ([image](speciales/passe1-faibles.webp)) :

1. **Dribbles et glissade presque invisibles pendant le geste.** `cut` : le ruban de griffures est noir. Ses formes sont plus fines que deux traits d'encre : il ne reste que le contour. `turn` : un ruban gris de 30 cm, perdu dans l'herbe. `slide` : le joueur avance peu, le semis compté en mètres ne part jamais.
2. **Gardiens trop pâles et trop petits.** `rush` : bleu marine sur le sol bleu de Londres, on ne voit que les deux arcs crème du départ. `magnet` : un fer à cheval de 20 px, vert sur le vert de Tokyo.
3. **Couleurs sombres.** `rush`, `reach`, `chip`, `slide` ont une teinte foncée : sans rehaut clair, la forme se confond avec le sol de nuit.
4. **Marque doublée au départ.** La marque de la dernière pose de charge et celle du départ se superposent avec deux angles.
5. **Anneau de préparation maigre.** Il se lit, mais pas à la hauteur d'un palier 3.
6. Premier jet du ruban : un point par image, donc un sillage de 7 m au motif étiré. Corrigé pendant la passe (nourri par pas d'un point), puis refilmé.

Corrections décidées pour la passe 2 : motifs épaissis (griffures, grillage, racines) ; teintes sombres éclaircies vers la crème et rehaut crème systématique ; pour les dribbles et la glissade, marque tenue derrière le joueur pendant tout le geste, cadence plancher quand il avance peu, ruban plus large et plus bas ; gardiens agrandis vers 2 à 2,5 m avec une forme sur deux en crème ; une seule marque au départ ; anneau de préparation plus épais.

## Passe 2 : ce que les images ont montré

Regardé : `cut`, `turn`, `slide`, `rush`, `magnet`, `grip` au banc (0,9 s, puis 0,05, 0,3 et 0,6 s après le départ, six stades), puis une planche des 44 spéciales prise dans le même stade au même cadrage, 0,15 à 0,6 s après le départ selon le geste. La planche vient d'une page qui pose chaque signature sur le même joueur, sans rechargement : seul l'effet compte, pas le personnage. Elle est désaturée avec FFmpeg (`-vf format=gray`).

Corrigé depuis la passe 1 :

- **Motifs épaissis.** Griffures, grillage et racines redessinés : une forme plus fine que deux traits d'encre devient noire.
- **Teintes sombres.** Une couleur dont la clarté est sous 0,56 est tirée vers la crème des rehauts (45 % au plus). La teinte reste celle du catalogue. `rush` sur le sol bleu de Londres se lit enfin, avec un front de vague sur deux en crème.
- **Dribbles et glissade.** La marque du joueur reste posée derrière ses talons pendant tout le geste, à huit poses par seconde. Le semis a un plancher de 3 m/s. Le ruban est plus large, plus bas et dure 0,5 s. La marque du départ n'est plus frappée pour un dribble : elle ferait doublon. [Image](speciales/passe2-dribbles.webp).
- **Gardiens.** Formes portées vers 1,5 à 2,4 m, anneau épais, deux aimants par temps, œil agrandi, balises agrandies. Les onze se distinguent par la forme seule : vague, ailes, nappe de mailles, mur, aimants, œil, leurre, chevrons, anneaux, arcs, points. Aucune ne ressemble à une frappe. [Image](speciales/passe2-gardiens.webp).
- **Préparation.** Anneau épais, marque agrandie, un tour sur quatre en crème. La Lucarne pose aussi sa marque sur la lucarne visée, dans l'espace du but.
- **Rubans trop maigres.** Le motif `filet` n'occupe que 40 % de la largeur du ruban : `spoon` et `skid` faisaient 12 cm. Largeurs relevées pour `spoon`, `skid`, `toe`, `thread`, `skip`, `top`, `chip`, `zig`, `clear`.

Mesures au banc : ballon couvert à 0,018 au pire (`grip`, 0,3 s après le départ), porteur à 0,149 au pire (`turn`, le ruban en cercle passe devant lui).

Jugement en gris ([planche](speciales/passe2-champ-gris.webp)) :

- Tirs : `thunder` (brisé), `bend` (lentilles), `drive` (barre pleine), `float` (nuage), `top` (échelle de cadres), `cross` (croix), `bike` (rayons), `spiral` (torsade sombre), `spoon` (trait et ronds au sol), `half` (chevrons) se séparent par la silhouette seule. La marque frappée au sol au départ est le signe le plus sûr : elle se lit à 25 px.
- **`dip` et `fall` se ressemblaient** : deux traits fins segmentés. Corrigé en fin de passe : `dip` ondule franchement (18 cm tous les 1,3 m), `fall` reste droit et sème trois traits de pluie verticaux par lot. À revoir sur la planche de la passe 3.
- `outside` (vague fine) reste proche de `clear` (zigzag), mais l'un est un tir, l'autre une passe à rebond. Accepté.
- `toe` est court et fin par nature (0,25 s de charge, 26,7 m/s) : il se reconnaît à sa brièveté plus qu'à son motif.
- Dribbles : à cette taille le ruban se lit mal, c'est la marque tenue derrière le joueur qui porte l'identité. Faiblesse assumée en 960 × 540 ; à juger en 1920 × 1080 dans la passe 3.

Reste pour la passe 3 : minutage (durée de l'étoile, de la marque, des retombées), hiérarchie face à une frappe puissante et à un but, nuit, 390 × 844, vue trois quarts, 1920 × 1080, et les clips du palier A avec la mesure de couverture sur toute la prise.

## Passe 3 : minutage, hiérarchie, nuit, petit écran

Regardé : douze spéciales (`thunder`, `bend`, `switch`, `cut`, `turn`, `slide`, `rush`, `magnet`, `grip`, `reach`, `dip`, `fall`) de nuit en vue de dessus, de jour en vue trois quarts, et en 390 × 844 ; `thunder` en 1920 × 1080 à Naples (palier C du banc) ; `turn` en vue trois quarts de nuit à Dschang (palier B) ; la planche finale des 44, en couleur et en gris ; les clips du palier A.

Minutage, réglé sur la direction :

| Pièce | Durée | Règle tenue |
| --- | --- | --- |
| Étoile de départ et d'arrivée | 0,10 s, soit 6 images | forme d'impact tenue 6 images au plus |
| Éclair additif du départ | 0,085 s, un par départ, sous `feel.flash` | cœur d'impact de 0,1 s au plus, deux éclairs par seconde |
| Anneau de choc | 0,24 s | retombée de 0,4 s au plus |
| Marque qui claque au départ | 0,36 s | idem |
| Marque à l'arrivée | 0,40 s | idem |
| Semis | 0,12 à 0,5 s | les empreintes, grains et anneaux de 0,6 à 0,7 s ont été ramenés à 0,5 s |
| Ruban | 0,34 s en vol, 0,5 s derrière un dribbleur | rien de mou : il rétrécit par la queue |
| Pose de préparation et de parade | 8 par seconde | cadence dessinée |

Hiérarchie : étoile de 2,2 m et anneau de 2,4 m pour un tir, 1,6 m et 2 m pour une passe, pas d'étoile pour un dribble ni pour un gardien. Resserrement moyen pour tous, arrêt sur image moyen pour le champ seulement, secousse moyenne à l'arrivée sur le gardien, le montant ou un contre, légère à la réception d'une passe, aucune dans le but. Tout tient sous 2,5 m et sous quatorze formes par temps (testé).

Ce que les images montrent :

- **Nuit.** Les effets ne sont pas éclairés par la scène : ils ressortent mieux que de jour. Les teintes éclaircies de `reach` et de `slide` se lisent. [Image](speciales/passe3-nuit.webp).
- **Vue trois quarts.** C'est la meilleure vue des sillages : l'éclair, le ruban vrillé, les pétales et la pluie de `fall` se lisent sans effort. La nappe de `grip` et les ailes de `reach`, dressées derrière le gardien, sont les formes les plus nettes de la famille. [Image](speciales/passe3-trois-quarts.webp).
- **Défaut vu en vue trois quarts** : la marque posée au sol s'écrase sous une caméra basse, et un dribble n'avait qu'elle. Corrigé : hors vue de dessus, la marque est aussi dressée derrière le joueur deux fois par seconde.
- **Défaut vu à l'arrivée dans le but** : la marque était posée sur le plan du but, donc vue par la tranche depuis les caméras de côté. Corrigé : elle est dressée face à la caméra, derrière la ligne.
- **390 × 844.** La caméra serre davantage le ballon : les sillages y sont plus grands qu'en paysage. Les gardiens restent petits quand le ballon est loin de la cage, mais chaque forme se reconnaît. [Image](speciales/passe3-telephone.webp).
- **1920 × 1080.** Même cadrage, traits nets, l'éclair additif du départ reste à côté du ballon. [Image](speciales/passe3-1080.webp).
- **`dip` et `fall`** se séparent maintenant : l'un ondule et sème des pétales, l'autre file droit au-dessus d'un rideau de pluie.

Planche finale : [couleur](speciales/planche-44.webp), [gris](speciales/planche-44-gris.webp). En gris, à la taille du jeu en 960 × 540 :

- les onze gardiens se reconnaissent tous à la forme ;
- les quinze tirs se séparent par la silhouette du ruban, sauf `dip` et `outside`, deux lignes sinueuses fines que seuls le semis (pétales contre losanges) et la marque départagent ;
- `toe` et `thread` partagent le motif tiret-point, `spoon` et `skid` le filet fin : ce sont à chaque fois un tir et une passe, avec un semis différent ;
- pour les sept dribbles et la glissade, le ruban est trop court pour porter l'identité à cette taille : c'est la marque tenue derrière le joueur qui la porte.

## Passe 4 : allocation et clips

Demande de l'orchestrateur : sur un match de deux minutes, la famille seule allouait 236 Ko, avec 92 images à 0,8 Ko (une relance de gardien) et une vingtaine à 4 Ko (deux tirs). Rien de structurel : pas d'objet, de tableau ni de chaîne. Le code d'un vol ne tourne qu'une seconde toutes les douze. V8 ne le compile donc jamais, et en interprété chaque nombre flottant est alloué. Pire : `frame`, compilé sur le seul cas du repos, était déclassé au premier départ.

Corrigé en trois gestes :

- **État en nombres.** `copier` recopie à chaque image ce que la famille lit du match et du contexte dans des tableaux typés ([speciales-etat.ts](../../../../src/vfx/familles/speciales-etat.ts)). Tout le reste (`battre`, `voler`, `suivre`, les recettes, les gardiens) ne lit plus que ces tableaux.
- **Mise à chaud.** `echauffer` joue au chargement, quatre fois, les quatre temps des 44 spéciales sur un état factice et deux réserves privées : charge qui monte et retombe, état en avance ou en retard sur l'événement, départ confirmé par la seule recharge, attente expirée, rebonds, ballon à l'arrêt, les sept arrivées, parades avec et sans arrêt. Un compteur de passages (`passages`) et un test vérifient qu'aucun cas rare n'est oublié : un seul cas jamais joué suffit à déclasser `voler` au premier vrai rebond, ce qui est arrivé avec la Boulè.
- **Plus de flottant en argument** dans le code rare de la famille : la tête du ruban passe par le tableau d'état.

Mesures, méthode du test du cœur (un match d'échauffement, puis le même match trois fois, minimum par image) :

| | Avant | Après |
| --- | ---: | ---: |
| Images sans allocation hors moments | 98,41 % | 99,86 % |
| Total alloué sur deux minutes | 236 Ko | 49 Ko |
| Dont hors images de moment | 154 Ko | 1 Ko |

Coût : le chargement de la famille prend une quinzaine de millisecondes de plus par passe sur cette machine chargée, soit environ 50 ms pour quatre passes. Trois passes suffisent ici, la quatrième est une marge. Rien ne sort de la mise à chaud : ni particule, ni son, ni état, ni image comptée par le lien de mesure (testé).

Les mesures d'allocation ont leur fichier de test, `tests/vfx-speciales-alloc.test.mjs` : elles veulent un processus neuf. Les autres tests de la famille espionnent la réserve (`pool.add` remplacé), ce qui fait recompiler le code et fausse le compte.

Clips du palier A filmés avec la mesure de couverture (960 × 540, vue de dessus) :

| Clip | Stade | Événements | Ballon couvert, moyenne | pointe | Porteur, moyenne | pointe |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| `thunder` | Douala, jour | départ, montant, sortie | 0,02 % | 1,0 % | 1,9 % | 8,6 % |
| `bend` | Kribi, nuit | départ, but | 0,2 % | 2,9 % | 3,4 % | 8,2 % |
| `rush` | Rio, nuit | départ, arrêt | 0,3 % | 9,8 % | 0,3 % | 5,6 % |
| `cut` | Biyem-Assi, jour | départ | 0,07 % | 1,0 % | 2,1 % | 12,3 % |
| `slide` | Londres, nuit | départ, tacle | 0,4 % | 13,6 % | 0 % | 0 % |
| `switch` | Biyem-Assi, nuit | passe, départ | 0,2 % | 2,9 % | 1,3 % | 6,9 % |
| `magnet` | Tokyo, jour | départ, tir, arrêt | 0,04 % | 1,7 % | 6,3 % | 16,4 % |

Cible : 15 % en moyenne, 35 % en pointe. Avant la refonte : 95 % en pointe sur `thunder`, 99 % sur `switch`.

Non filmés : `turn` a échoué cinq fois au chargement de la page (machine saturée, 7 à 19 de charge pour 2 cœurs), et les 36 autres spéciales n'ont pas été tentées. `rush` a été filmé avant le correctif qui joue l'éclat de l'arrêt, et deux essais de reprise ont échoué : à refaire. `magnet` est filmé avec le code final. Le banc saute les prises présentes : `node scripts/filme-effets.mjs --tag apres --palier A --lot speciales,speciales-variantes --couverture`, puis `--seul rush --force`.
