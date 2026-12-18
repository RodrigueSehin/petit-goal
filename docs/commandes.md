# Commandes de Petit Goal

État du 18 décembre 2026. Les périphériques envoient les mêmes actions au [moteur de match](simulation.md). Leur lecture se fait dans [src/controls.ts](../src/controls.ts).

## Sélection et galerie

Le jeu démarre sur La Santé avec gardiens. Choisir la règle avec les flèches, la difficulté avec les trois boutons puis Jouer. Dans **Équipes**, choisir un portrait, parcourir les six joueurs avec les flèches et sélectionner **Voir le geste** pour revoir la spéciale. Sur manette, Croix ou A lance ou ferme la démonstration. Le bouton Fermer et la fin du ralenti ramènent à la fiche.

## Sur le terrain

| Action | Clavier | PlayStation | Xbox | Écran tactile |
| --- | --- | --- | --- | --- |
| Bouger, orienter la passe ou choisir un côté du but | Flèches ou ZQSD / WASD | Stick gauche ou croix directionnelle | Stick gauche ou croix directionnelle | Joystick |
| Passer ou presser en défense | J | Croix | A | Bouton de passe |
| Appeler le partenaire dans la profondeur | I | Triangle | Y | Percée |
| Passer au-dessus du défenseur | U | Carré | X | Lob |
| Changer de vue | V | R1 | RB | Caméra |
| Alterner jour et soirée | N | Icône de lune | Icône de lune | Lune |
| Tirer ou tenter un tacle | K ou Espace | Rond | B | Bouton de tir |
| Spéciale quand la jauge est pleine | Maintenir K ou Espace | Maintenir Rond | Maintenir B | Maintenir Tir ou Dégager |
| Changer de défenseur | L | L1 | LB | Bouton de changement |
| Accélérer | Maintenir Maj | Maintenir R2 | Maintenir RT | Maintenir le bouton de sprint |
| Pause | Échap | Options | Menu | Commande de l’interface |

Le triangle jaune désigne le joueur actif. Le chevron blanc indique la cible prévue selon la direction, le marquage et la ligne de passe. Si le partenaire sort du cadre, le chevron indique de quel côté il se trouve. La touche **V** fait alterner trois quarts, large et latérale. Le choix du jour ou du soir reste mémorisé. Le son, lui, démarre toujours coupé.

En mode équipe, donner une direction pendant le changement permet de choisir le côté du défenseur souhaité. Sans direction, le jeu sélectionne le partenaire le plus proche du ballon. En mode individuel, le changement est inactif. La passe permet d’appeler la balle lorsqu’un partenaire la porte.

Dans les menus, la manette envoie une impulsion de navigation avec le stick gauche ou la croix directionnelle. Croix ou A valide, Rond ou B revient en arrière. Échap envoie uniquement une demande de pause. Le clavier conserve les raccourcis du navigateur et ne détourne pas la saisie des champs de texte.

## Grands buts

Dans le 2-0 du dimanche et La Santé, les Verts comprennent deux joueurs de champ et Yvan dans la cage. Brice garde celle des Rouges. La permutation en défense reste sur les joueurs de champ. Oriente une passe en retrait pour trouver Yvan. Sur une prise, le contrôle revient au gardien. Oriente puis utilise Passe ou Tir pour dégager. Le délai est de trois secondes après un contrôle et de quatre sur un six mètres. Le chevron vert menthe et le message de relance annoncent le partenaire visé. Le gardien peut déclencher sa spéciale en maintenant la touche de tir ou le bouton Dégager. La dernière direction reste valable si le bouton et le stick sont relâchés ensemble.

## Tactile et gestes

L’interface s’active automatiquement avec un pointeur tactile, un appareil sans survol ou un écran de 640 pixels de large au plus. La main permet d’en forcer l’affichage. En paysage, les pouces ont davantage de place. Dans **Commandes** à l’accueil, choisir le stick à gauche ou à droite et la taille normale ou grande. Les boutons s’inversent aussi et leur texte reste lisible. Les deux préférences sont locales. Si un joueur ou le ballon passe sous une commande, celle-ci devient translucide pendant le passage. Sa zone sensible reste identique. Percée et Lob apparaissent en possession. Les boutons Passe et Tir deviennent Presser et Tacle en défense. Le stick, le sprint et un bouton d’action acceptent des contacts simultanés.

