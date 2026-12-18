# Simulation de Petit Goal

État du 18 décembre 2026. Le moteur de match se trouve dans [src/match.ts](../src/match.ts). Les règles décrites ici sont celles du moteur. L’interface peut n’en proposer qu’une partie. Le match se déroule dans le navigateur contre des adversaires simulés localement. La connexion à un serveur de matchs n’est pas requise.

## Jouer

L’équipe humaine, indices 0 à 2, attaque vers la droite. Les trois adversaires, indices 3 à 5, attaquent vers la gauche. Personne n’est gardien fixe. Le terrain mesure 28 m sur 16 m et les cages 3,60 m sur 1,45 m. Les dimensions et le rayon de 18 cm du ballon sont des choix de lisibilité pour cet essai.

Le porteur conduit la balle automatiquement. Pour faire une passe, viser un partenaire puis appuyer sur la commande choisie. Le repère indique le destinataire. Sans direction, le moteur privilégie le partenaire libre le mieux placé. À la réception, pousser le stick ou maintenir une direction pour orienter le premier appui.

| Geste | Quand le choisir | Résultat |
| --- | --- | --- |
| Passe au sol | Un partenaire est disponible près du porteur. | La passe vise ses pieds avec une légère avance sur sa course. Un adversaire sur la trajectoire peut la couper. |
| Passe en profondeur | Le partenaire peut accélérer vers le but. | Le ballon vise un point de 1,4 à 3,8 m devant le partenaire, ajusté à sa course et aux limites du terrain. Il rejoint automatiquement la trajectoire. |
| Passe lobée | Un adversaire coupe le couloir au sol. | La balle décrit une cloche vers le partenaire. Un défenseur peut encore intervenir avant la montée ou pendant la descente. La réception amortit progressivement la hauteur du ballon. |

Pour tirer, utiliser la commande de tir et viser en haut ou en bas de l’écran pour choisir un côté de la cage. Le tir sans direction cherche une ligne dégagée. La dispersion augmente à longue distance. Un tir ou une passe dans les 260 ms précédant un contrôle peut déclencher une remise en première intention.

| Option du moteur | Comportement |
| --- | --- |
| `control: 'team'` | Le contrôle suit le porteur et passe au destinataire dès une passe. En défense il rejoint automatiquement un partenaire nettement mieux placé. Le changement manuel a priorité pendant 1,75 s hors prise de balle. |
| `control: 'solo'` | Le joueur 0 reste sous contrôle humain. Ses deux coéquipiers jouent librement. Appuyer sur passe lorsque l’un d’eux a la balle permet de la réclamer. L’appel reste valable 1,6 s. |
| `rule: 'three'` | La première équipe à trois buts gagne, sans limite de temps. |
| `rule: 'timed'` | Trois minutes de jeu effectif. À égalité au terme des 180 secondes, une séance de tirs au but départage les équipes. |
| `rule: 'sunday'` | Même chrono avec arrêt anticipé à 2-0 ou 0-2 exactement. Après 1-1, le chrono va au bout même si le score devient 3-1. |
| `rule: 'mini'` | Premier à trois avec des cages de 1,65 m sur 85 cm. Les tirs restent plus bas. Un gardien temporaire prend place uniquement en cas de penalty pour faute grave. |

Le ballon doit franchir entièrement la ligne entre les poteaux et sous la barre. Il peut ressortir sur un montant. Après un but, le temps de jeu s’arrête pendant 3,55 s pour laisser place au saut et à la glissade du buteur. L’équipe qui vient d’encaisser réengage sauf si la rencontre est terminée ou qu’il s’agit d’une séance de tirs au but.

## Sorties, fautes et tirs spéciaux

Les règles suivantes sont des choix de jeu à faire essayer aux équipes de quartier. Elles remplacent les rebonds automatiques sur les lignes du premier essai. Le chrono de match est suspendu pendant les préparations, les penalties et les célébrations.

