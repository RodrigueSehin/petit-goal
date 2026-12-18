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
