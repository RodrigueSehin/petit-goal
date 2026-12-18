# Petit Goal 0.7.0 · Du dernier sifflet à la dernière frappe

**18 décembre 2026 · Biyem-Assi · Développé par [LN](https://lndev.me/)**

[Jouer](https://petitgoal.lndev.me/) · [Entrer directement dans une séance](https://petitgoal.lndev.me/?penos=1) · [Les 44 gestes](specials.md) · [Décisions](decisions.md)

## Ce qui change

1. **Dernier coup de sifflet.** Après un match gagné, la feuille de match reste ouverte. Elle réunit les blasons, le score, les actions décisives, les statistiques et le portrait du joueur ou de la joueuse du match, capturé depuis le modèle 3D. Les compteurs additionnent les tentatives et arrêts de la séance au temps de jeu. Les scores restent séparés. Si un gardien arrête au moins deux tentatives, il passe en tête du classement. Voir [la feuille de match](fin-match.md).
2. **Match nul.** Le bandeau, le score, la pièce et le déplacement de caméra durent en tout 4,2 s. Fais glisser un nom pour modifier l’ordre. Chaque personne, gardien compris, tire une fois avant de repasser. Les pastilles portent des symboles. La séance se termine dès que l’écart est définitif, ou par paires après les trois premiers tirs de chaque camp. En cas d’égalité après dix paires le nul demeure. Une séance lancée avec le lien direct permet de rejouer directement aux pénos avec Revanche.
3. **Visée.** Vise les deux axes, dose, puis relâche. La charge atteint son maximum en 0,9 s avant de redescendre. Pour une frappe placée, reste dans le vert entre 55 et 75 %. Un tir puissant va 3 m/s plus vite mais double la dispersion. Un piqué au centre punit une anticipation latérale. Le dernier appui donne un indice pendant 0,10 s. Voir [les commandes](commandes.md).
4. **Gardien.** Décale-toi ou feinte, puis choisis une des neuf directions. Les mains et les volumes du corps suivent le plongeon à 120 Hz. Le ballon peut être capté, repoussé, dévié ou entrer après un effleurement. Les montants et le filet réagissent à l’impact. Le plan de côté dure deux secondes et se passe d’un appui. L’option Effets réduits retire notamment les secousses et le zoom. Les [mesures](physique-penalties.md) précisent les conventions de comptage.
5. **Modes.** La Santé s’ouvre avec trois joueurs de champ et un gardien supplémentaire de chaque côté. Le 2-0 du dimanche utilise la même séance à égalité au chrono. Petit Goal et Mini Goal restent des matchs à trois sans gardien permanent. Un penalty sur faute est une seule tentative. Le premier des [tableaux de règles](simulation.md) donne chaque dimension.
6. **Spéciales.** Onze équipes disposent de quatre gestes identifiés par personne. Une préparation, un profil de vol ou de déplacement, une marque graphique, un son et un contre accompagnent chaque action. Les relances historiques d’Yvan et de Brice restent disponibles. La combinaison Sprint + Tir en défense associe le gardien à Nono ou Grâce. [Le catalogue](specials.md) distingue les actions directes, les gestes contextuels et les essais d’équilibrage.

## Les 24 contrôles

**328 tests réussis, aucun échec, aucun test ignoré** sur le dépôt du Bureau, relais local et 180 matchs d’endurance inclus. Les résultats ci-dessous proviennent des scénarios déterministes de cette révision. Une mesure sur le téléphone cible reste ouverte. Les chiffres ne prédisent pas le pourcentage de réussite d’un joueur réel.

| Nº | Contrôle | Résultat observé |
| --- | --- | --- |
| 01 | Passage à la séance | 200 nuls sur 200 passent par le bandeau et le panneau du nul avant le premier tir. |
| 02 | Feuille du vainqueur | 200 victoires sur 200 donnent le bon résultat et les bons buteurs, six moments au maximum. |
| 03 | Lien direct | La présentation précède la première tentative. Séance compilée parcourue jusqu’au résultat, sans erreur de console. Les quatre coins sont visibles à 667 × 375. |
| 04 | Arrêt anticipé | 64 suites de six résultats pour chacun des deux premiers tireurs possibles. Aucune des 128 suites ne s’arrête trop tôt ou trop tard. |
| 05 | Visée à 65 % | 27 sur 27. Neuf cibles par méthode sur clavier, stick et projection tactile simulés. Erreur maximale de 20,57 cm. |
| 06 | Dispersion aléatoire | 229 sur 5 000, soit 4,58 % des centres hors cadre. Les 191 trajectoires supplémentaires repoussées par les montants sont comptées à part. |
| 07 | Tir en lucarne | À 65 cm de chaque bord visé, 598 échecs sur 2 000 à pleine puissance, montants compris, soit 29,90 %. Aucun sur 2 000 à 65 %. |
| 08 | Risque | Les dix moyennes croissent de 9,92 à 57,50 cm au-delà de 75 % de puissance. |
| 09 | Piqué | Au centre, 800 buts sur 800 face aux plongeons latéraux, un seul sur 400 face au gardien resté au centre. |
| 10 | Gardien normal | Sur 10 000 duels, 7 479 buts, 1 929 arrêts et 592 ratés. |
| 11 | Hauteur | 27,29 % d’arrêts à mi-hauteur, 14,28 % en bas, 13,41 % en haut, dont 3,93 % dans les secteurs hauts extérieurs. |
| 12 | Plongeon sans indice | 4 918 à gauche, 639 au centre, 4 443 à droite sur 10 000 décisions. |
| 13 | Appui et contact | Écart maximal de 7,3 mm entre paume et balle sur 500 arrêts. En complément, 648 poses de frappe donnent au plus 11,4 mm entre le soulier et la balle, et 2,85 mm entre appui et sol. |
| 14 | Effets | 20 graines jouées deux fois, avec et sans réduction des effets. Même histoire, score, issue de chaque relecture et état final du générateur. |
| 15 | Deux postes | 50 séances, dont des revanches à côtés inversés. 308 tirs concordants avec 150 ms simulées par trajet. Le test compare également les relectures à partir de la graine transmise. |
| 16 | Accueil | Ouverture vierge, Jouer, 2J et ancien réglage reviennent à La Santé en 3 + 1. Un autre mode reste accessible par choix explicite. |
| 17 | Attribution | 44 profils pour les 44 personnes, vérifiés dans les deux camps. |
| 18 | Différences | Les 946 paires diffèrent sur au moins trois axes, dont un de jeu. |
| 19 | Trajectoires | Sur les 105 paires de frappes, la plus petite distance moyenne est 0,581 m entre Tonnerre et Chilena. |
| 20 | Équilibre | 300 essais par profil mesuré. Les écarts maximaux aux moyennes sont de 11,13 points pour les frappes, 10,26 pour les passes, 8,95 pour les dribbles. Les parades s’écartent du témoin de 12,67 points au plus. |
| 21 | Six gestes historiques | Moins de 0,000001 m d’écart maximal sur les 600 premières millisecondes comparées au témoin de la 0.6.0. |
| 22 | Pas de spéciale en séance | Aucun départ forcé parmi les 44 gestes. |
| 23 | Régression | 24 sur 24 identiques en relecture historique. Avec les nouvelles règles, 21 journaux identiques et trois scores modifiés à partir d’une faute. Les graines 1008, 1011 et 1020 sont [analysées individuellement](regression-07.md). |
| 24 | 60 i/s sur téléphone | **À mesurer.** Les deux bancs sont intégrés. Aucun Android physique de référence n’était accessible pour relever les temps. |

## Relevé graphique sur ordinateur

Dans le navigateur de l’ordinateur, le compteur a affiché **119,5 i/s** sur les cinq premières tentatives à 740 × 375, avec un temps de trame au 95e percentile de 9,4 ms. Le tableau final indiquait 1–3 et un arrêt pour Brice. Le test de Tonnerre avec 300 segments a donné **108,1 i/s** sur 153 images de traînée, avec un 95e percentile de 9,3 ms. Ces deux observations mesurent les intervalles entre mises à jour du jeu. Elles ne certifient pas le débit du GPU ou la fluidité d’un Android.

La détection PlayStation a affiché le statut de connexion et les consignes Croix et stick gauche. La manipulation complète des deux types de manettes reste à essayer physiquement. Le navigateur n’a signalé aucune erreur console sur les séances parcourues. La compilation signale la taille du module JavaScript principal, environ 2,67 Mo avant compression et 768 ko après gzip. La page autonome fait 10,94 Mo.

## Reproduire les contrôles

Depuis la racine du dépôt, avec Node 22, exécuter `npm ci`, puis `npm run portable`. La commande `npm test` exécute les contrôles sans rendu. Sur une machine qui permet deux ports locaux, la commande ci-dessous ajoute l’essai de relais et la campagne longue.

```sh
PG_LOOPBACK=1 PETIT_GOAL_SOAK=1 npm test
```

- Les [écrans](../tests/endScreens.test.mjs), les [scénarios à deux](../tests/shootout.test.mjs), la [physique](../tests/penaltyPhysics.test.mjs), les [paumes](../tests/spotRig.test.mjs), le [pied](../tests/penaltyBoot.test.mjs), le [catalogue](../tests/specials.test.mjs) et les [témoins](../tests/reference07.test.mjs) peuvent aussi être exécutés séparément.
- Sur le téléphone de référence, passer en paysage et désactiver Effets réduits. Ouvrir [la mesure des pénos](https://petitgoal.lndev.me/?mesure=1&penos=1). Conserver une séance d’au moins cinq tirs. Le panneau garde le relevé des cinq premières tentatives au dénouement de la cinquième. Une séance terminée en quatre tirs est trop courte pour ce relevé.
- Ouvrir [la mesure de charge graphique](https://petitgoal.lndev.me/?mesure=1). Avec LN, maintenir Tir pour lancer Tonnerre. Répéter en attendant la recharge. Relever le nombre d’images ayant rendu la traînée, les images par seconde et le temps au 95e percentile. Comparer au [rendu ordinaire à 24 segments](https://petitgoal.lndev.me/?mesure=1&particules=24). Le banc réserve 300 segments pour la traînée en charge. Les mesures restent sur l’appareil.
- Noter modèle, navigateur, résolution, fréquence d’écran et échauffement. La fenêtre étroite testée sur ordinateur valide le cadrage. Elle ne mesure ni la performance GPU du téléphone ni la latence réelle d’un doigt, d’une DualSense ou d’une Xbox.

## Suite

Le son reste coupé à l’ouverture. Les cris apparaissent en texte et peuvent être prononcés par une voix locale disponible dans la langue de l’équipe. Il reste à enregistrer et valider les voix régionales. Les mouvements de parade et de frappe sont calculés à partir des squelettes existants. Les chutes, les réceptions et le retourné peuvent encore bénéficier de prises de mouvement dédiées. Les tests à deux sur deux appareils physiques restent à faire.

[Historique des choix](decisions.md) · [Campagne précédente](revision-06.md) · [Suite du projet](feuille-de-route.md)
