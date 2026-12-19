# Relecture des effets de Petit Goal, tour 2

Relecteur sans contexte de développement. Je n'ai pas lu le code ni la relecture du tour 1. J'ai lu `docs/effets.md` (Direction, système, caméra), la liste « Corrections faites avant le tour 2 » de `docs/relecture.md` et la section « Effets (prompt 7) » de `docs/mixage.md`. Images extraites des clips avec ffmpeg, puis regardées en mosaïques. Le numéro écrit sur chaque vignette est celui de l'image du clip, à 30 images par seconde. La plupart des mosaïques sont recadrées au centre (480 × 270 à l'échelle 1:1) pour voir les effets à leur taille réelle en 960 × 540.

## Fraîcheur des fichiers (repère : 19 déc. 2026, 00 h 55)

- **Palier A « après »** : refait entre 00 h 56 et 02 h 03, donc corrections comprises. **Exceptions :** `gestes/feinte-de-frappe-reussi` (00 h 44) et `gestes/petit-pont-reussi` (00 h 43) sont plus anciens et ne contiennent pas les corrections.
- **Palier B** (vue trois quarts et 390 × 844) : les 21 clips datent de 00 h 32 à 00 h 54. **Ils ne contiennent pas les corrections.** Il en manque 3 sur 24 : `jeu/penalty-arrete`, `telephone/penalty-marque` et `telephone/penalty-arrete`.
- **Palier C** (1920 × 1080) : il n'y a que 3 clips sur 8. `jour/thunder` (00 h 48) et `nuit/thunder` (00 h 51) sont plus anciens que les corrections. `jour/but-combo-equipe` (00 h 55 min 31 s) est à la limite et sort du même lot. Je le considère comme non corrigé. Il manque `arret` et `penalty-marque` (jour et nuit) et `but-combo-equipe` de nuit.
- **« Avant »** : il n'y a que les 36 spéciales et `correspondance` (palier A). Les gestes ordinaires, les buts, les penalties, l'interface et les paliers B et C n'ont pas de version « avant ».
- **Images des stades** : `apres/stades/` et `avant/stades/` sont absents. Je n'ai pas pu juger les dix stades.
- **Planche des 44 spéciales** et version en gris : datées du 18 déc. à 20 h 52. Elles sont donc antérieures aux corrections, et probablement au tour 1.
- **`apres/couverture.json`** (le récapitulatif) date de 00 h 45, avant les corrections. J'ai utilisé à la place le champ `couverture` des `.json` de chaque clip, qui sont à jour.
- Planches `apres/planches` : toutes sont à jour, sauf `but-decisif.webp` (00 h 45).

## Ce que j'ai vu (28 clips, 1 planche, 4 images de couverture)

