# Les quatre célébrations

Le but dure 3,55 secondes à l’écran. Le plan du [filet](filet.md) en occupe les 0,69 premières secondes. [La scène](../src/scene.ts) choisit une variante au début de chaque but et conserve son indice. [Le module de célébration](../src/celebration.ts) reçoit cet indice en dernier argument de `celebrate`. L’indice zéro sert aussi de valeur de repli.

| Indice | Plan | Pose de contrôle depuis le but | Mouvement |
| --- | --- | --- | --- |
| 0 | Glissade | 1,95 s | Saut, réception sur les deux genoux, glissement freiné et bras qui s’ouvrent. La caméra descend près de la terre. |
| 1 | Poing levé | 1,28 s | Flexion, impulsion, genou levé à l’opposé du bras, réception et second salut. |
| 2 | Avion | 2,10 s | Course en courbe, ouverture des bras et bascule des épaules. La caméra précède le buteur. |
| 3 | Pas croisés | 2,42 s | Huit temps avec transferts du poids, pas en avant et de côté, puis croisement des avant-bras. |

## Mise en scène

Les positions sont propres au plan de célébration. Les coordonnées des personnages dans le match, le score et l’horloge restent inchangés. Les deux partenaires arrivent du fond, décalés dans le temps, de part et d’autre du buteur. Seuls les trois membres de l’équipe qui marque et leurs ombres sont activés. La distance de caméra augmente sur les écrans étroits pour laisser la place aux mains. Les coordonnées et le degré de glissement renvoyés au module d’effets réservent le panache de poussière à la glissade.

Le repli des genoux respecte une hauteur minimale calculée à partir des semelles. Pendant le saut du salut, le bassin suit un arc indépendant du mouvement des jambes. Les coudes sont résolus à partir des positions visées des paumes et des longueurs des deux segments du bras. Les doigts sont solidaires de l’avant-bras sur le modèle actuel. Le geste du poing levé conserve donc la forme de main du GLB. La course en avion et les arrivées des partenaires réutilisent [le cycle de course](appuis.md). Les pas croisés emploient le même profil de chaussure avec une suite de points d’appui latéraux.

## Vérification et entretien

Le tableau `celebrationVariants` donne les noms et les temps de contrôle à [l’atelier](../src/workshop.ts). Pour ajouter une variante, fournir son nom, une pose comprise entre 0,69 et 3,55 s et la fonction correspondante dans la sélection de plans. Les poses doivent pouvoir être évaluées directement à l’instant demandé.

Les [tests de mouvement](../tests/stride.test.mjs) couvrent les deux équipes et les quatre plans en 1 600 × 900 et en 390 × 844. Vingt instants par combinaison vérifient la présence des partenaires, l’accord entre ombres et personnages et le cadrage du buteur. La projection contrôle tous les sommets des tibias et chaussures et un échantillon des autres pièces. D’autres vérifications comparent les poses obtenues dans un ordre différent et l’état de la simulation avant et après. La revue visuelle utilise des projections du GLB. Les contrôles géométriques ne garantissent pas l’absence de toute intersection entre vêtements pendant les gestes.
