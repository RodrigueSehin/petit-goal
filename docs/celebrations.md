# Les six célébrations

Révision du 18 décembre 2026. Le but dure 3,55 secondes à l’écran. Le plan du [filet](filet.md) en occupe les 0,69 premières secondes. De 0,43 à 1,06 s, le bandeau de score relie ce plan à celui des joueurs. Il utilise le score de la séance pour les tirs au but. Le plan Éclat de l’atelier le montre à 0,72 s. [La scène](../src/scene.ts) choisit une variante au début de chaque but et conserve son indice. Le choix se déduit de l’état partagé du match (voir « Variante partagée »). [Le module de célébration](../src/celebration.ts) reçoit cet indice en dernier argument de `celebrate`. L’indice zéro sert aussi de valeur de repli.

| Indice | Plan | Pose de contrôle depuis le but | Mouvement |
| --- | --- | --- | --- |
| 0 | Glissade | 1,95 s | Saut, réception sur les deux genoux, glissement freiné et bras qui s’ouvrent. La caméra descend près de la terre. |
| 1 | Poing levé | 1,28 s | Flexion, impulsion, genou levé à l’opposé du bras, réception et second salut. |
| 2 | Avion | 2,10 s | Course en courbe, ouverture des bras et bascule des épaules. La caméra précède le buteur. |
| 3 | Pas croisés | 2,42 s | Huit temps avec transferts du poids, pas en avant et de côté, puis croisement des avant-bras. Les partenaires applaudissent. |
| 4 | En cadence | 2,83 s | Danse collective avec départs décalés, pas latéraux, pointes en avant, trois frappés de mains et salut final. |
| 5 | Coupé-décalé | 2,40 s | Danse collective de dix temps de 286 ms : appuis sur place, hanches qui balancent d’un côté puis de l’autre, bras lancés à tour de rôle, puis les deux mains levées. |

## Mise en scène

Les positions sont propres au plan de célébration. Les coordonnées du match, le score et l’horloge restent inchangés. Après le plan du filet, la caméra cadre les trois joueurs de champ de l’équipe qui marque et leurs ombres. Dans La Santé, les gardiens restent hors champ. Avec les équipes de départ, Nono (6) et Grâce (7) complètent les trios. En Petit Poto, Yvan (2) et Brice (5) prennent leur place dans le champ. Sur les écrans étroits, la caméra recule pour garder les mains du groupe dans le cadre. Les coordonnées et le degré de glissement renvoyés au module d’effets réservent le panache de poussière à la glissade.

Le repli des genoux respecte une hauteur minimale calculée à partir des semelles. Pendant le saut du salut, le bassin suit un arc indépendant du mouvement des jambes. Les coudes sont résolus à partir des positions visées des paumes et des longueurs des deux segments du bras. La course en avion et les arrivées des partenaires réutilisent [le cycle de course](appuis.md). Les deux danses utilisent le même profil de chaussure pour poser les pas latéraux.

### En cadence

Les deux partenaires commencent légèrement en retrait du buteur. Les départs sont décalés de 96 ou 169 ms. Toute l’équipe se rejoint sur le rythme avant le premier frappé. La séquence compte huit temps de 342 ms. Les pieds s’écartent, se rapprochent, puis une pointe s’avance pendant que le bassin descend. Le motif repart de l’autre côté. Les paumes se rejoignent sur les temps 2, 4 et 6. Pour finir, les équipiers lèvent le poing extérieur. Les deux équipes exécutent la chorégraphie en miroir.

Les tableaux `teamFeet` et `teamHips` contrôlent respectivement les appuis et le transfert du poids. Les appuis restent dans le repère du terrain pendant que le bassin se déplace. Le balancement des épaules, le regard et les cheveux suivent avec des décalages distincts.

### Coupé-décalé

La variante 5 réutilise la mise en scène de « En cadence » (trois joueurs de champ, départs décalés de 80 ou 150 ms, caméra large) avec la fonction `shake`. Le bassin descend à chaque temps, le buste tourne de ±17° et se penche de ∓10°, le pied du temps se lève de 12 cm et le bras du même côté part vers l’avant et le haut. Aux deux derniers temps, tout le monde lève les deux mains. La chorégraphie est générique : aucun geste signature d’une personne réelle n’est reproduit. Elle reste à faire valider par des danseurs ivoiriens (plan, phase 3).

### Mains

