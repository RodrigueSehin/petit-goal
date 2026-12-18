# Commandes de Petit Goal

État du 18 décembre 2026. Les périphériques envoient les mêmes actions au [moteur de match](simulation.md). Leur lecture se fait dans [src/controls.ts](../src/controls.ts).

## Sélection et galerie

Le jeu démarre sur La Santé avec gardiens. Jouer lance La Santé. Pour une autre règle, utiliser les flèches, choisir la difficulté puis lancer le mode indiqué. Dans **Équipes**, choisir un portrait, parcourir les huit joueurs sur grand terrain ou les six sur petits buts avec les flèches et sélectionner **Voir le geste** pour revoir la spéciale. Sur manette, Croix ou A lance ou ferme la démonstration. Le bouton Fermer et la fin du ralenti ramènent à la fiche.

**Commandes** propose les onglets Clavier, PS5, Xbox et Tactile. Les pictogrammes sont construits sur une grille de 36 × 36 unités. Leur taille varie selon le panneau, mais reste identique pour les touches du clavier et de la manette dans une même vue. Les noms accessibles complètent chaque dessin. Les flèches horizontales ou le stick changent de périphérique. Les flèches verticales font défiler les explications. Le bouton de lumière et la touche N agissent dès l’accueil. La [transition](eclairage.md) dure 3,2 s. Un nouvel appui inverse son sens.

## Consulter les touches en pause

Ouvre **Pause** avec Échap, Options, Menu ou le bouton du terrain. Choisis **Commandes** et le périphérique voulu. Ferme le guide pour revenir à la pause. Le score, le temps et l’exercice sont conservés jusqu’à **Reprendre**. Depuis l’accueil, fermer ce même guide ramène à l’accueil.

**Recommencer** repart du coup d’envoi avec le mode et la difficulté en cours. En entraînement, **Refaire l’exercice** revient au début de l’atelier choisi. Les autres ateliers et le jeu libre sont accessibles depuis la pause.

## Dans la cour de Mado

- Le bouton **Entraînement** entre directement dans le premier défi. Les boutons **Refaire** (T) et **Suivant** (R) relancent l’atelier ou passent au prochain. **Jeu libre** retire le chrono et conserve le 3 contre 3 avec un gardien supplémentaire par équipe.
- Pour accéder à un exercice précis, ouvrir Pause, puis choisir son nom. Avec une manette, sélectionner avec haut ou bas, valider avec Croix ou A. Le guide des [six exercices](revision-05.md) donne chaque objectif et son critère de réussite.

## Engagement protégé

Quand les Verts ont le coup d’envoi, y compris après un but adverse, le temps et les adversaires attendent la première direction nette, la première passe ou la première frappe. Tu peux changer de caméra, de lumière et de son sans engager. Un stick au repos ne doit pas engager. La commande qui débloque le match est jouée immédiatement. Les Rouges engagent automatiquement.

## Esquive et sortie de balle

Quand un adversaire tente de prendre le ballon, appuyer sur **Changer** juste avant le contact. Au clavier, utiliser **L**. Sur manette, utiliser **L1** ou **LB**. Le porteur saute au-dessus de la glissade ou contourne le pied. Les fenêtres en fonction du niveau sont de 250, 200 et 150 ms.

À la sortie, **Changer** accélère le retour de balle. Attendre la prise à deux mains puis viser. **Passe** privilégie un partenaire proche, **Tir** la profondeur. Le geste conserve la cible même si le stick revient au centre. [Détails du modèle](regles08.md).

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
| Poser le ballon après un arrêt | L | L1 | LB | Poser |
| Changer de défenseur | L | L1 | LB | Bouton de changement |
| Accélérer | Maintenir Maj | Maintenir R2 | Maintenir RT | Maintenir le bouton de sprint |
| Pause | Échap | Options | Menu | Commande de l’interface |

Le triangle jaune désigne le joueur actif. Le chevron blanc indique la cible prévue selon la direction, le marquage et la ligne de passe. Si le partenaire sort du cadre, le chevron indique de quel côté il se trouve. La touche **V** fait alterner trois quarts, large et latérale. Le choix du jour ou du soir reste mémorisé. Le son, lui, démarre toujours coupé.

En mode équipe, donner une direction pendant le changement permet de choisir le côté du défenseur souhaité. Sans direction, le jeu sélectionne le partenaire le plus proche du ballon. En mode individuel, le changement est inactif. La passe permet d’appeler la balle lorsqu’un partenaire la porte.

Dans les menus, la manette envoie une impulsion de navigation avec le stick gauche ou la croix directionnelle. Croix ou A valide, Rond ou B revient en arrière. Échap envoie uniquement une demande de pause. Le clavier conserve les raccourcis du navigateur et ne détourne pas la saisie des champs de texte.

## Grands buts