| Situation | Décision et commande |
| --- | --- |
| Ballon entièrement sorti par le côté | Touche à l’équipe opposée à celle du dernier contact, à la hauteur de la sortie. Choisir un partenaire et presser la passe pour un lancer à deux mains. Le tir donne un lancer plus tendu. |
| Ballon entièrement sorti au fond hors cage | Sortie de but si l’attaque l’a touché en dernier. Corner côté sortie si le dernier contact vient de la défense. La passe remet au pied vers le partenaire visé, le tir envoie un centre plus levé et rapide. |
| Aucune commande de remise | Choix automatique après 4 s pour une remise humaine. L’IA choisit en 1,2 à 1,65 s. Une touche ajoute ensuite 0,48 s de préparation au lancer. La mise en place est immédiate, avec deux partenaires démarqués. |
| Tacle grave dans la surface | L’arbitre peut accorder un penalty dans les quatre modes sur un choc violent de dos ou de côté quand le ballon reste hors de portée. Le simple pressing et les tacles tardifs sans impact grave sont tolérés. |
| Penalty sur faute | Le ballon se place à 3,30 m de la ligne. Vu de derrière le tireur, viser à gauche ou à droite et appuyer sur Tir. Après 6 s, la frappe humaine part automatiquement. Sur un tir adverse, déplacer le gardien avec les mêmes directions. L’adversaire tire après 1,65 à 2,40 s. |
| Séance de tirs au but | Après un nul au chrono, les Verts puis les Rouges alternent jusqu’à trois tirs chacun. À égalité, continuer par paires. La première paire complète qui départage les équipes conclut le match. Après dix tirs par camp à égalité, le résultat est nul. |
| Frappe spéciale | Maintenir Tir pendant le délai de [charge](../src/charge.ts). Prête dès l’engagement, la frappe part à environ 25 m/s avec une trajectoire courbe. Elle peut encore être contrée. Le temps de recharge est de 12 secondes de jeu effectif pour toute l’équipe. Les tirs ordinaires restent disponibles. Le bonus ne s’applique pas aux remises ni aux penalties. |

## Déroulement d’une touche

La sortie place le lanceur 27 cm derrière la ligne, tourné vers l’intérieur du terrain. Le chrono s’arrête. La direction donnée au moment de la passe ou du tir détermine le partenaire recherché. En l’absence de commande, le moteur décide à la fin du compte à rebours.

Dès cette validation, le destinataire et la puissance restent fixés pendant les 480 ms de l’élan à deux mains. Changer de direction, demander un autre geste ou changer de joueur ne peut plus modifier ce lancer. Le ballon simulé reste immobile pendant que le rendu le place dans les mains du joueur. Au lâcher, le centre du ballon se trouve à 1,94 m de haut et 12 cm à l’intérieur du terrain, devant le lanceur. Le chrono repart et le ballon suit sa trajectoire balistique. Le lanceur accompagne son geste en revenant sur le terrain en 340 ms.

## Comment l’arbitre distingue une faute grave

Ces critères sont des choix de jeu à ajuster après des essais humains. La décision utilise les mêmes mesures pour chaque camp et chaque niveau de difficulté. [src/match.ts](../src/match.ts) repère le premier contact et [src/foul.ts](../src/foul.ts) calcule la gravité avant que le moteur écarte les joueurs.

1. Le défenseur doit commencer un tacle à plus de 83 cm du porteur. Pendant les 220 ms de l’action, seul le premier contact avec ce porteur est jugé. Un changement de possession ou un départ du ballon annule la tentative. Un joueur déjà au contact ne peut pas provoquer plusieurs décisions.
2. Le porteur et le milieu du choc doivent être dans la surface défendue par le tacleur, à moins de 3,30 m de la ligne et à 3,70 m au plus de l’axe central. Le moteur laisse jouer ailleurs.
3. Le calcul reconstruit l’instant d’impact sur le dernier pas de 1/120 s à partir des vitesses relatives. La vitesse du défenseur dirigée vers le porteur doit atteindre au moins 4,15 m/s et 76 % de sa vitesse totale. Les deux corps doivent se rapprocher à au moins 2,90 m/s. Un attaquant qui fonce sur un défenseur arrêté ne suffit donc pas.
4. L’arbitre recherche un choc dans le dos à partir de 4,95 m/s ou un choc latéral ou arrière à partir de 6,20 m/s. Ce second cas exige au moins 5,85 m/s de rapprochement et une vitesse projetée du défenseur d’au moins 5,42 m/s.
5. Le ballon bénéficie au défenseur s’il est à portée du pied avant le choc, dans les 18 ms qui suivent ou à moins de 4,5 cm au-delà de la portée de 1,13 m à l’impact. En cas de contact presque simultané, le jeu continue.

