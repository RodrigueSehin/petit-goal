# Famille « interface et son » : passes

Ce qui appartient à l'écran (HTML, CSS, calque 2D) et les sons des effets. Sources : [effets.css](../../../../src/vfx/effets.css), [ecran.ts](../../../../src/vfx/ecran.ts), [familles/interface.ts](../../../../src/vfx/familles/interface.ts), [calque/interface.ts](../../../../src/vfx/calque/interface.ts), [sons.ts](../../../../src/vfx/sons.ts). Niveaux sonores : [mixage.md](../../../mixage.md). Carte des sons : [sons.md](../../../sons.md).

## Choix pris sans question, et leur raison

| Choix | Raison |
| --- | --- |
| Une seule plaque pour toutes les annonces : aplat sombre `#073b3e`, trait d'encre `#061c2b`, ombre portée dure, un filet de teinte (club ou spéciale), texte crème ou jaune soleil. | C'est déjà l'écriture du tableau de score et de la fiche du porteur. Les trois anciennes (trame de points et dégradé arc-en-ciel du bandeau de but, hachures de la carte, lueur du cadre d'équipe) disparaissent. |
| Minutage commun : entrée 0,18 s avec un léger rebond, tenue, sortie 0,26 s où la plaque s'aplatit. | La direction demande une retombée qui rétrécit au lieu de fondre. Les deux durées sont des variables CSS et des constantes du minutage : un test les tient égales. |
| Bandeau de but en tiers bas, 11 % de la hauteur (9,5 % en portrait), à 3,6 % du bord. | À l'image, le ballon dans le filet est au centre et le buteur occupe 15 à 81 % de la hauteur. Le bas de l'écran est libre : les commandes tactiles sont déjà cachées pendant le but. |
| Bandeau de but de 0,43 à 1,25 s après le but (0,63 s avant). | Avec 0,18 s d'entrée et 0,26 s de sortie, l'ancienne fenêtre laissait 0,19 s de lecture. La tenue passe à 0,38 s. Le carton « BUT ! » entre quand le bandeau sort. |
| Le bandeau de but s'affiche aussi en effets réduits, en fondu. | Il porte le score et le buteur : c'est une information. Seul son mouvement est coupé. |
| Cadre plein écran du combo d'équipe remplacé par deux filets de 4 px aux bords haut et bas, plus la plaque du nom. | Un marqueur net, réservé au palier 4, qui ne voile rien. Le conteneur plein écran ne peint plus aucun pixel. |
| Carte de spéciale réduite à une étiquette (portrait, nom de la spéciale, joueur) dans la colonne du tableau, sous les éléments déjà présents. Elle se place du côté d'où part le ballon. | Le ballon s'éloigne de ce côté : la carte ne peut couvrir ni la cage visée ni son gardien. La hauteur est lue une fois par carte sur les éléments voisins, parce que la fiche du porteur change de place selon l'écran. |
| Durée de la carte comptée en pas de jeu (`playTick`, 108 pas = 0,9 s). | Elle suit le ralenti du combo d'équipe et la pause, et dure le même temps de jeu chez l'hôte et l'invité. Plus de `setTimeout`. |
| Jauge de charge en trois tiers, cernée, épaissie pendant la charge, tête crème. | Trois tiers comme les trois arcs de charge autour du ballon. Seul le style change : `charge.ts` n'est pas touché. |
| Bulle du public : placement par pas entiers autour d'un point visé, zones interdites lues sur l'interface réelle (`offsetLeft`, `offsetTop`), plus le ballon et tous les joueurs. | Le calque 2D est dessiné sous l'interface : une bulle glissée sous un bandeau est illisible. Lire les boîtes des éléments tient pour tous les écrans sans table de mise en page. `offsetLeft` rend un nombre : rien n'est alloué. |
| La bulle garde la police Barlow Condensed. | Kalam serait plus « parlé », mais elle n'est pas chargée pendant le match : le premier cri s'afficherait dans une police de secours et sa largeur gardée en mémoire serait fausse. |
| Sons : somme des niveaux de chaque accent ≤ un quart d'une frappe (−12 dB), sons du but sous le motif musical. | Plus sévère que les 6 dB proposés : les accents s'ajoutent à des sons déjà présents (frappe, arrêt, montant). |
| Variation de hauteur par compteur (sept pas de ±4,5 %), pas par tirage. | Deux sons identiques de suite ne sont jamais à la même hauteur, et rien ne dépend d'un hasard. |
| Un même son demandé deux fois à la même image n'est joué qu'une fois ; quatre sons au plus par image. | Deux familles peuvent réagir au même événement. Sans cela leurs accents s'empileraient. |
| Clips de la famille rangés dans `apres/A/interface` et `apres/A/interface-portable`. | Les moments filmés (`but-ordinaire`, `triangle`, `thunder`, `bulle-public`) appartiennent aux lots d'autres familles : filmer au même endroit écraserait leurs prises. |

