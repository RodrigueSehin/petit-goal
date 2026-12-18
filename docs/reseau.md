# Petit Goal à deux

Choisissez les équipes, le stade, la règle et le niveau à l’accueil. Le bouton **2J · Deux joueurs** ouvre deux modes. **Face à face** vous oppose. **Ensemble** place les deux humains dans la même équipe face à l’IA. L’or désigne le premier joueur, le cyan le second. Les gardiens s’ajoutent aux trois joueurs de champ sur les grands terrains. Une revanche inverse les commandes des équipes en face à face.

## Sur cet appareil

| Commande | J1 | J2 |
| --- | --- | --- |
| Déplacement | Flèches | ZQSD ou WASD |
| Passe, tir, changement | J, K, L | F, G, H |
| Lob, percée | U, I | R, T |
| Sprint | Maj droite | Maj gauche |

Chaque manette doit être réveillée avec un bouton. Avec une manette, elle revient à J2 et J1 utilise le clavier ou le tactile. Avec deux, J1 utilise la première manette standard détectée. Si un clavier bloque des combinaisons simultanées, ajouter une manette. Les deux zones tactiles demandent au moins 900 × 520 pixels CSS. Sur un petit écran sans manette, utiliser deux appareils.

## Ordinateur et second appareil

1. Installer Node.js 22.22 ou compatible, puis préparer le jeu avec `npm ci` et `npm run portable`.
2. Sur un Wi-Fi privé de confiance, ouvrir **Jouer-a-deux.command** sur Mac ou **Jouer-a-deux.cmd** sous Windows. La commande équivalente est `npm run duo`. Le [partage solo](telephone.md) reste séparé.
3. Ouvrir le premier lien dans un navigateur de l’ordinateur. Il pointe vers la boucle locale. Fermer le panneau si nécessaire pour choisir le stade, les équipes et la règle. Revenir à **2J**, choisir le mode et ouvrir le salon.
4. Sur le deuxième appareil, scanner le QR du terminal ou ouvrir le second lien. Le match démarre après la connexion des deux joueurs. L’invité utilise de préférence le tactile ou le clavier. En HTTP local, la caméra, la manette ou le maintien d’écran peuvent être indisponibles.
5. Garder le terminal ouvert. Fermer le salon avec Ctrl + C. Il expire après quinze minutes, ou quand la carte réseau change. Utiliser un nouveau salon pour une autre session.

Le [lanceur](../scripts/duo.mjs) sert uniquement la page autonome et le canal de jeu. Deux liens aléatoires distincts donnent accès à un hôte en boucle locale et à un invité du sous-réseau privé. Ne pas diffuser les liens ou le QR. La liaison HTTP/WebSocket locale circule en clair. Éviter un réseau partagé avec des inconnus.

## Deux téléphones, sans ordinateur pendant le match

Les deux appareils ouvrent la même version en HTTPS. Dans **2J → Sur le même Wi-Fi**, l’hôte choisit **Créer** et l’invité **Rejoindre**. L’invité scanne le code de l’hôte, puis montre son QR de réponse à l’hôte. Autoriser la caméra seulement au moment du scan. Elle s’arrête après la lecture ou la fermeture du panneau. Si le navigateur ne reconnaît pas les QR, utiliser **Copier mon code** et le coller dans le champ de l’autre appareil. Le code est aussi saisissable au clavier. Le transmettre en privé et sans transformation.

Le [lien direct](../src/duoLink.ts) échange les paramètres ICE locaux, l’empreinte DTLS et les adresses privées ou mDNS. La longueur du code dépend des interfaces disponibles. Aucune infrastructure STUN, TURN ou de signalisation n’est requise. Sans multicast ou avec une isolation des clients, la connexion directe peut échouer. Un Wi-Fi personnel ou le lanceur sur ordinateur sert alors de repli.

### Préparer une mise en ligne

Depuis la racine du dépôt, exécuter `npm ci`, `npm test`, puis `npm run build`. Le dossier **dist** contient la version statique à héberger sur un site HTTPS. Pour un hébergement statique, choisir la racine du projet, une version compatible de Node et la commande de build ci-dessus. Sélectionner **dist** comme répertoire de sortie. Vérifier le chargement des modèles et des voix, puis faire ouvrir la même adresse aux deux joueurs. Le chemin WebRTC utilise le site HTTPS, le chemin WebSocket reste réservé aux pages locales du lanceur. Cette procédure ne publie rien automatiquement.