Sur penalty en match, le joueur qui a subi la faute tire. Le gardien quitte son rôle temporaire à l’issue du tir. Un but est ajouté au score normal et peut suffire à conclure la partie. Sinon, les adversaires réengagent au centre. Après un arrêt, un montant ou un tir hors cadre, l’équipe qui défendait remet au pied après 1,05 s. Le dernier instant du chrono laisse finir un penalty accordé avant de décider du résultat.

Lors d’une séance, les trois tireurs de chaque camp tournent. Le gardien temporaire passe sous contrôle humain lorsque les Rouges tirent. Le mode individuel garde le joueur 0 pour toutes les interventions humaines, au tir comme dans les buts. Le score du match reste figé et les penalties tirés avant la séance ne sont pas reportés dans celle-ci.

## Pourquoi ces choix

- Une simulation TypeScript sans accès au DOM permet de rejouer les scénarios de match en ligne de commande et d’itérer sur l’IA indépendamment de la scène 3D.
- Un pas fixe de 1/120 s réduit le risque qu’un tir passe à travers un joueur entre deux images. Le temps reçu par appel est limité à 250 ms pour éviter qu’une reprise de veille décide d’un match.
- Le départ est vif et l’accélération diminue avec la vitesse. Le freinage est plus fort en sprint. Le regard suit la nouvelle direction avant la fin du freinage lors d’un demi-tour. Un choc absorbe le rapprochement des deux corps et préserve la vitesse qui longe le contact.
- Les touches dépendent de la distance parcourue. Le ballon passe d’un pied à l’autre et s’éloigne davantage en course droite. Un virage le rapproche du corps. À la prise de balle, le joueur contrôlé amortit son élan et pousse le premier appui dans la direction demandée. Le moteur garde la direction de la passe au moment de la pression, même si le stick revient au centre avant la prochaine mise à jour physique.
- Après une passe ou un tir, la balle suit sa propre trajectoire avec gravité, amortissement et rebond. En profondeur et en cloche, le partenaire rejoint le point de rencontre jusqu’au passage du ballon. Il peut toujours se faire devancer par un adversaire.
- La reprise de balle protège brièvement le porteur pendant 350 ms. Le joueur dépossédé récupère ses appuis pendant 520 ms. Ces deux délais évitent que la balle passe de l’un à l’autre à chaque image.
- Un tacle engage le défenseur 220 ms et demande 1,06 s de récupération avant une autre tentative. Une frappe puissante peut ressortir du contre au lieu de finir automatiquement contrôlée.
- Le jeu reste volontairement simplifié. Les seuls coups de sifflet pour faute concernent les tacles dangereux dans la surface. Le moteur ne simule ni hors-jeu, ni cartons, ni contacts détaillés de chaque os du pied.

## Intelligence artificielle

Le tableau `SKILLS` de [src/match.ts](../src/match.ts) contient les réglages. L’attaquant évalue l’espace entre lui, la cage et ses partenaires, avec une anticipation des déplacements adverses. Sous pression, il peut déborder ou faire une passe. Les autres joueurs se répartissent entre appel en largeur, relais en retrait, pressing, couverture de l’axe et fermeture de la passe dangereuse. Les coéquipiers humains pilotés par le jeu utilisent le profil 1 à tous les niveaux pour isoler l’effet de la difficulté adverse.