La scène appelle `celebrationGrip(variant, t, arm, hero)` pour chaque avant-bras. Le temps est compté depuis le but, comme pour `celebrate`. Le bras gauche porte l’indice 0 et le droit l’indice 1. La fonction renvoie la valeur du morph `Grip` entre 0, paume ouverte, et 1, poing fermé. Les mains s’ouvrent au cours de la glissade et restent détendues en avion. Les paumes s’ouvrent avant les frappés collectifs et se referment pour le salut.

## Variante partagée

`matchCelebration` de [goalShow.ts](../src/goalShow.ts) tire la variante d’un nombre déduit du match au moment du but : rang du but (`score`), buteur, camp et instant au 1/120 s. Ces quatre valeurs sont dans l’instantané réseau et l’horloge du match est figée pendant le but : l’hôte et l’invité du Wi-Fi voient la même danse et le même cri. La règle « jamais deux fois de suite » reste celle de `nextCelebration` ; au premier but d’un match la variante précédente est ignorée, pour que les deux appareils partent du même point quel que soit le match joué avant. `Math.random` n’est plus lu. L’atelier et le banc de tournage imposent toujours leur variante par `preview`.

## Effets autour de la célébration

Les poses et la caméra restent ici ; les effets sont dessinés par la famille « buts » ([buts.md](buts.md), section « Effets du but »), qui ne lit que ce que la scène lui expose (`hero`, `variant`, point au sol `slideX`, `slideZ`).

- **Confettis** en trois dimensions : rectangles de 24 à 38 cm aux deux teintes du club qui marque, mêlés des papiers du stade, qui tombent, rebondissent une fois et se posent. Un couloir de 1,3 m reste libre devant le buteur ; le volume suit le champ de la caméra.
- **Marques** à l’ouverture du plan, derrière le groupe : étoiles de la signature pour un but sur spéciale, arche du motif du club et serpentins pour un combo d’équipe, étoiles et couronnes d’or pour un but décisif.
- **Glissade** : à l’appui des genoux (1,6 s), bouffées de part et d’autre et onde courte au sol, puis une gerbe posée le long du trajet d’après la loi de la glissade (2,23 m en 1,45 s). Matière et couleur suivent le sol du stade.
- Les petites lumières floues de l’ancien calque ont disparu : il ne reste que des formes nettes, cernées d’encre.

## Retour au jeu et galerie

Le [terrain](../src/pitch.ts) réserve une ombre à chaque modèle et une autre au ballon. L’ombre du ballon suit aussi les relances à la main. Les deux renforts et leurs ombres disparaissent à la reprise sur petit terrain. Pendant un pénalty, seuls le gardien et le tireur restent dans le plan. La galerie montre le modèle choisi, puis le joueur et son partenaire de relance ou le gardien adverse dans la démonstration. Le menu conserve le jonglage de LN, Aïcha et Loïc.

Les [traînées](../src/trail.ts) de la Rasante et de la Vrille reprennent les couleurs des techniques. La frappe basse de Nono laisse de courtes lignes parallèles au trajet. Deux rubans se croisent dans le sillage de la frappe de Grâce. Dans [le geste de frappe](../src/strike.ts), le pied de Nono termine plus bas après le contact. Grâce enroule du droit en miroir du pied gauche d’Aïcha. La [foulée](../src/stride.ts) donne à Nono un balancier plus large et à Grâce un retour de coude plus vif.

Le test des frappes couvre les huit modèles à l’arrêt et à 4,7 m/s, avec et sans leur technique. Il contrôle notamment la hauteur de la pointe pour la Rasante, les deux sens d’enroulé et la stabilité des matrices des nouveaux joueurs.

## Vérification et entretien

Le tableau `celebrationVariants` donne les noms et les temps de contrôle à [l’atelier](../src/workshop.ts). Pour ajouter une variante, fournir son nom, une pose comprise entre 0,69 et 3,55 s et la fonction correspondante dans la sélection de plans. Les poses doivent être évaluables directement à l’instant demandé.

Les [tests de mouvement](../tests/stride.test.mjs) couvrent les deux équipes et les six plans en 1 600 × 900 et en 390 × 844. Vingt instants par combinaison vérifient la présence des partenaires, l’accord entre ombres et personnages et le cadrage du buteur. La projection contrôle tous les sommets des tibias et chaussures et un échantillon des autres pièces. Une deuxième série alterne les deux modes sur les mêmes huit modèles et contrôle les couloirs, les ombres et le cadrage des visages pendant la danse collective. Les autres essais vérifient les poids des mains, la synchronisation des paumes, les poses obtenues dans un ordre différent et l’état de la simulation avant et après. La revue visuelle utilise des projections du GLB. Les contrôles géométriques ne garantissent pas l’absence de toute intersection entre vêtements pendant les gestes.
