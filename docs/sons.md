# Sons et réactions des tribunes · 0.9

Le son est activé par défaut à la première partie. Dans **Commandes → Réglages → Ambiance sonore**, la piste **Effets** démarre à 80 %, le **Public** à 40 % et la **Musique** à 0 %. Le navigateur mémorise les niveaux et le choix du haut-parleur. Les bulles restent réservées aux tribunes, y compris en mode muet.

## Boucle musicale

Quand la **Musique** dépasse 0 %, [musicLoop.ts](../src/musicLoop.ts) joue une boucle originale de quatre mesures à 124 battements par minute, d’inspiration zouglou et coupé-décalé. Elle est synthétisée en direct avec Web Audio : kick syncopé, claps sur les temps 2 et 4, hi-hats, congas, basse, accords mineurs en « stabs » (i, bVII, bVI, V) et motif de marimba aux mesures 2 et 4. Aucun échantillon, aucune reprise. La fondamentale est celle du carillon du terrain. Les notes sont programmées 0,32 s à l’avance et rien ne joue quand la musique est à 0 %, en pause ou hors partie. Rendu hors ligne de 16 s : crête 0,42 et niveau efficace 0,043 (environ −27 dBFS) sur le bus, sans écrêtage. Le rythme et les accords sont à faire valider par des musiciens ivoiriens.

## Ce que l’on entend

- Les joueurs émettent un souffle d’effort, un cri bref à la frappe et un cri de joie sans parole. Leurs anciens appels, leurs 20 MP3, les scripts de montage et de synchronisation labiale et les phrases des 44 spéciales ont été retirés. Les appuis, impacts et sifflets restent sur la piste Effets.
- Les spectateurs réagissent à une occasion, à un but, à une parade, à un raté ou à une spéciale réussie. Une occasion correspond à une entrée dans la zone dangereuse ou à une frappe. En cas de but, le camp du buteur exulte et l’autre se tait. Un arrêt revient au camp du gardien, même après un renvoi du poing. Un « oh » collectif vient du camp qui manque la cible. Une parade suivie du signal de fin de penalty ne produit pas un second « oh ».
- La seule activation d’une spéciale ne suffit pas. Le jeu attend le contrôle de la passe, l’esquive ou la fin du dribble en possession, ou la récupération sur un geste défensif. Un but et une parade ont priorité sur le geste qui les a produits.
- Le [mixeur](../src/sound.ts) attend de 0,2 à 0,5 s avant la première voix. Les voix secondaires entrent dans les 96 ms suivantes. Chaque groupe suit la projection de sa tribune sur l’axe droit de la caméra, y compris lorsque la caméra tourne. Le premier camp occupe la moitié de terrain à x négatif. Le texte suit une tête de son camp, avec la mention Public si ce groupe est hors champ.

## Les prises intégrées

Le [répertoire des tribunes](../src/stadiumAudio.ts) contient 150 textes originaux, soit trois variantes pour chacune des cinq réactions dans chacun des dix stades. Les chants courts figurent parmi les encouragements et les célébrations. Le choix écarte la dernière variante utilisée pour ce stade et cette réaction. Le même répertoire alimente les bulles et le script de génération.

| Terrain | Langue et registre visés | Extrait |
| --- | --- | --- |
| Biyem-Assi | Français du Cameroun, camfranglais | On a win ! |
| Douala | Français du Cameroun, camfranglais | Go, mola ! |
| Dschang | Français du Cameroun, camfranglais | C’est clean ! |
| Kribi | Français du Cameroun, camfranglais | Quel show ! |
| Paris | Français de France | Paris, Paris ! |
| Rio | Portugais du Brésil | Dá-lhe, Rio ! |
| Naples | Napolitain et italien | Jamme ! |
| Buenos Aires | Espagnol d’Argentine | ¡Vamos, che! |
| Londres | Anglais britannique | Get in! |
| Tokyo | Japonais | 東京、オー！ |

**Avant la version 0.9.** Les textes sont disponibles et les sons provisoires sont jouables. Le [synthétiseur local](../src/terrace.ts) crée des chœurs sans mots, dont un « oh » descendant pour le raté. Il conserve les tampons du stade courant en mémoire. Aucun appel au service vocal, aucune voix système et aucun MP3 de joueur. Les prises régionales ont depuis été ajoutées en 0.9. Leur validation à l’écoute par des locuteurs locaux reste à faire. La sélection de voix standard privilégie les langues et accents disponibles. Elle ne garantit pas l’accent d’un quartier, ni le rendu du napolitain ou du camfranglais.

## Génération facultative et cache

Depuis la racine du jeu, sous Node 22.22.2, lancer la simulation hors ligne avec cette commande.

```sh
npm run voices -- --dry-run
```

Pour générer, placer `ELEVENLABS_API_KEY` dans `.env.local` à la racine ou dans l’environnement du terminal et lancer `npm run voices`. Sans clé, le script présente seulement le décompte local. Ne jamais mettre cette clé dans le client du jeu. Les accès nécessaires sont la lecture de l’abonnement, la lecture des voix et la synthèse de texte. Le script ne modifie aucun abonnement et n’effectue aucun achat.

