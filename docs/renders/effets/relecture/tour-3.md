# Relecture des effets de Petit Poto, tour 3

Relecteur indépendant. Je n'ai pas lu le code ni les tours 1 et 2 avant de noter. Clips « après » refaits entre 02:20 et 03:45 (heure locale) ; `couverture.json` daté de 03:27. Un rendu « avant » (C, stades, B) tournait encore pendant la relecture : je ne l'ai pas utilisé.

## Ce que j'ai vu (20 clips, 7 planches, 20 images de stades)

Images extraites avec ffmpeg : mosaïques, images consécutives recadrées et agrandies autour de l'événement (numéro `i` du `.json`).

- **Ordinaires (A, vue de dessus)** : `frappe-puissante` (Douala nuit, i 19-30), `poteau` (Tokyo nuit, i 30-41), `transversale` (London jour, i 32-43), `arret` (Rio nuit, i 28-39), `tacle` (Biyem jour, i 11-22), `tacle-glisse` (Douala jour, i 31-42).
- **Spéciales (A)** : `drive` (Rio jour, i 26-33 et 40-51), `sole` (Kribi jour, i 26-57), `spiral` (Tokyo nuit, i 27-49), `wall` (Kribi nuit, i 24-47 et 30-37 de près), `chip` (Kribi nuit, en gris, i 29-51), `thunder` (Douala jour, i 26-49).
- **Combos d'équipe (A)** : `triangle` (Rio nuit, i 12-70 puis 38-49 et 39-44 de près), `correspondance` (London nuit, i 12-70 puis 33-44).
- **Confort** : `interface/reduit-speciale` et `interface/reduit-but` (mosaïques), ainsi que la luminance moyenne image par image (`signalstats`) de `thunder`, `reduit-speciale`, `buts/but-ordinaire` et `reduit-but`.
- **Téléphone (B, 390×844)** : `telephone/thunder` (Paris nuit, i 27-48), `telephone/frappe-puissante` (Buenos jour, i 19-33).
- **Trois quarts (B)** : `jeu/poteau` (Dschang nuit, i 16-45 puis 31-38 de près).
- **1920×1080 (C)** : `nuit/thunder` (Naples nuit, i 27-48).
- **Planches en gris** (`hue=s=0`, préparation et impact ou vol agrandis) : stop, chip, bell, arc, bowl, spoon, spiral.
- **Stades** : les 20 images `apres/stades/*-jour|nuit.webp`, en deux mosaïques.
- **Mesures** : `apres/couverture.json` (134 clips), le `.json` de chaque clip vu, `docs/mixage.md` section « Effets (prompt 7) ».

Pas vus ce tour : penalties, célébrations, gestes, petits combos, `B/telephone/arret`, `C/*/arret`, les buts en clip (seule la luminance de `but-ordinaire` a été mesurée).

## Notes

