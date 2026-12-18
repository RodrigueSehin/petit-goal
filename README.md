# Petit Goal

Développé par [LN](https://lndev.me/).

**Version 0.4.0 · 18 décembre 2026 · Prototype privé.** Un 3 contre 3 sur un terrain de quartier inspiré de Biyem-Assi, à Yaoundé. Une personne dirige les trois Verts contre les trois Rouges contrôlés par l’ordinateur. Le moteur tourne entièrement sur l’appareil.

![Petit Goal](src/logo.svg)

[Les nouveautés 0.4](docs/revision-04.md) présentent les six spéciales, les célébrations et les relances. **Jouer** lance par défaut **La Santé**, trois minutes sur 36 × 20 m avec un gardien dans chaque trio.

## Entrer sur le terrain

- Pour jouer sur téléphone, double-cliquer sur **Jouer-sur-telephone.command** et scanner le QR depuis le même Wi-Fi privé. Le lien expire après 15 minutes. Voir [le guide téléphone](docs/telephone.md).
- Pour les pénos en développement sur le Mac, ouvrir **Dev-Petit-Goal.command** et choisir **Test pénos · Dev** en avançant de deux crans depuis La Santé. On peut aussi ajouter `?penos=1` à l’URL locale de Vite. Pour une touche de face, utiliser `?touche=face` puis Jouer. Pour inspecter les mouvements, ajouter `?atelier=1` et choisir une pose ou lancer la course et les célébrations au ralenti. Ces raccourcis sont réservés à Vite sur la boucle locale.
- Pour un essai immédiat, ouvrir **portable/Petit-Goal.html** dans un navigateur récent avec WebGL 2. Cette édition autonome contient les deux scènes, les polices et les voix.
- Pour lancer la version de développement, utiliser Node 22.22.2 avec npm. Les paquets sont installés dans la copie de travail sur le Mac. Depuis une copie neuve, lancer `npm ci` une fois, puis `npm run dev` et ouvrir l’adresse locale affichée.
- Pour produire la version du site et le fichier autonome, lancer `npm run portable`. La version du site est dans `dist`. La tester avec `npm run preview`. Le fichier HTML du dossier `dist` dépend de son serveur, seul le fichier dans `portable` est autonome.
- Pour les tests automatisés, lancer `npm test`. Sur macOS, `PETIT_GOAL_SOAK=1 npm test` ajoute une campagne de 180 matchs.

Sur ce Mac, le projet se trouve dans `/Users/lndev/Desktop/LN/Perso/petit-goal`. Si le terminal renvoie une erreur de version de Node, lancer `nvm use` à la racine du projet. Le navigateur n’a pas besoin de Node pour jouer à l’édition autonome.

## Jouer

Sur l’accueil, les flèches parcourent les règles et les trois boutons choisissent la difficulté. Le rendu animé est commun à tout le jeu. Dans **Équipes**, choisis un portrait puis **Voir le geste** pour jouer la démonstration de sa spéciale. **Commandes** explique les gestes et permet de choisir la taille des commandes tactiles et le côté du stick. La difficulté est mémorisée localement si le navigateur le permet. Le son démarre coupé à chaque ouverture. Les bulles restent lisibles au-dessus de la personne qui parle.

Les Verts en turquoise attaquent vers la droite. Le cercle jaune indique le personnage contrôlé. L’IA gère les appels de tes partenaires. Le chevron blanc indique le destinataire. Oriente et utilise **Percée** pour le lancer ou **Lob** pour franchir le premier défenseur. Oriente le déplacement avant de passer ou viser. Le contrôle suit le destinataire et sélectionne automatiquement un défenseur lorsque l’adversaire a le ballon. Une pression sur la commande de changement permet de choisir un autre défenseur, en orientant le stick si besoin. En sortie latérale, la touche se joue à deux mains. Oriente et presse la passe. Sur la ligne de fond, le dernier contact détermine le corner ou la remise en jeu. La caméra démarre en trois quarts. Le bouton caméra passe à la vue large, puis à la vue de côté, puis revient en trois quarts. La main affiche ou masque les commandes tactiles.

| Action | Clavier | DualSense PS5 | Xbox |
| --- | --- | --- | --- |
| Déplacement, visée | Flèches, ZQSD ou WASD | Stick gauche ou croix directionnelle | Stick gauche ou croix directionnelle |
| Passe ou pressing | J | Croix | A |
| Passe dans la course | I | Triangle | Y |
| Passe lobée | U | Carré | X |
| Caméra | V | R1 | RB |
| Éclairage du quartier | N | Icône de lune | Icône de lune |
| Tir ou tacle | K ou Espace | Rond | B |
| Spéciale en possession | Maintenir K ou Espace | Maintenir Rond | Maintenir B |
| Changer en défense | L | L1 | LB |
| Sprinter | Maintenir Maj | R2 | RT |
| Pause | Échap | Options | Menu |

Brancher la manette en USB ou la jumeler en Bluetooth avant de jouer. Donner le focus à la page puis appuyer sur un bouton. La mention de connexion apparaît en bas du menu si le navigateur expose le périphérique en mappage standard. Avec le stick ou la croix, monter et descendre pour changer de ligne, gauche et droite pour régler une option. Croix ou A confirme. Rond ou B revient. Un geste au clavier ou à la souris peut être nécessaire pour déverrouiller le son. En cas de problème de détection sur le fichier autonome, privilégier la version servie sur localhost dans Chrome. Voir les [commandes détaillées](docs/commandes.md).

### Les quatre modes

| Mode | Cages | Fin du match |
| --- | --- | --- |
| Petit Goal | 2,50 × 1,10 m, sans gardien | Première équipe à 3 buts, sans chrono. |
| 2-0 du dimanche | 4,80 × 1,90 m, avec gardien | Arrêt à 2-0 ou 0-2. Si les deux équipes marquent, jouer jusqu’à 3 minutes. |
| La Santé | 4,80 × 1,90 m, avec gardien | 3 minutes, quel que soit le score intermédiaire. |
| Mini Goal | 1,65 × 0,85 m, sans gardien | Première équipe à 3 buts. |

Sur les grands buts, chaque trio comprend deux joueurs de champ et un gardien. Yvan (indigo) garde le but des Verts et Brice (jaune) celui des Rouges. Après une prise de balle, vise le coéquipier marqué en vert menthe. **Passe** joue court, **Tir** dégage et un appui long sur **Tir** déclenche la spéciale si elle est prête. La relance est automatique au bout de 3 s.

Les quatre frappes et les deux passes spéciales se déclenchent après 0,58 s et demandent ensuite 12 secondes de jeu pour se recharger.

**Séance**. À égalité au bout des trois minutes dans les deux modes chronométrés, chaque équipe tire trois fois. Ensuite, la mort subite se joue par paires, avec une limite de dix tirs par équipe. Les scores de séance et de match restent distincts.

**Faute grave**. Dans chacun des quatre modes, un tacle violent dans la surface peut donner un seul penalty au joueur touché. Le moteur tient compte du premier impact, du mouvement des deux joueurs et de l’accès au ballon. Voir [les critères détaillés](docs/simulation.md). Pour les deux types de pénos, la caméra se place derrière le tireur. Le ballon est à 7 m des cages. Oriente puis tire. La direction est figée pendant l’élan. En défense, déplace le gardien latéralement. Il tente seul l’arrêt.

Chaque règle accepte Débutant, Confirmé ou Expert. L’IA change de rythme, de précision et de prise de décision. L’équipe humaine conserve les mêmes capacités.

## Où retrouver les décisions

| Document | Sujet |
| --- | --- |
| [Étude des deux jeux et plan en huit points](docs/references.md) | Observations de jeu, écarts, corrections et critères de vérification |
| [Appuis](docs/appuis.md), [célébrations](docs/celebrations.md) et [terrain](docs/terrain.md) | Course, semelles, végétation et budget mobile |
| [Journal](docs/journal.md) | Demande initiale, changements de cap, choix, outils, coûts et limites |
| [Feuille de route](docs/feuille-de-route.md) | Priorités, critères d’acceptation, risques et suite |
| [Architecture](docs/architecture.md) | Répartition des fichiers, chaîne de production, caméra et animation |
| [Filets](docs/filet.md) | Réaction des mailles en cas de but, frappe sur le poteau ou barre |
| [Simulation](docs/simulation.md) | Physique, décisions de l’IA, règles et paramètres |
| [Commandes](docs/commandes.md) | Console, clavier, tactile, navigation et tests |
| [Personnages](docs/personnages.md) et [portraits](docs/portraits.md) | Articulations, coiffures, Blender et rendu de couverture |
| [Quartier](docs/quartier.md) | Construction de la place, public, export GLB |
| [Voix](docs/voix.md) et [mixage](docs/mixage.md) | Prises, montage, effets, déclencheurs et crédits |
| [Recette](docs/recette.md) | Vérifications effectuées et essais à mener sur matériel réel |
| [Droits](docs/droits.md) | Licence privée, composants tiers et points à confirmer avant diffusion |

Voix de synthèse réalisées avec ElevenLabs. Voir les [prises et le relevé des crédits](docs/voix.md).

Le code, les scènes et les sons sont destinés à un essai privé. Voir [LICENSE](LICENSE). Aucun service de jeu multijoueur, hébergement public ou compte joueur n’a été créé.
