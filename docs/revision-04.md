# Petit Goal 0.4 · Les gestes du quartier

**18 décembre 2026 · Développé par [LN](https://lndev.me/).** Le bouton **Jouer** lance La Santé à Biyem-Assi. On joue trois minutes à trois contre trois, avec désormais trois joueurs de champ et un gardien dans chaque équipe. Les Verts attaquent vers la droite. Pour retrouver les petites cages sans gardien, utiliser les flèches du menu et choisir Petit Goal ou Mini Goal. Le son reste coupé à chaque ouverture.

## Essayer les nouveautés en deux minutes

1. Dans **Équipes**, touche LN ou un autre portrait, puis **Voir le geste**. Le ralenti montre le départ et le résultat. Tu peux aussi regarder les gestes des Rouges. L’aperçu revient à la fiche après le contact. **Fermer** interrompt la lecture.
2. Lance **La Santé**. Quand la jauge est prête, garde **Tir** enfoncé pendant 0,58 s. Sur clavier, utilise K ou Espace. Sur DualSense, maintiens Rond. Sur Xbox, maintiens B. La recharge dure 12 s de jeu pour le camp. Un appui court reste disponible.
3. Après un arrêt, oriente le stick vers un partenaire. Le chevron menthe se déplace et le message confirme son nom. Joue la passe, dégage d’un appui court sur Tir ou maintiens la commande pour lancer la spéciale du gardien.
4. Pour examiner les mouvements sur le Mac, utilise le serveur de développement et ajoute `?atelier=1` à son adresse. **Course** suit LN au ralenti. **Arrêt** fige le geste. Choisis **Glisse**, **Poing levé**, **Avion** ou **Pas croisés** puis **Lire** pour revoir une séquence en boucle. **Mini** montre la petite cage de biais. Pour jouer une séance de tirs au but, utilise `?penos=1` puis **Jouer**. Ces raccourcis sont réservés au développement local.

## Six gestes à reconnaître

| Personnage | Spéciale | Effet sur le ballon | Repère |
| --- | --- | --- | --- |
| LN | Tonnerre | Frappe puissante avec un effet latéral | Éclairs dorés |
| Aïcha | Banane | Enroulé prononcé pour contourner un adversaire | Deux rubans menthe |
| Yvan | Flèche | Passe tendue dans la course du partenaire | Chevrons bleus |
| Loïc | Canon | Tir direct, rapide et tendu | Ondes orange |
| Mélissa | Feuille morte | La frappe s’élève puis plonge | Pétales roses |
| Brice | Cloche | Ballon aérien au-delà de la première ligne | Anneaux violets |

Ces gestes changent la vitesse, la courbure, la hauteur du ballon ou le point de réception. Ils peuvent être arrêtés ou interceptés. Les Verts et les Rouges ont des recharges indépendantes. Yvan et Brice conservent leur spécialité de passe dans les modes où ils sont joueurs de champ. Les penalties se tirent sans spéciale. Les [paramètres du moteur](simulation.md) et les [commandes](commandes.md) détaillent ces choix.

## Visages, mouvement et ambiance

- **Un seul rendu animé.** Les six modèles ont été repris dans Blender à partir des silhouettes et des portraits propres à Petit Goal. Les coiffures ont des masses distinctes, les visages ont des expressions et les teintes sont séparées en aplats avec des contours. Les maillots et les shorts forment des volumes distincts. La galerie, le terrain et les célébrations reprennent les mêmes modèles. Les [planches de contrôle](personnages.md) et le [rendu du navigateur](../src/ink.ts) ont des éclairages différents. Le jeu reste en volume pour animer les gestes et déplacer librement la caméra.
- **Course.** La lecture image par image du passage entre 14,25 s et 15,12 s de la vidéo a guidé le retour du talon vers la cuisse, le passage du genou devant et le balancier opposé des bras. La [foulée](appuis.md) se règle sur la vitesse, le virage et la possession. La frappe s’ajoute à la course sur la jambe qui tire. Les phalanges restent solidaires de la main et le contact exact entre le pied et le ballon reste approximatif en conduite.
- **Après un but.** Après 0,69 s sur le filet, la caméra rejoint le buteur et ses deux partenaires. Un tirage indépendant du match sélectionne une des [quatre célébrations](celebrations.md). Deux buts consécutifs utilisent toujours des gestes différents, même si l’autre équipe marque.
- **Accueil.** Le premier personnage s’appelle LN. Les deux trios encadrent le ballon animé au chargement. Le drapeau est un tracé vectoriel au rapport 3 sur 2, avec trois bandes verticales égales verte, rouge et jaune et une étoile jaune à cinq branches au centre de la bande rouge. L’ancienne couverture reste dans les archives artistiques, hors du site et du jeu autonome.

## Espace de jeu, gardiens et arbitrage

Les quatre modes partagent un terrain de 36 × 20 m, contre 28 × 16 m auparavant. Cette décision conserve les mêmes repères de déplacement en changeant de règle. Les tracés, les accès, la végétation, les abords du quartier et les points de parole ont été recalés. Les grandes cages mesurent 4,80 × 1,90 m. Les [petites cages](filet.md) reprennent le cadre tubulaire blanc, la base au sol et les flancs triangulaires de la photo. Leur largeur est de 2,50 m dans Petit Goal et de 1,65 m dans Mini Goal.

Après une prise, la caméra s’ouvre sur le gardien et la cible. Le moteur garde la dernière visée même si le stick et le bouton reviennent ensemble au repos. La fenêtre est de trois secondes après une prise et de quatre secondes sur une sortie de but. Les partenaires proposent des sorties et le moteur estime la trajectoire vers la position future. Une relance automatique est possible si le délai expire.

Le ballon est à 7 m de la ligne au penalty. Le tireur recule encore de 2,04 m au repos et se décale sur la droite. La caméra regarde vers le but depuis 24 m en retrait, à 5,98 m de hauteur. La surface de faute mesure séparément 5 × 9 m. Un penalty isolé reste possible pour un tacle grave dans la surface. Seuls les modes chronométrés à égalité lancent une séance.

## Livraison et suite

Le [journal](journal.md) rassemble les décisions. La [recette](recette.md) rassemble les essais, l’empreinte du fichier autonome et les limites des simulations. Les prochains essais concernent la précision au stick, la sensation de vitesse, l’équilibre des trois niveaux et la fluidité en conditions réelles. Le lancement Wi-Fi reste à la demande. Aucun crédit vocal supplémentaire n’a été utilisé pour cette révision.
