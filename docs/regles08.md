# Duels et touches

## Décisions

La portée du pied de 1,13 m vient de `eb0c03a`, dernière version précédant la refonte des tacles. On teste le segment entre le défenseur et le ballon avant de séparer les joueurs. Un porteur qui fait écran garde le ballon, même devant la glissade longue. La récupération de 1,06 s empêche de gagner la balle au pas suivant par simple proximité. Après une déviation, les 520 ms de reprise d’appui du porteur laissent la balle repartir.

Le changement de joueur étant disponible en possession, le bouton sert à esquiver sans ajouter un bouton tactile. La même commande déclenche un saut devant la glissade, un crochet face au geste debout. Pour que la réaction soit accessible sans rendre le porteur invulnérable, la fenêtre passe de 250 à 200 puis 150 ms avec la difficulté. Le démarrage du sprint en course, sa fin ou un freinage net déclenchent aussi cette fenêtre.

À la touche, le réglage de la [simulation](simulation.md) conserve les 480 ms du geste. Les pieds visent deux points fixes derrière la ligne. La flexion du bassin de 7,7 cm rend l’armé lisible. La flèche indique le partenaire visé et le tir privilégie la profondeur. La sélection reste verrouillée pendant l’armé pour éviter une erreur quand le stick revient au neutre.

## Rejouer les contrôles

- `node --experimental-strip-types --test tests/tacles.test.mjs tests/touches.test.mjs` mesure les contacts, les esquives, les deux appuis, les appels et les réceptions. Les tests de pose vérifient les prises des deux mains.
- `PETIT_GOAL_SOAK=1 npm test` ajoute la campagne de 180 matchs. À chaque image elle contrôle aussi les effectifs, les événements interdits et le temps passé en touche.
- Les 24 graines de 1000 à 1023 ont de nouveaux journaux d’événements. La suppression des interruptions et les courses d’appel modifient les trajectoires et donc la suite des rencontres, y compris lors du contrôle sans tacle. Les journaux historiques restent archivés.

```sh
node --experimental-strip-types scripts/reference.mjs > tests/fixtures/biyem-080.json
node --experimental-strip-types scripts/reference.mjs --neutral > tests/fixtures/no-lunges-080.json
```

Pendant la campagne, un joueur sans commande en individuel ramenait souvent la balle au lanceur immobile, le long de la ligne. Une nouvelle glissade la ressortait aussitôt. Le choix automatique privilégie désormais le partenaire le plus libre après le compte à rebours. Après un arrêt, le gardien autonome cherche aussi un appui plus court si sa première cible est le joueur humain immobile à plus de 14,5 m et qu’il n’a pas demandé la balle. Une demande explicite reste prioritaire.

Le protocole passe à 3 pour empêcher une ancienne version d’interpréter les octets de l’esquive et de la cible de touche comme des informations disciplinaires. L’en-tête et la taille des instantanés restent inchangés.