## Passe 1 : poser

**Regardé.** Images fixes en 960 × 540 vue de dessus (`but-ordinaire` à `goal+0.43, +0.5, +0.63, +0.9, +1.1, +1.3`, `thunder` à `0.85, boost, +0.1, +0.2, +0.5, +0.8`, `triangle` à `rush, +0.15, +0.6, +1.2, +2.2`, `bulle-public` à `save+0.6`, `sortie` à `out+0.5`), en vue trois quarts (`thunder`, `sortie`, `bulle-public`) et en 390 × 844 (les quatre moments et `sortie`). Mesure de couverture sur `thunder` et `triangle`.

![Bandeau de but, passe 1](../apres/images/interface/passe1-but.webp)

**Défauts vus.**

- Bandeau de but : la plaque du score (« LN ★ 1 – 0 ») est illisible, texte de 14 px sombre sur sombre. Le bord haut du bandeau touche les chaussures du buteur à `goal+0.9`. Les filets de teinte, à la couleur principale du club, ne se détachent pas du fond.
- Carte de spéciale : absente de toutes les images prises avec `--couverture`. La mesure fait deux rendus sans image de jeu ; `hide()` remettait alors les annonces à zéro et la carte ne revenait plus. Dans le jeu, le même défaut aurait fermé une carte ou un bandeau à chaque rendu isolé.
- Bulle en 390 × 844 (`sortie`) : posée au milieu du terrain, sur le joueur n° 7. Elle avait été repoussée par le ballon au moment de la sortie, puis gardait sa place alors que la voie était libre. Deuxième cause : sous le bandeau de remise en jeu, la première rangée libre était refusée pour 5 px de marge.
- Bulle : les spectateurs dont la tête est à moins de 24 px du haut n'étaient pas retenus, d'où un « Public · » alors que la tribune est à l'image.
- Rappel de méthode : sur une image fixe, une animation CSS commence à la première image rendue après son apparition. Il faut toujours demander l'instant de l'événement lui-même (`boost`, `goal+0.43`) avant les suivants.

**Corrigé dans la passe.**

- Plaque du score en crème, texte à l'encre, corps 0,5 em. Bandeau descendu de 5,5 à 3,6 % du bord. Filets à la couleur d'accent du club.
- `hide()` et `visible(false)` posent une seule classe (`effets-masques`) sans rien remettre à zéro ; la première image de match suivante la retire. Un changement de match ferme ce qui restait.
- Bulle : une place gardée est abandonnée dès qu'une place libre est plus proche de six rangs ; pas vertical agrandi ; tous les joueurs sont des zones interdites, le porteur en premier ; la mention « Public · » revient quand la bulle a dû s'éloigner de son spectateur.

![Bulle en 390 × 844 : avant, passe 1 avant correction, après](../apres/images/interface/passe1-bulle-telephone.webp)

