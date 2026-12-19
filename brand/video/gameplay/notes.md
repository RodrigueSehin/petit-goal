# Petit Goal · Le foot de quartier, en plus grand

Film du 19 décembre 2026. La première frappe de LN ouvre le film chez lui. Quand il revient sur le même terrain, il reste moins de trois secondes au chrono, le score est de 1–1 et le prochain but vaut la coupe. La musique se retire pour laisser entendre le pied, puis le filet.

[Voir les 38 plans](planches/00-ensemble.jpg) · [Découpage à l’image près](decoupage.md) · [Mise en place et commandes](plans.json) · [Relecture](relecture.md)

## Exports

Les deux MP4 durent 68 secondes, soit 4 080 images à 60 i/s. Image 16:9, H.264 High, YUV 4:2:0 BT.709, son AAC stéréo 48 kHz, index au début. Les copies des Téléchargements ont été comparées octet par octet aux fichiers du studio.

| Fichier | Octets | SHA-256 |
| --- | ---: | --- |
| Master 3 840 × 2 160 | 914 066 489 | `c68e05f69caa3ed5ddb360d37c879a9268001e288b7bfb0a41f502f95ec267ec` |
| [Version 2 560 × 1 440](petit-goal-trailer-1440p.mp4) | 88 527 603 | `ce94ba47d9184b1a03a3aaf056a24b31934a0bf8b3037bc7016f20d873188cfe` |

Le master local reste dans `/Users/lndev/Desktop/LN/Perso/petit-goal/brand/video/gameplay/master/petit-goal-trailer-4k.mp4`. Les deux copies sont dans `/Users/lndev/Downloads/`. Git ignore le master, les neuf extraits 1080p et les prises PNG. L’[affiche 4K](poster.jpg) est l’image 3 890. Le capitaine a levé le socle au-dessus du visage et ses deux partenaires sont en l’air. Treize images plus tôt, la plaque lui cachait les yeux.

## Tournage et montage

Le jeu filmé est celui de main au commit `0aab369`. Les changements ultérieurs du multijoueur et du rendu mobile sont indépendants de ce montage. Toutes les prises viennent d’une simulation neuve. Les anciens films restent disponibles. Le découpage de LN guide les plans et le son. L’enregistrement fourni a servi à observer le rythme du jeu. Aucune de ses images ni de ses pistes n’entre dans le film.

Chromium et Playwright calculent la partie à 120 Hz, en anglais, sur une fenêtre de 1 920 × 1 080 avec un facteur de pixels de 2. Les PNG sont natifs en 4K. Les ombres à 4 096 px, la géométrie du ballon et le léger flou de profondeur sur les plans serrés sont réservés au studio. La qualité Élevée est contrôlée dans chaque rapport de prise. Les plans a02, a06, a10, b04, b06, c01, c02 et d06 emploient la caméra du match et le score seul, soit huit vues de jeu sur 38 plans, signature comprise. Les autres cadres suivent la trajectoire, avec les appuis et la réception visibles dès que possible.

Le [découpage](decoupage.md) donne la raison de chaque choix de club, de terrain, de geste, de pouvoir et d’angle. Onze clubs participent au film. Les dix terrains à l’image justifient le titre « 10 stadiums. ». La traversée de cinq terrains de Kribi à Tokyo dure cinq secondes. Le passage de la lumière chaude aux projecteurs prépare le retour à Chez LN. Les deux variantes A et B, les essais de mouvement et les [mesures des prises](prises/) ont servi à sélectionner les cadres. Le réalisateur a pris le lot D en parallèle des trois autres lots, puis un relecteur indépendant a examiné les deux exports.

- **Ouverture, rue et gestes.** L’appui est visible au bord du premier cadre. Le pied de frappe entre ensuite. Le noir commence à l’image 234 pour tenir l’impact six images. Les trois passes de la rue enchaînent appel, remise et passe dans l’espace. Sur a08, les cheveux cachaient le ballon pendant sept images de la roulette. La quatrième mise en place, plus plongeante, le dégage. L’essai d’accumulation de deux sous-images sur la frappe créait un double trait d’encre. La prise nette garde le sillage plus lisible.
- **Spéciales.** Huit frappes en seize secondes, six buts, un poteau à Rio et un arrêt à Douala. Les trajectoires ont été essayées en simulation avant la prise. Les angles b03 et b04 dégagent le gardien. L’avancement de 1,8 pas par image sur b06 et b07 laisse finir les courbes avant l’emblème. L’angle B montre le S de Tokyo sur les néons.
- **Combos et gardiens.** Le jeu en première intention précède le Triangle du Bloc et Néon. Sur c01 et c02, le départ a été décalé pour garder le contact avant le motif. Le nouvel azimut de c03 dégage le ballon. Pour c07, la prise B, graine 21, commence à l’élan au pas 913 et avance de 1,7 pas par image. Une première prise laissait 0,21 s d’attente immobile.
- **Finale.** Un défenseur masquait la préparation de d07. Son point de départ a changé dans le studio. La première caméra derrière la cage puis le montant sur d09 gênaient la lecture. Le cadre retenu suit le ballon depuis le terrain jusque dans la poche du filet. Le but du 2–1 déclenche le palier décisif à l’image 3 736. Le trio célèbre, puis le capitaine lève la coupe. Le gardien reste hors de la célébration.

Les compositions Remotion de l’ancien film n’étaient pas disponibles dans cet environnement. Node et FFmpeg permettent de monter les plans localement sans dépendance supplémentaire. Les coupes suivent une pulsation à 120 BPM. Le seul éclair blanc couvre les images 3 538 et 3 539. Le contraste à 1,04, la saturation à 1,055 et la légère chaleur commune préservent la lisibilité des nuits. Les titres en Anton blanc bordé d’encre restent à 5 % ou plus des bords pendant 1,5 à 2 secondes. Le logo provient de `src/logo.svg`.

