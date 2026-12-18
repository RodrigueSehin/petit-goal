# Simulation de Petit Goal

État du 18 décembre 2026. Le moteur de match se trouve dans [src/match.ts](../src/match.ts). Les règles décrites ici sont celles du moteur. L’interface peut n’en proposer qu’une partie. Le match se déroule dans le navigateur contre des adversaires simulés localement. La connexion à un serveur de matchs n’est pas requise.

## Jouer

L’équipe humaine, indices 0 à 2, attaque vers la droite. Les trois adversaires, indices 3 à 5, attaquent vers la gauche. Personne n’est gardien fixe. Le terrain mesure 28 m sur 16 m et les cages 3,60 m sur 1,45 m. Les dimensions et le rayon de 18 cm du ballon sont des choix de lisibilité pour cet essai.

Le porteur conduit la balle automatiquement. Pour faire une passe, viser un partenaire puis appuyer sur la commande de passe. Sans direction, le moteur privilégie le partenaire libre le mieux placé. Un adversaire sur la trajectoire peut couper la passe. Pour tirer, utiliser la commande de tir et viser en haut ou en bas de l’écran pour choisir un côté de la cage. Le tir sans direction cherche une ligne dégagée. La dispersion augmente à longue distance. Un tir ou une passe dans les 260 ms précédant un contrôle peut déclencher une remise en première intention.

| Option du moteur | Comportement |
| --- | --- |
| `control: 'team'` | Le contrôle suit le porteur et passe au destinataire dès une passe. En défense il rejoint automatiquement un partenaire nettement mieux placé. Le changement manuel a priorité pendant 1,75 s hors prise de balle. |
| `control: 'solo'` | Le joueur 0 reste sous contrôle humain. Ses deux coéquipiers jouent librement. Appuyer sur passe lorsque l’un d’eux a la balle permet de la réclamer. L’appel reste valable 1,6 s. |
| `rule: 'three'` | La première équipe à trois buts gagne, sans limite de temps. |
| `rule: 'timed'` | Trois minutes de jeu. En cas d’égalité, le prochain but départage les équipes pendant 30 secondes. Si personne ne marque, le match est nul. |
| `rule: 'sunday'` | Même chrono avec arrêt anticipé à 2-0 ou 0-2 exactement. Après 1-1, le chrono va au bout même si le score devient 3-1. |

Le ballon doit franchir entièrement la ligne entre les poteaux et sous la barre. Il rebondit contre les limites du terrain hors des cages. Cette convention permet d’enchaîner les actions sans remise en touche. Après un but, le temps de jeu s’arrête pendant 1,8 s. L’équipe qui vient d’encaisser réengage sauf si la rencontre est terminée.

## Pourquoi ces choix

- Une simulation TypeScript sans accès au DOM permet de rejouer les scénarios de match en ligne de commande et d’itérer sur l’IA indépendamment de la scène 3D.
- Un pas fixe de 1/120 s réduit le risque qu’un tir passe à travers un joueur entre deux images. Le temps reçu par appel est limité à 250 ms pour éviter qu’une reprise de veille décide d’un match.
- Le déplacement limite l’accélération et la rotation. En conduite, des touches successives placent la balle devant le pied. Après une passe ou un tir, la balle suit sa propre trajectoire avec gravité, amortissement et rebond. Les corps se repoussent au contact.
- La reprise de balle protège brièvement le porteur pendant 350 ms. Le joueur dépossédé récupère ses appuis pendant 520 ms. Ces deux délais évitent que la balle passe de l’un à l’autre à chaque image.
- Un tacle engage le défenseur 220 ms et demande 1,06 s de récupération avant une autre tentative. Une frappe puissante peut ressortir du contre au lieu de finir automatiquement contrôlée.
- Le jeu reste volontairement simplifié. Pas de faute, de hors-jeu, de touche réglementaire ni de simulation du contact de chaque os du pied avec le ballon.

## Intelligence artificielle

