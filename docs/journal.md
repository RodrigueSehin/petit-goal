# Journal du projet

## 19 décembre 2026 · Fluidité en duel et commandes

Après l’export du film, trois changements du jeu ont été vérifiés séparément.

- En duel, l’invité suit l’horloge de l’hôte et ajuste le délai de lecture. Les [mesures en réseau simulé](reseau.md#mesurer-les-à-coups) comparent les déplacements à délai fixe, avec pertes et avec des arrivées dans le désordre. Le ralentissement des attaques collectives conserve son rythme.
- En qualité Auto sur écran tactile, deux séries consécutives de 90 images avec plus de 40 % d’intervalles supérieurs à 20 ms peuvent réduire la résolution 3D de 15 % par axe, dans la limite de la résolution CSS. Les commandes et le texte gardent leur netteté. Sur une fenêtre simulée de 844 × 390, la scène passe de 1 198 × 553 à 1 018 × 470, soit environ 28 % de pixels en moins. La qualité revient après douze séries stables, dans la limite de deux remontées. Le menu et les réglages manuels conservent leur résolution. Le gain en images par seconde reste à mesurer sur téléphone.
- Le [joueur 2](../tests/commandes-physique.test.mjs) garde la direction d’une passe ou d’une frappe validée entre deux pas physiques, notamment à 144 Hz. Un tir chargé peut encore être réorienté. Les deux joueurs peuvent quitter le pressing avec un nouveau geste d’au moins 65 % vers l’arrière, à plus de 120° du ballon. Un stick déjà maintenu et les petits mouvements laissent le pressing agir. Un tacle lancé va à son terme. Les vitesses et la portée des tacles restent inchangées.

## 19 décembre 2026 · Le film en jeu

[Petit Goal en 68 secondes](../brand/video/gameplay/petit-goal-trailer-1440p.mp4) suit le ballon du premier appui de LN à la remise de la coupe. Huit plans gardent la caméra de jeu. La seconde avant le but décisif laisse entendre la frappe et la tribune. Les [notes du tournage](../brand/video/gameplay/notes.md) réunissent les prises retenues, le mixage, les mesures et la reproduction d’une parade qui renvoie le ballon trop haut à Naples.

Les deux exports à 60 i/s ont passé le contrôle vidéo et la [relecture](../brand/video/gameplay/relecture.md). Le master 4K reste sur le Mac. Les outils de tournage restent hors de la compilation du site. L’inventaire des anciens films dans `tests/tournage.test.mjs` attend une liste fermée de médias. L’[adaptation de cet inventaire](../scripts/tournage/inventaire.patch) est fournie séparément, le fichier de test étant en lecture seule pour le tournage.

## 19 décembre 2026 · Face-à-face et échauffement en ligne

Sur [l’accueil](../src/ui/duoHome.ts), **Deux joueurs** prend place à côté de **Jouer**. **Entraînement** rejoint la barre du haut. Les deux maillots or et cyan reprennent les repères des joueurs. La [fenêtre de duel](../src/duo.ts) ouvre **Même Wi-Fi** sur tous les appareils, puis propose **En ligne** et **Sur cet appareil**. En paysage sur téléphone, les onglets passent à gauche pour garder les boutons visibles. Le choix « Ensemble » a été retiré. Les invitations, la file et le protocole refusent désormais une partie coopérative.

**Trouver un adversaire** lance un [échauffement](../src/match.ts) avec les coéquipiers de son club. Le joueur peut dribbler, passer et tirer en attendant. Les adversaires sont inactifs et invisibles, les buts restent ouverts et le ballon revient au centre après une sortie ou un but. Les filets réagissent pendant 0,65 s. Cet échauffement local ne transmet ni score ni temps de jeu au match. Quand les deux joueurs se rejoignent, chacun choisit son club et la partie commence à 0–0.

La [barre de recherche](../src/ui/warmupBar.ts) donne accès au retour et au match contre l’IA. En cas d’erreur, R ou un clic du stick gauche relance la recherche sur place. Les [commandes détaillées](reseau.md) figurent dans les guides français et anglais. La [file](../src/online.ts) libère le ticket même si la réponse arrive après l’annulation. Le choix « Terrain surprise » reste disponible après un retour. Le [relais](../src/relayLink.ts) envoie le message de départ avant de fermer la connexion.

Le README cite [Bicycle Kicks](https://bicycle-kicks-e179jl.uat.rive.to/) comme source d’inspiration. Les quatre captures du guide Wi-Fi ont été renouvelées.

Vérification locale avec Node 22.22.2 et Chromium. Les 695 tests du jeu et les 5 du relais passent. Le [parcours à deux navigateurs](../tests/deux-joueurs.test.mjs) couvre les invitations Wi-Fi, le clavier, le tactile et une DualSense simulée, une panne, une nouvelle recherche et le passage en match. Les [essais d’échauffement](../tests/online-warmup.test.mjs) couvrent les deux règles. Le fichier autonome a été compilé et testé en 1280 × 800, 844 × 390 et 390 × 844. Vite signale toujours la taille du fichier JavaScript principal. Restent à vérifier le relais public entre deux réseaux et les commandes sur matériel physique.

## 19 décembre 2026 · Passes et accueil de Petit Goal

Sur l’accueil, [la fiche Petit Goal](../src/shootout/modes.ts) indique « 3 buts ou 3 min. Nul possible. » ou « 3 goals or 3 min. Draws stand. ». Elle tient sur une ligne dans les deux langues. Les règles et la taille des buts restent les mêmes.

Dans [le moteur du match](../src/match.ts), la vitesse initiale des passes au sol et en profondeur commandées en jeu augmente progressivement entre 5,5 et 8 m, jusqu’à +18 %. Les deux joueurs profitent du même réglage en versus. À courte distance, le rythme reste celui du une-deux. Les lobs, les relances du gardien et les passes automatiques de l’IA conservent leur réglage. Le calcul de la position du receveur tient compte du temps de trajet réduit.

Le [test de réception](../tests/match.test.mjs) suit le ballon par pas de 1/120 s, du départ à la prise de balle par le coéquipier, en couloir libre chez LN. À 10 m, le trajet passe de 0,88 à 0,72 s. À 15 m, il passe de 1,12 à 0,90 s. Sur une passe de 5 m, il reste à 0,44 s.

Les nouvelles séquences de jeu ont révélé des allocations mémoire à la première esquive et sur la Feuille morte. Le moteur prépare les minuteries dès la création des joueurs et réserve la chute du ballon à ce tir. Pendant le chargement, [les spéciales](../src/vfx/familles/speciales.ts) préparent aussi une image de chaque sillage hors écran avec deux tampons réutilisés. Les seuils des tests de performance restent inchangés.

## 19 décembre 2026 · Commandes en direct, Chez LN et tournage

1. **Commandes → Réglages → Commandes en direct** affiche les entrées du joueur à l’écran. L’option est désactivée par défaut et son état est conservé dans `pg.showInputs`. Le [dessin des manettes](../src/ui/controllerArt.ts) et le [clavier](../src/ui/liveInputs.ts) suivent les commandes du jeu, y compris les appuis simultanés et les deux sticks. La lecture du même port évite de confondre un geste physique avec le résultat d’un combo. Le jeu laisse l’enregistrement vidéo à l’utilisateur. Les guides [français](guide/README.md) et [anglais](guide/README.en.md) expliquent le réglage.
2. Le clic du stick gauche ne change plus l’heure en pleine course. Pour [changer la lumière](eclairage.md), utilise le clic du pavé tactile de la DualSense ou le bouton Affichage de la Xbox si le navigateur le permet. **N** et le bouton à l’écran restent disponibles. Le clic du stick droit sélectionne le gardien.
3. [Chez LN](stades/chezln.md) devient le stade par défaut. Les choix enregistrés restent prioritaires. Un tirage indépendant à chaque chargement donne autant de chances à Chez Mado qu’à Chez LN sur l’accueil. Le décor reste stable en revenant du menu de pause. L’entraînement garde la cour de Mado et la coupe garde son tirage.
4. La terrasse accueille deux vendeurs, des arbres et une promenade pour le vélo et le chien fauve. Un autre chien passe dans la rue. Le marquage central LN suit le ton du gazon. Les enseignes Travora, Travora Books, Tchope et Shadcn Pages partagent une texture locale. La plus petite reste à l’écart, vers la gauche. Le [script des enseignes](../scripts/terrace-signs.mjs) permet de reconstruire la texture depuis les fichiers de `art/chez-ln`.
5. Le [script de tournage](../scripts/filme-effets.mjs) tentait de réinitialiser `facePainted` après sa suppression du jeu. Le [test de régression](../tests/filme-effets.test.mjs) lance le vrai script, ouvre une rencontre et vérifie une capture 960 × 540 au moment d’un but.

Les 675 tests de `npm test` sont passés. Les essais Chromium utilisent des entrées simulées pour vérifier la DualSense, la Xbox, les touches rapides, le changement de périphérique et la déconnexion. La latence et le mappage des manettes physiques restent à vérifier sur appareil. La version produite par `npm run portable` a passé `node scripts/controle-portable.mjs` hors connexion en 1280 × 800, 844 × 390 et 390 × 844. Vite signale encore la taille du fichier JavaScript principal.

## 19 décembre 2026 · Guide en anglais

Le [README](../README.md) présente le foot de quartier à travers le Cameroun et donne accès au [guide anglais](guide/README.en.md) et au [guide français](guide/README.md). L’adresse du guide français reste inchangée. Les deux versions précisent le une-deux sur chaque support, le changement d’heure à la manette, la spéciale de Zeca et la règle de mort subite en coupe. Les deux guides partagent les mêmes annexes techniques en français.

## 19 décembre 2026 · Terrains, météo et gestes de victoire

1. Le [README anglais](../README.md) présente le jeu et son lancement. Le [guide complet en français](guide/README.md) reste disponible. La [licence](../LICENSE) et sa copie distribuée passent en anglais. La [version française d’origine](guide/LICENSE.fr.txt) reste archivée avec le guide.
2. Au premier lancement du match ou de l’entraînement, le [son](sons.md) démarre après l’interaction du joueur. Les effets sont à 80 %, le public à 40 % et la musique à 0 %. Le navigateur conserve le choix de couper le son et les volumes personnalisés.
3. Chez Mado retrouve son enseigne et garde la cour d’accueil. [Chez LN](stades/chezln.md) devient un onzième terrain distinct à Yaoundé, avec terrasse et atelier vitré. Le tirage Surprise et celui des sept terrains distincts d’une coupe l’incluent. Le stade réutilise les quinze répliques de Yaoundé, sans dépense de crédits. Pour le jeu en Wi-Fi, les deux joueurs doivent recharger la page pour utiliser le protocole 7.
4. Au Camp TSF, [les quatre flaques](stades.md) opposent une résistance progressive aux deux équipes, jusqu’à environ 6 % en course et 10,5 % au sprint. Les appuis, les glissades et le ballon déclenchent des rides, des éclaboussures et des sons au contact de l’eau. Un ballon en vol passe librement.
5. [La météo et l’éclairage](eclairage.md) suivent deux réglages indépendants. Le joueur peut garder l’après-midi et enchaîner les trois lumières avec N ou le clic du stick gauche. Le terrain, les silhouettes et le ballon ressortent mieux de nuit. Le réglage de coupe reste propre au match. La pluie permanente de Londres laisse place au même tirage que sur les autres terrains.
6. Une averse légère est possible dans 35 % des matchs. Elle commence entre 60 et 100 secondes dans quatre cas sur cinq, entre 10 et 36 secondes sinon. Les 15 à 29 secondes de jeu incluent les deux fondus. Les appareils en réseau partagent le tirage. Les exercices, les penalties et les célébrations restent dégagés.
7. Pour [les victoires](fin-match.md), les poignets suivent les épaules et les manches conservent le contact avec le bras. Les joueurs s’écartent et lèvent les bras en décalé autour du capitaine. Le squelette et les gestes en jeu sont conservés.
8. Contrôles dans Chromium sur la version autonome, au clavier, avec une manette simulée et aux formats téléphone en portrait et paysage. Vérification du son par mesure du signal audio. Contrôle visuel à Chez LN sous les trois lumières et sur une finale simulée à Douala, remportée 7 à 1 par les Sans-Frein de New Bell.

## 19 décembre 2026 · Jongles et bilan de match

1. La révision part de `main` au commit `1ebaf3b`. Les GLB, le squelette à 66 os, la couche corps, la course et les contacts de semelle du jeu sont conservés.
2. Dans la cour, les rotations imposées à la cuisse et au tibia après le calcul de l'appui pouvaient inverser le genou. Sur un passage à 24 images par seconde, la cheville se déplaçait de 18 cm entre deux images près du sol. [La pose de l’accueil](../src/courtyard.ts) donne désormais à la jambe une cible de cheville et une direction de flexion. La chaussure revient au-dessus de son point d'appui avant de descendre. Les consignes de la cour sont retirées après le calcul de chaque pose.
3. [Les échanges](../src/rally.ts) répartissent aléatoirement jongles du pied, têtes, épaules et tours du monde. Les trois joueurs prennent part à chaque série de trois prises de balle. Un tour du monde se termine sur le même pied. Les passes vers le fond de la cour prennent un léger effet pour contourner les visages. L’horloge du menu ne consomme plus le temps passé dans la galerie.
4. Le [test de la cour](../tests/courtyard.test.mjs) charge le modèle distribué et vérifie les semelles et les genoux à 24, 30 et 60 images par seconde. Il contrôle aussi le contact du ballon sur 80 touches, le tour complet de la chaussure et la distance du ballon aux visages et aux tibias. Il remplace le contrôle de l’ancienne boucle de neuf touches, qui ne passait pas par la couche corps.
5. Le [bilan de match](fin-match.md) affiche le groupe vainqueur dans le stade de la rencontre. Contrôles dans Chromium avec la fiche temporairement masquée, puis avec le tableau complet. [Les tests de pose](../tests/resultPose.test.mjs) vérifient la continuité des gestes et [le test de la coupe](../tests/cup-browser.test.mjs) suit les joueurs présents derrière le tableau.

## 19 décembre 2026 · Personnages (prompt 6)

1. LN trouvait que les changements du prompt 3 ne se voyaient pas assez : épaules carrées et figées, bras et coudes raides, tête qui ne semble pas reliée au cou, visages figés, yeux posés sur le visage, maillot qui paraît peint, cheveux « pas ouf », pieds à poser partout. Il garde les personnages actuels comme base. La [fiche de la révision](revision-personnages.md) donne l'état des onze étapes, les mesures et ce qui reste.
2. Point de départ `c0f33eb` (0.9.0), 412 tests. Captures « avant » faites avant tout changement. Trois lectures parallèles ([recherche](recherche-personnages.md)), puis [les choix](decisions.md#personnages-prompt-6).
3. Squelette de 50 à 66 os : `Pelvis`, clavicules sous `Chest`, chaîne `Body` → `Spine` → `Chest` → `Neck` → `Head`, un os de torsion au bras et deux à l'avant-bras, os de tissu du haut du maillot. Une couche « corps » (`src/corps/`) s'applique après toutes les poses de jeu, depuis un seul appel dans `scene.ts`, sans changer la façon dont le code partagé écrit les poses. Parité avec l'ancien squelette : 0,021 mm au plus sur 43 120 poses. Pente des épaules du maillot passée de 8,1° à environ 20°. 426 tests.
4. Cinq chantiers en parallèle, au moins trois passes chacun, jugées sur leurs propres films : corps (contre-rotation, clavicules, coudes, freinage, demi-tour sur pied d'appui, forme corrective du coude), [tenues](tenues.md#maillot-porté-prompt-6-chantier--tenues-) (coupe, ouvertures, ombres de contact, os de tissu, 16 particules de l'ourlet, plis dessinés), visage (yeux dans l'orbite, cou élargi), [cheveux](visages-cheveux.md#cheveux) (douze familles reconstruites, chaînes simulées, cartes de mèches, voile du dégradé), [gardien](gardien.md#le-corps-du-gardien-prompt-6) (garde, envol, réception sur le flanc, relevé, relance armée).
5. Intégration sur `main` sans commit de fusion. Neuf comportements cassaient une fois les chantiers réunis (torsion du bras et manche, report de poids et maillot, ourlet et short, manche longue du gardien, épaules du gardien, col et cou, mesure des cheveux, ordre du rendu, niveau léger) ; tous corrigés et mesurés dans [decisions.md](decisions.md#ce-qui-cassait-une-fois-ensemble). Le modèle dépassait d'environ 21 ko le plafond de 4,9 Mo des trois modèles : les normales sont arrondies au pas de 1/512, même précision. 474 tests.
6. Deux relectures indépendantes, renvoyées en correction ([relecture](relecture.md#personnages-prompt-6)). Le premier tour voyait les mêmes animations qu'avant à 960 × 540, des coiffures et des couleurs de cheveux changées et un sourire figé. Corrections : amplitudes du corps relevées, demi-tour planté sur un pied, six bouches sculptées et choisies selon l'action (la bouche de repos était un sourire ouvert chez six visages sur huit), coupes et teintes d'origine rendues, dégradé du taper refait, élan de l'ourlet au freinage, garde basse et envol du gardien, gants hors du visage. Le banc reçoit des prises d'appuis en caméra fixe, des films à la distance de match et des films de cheveux en course. Une sonde de quatre matchs simulés compte les traversées par geste : 53 poses sur 3 500.
7. Aucun appel de synthèse vocale ni service payant. Aucun code, modèle, animation ou image tiers dans le jeu.
8. Limites : rien n'est mesuré sur le Mac de LN (budget de 0,5 ms non démontré) ni sur un téléphone Android (60 images/s non démontrées) ; tout est rendu en logiciel, sans processeur graphique. À la distance de match, l'avant et l'après se distinguent encore surtout par les coiffures, le col et la pente des épaules.
9. Fusion avec `main` (`27a25a5`, 78 commits : effets, bandes-annonces, anglais, entraînement, réglages, coupe, trophée et célébration d'équipe) par un commit de fusion. Trois conflits, tous dans la documentation ; [les points de contact](decisions.md#fusion-avec-main) ont été listés avant de fusionner. Un seul cassait : la remise de la coupe posait ses quatre personnages hors de la couche corps et appelait une fonction de nuque supprimée. Elle passe maintenant par la couche (mains tenues sur le socle, poitrine qui sort à mesure que les bras se lèvent). Les règles `three` et `sunday`, supprimées par `main`, sont remplacées dans les tests des personnages. Vu sur films et sur la photo souvenir du vrai jeu : bras attachés, tête au bout du cou, mains sur le socle, pieds au sol. Effets masqués, sept prises refaites sont identiques à l'octet près à la série « après ». Trois tests ajoutés pour la cérémonie. 633 tests sur 636 à la dernière exécution sur le poste de travail ; les trois autres sont des tests de navigateur qui dépassent leurs délais en rendu logiciel, sur `main` seul aussi. Build et fichier autonome (15,64 Mo) réussis. L'état final est dans la [fiche](revision-personnages.md).

## 19 décembre 2026 · Coupe des Quartiers

- Départ sur `46465db` avec les préparatifs Neon et relay conservés. [La coupe](coupe.md) est un parcours solo distinct des deux règles de match. Première édition à huit clubs. Le joueur choisit son équipe parmi onze, puis sept autres sont tirées au sort. Pas de barrages.
- [Le tournoi](../src/cup/competition.ts) associe sept stades tirés sans remise aux sept rencontres. Chaque stade peut accueillir n’importe quel tour. Les résultats des autres matchs sont simulés avec des occasions qui varient selon le sol et les spéciales. En cas d’élimination, le jeu termine la compétition et affiche le vainqueur. La sauvegarde locale conserve le tirage, les scores et le palmarès entre les matchs.
- La Santé fournit les matchs de trois minutes avec gardiens. La mort subite de la coupe continue au-delà de dix paires si nécessaire. Le match rapide conserve sa limite. La lumière passe par le crépuscule en demie, avec un public de plus en plus nombreux. Le changement de lumière pendant un match de coupe reste temporaire.
- [Écran bilingue](../src/cup/desk.ts), navigation au clavier, au doigt et à la manette. La coupe dispose de sa difficulté et laisse intact le choix des équipes, du terrain et de la règle de match rapide.
- [Modélisation Blender](../art/cup/trophy.py) d’un ballon doré, de poignées en forme de cages, de rubans vert, rouge et jaune, d’une étoile et d’un socle gravé. [La remise en 3D](../src/cup/ceremony.ts) réunit les quatre personnages, cale les mains du capitaine sur la coupe et anime les rubans. La photo se télécharge en PNG. Utilisation des sons du jeu et de nouvelles bulles, sans crédits de synthèse vocale.
- Tests du moteur et du stockage, parcours jusqu’au titre dans Chromium avec scores accélérés, contrôle d’une élimination, d’un abandon, d’une reprise et de la sélection des terrains dans la version autonome. Manettes et écrans mobiles simulés.
- Compilation et version autonome via `npm run portable`. Les 564 tests de `npm test` ont réussi avec Chromium, ainsi que `node scripts/controle-portable.mjs` en 1280 × 800, 844 × 390 et 390 × 844.

## 19 décembre 2026 · Le joueur donne le départ

- L’ancienne démo des [combos](../src/training.ts) lançait une passe après trois secondes. Une simple direction pouvait aussi démarrer un essai et entraîner « Trop tard ». Désormais, on peut lire et viser aussi longtemps que nécessaire. Le premier geste sur le ballon lance l’essai. Le délai de la remise commence avec la passe.
- **Démo** se lance et s’arrête à la demande avec H, L2, LT ou le bouton à l’écran. Chaque retour à l’exercice conserve la phase de défense et les réussites. [Le script de capture](../scripts/filme-combos.mjs) demande sa démo explicitement.
- [Les commandes](../src/controls.ts) attendent le retour au centre d’un stick déjà incliné à l’entrée d’un exercice de base ou de défense. Le jeu libre conserve son fonctionnement.
- En pause de match et d’entraînement, [Reprendre](../src/signboard.css) gagne de l’espace au-dessus et au-dessous du texte. En portrait, [les outils](../src/matchday.css) passent au-dessus des consignes de combo pour dégager les boutons.
- [Tests des exercices](../tests/combos.test.mjs) sur les 27 variantes avec et sans direction, après une démo, une réussite et un échec. [Tests des commandes](../tests/controls.test.mjs) avec manette simulée. [Contrôle dans Chromium](../tests/language.test.mjs) du bouton de pause et du lancement volontaire de la démo.
- Vérification avec `npm run portable`, les 552 tests de `npm test` et `node scripts/controle-portable.mjs` en 1280 × 800, 844 × 390 et 390 × 844.

## 19 décembre 2026 · Réglages et guide des combos

- À partir de `d21a916`, le panneau gauche de **Commandes** présente le support, les gestes et les enchaînements. Les onglets restent fixes au-dessus d’une zone de lecture indépendante. Le bouton **Combos** rejoint les explications directement. La pause d’un exercice de combo ouvre cette rubrique.
- Dans [Réglages](../src/ui/settings.ts), le panneau droit permet de changer de langue, de gérer le son, les trois volumes, la visée tactile des tirs au but, la qualité et la réduction des effets, la caméra et la lumière du soir. Les réglages du stick et des boutons sont accessibles avec le tactile. En portrait ou sous 580 pixels de largeur, deux onglets en haut préservent l’espace de lecture.
- [Le choix de langue](../src/i18n.ts) est disponible depuis l’accueil et la pause. Français ou English enregistre une préférence locale dans `pg.language`. Auto efface cette préférence et relit la langue principale du navigateur. Le chargeur suit le choix dès la première image. Les écrans déjà créés actualisent leurs libellés sur place. Cette opération conserve la partie, les volumes et la sélection des équipes. Les répliques et les voix restent inchangées.
- [Les pictogrammes](../src/glyphs.ts) du match servent aux schémas, au guide, à l’entraînement, aux fiches de pause, aux tirs au but et aux commandes à deux. Le dernier périphérique utilisé peut être le clavier même avec une manette connectée. Les boutons tactiles portent le nom de l’action visible sur l’écran.
- [Les enchaînements](../src/combos.ts) ont deux étapes numérotées. [L’exercice](../src/training.ts) montre ce qui est attendu avant la passe, au départ du ballon, après la commande et au retour. Il identifie une mauvaise passe, un tir au lieu d’une remise ou une demande trop tardive. Le délai de 1,5 s du une-deux est une limite supérieure. Le partenaire peut recevoir le ballon bien avant. Les consignes prennent donc la réception comme repère.
- [Guide des commandes](commandes.md) mis à jour. Les tests couvrent les gestes sur les quatre supports, la bascule entre langues et périphériques et le maintien de la lecture lors du changement d’onglet. Les tests de manette et de téléphone utilisent des entrées simulées dans Chromium.
- Vérification avec `npm run portable`, les 549 tests de `npm test` et `node scripts/controle-portable.mjs` aux formats 1280 × 800, 844 × 390 et 390 × 844. Le fichier autonome est disponible dans `portable/Petit-Goal.html`.

## 19 décembre 2026 · Deux modes, deux langues et un entraînement continu

- Reprise de `main` à `080b190` pour intégrer les effets de la dernière révision. Le palier décisif s’applique au troisième but de Petit Goal et aux égalisations ou prises d’avance d’un but dans les 30 dernières secondes des deux formats.
- Le sélecteur de l’accueil alterne entre La Santé et Petit Goal. **Jouer** démarre le choix affiché. La Santé reste le choix initial, à trois joueurs de champ et un gardien, avec une séance à égalité après 180 secondes. Petit Goal se joue à trois, sans gardien, dans des cages de 1,65 × 0,85 m. Le troisième but ou la fin des 180 secondes met fin au match, y compris sur un nul. Le [guide de simulation](simulation.md) précise la compatibilité des anciens liens. Le protocole 6 protège les deux appareils d’une confusion avec les anciens indices.
- Le chargeur lit la langue principale du navigateur dès l’ouverture. Les variantes de français affichent le français. Les autres langues affichent l’anglais. Les libellés statiques sont dans [localizeMenu.ts](../src/localizeMenu.ts), les libellés interactifs utilisent [i18n.ts](../src/i18n.ts). Les voix, les mots des tribunes et les noms des clubs, des joueurs et des techniques restent en version originale.
- En pause de match, les deux colonnes montrent les effectifs et une seule fiche est détaillée. En entraînement, le panneau propose les [sélecteurs du jeu](../src/ui/choicePanel.ts). Les actions et les sélecteurs restent distincts. Seule la liste ouverte défile. Retour annule le choix en cours.
- Le [parcours](../src/course.ts) enchaîne les six bases avec les joueurs de démonstration, la jauge, les quatre petits combos et une attaque avec le club choisi. Trois [exercices défensifs](../src/defence.ts) suivent, puis le jeu libre. Les onze variantes d’attaque et les onze spéciales des gardiens restent accessibles séparément dans les sélecteurs.
- Contrôles réalisés avec `npm run portable`, `npm test` (539 tests réussis) et `node scripts/controle-portable.mjs`. Vérifications dans Chromium en français du Cameroun, anglais britannique et espagnol du Mexique pour la langue de repli. Essai multijoueur entre deux navigateurs de langues différentes. Essais hors ligne en 1280 × 800, 844 × 390 et 390 × 844, avec saisie tactile et manette simulées. Les commandes restent à confirmer sur un téléphone et une manette physiques.

## 19 décembre 2026 · Effets spéciaux (prompt 7)

Refonte de tous les effets du jeu dans un système commun, [src/vfx](../src/vfx/), sur la branche `effets-prompt-7` fusionnée ensuite dans `main`. La [fiche de la refonte](revision-effets.md) donne les étapes, les mesures et ce qui reste ; l'[audit et la direction](effets.md), la [recherche](recherche-effets.md) et les [décisions](decisions.md#effets-spéciaux-prompt-7) en donnent les raisons. Aucune règle de jeu, valeur de simulation, personnage ni message réseau n'a changé. Aucune voix générée ; aucun fichier d'image ou de son ajouté.

## 19 décembre 2026 · Bande-annonce « Le quartier s’allume »

LN a demandé deux montages de 29 secondes pour présenter Petit Goal. Le [découpage](../brand/video/decoupage.md) suit une frappe de quartier jusqu’au but du soir. Les deux [films](../brand/video/) ont 1 740 images chacun. Le cadrage vertical a ses propres prises et reprend le vrai HUD du téléphone.

- Le [studio](../scripts/tournage.mjs) lit les entrées de [plans.json](../brand/video/plans.json) et filme à pas fixe, sans modification du gameplay. Les écrans du duo Wi-Fi utilisent un registre de salles simulé et local. Aucun essai réseau sur deux téléphones physiques dans ce tournage.
- Le montage Remotion et ses deux compositions sont dans le dossier petit-goal du dépôt de vidéos de lancement. La musique originale et les bruits du jeu sont assemblés avec le [mixeur local](../brand/video/audio/mixage.mjs). Aucun achat, service de génération ou réseau social utilisé.
- La première relecture a conduit à reprendre le cadrage de la volée et les coutures du ballon. La [grille](../brand/video/relecture.md), les [mesures](../brand/video/controle.json) et le [carnet de tournage](../brand/video/notes.md) documentent les reprises et les limites. Les commandes de contrôle sont `npm run build`, `npm test` et `node scripts/verif-video.mjs`.

## 18 décembre 2026 · 0.8.0

La [revue des quinze étapes](revision-08.md) précise les réalisations, les corrections de la relecture, les mesures et ce qui reste à valider sur matériel. Les [décisions](decisions.md) expliquent les changements de règles. Les jalons précédents restent ici pour l'historique.

## 18 décembre 2026 · Du cadrage au premier match

Ce document retrace les décisions et les vérifications de la première livraison. Pour chaque version suivante, ajouter une entrée datée qui précise la demande, les fichiers changés, la raison, les essais, le coût externe éventuel et les limites. Les documents spécialisés conservent les valeurs techniques.

### 1. Cadrage initial

- Le créateur veut une identité camerounaise originale et une 3D stylisée crédible. La première demande concernait uniquement l’étude de faisabilité. Le document de cadrage initial présentait « Le 2-0 » comme titre, une première expérience à quatre humains et une évolution vers le multijoueur.
- La capture de 31 secondes a été observée localement après un délai dépassé du service vidéo. Les repères retenus sont le menu narratif au début, la caméra en déplacement vers 4 à 8 s, la profondeur autour de la touche vers 13 s et la mise en scène des buts dans le dernier tiers. Le lieu, les personnages et les modèles de ce projet sont originaux. Le jeu ne charge aucun extrait de la référence.
- Le document de cadrage antérieur contient des hypothèses de coûts et d’effectifs. Ces montants ne constituent ni des dépenses engagées ni le budget validé de cette version. Les choix ci-dessous remplacent les hypothèses antérieures.

### 2. Décisions confirmées par le créateur

- Titre **Petit Goal**. « 2-0 du dimanche » et « La Santé » deviennent des modes. Les trois règles et les trois niveaux sont accessibles par deux sélecteurs indépendants.
- Première livraison jouable à une personne, 3 contre 3 face à l’ordinateur. Le contrôle suit l’équipe avec changement automatique et manuel. Les partenaires suivent les appels de balle même sans deuxième utilisateur. Le multijoueur par invitation reste une étape ultérieure.
- Quatre garçons et deux filles, une fille dans chaque équipe. Mélanger aussi les voix. Le créateur veut des interventions qui correspondent à la situation. La limite de synthèse acceptée pour la session est de 2 000 crédits.
- Ajouter les manettes PlayStation et Xbox, avec une première vérification physique envisagée sur DualSense.
- La dernière image de direction artistique remplace le choix de tenues de club. Elle appelle des vêtements du quotidien, du volume dans les cheveux et une animation soignée. La silhouette d’origine de la référence ne fait pas partie du jeu.

### 3. Réalisation

| Étape | Travail livré | Pourquoi |
| --- | --- | --- |
| Mise en place | Projet TypeScript, Vite, PlayCanvas 2.25.0, polices locales et verrou npm | Exécution dans le navigateur, aucune dépendance de calcul distante |
| Simulation | [Match](../src/match.ts), terrain réduit, ballon libre après contact, trois niveaux et trois fins de match | Pouvoir tester la logique sans appareil graphique |
| Quartier | [Blender](../art/neighborhood.blend), relief, boutique Chez Mado, taxi, plantations, public mixte, bancs et maisons | Produire une place fictive identifiable et garder le couloir de jeu dégagé |
| Première passe artistique | Six joueurs articulés, d’abord en tenues sportives | Mettre au point la chaîne de création, les proportions et les pivots |
| Révision artistique | [Personnages](../art/players.blend), tee-shirts turquoise et corail, ourlets, shorts, chaussures, accessoires et pivots de cheveux | Remplacer les maillots professionnels et distinguer les équipes par la couleur |
| Contrôle du rendu | Vérifications des ourlets, tempes et postures de course, correction des doublures noires dans la scène de couverture | Éviter les trous de tissu et les visages occultés par les contours |
| Menu | [Duel Blender](../art/duel.blend), panorama du quartier et galerie 3D animée | Montrer les personnages avant de commencer, sans masquer les choix de match |
| Match en image | [Sol, cages, ballon](../src/pitch.ts), ombres de contact, caméra de suivi, plan rapproché et ressorts amortis des coiffures | Faire sentir les appuis, garder la balle lisible et identifier le personnage contrôlé |
| Commandes | Clavier, manettes standard PS5 et Xbox, stick tactile, pause, reprise, revanche, mémorisation des réglages | Jouer seul sur le Mac et préparer l’essai mobile |
| Voix | 4 prises ElevenLabs et 20 découpes, 19 utilisées. Nouvelle prise pour deux mots peu nets | Mixer deux timbres masculins et un féminin avec des interventions courtes. Aucun appel de synthèse pendant les matchs |
| Distribution | Dépôt Git local initialisé, version web et HTML autonome, licence privée, notes et essais | Essai privé reproductible. Aucun dépôt distant ni publication publique |

### 4. Outils, autorisations et coûts

Sur le Mac, la source de travail livrée se trouve dans `~/Desktop/LN/Perso/petit-goal`. Une copie de préparation a servi à fabriquer et contrôler le jeu avant synchronisation dans ce dossier. Le travail de création a été exécuté par Blender 5.3.1 en arrière-plan, avec des scripts Python et des scènes séparées. Le module MCP visible dans la capture n’était pas nécessaire. Aucune extension supplémentaire n’a été installée, aucune scène ouverte par le créateur n’a été modifiée.

Les outils de ce projet sont installés localement par npm. Le terminal proposait selon la session Node 20.15 ou 22.22.2. La version retenue est 22.22.2, enregistrée dans `.nvmrc`. Aucune version globale de Node n’a été remplacée.

La session ElevenLabs existante a servi via le navigateur. Le solde a diminué de **400 crédits sur 2 000 autorisés**. Les fichiers bruts sont restés dans Téléchargements. Les fichiers du jeu sont les montages courts. Aucun abonnement acheté ni clé d’API enregistrée. Aucun serveur distant payant n’a été créé.

### 5. Ce qui reste à faire

Consulter les [résultats de recette](recette.md) et la [feuille de route](feuille-de-route.md). En particulier, la réactivité matérielle de la DualSense, le confort mobile et l’équilibrage avec de vraies personnes ne sont pas encore validés. Ne pas confondre la page de jeu servie localement avec un service public de matchs en réseau.


## 18 décembre 2026 · Révision 0.2.0

Ces décisions complètent ou remplacent celles de la première passe.

### Règles et arbitrage

- Les séquences de jeu vers 4 à 8 s et 11 à 16 s ont servi à étudier la perspective, la passe et la lisibilité du personnage actif. Après essai, le créateur a souhaité un autre cadrage. Le jeu démarre maintenant en trois quarts avec un suivi de la balle et une anticipation des appels. Deux autres angles restent disponibles.
- Mini Goal devient le quatrième choix. Les remises aux deux mains, les corners et les sorties de but remplacent les rebonds de bord. Le tir spécial chargé est disponible dans les quatre modes.
- Une séance directement accessible avait été explorée. Le créateur a retenu uniquement le départage des matchs chronométrés à égalité, avec un raccourci de test réservé au développement local. La phase de but en or disparaît. Les trois premiers tirs par camp puis la mort subite par paires sont des paramètres de cette préversion. Le plafond à dix paires évite qu’une séance puisse continuer indéfiniment.
- Le créateur a ensuite précisé les fautes graves. Un penalty isolé peut être accordé dans chaque mode pour un tacle dangereux dans la surface. La [simulation](simulation.md) détaille l’ordre de contact, les seuils et les protections contre les décisions répétées. Le moteur n’essaie pas de deviner l’intention du défenseur.

### Personnages et mise en scène

- Relecture du but de la vidéo entre 20,4 et 25,9 s pour distinguer l’impact, la coupe, le saut et la retombée. La nouvelle mise en scène ajoute une glissade sur les genoux avec poussière, bras ouverts, sourire et arrivée des partenaires. Elle reprend le principe du geste observé sur la dernière image, avec les personnages de Petit Goal.
- Après le premier essai, les deux mains ne rejoignaient pas correctement la balle et les bras la relâchaient trop tôt. Le moteur conserve désormais le choix de passe pendant la préparation. La géométrie des bras suit réellement les deux bords de la balle, puis la trajectoire parabolique prend le relais.
- Les premières formes d’épaule arrondies ont été remplacées par des coutures et des manches plus fines. Les boucles et mèches ont été densifiées. Les postures de galerie et les plans de jeu utilisent les maillages des mêmes personnages. Le duel a été remis en scène dans Blender, avec Aïcha à droite et Loïc à gauche. Voir [personnages](personnages.md).
- La première version du filet déformait le fond lors du but. La nouvelle géométrie étend l’onde au toit et aux côtés. Les montants réagissent aussi lorsqu’une frappe touche le cadre. Voir [filet](filet.md).
- Aux pénos, le premier cadrage de profil a été remplacé par une vue derrière le tireur, puis une focale plus longue pour agrandir le but. Le compteur de séance est séparé du résultat à la fin du temps de jeu.

### Menu, téléphone et distribution

- Création du logo vectoriel, de la silhouette du quartier au chargement et d’une sphère animée aux couleurs du ballon. Le second écran annonce le mode de jeu et son niveau. La mention « Développé par LN » renvoie à [lndev.me](https://lndev.me/).
- Le son démarre coupé, le public est atténué. Les appels restent lisibles en silence. Le public, les arbres, les fanions et des martinets sont animés. Ces modifications n’ont nécessité aucune génération de voix supplémentaire.
- Les commandes tactiles utilisent le même protocole que le clavier et les manettes. Détection de la manette chaque image, pause à la perte de connexion et isolation des onglets sans focus.
- Le lanceur de développement écoute sur le Mac seulement. Voir [téléphone](telephone.md).
- Dépôt alors privé [ln-dev7/petit-goal](https://github.com/ln-dev7/petit-goal). La convention demandée est de créer des commits courts en anglais et de faire un seul envoi groupé pour chaque grande évolution. Les sources, les scènes, les voix montées et les tests sont versionnés. Les dépendances installées et les copies compilées sont reproductibles et exclues de Git. Le dépôt ne sert pas le jeu sur Internet.


## 18 décembre 2026 · Ajustements après les deux essais interactifs

Les observations détaillées des deux jeux et le plan suivi sont dans [l’étude comparative](references.md). Le terrain reste un lieu fictif inspiré de Yaoundé. Les deux sites ont servi à examiner les gestes, le rythme des phases et la lecture des distances.

1. La priorité a été le déplacement. Dans `match.ts`, le freinage, le demi-tour et la conduite dépendent de la vitesse et de la direction. Les partenaires se répartissent la profondeur et le soutien. Le premier pressing du niveau Débutant laisse davantage de temps. Dans `stride.ts`, la basket roule sur un point d’appui. Les [mesures](appuis.md) portent sur les semelles exportées de Blender.
2. Trois types de passe utilisent le même choix de partenaire. Le chevron blanc anticipe la destination. `controls.ts` reçoit les commandes de chaque périphérique et `charge.ts` annule une frappe en préparation si une passe est demandée.
3. La vue trois quarts est plus basse et le suivi est amorti. Les touches V et R1 ou RB changent d’angle. Les trois vues restent distinctes en portrait. La touche rapproche progressivement la caméra pendant le lancer. Aux pénos, le choix du tireur est mémorisé pendant le mouvement d’approche.
4. Les matériaux de la terre, les herbes, les fleurs et les zones d’ombre ont été retravaillés dans `grass.ts`. Les collines et les nuages de `sky.ts` entourent la place. Le soir modifie le soleil, la lumière de remplissage, la brume et trois lampadaires.
5. Le regard des spectateurs suit le ballon. Ils réagissent aux poteaux et aux frappes fortes. Le mix conserve les appels au premier plan avec quelques passages discrets de moteur en stéréo. Aucune nouvelle dépense ElevenLabs.
6. La lecture en paysage a révélé qu’un grand bouton pouvait masquer un coéquipier. `visibility.ts` le rend translucide au passage d’un joueur ou du ballon. Le côté du stick, la taille des commandes et la lumière persistent sur l’appareil.
7. Le raccourci local `?atelier=1` ouvre des plans de contrôle sur le terrain du jeu. La touche et le penalty ont aussi des entrées jouables en développement. La [recette](recette.md) distingue les mesures sur le moteur, les essais de navigateur et le matériel à tester.

## 18 décembre 2026 · Révision 0.3.0

1. Les six images transmises précisent la perspective des tirs au but, la séparation des vêtements, la lecture des silhouettes et le rôle des portraits. Les formes, les équipes, les couleurs et les illustrations créées pour Petit Goal conservent les personnages du quartier. Les captures de référence restent hors du dépôt.
2. [Les personnages](personnages.md) ont été réexportés sous Blender. La bande du short suit le bassin et la cuisse pivote sous l’ourlet. Le rendu classique a été refait. La couverture Animé a été produite avec un outil de génération d’image à partir du duel du projet. Chaque [portrait SVG](portraits.md) possède ses propres tracés.
3. Le matériau animé par défaut sépare les valeurs d’ombre et de lumière. Les deux styles partagent les mouvements et les expressions. L’affiche, le mode de jeu, les boutons de difficulté, les fiches, le score, le boost, la galerie et la pause utilisent une nouvelle présentation. Les deux images WebP sont intégrées dans le fichier autonome.
4. La caméra cadre le ballon au centre et le tireur à droite. Le mouvement de frappe prolonge le dernier appui sur le même pied. Une perte de la visée au-dessus de 120 Hz, un saut de rotation au départ de la frappe et un mouvement inversé du buste du gardien ont été corrigés.
5. La version 0.3 proposait Petit Goal à l’ouverture. Depuis les révisions suivantes, La Santé est proposée avec trois joueurs de champ et un gardien par camp, comme le 2-0 pour les effectifs. Les [essais de gardien](simulation.md) ont conduit à corriger le placement du pressing après une prise, puis le choix du partenaire quand une commande est plus brève que le pas de calcul. La course des grands montants a été plafonnée après un échec du test de vibration.
6. L’atelier présente désormais douze instants, dont deux vrais arrêts simulés. Les essais en portrait et en paysage ont conduit à espacer le portrait et le chrono, ainsi qu’à compacter les boutons de pause. Le [guide de la révision](revision-03.md) explique les réglages. La [recette](recette.md) distingue les simulations, les essais en navigateur et le travail matériel restant.
7. Cette révision n’a demandé aucune nouvelle génération de voix. Elle reprend les extraits existants. Le code, les deux scènes Blender de personnages et la documentation sont regroupés en plusieurs commits en anglais pour un seul envoi vers le dépôt privé.

## 18 décembre 2026 · Révision 0.4.0

1. La dernière demande remplace deux choix de la 0.3. La Santé devient le mode proposé à l’ouverture. Le rendu animé devient le seul rendu du jeu. Les autres règles restent accessibles. L’image du drapeau et la photo de la cage guident les proportions. Le passage de course de la vidéo est relu image par image. Les personnages restent ceux du projet.
2. [Terrain](terrain.md) et [simulation](simulation.md) passent à 36 × 20 m. Le point de penalty est séparé de la limite de surface. Le nouveau recul de caméra rend visible la distance de 7 m. Les petites cages ont des barres de base et des flancs triangulaires. La vague verticale sur leur toit est réduite à l’échelle de la courte profondeur pour éviter les boucles sur la barre.
3. Le [générateur Blender](personnages.md) est révisé, les modèles exportés et les poses contrôlées sur la géométrie distribuée. Les [appuis](appuis.md) et [célébrations](celebrations.md) évoluent ensemble. L’atelier de développement permet de revoir les mouvements et de les figer.
4. Les [six spéciales](revision-04.md) emploient la simulation du match et des effets distincts. Chaque démonstration dispose de sa propre simulation. L’essai de la passe de Brice a montré qu’un délai fixe coupait le vol avant réception. Le retour à la fiche dépend maintenant de la fin du geste. Les essais de galerie couvrent 13, 30, 60 et 144 images par seconde simulées.
5. La caméra et le chevron de relance suivent le partenaire choisi. L’aide de charge est corrigée en défense. La lecture en portrait a conduit à dégager la coiffure d’Aïcha sous la fiche. Le dernier essai des tirs au but a révélé qu’une bulle du public cachait le gardien. Un placement lié à la hauteur visible de la barre est ajouté et vérifié. Le chargeur accueille les portraits des deux trios et le drapeau est tracé en SVG.
6. Le code, les modèles, les essais et les documents sont regroupés en plusieurs commits en anglais pour un seul envoi Git de la révision. Aucun changement des voix, de la licence privée ni des droits d’accès. Les vérifications et les points en attente figurent dans la [recette](recette.md).

## 18 décembre 2026 · 0.5 · La cour de Mado

- La nouvelle demande porte sur le gardien libre de monter, la taille du terrain, les appuis et les mains, le jour et la nuit, l’accueil animé, les commandes, les défis et le spectacle d’un but. Le [visionnage des trois fichiers](references.md) a précédé le réglage des gestes et du cadrage. Les enregistrements personnels restent en dehors du dépôt.
- Le travail a commencé par la [simulation](simulation.md) et les deux formats de [terrain](terrain.md). Les seuils de la cage et les tirs de loin ont été mesurés avant d’intégrer la conduite du gardien à l’entraînement. La caméra a été rapprochée et le ressaut du [filet](filet.md) adapté à la nouvelle largeur.
- Blender a produit le modèle livré et les rendus de vérification. Les [mains](personnages.md), les [appuis](appuis.md) et le [trio](celebrations.md) ont été contrôlés sur les pivots du fichier distribué. Le menu réemploie LN, Aïcha et Loïc. L’ancienne image du duel reste une archive.
- Les commandes contextuelles, le sélecteur d’atelier et les indications au sol sont accessibles depuis [la cour](revision-05.md). La première vérification de nuit a motivé une nouvelle passe sur les ombres froides, les fenêtres et le contraste des équipes. [Éclairage](eclairage.md) décrit les réglages retenus.
- Les essais du [protocole](recette.md) comprennent les tests du moteur, les projections des personnages, les deux formats végétalisés, les ateliers, la lecture en navigateur et la comparaison des compilations. [Prochaine étape](feuille-de-route.md) sur un vrai téléphone et une DualSense. Aucun nouveau crédit vocal consommé. Aucun service public ni ouverture du réseau Wi-Fi.

## 18 décembre 2026 · Complément avant l’envoi de la 0.5

- Les Verts ne peuvent plus perdre la balle avant d’avoir joué l’engagement. Le moteur attend la première commande utile. La pause, la caméra et la faible dérive du stick n’engagent pas. Les quatre tests et le mode d’emploi de l’essai de 180 matchs figurent dans la [simulation](simulation.md).
- Le [jeu de pictogrammes](../src/glyphs.ts) contient des tracés originaux pour la croix, le cercle, le triangle et le carré. Les touches sont identifiées à partir du [guide DualSense de PlayStation](https://www.playstation.com/fr-fr/support/hardware/ps5-button-functions/). L’onglet PS5 est consultable sans branchement. Contrôle visuel et mesure du gabarit dans le guide, puis essai du passage à la nuit et de la première passe.
- LN a communiqué le domaine public et demandé Vercel Web Analytics. Le projet existant indique Vite. Le client JavaScript intervient sur ce seul domaine. Le [dossier de publication](publication.md) décrit le routage, le contrôle de l’injection et les limites du suivi statistique.

## 18 décembre 2026 · Yvan et l’écran du téléphone

1. La première implémentation mélangeait les passes reçues au pied et les arrêts à la main. [Match](../src/match.ts) distingue à présent la conduite, la prise et la course de repli. La prise conserve une visée fixe. L, L1, LB ou Poser met le ballon au sol. Après trois secondes sans choix, Yvan le pose et garde la main sur le jeu.
2. Un maintien de la direction arrière pendant la passe a provoqué un but contre son camp. La correction neutralise cette composante jusqu’à une nouvelle intention. Les tests rejouent la séquence à 30, 60 et 144 images par seconde. La campagne longue simule désormais un appui sur Passe après une prise pour mesurer les relances.
3. Les [exercices](../src/training.ts) 03 et 04 isolent les deux types de réception. Le [guide](../src/guide.ts) et les [boutons](../src/glyphs.ts) suivent la situation.
4. L’accueil conseille le paysage via un pictogramme dans [index.html](../index.html) et [street.css](../src/street.css). [fullscreen.ts](../src/fullscreen.ts) détecte les capacités du navigateur, attend un appui et suit aussi les sorties système. Les [essais](recette.md) distinguent les dimensions simulées et le matériel physique.

## 18 décembre 2026 · Version 0.5.1 · Trois de champ et le crépuscule

1. Jusqu’à la version `e19b1f5`, les gardiens étaient inclus dans les trois. LN a précisé le décompte. [Le moteur](simulation.md) garde les indices des six premiers personnages et ajoute Nono et Grâce pour maintenir trois solutions de champ aux côtés du gardien. Les petits buts conservent leurs équipes. Les trois joueurs de champ tirent avant le gardien en séance.
2. Les deux nouveaux [modèles](personnages.md) partagent le fichier Blender et le matériau d’origine. La Rasante rase le sol et la Vrille s’enroule dans le sens opposé à la Banane. L’interface, les ombres, la galerie, l’entraînement et la caméra des [célébrations](celebrations.md) suivent le nombre de joueurs. Le fichier autonome passe de 17,80 à 20,42 Mo. Même les petits buts chargent les huit modèles.
3. Pour éviter la coupure lors du changement de lumière, le [ciel](eclairage.md), les ombres, la brume, les lampes et les lucioles suivent une progression commune et réversible. Le réglage reste manuel. Le fondu complet dure 3,2 s et se réduit à 0,5 s sur demande du système.
4. La [recette](recette.md) comprend 192 tests avec la campagne de 180 matchs. Les contrôles du matériel physique et la mesure de la fluidité sur téléphone restent à faire. Aucun nouvel appel de synthèse vocale pour cette mise à jour.

## 18 décembre 2026 · Version 0.5.2 · Sous le manguier

1. Le premier panneau de pause manquait de personnalité. Une piste de cahier rappelait trop la référence. L’enseigne peinte du quartier a donné une autre direction, avec son émail vert, ses filets or et menthe, ses rivets et sa frise de losanges. Cette finition se retrouve dans la pause, le résultat, le guide, le score et les outils du match.
2. Le duel d’Aïcha et Loïc a servi de modèle à deux illustrations fixes assistées par ImageGen. Le temps d’une pause, ils partagent un moment sous un manguier. Les deux fichiers WebP sont dans `public/illustrations`. L’édition autonome les embarque avec les notices des nouvelles polices. Aucun nouvel enregistrement vocal.
3. Le guide connaît l’écran depuis lequel il a été ouvert. Le fermer en cours de partie ramène à la pause. Le bouton Recommencer rendait une référence à la fonction de lancement du match, sans l’appeler. Le test en navigateur a permis de vérifier le retour au coup d’envoi. La [recette](recette.md) décrit les vérifications du score, de la navigation, des ateliers et de la mise en page.
4. LN a ouvert le dépôt au public. Le lien GitHub reste près du crédit de développement sur l’accueil. Le premier essai en 320 × 568 a révélé un chevauchement de 7 pixels avec Entraînement. Le panneau réserve maintenant un espace minimum au pied de page. Le fichier `.github/FUNDING.yml` référence la page de soutien Chariow fournie par LN.
5. La [licence de consultation et d’usage personnel](../LICENSE) remplace la licence privée de préversion pour cette édition. La demande explicite de restreindre la redistribution exclut une licence open source. Les droits des composants tiers et les forks permis par GitHub restent préservés. Voir [la provenance des éléments et les justificatifs à vérifier](droits.md).


## 18 décembre 2026 · 0.6.0

Les [étapes](revision-06.md), les [décisions](decisions.md) et les [mesures des appuis](mesure-appuis.md) consignent les changements depuis 0.5.2. Après l’intégration du réseau et du chargement, les clubs ont reçu des surnoms, puis le sélecteur a été relié à la caméra du terrain. Tous les prénoms sont conservés.

## 18 décembre 2026 · Révision 0.7.0

1. Reprise de la version 0.6.0, référence 8617ee8. Préservation des archives pour comparer les deux moteurs de penalty.
2. Création du bilan, du tirage et des pastilles, puis intégration aux fins de match, aux commandes, à la revanche et au jeu à deux.
3. Ajout de la visée dans les deux axes, du dosage, des plongeons et des contacts. Vérification des paumes et des chaussures sur la géométrie distribuée.
4. Relecture du moment décisif sur une copie de la simulation. Contrôle en paysage, correction du cri de faute intempestif au début de chaque essai et du maillot du gardien sur son portrait.
5. Contrôle du mode par défaut, de la migration et de la séance directe. Distinguer la sélection individuelle du joueur appelé à tirer a corrigé une régression repérée pendant la campagne longue.
6. Catalogue de 44 gestes, mesures d’équilibre, transmission de la charge et voix locales. Comparaison des références, mise en place du compteur de fluidité et rédaction du [bilan des 24 contrôles](revision-07.md).