- Maintenir Tir durant 0,58 seconde en possession pour déclencher le boost, puis attendre 12 secondes de jeu effectif pour la recharge. Un appui bref déclenche le tir au relâchement.
- En touche, viser et passer. Au corner ou en sortie de but, le tir donne une remise plus aérienne.
- Pendant les penalties, le stick horizontal vise ou déplace le gardien selon le tour. Le seul bouton d’action nécessaire au tireur est Tir. La direction reste verrouillée pendant les 640 ms d’élan. En défense, l’arrêt est automatique si le gardien se trouve au bon endroit. La vue de dos conserve la même gauche pour les deux camps.
- Sur le serveur de développement local, choisir Test pénos · Dev ou ajouter `?penos=1` à l’adresse de Vite. La séance emprunte la logique de fin de match chronométré.

## Détecter une manette

Brancher la manette ou la relier par Bluetooth, donner le focus à la page et appuyer sur un bouton. Certains navigateurs attendent une première interaction avant de rendre la manette visible. Utiliser une page servie sur localhost ou HTTPS. Si l’accès est bloqué ou que la manette est débranchée, le clavier et le tactile restent disponibles. Voir le [guide MDN de la Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API).

Le lecteur s’appuie sur le [mappage standard du W3C](https://www.w3.org/TR/gamepad/#remapping). Il utilise les axes 0 et 1 du stick gauche et les boutons 0 à 5, 7, 9 et 12 à 15. Le profil d’affichage est déduit du nom et des identifiants publiés par le navigateur. Un modèle standard inconnu reprend les libellés Xbox. Les appareils dont le navigateur ne publie qu’un mappage brut sont ignorés pour éviter d’attribuer les mauvaises touches. Une seule personne joue. Si plusieurs appareils sont disponibles, la manette déjà utilisée garde la priorité tant qu’elle envoie une commande.

## Détails pour l’intégration

1. Insérer `#stick`, son enfant `#nub` et les boutons `[data-action]` avant `new Controls()`. Les actions tactiles reconnues sont `pass`, `through`, `lob`, `shoot`, `swap` et `sprint`. Le lecteur ajoute la classe `pressed` à l’élément touché et utilise la propriété CSS `translate` du curseur. Les autres commandes visuelles relèvent de l’interface.
2. Lire `const state = controls.read()` une fois par image, y compris dans le menu, pour actualiser `controls.pad`. La valeur est `ps`, `xbox` ou `null`. Dans le menu, utiliser `navX`, `navY`, `confirm`, `back` et `pause`. En jeu, traiter `pause` puis transmettre l’état au moteur. Une même pression sur A déclenche `pass` et `confirm`. Une pression sur B déclenche `shoot` et `back`. Chaque écran doit traiter uniquement son propre ensemble de commandes.
3. Maintenir les axes et le sprint aussi longtemps que nécessaire. Passe, tir, changement, validation et pause sont des impulsions uniques. Les diagonales sont normalisées pour ne pas donner plus de vitesse. Au repos, la zone morte radiale du stick physique vaut 18 %. La navigation franchit un premier seuil pour changer d’élément puis un seuil inférieur pour se réarmer. Le tactile a priorité sur le clavier lorsque le joystick est touché.
4. Appeler `controls.clear()` lors des transitions d’écran. Le lecteur efface aussi les contacts et les touches lors de la perte de focus ou du masquage de l’onglet. Il mémorise les boutons de manette encore maintenus pour éviter de rejouer une commande de validation. Les axes physiques et le sprint redeviennent actifs à la lecture suivante. Pour retirer définitivement les écouteurs, utiliser `controls.dispose()`.

Le tactile fonctionne par identifiant de contact et capture du pointeur. Il permet de déplacer un joueur d’un doigt tout en maintenant le sprint et en passant avec d’autres doigts. Une annulation système libère le contact concerné. Le lecteur limite `touch-action: none` aux commandes de jeu. Voir les [événements de pointeur sur MDN](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events).

## Vérification

Les quinze tests de [tests/controls.test.mjs](../tests/controls.test.mjs) passent avec `npm test` sous Node.js 22.22.2. Ils simulent les touches, les répétitions, la déconnexion, le refus d’accès, les profils standard DualSense et Xbox, trois contacts simultanés, la perte de capture et le changement d’onglet.

Le navigateur a détecté une manette PlayStation en direct. La vérification des gestes sur DualSense et Xbox physiques reste à faire. Vérifier notamment les noms détectés, les gâchettes analogiques, la navigation entre deux menus, le débranchement en cours de partie et la reconnexion. Sur téléphone, essayer le jeu en paysage et contrôler le retour au centre après une interruption.
