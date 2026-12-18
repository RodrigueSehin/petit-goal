# Le quartier s’allume · carnet de tournage

## Choix de réalisation

Le jeu part de la révision c0f33eb sur main. Les combos, les spéciales de champ et de gardien, les ramasseurs de balle et les dix stades sont là. Aucun plan de remplacement pour une fonction absente du prompt 4. Le jeu livré et ses règles sont inchangés.

Les 28 premières secondes de la capture locale de 31,40 s ont servi à repérer les changements de point de vue, les temps forts et la place du son. Le retour au début est écarté. Le micro de la référence contient surtout du souffle. Aucun fichier de la référence n’entre dans le montage.

Chez Mado à Biyem-Assi donne une unité de lieu au départ et à la fin du film. Aïcha ouvre le film près du gazon. Après le match vu du dessus et la volée au poteau, le grand pont, le tacle, le Triangle du Bloc puis le Tonnerre s’enchaînent en 57 images chacun. La démonstration du chapitre Combos démarre après 348 pas de préparation pour montrer le geste complet. Thierry puis Brice illustrent deux arrêts différents. Deux motos et le métro rythment le passage à Douala, Paris et Rio. Le dernier tir vient de LN. Les Mboms du Bloc marquent contre les Têtus du Carrefour. La célébration garde les trois joueurs de champ.

Le kit de marque contient déjà les deux cadrages du duel de Chez Mado. Les originaux sans texte, `scripts/brand/youtube.webp` et `scripts/brand/partage.webp`, portent la signature finale avec `src/logo.svg`. La carte BUT reprend le vert et le rouge des deux clubs, les polices Anton et Barlow Condensed et le ballon du O. Les effets de montage sont dessinés en SVG avec des positions calculées pour chaque image. Trois volets de quatorze images, trois salves de 54 rayons et un flash blanc de deux images accompagnent les raccords. Le bleu nuit occupe les images 1570 à 1572. L’adresse apparaît à l’image 1650.

## Refaire les prises

Depuis la racine du jeu avec les dépendances installées, Chromium de Playwright et Node 22.22.2, lancer les commandes suivantes. `CHROME_PATH` permet de choisir un autre exécutable local. Prévoir environ 10 Go pour les deux suites de PNG.

```sh
node scripts/tournage.mjs 16x9
node scripts/tournage.mjs 9x16
node --experimental-strip-types brand/video/audio/mixage.mjs
```

Un second argument comme `peno,filet` limite la sélection. Un troisième argument `essai` réduit la définition et le nombre de captures. `planche` relit les PNG. `controle` rejoue les plans dans un répertoire temporaire et compare les canaux au tournage conservé. `REPRISE=1` permet de repartir des prises terminées. Le serveur du studio est limité à la boucle locale. Un greffon Vite réservé à ce script donne la main au plateau au démarrage avec `?tournage`. Le test inspecte le build en mémoire et les fichiers textuels de dist. Aucun ajout à la production.

Les deux rendus ont 25 plans dont 20 prises du jeu, soit 1 452 PNG par format. Chromium travaille en 1280 × 720 à facteur 2 ou en 360 × 640 tactile à facteur 4. Les rushes mesurent respectivement 2560 × 1440 et 1440 × 2560. Le moteur calcule deux pas de 1/120 s par image. Le plan du filet avance d’un pas toutes les deux images. La courbe du ballon, la rotation et la déformation sont évaluées à 240 Hz pour le ralenti. La caméra utilise la profondeur de champ de CameraFrame, quatre échantillons d’anticrénelage et des ombres de 4096 px. Les plans de jeu reprennent les touches et les commandes de Match et Charge. Le plateau fixe les placements, la disponibilité de la spéciale et la graine avant l’action.

Dans le match les passes sont enregistrées aux pas 12, 94 et 260, le dribble au pas 206. La combinaison part de la commande d’équipe, puis le moteur déclenche la frappe. L’arrêt du penalty en mode rapide `?penos=1` est enregistré au pas 1027. L’angle a été repris pour dégager la ligne de tir. Le menu attend la fermeture de la fenêtre duo avant de sélectionner Entraînement. Les prises de nuit et de tacle ont été refaites pour laisser le ballon visible derrière le premier plan.