## Une séance à deux en 0.7.0

Sur chaque appareil, une nouvelle partie propose La Santé. En face-à-face, les rôles de tireur et de gardien alternent. Chaque équipe peut classer ses quatre noms. Sur le même clavier, J1 utilise les flèches et K, J2 ZQSD et G. Après le résultat, J1 confirme la revanche avec Entrée, J2 avec F. Deux appareils doivent tous deux voter pour la revanche.

La visée libre ne sort pas de l’appareil du tireur. Au relâchement, l’invité envoie sa décision à l’hôte. Le gardien transmet son axe et l’instant de son impulsion. L’hôte arbitre et diffuse la frappe validée une fois, puis la graine de dispersion et les états de jeu. Une reconnexion renvoie la frappe en cours. Les deux postes peuvent reconstruire la même trajectoire pour la relecture. La charge d’une spéciale en jeu courant occupe un octet réservé du paquet existant, sans nouvelle trame.

Sur les [50 séances simulées](../tests/shootout.test.mjs), 308 tirs donnent la même issue sur les deux postes avec 150 ms de retard dans chaque direction, y compris après permutation des côtés. Les deux machines physiques restent à vérifier avec la grille ci-dessous.

## Dépannage

- Après cinq secondes sans réponse, vérifier le réseau, attendre que les deux jeux aient fini de charger et désactiver l’isolation des clients uniquement sur son propre réseau. Essayer le partage de connexion d’un téléphone. Préférer le 5 GHz à proximité du point d’accès.
- Sous Windows, autoriser Node sur **Réseaux privés** uniquement pour le Wi-Fi de confiance. Le profil du réseau se consulte dans **Paramètres → Réseau et Internet → Wi-Fi → Propriétés**. Si la carte a un nom personnalisé, définir par exemple `$env:PG_WIFI="Wi-Fi 2"` dans PowerShell puis lancer `npm run duo`.
- Sur Mac, si le système le demande, autoriser Terminal ou Node dans **Réglages Système → Confidentialité et sécurité → Réseau local**. Une carte peut être indiquée explicitement avec `PG_WIFI=en0 npm run duo` si en0 est bien le Wi-Fi privé actif.
- Les deux jeux doivent afficher la même version. Si le salon la refuse, recharger les deux onglets et régénérer le fichier autonome si nécessaire.
- Un changement d’onglet met le match en pause. Revenir sur les deux écrans puis reprendre après le décompte. Une coupure détectée laisse trente secondes pour rétablir la liaison. Le lanceur réessaie automatiquement. En liaison directe, la session doit encore exister dans les deux onglets. Une fermeture complète nécessite un nouvel échange des codes. Après expiration ou départ volontaire de l’hôte, le dernier score connu est affiché.

## Synchronisation et essais

L’hôte exécute [Match](../src/match.ts) à 120 Hz. [Room](../src/duoRoom.ts) reçoit les commandes numérotées, conserve les impulsions et diffuse les instantanés à 20 Hz, avec envoi complémentaire lors des événements. [Le format binaire](../src/duoProtocol.ts) utilise 8 octets par commande et 133 ou 159 octets par instantané selon l’effectif. L’invité interpole les poses avec 100 ms de recul et rejoue jusqu’à 150 ms de commandes non acquittées pour sa correction visuelle. Le score et les contacts viennent de l’hôte. Un canal ordonné transporte les commandes et les événements avec accusés de réception. Les poses courantes sur WebRTC passent sur un second canal sans retransmission.

```sh
node --experimental-strip-types --test tests/duo*.test.mjs
PG_LOOPBACK=1 node --experimental-strip-types --test tests/duo-relay.test.mjs
```

La seconde commande ouvre temporairement deux ports uniquement sur la boucle locale. Les tests de simulation relient deux instances du jeu sous Node à 50, 150 et 300 ms de délai aller avec 0, 5 et 20 % de pertes. Ils vérifient la convergence des scores et des événements et bornent les variations de position sur la course testée. Ces mesures ne valident pas à elles seules la fluidité sur deux téléphones ou les restrictions de leurs navigateurs.

Un test supplémentaire dans le navigateur du Mac sur deux onglets a confirmé le démarrage face à face, la passe, le changement de joueur, le même chrono et la pause depuis l’invité. Le serveur de test a ensuite été arrêté.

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