**Mesures.** `thunder` : ballon couvert 0 à 2,9 % sur six images, porteur 3,4 % pendant la charge (anneaux 3D d'une autre famille). `triangle` : ballon 0 à 0,9 %. L'habillage d'écran lui-même ne touche ni le ballon ni le porteur sur ces images.

**Reste à juger en passe 2.** Le mouvement (entrées et sorties filmées), le mode « effets réduits », la carte côté droit, le rendu de nuit et en 1920 × 1080, le panneau des options, le niveau réel des sons une fois les autres familles branchées.

## Passe 2 : corriger ce que les images montrent

**Regardé.** Quatre films en 960 × 540, vue de dessus, image par image : [but-ordinaire](../apres/A/interface/but-ordinaire.webm) (Biyem-Assi, nuit), [thunder](../apres/A/interface/thunder.webm) (Douala, jour), [triangle](../apres/A/interface/triangle.webm) (Rio, nuit), [bulle-public](../apres/A/interface/bulle-public.webm) (Biyem-Assi, nuit). Images fixes des deux moments ajoutés au catalogue, `reduit-but` et `reduit-speciale` (option « Réduire les effets »), et de `magnet` (spéciale de gardien) en vue trois quarts et en 390 × 844. Mesure en temps réel des animations, hors banc (`scripts/effets/interface-annonces.mjs`). Mesure des sons (`scripts/effets/interface-sons.mjs`).

![Bandeau de but : entrée en trois images, tenue, sortie aplatie, carton « BUT ! »](../apres/images/interface/passe2-but-mouvement.webp)

![Jauge en trois tiers pendant la charge, puis carte : entrée, tenue, sortie](../apres/images/interface/passe2-carte-jauge.webp)

**Ce qui tient.**

- Bandeau de but : tracé de gauche à droite en trois images, tenu, aplati en quatre images, puis le carton « BUT ! » entre par la gauche. Il ne touche ni le ballon dans le filet ni le buteur.
- Carte de spéciale : 26 images à l'écran pour 0,9 s de jeu, dans la colonne du tableau. Pour une spéciale de gardien (`magnet`), elle passe à droite sous les outils, à l'opposé de la cage défendue.
- Jauge : les trois tiers se remplissent pendant la charge et se lisent d'un coup d'œil.
- Bulle (`bulle-public`) : même place de l'image 44 à l'image 80, sous le bandeau de relance, jamais dessous. Ballon couvert 0 % sur 40 mesures.
- Temps réel : entrée 181 à 189 ms, sortie 263 à 275 ms pour les trois annonces, opacité monotone (aucun clignotement).

**Défauts vus.**

- **Carte bloquée pendant un arrêt de jeu** (`triangle`, images 70 à 104 et au-delà) : la carte « Banane » reste affichée tant que la remise en jeu attend. Sa durée se comptait en pas de jeu, et les pas s'arrêtent quand le ballon est sorti. Dans un vrai match elle serait restée plusieurs secondes.
- **Accents coupés** : « Ímã » s'affichait « IMA » dans la carte. La ligne du nom était trop serrée pour une police à accents hauts et son débordement était masqué.
- **Effets réduits** : sur les images fixes, la première image d'un fondu paraît pleine. Vérifié en temps réel : c'est le banc, qui met l'animation en pause après coup (opacité 0,09 à la première image dans Chrome). Par précaution l'opacité de départ est quand même posée hors animation et les images clés sont explicites.
- **Bulle** : elle apparaissait et disparaissait d'un coup, seule annonce sans entrée ni sortie.
- **Sons** : au départ d'une spéciale, quatre couches partaient ensemble (frappe, note montante 175 → 740 Hz, souffle, `SON.depart`). `SON.equipe` à plein niveau couvrait les impulsions du club (−21 contre −24 dBFS). Deux familles peuvent demander `SON.but` à quelques images d'écart pendant une séance.
- `tests/vfx.test.mjs` (cœur) : « aucune allocation en régime permanent » échoue à 13,6 % d'images propres. L'échec reste le même sans la famille « interface » : il vient d'une autre famille en cours de travail.

**Corrigé.**

- Carte : quand les pas de jeu s'arrêtent plus d'un dixième de seconde, le temps réel prend le relais (au plus 50 ms par image, donc une pause ne compte pas). Test ajouté.
- Nom de la spéciale : interligne 1,32, marges compensées.
- Effets réduits : `opacity:0` de départ et images clés `from` et `to` pour les deux fondus.
- Bulle : entrée en 0,18 s avec le même léger rebond que les plaques, sortie en 0,26 s aplatie sur place ; simple fondu en effets réduits.
- Sons : note montante retirée du mixeur, souffle du vol de 0,18 à 0,12 ; `SON.equipe` baissé (0,13 → 0,075 pour le corps) ; un même son ne repart pas à moins de 0,12 s. Tableaux dans [mixage.md](../../../mixage.md#effets-prompt-7).

![« Réduire les effets » : le bandeau, le carton et la carte fondent sur place](../apres/images/interface/passe2-effets-reduits.webp)

![Spéciale de gardien : la carte passe à droite, loin de la cage défendue](../apres/images/interface/passe2-carte-droite.webp)

**Mesures.** Couverture par film, part du ballon et du porteur modifiée par tous les effets (ceux des autres familles compris) : `but-ordinaire` 0,9 % au plus ; `thunder` 1,0 % ; `bulle-public` 0 % (porteur 6,1 % au plus, 0,3 % en moyenne) ; `triangle` 21,2 % sur une seule image (image 66, arrivée de la frappe finale, effet 3D d'une autre famille), 0,5 % en moyenne. L'habillage d'écran est masqué avec le reste pendant la mesure et n'approche jamais le ballon.

**Reste pour la passe 3.** Le panneau des options. La nuit pour la carte et le bandeau d'équipe. Le 1920 × 1080. Les films en 390 × 844. La hiérarchie entre les trois annonces.

## Passe 3 : minutage, hiérarchie, nuit et petit écran

**Regardé.** Quatre films en 390 × 844 tactile, image par image : [but-ordinaire](../apres/A/interface-portable/but-ordinaire.webm), [thunder](../apres/A/interface-portable/thunder.webm), [triangle](../apres/A/interface-portable/triangle.webm) et [bulle-public](../apres/A/interface-portable/bulle-public.webm). Les films refaits en 960 × 540 : [triangle](../apres/A/interface/triangle.webm), [bulle-public](../apres/A/interface/bulle-public.webm), et les deux moments en effets réduits, [reduit-but](../apres/A/interface/reduit-but.webm) et [reduit-speciale](../apres/A/interface/reduit-speciale.webm). `thunder` en 1920 × 1080 de nuit à Naples (charge, départ, `boost+0.3`). Le panneau des options sur ordinateur et en 390 × 844. La bulle image par image à son entrée et à sa sortie.

**Défauts vus.**

- **Deux annonces l'une sur l'autre en 390 × 844** (`triangle`, images 42 à 66) : à la frappe finale du combo d'équipe, la carte de la spéciale du finisseur (« Banane ») recouvre la moitié gauche de la plaque « Triangle du Bloc ». Sur téléphone les deux tombent à la même hauteur, sous la fiche du porteur. Même sans chevauchement, c'était deux annonces pour un seul geste.
- **Carte sur le bandeau de remise en jeu** (`triangle` 390 × 844, images 66 à 74) : le ballon sort, le bandeau « Six mètres · Touche pour passer » arrive au centre et la carte est encore là.
- **Options** : « Réduire les effets » et « Qualité des effets » étaient rangés sous le titre « Tirs au but », à la suite du réglage de visée, alors qu'ils valent pour tout le match.

![Téléphone : la carte de spéciale recouvre la plaque du combo, puis le bandeau de remise en jeu](../apres/images/interface/passe3-telephone-collision.webp)

**Corrigé.**

- **Une annonce à la fois, la plus haute l'emporte.** Pendant un combo d'équipe (palier 4), la carte de spéciale (palier 3) ne s'ouvre pas : le bandeau du combo parle seul. Le sillage et la marque de la spéciale, dessinés sur le terrain par une autre famille, restent.
- Dès qu'une remise en jeu est sifflée, la carte passe en sortie et disparaît en 0,26 s.
- Options : un intertitre « Effets » sépare les deux lignes du réglage des tirs au but, par le style seulement (le HTML du panneau n'est pas à cette famille).

![Téléphone, après correction : la plaque du combo parle seule, puis le bandeau de remise en jeu](../apres/images/interface/passe3-telephone-corrige.webp)

Vérifié sur six images fixes de `triangle` en 390 × 844 (`rush+0.4`, `boost`, `boost+0.2`, `boost+0.6`, `out+0.2`, `out+0.6`) : plus de carte pendant le combo ni sur la remise en jeu ; la bulle « Pra cima ! » se range à côté de la plaque sans la toucher.

**Ce qui tient.**

- Hiérarchie : la carte est une étiquette dans la colonne du tableau (palier 3) ; le combo d'équipe a sa plaque au centre et ses deux filets de bord (palier 4) ; le but a le seul bandeau de toute la largeur et le plus gros corps (palier 5). Aucun palier n'emprunte le marqueur du suivant.
- Minutage, à 30 images par seconde de film : bandeau de but de l'image 42 à l'image 66 (0,82 s), dont 0,38 s de tenue pleine ; carte 26 images pour 0,9 s de jeu ; bulle présente autant que le cri, entrée et sortie comprises.
- Téléphone : le bandeau de but passe sur deux lignes, 9,5 % de la hauteur, sous les pieds du buteur ; les commandes tactiles sont cachées à ce moment. La bulle reste sous le bandeau de remise en jeu, à droite, sans toucher le gardien ni le ballon (0 % sur 40 mesures).
- Nuit : plaques sombres sur terrain sombre, mais le trait d'encre, l'ombre dure et le filet de teinte les détachent (Rio, Biyem-Assi, Naples). Le texte crème ou jaune garde son contraste.
- 1920 × 1080 : la carte fait 6,5 % de la hauteur (7,2 % en 960 × 540), la jauge se lit depuis la fiche du porteur en bas à gauche.

![Téléphone : bandeau de but sur deux lignes, puis carton « BUT ! »](../apres/images/interface/passe3-telephone-but.webp)

![Téléphone : la bulle entre, tient sous le bandeau de remise en jeu, s'aplatit](../apres/images/interface/passe3-telephone-bulle.webp)

![1920 × 1080 de nuit : carte de spéciale dans la colonne du tableau](../apres/images/interface/passe3-1080-nuit.webp)

![Options sur ordinateur](../apres/images/interface/passe3-options.webp) ![Options en 390 × 844](../apres/images/interface/passe3-options-telephone.webp)

**Corrigé ensuite, sur le film de 960 × 540.** À la fin d'un combo conclu par une sortie du ballon, la plaque du combo jouait encore sa sortie sous le bandeau de remise en jeu (0,26 s). Elle s'efface maintenant d'un coup dès que la remise en jeu est sifflée. Vérifié sur le dernier film de `triangle` en 390 × 844, images 58 à 72.

**Films de la famille** (tous dans `apres/A/interface` et `apres/A/interface-portable`, vue de dessus, mesure de couverture une image sur trois) :

| Moment | Format | Stade, heure | Ballon couvert, pire image | Ballon, moyenne | Porteur, pire image | Particules en pointe | Surface additive |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| `but-ordinaire` | 960 × 540 | Biyem-Assi, nuit | 0,9 % | 0,0 % | 2,5 % | 98 | 0 % |
| `thunder` | 960 × 540 | Douala, jour | 1,0 % | 0,0 % | 8,6 % | 37 | 0 % |
| `triangle` | 960 × 540 | Rio, nuit | 60,2 % | 1,7 % | 9,0 % | 76 | 0 % |
| `bulle-public` | 960 × 540 | Biyem-Assi, nuit | 0 % | 0 % | 6,2 % | 22 | 0 % |
| `reduit-but` | 960 × 540 | Kribi, nuit | 0,9 % | 0,1 % | 2,0 % | 133 | 0 % |
| `reduit-speciale` | 960 × 540 | Tokyo, jour | 2,9 % | 0,3 % | 8,3 % | 33 | 0 % |
| `but-ordinaire` | 390 × 844 | Biyem-Assi, nuit | 2,0 % | 0,1 % | 2,5 % | 108 | 0 % |
| `thunder` | 390 × 844 | Douala, jour | 98,0 % | 2,4 % | 9,2 % | 37 | 0 % |
| `triangle` | 390 × 844 | Rio, nuit | 71,6 % | 1,5 % | 10,0 % | 76 | 0 % |
| `bulle-public` | 390 × 844 | Biyem-Assi, nuit | 0 % | 0 % | 5,6 % | 22 | 0 % |

La mesure compte tous les effets, ceux des autres familles compris. Les trois pires images au-dessus de 35 % (`triangle` image 42 dans les deux formats, `thunder` image 30 en 390 × 844) sont l'image du départ d'une spéciale : l'étoile et le sillage 3D naissent sur le ballon. C'est hors de cette famille et signalé à l'orchestrateur ; les moyennes restent sous 3 %. Les preuves sont dans `apres/couverture/A/interface` et `interface-portable`. L'habillage d'écran, lui, ne passe sur le ballon ni sur le porteur dans aucune image regardée. Particules et surface additive : la famille « interface » n'en émet aucune.

**Tournage.** La machine partagée a manqué de mémoire pendant cette passe : plusieurs prises se sont bloquées sur une capture d'écran et ont été relancées une par une avec un garde-temps. Tous les films ci-dessus datent d'après les dernières corrections, sauf deux, antérieurs à des retouches qui ne les concernent pas : `but-ordinaire` en 960 × 540 (passe 2 ; le bandeau de but n'a pas changé depuis) et `thunder` en 960 × 540 (avant la fermeture de la carte sur remise en jeu, qui n'intervient pas dans ce film).

**Non vérifié à l'image.** Le bandeau de but adverse (« Ils marquent ! », filets rouges) : seulement par test. Le 1920 × 1080 : la carte et la jauge seulement, pas le bandeau de but ni le bandeau d'équipe. La vue trois quarts : `thunder`, `sortie`, `bulle-public` et `magnet` en images fixes, aucun film. Un écran de téléphone couché (844 × 390) : par le calcul des tests seulement. Les sons : mesurés, jamais écoutés.