Les dialogues Wi-Fi sont ceux du jeu dans deux contextes Chromium. Le registre de salles est simulé en local avec le code PG73LN. Aucun adversaire distant ni publication de salle. Le film montre la création et la recherche, sans attester une partie réseau entre deux appareils physiques. Les deux écrans sont rapprochés avec Sharp et animés au montage. En portrait, le menu, l’entraînement et le match conservent le HUD tactile et une marge de lecture sur un fond issu de la même prise.

La première relecture a montré que la volée effleurait le bord supérieur à 6,73 s. La cible de la caméra est remontée pendant le passage du ballon. Le ralenti révélait aussi les marches de la texture originale de 512 × 256. Pour la volée et le filet, le studio échantillonne le même dessin en 4096 × 2048 sur une sphère de 96 bandes de latitude et 144 de longitude. Le calque de poussière du tacle est calculé sur un canevas 2D en mémoire pour éliminer de petits écarts d’arrondi du processeur graphique. Une seconde capture complète des plans volee, tacle et filet dans les deux formats a donné 296 images identiques au pixel près sur ce Mac.

## Montage et son

Les compositions `PetitGoal16x9` et `PetitGoal9x16` se trouvent dans `release-reel/petit-goal/`. La commande `node petit-goal/render.mjs` y contrôle la concordance de plans.json avec le jeu et lit les suites locales. Le README du montage donne les chemins à configurer. Le dépôt release-reel pointe vers launch-videos. Sa branche distante de départ était master. La branche main du montage part de la révision publiée 69bb8995 dans un répertoire de travail séparé. Les travaux privés en attente sur master sont restés à part.

Remotion encode la vidéo H.264. FFmpeg permet de garder le master stéréo à 48 kHz sans rééchantillonnage par le navigateur, de le coder en AAC à 256 kbit/s et de placer l’index au début du MP4. Les outils étaient déjà présents dans les projets ou sur le Mac. Aucun paquet ajouté. Aucun crédit de génération consommé.

La musique suit le motif 330, 412,5, 495 et 660 Hz du jeu à un tempo de 120 à 126,32 BPM. Le menu est silencieux dans le jeu, les notes marquent les sélections. Les seuls chants viennent des tribunes du jeu. Aucune voix de joueur ni voix off. La musique se coupe à 21,8 s, le souffle reste seul de 22,32 à 22,80 s, le motif revient à 23,5 s. Les quatorze plans d’action avant la coupure ont un écart mesuré de 8,99 à 9,00 dB entre effets et musique. Les [mesures du mixage](audio/mesures.md) détaillent les pistes et la pondération.

## Contrôle des fichiers

Lancer `npm run build`, `npm test`, puis `node scripts/verif-video.mjs` avec ffmpeg et ffprobe disponibles. Les dimensions, le profil, l’ordre des boîtes MP4 et les relevés image et son sont dans [controle.json](controle.json). L’inventaire des 49 visuels de marque et celui des films sont testés séparément pour que les rushes temporaires ne faussent pas le décompte.

Les deux exports durent 29,000 s, 1 740 images à 60 i/s, H.264 High 4:2:0 et AAC stéréo. Le filtre loudnorm mesure −14,00 LUFS et −2,21 dBTP sur le WAV, −14,04 LUFS et −1,97 dBTP sur chacun des MP4. Les tribunes isolées culminent à −3,31 dBTP. Pas de noir ni de gel détectés. Les 24 raccords prévus ont été retrouvés. La caméra du jeu ajoute une coupe à 12,167 s pendant la démonstration. Les changements d’écran du menu à l’ouverture et à la fermeture du dialogue sont consignés à part. Les deux affiches sont extraites de l’image 1450.

Le build et les 415 tests passent sur la copie de travail finale. La [relecture indépendante](relecture.md) valide les dix critères au deuxième passage.

| Film | Poids en octets | Empreinte SHA-256 |
|---|---:|---|
| [Paysage](petit-goal-presentation-16x9.mp4) | 41 954 538 | `66873ad6d9dbae5d4c32697d351500cbb0c6a4530446c0d9cf35418cfbe877e4` |
| [Portrait](petit-goal-presentation-9x16.mp4) | 41 260 740 | `9b4a7ccdf03d1aa8e5966272029185c2bfc96c1d5fdde60d13c3aca6f012c151` |
