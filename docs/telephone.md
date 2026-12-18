# Jouer sur son téléphone depuis le Mac

Pour une partie avec deux joueurs humains, voir le [lanceur à deux et les codes Wi-Fi](reseau.md). Le lanceur décrit ci-dessous reste dédié au test individuel.

Le lanceur est facultatif. Il envoie au téléphone la version autonome du jeu sur le Wi-Fi, à la demande. Chaque appareil dispute ensuite sa propre partie face à l’IA.

## Première utilisation

1. Connecte le Mac et le téléphone au même réseau Wi-Fi privé et de confiance.
2. Dans le dossier du projet, double-clique sur **Jouer-sur-telephone.command**. Terminal affiche un code QR et une adresse locale temporaire. Tu peux agrandir la fenêtre pour voir le code en entier.
3. Scanne le code avec l’appareil photo du téléphone. Ouvre le lien dans Safari ou Chrome, garde la fenêtre du Mac ouverte et attends la fin du chargement. En cas de problème de lecture du QR, recopie l’adresse exacte, avec le port et les lettres majuscules du chemin.
4. Tourne le téléphone en paysage. Dans Commandes, choisis le pouce qui dirigera le stick et la taille des boutons. Le jeu propose Percée et Lob dès que les Verts ont la balle. Les boutons deviennent translucides lorsque l’action passe derrière eux. Si le navigateur restreint la manette ou le plein écran sur une adresse HTTP, les commandes tactiles restent la méthode de référence.
5. Une fois la page chargée, **Ctrl + C** dans Terminal coupe le partage. La page déjà ouverte reste jouable tant qu’elle reste chargée. Relance le fichier de commande et scanne le nouveau code pour recharger plus tard.

Le lien expire au bout de 15 minutes. Une autre personne sur le même sous-réseau qui possède ce lien peut aussi récupérer une copie pendant ce délai. Garde le QR privé. Le transfert utilise HTTP en clair. Évite les réseaux publics ou partagés avec des inconnus. Le lanceur ne modifie aucune règle du pare-feu ou du routeur.

## Si quelque chose bloque

| Symptôme | À vérifier |
| --- | --- |
| La fenêtre indique que la page est absente ou invalide | Depuis la racine du projet, lancer `npm run portable` pour reconstruire `portable/Petit-Goal.html`. Le lanceur utilise un instantané du fichier au démarrage. Relancer le partage après une reconstruction. |
| Une dépendance manque | Sur une copie neuve, installer les dépendances avec `npm ci`. Sur le Mac du projet, la version prévue de Node est 22.22.2. |
| macOS demande une autorisation réseau | Vérifier que l’application concernée est bien le Node local du projet et que le réseau est privé. Le lanceur ne change pas les réglages de sécurité. |
| Wi-Fi non détecté | Vérifier le Wi-Fi du Mac et l’attribution d’une adresse IPv4 privée. Une connexion Ethernet seule, un tunnel VPN ou une adresse IPv6 seule ne sont pas utilisables par ce lanceur. |
| Le QR s’ouvre mais le téléphone ne se connecte pas | Vérifier que les deux appareils sont sur le même Wi-Fi et le même sous-réseau. Un Wi-Fi invité peut isoler ses clients. Éviter la liaison de données mobiles pour ce test. Relancer le partage si le Mac s’est mis en veille. |
| La page s’affiche puis le lien cesse de répondre | Le lien précédent peut avoir expiré, le Mac peut avoir changé d’adresse ou la fenêtre peut avoir été fermée. Relancer la commande pour un lien neuf. |

## Fonctionnement et vérifications du 18 décembre 2026

- [Jouer-sur-telephone.command](../Jouer-sur-telephone.command) se place dans son propre dossier et cherche Node dans NVM, puis dans les emplacements système habituels. Il ne télécharge rien et ne lance aucun processus en arrière-plan.
- [scripts/phone.mjs](../scripts/phone.mjs) identifie la vraie carte Wi-Fi avec l’inventaire macOS et vérifie son IPv4 dans les adresses privées définies par la [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918#section-3). La carte peut porter un autre nom que `en0`.
- Le [serveur Node](https://nodejs.org/docs/latest-v22.x/api/net.html#serverlistenoptions-callback) écoute uniquement cette adresse, sur un port attribué par le système. La bibliothèque `qrcode` produit le QR dans Terminal, sans service tiers. Le chemin utilise 18 octets aléatoires renouvelés à chaque lancement.
- Les seules requêtes admises sont GET et HEAD vers le chemin exact, avec l’hôte et le port annoncés, depuis une IPv4 privée du même sous-réseau. Le serveur lit la page autonome une fois, avant l’ouverture du port. Aucune requête n’accède aux autres fichiers, au dossier source ou aux documents du Mac.
- Le serveur ferme les connexions à l’expiration du délai ou au signal d’arrêt. Il vérifie toutes les cinq secondes si l’interface a perdu ou changé d’adresse ou de préfixe. Il n’identifie pas le nom du réseau. Avant de changer de réseau, arrête le partage manuellement.
- Le lanceur ne démarre pas lors du chargement du jeu, des tests, de la compilation ou d’un import du module. L’exécution directe de la commande macOS est le seul geste nécessaire.
- La syntaxe Zsh et Node, le caractère exécutable du lanceur, les marqueurs de la page autonome, la présence réelle de la carte Wi-Fi et d’une IPv4 privée ont été vérifiés. Les cinq tests de [tests/phone.test.mjs](../tests/phone.test.mjs) simulent les requêtes, les refus et les interfaces, et génèrent un QR d’essai. Les exécuter avec `node --test tests/phone.test.mjs`.
- Aucun port LAN n’a été ouvert pendant cette préparation. La lecture du QR par un téléphone réel et le transfert via le routeur du lieu restent à vérifier lors du premier lancement volontaire.
