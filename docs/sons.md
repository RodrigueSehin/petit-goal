# Sons et réactions des tribunes · 0.8

Le match démarre en silence. Le haut-parleur active le son. Dans **Commandes → Ambiance sonore**, les pistes **Public** et **Effets** démarrent à 100 % de leur mixage, la **Musique** à 0 %. Le navigateur peut mémoriser ces niveaux. Les bulles restent réservées aux tribunes, y compris en mode muet.

## Ce que l’on entend

- Les joueurs émettent un souffle d’effort, un cri bref à la frappe et un cri de joie sans parole. Leurs anciens appels, leurs 20 MP3, les scripts de montage et de synchronisation labiale et les phrases des 44 spéciales ont été retirés. Les appuis, impacts et sifflets restent sur la piste Effets.
- Les spectateurs réagissent à une occasion, à un but, à une parade, à un raté ou à une spéciale réussie. Une occasion correspond à une entrée dans la zone dangereuse ou à une frappe. En cas de but, le camp du buteur exulte et l’autre se tait. Un arrêt revient au camp du gardien, même après un renvoi du poing. Un « oh » collectif vient du camp qui manque la cible. Une parade suivie du signal de fin de penalty ne produit pas un second « oh ».
- La seule activation d’une spéciale ne suffit pas. Le jeu attend le contrôle de la passe, l’esquive ou la fin du dribble en possession, ou la récupération sur un geste défensif. Un but et une parade ont priorité sur le geste qui les a produits.
- Le [mixeur](../src/sound.ts) attend de 0,2 à 0,5 s avant la première voix. Les voix secondaires entrent dans les 96 ms suivantes. Chaque groupe suit la projection de sa tribune sur l’axe droit de la caméra, y compris lorsque la caméra tourne. Le premier camp occupe la moitié de terrain à x négatif. Le texte suit une tête de son camp, avec la mention Public si ce groupe est hors champ.

## Les prises à préparer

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

**État livré le 18 décembre 2026.** Les textes sont disponibles et les sons provisoires sont jouables. Le [synthétiseur local](../src/terrace.ts) crée des chœurs sans mots, dont un « oh » descendant pour le raté. Il conserve les tampons du stade courant en mémoire. Aucun appel au service vocal, aucune voix système et aucun MP3 de joueur. Les prises régionales parlées restent à générer et à valider à l’écoute avec des locuteurs. La sélection de voix standard privilégie les langues et accents disponibles. Elle ne garantit pas l’accent d’un quartier, ni le rendu du napolitain ou du camfranglais.

## Génération facultative et cache

Depuis la racine du jeu, sous Node 22.22.2, lancer la simulation hors ligne avec cette commande.

```sh
npm run voices -- --dry-run
```

Pour générer, placer `ELEVENLABS_API_KEY` dans `.env.local` à la racine ou dans l’environnement du terminal et lancer `npm run voices`. Sans clé, le script présente seulement le décompte local. Ne jamais mettre cette clé dans le client du jeu. Les accès nécessaires sont la lecture de l’abonnement, la lecture des voix et la synthèse de texte. Le script ne modifie aucun abonnement et n’effectue aucun achat.

Le [script](../scripts/voices.mjs) consulte le [compteur du compte](https://elevenlabs.io/docs/api-reference/user/subscription/get), sélectionne parmi les [voix standard](https://elevenlabs.io/docs/api-reference/voices/search), puis utilise [Eleven Flash v2.5](https://elevenlabs.io/docs/api-reference/text-to-speech/convert) en MP3 mono à 44,1 kHz et 128 kbit/s. Il privilégie le registre local dans les métadonnées disponibles et force le code de langue sur deux lettres. Les [tarifs publiés](https://elevenlabs.io/pricing) indiquent 0,5 crédit par caractère pour Flash par API. La réservation prudente compte un crédit par caractère, ponctuation et espaces compris. Les voix partagées à tarif variable sont exclues.

- **Plafond absolu du projet** de 2 000 crédits. Les quatre générations de la version précédente avaient consommé 77 + 101 + 119 + 103 = 400 crédits. Il reste au plus 1 600 crédits. Le lot complet de 1 307 caractères réserve au maximum 1 307 crédits supplémentaires, soit 1 707 au cumul avant tout autre travail dans le projet.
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

### Registre du générateur Flash v2.5

<!-- registre-tribunes-v1 -->
| Date UTC | Prise | Voix | Réserve | Avant | Après | SHA-256 |
| --- | --- | --- | ---: | ---: | ---: | --- |