| # | Critère | Note |
|---|---|:-:|
| 1 | Moments forts | 4 |
| 2 | Ballon et joueurs visibles | 3 |
| 3 | Un seul style | 4 |
| 4 | Spéciales reconnaissables en gris | 4 |
| 5 | Minutage | 3 |
| 6 | Hiérarchie | 4 |
| 7 | Son (d'après les mesures, sans écoute) | 4 |
| 8 | Confort et réduction | 4 |
| 9 | Téléphone et vue de dessus | 4 |
| 10 | Nuit et dix stades | 4 |
| 11 | Fluidité | 3 |

## Preuves et corrections, par critère

### 1. Moments forts : 4
- `frappe-puissante` i 22-23 : étoile encrée blanche au pied, puis un trait de sillage sur 2 à 3 images et des virgules de poussière jusqu'à i 30. Elle se lit, mais elle est petite en vue de dessus (à peu près deux fois le ballon). Sur téléphone (`telephone/frappe-puissante` i 23), elle est nette.
- `arret` i 31-34 : anneau autour des gants, puis étoile blanche à i 33-34. C'est lisible. `tacle` i 14-16 : l'étoile grandit à côté du contact, sans couvrir le ballon. C'est bon.
- `poteau` i 34-36 : étoile crème sur le montant, avec des étincelles jusqu'à environ i 42. C'est lisible.
- Les spéciales et le but sont forts : chevrons et ruban de `drive`, éclair de `thunder`, roue du but dans les 20 images de stades.
- Défauts restants :
  - `transversale` : l'étoile n'apparaît qu'à i 36, alors que le ballon touche la barre à i 34-35 et qu'à i 36 il est déjà revenu devant le gardien. L'impact arrive après le choc.
  - `tacle-glisse` i 35-41 : on voit une grappe de poussière, mais pas d'étoile d'impact franche. Le marqueur du palier 1 manque.

À corriger : poser l'étoile de poteau et de barre à l'image du contact, à la position du contact. Donner une vraie étoile au tacle glissé.

### 2. Ballon et joueurs visibles : 3
- **Mesure hors plafond** : `A/speciales/drive` a un ballon à 0,469 au maximum (image 45, au poteau), et `A/penalties/penalty-gardien` 0,429 (image 138). Le plafond est de 0,35. Sur `drive` i 45, le ballon est pris dans un anneau violacé, avec l'étoile du poteau collée dessus.
- **`wall` i 32-36** : le passeur disparaît presque entièrement sous un amas de traits crème et brun (anneau, rayures, éclats). À i 34-36, il ressort comme une tache floue, et la compression du WebM aggrave l'effet. La mesure du porteur (max 0,078) ne le voit pas, sans doute parce que la boîte suit le receveur.
- **`triangle` i 40** : les doubles anneaux menthe posés au pied du tireur cachent le ballon à l'image même de la frappe. À i 43-49, ces anneaux épais barrent les jambes du tireur.
- **`correspondance` i 36-44** : un grand anneau orange entoure le corps du tireur (i 36-38), puis un éclat blanc reste sur ses pieds jusqu'à i 44, soit 8 images. Le ballon, lui, reste lisible devant son ruban.
- **`tacle-glisse` i 35-37** : le ballon est noyé dans des bouffées gris crème de la même valeur que lui.
- **`sole`** est à 0,289 (sous le plafond). À i 52-56, la traînée cyan revient sur le ballon et les pieds, ce qui reste acceptable. **`spiral`** (0,045) et **`penalty-marque`** (0,176) sont propres.
- **La mesure elle-même a un trou** : le porteur vaut 0 sur `tacle-glisse`, `correspondance`, `B/jeu/vesuvio`, `B/telephone/but-combo-equipe` et d'autres. La boîte du porteur n'est pas trouvée, donc ces clips passent sans être vraiment contrôlés.

À corriger, par ordre d'importance :
1. Ramener `drive` et `penalty-gardien` sous 0,35 en sortant l'anneau ou l'étoile du disque du ballon à l'impact.
2. Alléger le départ de `wall` : moitié moins de traits, aucun trait au-dessus du torse, durée divisée par deux.
3. Repousser les anneaux de `triangle` et de `correspondance` à 0,5 m ou plus du pied, ne rien dessiner à l'image de frappe sur le ballon, et limiter l'éclat de `correspondance` à 6 images.
4. Corriger la boîte du porteur pour qu'elle suive le joueur qui agit (passeur ou tireur), puis remesurer.

### 3. Un seul style : 4
Partout, les formes sont encrées, en deux valeurs plus un rehaut : chevrons de `drive`, semelles de `sole`, hélice de `spiral`, étoiles des impacts, roue du but. L'exception est `wall` i 32-35 : l'amas de traits y paraît bruité, à la limite du gribouillis. C'est la seule forme qui sort du style.

### 4. Spéciales reconnaissables en gris : 4
- **Nettes** :
  - stop : glyphe en rail, puis ruban segmenté à cerne sombre ;
  - bell : chapelet de cerceaux blancs espacés ;
  - arc : croissants en pointillé ;
  - bowl : glyphe en dôme, puis rangée de petites quilles ;
  - spiral : glyphe spirale, puis ruban en hélice (`spiral` i 33-41).
- **Faible** : chip. Le glyphe pomme de pin se lit au départ (`chip` i 29-33), mais en vol le ruban n'est qu'une tache pâle sans motif. À i 37-45, sur le sol gris de Kribi la nuit, il passe en plus sur le défenseur.
- **Ambiguë** : spoon. Sa traînée d'anneaux au sol ressemble aux cerceaux de bell. L'arc fin au-dessus aide, mais il est ténu.

À corriger : donner à chip un motif de vol contrasté (rehaut clair et cerne sombre plus épais, motif répété et lisible), et faire porter la différence entre spoon et bell par la forme (cuillère ou ovales couchés plutôt que cercles).

### 5. Minutage : 3
- **Les impacts neutres arrivent en retard** : barre à i 36 pour un contact à i 34-35 (`transversale`), étoile principale de `B/jeu/poteau` à i 34 pour un contact à i 32. Au moment où l'étoile culmine, le ballon est déjà parti.
- **Retombées trop longues par endroits** : l'éclat de `correspondance` tient 8 images ou plus, et l'anneau de `triangle` est encore là 0,23 s après la frappe.
- **Ce qui est bien réglé** : `frappe-puissante`, `arret` et `tacle` montent en 2 à 3 images et retombent en moins de 0,3 s. La préparation de `drive` (i 26-29) se lit avant l'impact.

À corriger : faire partir l'étoile à l'image du contact (i, et non i+2), et plafonner les éclats d'impact de combo à 6 images.

### 6. Hiérarchie : 4
- Palier 1 (frappe puissante, tacle, arrêt) : petite étoile, sans motif ni marque.
- Palier 3 : glyphe et ruban à motif.
- Palier 4 : bandeau « TRIANGLE DU BLOC » ou « CORRESPONDANCE » et anneaux du club sur les relais.
- But : la roue plein cadre.

Les paliers ne se confondent pas. Seul défaut : l'impact de `correspondance` est presque aussi chargé qu'une arrivée de spéciale.

### 7. Son : 4
Je n'ai rien pu écouter. `docs/mixage.md` n'a pas changé depuis le 18 décembre : les douze sons d'effets sont de 12,9 à 32,5 dB sous la crête d'une frappe, à 0 dB de réduction du compresseur, durent de 0,08 à 0,24 s, et restent sous le public et la musique. Les sons n'ont pas été remesurés après les retouches visuelles de ce tour : ma note vaut pour les mesures actuelles.

### 8. Confort : 4
- **Éclairs** : la luminance moyenne ne saute jamais de plus de 0,8 d'une image à l'autre pendant le jeu (`thunder`), ni de plus de 0,4 sur `reduit-speciale`. Le flash de `but-ordinaire` (+14,1 à i 29) tombe jeu arrêté.
- **Réduction** : sur `reduit-but`, le flash disparaît. Le plus grand saut restant (5,5 à i 49) correspond au changement de plan vers la célébration, pas à un éclair. L'éclatement encré du but reste, comme la règle le prévoit pour les particules.
- **Resserrement** : sur `reduit-speciale` i 26-36, le rond central garde la même taille. Je ne vois aucun resserrement.
- **Limite** : je n'ai pas pu chiffrer la secousse. Sur ces mosaïques, la différence entre `thunder` et `reduit-speciale` est à peine visible, ce qui veut dire que la secousse est douce, mais ne prouve pas qu'elle soit coupée.

À corriger : faire un clip normal et un clip réduit du même moment (même stade, même graine) pour que la comparaison prouve quelque chose.

### 9. Téléphone et vue de dessus : 4
- **Téléphone** : `telephone/thunder` i 27-48 est très lisible (glyphe éclair, ruban en zigzag jaune, ballon devant). `telephone/frappe-puissante` i 23 montre une étoile nette et les boutons ne couvrent rien.
- **Vue de dessus** : spéciales et combos se lisent. Les étoiles du palier 1 sont justes à la limite. Celle de la barre sur le sol clair de London jour a peu de contraste.
- **Trois quarts** (`B/jeu/poteau`) : l'étoile crème sur le montant ressort bien la nuit.

### 10. Nuit et dix stades : 4
- **Nuit en jeu** : tous les clips de nuit vus restent lisibles (Douala, Tokyo, Rio, London, Kribi, Dschang, Paris, Naples). Le crème encré ressort sur les sols sombres. C/nuit/thunder en 1920×1080 est très propre.
- **Stades** : la roue du but est identique et lisible dans les 20 images, et le ballon reste visible dans son centre. La nuit, ce ballon s'assombrit et se fond un peu dans le cerne de la roue.
- **Réserves** :
  - le ciel de nuit est le même crépuscule rose et violet dans les dix stades, ce qui relève du décor plus que des effets ;
  - le ruban de chip disparaît sur le sol de Kribi la nuit ;
  - les images de stades ne testent qu'un seul moment.

### 11. Fluidité : 3
On voit un saut d'effet à l'impact sur trois clips :
- **`triangle`** : les anneaux apparaissent à i 40, disparaissent complètement à i 41-42, puis réapparaissent plus grands à i 43.
- **`B/jeu/poteau`** : petite étincelle à i 32, rien à i 33, grande étoile à i 34.
- **`A/ordinaires/poteau`** : même schéma à i 32 / 33 / 34.

Comme le ballon bouge entre ces images, ce n'est pas un arrêt sur image : l'effet clignote. Ailleurs, les mouvements sont continus (`spiral`, `drive`, `sole`).

À corriger : supprimer l'émission en deux temps, avec une seule apparition qui monte sans trou. Si l'arrêt sur image du rendu vide la couche des effets pendant une ou deux images, le corriger aussi.

## Les 5 corrections les plus utiles
1. **Supprimer le clignotement à l'impact** (`triangle` i 40-43, `poteau` et `B/jeu/poteau` i 32-34) et poser l'étoile de poteau et de barre à l'image et à l'endroit du contact (`transversale` i 34-36). Cela fait remonter les critères 5 et 11.
2. **Ramener `drive` (0,469, image 45) et `penalty-gardien` (0,429, image 138) sous 0,35** de couverture du ballon : sortir l'anneau et l'étoile du disque du ballon à l'impact.
3. **Dégager le porteur** au départ de `wall` (i 32-36, passeur caché), dans les anneaux de `triangle` (ballon caché à i 40, jambes barrées à i 43-49) et dans l'impact de `correspondance` (i 36-44). Moitié moins de traits, anneaux à 0,5 m ou plus, éclat de 6 images au plus.
4. **Corriger la mesure de la boîte du porteur**, qui vaut 0 sur plusieurs clips de combos et de tacle, puis remesurer tous les clips.
5. **Donner à chip un motif de vol lisible en gris**, et une forme d'anneau propre à spoon pour qu'elle ne ressemble plus à bell. Ajouter une étoile d'impact au tacle glissé.