Le tableau `SKILLS` de [src/match.ts](../src/match.ts) contient les réglages. L’attaquant évalue l’espace entre lui, la cage et ses partenaires, avec une anticipation des déplacements adverses. Sous pression, il peut déborder ou faire une passe. Les autres joueurs se répartissent entre appel en largeur, relais en retrait, pressing, couverture de l’axe et fermeture de la passe dangereuse. Les coéquipiers humains pilotés par le jeu utilisent le profil 1 à tous les niveaux pour isoler l’effet de la difficulté adverse.

| Profil adverse | Décision moyenne visée | Course cible | Délai avant décision offensive | Portée de tir | Dispersion de base | Probabilité de tacle au contact |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 255 ms | 3,60 m/s | 730 ms | 5,2 m | 3,40 m | 34 % |
| 1 | 155 ms | 4,50 m/s | 430 ms | 7,3 m | 2,13 m | 67 % |
| 2 | 85 ms | 5,45 m/s | 260 ms | 8,5 m | 1,25 m | 92 % |

La fréquence de décision varie légèrement d’un joueur à l’autre. La dispersion est ajustée à la distance du but. Le pourcentage de tacle concerne une décision à portée hors récupération. Ce n’est pas un pourcentage de réussite.

## Contrat avec le rendu

- Construire `new Match({ difficulty: 1, control: 'team', rule: 'three' })`. La propriété facultative `seed` permet d’imposer une graine aléatoire.
- Appeler `match.update(dt, input)` uniquement pendant le jeu et les célébrations. Le temps `dt` est en secondes. Les durées internes utilisent le même repère. Suspendre l’appel à la pause.
- Lire `players` et `ball` à chaque image. +X va à droite, +Z vers le bas de la vue de match. La composante Y de la balle est la hauteur de son centre. Les directions normalisées `fx` et `fz` pilotent les rotations. Le minuteur `kick` vaut au maximum 0,32 s. Les objets gardent leurs références à la remise au centre.
- Lire `active` pour le marqueur du personnage contrôlé. `owner` et `receiver` indiquent respectivement qui tient la balle et qui attend la passe. La valeur -1 représente l’absence de porteur ou de destinataire. `scorer` désigne la dernière équipe ayant marqué.
- Consommer toutes les valeurs de `events` après chaque mise à jour. `pass`, `kick`, `tackle`, `post`, `goal` et `end` sont des impulsions pour le son et l’interface. Le tableau est vidé au début de l’appel suivant.
- `phase` prend les valeurs `play`, `goal` ou `end`. `time` mesure le temps de jeu écoulé hors célébrations. Pour une revanche, créer un nouveau match.

## Vérifications et suite

[tests/match.test.mjs](../tests/match.test.mjs) contient 15 scénarios automatisés de base. Lancer `npm test` depuis la racine. Les tests incluent un même scénario calculé sous 30, 60 et 144 images par seconde, un tir dans une cage dégagée, une passe interceptée, le tacle, les poteaux, la barre, le chrono et des matchs terminés par chacun des trois adversaires.

Lancer `PETIT_GOAL_SOAK=1 npm test` pour ajouter une campagne de 180 matchs au chrono. Sur Node.js 22.22.2, le 18 décembre 2026, les 180 simulations se sont terminées avec des coordonnées finies et un indice de contrôle valide. Avec les graines 0 à 29 et un humain immobile, les adversaires ont marqué respectivement 405, 528 et 638 buts cumulés sur 30 matchs par niveau en mode équipe. En mode individuel, les deux coéquipiers autonomes ont aussi marqué et les adversaires ont inscrit respectivement 139, 160 et 407 buts. Ce test de stabilité ne mesure ni l’équilibre face à des humains ni les performances graphiques.

Pour la prochaine séance, faire jouer des débutants et des habitués sur chaque profil. Relever les délais avant première passe et premier tir, les changements de joueur involontaires, les buts encaissés sans possibilité de réaction et la fréquence des revanches. Ajuster ensuite la précision, le délai de décision et le pressing séparément. Comparer les trajectoires au ralenti avec les contacts des modèles Blender avant de modifier la physique.