| # | Clip | Stade, heure, vue | Images vues |
|---|---|---|---|
| 1 | apres/A/ordinaires/frappe-puissante | douala nuit, dessus | 0–15 plein cadre, 18–33 recadré |
| 2 | apres/A/ordinaires/poteau | tokyo nuit | 26–41 |
| 3 | apres/A/ordinaires/transversale | london jour | 28–43 |
| 4 | apres/A/ordinaires/arret | rio nuit | 25–40 |
| 5 | apres/A/ordinaires/tacle | biyem jour | 8–23, puis 13–20 agrandi deux fois |
| 6 | apres/A/petits-combos/une-deux | london jour | 24–54, une image sur deux |
| 7 | apres/A/gestes/crochet-reussi | london nuit | 9–39, une image sur deux |
| 8 | apres/A/gestes/crochet (tentative) | kribi nuit | 9–39, une image sur deux |
| 9–10 | avant + apres/A/speciales/thunder | douala jour | 26–54, une image sur quatre |
| 11–12 | avant + apres/A/speciales/drive | rio jour | 26–54, une image sur quatre, plus l'image de couverture |
| 13–14 | avant + apres/A/speciales/grip (gardien) | douala nuit | 28–56, une image sur quatre |
| 15–16 | avant + apres/A/speciales/magnet (gardien) | tokyo jour | 28–56, une image sur quatre |
| 17 | apres/A/speciales/spiral | tokyo nuit | 25–70, une image sur trois |
| 18 | apres/A/speciales/wall (passe) | kribi nuit | 25–70, une image sur trois |
| 19–20 | avant + apres/A/combos-equipe/correspondance | london nuit | 24–54, une image sur deux |
| 21 | apres/A/combos-equipe/triangle | rio nuit | 10–70, une image sur quatre |
| 22 | apres/A/buts/but-ordinaire, avec célébration | biyem nuit | 10–100, une image sur six, plein cadre |
| 23 | apres/A/penalties/penalty-arrete | tokyo jour | 62–84, une image sur deux |
| 24 | apres/A/penalties/penalty-poteau | london nuit | 64–79 |
| 25 | apres/A/interface/reduit-speciale | tokyo jour | 26–49, une image sur trois |
| 26 | apres/B/jeu/thunder (trois quarts, **non corrigé**) | paris nuit | 26–56, une image sur deux |
| 27 | apres/B/telephone/frappe-puissante (390 × 844, **non corrigé**) | buenos jour | 19–33, une image sur deux |
| 28 | apres/C/nuit/thunder (1920 × 1080, **non corrigé**) | naples nuit | 26–54, une image sur quatre, quart central |

Autres images : `passes/speciales/planche-44-gris.webp` (ancienne) et `apres/couverture/A/speciales/{drive,sole}.webp`. J'ai aussi lu le champ `couverture` des 141 `.json`.

Pas vus : les buts sur spéciale, sur combo d'équipe et décisif, les autres célébrations, `penalty-marque`, `reduit-but`, les bulles et la jauge, et le palier B en 390 × 844 des combos et des gardiens. Je ne note donc pas les buts au-delà du but ordinaire.

## Notes