| Profil adverse | Décision moyenne visée | Course cible | Délai avant décision offensive | Portée de tir | Dispersion de base | Probabilité de tacle au contact |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 255 ms | 3,60 m/s | 730 ms | 5,2 m | 3,40 m | 34 % |
| 1 | 155 ms | 4,50 m/s | 430 ms | 7,3 m | 2,13 m | 67 % |
| 2 | 85 ms | 5,45 m/s | 260 ms | 8,5 m | 1,25 m | 92 % |

Quand l’équipe tient la balle, le joueur de soutien le plus avancé cherche la profondeur. L’autre se place en retrait sur le côté opposé. Chacun compare cinq positions en fonction de la ligne de passe, de la distance aux adversaires et du trajet à effectuer. Ce choix vaut pour les deux camps.

Le niveau Débutant ralentit le premier pressing à 52 % de la vitesse cible pendant les 1,6 s qui suivent l’engagement adverse. En entrant à moins de 2,5 m du ballon, le défenseur observe le porteur pendant au moins 420 ms avant d’intervenir. Une balle poussée directement dans ses pieds reste récupérable. Le tacle attend aussi au moins 720 ms après la prise de balle du porteur.

La fréquence de décision varie légèrement d’un joueur à l’autre. La dispersion est ajustée à la distance du but. Le pourcentage de tacle concerne une décision à portée hors récupération. Ce n’est pas un pourcentage de réussite.

## Contrat avec le rendu

- Construire `new Match({ difficulty: 1, control: 'team', rule: 'three' })`. La propriété facultative `seed` permet d’imposer une graine aléatoire.
- Appeler `match.update(dt, input)` uniquement pendant le jeu et les célébrations. Le temps `dt` est en secondes. Les durées internes utilisent le même repère. Suspendre l’appel à la pause.
- `passPreview(dx, dz)` renvoie le coéquipier sélectionné pour les trois types de passe, ou -1 si le joueur actif vert ne peut pas passer en jeu libre. `input.through` et `input.lob` sont des impulsions facultatives qui fonctionnent seules ou avec `input.pass`. En cas d’appui simultané la cloche est prioritaire. Chaque type émet `pass`. Sur une remise arrêtée ou sans ballon, ces deux commandes ont le comportement de la passe simple.
- Lire `players` et `ball` à chaque image. +X va à droite, +Z vers le bas de la vue de match. La composante Y de la balle est la hauteur de son centre. Les directions normalisées `fx` et `fz` pilotent les rotations. Le minuteur `kick` vaut au maximum 0,32 s. Les objets gardent leurs références à la remise au centre.
- Lire `active` pour le marqueur du personnage contrôlé. `owner` et `receiver` indiquent respectivement qui tient la balle et qui attend la passe. La valeur -1 représente l’absence de porteur ou de destinataire. `scorer` désigne la dernière équipe ayant marqué.
- Consommer toutes les valeurs de `events` après chaque mise à jour. `pass`, `kick`, `tackle`, `post`, `goal`, `end`, `out`, `penalty`, `miss` et `boost` sont des impulsions pour le son et l’interface. Une frappe spéciale émet à la fois `kick` et `boost`. Le tableau est vidé au début de l’appel suivant.
- `restartKind` est nul en jeu libre et vaut `throw`, `corner`, `goalKick` ou `penalty` pendant la préparation. `restartPlayer`, `restartTeam` et `restartTime` donnent le joueur, le camp et les secondes avant la décision automatique.
- Pendant l’élan, `restartKind` reste à `throw`, `restartTime` vaut zéro et `throwWindup` indique la progression de 0 vers 1 en 0,48 s. Au lâcher, `throwWindup` revient à zéro, l’événement `pass` est envoyé et `receiver` prend la valeur du destinataire. `thrower` et `throwTime` indiquent le lanceur et le temps restant sur les 340 ms du geste final.
- Le raccourci local de développement `startThrowForTesting()` simule une sortie adverse à mi-terrain sur la ligne proche (+Z). Utiliser `startThrowForTesting(-1)` pour la ligne opposée. La méthode est réservée à la règle `three` en jeu libre. Elle refuse d’interrompre une remise, un penalty, un geste de lancer ou une célébration.
- `keeper` identifie le gardien temporaire, ou -1 en son absence. `penaltyAim` est le point visé sur l’axe Z en mètres. La commande horizontale est inversée dans les coordonnées du terrain quand le tireur change de côté pour conserver la même gauche et la même droite à l’écran.
- `penaltyActive` couvre la préparation, le vol et les 1,05 s de retour visuel après un échec (`missTime`). Il vaut faux pendant une célébration.
- `shootout` reste vrai jusqu’à l’écran de résultat inclus. `penaltyShots` compte les tentatives de la séance dès la frappe et `penaltyScore` les réussites. Les buts hors séance alimentent uniquement `score`.
- Le raccourci local de développement `startShootoutForTesting()` avance un match chronométré à égalité jusqu’à 180 s et applique la même décision de fin que le jeu courant. Il refuse une rencontre hors chrono, un score inégal, une célébration, un penalty ou un lancer déjà en cours, une séance commencée ou une partie terminée.
- `goalPlayer` donne le dernier joueur à avoir touché le ballon lors du but. `goalHalfWidth` et `crossbar` adaptent le rendu au mode. `boosted` reste vrai pendant le vol du tir spécial, jusqu’au premier contact, et `boostCooldown` indique les secondes avant sa prochaine disponibilité.
- `phase` prend les valeurs `play`, `goal` ou `end`. `time` mesure le temps de jeu écoulé hors célébrations. Pour une revanche, créer un nouveau match.

