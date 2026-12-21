# Petit Goal à deux

À l’accueil, choisissez le niveau et la règle du match. **La Santé** est proposée par défaut. Elle se joue avec trois joueurs de champ et un gardien par équipe pendant trois minutes. **Petit Goal** oppose deux trios sans gardien. La première équipe à trois buts gagne. À défaut, le score à trois minutes est définitif, même à égalité.

Ouvrez **Deux joueurs** à côté de **Jouer**. Chacun dirige une équipe. Si le jeu détecte une ou plusieurs manettes, **Sur cet appareil** s’ouvre automatiquement. Sans manette, **Même Wi-Fi** s’ouvre par défaut. Vous pouvez toujours choisir un autre onglet. L’or désigne le premier joueur, le cyan le second. Une revanche inverse les équipes.

## Sur cet appareil

Sélectionnez **Choisir les équipes et le terrain**. L’affiche reprend les équipes et le terrain de l’accueil. Réglez les deux équipes et le stade, puis sélectionnez **Lancer le match**. Si vous annulez avec Échap, Rond ou B, vous revenez aux commandes du duo sans modifier l’affiche.

| Commande | J1 | J2 |
| --- | --- | --- |
| Déplacement | Flèches | ZQSD ou WASD |
| Passe, tir, changement | J, K, L | F, G, H |
| Lob, percée | U, I | R, T |
| Sprint | Maj droite | Maj gauche |
| Geste, prendre le gardien | E, P | Y, B |
| Appel, combo | C, O | X, M |

Pour jouer avec **deux manettes PlayStation, deux Xbox ou une de chaque**, connectez-les en USB ou en Bluetooth à l’appareil qui affiche le jeu. Le navigateur doit reconnaître chacune comme manette standard. Les DualShock 4 (PS4) et DualSense (PS5) partagent les mêmes boutons à l’écran. Les manettes Xbox One utilisent les pictogrammes Xbox. Le tableau affiche les commandes de chaque joueur.

1. Ouvrez **Deux joueurs → Sur cet appareil**. Appuyez sur un bouton de chaque manette pour la réveiller.
2. Attendez le message **Deux manettes prêtes**. J1 commence en or avec la première manette dans l’ordre du navigateur, J2 en cyan avec la seconde. Utilisez le stick gauche pour vous déplacer, Croix ou A pour passer et Rond ou B pour tirer.
3. Si une manette se déconnecte en match, le jeu passe en pause. L’autre joueur garde sa manette. Reconnectez la manette manquante, réveillez-la puis choisissez **Reprendre**. Lors d’une revanche, les équipes s’inversent et chacun garde sa manette.

Avec une seule manette au départ, J2 la prend et J1 garde le clavier ou le tactile. Si votre clavier bloque certaines combinaisons simultanées, ajoutez une manette. Les deux zones tactiles demandent au moins 900 × 520 pixels CSS. Sur un petit écran sans manette, utilisez deux appareils.

## Sur le même Wi-Fi

Les deux appareils doivent utiliser la même version du jeu et le [protocole 9](../src/duoProtocol.ts). L’hôte transmet le mode choisi à l’accueil avec l’indice 0 pour La Santé ou 1 pour Petit Goal. Les règles de l’hôte s’appliquent aux deux joueurs. Chaque instantané indique la période et le temps restant avant la reprise. Les indices 11 à 15 désignent Le Terrain Rouge, Rue des Flamboyants, La Cour des Sables, Le Maquis et Parc de l’Atlas. Les indices 11 à 15 désignent Inter, Rose, les Sables de Dakar, les Éclats d’Abidjan et Atlas Casablanca. Les deux modes acceptent tous ces choix. Chaque navigateur affiche l’interface dans sa propre langue, en français pour `fr` et ses variantes, en anglais sinon. En cas d’écart de version, rechargez les deux pages et recréez le salon.