| # | Critère | Note |
|---|---|---|
| 1 | Les moments forts se sentent | **3** |
| 2 | Ballon et joueurs visibles pendant le jeu | **3** |
| 3 | Un seul style, cohérent avec le dessin | **4** |
| 4 | Chaque spéciale se reconnaît sans couleur | **3** (planche ancienne) |
| 5 | Minutage net | **4** |
| 6 | Hiérarchie juste | **4** |
| 7 | Son (d'après les mesures, non écouté) | **4** (sur le papier) |
| 8 | Confort et option de réduction | **3** (partiel : secousse invisible sur des images fixes) |
| 9 | Lisible sur téléphone et en vue de dessus | **2** (clips téléphone non corrigés) |
| 10 | Aussi beau la nuit que le jour, tous stades | **3** |
| 11 | Fluide | **4** |

## Preuves et corrections, critère par critère

### 1. Les moments forts se sentent (3)
Preuves :
- **Spéciales et combos d'équipe : nettement plus forts qu'avant.** Dans `thunder` après, la marque éclair au sol est visible dès 26–30, un anneau éclate autour du tireur à 34, puis un sillage en zigzag suit le ballon de 34 à 46. Dans `correspondance` après, des anneaux orange avec un motif de rails apparaissent sous les trois relais de 24 à 54 ; avant, il n'y avait qu'une petite échelle à 24–34.
- **But ordinaire : la réussite du lot.** À 34, une étoile encrée et un anneau cerclent le ballon dans le filet. Le bandeau « DEDANS ! » arrive à 46. Les confettis de 52 à 100 restent derrière le joueur et ne le cachent jamais.
- **Le palier 1 reste trop discret en vue de dessus**, même après agrandissement :
  - `frappe-puissante`, 21–23 : l'étoile mesure environ 30 px dans 960 × 540, à peu près la hauteur d'un joueur. On la voit si on la cherche, sans plus.
  - `transversale`, 36–38 : l'étoile est blanche et fait environ 20 px, sur le sol bleu-gris pâle de London. Elle se confond avec les lignes blanches et le filet.
  - `tacle`, 15–16 : l'étoile est en grande partie cachée sous les deux corps.
- `arret`, 32–34 (anneau autour du gardien puis étoile aux mains) et `poteau`, 34–36 (étoile sur le montant) se lisent mieux.

Corrections :
1. Donner au palier 1 un **contraste de valeur** plutôt que de la taille. Par exemple, une ombre portée ou un cerne sombre doublé sous l'étoile blanche, pour qu'elle se détache des sols pâles (London, lignes blanches).
2. Pour le tacle, poser l'étoile **à côté** du point de contact, du côté opposé à la caméra et au ballon, et non sous les corps.

### 2. Ballon et joueurs visibles (3)
Preuves :
- **Énorme progrès en moyenne.** Pour les spéciales, la couverture du ballon passe de 0,60–1,00 au maximum et 0,09–0,53 en moyenne (avant) à au plus 0,045 en moyenne (après). Dans `grip`, le filet est maintenant au sol, à côté du gardien (48–56), au lieu d'être sur son corps comme avant.
- **Une règle chiffrée reste violée :** `speciales/drive` monte à **0,43** sur le ballon, au-delà du plafond de 0,35. L'image de couverture montre une particule brun-rouge sur la moitié du ballon, juste avant le poteau (44). Ce clip faisait pourtant partie des corrections (sillage coupé au poteau) : la coupe est faite, mais un débris du sillage reste sur le ballon.
- `sole` : **0,29**. L'image de couverture montre une forme cyan entre le ballon et la caméra, aux pieds du joueur. C'est contraire à « rien entre le ballon et la caméra ».
- `tacle`, image 16 : l'étoile est dessinée **sur le ballon** et le masque entièrement. La mesure (une image sur trois) ne la voit pas : le chiffre de 0,039 sous-estime le problème.
- Départ des spéciales : un éclat blanc couvre le bas du corps du tireur (`spiral` à 31, `wall` à 31, environ 60 px). Le rapport dit avoir retiré l'éclair additif. Il reste pourtant un éclat encré opaque sur les jambes pendant 1 à 2 images.
- `penalty-poteau`, 64–67 : un nuage gris de frappe couvre le ballon au départ (0,22). À 71–79, la poussière de réception couvre le torse du gardien.
- Combos d'équipe : à `triangle` 46 et `correspondance` 40–46, deux ou trois anneaux empilés autour du tireur cachent ses jambes au moment de la frappe.

Corrections, par importance :
1. Pour `drive`, faire mourir les débris du sillage dans la zone du ballon (aucune particule à moins d'un rayon du ballon) ou les couper avec le sillage.
2. Pour `sole`, passer la forme du départ derrière le ballon ou au sol.
3. Pour le tacle, même correction qu'au critère 1.
4. Pour le départ des spéciales, poser l'éclat au sol derrière le pied, pas sur les jambes.
5. Pour les combos d'équipe, un seul anneau à la fois sous le tireur : l'anneau du relais précédent s'efface quand le suivant naît.
6. Mesurer la couverture sur **chaque** image autour des événements (±6 images), pas une sur trois.

### 3. Un seul style (4)
Preuves :
- Le même trait d'encre et des aplats en deux tons partout : marques éclair, chevrons de `drive`, filet doré de `grip`, aimants verts de `magnet`, rails de `correspondance`, étoile du poteau et vibration « ((( ))) » de `penalty-poteau` (69–79). Cela va avec les personnages.
- Écarts :
  - Le sillage de `spiral` (37–43) est un ruban fin, pâle et ondulé, presque une fumée. Il ne ressemble pas aux autres sillages, épais et cernés.
  - La poussière de frappe des penalties (64–67) est un nuage gris doux sans trait.
  - Les repères de passe de `une-deux` sont des pastilles floues cyan.

Corrections : cerner et épaissir le ruban de `spiral`. Donner aux nuages de poussière des penalties le même cerne que la poussière en jeu.

### 4. Spéciales reconnaissables sans couleur (3)
Preuves :
- La seule planche en gris disponible date d'avant les corrections (18 déc., 20 h 52).
- Elle montre des glyphes bien distincts pour thunder, drive, skip, cross, wall, rail, grip, punch, magnet, read et lead.
- Mais `stop`, `chip`, `bell`, `arc`, `bowl` et `spoon` sont presque vides ou se réduisent à deux ronds et quelques arcs : sans couleur, on ne les distingue ni entre eux ni d'une passe ordinaire.
- Dans les clips, `thunder`, `drive`, `grip` et `magnet` se reconnaissent par leur marque. `spiral` se reconnaît à sa marque (25), mais pas à son sillage.

Corrections :
1. Refaire la planche (couleur et gris) après les corrections.
2. Donner à `stop`, `chip`, `bell`, `arc`, `bowl` et `spoon` une marque au sol aussi pleine que celle de `wall` ou `rail`, et un motif de sillage lisible en gris.

### 5. Minutage (4)
Preuves :
- Anticipation lisible : la marque de la spéciale apparaît 3 à 4 images avant le départ (`thunder` 26–30, `drive` 26–30).
- Impacts tenus environ 3 images à 30 i/s, soit 6 à 60 i/s, comme le veut la direction : `frappe-puissante` 21–23, `poteau` 34–36.
- La retombée rétrécit (croissants du poteau de 37 à 41). La marque du départ de `wall` a disparu vers 37, ce qui confirme la durée raccourcie à 0,26 s.
- Ce qui traîne :
  - Les anneaux des combos d'équipe restent autour du tireur 0,6 à 0,7 s après la frappe (`correspondance` 36 → 54, `triangle` 40 → 62). C'est environ 0,4 s de jeu une fois le ralenti à 0,6 compté, donc à la limite.
  - Les arcs de poussière de `frappe-puissante` durent encore à 33 (0,4 s).

Correction : faire rétrécir les anneaux de combo d'équipe dès que le ballon part, en 0,3 s.

### 6. Hiérarchie (4)
Preuves :
- `crochet` (tentative) ne laisse qu'une petite poussière (13–17). `crochet-reussi` dessine un glyphe en crochet au sol (19–25). La différence est nette.
- La frappe puissante n'a ni marque ni motif. Les spéciales en ont toujours. Les combos d'équipe ajoutent le motif du club sous les trois relais.
- Les spéciales de gardien restent défensives : filet et aimants autour de la cage, aucun sillage emprunté aux frappes.
- Faiblesse : dans `une-deux`, le « lien » entre les deux joueurs ne se lit pas comme un lien. Il ressemble aux pastilles du repère de passe ordinaire (24–34). Seul l'anneau de réussite (40–46) signale le palier 2.

Correction : dessiner le lien du petit combo comme un trait continu encré entre les deux joueurs, distinct des repères de passe.

### 7. Son (4, d'après les mesures ; je n'ai rien écouté)
D'après `mixage.md` :
- Les accents d'effets sont 12,9 à 32,5 dB sous la crête d'une frappe.
- Ils durent de 0,08 à 0,24 s, sans aucune réduction du compresseur ; le pire empilement donne 0,06 dB.
- La hiérarchie est cohérente : `SON.depart` (−19,3) est plus fort que `SON.frappe` (−24,3) et `SON.geste` (−30,5).

Je n'ai pas pu vérifier que le son part bien à la même image que l'effet.

Point à surveiller : `SON.but` (−33,5) est le plus faible accent de jeu pour le moment le plus fort. Il dépend entièrement du filet et de la tribune.

### 8. Confort (3, partiel)
- Aucun éclair plein écran pendant le jeu dans les clips vus. L'éclair additif du départ a bien disparu (`thunder`, `drive` 30–34).
- Je ne peux pas juger la secousse ni le resserrement sur des images fixes.
- `reduit-speciale` (26–49) garde marques, anneaux et sillage comme prévu. Faute de version non réduite du même clip, je ne peux pas confirmer que la caméra n'a pas bougé.
- Les clips `reduit-*` n'ont pas de jumeau « normal » au même stade et à la même graine.

Correction : filmer `reduit-speciale` et `reduit-but` avec leur jumeau non réduit, au même stade et à la même graine, et publier une différence image à image du cadrage.

### 9. Téléphone et vue de dessus (2)
- Sur téléphone, `telephone/frappe-puissante` (non corrigé) ne montre à 23–25 qu'une bouffée blanche d'environ 10 px aux pieds, invisible à l'usage.
- Je n'ai **aucun clip téléphone ou trois quarts postérieur aux corrections**.
- En vue de dessus 960 × 540, le palier 1 reste à 20–30 px (critère 1).
- En 1920 × 1080 (`C/nuit/thunder`, non corrigé), tout est lisible et c'est le meilleur rendu du lot.

Corrections :
1. Refilmer le palier B après les corrections, avec les trois penalties manquants.
2. En 390 × 844, agrandir les étoiles du palier 1 selon la taille du ballon à l'écran (au moins trois fois son diamètre), pas selon les mètres.

### 10. Nuit et stades (3)
- **La nuit est maintenant bonne** :
  - or et blanc encrés sur sol sombre (`grip` 48–56 douala nuit, `poteau` tokyo nuit, `C/nuit/thunder`) ;
  - orange sur bleu nuit (`correspondance`) ;
  - célébration de nuit à Biyem bien éclairée (52–100).
- **C'est le jour sur sol pâle qui pèche** :
  - étoile blanche sur London jour (`transversale` 36–38) ;
  - aimants vert clair sur turquoise à Tokyo jour (`magnet` 28–52) ;
  - sillage or sur la latérite orange de Douala (`thunder` 34–46) : il ne tient que grâce au trait.
- Aucune image des dix stades disponible : je ne note pas « tous les stades ».

Corrections :
1. Assombrir la teinte de base des effets neutres de jour sur les sols clairs, l'inverse de ce qui a été fait pour la nuit.
2. Régénérer `apres/stades/` (et `avant/stades/`).

### 11. Fluidité (4)
- Aucune image consécutive sans continuité sur `frappe-puissante` 18–33, `poteau` 26–41, `tacle` 13–20 et `penalty-poteau` 64–79 : les effets naissent, se tiennent et rétrécissent sans saut.
- Un saut possible : les deux images de l'éclat blanc au départ des spéciales (`spiral` 28 → 31 → 34, avec anneau, puis éclat, puis anneau élargi). Je l'ai vu une image sur trois : à vérifier image par image.

## Les 5 corrections les plus utiles

1. **Refilmer les paliers B et C après les corrections** (21 clips trois quarts et téléphone non corrigés, 3 penalties B manquants, 5 clips C manquants), ainsi que `apres/stades/` (absent), la planche des 44 spéciales et sa version en gris (anciennes), `feinte-de-frappe-reussi`, `petit-pont-reussi`, `but-decisif` (planche) et `couverture.json`. Sans cela, le téléphone, la vue trois quarts et les stades ne peuvent pas être jugés.
2. **Rien sur le ballon pendant le jeu** : `drive` atteint 0,43 (débris du sillage au poteau), `sole` 0,29 (forme cyan devant le ballon), l'étoile du `tacle` couvre le ballon à l'image 16, et la poussière de frappe des penalties le couvre aussi. Mesurer la couverture sur chaque image autour des événements.
3. **Rendre le palier 1 visible en vue de dessus et sur téléphone** par le contraste (cerne ou ombre sombre sous l'étoile blanche) plus que par la taille, avec une taille rapportée au ballon à l'écran sur téléphone. L'étoile du tacle doit être à côté du contact, pas sous les corps.
4. **Donner une marque et un sillage lisibles en gris** à `stop`, `chip`, `bell`, `arc`, `bowl` et `spoon`. Cerner et épaissir le ruban de `spiral`.
5. **Désencombrer le tireur des combos d'équipe et du départ des spéciales** : un seul anneau à la fois, qui rétrécit en 0,3 s après la frappe. Poser l'éclat du départ au sol derrière le pied, pas sur les jambes (`spiral` et `wall` à l'image 31).
