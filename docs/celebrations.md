# Les cinq célébrations

Révision 0.5 du 18 décembre 2026. Le but dure 3,55 secondes à l’écran. Le plan du [filet](filet.md) en occupe les 0,69 premières secondes. De 0,43 à 1,06 s, le bandeau de score relie ce plan à celui des joueurs. Il utilise le score de la séance pour les tirs au but. Le plan Éclat de l’atelier le montre à 0,72 s. [La scène](../src/scene.ts) choisit une variante au début de chaque but et conserve son indice. [Le module de célébration](../src/celebration.ts) reçoit cet indice en dernier argument de `celebrate`. L’indice zéro sert aussi de valeur de repli.

| Indice | Plan | Pose de contrôle depuis le but | Mouvement |
| --- | --- | --- | --- |
| 0 | Glissade | 1,95 s | Saut, réception sur les deux genoux, glissement freiné et bras qui s’ouvrent. La caméra descend près de la terre. |
| 1 | Poing levé | 1,28 s | Flexion, impulsion, genou levé à l’opposé du bras, réception et second salut. |
| 2 | Avion | 2,10 s | Course en courbe, ouverture des bras et bascule des épaules. La caméra précède le buteur. |
| 3 | Pas croisés | 2,42 s | Huit temps avec transferts du poids, pas en avant et de côté, puis croisement des avant-bras. Les partenaires applaudissent. |
| 4 | Le trio | 2,83 s | Danse collective avec départs décalés, pas latéraux, pointes en avant, trois frappés de mains et salut final. |

## Mise en scène

Les positions sont propres au plan de célébration. Les coordonnées du match, le score et l’horloge restent inchangés. Seuls les trois membres de l’équipe qui marque et leurs ombres sont activés. La caméra recule sur les écrans étroits pour garder les mains dans le cadre. Le trio a besoin de plus de largeur pour montrer les équipiers. Les coordonnées et le degré de glissement renvoyés au module d’effets réservent le panache de poussière à la glissade.

Le repli des genoux respecte une hauteur minimale calculée à partir des semelles. Pendant le saut du salut, le bassin suit un arc indépendant du mouvement des jambes. Les coudes sont résolus à partir des positions visées des paumes et des longueurs des deux segments du bras. La course en avion et les arrivées des partenaires réutilisent [le cycle de course](appuis.md). Les deux danses utilisent le même profil de chaussure pour poser les pas latéraux.

### Le trio

La chorégraphie a été conçue pour les trois amis de Petit Goal. Les deux équipiers commencent légèrement en retrait du buteur. Le premier départ est décalé de 96 et 169 ms. Les trois personnages se rejoignent sur le rythme avant le premier frappé. La séquence compte huit temps de 342 ms. Les pieds s’écartent, se rapprochent, puis une pointe s’avance pendant que le bassin descend. Le motif repart de l’autre côté. Les paumes se rejoignent sur les temps 2, 4 et 6. Pour finir, les équipiers lèvent le poing extérieur. Les deux équipes exécutent la chorégraphie en miroir.

Les tableaux `trioFeet` et `trioHips` contrôlent respectivement les appuis et le transfert du poids. Les appuis restent dans le repère du terrain pendant que le bassin se déplace. Le balancement des épaules, le regard et les cheveux suivent avec des décalages distincts.

### Mains

La scène appelle `celebrationGrip(variant, t, arm, hero)` pour chaque avant-bras. Le temps est compté depuis le but, comme pour `celebrate`. Le bras gauche porte l’indice 0 et le droit l’indice 1. La fonction renvoie la valeur du morph `Grip` entre 0, paume ouverte, et 1, poing fermé. Les mains s’ouvrent au cours de la glissade et restent détendues en avion. Les paumes s’ouvrent avant les frappés du trio et se referment pour le salut.

## Vérification et entretien

Le tableau `celebrationVariants` donne les noms et les temps de contrôle à [l’atelier](../src/workshop.ts). Pour ajouter une variante, fournir son nom, une pose comprise entre 0,69 et 3,55 s et la fonction correspondante dans la sélection de plans. Les poses doivent être évaluables directement à l’instant demandé.

Les [tests de mouvement](../tests/stride.test.mjs) couvrent les deux équipes et les cinq plans en 1 600 × 900 et en 390 × 844. Vingt instants par combinaison vérifient la présence des partenaires, l’accord entre ombres et personnages et le cadrage du buteur. La projection contrôle tous les sommets des tibias et chaussures et un échantillon des autres pièces. Les autres essais vérifient les poids des mains, la synchronisation des paumes, les poses obtenues dans un ordre différent et l’état de la simulation avant et après. La revue visuelle utilise des projections du GLB. Les contrôles géométriques ne garantissent pas l’absence de toute intersection entre vêtements pendant les gestes.
