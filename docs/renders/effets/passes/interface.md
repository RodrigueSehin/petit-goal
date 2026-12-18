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
