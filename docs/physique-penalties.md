# Les tirs au but et les gants

## Décisions du 18 décembre 2026

- [Match](../src/match.ts) décide du départ, du gardien, du tir et de l’issue à 120 Hz. La [physique](../src/shootout/physics.ts) ne lit aucune entrée graphique. La graine avant dispersion accompagne la frappe pour que la relecture puisse reconstruire la courbe.
- Les deux axes de visée sont continus. Le signe de la largeur s’inverse en coordonnées du terrain lorsque l’autre équipe tire. La droite à l’écran reste donc la droite de la cible. Les commandes permettent de dépasser de 15 % chaque poteau et le haut de la barre.
- Le tireur peut doser pendant six secondes. L’élan dure 72 pas, soit 0,60 s. Les indices d’appui apparaissent dans les 12 derniers pas. Le tir automatique conserve la visée et la puissance en cours. Le raccourci des tests historiques qui ne fournissent que l’impulsion de frappe garde son départ immédiat.
- Le gardien qui se décale peut couvrir 55 % de chaque demi-cage avant son impulsion. Son entrée de plongeon porte le numéro du pas. Un retard de transport allant jusqu’à 60 pas peut être rattrapé tant que le contact n’est pas résolu. L’IA choisit son départ entre 18 pas avant et 12 pas après la frappe. Sa lecture de la direction et de la hauteur passe de 20 % à 35 % puis 50 % selon le niveau.
- Pour un gardien sans indice, le tirage initial donne 49,27 % à gauche, 6,5 % au centre et 44,23 % à droite. Un écart d’au moins deux tirs entre les côtés déplace 15 points de probabilité vers le côté le plus visé. Après un piqué, l’IA ajoute 18 points au centre.
- Un gardien humain parti plus de 0,25 s trop tôt expose son choix. Le tireur IA peut alors opter pour le côté opposé avec une probabilité de 50 %. Au niveau difficile, il présente un faux indice horizontal un tir sur cinq et évite la dernière zone visée.

## Balistique

La distance du point au but est de 7 m. Le ballon des pénalties a un rayon de 11 cm. Le mouvement sous une pesanteur de 9,81 m/s² est intégré en trois sous-pas par pas du match. Le calcul initial résout le temps de vol de la trajectoire basse pour viser le point convenu en conservant la vitesse imposée. Le tir placé courbe légèrement, avec une accélération latérale de `−1,8 × u` m/s².

| Frappe | Vitesse de départ | Dispersion |
| --- | --- | --- |
| Placée | 12 à 28 m/s | normale |
| Puissante | 15 à 31 m/s | double |
| Piquée | 9 à 11 m/s | normale |

Pour la puissance `p` et le sang-froid `c`, l’écart type en mètres vaut `0,068 + 0,05 × (1 − c) + 0,355 × max(0, 4p − 3)²`. Ces coefficients ont été ajustés à la taille du cadre et aux résultats des séries ci-dessous. Deux tirages gaussiens indépendants donnent les écarts horizontal et vertical. Le biais vertical vaut +0,6 écart type au-dessus de 85 %. Le multiplicateur de précipitation vaut 1,5 avant 0,3 s. La feinte de bras du gardien humain augmente de 12 % la dispersion du tireur IA.

Dans **La Santé**, un nul après trois minutes déclenche la [séance de tirs au but](fin-match.md). Dans la cage de 5,80 × 2,60 m, la portée nominale du plongeon vaut 39 % de la largeur, soit 2,262 m. La portée effective varie selon la hauteur et le temps écoulé depuis l’impulsion.

En **Petit Goal**, les deux équipes jouent sans gardien. Une égalité à trois minutes reste un nul. Dans les deux modes, les tacles ne provoquent aucun penalty.

## Contact et animation

Les deux gants ont chacun une sphère de 10 cm. Les avant-bras, le tronc et les jambes utilisent des capsules. Une prise requiert une vitesse sous 15 m/s et un contact simultané des mains ou d’une main et du buste. Une parade réfléchit la vitesse autour de la normale avec une restitution choisie de 0,42 et ajoute la vitesse du gant. Une claquette oriente le ballon de 10 à 25° si cela permet de franchir le cadre. Un effleurement conserve 81 % de la vitesse longitudinale. Les montants emploient un coefficient de 0,80, avec les diamètres du modèle de terrain. Le ballon peut donc encore marquer après un contact. La simulation continue les rebonds une fois le résultat enregistré.

