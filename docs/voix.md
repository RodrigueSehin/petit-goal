# Voix du terrain

Le 18 décembre 2026, quatre prises françaises de la bibliothèque ElevenLabs ont donné vingt répliques courtes, dont dix-neuf sont utilisées en jeu. Elles sont préenregistrées et distribuées depuis [public/voices](../public/voices). La lecture dans le jeu ne consomme aucun crédit de synthèse. Les quatre enregistrements complets restent hors du dépôt.

## Inventaire des répliques

Les textes ci-dessous désignent les intentions. Les durées indiquent le montage avant l’encodage MP3. Un identifiant ne décrit pas nécessairement un événement déjà branché au jeu.

| Fichier MP3 | Voix | Réplique | Durée |
| --- | --- | --- | ---: |
| donne | Abi | Je suis là, donne ! | 1,116 s |
| bien | Abi | Bien joué, ça ! | 0,857 s |
| presse | Abi | Allez, on presse ! | 1,408 s |
| but | Abi | Quel but ! | 0,745 s |
| depart | Tchala | Petit Goal, c’est parti ! | 1,599 s |
| tourne | Tchala | Fais tourner, gars ! | 1,189 s |
| vas | Tchala | Y a personne, vas-y ! | 1,424 s |
| pont | Tchala | Ah, le petit pont ! | 1,261 s |
| tire | Steve | Vas-y, tire ! | 0,744 s |
| derriere | Steve | Derrière ! | 0,667 s |
| ici | Steve | Ici ! | 0,511 s |
| deux | Steve | Deux-zéro, on sort ! | 1,277 s |
| poteau | Steve | Ah, le poteau ! | 0,781 s |
| dedans | Steve | C’est dedans ! | 0,590 s |
| repart | Steve | On repart ! | 0,701 s |
| sante | Steve | La santé ! | 0,645 s |
| attention | Steve | Attention ! | 0,825 s |
| frappe | Steve | Quelle frappe ! | 0,760 s |
| gagne | Steve | On a gagné ! | 0,847 s |
| fini | Steve | C’est fini ! | 0,829 s |

Les noms affichés pour les prises sont « Abi - Gentle & Expressive », « Tchala - African French Social Media » et « Steve - Calm, Natural ». Les exports ont été effectués avec les paramètres inscrits dans les noms d’origine, suffixe `pvc_sp100_s50_sb75_se0_b_m2.mp3`. Les fichiers préparés pour le jeu n’embarquent ni les métadonnées du compte ni une clé API.

## Refaire le montage

[Le script de découpage](../scripts/voices.py) utilise Python 3 et la commande FFmpeg avec libmp3lame. Le traitement a été vérifié avec FFmpeg 8.0.1. Depuis la racine du jeu, si les quatre prises restent dans le dossier de téléchargement du Mac, lancer la commande suivante.

```sh
python3 scripts/voices.py "$HOME/Downloads"
```

Le script cherche les quatre exports correspondants par nom et empreinte SHA-256. Il arrête le montage si une prise diffère, car les secondes de coupe seraient alors inexactes. Il prépare toutes les répliques dans un dossier temporaire avant de remplacer les MP3 du jeu. Il ne transmet rien à un service distant.

1. Les repères ont été choisis à l’écoute et vérifiés avec la détection de silence de FFmpeg. Les pauses naturelles à l’intérieur d’une phrase restent audibles.
2. Un filtre passe-haut réduit le souffle grave. La prise de Steve reçoit deux passes à 131 Hz pour atténuer un bruit basse fréquence au début de l’enregistrement.
3. Des fondus de 10 ms à l’entrée et de 29 ms à la sortie évitent les clics.
4. Le script mesure le niveau de chaque extrait, ajuste le gain vers -18,5 LUFS et limite les crêtes. Il mesure ensuite le MP3 décodé pour contrôler le résultat après compression. Le complément de silence utilisé pour mesurer les appels très courts reste hors des fichiers.
5. Les exports sont en mono à 44,1 kHz et 112 kbit/s. Les mesures de la deuxième édition vont de -21,63 à -18,47 LUFS. La crête maximale est de -2,70 dBTP.

## Écoute et suite

Les syllabes initiales de « Poteau ! » et la finale de « Tire ! » manquaient de netteté. La deuxième prise de Steve les remplace par deux appels mieux articulés. Les voix sont synthétiques, sans clonage de joueur. La fiche de Steve mentionne un accent camerounais, les deux autres un français africain, dont un profil d’Afrique de l’Ouest. Le résultat doit encore être évalué localement, notamment l’intensité des réactions. Abi est la voix féminine. Steve et Tchala sont les deux voix masculines. Ces appels représentent le terrain et ses abords, sans prétendre doubler chacun des six personnages.

## Génération et droits

Eleven Multilingual v2 dans le navigateur, quatre générations de 77, 101, 119 et 103 caractères, soit 400 crédits débités au total sur le plafond de 2 000. Aucun autre coût de synthèse à la lecture. Le petit pont est réservé à une prochaine version avec détection fiable. Les sources de montage sont les quatre exports du 18 décembre 2026 à 09 h 11 min 02, 09 h 11 min 47, 09 h 12 min 14 et 09 h 19 min 42, d’après les noms de fichiers, dans Téléchargements. Leur empreinte est dans le script.

Les extraits sont en ligne. Les droits attachés au compte et aux voix à la date de production restent à vérifier. Archiver les justificatifs hors du dépôt. Voir [conditions ElevenLabs](https://elevenlabs.io/terms-of-use) et [bibliothèque](https://elevenlabs.io/voice-library). La licence du projet ne remplace pas celles des tiers.