Le [script](../scripts/voices.mjs) consulte le [compteur du compte](https://elevenlabs.io/docs/api-reference/user/subscription/get), sélectionne parmi les [voix standard](https://elevenlabs.io/docs/api-reference/voices/search), puis utilise [Eleven Flash v2.5](https://elevenlabs.io/docs/api-reference/text-to-speech/convert) en MP3 mono à 44,1 kHz et 128 kbit/s. Il privilégie le registre local dans les métadonnées disponibles et force le code de langue sur deux lettres. Les [tarifs publiés](https://elevenlabs.io/pricing) indiquent 0,5 crédit par caractère pour Flash par API. La réservation prudente compte un crédit par caractère, ponctuation et espaces compris. Les voix partagées à tarif variable sont exclues.

- **Plafond absolu du projet** de 2 000 crédits. Les quatre générations de la version précédente avaient consommé 77 + 101 + 119 + 103 = 400 crédits. Avant le lot 0.9, il restait au plus 1 600 crédits. Le lot complet de 1 307 caractères réserve au maximum 1 307 crédits supplémentaires, soit 1 707 au cumul avant tout autre travail dans le projet.
- Le registre ci-dessous charge chaque réservation avant l’envoi. La seconde ligne de la même prise donne le compteur après réponse et l’empreinte SHA-256. Elle ne double pas la réservation. Un débit inattendu, une interruption ou un fichier manquant arrête la génération. Comparer les réservations incomplètes à l’historique du compte avant de reprendre. Conserver le registre dans la même copie du projet. Après un arrêt forcé, vérifier qu’aucun processus n’est actif avant de lever le verrou `.voices.lock`.
- Les prises validées sont dans `public/tribunes`, indexées par [recordings.ts](../src/recordings.ts). Une deuxième exécution réutilise les fichiers vérifiés. Si un décodage échoue en jeu, les sons provisoires continuent. Pour la distribution, reconstruire le jeu après écoute avec `npm run build` ou `npm run portable`.
- Vérifier les [conditions du service](https://elevenlabs.io/terms-of-use) et les droits liés au forfait au moment de la génération avant toute diffusion des nouvelles prises.

## Vérifications

`node --experimental-strip-types --test tests/publicSound.test.mjs tests/stadiumSound.test.mjs tests/subtitles.test.mjs tests/voices.test.mjs` contrôle 50 matchs complets répartis sur dix lieux, le côté sonore, le changement de caméra, le délai, la pause, les 150 formes d’onde, les variantes, la suppression des appels et les garde-fous du script. Les tests utilisent un graphe Web Audio simulé et des réponses fictives du fournisseur.

## Journal

| Date | Lot | Opération | Crédits consommés | Compteur |
| --- | --- | --- | ---: | --- |
| 18 décembre 2026 | Historique | Quatre prises Eleven Multilingual v2, retirées du jeu | 400 | Relevé antérieur |
| 18 décembre 2026 | 0.8 | 150 textes, chœurs et cris Web Audio, préparation du cache | 0 | Clé absente, aucun accès au compte |
| 18 décembre 2026 | 0.9 | 150 voix courtes pour les tribunes, 17 envois | 1 568 | 1 968 au total |

La version 0.9 charge les 15 prises de la ville jouée, les égalise au décodage et les mêle au chœur. Les joueurs restent sans parole. Les compteurs ci-dessous sont les dépenses cumulées du projet uniquement. Chaque envoi groupé est imputé en entier à sa première prise retenue. Les autres découpes du même lot ont un coût marginal nul. Les chœurs fonctionnent aussi quand une prise manque.

### Prises des tribunes du 18 décembre 2026

Les 150 répliques du public ont été synthétisées sur le site ElevenLabs avec Flash v2.5. Les 15 voix se répartissent entre 8 voix masculines pour 100 variantes et 7 féminines pour 50 variantes. Le montage garde une seule interprétation de chaque texte. Les MP3 sont monophoniques à 44,1 kHz et 128 kbit/s. Les 150 fichiers ont été décodés et contrôlés, sans chevauchement des extraits retenus ni doublon binaire.

Les 16 premiers lots totalisent 1 441 caractères, retours à la ligne compris. Pour améliorer la diction, les encouragements de Dschang et Kribi du lot 2 sont en majuscules et « Buuut ! » est saisi « But !!! » dans les lots 2 et 5. Le dernier lot reprend uniquement « ああ、惜しい！ » en hiragana parce que les deux premières versions prononçaient un mot différent. Le supplément constaté sur la voix Corentin est compté intégralement.

| Lot | UTC | Tribunes | Voix | Caractères | Crédits |
| ---: | --- | --- | --- | ---: | ---: |
| 1 | 16:09:02 | biyem, douala | Tchala - African French Social Media | 88 | 88 |
| 2 | 16:10:04 | dschang, kribi | Tchala - African French Social Media | 93 | 93 |
| 3 | 16:10:46 | biyem, douala, dschang, kribi | Tony - Punchy Ad & Social | 221 | 221 |
| 4 | 16:11:09 | biyem, douala, dschang, kribi | Abi - Gentle & Expressive | 230 | 230 |
| 5 | 16:12:30 | paris | Corentin_ Voix jeune et dynamique | 87 | 207 |
| 6 | 16:13:21 | paris | Harmonie - Energetic and Clear | 63 | 63 |
| 7 | 16:14:14 | rio | Raquel - Expressive and Energetic | 60 | 60 |
| 8 | 16:14:41 | rio | Lendário - Cheerful, Vibrant and Fun | 82 | 82 |
| 9 | 16:15:17 | naples | Eddy | 95 | 95 |
| 10 | 16:15:45 | naples | Tatiana - Warm | 51 | 51 |
| 11 | 16:18:01 | buenos | Cande - Friend from Buenos Aires | 57 | 57 |
| 12 | 16:18:26 | buenos | Luka - Storytelling, sports highlights. | 91 | 91 |
| 13 | 16:18:56 | london | John Shaw - Fun, Expressive Friend | 81 | 81 |
| 14 | 16:19:26 | london | Juliet - British, Natural and Engaging | 58 | 58 |
| 15 | 16:19:51 | tokyo | Ayayan - Calm, Low & Expressive | 28 | 28 |
| 16 | 16:20:15 | tokyo | Ryusei - Deep, Energetic & Warm Host | 56 | 56 |
| 17 | 16:22:42 | tokyo | Ayayan - Calm, Low & Expressive | 7 | 7 |
| | | **Total** | | **1 448** | **1 568** |

Les quatre anciens lots totalisaient 400 crédits. La consommation du projet s’élève à 1 968 crédits sur les 2 000 autorisés, soit une marge de 32 crédits. Aucune autre génération prévue.

Les voix françaises de Tchala, Tony et Abi sont étiquetées « Africain ». Cet accent ne garantit pas la prononciation locale de chaque nom ou expression. Certaines voyelles de « Buuut ! » sont approximatives. Les autres voix ont été choisies avec les mentions français standard, brésilien, napolitain, argentin, britannique et japonais du Kantō. Une validation linguistique régionale reste souhaitable avant diffusion.

### Registre du générateur Flash v2.5

<!-- registre-tribunes-v1 -->
| Date UTC | Prise | Voix | Réserve | Avant | Après | SHA-256 |
| --- | --- | --- | ---: | ---: | ---: | --- |
| 2026-12-18T16:09:02Z | biyem-chance-0-7bb330f3f54ed223.mp3 | Tchala - African French Social Media | 88 | 400 | … | … |
| 2026-12-18T16:09:02Z | biyem-chance-0-7bb330f3f54ed223.mp3 | Tchala - African French Social Media | 88 | 400 | 488 | 3a745b75e0e5517dda99a0a49a05f2175d5dfbd201651ab4e81fa3d6b952bbf9 |
| 2026-12-18T16:09:02Z | biyem-score-0-f3f898e94e2b700d.mp3 | Tchala - African French Social Media | 0 | 488 | … | … |
| 2026-12-18T16:09:02Z | biyem-score-0-f3f898e94e2b700d.mp3 | Tchala - African French Social Media | 0 | 488 | 488 | 8d151748c7afa949fac257baea78b8aff4f1a8dda055454eb04ce8a4a1480703 |
| 2026-12-18T16:09:02Z | biyem-save-0-7dfbda2148f5fb55.mp3 | Tchala - African French Social Media | 0 | 488 | … | … |
| 2026-12-18T16:09:02Z | biyem-save-0-7dfbda2148f5fb55.mp3 | Tchala - African French Social Media | 0 | 488 | 488 | 42eaace6746958825a912e2fc85bf809471b5ca377952b30b5a1ca0556b2d67a |
| 2026-12-18T16:09:02Z | biyem-miss-0-fdd83b6b72b40d00.mp3 | Tchala - African French Social Media | 0 | 488 | … | … |
| 2026-12-18T16:09:02Z | biyem-miss-0-fdd83b6b72b40d00.mp3 | Tchala - African French Social Media | 0 | 488 | 488 | 453d60d0fc4a623557ae0ea3cb74ac9958f636ca441abb424d48e7cf250f632d |
| 2026-12-18T16:09:02Z | biyem-special-0-0634ce6699da7148.mp3 | Tchala - African French Social Media | 0 | 488 | … | … |
| 2026-12-18T16:09:02Z | biyem-special-0-0634ce6699da7148.mp3 | Tchala - African French Social Media | 0 | 488 | 488 | 0c66b6be1ad3abce96875cd310532eb98744b121bf12e1c615b1e12fd821fd7b |
| 2026-12-18T16:09:02Z | douala-chance-0-295a773100fa1fab.mp3 | Tchala - African French Social Media | 0 | 488 | … | … |
| 2026-12-18T16:09:02Z | douala-chance-0-295a773100fa1fab.mp3 | Tchala - African French Social Media | 0 | 488 | 488 | aea38c25ebcb046ca6dd610c4db41afc01be55c8f7b6325858f31733331ad3a7 |
| 2026-12-18T16:09:02Z | douala-score-0-b41bc29260822f0b.mp3 | Tchala - African French Social Media | 0 | 488 | … | … |
| 2026-12-18T16:09:02Z | douala-score-0-b41bc29260822f0b.mp3 | Tchala - African French Social Media | 0 | 488 | 488 | b187e4d195fe42d36914c4c35cb5e03058927853057c819b279d5b542a8ab521 |
| 2026-12-18T16:09:02Z | douala-save-0-38d666c2a09c130c.mp3 | Tchala - African French Social Media | 0 | 488 | … | … |
| 2026-12-18T16:09:02Z | douala-save-0-38d666c2a09c130c.mp3 | Tchala - African French Social Media | 0 | 488 | 488 | 4a3f2fd14c5caa73f201882efff725f94f2b959bb635c8cdc5ed196c471879e7 |
| 2026-12-18T16:09:02Z | douala-miss-0-5def8415a80d4d16.mp3 | Tchala - African French Social Media | 0 | 488 | … | … |
| 2026-12-18T16:09:02Z | douala-miss-0-5def8415a80d4d16.mp3 | Tchala - African French Social Media | 0 | 488 | 488 | 0c455b56e7c6a1e2c1b201569ff298f144978208cc5bc556efd839cb0dc125a8 |
| 2026-12-18T16:09:02Z | douala-special-0-e4b693d3db314407.mp3 | Tchala - African French Social Media | 0 | 488 | … | … |
| 2026-12-18T16:09:02Z | douala-special-0-e4b693d3db314407.mp3 | Tchala - African French Social Media | 0 | 488 | 488 | 067188203eb7321d1bdd1b938fca086afbb4357c5649082978ff626fc1fdfe06 |
| 2026-12-18T16:10:04Z | dschang-chance-0-635795efcce928c8.mp3 | Tchala - African French Social Media | 93 | 488 | … | … |
| 2026-12-18T16:10:04Z | dschang-chance-0-635795efcce928c8.mp3 | Tchala - African French Social Media | 93 | 488 | 581 | 4b37d79a4deffe6e26726a12a838c1f86bab87e403d68ce4a3fe1d79fa1495a8 |
| 2026-12-18T16:10:04Z | dschang-score-0-98b55b4f3f4a63fb.mp3 | Tchala - African French Social Media | 0 | 581 | … | … |
| 2026-12-18T16:10:04Z | dschang-score-0-98b55b4f3f4a63fb.mp3 | Tchala - African French Social Media | 0 | 581 | 581 | 5cc76638c03147efd49e2959c55d8291a2dfab26c8ffc75378e93068a9895722 |
| 2026-12-18T16:10:04Z | dschang-save-0-336d1d6d8c32cbce.mp3 | Tchala - African French Social Media | 0 | 581 | … | … |
| 2026-12-18T16:10:04Z | dschang-save-0-336d1d6d8c32cbce.mp3 | Tchala - African French Social Media | 0 | 581 | 581 | e0de69377e247ead937fd509a70cfb8b71a0d43da396b9edf667dbab10ecc2af |
| 2026-12-18T16:10:04Z | dschang-miss-0-30b83852167c9809.mp3 | Tchala - African French Social Media | 0 | 581 | … | … |
| 2026-12-18T16:10:04Z | dschang-miss-0-30b83852167c9809.mp3 | Tchala - African French Social Media | 0 | 581 | 581 | d00ace8747440c20dddbdbccf897844b2334a674bc6006fb731a7ff5eec0c4aa |
| 2026-12-18T16:10:04Z | dschang-special-0-61e312976bd9085f.mp3 | Tchala - African French Social Media | 0 | 581 | … | … |
| 2026-12-18T16:10:04Z | dschang-special-0-61e312976bd9085f.mp3 | Tchala - African French Social Media | 0 | 581 | 581 | 9875d3228f605f0f11c32029592c3a1b10fc38ce0a6ae0aeddf2ba30f82a534e |
| 2026-12-18T16:10:04Z | kribi-chance-0-9df2492e1b0c103a.mp3 | Tchala - African French Social Media | 0 | 581 | … | … |
| 2026-12-18T16:10:04Z | kribi-chance-0-9df2492e1b0c103a.mp3 | Tchala - African French Social Media | 0 | 581 | 581 | 46e87d198408bef500bc9ae2ffdb829677baf7c8f07e1458f1b3d101838cddb0 |
| 2026-12-18T16:10:04Z | kribi-score-0-d13fa7d8b7b5e48b.mp3 | Tchala - African French Social Media | 0 | 581 | … | … |
| 2026-12-18T16:10:04Z | kribi-score-0-d13fa7d8b7b5e48b.mp3 | Tchala - African French Social Media | 0 | 581 | 581 | 5f38d18932933e3c35c76dea9ff22f55770f6ccfade58da8655351e5045e1696 |
| 2026-12-18T16:10:04Z | kribi-save-0-1de65bcad36ae304.mp3 | Tchala - African French Social Media | 0 | 581 | … | … |
| 2026-12-18T16:10:04Z | kribi-save-0-1de65bcad36ae304.mp3 | Tchala - African French Social Media | 0 | 581 | 581 | 6105639b40360350f5d71cff157fdeabfa74ec5e45cf29e757ec3b71fbf846de |
| 2026-12-18T16:10:04Z | kribi-miss-0-5774528d6723ffb7.mp3 | Tchala - African French Social Media | 0 | 581 | … | … |
| 2026-12-18T16:10:04Z | kribi-miss-0-5774528d6723ffb7.mp3 | Tchala - African French Social Media | 0 | 581 | 581 | c22e601883442e3076ec26a1c146bc76afb5fe7a7dd0fd0009f02ac133749f5c |
| 2026-12-18T16:10:04Z | kribi-special-0-584eb0d0e3c94d7c.mp3 | Tchala - African French Social Media | 0 | 581 | … | … |
| 2026-12-18T16:10:04Z | kribi-special-0-584eb0d0e3c94d7c.mp3 | Tchala - African French Social Media | 0 | 581 | 581 | 80e4d7f31408c7bde1e39cc46f643314ee5e08856c450d965f401599c02373b7 |
| 2026-12-18T16:10:46Z | biyem-chance-1-1a8ca0fcdfa14049.mp3 | Tony - Punchy Ad & Social | 221 | 581 | … | … |
| 2026-12-18T16:10:46Z | biyem-chance-1-1a8ca0fcdfa14049.mp3 | Tony - Punchy Ad & Social | 221 | 581 | 802 | 85d7409f362212c67cf65b238e0bbb35636937734bc415ac6482f48542ae0ece |
| 2026-12-18T16:10:46Z | biyem-score-1-c349eb7022003f1a.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | biyem-score-1-c349eb7022003f1a.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | ddf328f4cb9f1ee4e0b388132c9c5e44ca7bc3733a3546925024f19f8c09cb86 |
| 2026-12-18T16:10:46Z | biyem-save-1-0ce343389fe74be7.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | biyem-save-1-0ce343389fe74be7.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | cd0e412ab096e1ecdc92423a006ae73df72a6efd5fb88b8d6155c1613b18505b |
| 2026-12-18T16:10:46Z | biyem-miss-1-29ecf6a8f51dd7bf.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | biyem-miss-1-29ecf6a8f51dd7bf.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | a9c35c98ad419b10086d8bb3260a6b2b2970f1665c8cf3ed28c41074f59e5deb |
| 2026-12-18T16:10:46Z | biyem-special-1-d41f4142b075280b.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | biyem-special-1-d41f4142b075280b.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | d76f6b2f1b8cad1e87101104f46308a86578135f9b84192162def945d4fb7f99 |
| 2026-12-18T16:10:46Z | douala-chance-1-537cf8ca8c572a3f.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | douala-chance-1-537cf8ca8c572a3f.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | ed407a97500f2b360a8cd5738a89231579b669d5c950b7f119f9979d3477d5a9 |
| 2026-12-18T16:10:46Z | douala-score-1-55e3e4e4deb170a5.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | douala-score-1-55e3e4e4deb170a5.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | a21b508ed006b958ffc3aa403bc4368f93056e2f36e4b35090ca56f8f8ed08df |
| 2026-12-18T16:10:46Z | douala-save-1-9c45ecad4ee7e7ef.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | douala-save-1-9c45ecad4ee7e7ef.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | 1757d5cf193fec407b719ce52f016ff06aa787f51063fe967d9cffdaf97b06d8 |
| 2026-12-18T16:10:46Z | douala-miss-1-ecd4c3295461c7a8.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | douala-miss-1-ecd4c3295461c7a8.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | 9f508567caf52166598fc63f7fd439b5e5e66c82453ce2ca8d308b1463a2adf4 |
| 2026-12-18T16:10:46Z | douala-special-1-d28494a02fc15adc.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | douala-special-1-d28494a02fc15adc.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | a6899e86e908c372261a43206ab69e1f53348c871e0ad08b4c1c496efe64cf9d |
| 2026-12-18T16:10:46Z | dschang-chance-1-d2b68c977b7201ca.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | dschang-chance-1-d2b68c977b7201ca.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | 42dc679066f3430a87c499fc96ca627e2a1ec5aae6f002829a35c5ccf6f51f0f |
| 2026-12-18T16:10:46Z | dschang-score-1-9211bad01feaa8aa.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | dschang-score-1-9211bad01feaa8aa.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | 5c025ef8ae7c9d0ccb42d371687a18234d82433f1d39fd11730a63c75ed6748a |
| 2026-12-18T16:10:46Z | dschang-save-1-2a2808751a94be7d.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | dschang-save-1-2a2808751a94be7d.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | 2478beff8974900d3dd27adb216c4f95ebf7846bf3dba2e04095f94b5a6ad8e8 |
| 2026-12-18T16:10:46Z | dschang-miss-1-aa73db5caed9922e.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | dschang-miss-1-aa73db5caed9922e.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | cfb5c5f99131782df67bfe0934d6d9bed536c048515de1e8a25d81830998a9b4 |
| 2026-12-18T16:10:46Z | dschang-special-1-bccac6e79579c78f.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | dschang-special-1-bccac6e79579c78f.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | 6b8609976c3cd930130d725783218175fb1ef09f3f08b0704c5561facef57d03 |
| 2026-12-18T16:10:46Z | kribi-chance-1-4f66a1ffed2667d0.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | kribi-chance-1-4f66a1ffed2667d0.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | 673d187b98d521459989589e4b08e6905309f48264e39a1f42c9a7ee9641b0df |
| 2026-12-18T16:10:46Z | kribi-score-1-a1afd686db8bd072.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | kribi-score-1-a1afd686db8bd072.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | 48e2543573679f5c9fd7c0d5029e0736c2c80b2bc25fd324852a3deb75879582 |
| 2026-12-18T16:10:46Z | kribi-save-1-a0b550a7490ffb9e.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | kribi-save-1-a0b550a7490ffb9e.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | c787fc7e6745a132241eccef15e2f07de8825fee14b5b1c1e9f0a24d12511e73 |
| 2026-12-18T16:10:46Z | kribi-miss-1-bcc4e360b57bf577.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | kribi-miss-1-bcc4e360b57bf577.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | 8c1b57a0ca0e4c4cb687b1ac8b6005fbb64e0145918682cbc4960c0f3cf0ec2c |
| 2026-12-18T16:10:46Z | kribi-special-1-9c9b7d2f72323bc5.mp3 | Tony - Punchy Ad & Social | 0 | 802 | … | … |
| 2026-12-18T16:10:46Z | kribi-special-1-9c9b7d2f72323bc5.mp3 | Tony - Punchy Ad & Social | 0 | 802 | 802 | b9c5c709ccdbf0bccc816b0913b2286c93959ce37d6fc6cd1c3363a24064589c |
| 2026-12-18T16:11:09Z | biyem-chance-2-e03ff5cedf419556.mp3 | Abi - Gentle & Expressive | 230 | 802 | … | … |
| 2026-12-18T16:11:09Z | biyem-chance-2-e03ff5cedf419556.mp3 | Abi - Gentle & Expressive | 230 | 802 | 1032 | 04f3df5a26d875bc2bb647e0dd7de8c0ed718084f7486bf10aa53112f4dfed67 |
| 2026-12-18T16:11:09Z | biyem-score-2-478c0159d38d8eda.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | biyem-score-2-478c0159d38d8eda.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | d4fc10508802465487b733f89d8e5068c29371b0c7a26a610b596a2fbf55920d |
| 2026-12-18T16:11:09Z | biyem-save-2-c6c51034343e074f.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | biyem-save-2-c6c51034343e074f.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | bfb04874956cdaf8aa060a221be22fcdaebc5bafa417183c6df2d34a1ca9f56e |
| 2026-12-18T16:11:09Z | biyem-miss-2-b09f9e45b8878ae9.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | biyem-miss-2-b09f9e45b8878ae9.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | 719aa28003c906830a4abafd1147d424cba3a216c65969b6116a2ee609c3e2d1 |
| 2026-12-18T16:11:09Z | biyem-special-2-8d23bc0ea935b108.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | biyem-special-2-8d23bc0ea935b108.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | d824e7e29f24e28bec3945e2934f390a8a3096f933edf3a3aef1a62ca7d651a9 |
| 2026-12-18T16:11:09Z | douala-chance-2-f5c681974d61904a.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | douala-chance-2-f5c681974d61904a.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | 66cadaa4e635bfe9ef4c5acd423eb212815925407a0c18c0241b26a95bd9c1ff |
| 2026-12-18T16:11:09Z | douala-score-2-5d97abb00ad651f8.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | douala-score-2-5d97abb00ad651f8.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | 6ee84bd26e2b150c2bbdfbed78249fad9e87378d0ebad9602fd28ab6da49ccb8 |
| 2026-12-18T16:11:09Z | douala-save-2-90283ebf753eb689.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | douala-save-2-90283ebf753eb689.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | 784ba992b497ec081c61f7e50bc1c797e97078d48df3af249ef129bbc8a3fb77 |
| 2026-12-18T16:11:09Z | douala-miss-2-b5d2390f9b2798e5.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | douala-miss-2-b5d2390f9b2798e5.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | 0208b12c1d57e2774e358c96f8b2700fcfe038d70f3d776eb484ecdc2b6fbe8c |
| 2026-12-18T16:11:09Z | douala-special-2-c810a684df190cd3.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | douala-special-2-c810a684df190cd3.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | 03e470bcfd4a388b1f709b40835915ce768fd23fa3305734994aadcc2a877e1c |
| 2026-12-18T16:11:09Z | dschang-chance-2-8bbbd29df69ce101.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | dschang-chance-2-8bbbd29df69ce101.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | 3bab38955fb4ab445686049d0f2e8666dec69befa7d3f593e35e657f64936cc1 |
| 2026-12-18T16:11:09Z | dschang-score-2-4afd2085674f9559.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | dschang-score-2-4afd2085674f9559.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | dfc5140a7d42cf4e369be51b99de4295afe592f60c142766bfcc36297fb8bcd2 |
| 2026-12-18T16:11:09Z | dschang-save-2-9c200f57dc832881.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | dschang-save-2-9c200f57dc832881.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | 1844758cbd738a42078eb44f75e3af952fce03f7ccc2b42a43fc0eb76f7dd712 |
| 2026-12-18T16:11:09Z | dschang-miss-2-1742c9d2eacaec1a.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | dschang-miss-2-1742c9d2eacaec1a.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | 656ac4a03a82fc99a06e96592d4ffc4118ccbcd082d61abfd7981e6a5077c5d6 |
| 2026-12-18T16:11:09Z | dschang-special-2-4039240216ec047b.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | dschang-special-2-4039240216ec047b.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | 893c5ab7c7cda98184a48dcfb3c18ee927cde8d7891d4a2d71e0e79e3feca621 |
| 2026-12-18T16:11:09Z | kribi-chance-2-d1f79ac969e95b7f.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | kribi-chance-2-d1f79ac969e95b7f.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | d3657e55356b576abc93680e2d1e68675e2afe597651e148847ddd906ed9497a |
| 2026-12-18T16:11:09Z | kribi-score-2-10ec355f5a8134f6.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | kribi-score-2-10ec355f5a8134f6.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | bd80d91d3e0f7f3a1ed750524e1dc575dcef7a0438ffd135e2565ac9dc0df9fd |
| 2026-12-18T16:11:09Z | kribi-save-2-f884970d906d6618.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | kribi-save-2-f884970d906d6618.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | 16aec799f68bbda1e218e9a6d7ea140d58b511757824d0f831f77427aee03f8d |
| 2026-12-18T16:11:09Z | kribi-miss-2-e4518684106c2670.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | kribi-miss-2-e4518684106c2670.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | b4a03e32c9af3464cc15c4b9768cc329ea4eacdef10abac8a15e21b2df742637 |
| 2026-12-18T16:11:09Z | kribi-special-2-3ebbe1e99ed82007.mp3 | Abi - Gentle & Expressive | 0 | 1032 | … | … |
| 2026-12-18T16:11:09Z | kribi-special-2-3ebbe1e99ed82007.mp3 | Abi - Gentle & Expressive | 0 | 1032 | 1032 | 978f4cd4d86cda66736bc8ed8042fcf5172f0e24ff58b5bb496d4f2a495d582c |
| 2026-12-18T16:12:30Z | paris-chance-0-e703f9fe79434284.mp3 | Corentin_ Voix jeune et dynamique | 207 | 1032 | … | … |
| 2026-12-18T16:12:30Z | paris-chance-0-e703f9fe79434284.mp3 | Corentin_ Voix jeune et dynamique | 207 | 1032 | 1239 | 4d97dc3418b78aec7edce5d8e0c1f5a88f7d5258e6cb409d7aee0cfd9031f80e |
| 2026-12-18T16:12:30Z | paris-chance-1-9cbdf3a99b1f81ba.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | … | … |
| 2026-12-18T16:12:30Z | paris-chance-1-9cbdf3a99b1f81ba.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | 1239 | ce155ef1d7a0a300d2ff20e5247f67d5de89834a8b207bfb86ba6e593a5f7ee1 |
| 2026-12-18T16:12:30Z | paris-score-0-ad39e7b1603e4b2e.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | … | … |
| 2026-12-18T16:12:30Z | paris-score-0-ad39e7b1603e4b2e.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | 1239 | a4a97cf1674c9734c2e3e829ae6cf68a79b3f4916ec8b7bef186ea68e318474d |
| 2026-12-18T16:12:30Z | paris-score-1-6a3f5def17db0bac.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | … | … |
| 2026-12-18T16:12:30Z | paris-score-1-6a3f5def17db0bac.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | 1239 | b3c9953550ae0fb90777ff5938ced2000be8a8ec00cc9a150e8d5a679d23504f |
| 2026-12-18T16:12:30Z | paris-save-0-8a1c8926085f0ace.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | … | … |
| 2026-12-18T16:12:30Z | paris-save-0-8a1c8926085f0ace.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | 1239 | db9015a762841b93a91f289ee5d924ace848058352105596e2eb2b409b4b77a5 |
| 2026-12-18T16:12:30Z | paris-save-1-a7f0a08b93e62870.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | … | … |
| 2026-12-18T16:12:30Z | paris-save-1-a7f0a08b93e62870.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | 1239 | d127089542a2072224c60b3134fe5e297f6c761eb02747cbd7ae0e31bb64a7de |
| 2026-12-18T16:12:30Z | paris-miss-0-0bc2a074109350b7.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | … | … |
| 2026-12-18T16:12:30Z | paris-miss-0-0bc2a074109350b7.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | 1239 | e6c513b73b861d26f5b57877b03376489ff14555127c3f5497a3997dcf9268e2 |
| 2026-12-18T16:12:30Z | paris-miss-1-e28886405ea75ef5.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | … | … |
| 2026-12-18T16:12:30Z | paris-miss-1-e28886405ea75ef5.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | 1239 | 79ce486e57a61ca638a4191b5ad09ae8a31e1ebd1cd00b76362d39b429361fc6 |
| 2026-12-18T16:12:30Z | paris-special-0-ef8b8469c74ba829.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | … | … |
| 2026-12-18T16:12:30Z | paris-special-0-ef8b8469c74ba829.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | 1239 | f1dd0a2ac79ecef1e6d150ba545d0ead528456e9467986178dcf707e40c3823d |
| 2026-12-18T16:12:30Z | paris-special-1-01a1b70bfb45e744.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | … | … |
| 2026-12-18T16:12:30Z | paris-special-1-01a1b70bfb45e744.mp3 | Corentin_ Voix jeune et dynamique | 0 | 1239 | 1239 | da7c19b37d135f7c203f7d8320f55ac3f13d1a87fe16729145b52eb1ef61382a |
| 2026-12-18T16:13:21Z | paris-chance-2-1cfedcad3d84dffd.mp3 | Harmonie - Energetic and Clear | 63 | 1239 | … | … |
| 2026-12-18T16:13:21Z | paris-chance-2-1cfedcad3d84dffd.mp3 | Harmonie - Energetic and Clear | 63 | 1239 | 1302 | 619d7bc1e8bbea78b241930c7e34aaf7a80dfb537c210bee1bb2d3fe4062fb9a |
| 2026-12-18T16:13:21Z | paris-score-2-5d9b3387561f89a1.mp3 | Harmonie - Energetic and Clear | 0 | 1302 | … | … |
| 2026-12-18T16:13:21Z | paris-score-2-5d9b3387561f89a1.mp3 | Harmonie - Energetic and Clear | 0 | 1302 | 1302 | ba8cf9ba7b74a64e5f91d2275d5d3d96a4b078de29a3bbb5f44abd4899715b5b |
| 2026-12-18T16:13:21Z | paris-save-2-195de8773e473ee1.mp3 | Harmonie - Energetic and Clear | 0 | 1302 | … | … |
| 2026-12-18T16:13:21Z | paris-save-2-195de8773e473ee1.mp3 | Harmonie - Energetic and Clear | 0 | 1302 | 1302 | c3bb856d1b644d7418e6d08c8d042576c343449744d9fd9679c5573e06de0f1f |
| 2026-12-18T16:13:21Z | paris-miss-2-de819b6d79f5a41a.mp3 | Harmonie - Energetic and Clear | 0 | 1302 | … | … |
| 2026-12-18T16:13:21Z | paris-miss-2-de819b6d79f5a41a.mp3 | Harmonie - Energetic and Clear | 0 | 1302 | 1302 | 0e981f07a5b7020d7bfe4de4f2b0efa20849f73b2556805d861321ac341c78d2 |
| 2026-12-18T16:13:21Z | paris-special-2-8b7c4cdd3ef4f516.mp3 | Harmonie - Energetic and Clear | 0 | 1302 | … | … |
| 2026-12-18T16:13:21Z | paris-special-2-8b7c4cdd3ef4f516.mp3 | Harmonie - Energetic and Clear | 0 | 1302 | 1302 | 0eafa1ed409bab0e25a63560dcb6a7376ad937f17500d5a2e47c1c8c43e8883d |
| 2026-12-18T16:14:14Z | rio-chance-2-1039648eb3d14375.mp3 | Raquel - Expressive and Energetic | 60 | 1302 | … | … |
| 2026-12-18T16:14:14Z | rio-chance-2-1039648eb3d14375.mp3 | Raquel - Expressive and Energetic | 60 | 1302 | 1362 | f831920b71845fd0157fcb2915ae9b7bc8c7fb4b2a3a897bd0d348d6f883a5c2 |
| 2026-12-18T16:14:14Z | rio-score-2-958b24aca7ed8192.mp3 | Raquel - Expressive and Energetic | 0 | 1362 | … | … |
| 2026-12-18T16:14:14Z | rio-score-2-958b24aca7ed8192.mp3 | Raquel - Expressive and Energetic | 0 | 1362 | 1362 | d65cf6719f2fba49e41cd05772de88f85569c200478caeb1a9935830f941e729 |
| 2026-12-18T16:14:14Z | rio-save-2-5e9f512e88f7142c.mp3 | Raquel - Expressive and Energetic | 0 | 1362 | … | … |
| 2026-12-18T16:14:14Z | rio-save-2-5e9f512e88f7142c.mp3 | Raquel - Expressive and Energetic | 0 | 1362 | 1362 | 85a64898f18ac96b7960f4817448f163baa146335c882196f47e40bf41474e0b |
| 2026-12-18T16:14:14Z | rio-miss-2-f7fe9d0eb50f8c5e.mp3 | Raquel - Expressive and Energetic | 0 | 1362 | … | … |
| 2026-12-18T16:14:14Z | rio-miss-2-f7fe9d0eb50f8c5e.mp3 | Raquel - Expressive and Energetic | 0 | 1362 | 1362 | 4a672a3cbeb9b1e6dbd7376c5deb0a71596a7856deeb72856d9af3b1900e23f8 |
| 2026-12-18T16:14:14Z | rio-special-2-09a85b8c6d80a79e.mp3 | Raquel - Expressive and Energetic | 0 | 1362 | … | … |
| 2026-12-18T16:14:14Z | rio-special-2-09a85b8c6d80a79e.mp3 | Raquel - Expressive and Energetic | 0 | 1362 | 1362 | 1697ac89d5228c8caa55d5ce51d5c3fd68266d86a3f56c56b879766efe664a22 |
| 2026-12-18T16:14:41Z | rio-chance-0-b5b9a6091c25cbed.mp3 | Lendário - Cheerful, Vibrant and Fun | 82 | 1362 | … | … |
| 2026-12-18T16:14:41Z | rio-chance-0-b5b9a6091c25cbed.mp3 | Lendário - Cheerful, Vibrant and Fun | 82 | 1362 | 1444 | 3edf2b575ab5bc853c8383cfefc70296fd23462dc65d70d1fb83ea572fa07358 |
| 2026-12-18T16:14:41Z | rio-chance-1-2ec66bc6b0539254.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | … | … |
| 2026-12-18T16:14:41Z | rio-chance-1-2ec66bc6b0539254.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | 1444 | 0fd04b39a025b9927db02f9c559b0d1a486c4cfbc00d2575deb7cdfa35f1f7df |
| 2026-12-18T16:14:41Z | rio-score-0-3bf7519832f4db92.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | … | … |
| 2026-12-18T16:14:41Z | rio-score-0-3bf7519832f4db92.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | 1444 | cb6cb379299e3602d376e52b1fa2b51839cf6b23d7d8425840148d3049ba0a91 |
| 2026-12-18T16:14:41Z | rio-score-1-1e568d8808f509f6.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | … | … |
| 2026-12-18T16:14:41Z | rio-score-1-1e568d8808f509f6.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | 1444 | 1f9af2030e3d83c9a0bcfdc5d7d0116523dd918a633001a7843a0636920f925a |
| 2026-12-18T16:14:41Z | rio-save-0-af8020ffedf6453f.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | … | … |
| 2026-12-18T16:14:41Z | rio-save-0-af8020ffedf6453f.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | 1444 | c76efd3d4faebb8c01b158582aab59424c49f7b8954e5e981485978eb65b3766 |
| 2026-12-18T16:14:41Z | rio-save-1-df5b8a6ad93574ae.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | … | … |
| 2026-12-18T16:14:41Z | rio-save-1-df5b8a6ad93574ae.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | 1444 | e1390bcf95d3cc7947a93b85041d4c5032449c230674b7d68a26d2c4ee9ef2a4 |
| 2026-12-18T16:14:41Z | rio-miss-0-c1f1f096d0638df2.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | … | … |
| 2026-12-18T16:14:41Z | rio-miss-0-c1f1f096d0638df2.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | 1444 | 3287e5c166f9424bd00437703d1ec96501382513cd6d1d1ae2a1632436418be5 |
| 2026-12-18T16:14:41Z | rio-miss-1-c882623ccaa41685.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | … | … |
| 2026-12-18T16:14:41Z | rio-miss-1-c882623ccaa41685.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | 1444 | b181e409f9a1e96a3e3791516f8783f9b837db01b195020559b31461f3977b4a |
| 2026-12-18T16:14:41Z | rio-special-0-ae19d75935d519c9.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | … | … |
| 2026-12-18T16:14:41Z | rio-special-0-ae19d75935d519c9.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | 1444 | 74a611deedc18462f3ad548bda81838b6b43e1ab05974e9d26c01398462bc72a |
| 2026-12-18T16:14:41Z | rio-special-1-4231a5b2b46b8f09.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | … | … |
| 2026-12-18T16:14:41Z | rio-special-1-4231a5b2b46b8f09.mp3 | Lendário - Cheerful, Vibrant and Fun | 0 | 1444 | 1444 | e13c8638d519656ff9ed6f934006bac565b31b08eb2ea4a7d3daf648ad8606b8 |
| 2026-12-18T16:15:17Z | naples-chance-0-35cb5703deef8672.mp3 | Eddy | 95 | 1444 | … | … |
| 2026-12-18T16:15:17Z | naples-chance-0-35cb5703deef8672.mp3 | Eddy | 95 | 1444 | 1539 | 6370d0a5fb076cf5ce3e18f3aa8f40e76244a2fa4bf84bf5e00e96aafb2232d5 |
| 2026-12-18T16:15:17Z | naples-chance-1-304a889abb4d4598.mp3 | Eddy | 0 | 1539 | … | … |
| 2026-12-18T16:15:17Z | naples-chance-1-304a889abb4d4598.mp3 | Eddy | 0 | 1539 | 1539 | 55ad783afa0ddd3bef96342d8b56ccab11711ded834423ab6fed24dcb045004c |
| 2026-12-18T16:15:17Z | naples-score-0-73441693466f0a87.mp3 | Eddy | 0 | 1539 | … | … |
| 2026-12-18T16:15:17Z | naples-score-0-73441693466f0a87.mp3 | Eddy | 0 | 1539 | 1539 | c8e1bff40e818c645c4d18adc7d6db6f4594098af3a84f88644d62e022337066 |
| 2026-12-18T16:15:17Z | naples-score-1-b784e212b1cd7f9a.mp3 | Eddy | 0 | 1539 | … | … |
| 2026-12-18T16:15:17Z | naples-score-1-b784e212b1cd7f9a.mp3 | Eddy | 0 | 1539 | 1539 | 7dcf6f3987771071bc379210f494cfafe9bb4d562b5e4118ac402e9ed993874b |
| 2026-12-18T16:15:17Z | naples-save-0-411fd2bd37d2259f.mp3 | Eddy | 0 | 1539 | … | … |
| 2026-12-18T16:15:17Z | naples-save-0-411fd2bd37d2259f.mp3 | Eddy | 0 | 1539 | 1539 | 24d477aaa941d49a199f62659b8448d6119d3ff4c7db7499e152ee1b7f2655a1 |
| 2026-12-18T16:15:17Z | naples-save-1-0c2026064b754ff3.mp3 | Eddy | 0 | 1539 | … | … |
| 2026-12-18T16:15:17Z | naples-save-1-0c2026064b754ff3.mp3 | Eddy | 0 | 1539 | 1539 | 38576f3918979bfdbbddfc79e5488ba876587ce18c9e0599a67b7706baba1518 |
| 2026-12-18T16:15:17Z | naples-miss-0-c60a848382e53b12.mp3 | Eddy | 0 | 1539 | … | … |
| 2026-12-18T16:15:17Z | naples-miss-0-c60a848382e53b12.mp3 | Eddy | 0 | 1539 | 1539 | ca66074fc3e4876f230b2c2273648380547928104eb3f44a38d27e74b52bd5c9 |
| 2026-12-18T16:15:17Z | naples-miss-1-ad3935e50ae9adc0.mp3 | Eddy | 0 | 1539 | … | … |
| 2026-12-18T16:15:17Z | naples-miss-1-ad3935e50ae9adc0.mp3 | Eddy | 0 | 1539 | 1539 | 6d4eded96ed9d1dee549651efcc92c1b3602e7280de90d1c5fa4182df12300bf |
| 2026-12-18T16:15:17Z | naples-special-0-1efe47c2c8c9e453.mp3 | Eddy | 0 | 1539 | … | … |
| 2026-12-18T16:15:17Z | naples-special-0-1efe47c2c8c9e453.mp3 | Eddy | 0 | 1539 | 1539 | 9f0297afc0a7dbaae35e4970cbd5bbd08a492eeb17476a855901723f5a459dbb |
| 2026-12-18T16:15:17Z | naples-special-1-d4f25dec1015127e.mp3 | Eddy | 0 | 1539 | … | … |
| 2026-12-18T16:15:17Z | naples-special-1-d4f25dec1015127e.mp3 | Eddy | 0 | 1539 | 1539 | 53a177b82def72c9e51f50dca773aa91c253c1f6901bfb28556240d72d2c84ed |
| 2026-12-18T16:15:45Z | naples-chance-2-c302cb7f06fda6b4.mp3 | Tatiana - Warm | 51 | 1539 | … | … |
| 2026-12-18T16:15:45Z | naples-chance-2-c302cb7f06fda6b4.mp3 | Tatiana - Warm | 51 | 1539 | 1590 | ae2225ba09871384fa50582a823ce04e0cad9525eb200feae3cd25fd06e61e3f |
| 2026-12-18T16:15:45Z | naples-score-2-1779901ef9cb370a.mp3 | Tatiana - Warm | 0 | 1590 | … | … |
| 2026-12-18T16:15:45Z | naples-score-2-1779901ef9cb370a.mp3 | Tatiana - Warm | 0 | 1590 | 1590 | cbf60a2368cec25b86c79ba0281e4702b974df2b12bae4254c55d5ec756dce27 |
| 2026-12-18T16:15:45Z | naples-save-2-de8fed62efc71fd6.mp3 | Tatiana - Warm | 0 | 1590 | … | … |
| 2026-12-18T16:15:45Z | naples-save-2-de8fed62efc71fd6.mp3 | Tatiana - Warm | 0 | 1590 | 1590 | 7d5c4b0e53e0571caf22f00ff3fa347cd13ea03bb835ec98eb6848240a9817ba |
| 2026-12-18T16:15:45Z | naples-miss-2-99ef7f6bfd9f7a6f.mp3 | Tatiana - Warm | 0 | 1590 | … | … |
| 2026-12-18T16:15:45Z | naples-miss-2-99ef7f6bfd9f7a6f.mp3 | Tatiana - Warm | 0 | 1590 | 1590 | 2997f9260aef453d222b017b63748ab9e4f982e6d081d2aa32070482e488c277 |
| 2026-12-18T16:15:45Z | naples-special-2-8787c8c49a425dec.mp3 | Tatiana - Warm | 0 | 1590 | … | … |
| 2026-12-18T16:15:45Z | naples-special-2-8787c8c49a425dec.mp3 | Tatiana - Warm | 0 | 1590 | 1590 | 42860909d5d75921c883821119aefc20f6fd178e272a712f62b891c356f18f46 |
| 2026-12-18T16:18:01Z | buenos-chance-2-74f589517a14a42a.mp3 | Cande - Friend from Buenos Aires | 57 | 1590 | … | … |
| 2026-12-18T16:18:01Z | buenos-chance-2-74f589517a14a42a.mp3 | Cande - Friend from Buenos Aires | 57 | 1590 | 1647 | ac43e339110536f9400947429faf2fdaa69bfc2898c4cddbc5ba0c54d292644c |
| 2026-12-18T16:18:01Z | buenos-score-2-af195c59ffa7b8c9.mp3 | Cande - Friend from Buenos Aires | 0 | 1647 | … | … |
| 2026-12-18T16:18:01Z | buenos-score-2-af195c59ffa7b8c9.mp3 | Cande - Friend from Buenos Aires | 0 | 1647 | 1647 | 1f4b6fb1f8df56087857b55e7c111c5180c1ffbeae50275f512e7f7cfa29d4da |
| 2026-12-18T16:18:01Z | buenos-save-2-8ac91c4b0704d781.mp3 | Cande - Friend from Buenos Aires | 0 | 1647 | … | … |
| 2026-12-18T16:18:01Z | buenos-save-2-8ac91c4b0704d781.mp3 | Cande - Friend from Buenos Aires | 0 | 1647 | 1647 | 2d772049fe1498ddc023d5016ae2d693de3c33bb61aa4fe74736425a86d872b3 |
| 2026-12-18T16:18:01Z | buenos-miss-2-7bea249ffa86c500.mp3 | Cande - Friend from Buenos Aires | 0 | 1647 | … | … |
| 2026-12-18T16:18:01Z | buenos-miss-2-7bea249ffa86c500.mp3 | Cande - Friend from Buenos Aires | 0 | 1647 | 1647 | 770345fb08f9e0e05d73253eb1a81cc845029ae3d6410159d87dc2ca2ea436a3 |
| 2026-12-18T16:18:01Z | buenos-special-2-5d188c28963e6024.mp3 | Cande - Friend from Buenos Aires | 0 | 1647 | … | … |
| 2026-12-18T16:18:01Z | buenos-special-2-5d188c28963e6024.mp3 | Cande - Friend from Buenos Aires | 0 | 1647 | 1647 | 9845f9510479d5314842953964338e823771663ec99346463b73e89cd7798d03 |
| 2026-12-18T16:18:26Z | buenos-chance-0-c16a6c3eb2f798db.mp3 | Luka - Storytelling, sports highlights. | 91 | 1647 | … | … |
| 2026-12-18T16:18:26Z | buenos-chance-0-c16a6c3eb2f798db.mp3 | Luka - Storytelling, sports highlights. | 91 | 1647 | 1738 | b8ebdd9d8bae53df71ff1e21339add33a85e0486c37e5f5300fa7126f48502d2 |
| 2026-12-18T16:18:26Z | buenos-chance-1-ce37f4580c57d6dc.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | … | … |
| 2026-12-18T16:18:26Z | buenos-chance-1-ce37f4580c57d6dc.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | 1738 | 895d57b5268999bd27aa81e951092abbc14148af732dc9dce1d89868589ddcbc |
| 2026-12-18T16:18:26Z | buenos-score-0-c64171aecd036325.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | … | … |
| 2026-12-18T16:18:26Z | buenos-score-0-c64171aecd036325.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | 1738 | da9ecbac2de336e7418680c698f9c79782974e8ead3d82c517b0b8a2f7790ca0 |
| 2026-12-18T16:18:26Z | buenos-score-1-e0849250d2ed57f4.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | … | … |
| 2026-12-18T16:18:26Z | buenos-score-1-e0849250d2ed57f4.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | 1738 | 7264a466522786a49c3fd1afca145ebb08a86ea9c56c74396996e15c35773424 |
| 2026-12-18T16:18:26Z | buenos-save-0-8a0e57b0763caf0d.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | … | … |
| 2026-12-18T16:18:26Z | buenos-save-0-8a0e57b0763caf0d.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | 1738 | a0c4d5f70786597dd8dd5ec2bed4ae79f5f5b49af3e049c9ad0ea8c0a2985664 |
| 2026-12-18T16:18:26Z | buenos-save-1-9e2d461b8b8a3ac9.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | … | … |
| 2026-12-18T16:18:26Z | buenos-save-1-9e2d461b8b8a3ac9.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | 1738 | 80e46cf43b5c976d453948455354c814f988aa197b40502b8ab5fbda5e396cd2 |
| 2026-12-18T16:18:26Z | buenos-miss-0-520330bb5ae1e6cf.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | … | … |
| 2026-12-18T16:18:26Z | buenos-miss-0-520330bb5ae1e6cf.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | 1738 | ba2e43eddf1893f5940067f8c25808775a47641a15368e97c0cada902687c33f |
| 2026-12-18T16:18:26Z | buenos-miss-1-0e11cd9078cbe13f.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | … | … |
| 2026-12-18T16:18:26Z | buenos-miss-1-0e11cd9078cbe13f.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | 1738 | 1f360e3d08c8443a70b09fda6d16787fcc441e457d12b79c831a3dc0f03628e2 |
| 2026-12-18T16:18:26Z | buenos-special-0-97b0aab4f65bcd20.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | … | … |
| 2026-12-18T16:18:26Z | buenos-special-0-97b0aab4f65bcd20.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | 1738 | 2259966a194e121aaf81fa8588517e56d8782cf2b91a2c10ac23646a511a3ccf |
| 2026-12-18T16:18:26Z | buenos-special-1-2d37a60f46a225e7.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | … | … |
| 2026-12-18T16:18:26Z | buenos-special-1-2d37a60f46a225e7.mp3 | Luka - Storytelling, sports highlights. | 0 | 1738 | 1738 | 7195276c71b5c3a20f78271eb6647b0e08a90ed2b7f00fe07bacd8516cd4bc8f |
| 2026-12-18T16:18:56Z | london-chance-0-cea2a05cad38f722.mp3 | John Shaw - Fun, Expressive Friend | 81 | 1738 | … | … |
| 2026-12-18T16:18:56Z | london-chance-0-cea2a05cad38f722.mp3 | John Shaw - Fun, Expressive Friend | 81 | 1738 | 1819 | de9b626ac345ba96ce48735b8c02e10c208fca522cfd42dba36789f95724d515 |
| 2026-12-18T16:18:56Z | london-chance-1-a50b39a9165d5254.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | … | … |
| 2026-12-18T16:18:56Z | london-chance-1-a50b39a9165d5254.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | 1819 | b5863fd0341979d9b1e67ef4220d0c4dcc0fdbd073e751b6d174c4f3b8902647 |
| 2026-12-18T16:18:56Z | london-score-0-f689fe253fbf08c1.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | … | … |
| 2026-12-18T16:18:56Z | london-score-0-f689fe253fbf08c1.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | 1819 | 3d8bb3f7a17eb4b0167af12c826cc831a78422f45cfbd866dd6f6c3662ccb1ec |
| 2026-12-18T16:18:56Z | london-score-1-95d17077ae69db9d.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | … | … |
| 2026-12-18T16:18:56Z | london-score-1-95d17077ae69db9d.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | 1819 | 9e2c8f189fed175f2ca43f8db95e5ce3d1f012f79d2e32017dd298bbf4bc1052 |
| 2026-12-18T16:18:56Z | london-save-0-46e52c604a37f0ee.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | … | … |
| 2026-12-18T16:18:56Z | london-save-0-46e52c604a37f0ee.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | 1819 | 3c0aadda7fb380c753e452363704ee126c0419cae73ae8da1aac29cb78a56501 |
| 2026-12-18T16:18:56Z | london-save-1-213d384fabcdf6fe.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | … | … |
| 2026-12-18T16:18:56Z | london-save-1-213d384fabcdf6fe.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | 1819 | 52e084cab0670a5323d8e94249b0ca65bdb9a7aee6f3b7ca317061f78f959af5 |
| 2026-12-18T16:18:56Z | london-miss-0-7e3f9e7ece8d4233.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | … | … |
| 2026-12-18T16:18:56Z | london-miss-0-7e3f9e7ece8d4233.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | 1819 | e16ce089205aecadd349210adde686bfb6a9d545e6eee3b160b75ecb3d597f69 |
| 2026-12-18T16:18:56Z | london-miss-1-0af97eda33e8f412.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | … | … |
| 2026-12-18T16:18:56Z | london-miss-1-0af97eda33e8f412.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | 1819 | 041de4abcd938f4362f9c48c840257b60b081e3e28d003b093f32cd317e454b2 |
| 2026-12-18T16:18:56Z | london-special-0-d6f0728c57baaf54.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | … | … |
| 2026-12-18T16:18:56Z | london-special-0-d6f0728c57baaf54.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | 1819 | 331c4442a39a6c39d8f7a62caeddbe5981ad8aa6579c5eb1a9ce0720025fc78a |
| 2026-12-18T16:18:56Z | london-special-1-f140ec96c1bb748e.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | … | … |
| 2026-12-18T16:18:56Z | london-special-1-f140ec96c1bb748e.mp3 | John Shaw - Fun, Expressive Friend | 0 | 1819 | 1819 | d39110865077f5eaa832ff29e9f540d081aeeffbd0ee4add31d1133e71cd1c2c |
| 2026-12-18T16:19:26Z | london-chance-2-5667f7b182cf0fad.mp3 | Juliet - British, Natural and Engaging | 58 | 1819 | … | … |
| 2026-12-18T16:19:26Z | london-chance-2-5667f7b182cf0fad.mp3 | Juliet - British, Natural and Engaging | 58 | 1819 | 1877 | e8aab0c17c05b0d4400a1684617475426a40e513e6d9a57205423a3d0edb532c |
| 2026-12-18T16:19:26Z | london-score-2-5d2b9e807fc00818.mp3 | Juliet - British, Natural and Engaging | 0 | 1877 | … | … |
| 2026-12-18T16:19:26Z | london-score-2-5d2b9e807fc00818.mp3 | Juliet - British, Natural and Engaging | 0 | 1877 | 1877 | c627d1774b1aee5f3be5d565c71b647ca54ff4cf414a35481a4cf5ecdddcb0bd |
| 2026-12-18T16:19:26Z | london-save-2-94ecb9e0d06df6b3.mp3 | Juliet - British, Natural and Engaging | 0 | 1877 | … | … |
| 2026-12-18T16:19:26Z | london-save-2-94ecb9e0d06df6b3.mp3 | Juliet - British, Natural and Engaging | 0 | 1877 | 1877 | 068332eaf3105f98b70f89729d72b2b2bc514893ca89c008237fb603fd857f35 |
| 2026-12-18T16:19:26Z | london-miss-2-d7e17a108205e6fe.mp3 | Juliet - British, Natural and Engaging | 0 | 1877 | … | … |
| 2026-12-18T16:19:26Z | london-miss-2-d7e17a108205e6fe.mp3 | Juliet - British, Natural and Engaging | 0 | 1877 | 1877 | c24a953ebf09b1ee361a1e8c46ae2a5816a98819757cc87cff1f6317a1a69c49 |
| 2026-12-18T16:19:26Z | london-special-2-12943a832cf05701.mp3 | Juliet - British, Natural and Engaging | 0 | 1877 | … | … |
| 2026-12-18T16:19:26Z | london-special-2-12943a832cf05701.mp3 | Juliet - British, Natural and Engaging | 0 | 1877 | 1877 | 40e72892a90cf2c45eeca3d8860e8293ce5e316c18346b77d6f54e8745f4aa10 |
| 2026-12-18T16:19:51Z | tokyo-chance-2-f21151d691773267.mp3 | Ayayan - Calm, Low & Expressive | 28 | 1877 | … | … |
| 2026-12-18T16:19:51Z | tokyo-chance-2-f21151d691773267.mp3 | Ayayan - Calm, Low & Expressive | 28 | 1877 | 1905 | fade02b874cf53a3927cbd0fb750d8defd53fb29b3b1aa4e186764ac29321f49 |
| 2026-12-18T16:19:51Z | tokyo-score-2-a083bf57e6c8c9f8.mp3 | Ayayan - Calm, Low & Expressive | 0 | 1905 | … | … |
| 2026-12-18T16:19:51Z | tokyo-score-2-a083bf57e6c8c9f8.mp3 | Ayayan - Calm, Low & Expressive | 0 | 1905 | 1905 | f1cfcc3fa1e33017af0c5eaa3b82ab1de47fc4cee12414c31e6562f2be7a5683 |
| 2026-12-18T16:19:51Z | tokyo-save-2-d8befb460817391c.mp3 | Ayayan - Calm, Low & Expressive | 0 | 1905 | … | … |
| 2026-12-18T16:19:51Z | tokyo-save-2-d8befb460817391c.mp3 | Ayayan - Calm, Low & Expressive | 0 | 1905 | 1905 | 344c670e99462a5d80f9a16d23c5846399ff520574e14013d99761a33df3133c |
| 2026-12-18T16:19:51Z | tokyo-special-2-6ea72a25657a8bc5.mp3 | Ayayan - Calm, Low & Expressive | 0 | 1905 | … | … |
| 2026-12-18T16:19:51Z | tokyo-special-2-6ea72a25657a8bc5.mp3 | Ayayan - Calm, Low & Expressive | 0 | 1905 | 1905 | 066c362bcf2a7c3d58e48784f5caee90acaa659ff3505af788707317c55c1d15 |
| 2026-12-18T16:20:15Z | tokyo-chance-0-0ad74acebafd8a48.mp3 | Ryusei - Deep, Energetic & Warm Host | 56 | 1905 | … | … |
| 2026-12-18T16:20:15Z | tokyo-chance-0-0ad74acebafd8a48.mp3 | Ryusei - Deep, Energetic & Warm Host | 56 | 1905 | 1961 | 241744f2862cd15f62cd992f0887be81ec219e022ce24709f2e856c3d9d019d4 |
| 2026-12-18T16:20:15Z | tokyo-chance-1-04b37878aeb53494.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | … | … |
| 2026-12-18T16:20:15Z | tokyo-chance-1-04b37878aeb53494.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | 1961 | 5865bd7289a015e7396ae5bcce724a86efaf50c690680731a922082fea6ffffc |
| 2026-12-18T16:20:15Z | tokyo-score-0-c7c617bad8d65030.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | … | … |
| 2026-12-18T16:20:15Z | tokyo-score-0-c7c617bad8d65030.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | 1961 | 3ec372d464edb961b44993df2d60b84dbd40829611600bd411bc05419a082796 |
| 2026-12-18T16:20:15Z | tokyo-score-1-b6e99c3823fbab8a.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | … | … |
| 2026-12-18T16:20:15Z | tokyo-score-1-b6e99c3823fbab8a.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | 1961 | 45cd389951c2e8e232cd23f5d922feefab8494539b41f7463828413e6d975601 |
| 2026-12-18T16:20:15Z | tokyo-save-0-c250b4f89b366005.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | … | … |
| 2026-12-18T16:20:15Z | tokyo-save-0-c250b4f89b366005.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | 1961 | 572a22caa634ab65e7c178619789ce386e804e1dfeeaad2132231ea834afc03c |
| 2026-12-18T16:20:15Z | tokyo-save-1-4297a4f017537c9b.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | … | … |
| 2026-12-18T16:20:15Z | tokyo-save-1-4297a4f017537c9b.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | 1961 | cff02b5af4fffaf55e580159e8213de4b7e3f36dddfcda78235c3a568e806492 |
| 2026-12-18T16:20:15Z | tokyo-miss-0-9dd24c5263d8d81a.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | … | … |
| 2026-12-18T16:20:15Z | tokyo-miss-0-9dd24c5263d8d81a.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | 1961 | 0599bb576352ef3a57f64544ad15d0499416d03a94ff6ba962da008467c4edac |
| 2026-12-18T16:20:15Z | tokyo-miss-1-3ad727e29b63882f.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | … | … |
| 2026-12-18T16:20:15Z | tokyo-miss-1-3ad727e29b63882f.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | 1961 | e37f3e330c5ba4777d87410c78cd0386b4058069fd82790c1e0579dc8acb60d7 |
| 2026-12-18T16:20:15Z | tokyo-special-0-80ee520b7922e0bc.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | … | … |
| 2026-12-18T16:20:15Z | tokyo-special-0-80ee520b7922e0bc.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | 1961 | 995cc6002e11ca700e9d12839c86c9bc513b65532d5369070193836ffc66dfb6 |
| 2026-12-18T16:20:15Z | tokyo-special-1-6a972fb4d343d283.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | … | … |
| 2026-12-18T16:20:15Z | tokyo-special-1-6a972fb4d343d283.mp3 | Ryusei - Deep, Energetic & Warm Host | 0 | 1961 | 1961 | c0b4b5f6c17844274c1bf9fe705bd3e969e1b2f9b7f3e4bcc0b261939d85c997 |
| 2026-12-18T16:22:42Z | tokyo-miss-2-30dd3b5ffaf25cba.mp3 | Ayayan - Calm, Low & Expressive | 7 | 1961 | … | … |
| 2026-12-18T16:22:42Z | tokyo-miss-2-30dd3b5ffaf25cba.mp3 | Ayayan - Calm, Low & Expressive | 7 | 1961 | 1968 | 8fa751a2aac6561ec66f5ca22aac59d93ed886628b559b7e5b97079ac307a5b3 |

## Effets (prompt 7)

Les effets visuels de [src/vfx](../src/vfx) demandent leurs sons par `ctx.cue(SON.x, positionX, niveau)`. La palette est dans [vfx/sons.ts](../src/vfx/sons.ts), les niveaux mesurés dans [mixage.md](mixage.md#effets-prompt-7). Tout est synthétisé par Web Audio sur la piste Effets : aucun fichier, aucune voix, aucun crédit consommé.

### Carte : événement → sons joués

« Existant » : joué par [sound.ts](../src/sound.ts) ou [specials/sound.ts](../src/specials/sound.ts) à l'image de l'événement. « Effet » : demandé par une famille d'effets, joué à la mise à jour audio suivante (une image).

| Événement | Existant | Effet (niveau demandé) | Demandé par |
| --- | --- | --- | --- |
| Frappe ordinaire (`kick`) | `strike(1)`, cri de frappe | — | — |
| Frappe puissante (`kick` à 17,5 m/s ou plus) | `strike(1)`, cri de frappe | `SON.frappe` (0,7) | jeu |
| Passe (`pass`) | `strike(0,59)` | — | — |
| Tacle glissé réussi (`tackle`) | cri d'effort, `strike(0,37)`, bruit 1 540 Hz | — | — |
| Duel gagné debout, interception, frappe contrée (`tackle`) | les mêmes | `SON.contact` (0,6) | jeu |
| Arrêt en jeu (`save`) | `strike(0,36)`, bruit 950 Hz | `SON.contact` (0,5), sauf arrêt d'une spéciale | jeu |
| Montant, transversale (`post`) | `strike(0,46)`, trois partiels métalliques | — | — |
| Esquive (`dodge`) | bruit 1 750 Hz, note 275 → 530 Hz | — | — |
| Geste technique réussi (`trick`) | — | `SON.geste` (1) | jeu |
| Petit combo réussi (`combo`) | — | `SON.combo` (1) | jeu |
| Départ de combo d'équipe (`rush`) | 1 à 5 impulsions du club, réaction de tribune | `SON.equipe` (0,6) | jeu |
| Charge d'une spéciale (18 % et plus) | 1 à 5 notes montantes de la spéciale | — | — |
| Départ d'une spéciale de champ (`boost`) | souffle du vol 1 300 Hz, cri d'effort ou bruit de frappe | `SON.depart` (1 ; 0,7 pour un dribble) | spéciales |
| Départ d'une spéciale de gardien (`boost`) | souffle du vol, cri d'effort | `SON.gardien` (1 ; 0,8 pour la relance) | spéciales |
| Arrivée d'une spéciale (fin du vol) | le son de ce qu'elle touche : filet, arrêt, montant | `SON.arrivee` (1 ; 0,6 au sol ou reçue ; 0,5 pour une relance) | spéciales |
| But (`goal`) | bruit du filet 3 560 Hz, cri de joie, motif musical, réaction « score » | `SON.but` (1) au contact du filet, `SON.tribune` (0,45 à 0,75) avec la tribune, `SON.bandeau` (1) à 0,43 s | buts, interface |
| Penalty sifflé (`penalty`) | sifflet, réaction « chance », trois notes de tribune | `SON.tension` (0,7 puis 1) | penalties |
| Frappe du penalty | `strike(1)`, cri | `SON.frappe` (0,9) | penalties |
| Arrêt du penalty (`save`) | `strike(0,36)`, bruit 950 Hz, note 138 → 54 Hz, bruit 1 680 Hz | `SON.contact` (selon l'arrêt) | penalties |
| But sur penalty | filet, cri de joie, motif | `SON.but` (1) | penalties |
| Ballon sorti (`out`), fin (`end`) | sifflet, triple sifflet | — | — |
| Bandeau d'équipe, carte de spéciale | — | aucun : leurs moments sonnent déjà | — |

Ce relevé a été fait dans le code des familles le 18 décembre 2026 (`grep -rn "cue(" src/vfx/familles`).

### Ce qui empêche l'empilement

- Aucun accent ne reprend le grave d'une frappe : `SON.frappe` ne descend pas sous 250 Hz, `SON.contact` s'arrête à 170 Hz avec un corps trois fois plus court que `strike`.
- Le même son demandé deux fois dans la même image, ou à moins de 0,12 s, n'est joué qu'une fois : deux familles peuvent réagir au même arrêt ou au même but.
- Quatre sons d'effets différents au plus par image ; les suivants sont abandonnés, pas reportés.
- Un niveau demandé au-dessus de 1 est ramené à 1.
- Retiré du mixeur : la note montante du départ de spéciale (175 → 740 Hz). Baissé : le souffle du vol, de 0,18 à 0,12.

### Variation

Chaque son a un compteur qui parcourt sept hauteurs entre −4,5 % et +4,5 %. Deux sons identiques de suite ne sont jamais à la même hauteur. Aucun hasard n'intervient : ni `Math.random`, ni le générateur du match.

### Vérifications

`node --experimental-strip-types --test tests/vfx-sons.test.mjs` : une recette par identifiant, plafonds de niveau et de durée, variation sans hasard, doublons, file vidée quand le son est coupé, retard d'une image, passage par la piste Effets. Les niveaux réels se mesurent avec `node scripts/effets/interface-sons.mjs --md`.
