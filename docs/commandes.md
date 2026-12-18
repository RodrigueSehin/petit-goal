# Commandes de Petit Goal

État du 18 décembre 2026. Les périphériques envoient les mêmes actions au [moteur de match](simulation.md). Leur lecture se fait dans [src/controls.ts](../src/controls.ts).

## Sur le terrain

| Action | Clavier | PlayStation | Xbox | Écran tactile |
| --- | --- | --- | --- | --- |
| Bouger, orienter la passe ou choisir un côté du but | Flèches ou ZQSD / WASD | Stick gauche ou croix directionnelle | Stick gauche ou croix directionnelle | Joystick |
| Passer ou presser en défense | J | Croix | A | Bouton de passe |
| Tirer ou tenter un tacle | K ou Espace | Rond | B | Bouton de tir |
| Changer de défenseur | L | L1 | LB | Bouton de changement |
| Accélérer | Maintenir Maj | Maintenir R2 | Maintenir RT | Maintenir le bouton de sprint |
| Pause | Échap | Options | Menu | Commande de l’interface |

En mode équipe, donner une direction pendant le changement permet de choisir le côté du défenseur souhaité. Sans direction, le jeu sélectionne le partenaire le plus proche du ballon. En mode individuel, le changement est inactif. La passe permet d’appeler la balle lorsqu’un partenaire la porte.

Dans les menus, la manette envoie une impulsion de navigation avec le stick gauche ou la croix directionnelle. Croix ou A valide, Rond ou B revient en arrière. Échap envoie uniquement une demande de pause. Le clavier conserve les raccourcis du navigateur et ne détourne pas la saisie des champs de texte.

## Détecter une manette

Brancher la manette ou la relier par Bluetooth, donner le focus à la page et appuyer sur un bouton. Certains navigateurs attendent une première interaction avant de rendre la manette visible. Utiliser une page servie sur localhost ou HTTPS. Si l’accès est bloqué ou que la manette est débranchée, le clavier et le tactile restent disponibles. Voir le [guide MDN de la Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API).

Le lecteur s’appuie sur le [mappage standard du W3C](https://www.w3.org/TR/gamepad/#remapping). Il utilise les axes 0 et 1 du stick gauche et les boutons 0, 1, 4, 7, 9 et 12 à 15. Le profil d’affichage est déduit du nom et des identifiants publiés par le navigateur. Un modèle standard inconnu reprend les libellés Xbox. Les appareils dont le navigateur ne publie qu’un mappage brut sont ignorés pour éviter d’attribuer les mauvaises touches. Une seule personne joue. Si plusieurs appareils sont disponibles, la manette déjà utilisée garde la priorité tant qu’elle envoie une commande.

## Détails pour l’intégration

1. Insérer `#stick`, son enfant `#nub` et les boutons `[data-action]` avant `new Controls()`. Les actions tactiles reconnues sont `pass`, `shoot`, `swap` et `sprint`. Le lecteur ajoute la classe `pressed` à l’élément touché et utilise la propriété CSS `translate` du curseur. Les autres commandes visuelles relèvent de l’interface.
2. Lire `const state = controls.read()` une fois par image, y compris dans le menu, pour actualiser `controls.pad`. La valeur est `ps`, `xbox` ou `null`. Dans le menu, utiliser `navX`, `navY`, `confirm`, `back` et `pause`. En jeu, traiter `pause` puis transmettre l’état au moteur. Une même pression sur A déclenche `pass` et `confirm`. Une pression sur B déclenche `shoot` et `back`. Chaque écran doit traiter uniquement son propre ensemble de commandes.
3. Maintenir les axes et le sprint aussi longtemps que nécessaire. Passe, tir, changement, validation et pause sont des impulsions uniques. Les diagonales sont normalisées pour ne pas donner plus de vitesse. Au repos, la zone morte radiale du stick physique vaut 18 %. La navigation franchit un premier seuil pour changer d’élément puis un seuil inférieur pour se réarmer. Le tactile a priorité sur le clavier lorsque le joystick est touché.
4. Appeler `controls.clear()` lors des transitions d’écran. Le lecteur efface aussi les contacts et les touches lors de la perte de focus ou du masquage de l’onglet. Il mémorise les boutons de manette encore maintenus pour éviter de rejouer une commande de validation. Les axes physiques et le sprint redeviennent actifs à la lecture suivante. Pour retirer définitivement les écouteurs, utiliser `controls.dispose()`.

Le tactile fonctionne par identifiant de contact et capture du pointeur. Il permet de déplacer un joueur d’un doigt tout en maintenant le sprint et en passant avec d’autres doigts. Une annulation système libère le contact concerné. Le lecteur limite `touch-action: none` aux commandes de jeu. Voir les [événements de pointeur sur MDN](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events).

## Vérification

Les sept tests de [tests/controls.test.mjs](../tests/controls.test.mjs) passent avec `npm test` sous Node.js 22.22.2. Ils simulent les touches, les répétitions, la déconnexion, le refus d’accès, les profils standard DualSense et Xbox, trois contacts simultanés, la perte de capture et le changement d’onglet.

La vérification matérielle reste à faire avec une DualSense et une manette Xbox réelles. Vérifier notamment les noms détectés, les gâchettes analogiques, la navigation entre deux menus, le débranchement en cours de partie et la reconnexion. Sur téléphone, essayer le jeu en paysage et contrôler le retour au centre après une interruption.
