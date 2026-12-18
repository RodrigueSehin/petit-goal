# Petit Goal 0.5.2 · La cour de Mado

18 décembre 2026. Développé par [LN](https://lndev.me/). Cette édition conserve trois joueurs de champ par équipe, les trois niveaux d’IA, le style animé et le son coupé à l’ouverture. [Jouer](../README.md) démarre sur La Santé. Le bouton Entraînement lance un parcours indépendant.

## La pause sous le manguier · 0.5.2

En match, ouvre **Pause**. L’enseigne de Chez Mado indique le score et le temps restant ou la cible de trois buts. En séance de tirs au but, elle distingue le résultat de la séance du score de la rencontre. Le décor montre Aïcha et Loïc au bord du terrain, de jour ou de nuit.

Ouvre **Commandes** pour retrouver les gestes, ferme le guide puis choisis **Reprendre**. Le jeu reste en pause pendant la lecture. **Recommencer** remet le match à zéro. À l’entraînement, tu peux refaire un défi ou en choisir un autre.

Depuis le bas de l’accueil, le bouton GitHub mène au [dépôt public](https://github.com/ln-dev7/petit-goal). Consulter les [droits et conditions de redistribution](droits.md).

## Les deux changements de la version 0.5.1

**Trois joueurs de champ par équipe.** En grande cage, LN, Aïcha et Nono jouent devant Yvan. Loïc, Mélissa et Grâce jouent devant Brice. À l’engagement, essaie ↑ + J vers Aïcha, ↓ + J vers Nono ou ← + J vers Yvan. Découvre la Rasante de Nono et la Vrille de Grâce dans **Équipes**. En petite cage, Yvan et Brice prennent la place de Nono et Grâce dans le champ. Le chargeur et la galerie suivent le mode choisi.

**Le crépuscule.** Appuie sur N ou touche la lune pour voir le ciel se réchauffer, les ombres s’allonger et les lumières du quartier s’allumer, puis les lucioles apparaître. Un second appui inverse la transition depuis la teinte atteinte. Le changement complet dure 3,2 s ou 0,5 s avec la réduction des animations.

## Essai rapide

1. Regarde LN, Aïcha et Loïc jongler devant la boutique. Bascule la lumière avec **N** ou la lune. Ouvre **Commandes** pour consulter Clavier, PS5, Xbox ou Tactile. Les boutons et les touches partagent les mêmes dimensions dans chaque panneau.
2. Va dans **Entraînement → Pause → 03 · La Flèche d’Yvan** pour voir la prise en main et essayer **Poser**. Avec **04 · Gardien volant**, le ballon est déjà au pied. Pousse le stick à droite pour passer le milieu.
3. En **Jeu libre** ou en match, refais la sortie puis perds la balle. Yvan repart vers sa cage. Tente de couper la ligne de tir avec l’un des trois joueurs de champ.
4. En développement, ouvre `?atelier=1`. Choisis **Course**, **Filet**, **Éclat** et **En cadence**, puis **Lire** pour revoir une séquence. Le lien `?penos=1` sélectionne le test des tirs au but dans le menu. Les raccourcis de développement sont réservés à la boucle locale de Vite.

## Les six défis

| Étape | Consigne | Ce que vérifie le jeu |
| --- | --- | --- |
| 01 · Dans le couloir | Avance de cinq mètres avec LN | LN franchit le repère balle au pied. |
| 02 · Le bon décalage | Sers Aïcha avec Passe | La passe atteint sa destinataire et le contrôle suit la réception. |
| 03 · La Flèche d’Yvan | Vise un partenaire puis maintiens Dégager | La passe spéciale atteint l’un des trois joueurs de champ. |
| 04 · Gardien volant | Sors avec Yvan et franchis le milieu | Le gardien a encore le ballon en entrant dans le camp adverse. |
| 05 · La Banane d’Aïcha | Maintiens Tir | Aïcha libère sa frappe enroulée. Le but est facultatif. |
| 06 · Duel avec Brice | Approche et tire | Un but est inscrit pour les Verts, puis la célébration se joue avant le jeu libre. |

Les consignes s’adaptent au clavier, à la manette détectée et à l’écran tactile. Les flèches au sol indiquent la progression, le cercle vert la cible de passe et les marques jaunes les angles de la cage. Les exercices commencent à la première action utile. Une erreur relance la situation. Les trois joueurs de champ rouges attendent sur les ailes pendant les exercices. Le jeu libre restitue les huit joueurs actifs sans compte à rebours.

**T** recommence le défi et **R** passe au suivant. Les mêmes choix existent à l’écran. En pause, les sept destinations sont accessibles directement. La progression est limitée à la séance. [Implémentation](../src/training.ts) et [essais](../tests/training.test.mjs).

## Premier geste

Le match attend ton premier déplacement, ta passe ou ton tir à chaque engagement vert. Le chronomètre, les recharges et le pressing restent arrêtés. Un changement de lumière ou de caméra ne libère pas la balle. Le panneau annonce le départ avec les icônes du périphérique choisi.

## Le terrain et le risque du gardien

- **La Santé et 2-0 du dimanche** passent de 36 × 20 à 42 × 24 m. La cage passe de 4,80 × 1,90 à 5,80 × 2,60 m. La barre dépasse nettement le gardien debout. Les lignes, le but physique, les remises, le point de frappe à 7 m, l’IA et la caméra partagent le même repère.
- **Petit Goal et Mini Goal** restent sur la terre rouge de 36 × 20 m, sans gardien permanent. Les buts bas gardent leurs supports inclinés et leur filet.

**Passe en retrait.** Au coup d’envoi de La Santé, oriente vers ta cage et appuie sur Passe (← + J, stick gauche + Croix sur PS5 ou A sur Xbox). Dès la réception, dirige Yvan comme LN. Le sprint sert à accélérer. Tant que tu gardes la direction de la passe vers ta propre cage, Yvan évite de rentrer dans ses filets. Recentre le stick pour pouvoir reculer volontairement.

**Ballon en main.** Après une prise, la direction sert à viser le partenaire marqué en vert menthe. Passe relance, Tir dégage et un appui long lance la Flèche si elle est prête. Pour partir avec la balle, appuie sur **L** au clavier, **L1** sur PS5, **LB** sur Xbox ou **Poser** sur téléphone. Sans commande, Yvan pose le ballon après 3 s. Sur un six mètres, la même touche rend la conduite possible et le délai de relance automatique reste de 4 s.

**Ballon au pied.** Tu peux franchir le milieu, tirer ou passer. Après une passe, une frappe ou une perte, Yvan rentre en courant. Les Rouges peuvent profiter de la cage ouverte.

La [simulation](simulation.md) détaille le placement, la détection des arrêts et les tests de la relance.

## Téléphone

En portrait, l’accueil conseille de tourner le téléphone pour mieux voir le terrain. En paysage, le libellé **Plein écran** apparaît près de l’icône si le navigateur prend en charge le plein écran de la page. L’icône permet aussi d’en sortir. La rotation et le plein écran restent facultatifs.

## Joueurs et ambiance

- Les maillages des huit [personnages](personnages.md) ont été repris dans Blender. Les deux mains ont chacune leur propre flexion. Le coude, l’avant-bras, les doigts et la silhouette du genou accompagnent l’effort. Le [cycle de déplacement](appuis.md) fait varier appui, poussée, retour du talon et bras opposé selon la vitesse et le virage. La conduite au pied tient compte de la phase de dribble.
- La scène de [l’accueil](../src/courtyard.ts) remplace l’image du duel. La caméra conserve le panneau de jeu à gauche en paysage et place la cour au-dessus en portrait. La boucle comporte neuf contacts, chacun placé sur la chaussure du modèle. Entre deux touches, le ballon suit un arc sous une accélération verticale de 9,81 m/s². Les yeux suivent la trajectoire par les mouvements de tête. La réduction des animations immobilise cette composition.
- La vue initiale se rapproche du terrain. Les ombres froides, les vitres éclairées, la boutique et les lucioles distinguent la [nuit](eclairage.md). Un léger contre-jour sur les joueurs et les montants protège le contraste. Les brins courts couvrent la [pelouse](terrain.md), avec une usure plus forte devant les buts.
- Après un but, le plan bas suit l’impact sur le [filet](filet.md). Le bandeau entre à 0,43 s et ressort à 1,06 s pour découvrir la [célébration](celebrations.md). Une des cinq séquences est tirée sans répéter la précédente. Dans « En cadence », toute l’équipe danse ensemble. En réduction des animations, la surimpression mobile et les éclats colorés sont retirés.

## Ce qui reste à valider

L’appui du pied et l’ouverture des mains sont des poses calculées. Le moteur décide de l’instant du tir. Un virage brusque peut encore créer un décalage visible. Les essais virtuels ne mesurent ni le confort sur une vraie DualSense ni la fluidité sur un téléphone après plusieurs matchs. La priorité suivante est le [test sur matériel](feuille-de-route.md), notamment les relances en mouvement, l’exposition de la cage et le changement de lumière. Le site fourni utilise désormais le client de [Vercel Web Analytics](publication.md). Le fichier autonome et le lanceur Wi-Fi restent hors suivi.