1. Ouvrez [Petit Goal](https://petitgoal.lndev.me/) sur les deux appareils, puis **Deux joueurs → Même Wi-Fi**.
2. La personne qui choisit le mode touche **Créer une partie**. Son écran affiche un QR et un code de six caractères, valables deux minutes.
3. L’autre touche **Rejoindre**, puis la partie qui correspond au prénom et au code affichés. Si la liste est vide, saisir les six caractères ou scanner le QR avec l’appareil photo du téléphone. Le bouton de scan apparaît aussi dans les navigateurs compatibles.
4. Chacun choisit son club. Si les deux joueurs choisissent le même, le créateur le garde et l’invité en choisit un autre. Le match commence après les deux choix.

Le prénom vient de l’effectif du club présélectionné. Utilisez un Wi-Fi de confiance car les appareils qui partagent votre accès Internet peuvent voir la partie et la rejoindre. Le QR contient le lien du jeu et les six caractères. Le scan intégré utilise la caméra sur place et l’arrête à la lecture ou à la fermeture.

[Créer ou rejoindre](renders/deux-joueurs/apres/01-creer-rejoindre.png) · [Invitation](renders/deux-joueurs/apres/02-invitation.png) · [Liste des parties](renders/deux-joueurs/apres/03-parties.png) · [Choix du club](renders/deux-joueurs/apres/04-equipes.png)

## En ligne

**Deux joueurs → En ligne → Trouver un adversaire** cherche une personne qui a choisi la même règle de match, quel que soit son réseau. La file utilise Upstash. La première personne garde ses réglages de terrain et de difficulté. Chacun choisit son club après connexion au [relais en direct](../relay/README.md) sur Cloudflare.

Pendant la recherche, faites des passes et tirez avec votre équipe sur un terrain sans adversaire. Le ballon revient au centre après un but ou une sortie. Le match commence à 0–0 avec trois minutes au chrono, quelles que soient les actions réalisées pendant l’échauffement.

**Retour** (Échap ou pause) quitte la file et revient à l’onglet **En ligne**. **Jouer contre l’IA** (Entrée, L2 ou LT) annule aussi la recherche et lance un match solo. En cas d’échec, **Réessayer** (R, L3 ou LS) relance la recherche sur le même terrain.

## Une séance à deux

Seul un nul après trois minutes dans La Santé déclenche les tirs au but. En face-à-face, les rôles de tireur et de gardien alternent. Chaque équipe peut classer ses quatre noms. Sur le même clavier, J1 utilise les flèches et K, J2 ZQSD ou WASD et G. Après le résultat, J1 confirme la revanche avec Entrée, J2 avec F. Deux appareils doivent tous deux voter pour la revanche.

La visée libre ne sort pas de l’appareil du tireur. Au relâchement, l’invité envoie sa décision à l’hôte. Le gardien transmet son axe et l’instant de son impulsion. L’hôte arbitre et diffuse la frappe validée une fois, puis la graine de dispersion et les états de jeu. Une reconnexion renvoie la frappe en cours. Les deux postes peuvent reconstruire la même trajectoire pour la relecture. La charge d’une spéciale en jeu courant occupe un octet réservé du paquet existant, sans nouvelle trame.

Sur les [50 séances simulées](../tests/shootout.test.mjs), 308 tirs donnent la même issue sur les deux postes avec 150 ms de retard dans chaque direction, y compris après permutation des côtés. Les deux machines physiques restent à vérifier avec la grille ci-dessous.

## Dépannage

- Ouvrez le site avec une connexion Internet pour vous trouver. Le mode sur un même appareil fonctionne aussi dans le fichier autonome.
- Si le code a expiré, créez une nouvelle partie. Si les appareils restent séparés, vérifiez que les deux utilisent le même Wi-Fi. Le Wi-Fi d’un hôtel peut isoler les appareils. Essayez le partage de connexion d’un téléphone.
- Une interruption déclenche une pause. Pendant dix secondes, gardez les deux onglets ouverts pour rétablir le lien automatiquement. Touchez **Reprendre** après la reconnexion. Une fois le délai passé, créez une nouvelle partie.

## Hébergement

Le site utilise [une fonction Vercel](../api/duo.js) et [Upstash for Redis](https://vercel.com/marketplace/upstash). Dans le projet Vercel de Petit Goal, associer une base **Upstash for Redis** à l’environnement **Production**. Vérifier la présence du couple de variables serveur `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` ou `KV_REST_API_URL`, `KV_REST_API_TOKEN`, puis redéployer le projet. Les variables doivent rester privées. Ne pas les préfixer par `VITE_`. Vérifier la création et la découverte après publication. Un site purement statique ne fournit pas la fonction.

Le mode **En ligne** utilise [une seconde fonction](../api/quick.js) sur la même base Upstash, plus `RELAY_URL` et `RELAY_SECRET` pour [le relais](../relay/README.md#mettre-en-service). Sans elles, l’échauffement reste jouable et un message signale que le jeu en ligne est indisponible.

En développement et en prévisualisation Vite, [l’adaptateur de test](../server/local.mjs) limite l’accès à la boucle locale et garde les invitations en mémoire. En production, la fonction refuse les invitations si le stockage partagé manque. Voir les [choix et limites](decisions.md#invitations).

## Synchronisation et essais

L’hôte exécute [Match](../src/match.ts) à 120 Hz. [Room](../src/duoRoom.ts) reçoit les commandes numérotées, conserve les impulsions et diffuse les instantanés à 20 Hz de temps de jeu, avec envoi complémentaire lors des événements. [Le format binaire](../src/duoProtocol.ts) utilise 8 octets par commande et 134 ou 160 octets par instantané courant selon l’effectif. Une remise avec ramasseurs peut atteindre 232 octets. Le score et les contacts viennent de l’hôte. Un canal ordonné transporte les commandes et les événements avec accusés de réception. Les poses courantes sur WebRTC passent sur un second canal sans retransmission.

L’invité espace les poses selon l’horloge du match. Les arrivées groupées gardent ainsi le rythme de la course. Le huitième bit du champ d’état signale le ralenti d’équipe, à 60 % de la vitesse normale. Les trames gardent leur taille et les lecteurs précédents ignorent ce bit. À l’arrêt du chrono, le lecteur se cale sur l’arrivée des paquets. Un trou de plus de 350 ms ou un retour du chrono en arrière réinitialise le suivi.

Le recul de lecture démarre à 100 ms. Sa cible varie progressivement entre 72 et 140 ms selon la régularité des arrivées, avec un minimum de 105 ms pendant un ralenti. La correction visuelle de la course rejoue au plus 150 ms de commandes en attente, avec la même limitation de vitesse en diagonale que sur l’axe. Après 450 ms sans commande, les anciennes impulsions expirent, y compris si un nouveau paquet arrive avant la lecture.

### Mesurer les à-coups

Le [test de lecture](../tests/mobile-network.test.mjs) fait rouler le ballon à 2 m/s et échantillonne sa position à 60 Hz. Après 90 images de stabilisation, la distance parcourue entre deux images est convertie en millisecondes de déplacement. Le tableau indique la moyenne des écarts absolus à 16,67 ms sur 500 images, puis le retard moyen sur l’hôte, transport compris. Les deux lecteurs reçoivent les mêmes paquets. La référence est le commit `0aab369`.

| Simulation | Écart avant → après | Retard avant → après | Images sans avance avant → après |
| --- | ---: | ---: | ---: |
| 30 ms constants | 0 → 0 ms | 130 → 102 ms | 0 → 0 |
| 44 à 97 ms, une perte sur 13 | 8,70 → 0,67 ms | 170,29 → 171,73 ms | 0 → 0 |
| 32 à 150 ms, désordre et une perte sur 10 | 5,46 → 1,33 ms | 168,15 → 179,62 ms | 14 → 6 |

Le dernier profil gagne en régularité au prix d’environ 11 ms de retard supplémentaire. Ces mesures synthétiques portent sur la trajectoire affichée. Un essai en 4G sur deux téléphones reste nécessaire pour évaluer la sensation de jeu et le délai réel entre un appui et sa réponse.

Le [test de l’interface](../tests/deux-joueurs.test.mjs) fait jouer deux contextes Chrome sur un seul ordinateur avec un écran de bureau et une fenêtre tactile de 850 × 390. Il contrôle les trois accès à une invitation et les textes affichés. Le test compare les modules du QR au lien attendu. La lecture par une vraie caméra reste à vérifier. La suite utilise Chrome installé ou le chemin indiqué par `CHROME_PATH`. Avec `PG_DUO_CAPTURE=1`, elle actualise les quatre captures ci-dessus.

Le scénario local simule deux DualSense, deux Xbox puis une de chaque via `navigator.getGamepads()` dans Chrome. Il vérifie les déplacements simultanés sur le terrain, la pause, la reconnexion sur un autre port et la revanche validée ensemble. La détection USB et Bluetooth reste à vérifier sur le matériel réel.

Le scénario en ligne utilise deux navigateurs, une file en mémoire et un relais WebSocket simulé sur le poste. Il contrôle l’ordre des onglets, les commandes, les passes, le départ contre l’IA, la reprise après indisponibilité et le passage au choix des clubs. Définir `PG_WARMUP_CAPTURE` avec un dossier de sortie pour conserver les captures. Les [tests de recherche](../tests/online.test.mjs) couvrent aussi les réponses tardives et le départ avant la fermeture du relais.

Les [tests de transport](../tests/duo-network.test.mjs) relient deux instances sous Node à 50, 150 et 300 ms de délai aller avec 0, 5 et 20 % de pertes. Ils vérifient les scores, les événements, la reprise et les variations de position sur la course testée.

### Grille de validation réelle

Dans chaque case, noter la date, les versions des deux navigateurs, le trajet de connexion, la fluidité, la reprise après verrouillage et le résultat d’une revanche. Un tiret signifie que le test reste à faire. Pour une combinaison mixte, indiquer le navigateur de l’autre appareil dans la case.

| Matériel | Chrome | Safari | Firefox | Edge |
| --- | --- | --- | --- | --- |
| Mac et iPhone | — | — | — | — |
| Mac et Android | — | — | — | — |
| PC et Android | — | — | — | — |
| PC et iPhone | — | — | — | — |
| Deux iPhone | — | — | — | — |
| Deux Android | — | — | — | — |
| iPhone et Android | — | — | — | — |
| Mac et PC | — | — | — | — |
| Deux manettes sur le même appareil | — | — | — | — |
