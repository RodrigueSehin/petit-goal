# Petit Poto

[Jouer sur le site](https://petitgoal.lndev.me/) · [English guide](README.en.md) · [Accueil du projet](../../README.md)

Développé par [LN](https://lndev.me/) · [Déploiement et statistiques](../publication.md)

**Version 0.9.0 · 19 décembre 2026 · Prototype sous licence propriétaire.** Petit Poto s’inspire du foot de quartier à travers le Cameroun. Chaque camp aligne trois joueurs de champ. Un gardien supplémentaire protège chaque grand but. Joue contre l’IA ou affronte un autre joueur.

**[Licence de consultation et d’usage personnel](LICENSE.fr.txt)** — Tu peux étudier, compiler et modifier le jeu en privé pour ton usage personnel non commercial. Toute redistribution ou mise en ligne des éléments protégés demande un accord écrit préalable, sous réserve des droits accordés par GitHub, des licences tierces et de la loi.

![Petit Poto](../../src/logo.webp)

[Bilan 0.9](../revision-09.md) · [Kit de marque](../../brand/README.md) · [Combos](../combos.md) · [Les 15 étapes de la 0.8.0](../revision-08.md) · [Avant et après](../renders/README.md) · [Les 44 spéciales](../specials.md) · [Les tirs au but](https://petitgoal.lndev.me/?penos=1) · [Onze équipes](../equipes.md) · [Onze terrains](../stades.md) · [Jouer à deux](../reseau.md) · [Décisions](../decisions.md)

**Commandes → Réglages → Langue** permet de choisir **Français** ou **English** depuis l’accueil ou une pause. Le jeu s’ouvre toujours en français ; le navigateur mémorise ensuite le choix du joueur. Les noms des équipes, des joueurs et des spéciales, les voix et les répliques des tribunes gardent leur langue d’origine.

Choisis **Équipes et terrain** pour voir les lieux et les surnoms de chaque équipe. Par défaut, les Mboms du Bloc affrontent les Têtus du Carrefour sur le terrain [Chez LN](../stades/chezln.md), en tête de la liste. Si tu as déjà enregistré tes choix, le jeu les conserve. À chaque chargement du jeu, l’accueil a autant de chances de montrer la terrasse de LN que la cour de Mado. Ce tirage ne change pas le terrain du prochain match.

**Jouer** lance **La Santé** avec gardiens. Pour jouer sans gardien, choisis **Petit Poto** avec les flèches puis appuie sur **Jouer**. [Les deux modes](#les-deux-modes) se jouent en solo ou à deux.

**[Coupe TCHIN-TCHIN](../coupe.md)** réunit les seize équipes dans un tournoi solo. Choisis ton club, puis lance le tirage au sort. Les quinze matchs ont chacun leur terrain. Quatre victoires te mènent des huitièmes de finale au trophée. Ton navigateur conserve le tableau entre les rencontres et ton palmarès. La finale gagnée te permet d’enregistrer une photo de ton équipe avec la coupe.

Pour un face-à-face, choisis **Deux joueurs** à côté de **Jouer**.

- **Même Wi-Fi** s’ouvre par défaut sans manette. Sur le premier appareil, touche **Créer une partie**. Sur le second, touche **Rejoindre** ou scanne le QR. Chacun choisit ensuite son équipe. Les invitations demandent Internet et un [service de mise en relation configuré](../reseau.md#hébergement).
- **En ligne** te permet d’affronter un inconnu. Touche **Trouver un adversaire** et échauffe-toi avec tes coéquipiers, sans adversaire, score ni chrono. Dès que la connexion est établie, choisis ton club.
- **Salon privé** : dans **En ligne**, touche **Ouvrir un salon privé** et envoie le code (ou le lien WhatsApp) à ton ami, même s’il est sur un autre réseau. Il touche **Rejoindre un salon** et entre le code. Le salon reste ouvert trois heures : enchaînez les revanches.
- **Sur cet appareil** permet de jouer à deux hors connexion et s’ouvre dès que le jeu détecte une manette. Avec une manette, J1 joue au clavier et J2 à la manette. Avec deux manettes, chacun a la sienne. Sélectionne **Choisir les équipes et le terrain**, ajuste l’affiche proposée, puis choisis **Lancer le match**.

Pendant la recherche, **Jouer contre l’IA** (Entrée, L2 ou LT) lance tout de suite une partie solo. **Retour** (Échap ou le bouton de pause) te ramène à l’onglet **En ligne**. Dans les deux cas, tu quittes la file d’attente. Si la connexion échoue, **Réessayer** (R, L3 ou LS) relance la recherche sans interrompre ton échauffement.

Consulte [Jouer à deux](../reseau.md) pour les commandes et le fonctionnement du [relais en ligne](../../relay/README.md).

**Commandes → Combos** montre les deux gestes de chaque enchaînement avec les touches du support sélectionné. Pour le une-deux, maintiens **C** et appuie sur **J** pour passer et partir en courant. Rappuie sur **J** pendant le trajet du ballon, avant que ton partenaire le contrôle. Sur PS5, fais **L1 + ✕** puis **✕**. Sur Xbox, fais **LB + A** puis **A**. Sur téléphone, maintiens **Passe** pendant 0,3 seconde, relâche puis retouche **Passe** pendant le trajet.

**Entraînement** enchaîne [15 exercices dans la cour de Mado](../commandes.md#la-cour-de-mado) puis passe en **Jeu libre** sans limite de temps. Pour travailler un geste au choix, mets le jeu en pause et utilise le sélecteur d’exercices. Tu y trouveras aussi les 11 attaques des clubs et les spéciales des 11 gardiens.

## Entrer sur le terrain

Depuis une copie neuve, utilise Node 22.22.2 et exécute `npm ci`, puis `npm run portable` pour générer la version autonome. Pour les tests et les comparaisons, installer Chromium avec `npx playwright-core install chromium` ou renseigner `CHROME_PATH`. Les films de contrôle demandent aussi FFmpeg avec VP9.

- Sur téléphone, ouvrir [le jeu](https://petitgoal.lndev.me/) dans le navigateur. Voir [le guide téléphone](../telephone.md).
- Le lien [Tester les pénos](https://petitgoal.lndev.me/?penos=1) ouvre directement la présentation du nul de La Santé. Avec Vite en local, `?touche=face` prépare une touche en Petit Poto et `?atelier=1` ouvre l’atelier.
- Pour un essai immédiat, ouvrir **portable/Petit-Poto.html** dans un navigateur récent avec WebGL 2. Cette édition autonome contient les scènes, les polices et les sons.
- Pour lancer la version de développement, utiliser Node 22.22.2 avec npm. Après installation des dépendances, lancer `npm run dev` et ouvrir l’adresse locale affichée.
- Pour produire la version du site et le fichier autonome, lancer `npm run portable`. La version du site est dans `dist`. La tester avec `npm run preview`. Le fichier HTML du dossier `dist` dépend de son serveur, seul le fichier dans `portable` est autonome.
- Pour les tests automatisés, lancer `npm test`. La campagne de 180 matchs est incluse. Pour une vérification rapide sans les trois séries longues, utiliser `PETIT_GOAL_SOAK=0 npm test`.

Si le terminal renvoie une erreur de version de Node, lancer `nvm use` à la racine du projet. Le navigateur n’a pas besoin de Node pour jouer à l’édition autonome.

## Jouer

En portrait, l’accueil conseille de tourner le téléphone pour mieux voir le terrain. En paysage, le libellé **Plein écran** apparaît près de l’icône si le navigateur prend en charge le plein écran de la page. L’icône permet aussi d’en sortir. La rotation et le plein écran restent facultatifs.

Choisis **Jour**, **Après-midi** ou **Nuit** dans les réglages. Pour [changer la lumière](../eclairage.md) en jouant, clique sur le pavé tactile de la DualSense ou appuie sur **Affichage** (View) sur Xbox. Si ton navigateur ne détecte pas ce bouton, utilise **N** ou l’icône de lumière. Une fine averse peut traverser le terrain pendant 15 à 29 secondes.

Le chrono et les adversaires attendent ta première action à chaque engagement des Verts. Avance, passe ou tire pour jouer. Les rappels et le guide **Commandes** emploient les mêmes touches dessinées en SVG. Choisis **PS5** pour retrouver les symboles de la DualSense même sans manette connectée.

Sur l’accueil, les flèches parcourent les règles et les trois boutons choisissent la difficulté. Le rendu animé est commun à tout le jeu. Dans **Galerie**, choisis un portrait puis **Voir le geste** pour jouer la démonstration de sa spéciale. **Commandes** explique les gestes et permet de choisir la taille des commandes tactiles et le côté du stick. La difficulté est mémorisée localement si le navigateur le permet. Le son est actif par défaut. Le bouton haut-parleur et les réglages de volume sont mémorisés sur ton appareil. Les bulles des tribunes restent visibles en silence.

Les Verts attaquent vers la droite. Le cercle jaune indique le personnage contrôlé. L’IA gère les appels de tes partenaires. Le chevron blanc indique le destinataire. Oriente et utilise **Percée** pour le lancer ou **Lob** pour franchir le premier défenseur. Oriente le déplacement avant de passer ou viser. Le contrôle suit le destinataire et sélectionne automatiquement un défenseur lorsque l’adversaire a le ballon. Une pression sur la commande de changement permet de choisir un autre défenseur, en orientant le stick si besoin. Lors d’une sortie, le relanceur va chercher un ballon proche et accessible. Sinon un ramasseur le rapporte. La touche se joue à deux mains. Oriente et presse la passe. Sur la ligne de fond, le dernier contact détermine le corner ou la remise en jeu. La caméra démarre en vue de dessus. Le bouton caméra passe à la vue de côté, puis en trois quarts et revient à la vue de dessus. Le jeu mémorise le dernier choix explicite. La main affiche ou masque les commandes tactiles.

| Action | Clavier | DualSense PS5 | Xbox |
| --- | --- | --- | --- |
| Déplacement, visée | Flèches, ZQSD ou WASD | Stick gauche ou croix directionnelle | Stick gauche ou croix directionnelle |
| Passe ou pressing | J | Croix | A |
| Passe dans la course | I | Triangle | Y |
| Passe lobée | U | Carré | X |
| Geste technique | E + direction | Stick droit | Stick droit |
| Prendre le gardien en défense | P | R3 | Clic du stick droit |
| Passe et appel | Maintenir C et appuyer sur J | Maintenir L1 et appuyer sur ✕ | Maintenir LB et appuyer sur A |
| Combo d’équipe | O | L1 + R1 | LB + RB |
| Caméra | V | R1 | RB |
| Moment de la journée | N | Clic du pavé tactile | Affichage (View) |
| Tir ou tacle | K ou Espace | Rond | B |
| Spéciale en possession | Maintenir K ou Espace | Maintenir Rond | Maintenir B |
| Changer, esquiver ou poser le ballon | L | L1 | LB |
| Sprinter | Maintenir Maj | R2 | RT |
| Pause | Échap | Options | Menu |

Pour montrer tes gestes dans une vidéo, active **Commandes → Réglages → Commandes en direct**. En match, la manette ou le clavier apparaît en bas au centre. Les touches s’allument en jaune et les sticks suivent tes mouvements. Pendant les exercices et les pénos, le dessin se décale pour laisser les consignes visibles. Lance l’enregistrement avec l’outil de capture de ton appareil.

Brancher la manette en USB ou la jumeler en Bluetooth avant de jouer. Donner le focus à la page puis appuyer sur un bouton. La mention de connexion apparaît en bas du menu si le navigateur expose le périphérique en mappage standard. Avec le stick ou la croix, monter et descendre pour changer de ligne, gauche et droite pour régler une option. Croix ou A confirme. Rond ou B revient. Un geste au clavier ou à la souris peut être nécessaire pour déverrouiller le son. En cas de problème de détection sur le fichier autonome, privilégier la version servie sur localhost dans Chrome. Voir les [commandes détaillées](../commandes.md).

### Les deux modes

Voici les règles par défaut.

| Mode | Terrain | Cages | Fin du match |
| --- | --- | --- | --- |
| La Santé | 42 × 24 m | 5,80 × 2,60 m, avec gardien | 3 minutes de jeu effectif, puis tirs au but en cas d’égalité. |
| Petit Poto | 36 × 20 m | 1,65 × 0,85 m, sans gardien | La première équipe à 3 buts gagne. Sinon, le score à 3 minutes est définitif, même à égalité. |

À l’accueil, sélectionne le mode et appuie sur Entrée, Croix ou A, ou touche l’engrenage. Les flèches gauche et droite changent les valeurs. **Appliquer** mémorise les règles pour ce mode sur cet appareil. **Par défaut** retrouve les réglages d’origine.

- La durée totale va de 1 min 30 à 8 min, par pas de 30 s. Active **Mi-temps** pour jouer deux périodes égales. Le chrono indique le temps restant dans la période. Les équipes changent de côté à la pause.
- Active **Buts pour gagner** et choisis de 2 à 10 buts. Le premier à atteindre la cible gagne. Pour jouer sans chrono, touche **Temps de jeu**. Le jeu conserve toujours au moins une condition de fin.
- Si le score est nul à la fin du chrono, **Prolongation** ajoute 30 s. **Tirs au but** départage ensuite les équipes à égalité. En Petit Poto, un joueur de chaque trio enfile les gants pour la séance sur grand but.
- En [Coupe TCHIN-TCHIN](../coupe.md), utilise l’engrenage avant le tirage. Les tirs au but en cas d’égalité restent obligatoires.

Sur les grands buts, chaque équipe comprend trois joueurs de champ et un gardien. Avec les équipes de départ, Yvan et Brice gardent les cages. Le jeu choisit des couleurs distinctes pour les maillots de champ et les gardiens.

**Trois solutions au coup d’envoi sur grand terrain.** Avec LN, combine ↑ + J pour Aïcha, ↓ + J pour Nono ou ← + J pour Yvan. En face, Grâce rejoint Loïc et Mélissa. Sur petits buts, Yvan et Brice jouent dans le champ à la place de Nono et Grâce.

**Passe en retrait.** Au coup d’envoi de La Santé, oriente vers ta cage et appuie sur Passe (← + J, stick gauche + Croix sur PS5 ou A sur Xbox). Dès la réception, dirige Yvan comme LN. Le sprint sert à accélérer. Tant que tu gardes la direction de la passe vers ta propre cage, Yvan évite de rentrer dans ses filets. Recentre le stick pour pouvoir reculer volontairement.

**Ballon en main.** Après une prise, la direction sert à viser le partenaire marqué en vert menthe. Passe relance, Tir dégage et un appui long lance la Flèche si elle est prête. Pour partir avec la balle, appuie sur **L** au clavier, **L1** sur PS5, **LB** sur Xbox ou **Poser** sur téléphone. Sans commande, Yvan pose le ballon après 3 s. Sur un six mètres, la même touche rend la conduite possible et le délai de relance automatique reste de 4 s.

**Ballon au pied.** Tu peux franchir le milieu, tirer ou passer. Après une passe, une frappe ou une perte, Yvan rentre en courant. Les Rouges peuvent profiter de la cage ouverte.

Chaque joueur a sa spéciale. Maintiens **Tir** pendant 0,58 s, ou 0,25 s pour le *Bico* de Zeca. La recharge de 12 secondes est partagée par les partenaires. Voir les [déclenchements et les contres](../specials.md).

**Tirs au but.** Au début de la séance, un tirage au sort désigne le premier camp. Fais glisser les noms pour changer l’ordre. Chaque équipe a trois essais à 7 m. La séance s’arrête dès que la victoire est acquise. Si besoin, la mort subite se joue par paires. À égalité après dix tirs chacun, un match simple reste nul. En Coupe TCHIN-TCHIN, la séance continue jusqu’à la victoire d’une équipe. La [feuille de match](../fin-match.md) distingue les deux scores et reste ouverte jusqu’à ton choix. [Voir les commandes de tir et de plongeon](../commandes.md#penalty).

**Duels et remises.** Un tacle ne provoque ni carton ni penalty. Pour récupérer le ballon, cherche l'ouverture sur le côté. Le dos du porteur protège la balle. Quand tu as le ballon, utilise Changer juste avant le contact pour sauter ou faire un crochet. À la sortie, les ramasseurs renvoient la balle. Changer accélère la remise. À la touche, vise puis utilise Passe ou Tir pour choisir la profondeur. [Voir les gestes](../regles08.md).

Chaque règle accepte Débutant, Confirmé ou Expert. L’IA change de rythme, de précision et de prise de décision. L’équipe humaine conserve les mêmes capacités.

## Où retrouver les décisions

| Document | Sujet |
| --- | --- |
| [Étude des deux jeux et plan en huit points](../references.md) | Observations de jeu, écarts, corrections et critères de vérification |
| [Appuis](../appuis.md), [célébrations](../celebrations.md) et [terrain](../terrain.md) | Course, semelles, végétation et budget mobile |
| [Journal](../journal.md) | Demande initiale, changements de cap, choix, outils, coûts et limites |
| [Feuille de route](../feuille-de-route.md) | Priorités, critères d’acceptation, risques et suite |
| [Architecture](../architecture.md) | Répartition des fichiers, chaîne de production, caméra et animation |
| [Filets](../filet.md) | Réaction des mailles en cas de but, frappe sur le poteau ou barre |
| [Simulation](../simulation.md) | Physique, décisions de l’IA, règles et paramètres |
| [Commandes](../commandes.md) | Console, clavier, tactile, navigation et tests |
| [Personnages](../personnages.md) et [portraits](../portraits.md) | Articulations, coiffures, Blender et rendu de couverture |
| [Quartier](../quartier.md) | Construction de la place, public, export GLB |
| [Voix](../voix.md) et [mixage](../mixage.md) | Prises, montage, effets, déclencheurs et crédits |
| [Recette](../recette.md) | Vérifications effectuées et essais à mener sur matériel réel |
| [Droits](../droits.md) | Conditions de redistribution, composants tiers et provenance des voix |

Les joueurs ne prononcent aucune réplique. Voir les [réactions des tribunes et le relevé des crédits](../sons.md).

Voir la [licence du jeu](LICENSE.fr.txt) et les [notices des composants tiers](../../public/licenses). Le site de LN donne accès au jeu contre l’IA. Aucun compte joueur ni serveur multijoueur n’est nécessaire.