Les neuf gestes sont des courbes originales dans [le système de pose des gardiens](../src/keeperPose.ts). La poussée dure 0,10 s, puis viennent 0,25 s d’extension et 0,35 s de descente. Une glissade de 43 cm accompagne la réception d’un plongeon latéral. Le relevé dure 0,80 s. Les deux chaînes de jambes reprennent le solveur d’appui du jeu et les deux bras utilisent sa cinématique inverse. La main la plus proche ferme le dernier écart au contact, avec une légère vibration pendant l’arrêt sur image. Après une parade, le gardien lève le poing. Il conserve le ballon dans le cas d’une prise.

### Du coup de sifflet à la fin du geste

Dans La Santé, une égalité à la fin du temps réglementaire immobilise les deux équipes et le ballon pendant le tirage. Le premier duel commence après 4,2 secondes. L’invité en ligne reste aussi à l’arrêt quand il maintient son stick incliné.

Sur une prise de face, le ballon visible reste au point d’impact puis le gardien le ramène entre ses deux paumes devant le buste. Sur un tir rasant, il fléchit les genoux. En cas de plongeon latéral, il se redresse en reprenant appui au sol avant le ralenti. Les mains restent occupées si le gardien a bloqué le ballon. La position dessinée du ballon ne modifie ni la collision ni le score.

Le tireur amortit la réception et se redresse entre ses appuis. Ses bras et son regard expriment ensuite la joie ou la déception. Les mouvements sont calculés à partir de l’instant de la frappe pour conserver la même gestuelle au ralenti.

## Mesures reproductibles

Avec Node 22 dans le dossier du jeu, exécuter la commande suivante.

```sh
node --experimental-strip-types --test tests/penaltyPhysics.test.mjs tests/spotRig.test.mjs tests/penaltyCatch.test.mjs tests/keeperRecovery.test.mjs tests/penaltyFollowThrough.test.mjs tests/final-whistle.test.mjs
```

| Contrôle | Protocole | Résultat |
| --- | --- | --- |
| 05 | Neuf secteurs au clavier, au stick, puis au doigt. Projection 812 × 375, puissance 65 %, sans gardien | 27 sur 27, écart maximal 20,57 cm |
| 06 | 5 000 cibles uniformes, puissance entre 40 et 100 % | 229 centres hors cadre (4,58 %). Le cadre a également repoussé 191 trajectoires dont le centre était dedans |
| 07 | Viser 65 cm sous la barre et à 65 cm du poteau, deux côtés, 2 000 tirs par puissance | 598 ratés à pleine puissance (29,90 %) et 0 à 65 %, montants compris |
| 08 | Dix paliers de 77,5 à 100 %, 1 000 tirs par palier avec les mêmes tirages | Les erreurs moyennes augmentent de 9,92 à 57,50 cm sans inversion |
| 09 | Piqués au centre, 400 par direction de garde | 800 buts sur 800 contre les plongeons latéraux. 1 but et 231 prises sur 400 face au gardien resté au centre |
| 10 | 10 000 duels à difficulté normale avec cibles et puissances de l’IA | 7 479 buts, 1 929 arrêts, 592 ratés. Tous les rebonds sont pris en compte |
| 11 | Fréquence des arrêts par tiers de hauteur visé sur ces mêmes tirs | Bas 14,28 %, milieu 27,29 %, haut 13,41 %, deux tiers extérieurs du haut 3,93 % |
| 12 | 10 000 choix sans indice ni historique | 4 918 à gauche, 639 au centre, 4 443 à droite |
| 13 | Deux séries de 500 arrêts. Contrôle de l’ancre physique puis des deux gardiens chargés depuis `motion.glb` avec vibration du gant | 0 m à l’ancre. Écart maximal entre la paume et la surface du ballon de 7,3 mm sur le squelette. Neuf poses distinctes, semelle au plus 0,43 mm sous le sol |

Le contrôle 06 isole la dispersion en prenant la position du centre au plan du but avant collision. Le contrôle 07 juge le résultat final du tir sans gardien, y compris un tir repoussé par le cadre. Le contrôle 10 utilise le verdict complet en présence du gardien. Ces trois mesures ont des dénominateurs et des définitions distincts.

La mesure de la paume porte sur le repère anatomique de la main dans la transformation réelle de l’avant-bras, à l’instant du contact. Les os ont leur longueur d’origine. Le test ne mesure pas les pixels dessinés par le GPU et ne remplace pas les essais sur téléphone.
