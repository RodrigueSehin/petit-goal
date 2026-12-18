# Ce que montre la caméra du match

Le numéro 9 du joueur central mesure **15 px sur le tissu** en 390 × 844. Au premier passage, il n’occupait que 8 px. Le flocage agrandi et la caméra rapprochée en portrait le font passer au-dessus du seuil de 14 px. Le rappel près de l’épaule mesure séparément 19 px, contour compris. Ce rappel facilite la lecture et ne compte pas pour le seuil du maillot.

| Élément | Résultat mesuré | Critère | Verdict |
|---|---:|---:|---|
| Silhouette à 1 920 × 1 080 | 0,8513 | IoU ≤ 0,90 | Conforme |
| Dossard à 390 × 844 | 15 px | ≥ 14 px | Conforme |
| Intérieur du col | 823 px | ≥ 50 px | Conforme |
| Manche gauche | 8 053 px | ≥ 50 px | Conforme |
| Manche droite | 8 761 px | ≥ 50 px | Conforme |
| Bas du maillot | 6 062 px | ≥ 50 px | Conforme |
| Ouverture gauche du short | 7 869 px | ≥ 50 px | Conforme |
| Ouverture droite du short | 6 601 px | ≥ 50 px | Conforme |

Les six décomptes d’intérieur portent sur quatre gros plans distincts à 1 920 × 1 080. Ils ne signifient pas que les six ouvertures restent visibles simultanément ou depuis la caméra normale. Vue de face à hauteur de 1,92 m et à 1,04 m du joueur, la doublure du col est complètement masquée dans cette pose.

## Refaire la mesure

Après installation des dépendances et de Chromium pour Playwright, lancer `npm run silhouettes`. La variable `CHROME_PATH` peut pointer vers un exécutable compatible. Le [relevé de référence](mesures-pixels.json) conserve les données de cette exécution. Le contrôle optique est indépendant de `npm test`. Il écrit les captures PNG et `mesures.json` dans `docs/renders/mesures/`, puis sort avec le code 1 si au moins un critère échoue. Les huit critères passent sur le [relevé final](renders/mesures/mesures.json).

Pour recalculer les deux silhouettes avec le même navigateur, lancer `npm run silhouettes -- --avant /chemin/vers/version-07 --out /chemin/vers/resultats` en indiquant une ancienne version avec ses dépendances. Sans cette option, le script reprend le masque binaire de la version 0.7 dans `scripts/silhouette-v7.json`. Ce fichier contient le cadrage, l’empreinte SHA-256 du modèle et un octet par pixel compressé avec zlib puis encodé en base64. La comparaison refuse les cadrages différents.

## Protocole

Chromium 147.0.7727.15, PlayCanvas 2.25.0, WebGL, un pixel du canevas par pixel CSS. Le modèle mesuré porte l’empreinte SHA-256 `d6793c583ee2dd2ebcd383c5b47a22eb95b3a225111ee55c691ffcbacaffda02`. Vite expose la scène uniquement au test. Même joueur P0 des Mboms, stade de Biyem de jour, match chronométré, graine 73, caméra 0, joueur au repos tourné vers −Z. Le moteur dessine deux pas de 1/60 s, introduction désactivée. Le test fige la pose et les ombres portées, puis compare les pixels bruts avant toute compression. Un changement d’au moins 12 niveaux sur l’un des canaux RVB de 8 bits compte comme une différence. Les pixels instables entre deux rendus sans modification sont exclus.

**Silhouette.** Chaque version fournit un masque par différence entre la scène avec P0 puis la même scène sans son entité. Le ballon, la sélection et le terrain restent en place. Une enveloppe projetée autour de P0 exclut les petits changements de rendu des autres joueurs. Le corps entier et les cheveux entrent dans le calcul. Le test vérifie que le masque ne touche aucun bord de cette enveloppe. La surface passe de 5 823 à 6 292 pixels. L’intersection occupe 5 571 pixels et l’union 6 544. Leur quotient donne l’IoU, sans recalage ni changement d’échelle.

**Dossard.** Le test découple le marquage du reste du shader en désactivant seulement l’encre du numéro sur le maillot de P0 pendant une passe. La différence occupe 100 pixels, de la ligne 426 à 440 incluses. La capture `dossard.png` isole la vue 3D. La capture `rappel.png` ajoute le canevas des effets. Le test y mesure séparément l’empreinte du texte d’épaule avant et après tracé, dans une zone de 40 × 40 autour du point d’ancrage.

**Intérieurs.** Le test lit les boucles du patron dans le GLB et les associe aux faces intérieures exportées dans le même ordre que les faces extérieures. Il vérifie la correspondance des centres de triangles puis masque, tour à tour, les seules faces intérieures d’une ouverture. Le calcul conserve les pixels différents dont la luma initiale, 0,2126 R + 0,7152 V + 0,0722 B, est inférieure à 128 sur 255. Les tranches, contours, surfaces externes et autres ouvertures restent intacts. Une face cachée par le corps ne change aucun pixel.

| Vue, champ vertical de 37° | Décalage X, hauteur, décalage Z en mètres | Hauteur visée | Rangées de doublure |
|---|---|---:|---|
| Col de profil en plongée | +0,80 / 2,04 / 0 | 1,37 m | Torse 9 à 12 |
| Manches en contre-plongée | −0,98 à gauche ou +0,98 à droite / 0,38 / −0,62 | 1,14 m | Manche 2 à 6 |
| Bas de tenue en contre-plongée | 0 / 0,07 / −1,19 | 0,79 m | Torse 0 à 3, jambes 2 à 6 |

Les chiffres décrivent une pose et une caméra déterminées. La rasterisation des bords peut varier légèrement selon Chromium, le pilote graphique et les polices installées.
