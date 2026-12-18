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