## Contrôle visuel et textes

Les [planches](planches/) donnent six images par partie et une image par plan sur la vue d’ensemble. Le studio vérifie la projection du disque du ballon, la marge aux bords et les rectangles du score et des textes sur les 3 772 images d’action visibles. Sur 1 375 comparaisons, il mesure les pixels du disque dont un canal varie de plus de 40 avec et sans effets. La plus haute moyenne par plan est de 1,52 % et le pic de 32,50 % à Buenos Aires, sous les limites de 15 % et 35 %. Une croix bleue passe brièvement devant une partie du cuir à l’image 1 623. Aucun titre ne le recouvre. Le seul noir détecté est celui de l’ouverture. Aucune immobilité accidentelle détectée sur les deux exports.

Les seuls textes ajoutés sont « Street football. », « Skills. », « 44 specials. », « Team plays. », « Keepers have powers too. », « 10 stadiums. », « PETIT GOAL », « Play in your browser » et « petitgoal.lndev.me ». Le score conserve les chiffres et les noms courts MBOMS, TÊTUS, LISOS, LAMPI, FOXES, FILOUS et N. BELL. Les inscriptions du décor et les noms propres du jeu conservent leur langue, notamment CHEZ LN, CHEZ MADO, VILLA FIORITO, 池袋 et PETIT GOAL · COUPE DES QUARTIERS sur le trophée.

### Défaut du jeu repéré

Lors d’un autre penalty à Naples, la parade projette parfois le ballon anormalement haut. Reproduction dans le studio avec les clubs 8 et 9, graine 17, tir placé au pas 913, u = 0,75, v = 0,66, puissance 0,65 et délai d’une seconde. Après l’arrêt au pas 1 027, la hauteur passe de 1,6 m à 37,4 m au pas 1 140. Cette prise a été écartée. La physique de cette parade reste inchangée. Les autres reprises signalées plus haut concernent le cadrage et les instants de coupe.

## Son

Toutes les prises sont muettes à la source. La partition originale reprend les quatre fréquences du jeu, 330, 412,5, 495 et 660 Hz. Basse, clavier, cordes pincées en contretemps et petites percussions prennent progressivement de la place. Le retrait entre 61,24 et 62,27 s prépare la reprise sur le but. Les chants non verbaux proviennent du générateur de tribune du jeu. Aucune narration ni génération de voix. Les trois seuls bruitages synthétisés sont mesurés isolément à court terme sur trois secondes, silence compris.

| Instant | Son | Raison | Maximum LUFS S |
| --- | --- | --- | ---: |
| 46,900 s | Gants | Marquer la fermeture du Filet de pêcheur de Cédric | −41,9 |
| 61,283 s | Frappe de LN | Faire entendre le contact dans le retrait de la musique | −37,8 |
| 62,350 s | Maille | Prolonger la tension du filet après le but | −54,9 |

FFmpeg, avec ebur128 et astats, mesure sur chaque export −16,0 LUFS intégrés, −2,6 dBTP et −17,10 dB RMS. La plus forte variation sur une demi-seconde hors but est une baisse de 4,8 LU à 61,8 s. La musique seule est en moyenne à −18,28 LUFS S dans la rue et à −15,68 dans les spéciales. La tribune reste entre −28,9 et −27,2 LUFS S et atteint −21,7 au but. Le contrôle de la somme des pistes avant AAC donne un résidu maximal de 1,05 × 10⁻⁷. Les [mesures par seconde](niveaux.csv) commencent à trois secondes pour les fenêtres courtes.

![Niveau momentané, niveau à court terme et tribune sur 68 secondes](niveaux.png)

La [relecture indépendante](relecture.md) a obtenu 52/60. Les flux complets ont été analysés en stéréo et en mono filtré de 250 à 7 000 Hz. L’écoute physique au casque et sur un haut-parleur de téléphone à volume moyen reste à confirmer.

## Refaire les prises

Utiliser le commit du film dans une copie de travail séparée avec Node 22.22.2, Chromium, FFmpeg et les dépendances du projet. Le dossier de travail de cette édition est `/Users/lndev/Documents/Codex/2026-12-18/que/work/film8`. Pour une nouvelle édition, choisir un dossier de prises vide. Depuis la racine du dépôt, avec CHROME_PATH pointant vers le binaire Chromium local, exécuter ces commandes dans l’ordre.

```sh
export W="$PWD/brand/video/gameplay/rushes"
node --experimental-strip-types scripts/tournage/plan8.mjs
node scripts/tournage/capture8.mjs all proof A
node scripts/tournage/capture8.mjs all proof B
node scripts/tournage/capture8.mjs all master selected
node scripts/tournage/cartons8.mjs
node scripts/tournage/prises8.mjs a b c d
node --experimental-strip-types scripts/tournage/mix8.mjs
node scripts/tournage/montage8.mjs master
node scripts/tournage/montage8.mjs web
node scripts/verif-video.mjs --gameplay
node scripts/tournage/planches8.mjs
```

Sur ce Mac, la prise longue a02 a atteint la limite mémoire du navigateur. Reprendre ce plan par tranches avec `for i in 0 100 200; do FROM=$i TO=$((i+100)) node scripts/tournage/capture8.mjs a02 master selected; done`, puis continuer avec `RESUME=1 node scripts/tournage/capture8.mjs all master selected`. Le studio réexécute la simulation depuis le départ pour chaque tranche. Sur un ordinateur sans VideoToolbox, `SOFTWARE=1` sélectionne libx264 pour le master. Les empreintes ci-dessus identifient les exports livrés sur le Mac.