Dans le 2-0 du dimanche et La Santé, les Verts alignent LN, Aïcha et Nono devant Yvan. Brice garde la cage de Loïc, Mélissa et Grâce. À l’engagement, LN peut servir Aïcha (↑ + J), Nono (↓ + J) ou Yvan (← + J). La permutation en défense reste sur les joueurs de champ.

**Passe en retrait.** Au coup d’envoi de La Santé, oriente vers ta cage et appuie sur Passe (← + J, stick gauche + Croix sur PS5 ou A sur Xbox). Dès la réception, dirige Yvan comme LN. Le sprint sert à accélérer. Tant que tu gardes la direction de la passe vers ta propre cage, Yvan évite de rentrer dans ses filets. Recentre le stick pour pouvoir reculer volontairement.

**Ballon en main.** Après une prise, la direction sert à viser le partenaire marqué en vert menthe. Passe relance, Tir dégage et un appui long lance la Flèche si elle est prête. Pour partir avec la balle, appuie sur **L** au clavier, **L1** sur PS5, **LB** sur Xbox ou **Poser** sur téléphone. Sans commande, Yvan pose le ballon après 3 s. Sur un six mètres, la même touche rend la conduite possible et le délai de relance automatique reste de 4 s.

**Ballon au pied.** Tu peux franchir le milieu, tirer ou passer. Après une passe, une frappe ou une perte, Yvan rentre en courant. Les Rouges peuvent profiter de la cage ouverte.

## Téléphone

En portrait, l’accueil conseille de tourner le téléphone pour mieux voir le terrain. En paysage, le libellé **Plein écran** apparaît près de l’icône si le navigateur prend en charge le plein écran de la page. L’icône permet aussi d’en sortir. La rotation et le plein écran restent facultatifs.

L’interface s’active automatiquement avec un pointeur tactile, un appareil sans survol ou un écran de 640 pixels de large au plus. La main permet d’en forcer l’affichage. En paysage, les pouces ont davantage de place. Dans **Commandes → Tactile** à l’accueil, choisir le stick à gauche ou à droite et la taille normale ou grande. Une manette détectée prend la priorité sur l’activation automatique du tactile. Le bouton représentant une main permet de forcer le tactile. Les boutons s’inversent aussi et leur texte reste lisible. Les deux préférences sont locales. Si un joueur ou le ballon passe sous une commande, celle-ci devient translucide pendant le passage. Sa zone sensible reste identique. Percée et Lob apparaissent en possession. Les boutons Passe et Tir deviennent Presser et Tacle en défense. Le stick, le sprint et un bouton d’action acceptent des contacts simultanés.

- Maintenir Tir durant 0,58 seconde en possession pour déclencher la spéciale (0,25 seconde pour Bico), puis attendre 12 secondes de jeu effectif pour la recharge. Un appui bref déclenche le tir au relâchement.
- En touche, viser et passer. Au corner ou en sortie de but, le tir donne une remise plus aérienne.
## Le duel du point de penalty

[Essayer directement la séance](https://petitgoal.lndev.me/?penos=1). La première présentation de la session est complète. Aux suivantes, Entrée, Croix, A ou Passer permettent de l’écourter. Le glisser des noms ajuste l’ordre de passage.

| Support | Tireur | Gardien |
| --- | --- | --- |
| Clavier | Viser avec les flèches ou ZQSD/WASD. Maintenir Espace et relâcher. Maj pour frapper fort, Ctrl pour piquer. | Se décaler, puis direction et Espace au dernier appui. L pour feinter. |
| Souris | Pointer le cadre. Maintenir le clic puis relâcher. | Déplacer sur la partie gauche puis glisser sur la droite. |
| PS5 | Stick gauche et Croix. R1 pour la puissance, L1 pour piquer. | Stick gauche sur la ligne, stick droit et Croix pour plonger. |
| Xbox | Stick gauche et A. RB pour la puissance, LB pour piquer. | Stick gauche sur la ligne, stick droit et A pour plonger. |
| Téléphone | Glisser depuis la balle. La vitesse dose la frappe. Double toucher pour piquer. Autre option dans Commandes, toucher la cible puis maintenir Tir. | Glisser à gauche pour bouger sur la ligne, à droite pour plonger. Le bouton Feinte gêne le tireur IA. |

Six secondes pour se décider. La jauge fait un aller en 0,9 s puis redescend. Essayer de relâcher entre 55 et 75 %. Les quatre coins sont accessibles. Le gardien peut rester au centre en validant sans direction. Les spéciales sont indisponibles. Dans Commandes, **Effets réduits** coupe la secousse et le zoom de contact.

Après le résultat, Entrée, Croix ou A valident le bouton sélectionné. Échap, Cercle ou B ramènent au menu. En face-à-face local, J1 valide la revanche avec Entrée et J2 avec F ou sa manette. Sur écran partagé, chacun peut aussi toucher le bouton à son tour.
Le menu de développement conserve **Test pénos · Dev**. Le lien direct fonctionne aussi sur le site.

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
