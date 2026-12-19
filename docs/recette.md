# Recette de Petit Goal 0.7.0

## Campagne 0.7.0 du 18 décembre 2026

La [grille des 24 contrôles](revision-07.md) rassemble les protocoles, les taux et les limites. Pour la comparaison avec la 0.6.0, voir [les trois écarts de score](regression-07.md). La mesure sur téléphone nécessite le matériel de référence.

## Campagne 0.6.0 du 18 décembre 2026

Les [résultats par étape](revision-06.md) couvrent la simulation, les essais à deux, les huit joueurs actifs, les pistes de parole et le chargement. Lors de la première campagne longue, un coup franc pouvait faire quitter le numéro 0 dans le mode individuel historique. Le correctif réserve le changement de contrôleur au mode équipe. La campagne de 180 matchs repasse en entier.

## Campagnes précédentes

Édition du 18 décembre 2026. Les contrôles ci-dessous portent sur la version installée dans le dossier du Bureau. Les réglages de présentation ont aussi été examinés au fil de la réalisation sur une copie de travail. Le [plan comparatif](references.md) relie les changements aux deux jeux observés.

## Résultats de compilation et de simulation

| Contrôle | Résultat |
| --- | --- |
| `npm run portable` sous Node 22.22.2 | Vérification TypeScript et compilation Vite réussies. Un HTML autonome de 21,73 Mo, deux illustrations WebP, deux GLB, vingt extraits MP3 dont dix-neuf utilisés et les notices de licences. |
| `PETIT_GOAL_SOAK=1 npm test` | 200 tests réussis, aucun échec, aucune omission. Un de ces tests exécute 180 matchs simulés de trois minutes avec une impulsion à chaque engagement des Verts et une demande de passe 0,8 s après les prises en main du gardien humain. |
| Match | Trois niveaux, passes et interceptions, contrôle orienté, accélération, changement de joueur, trois formats de cage, frappes chargées, sorties, règles de victoire, séances et penalties isolés. [Mesures du moteur](simulation.md). |
| Tacles | Vérification des deux camps, de l’ordre des contacts et de 360 orientations. Un défenseur qui joue la balle garde le bénéfice d’un choc quasi simultané. La décision reste une règle du jeu à ajuster sur des situations contestées. |
| Bras et jambes | 121 instants de préparation de touche sur chaque ligne pour les deux paumes, avec une tolérance de 1 cm au bord du ballon. Tests sur les semelles du GLB, les virages et la reprise de course. L’élan du penalty est testé à 30, 60, 120 et 144 images par seconde simulées. |
| Filet | Mesures du déplacement des mailles au fond, au toit et sur les côtés, du retour au repos et de la remise à zéro au changement de cage. |
| Entrées | Événements de clavier, gâchettes et manettes virtuelles standard, perte de focus et contacts simultanés. Le test de recouvrement porte sur les deux côtés et le ballon. |
| Téléphone | Voir la [grille des essais physiques](reseau.md#grille-de-validation-réelle). |
| Atelier | Les dix-neuf choix de plan sont vérifiés par `tests/workshop.test.mjs`. Une erreur où Frappe ouvrait la mise en jeu a été reproduite et corrigée. Le plan du tireur a été contrôlé à nouveau. |

La compilation sur le Bureau et celle de préparation ont donné la même empreinte SHA-256 pour le HTML autonome.

```text
add082dd3b927554995957efee3c3bd6cd20745183eaeabceff146503a4bda03
```

## Contrôles de la révision 0.5.2

- Les [tests du panneau](../tests/signboard.test.mjs) couvrent le chrono, le score, la cible des petits buts, les tirs au but, la liste des exercices et le chargement des illustrations. Les [tests de publication](../tests/publication.test.mjs) contrôlent les liens, le soutien GitHub et la concordance des licences.
- En navigateur, après une seconde de jeu, ouvrir Pause, puis Commandes et PS5. Échap a rendu la pause à 2:59. Recommencer a replacé les joueurs à 3:00. Le panneau a été observé de jour et de nuit. Le changement d’onglet PS5 vérifie le guide visuel, sans manette physique.
- Vérifications de l’interface dans des fenêtres de navigateur sur ordinateur, en portrait et en paysage, de 320 × 568 à 1 280 × 720. L’essai de l’entraînement a notamment utilisé 932 × 430. Les marges du menu d’exercice et la place du bouton GitHub sur petit écran ont été ajustées.

## Contrôles de la révision 0.5.1

- Les [tests d’effectifs](../tests/teams.test.mjs) comptent trois joueurs de champ de chaque côté dans les quatre modes. La Santé et le 2-0 du dimanche ajoutent Yvan et Brice aux buts. Vérification de l’engagement, de la relève, des remises en jeu, des séances et du jeu libre. Les trois partenaires sont sélectionnables à la relance sur 1 080 cas à 144 Hz.
- En navigateur, les deux libellés du mode et la galerie correspondent au terrain sélectionné. La combinaison ↓ + J à l’engagement transfère le contrôle à Nono et affiche la Rasante. Le retour de stick au neutre pendant une seule image est testé après réception par Yvan dans huit directions à 30, 60 et 144 Hz.
- Sur le terrain, la transition a atteint une part de nuit de 0,52 avant une inversion manuelle vers le jour. Après inversion, une lecture à 0,31 confirme le passage par des valeurs intermédiaires. Aucun redémarrage du match. Les [contrôles de lumière](eclairage.md) complètent cet essai.
- La [campagne de stabilité](simulation.md) relève 538 relances reçues par la cible sur 568, dont 380 sur 390 en contrôle d’équipe. Les 7 680 comparaisons de surfaces des huit personnages ne signalent aucune traversée des vêtements sur les poses échantillonnées dans Blender.

## Historique des contrôles de la révision 0.5

- Essai en navigateur à 1 152 × 765. LN donne en retrait avec gauche + J. Yvan reçoit et sort de la surface avec la flèche droite seule. Le ballon perdu laisse la cage exposée. Dans cet essai les Rouges marquent et LN reprend le contrôle pour l’engagement.
- À 844 × 390 avec les commandes tactiles, l’exercice 03 démarre ballon en main. Après un appui sur Poser, le bouton Dégager redevient Tir, les passes Lob et Percée reparaissent et une direction déplace Yvan. Les [tests des gardiens](../tests/keepers.test.mjs) couvrent notamment le retour en courant et la conduite au-delà du milieu.
- Conseil de rotation visible à 320 × 568 et 390 × 844. À 844 × 390, le conseil disparaît. Le bouton Plein écran entre et sort du mode demandé dans le navigateur de test. La disponibilité native, les encoches et les gestes simultanés restent à contrôler sur téléphone physique.

- Quatre tests du moteur couvrent l’attente au milieu, l’exécution du premier geste, le réengagement après un but adverse et le coup d’envoi automatique des Rouges. Dans le navigateur, le passage jour/nuit conserve LN et le chrono à 3:00. La passe avec J lance le jeu et donne le contrôle à Aïcha.
- Les [tests d’interface](../tests/interface.test.mjs) vérifient les quatre onglets, les glyphes en match et durant les exercices et les conditions d’injection du script Vercel. Dans une fenêtre de 1 152 × 765, toutes les touches mesurées dans les listes Clavier et PS5 occupent 28 × 28 pixels CSS.

- Les [six ateliers](../tests/training.test.mjs) ont été parcourus avec des entrées clavier simulées aux trois difficultés et à 30, 60 et 144 images par seconde. La lecture des consignes laisse Yvan en attente et quatre minutes de jeu libre ne déclenchent aucun arrêt au chrono.
- Le [test de la cour](../tests/stride.test.mjs) reconstruit les pivots du GLB et compare les neuf contacts à la surface des chaussures. Le point échantillonné le plus proche du centre du ballon est à moins de 4 mm de la surface attendue lors de chaque contact. Le seuil de régression est de 10 mm. La boucle se referme et le milieu de chaque arc vérifie la chute sous la gravité.
- Le [banc gardiens](simulation.md) produit 92, 112 et 138 arrêts sur les mêmes 204 trajectoires par niveau. Cette série correspond à l’ancien effectif à six. Ces mesures portent sur des scénarios fixes. Les tests exercent également la sortie au pied, la passe, le tir, l’interception, le repli et la tentative de tir dans une cage vide.
- Les 5 760 comparaisons de surfaces dans Blender échantillonnent les poses de course et de célébration. Le lecteur de PlayCanvas décode les positions et normales des expressions et des mains. Voir [personnages](personnages.md).
- En navigateur, contrôle du menu en 1 024 × 640, 390 × 844 et 844 × 390. La première passe laissait le volet sur une partie de LN en paysage. Le cadre a été décalé. Les essais sur la cour, le duel avec Brice, le guide tactile et la pause ont guidé la seconde passe. Les plans Course, Élan, Péno, Filet, Éclat et Le trio ont été ouverts en atelier.

## Historique des contrôles de la révision 0.4

- Les [tests de match](simulation.md) couvrent notamment 720 situations de sortie de but. Dans les 90 parties avec contrôle d’équipe et aucune intervention humaine, le premier joueur à reprendre la relance du gardien vert était le destinataire prévu dans 665 cas sur 667. Les 90 autres parties concernent le contrôle individuel interne.
- La galerie emploie les actions du match. Les tests lancent les six démonstrations et vérifient le résultat des passes, les trajectoires, les recharges et la durée aux différentes cadences. Le bouton **Voir le geste** a été examiné au navigateur sur la fiche d’Aïcha, de Brice et de LN.
- Les examens de la course et des quatre célébrations en atelier complètent les contrôles de projection du modèle. Le test du tirage vérifie la répartition et l’absence de répétition. Les petites cages ont été inspectées de biais et les tests de la traverse tiennent compte de la différence de profondeur du toit.
- Les contrôles ont porté notamment sur 1 070 × 610, 945 × 542, 844 × 390 et 390 × 844. La fiche en portrait a été déplacée. Sur la partie La Santé, le chargeur, les commandes, le passage à la défense, la pause et le chevron de relance ont été inspectés. L’atelier a servi à vérifier la distance des pénos et le mouvement de la touche.

- En jouant la séance sur le serveur du Bureau en 1 280 × 720, la réplique initiale du public apparaissait sur le visage de Brice. La position tient désormais compte de la hauteur projetée de la barre et de la place entre les commandes. Un test protège la zone comprise entre les montants et le ballon pour neuf formats et trois largeurs de bulle.

## Archive des contrôles de la révision 0.3

- Le banc de tir de [la simulation](simulation.md) répète les tirs à trois niveaux et deux vitesses. Avec les nouveaux gardiens, la campagne de 180 matchs va à son terme. Les relances conservent la direction malgré un appui plus court qu’un pas physique.
- La caméra du penalty conserve les deux poteaux et l’élan du 9:21 au 21:9. La visée reste verrouillée même à 144, 165 et 240 images par seconde simulées.
- La [galerie](portraits.md), le changement de rendu et les deux bannières ont été inspectés en navigateur. Le contrôle Blender porte sur 2 400 poses de hanche. Les tests de prise vérifient les deux paumes sur les deux orientations.
- L’atelier a servi à examiner Prise, Parade, Péno et Frappe. Le menu a été examiné notamment à 1 280 × 720, 844 × 390 et 390 × 844. Le 2-0 a été lancé en simulation d’écran de téléphone avec les commandes tactiles visibles.

## Parcours de régression dans le navigateur

Ces manipulations reprennent aussi les essais de la version précédente. Les périphériques physiques demandent un essai séparé.

1. Ouvrir la version autonome via HTTP sur la boucle locale. Le menu montre la partie de jongles de LN, Aïcha et Loïc, le logo, le niveau de difficulté et le lien LN. Vérifier que le son est actif au premier match, puis le couper et recharger pour contrôler la mémorisation. Le sélecteur passe de La Santé à Mini Goal en un cran vers la droite, sans option de développement.
2. Comparer le cadrage en trois quarts, la vue large, la vue de côté et l’éclairage de soirée. Le changement d’heure conserve les silhouettes sur le terrain. L’horizon et les lampadaires sont visibles en vue basse. Le chevron de passe et le marqueur jaune sont distincts.
3. Sur une fenêtre de 844 × 390, activer la disposition inversée et les grandes commandes. Passer en 390 × 844 et contrôler la séparation du score, des outils et des commandes. Après ajustement, reprendre la version autonome en 812 × 375, stick à gauche. Les boutons des deux passes supplémentaires se retirent hors possession. Les silhouettes et le ballon peuvent toujours passer sous les commandes, désormais translucides lors du recouvrement.
4. En Mini Goal, observer une sortie latérale, la balle tenue en position haute, le retour au jeu, l’appel « Ah, le poteau ! », la pause et le retour au menu.
5. Sur le serveur de développement du Mac, `?touche=face` puis Jouer conduit à la touche sur la ligne opposée. `?penos=1` puis Jouer ouvre la séance avec le gardien et les deux poteaux en vue. `?atelier=1` permet d’inspecter les poses sans minuterie. Le plan Glisse réunit le personnage qui a marqué et ses partenaires. La pose Filet illustre le creux au point d’impact.
6. Une manette PlayStation a été signalée connectée par le navigateur pendant les essais de la version 0.2. La coupure et la reconnexion, les gâchettes et la latence doivent encore être évaluées en conditions réelles. Les tests Xbox utilisent un périphérique simulé.

## Limites et prochain essai

- Les dimensions de navigateur ne reproduisent pas les performances, les encoches, le Bluetooth ou le multipoint d’un appareil physique. Voir les [essais sur téléphone](telephone.md).
- La version autonome a été exécutée en HTTP local. L’ouverture directe par le protocole fichier n’a pas été confirmée dans ce navigateur.
- Les appels ont été montés et contrôlés séparément. Le niveau relatif de la voix, de la moto et de la foule sur de vrais haut-parleurs de téléphone reste à écouter.
- Les cheveux et les articulations sont stylisés. Les mèches sont entraînées par groupes. Le solveur de semelle gère le terrain, la collision de la balle conserve une portée simplifiée. Sur les grands virages, le pied d’appui peut se recaler.
- Les 180 simulations contrôlent la stabilité numérique. Jouer des parties avec des débutants et des habitués reste nécessaire pour juger le rythme des récupérations et la difficulté des pénos.
- La publication sur Internet, les droits de diffusion des prises, le jeu entre personnes distantes et les objectifs de performance sont repris dans la [feuille de route](feuille-de-route.md).

## 0.8.0 · 18 décembre 2026

La [revue des quinze lots](revision-08.md) contient les résultats des tests et les limites de la version. Pour les différences de silhouettes, comparer les masques de la [campagne optique](mesures-pixels.md). Pour la remise, suivre le [film de Biyem](renders/ramasseurs/biyem/apres/ramasseurs.webm) puis tester les deux côtés du terrain et les commandes de passage rapide. Les cas historiques de tacle avec avertissement sont retirés de la recette actuelle.
