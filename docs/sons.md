# Sons, public et parole

## Réglages

Le son est coupé au démarrage. Les bulles restent visibles. Appuyer sur le haut-parleur pour activer l’audio. Dans **Commandes**, la section **Ambiance sonore** permet d’ajuster trois pistes séparément. Le navigateur conserve ces trois niveaux s’il autorise le stockage local. Les niveaux ne réactivent jamais le haut-parleur tout seuls.

| Piste | Niveau initial | Contenu |
| --- | ---: | --- |
| Musique | 0 % | Motif original de quatre notes au début et au but, transposé selon le stade. |
| Public | 100 % du mixage discret | Tribunes, rue, exclamations, pluie ou ressac. Le volume des encouragements reste limité en amont. |
| Effets | 100 % du mixage du match | Ballon, contacts, sifflet, pas et appels des partenaires. |

[Son](../src/sound.ts) mélange les pistes, place les sources en stéréo et baisse temporairement le fond pendant une réplique. Les ambiances sont synthétisées localement avec Web Audio. Le souffle varie selon la ville. Une modulation lente produit le ressac de Kribi. Des bandes plus hautes accompagnent la pluie à Londres et les flaques de Douala. Le passage de rame remplace le moteur à Paris et Tokyo. Ces bruitages originaux suivent la licence du code et ne contiennent aucun extrait de bibliothèque extérieure.

## Une réaction par action

[Le répertoire des tribunes](../src/stadiumAudio.ts) contient huit répliques pour chacun des dix stades. Le but, l’arrêt, la faute grave, le poteau ou raté et le tacle viennent des événements du match. Le petit pont et le ballon par-dessus un adversaire sont estimés au franchissement du plan d’un défenseur. Un dribble réussi suppose de le dépasser à bonne allure en gardant la possession. Ces estimations ne changent jamais les règles. Un raté éloigné peut encore provoquer la réaction « tout près ». Une période de silence évite les appels superposés, avec priorité au but. Chez Mado conserve ses exclamations enregistrées pour le cadre et le but.

| Terrains | Voix système recherchée | Exemple |
| --- | --- | --- |
| Yaoundé, Douala, Dschang, Kribi | fr-CM | Ékié ! · Zolo ! · Beau geste ! · Quel lob ! |
| Paris | fr-FR | Masterclass ! |
| Rio | pt-BR | Que caneta ! |
| Naples | it-IT | Jamme bell’, jà ! |
| Buenos Aires | es-AR | ¡Qué gambeta! |
| Londres | en-GB | Worldie ! |
| Tokyo | ja-JP | ナイスシュート！ |

Seules les voix signalées comme locales par le navigateur sont éligibles, avec la bonne langue et la bonne région. Sans voix locale, le jeu affiche le texte et conserve son ambiance. La voix système peut varier selon l’appareil et ne garantit pas l’accent du quartier. Les appels des coéquipiers utilisent encore les prises françaises disponibles. Une pause, la sortie ou la coupure du son arrête les appels de la tribune.

## Animation labiale

[Le script de préparation](../scripts/lips.py) traite les vingt MP3 déjà montés et documentés dans [Voix du terrain](voix.md). Chaque piste combine des repères phonétiques saisis en millisecondes et une mesure d’énergie par FFmpeg. Les voyelles s’alignent sur un pic à 20 ms près du repère. Les p et b gardent 40 ms de fermeture. Pour une autre prise, réviser les repères dans le script puis exécuter `python3 scripts/lips.py`. La commande produit [les pistes du jeu](../src/lipTracks.ts), sans requête à un service.

[Le visage](../src/expression.ts) interpole les onze visèmes du modèle avec l’horloge Web Audio. À défaut de lecture, il suit la bulle de l’acteur et le temps de simulation. Le message du public ne fait pas parler un joueur. Les sourcils bougent indépendamment des lèvres. Un tir ou un sprint sollicite l’expression d’effort. La célébration alterne le sourire et le cri. Les paupières se ferment en 47 ms puis se rouvrent en 89 ms, selon un intervalle irrégulier propre à chaque joueur. La tête suit le ballon, le partenaire proposé ou la cible de frappe.

Le calage manuel corrigé par l’énergie reste une approximation. Il ne remplace pas une vérification audiovisuelle à l’image près. Les mouvements de mâchoire et des yeux restent portés par les formes et l’orientation de la tête. Le modèle de repli conserve ses trois expressions. Les cris du public n’ont pas de piste labiale individuelle.

## Journal des prises et droits

La variable d’environnement ElevenLabs demandée était absente. Pas de lecture du forfait ni de génération externe. En cas de forfait gratuit, l’usage est limité aux fins non commerciales selon les [conditions ElevenLabs](https://elevenlabs.io/terms-of-use). Le forfait des prises antérieures reste à confirmer.

Le montage historique de vingt extraits, dont dix-neuf employés par le lecteur, est détaillé dans [Voix du terrain](voix.md). L’ancienne facture de 400 crédits relève de ce lot antérieur. Les MP3 restent soumis aux droits de leurs voix et du compte au moment de la création. Vérifier les justificatifs avant exploitation commerciale.

| Date | Lot | Modèle ou source | Durée | Crédits de cette session | Compteurs avant et après | Produit |
| --- | --- | --- | --- | ---: | --- | --- |
| 18 décembre 2026 | Ambiances des dix terrains et synchronisation locale | Web Audio, FFmpeg, MP3 existants | Variable | 0 | Aucun appel au compte | Code, pistes de bouche et textes, aucun nouvel enregistrement |

**Total du lot du 18 décembre, 0 crédit de génération.** Les dix lots d’enregistrements régionaux dédiés et leurs boucles de foule restent à produire et à valider à l’écoute. Aucun timbre synthétisé à la volée par le système n’est enregistré dans les fichiers du projet.

## Tests

`node --experimental-strip-types --test tests/stadiumSound.test.mjs tests/subtitles.test.mjs tests/expression.test.mjs` vérifie les déclencheurs, les bulles en silence, les voix locales, les limites de volume, les pistes, les fermetures, les clignements et la limite de six formes actives par tête. Le rendu sonore sur haut-parleur mobile et la synchronisation en gros plan restent à écouter et à observer.
