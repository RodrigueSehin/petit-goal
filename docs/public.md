# Les gens du quartier

## Les tribunes

La touche opposée à la caméra laisse un passage aux ramasseurs. Les 36 places sont à 2,29–2,60 m de la ligne. Chaque moitié du gradin soutient le club de son côté. Une graine dérivée du lieu règle la carnation, les cheveux, les étoffes, les tailles et les phases de mouvement. Les tons des clubs viennent de `matchShirts()`. Les coupes et accessoires varient selon le climat, avec des pagnes à losanges à Douala, des tenues légères à Kribi, des vestes, parapluies et écharpes à Londres.

Les six carrures ont chacune deux profils. Les silhouettes complètes comportent un cou, des iris et reflets en volume, des mèches, un col et des ourlets retournés, des doigts et des lacets. Un accès au téléphone, un encas, un échange avec le voisin ou une pause sur un tabouret ponctuent le transfert de poids. Les mains et les genoux suivent des cibles articulées. Les deux semelles sont posées sur le plan du sol au repos.

La caméra définitive sélectionne les maillages dans `prerender`. Les profils partagent leurs sommets par instanciation. Une texture de 68 texels de large transporte 16 transformations, les pigments et les paramètres du visage de chaque personne. On passe des volumes détaillés à une géométrie simplifiée entre 172 et 136 pixels de hauteur, puis à des cartes articulées entre 46 et 32 pixels. Un tramage complémentaire réalise le fondu. La construction d'un niveau a lieu à sa première apparition. La destruction du lieu libère les tampons.

## Actions et ramasseurs

Les indices 0 à 11 de `crowd` désignent les douze profils à photographier. Les coordonnées suivent le haut de la tête, `fanSeats` donne l'origine au sol et l'orientation en radians. `focusFan(i)` isole le modèle pour une comparaison à côté d'un joueur. `focusFan()` rétablit la foule.

Les réactions distinguent occasion, but pour ou contre, arrêt, tir raté et spéciale. Elles démarrent avec un retard individuel. Les ramasseurs utilisent leurs coordonnées, orientation, foulée, flexion et extension transmises par la simulation. Le centre des deux mains est à 36 cm devant le corps. Sa hauteur passe de 18 cm à 1,24 m, ou de 82 cm à 1,24 m pour la balle de rechange. En jeu, la vue masque l'enfant qui passerait devant une action. Les menus et la galerie n'activent aucun ramasseur.

## Autres figurants du décor

Le constructeur d'un lieu peut inscrire ses passants, vendeurs, enfants sur un muret et conducteurs avec `localPerson(root, { role, x, y, z, yaw })` de `src/extras.ts`. Le rôle vaut `passer`, `vendor`, `wall`, `rider` ou `driver`. Pour les trois derniers, y désigne la hauteur d'assise. Le véhicule ou le passant met à jour l'objet renvoyé avant le calcul des poses. Les coordonnées sont en mètres, le cap en radians autour de Y, zéro vers +Z.

## Contrôles reproductibles

Lancer `node --experimental-strip-types --test tests/public.test.mjs` sous Node 22.22.2. Les onze lieux et les deux formats donnent 36 combinaisons visibles par lieu et aucun voisin du même modèle dans les trois places suivantes. Sur 60 secondes au repos, le test vérifie le mouvement de tête et 5 à 15 clignements par minute. À 60 Hz, le premier mouvement de réaction intervient entre 0,217 et 0,583 seconde pour les six événements vérifiés.

Le test chronomètre 720 mises à jour après 120 images de chauffe avec le périphérique nul de PlayCanvas. Il inclut le calcul des poses, des lots et des niveaux de détail. Le seuil de 2 ms y concerne le CPU local. Cette mesure exclut le rendu GPU et la première construction des maillages. Le coût complet de la foule et la cadence sur Android nécessitent une mesure sur appareil.