## Vérifications et suite

[tests/match.test.mjs](../tests/match.test.mjs) contient 39 scénarios automatisés de base. Lancer `npm test` depuis la racine. Les tests incluent un même scénario calculé sous 30, 60 et 144 images par seconde, un tir dans une cage dégagée, le freinage, le demi-tour, le contrôle orienté, les contacts, les démarquages, les trois types de passe et leurs interceptions, les frappes chargées, les deux tailles de cage, les tacles, les remises, l’élan des touches sur les deux lignes, les penalties, les changements de gardien, la mort subite, le chrono et des matchs terminés par chacun des trois adversaires.

Lancer `PETIT_GOAL_SOAK=1 npm test` pour ajouter une campagne de 180 matchs au chrono. Sur Node.js 22.22.2, le 18 décembre 2026, les 180 simulations se sont terminées avec des coordonnées finies et un indice de contrôle valide. Avec les graines 0 à 29 et un humain immobile, les adversaires ont marqué respectivement 443, 593 et 862 buts cumulés sur 30 matchs par niveau en mode équipe. En mode individuel, les deux coéquipiers autonomes ont aussi marqué et les adversaires ont inscrit respectivement 82, 361 et 632 buts. Ce test de stabilité ne mesure ni l’équilibre face à des humains ni les performances graphiques.

Sur les mêmes 30 graines, une mesure du temps avant la première récupération sur porteur immobile à l’engagement donne en moyenne 2,60 s, 1,30 s et 1,07 s du premier au troisième niveau. En plaçant le défenseur de face à 98 cm du ballon après 2,1 s de jeu, les moyennes passent à 0,65 s, 0,05 s et 0,01 s. Le test de duel artificiel fixe la position des trois adversaires pendant les 2,1 premières secondes et réactive immédiatement le premier défenseur. La campagne montre aussi une attaque plus efficace des deux camps, particulièrement pour l’adversaire fort face à un joueur immobile. L’équilibre réel reste à vérifier.

Pour la prochaine séance, faire jouer des débutants et des habitués sur chaque profil. Relever les délais avant première passe et premier tir, les changements de joueur involontaires, les buts encaissés sans possibilité de réaction et la fréquence des revanches. Ajuster ensuite la précision, le délai de décision et le pressing séparément. Comparer les trajectoires au ralenti avec les contacts des modèles Blender avant de modifier la physique.
