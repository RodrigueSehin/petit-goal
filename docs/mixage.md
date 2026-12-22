# Mixage du match

Le haut-parleur est actif par défaut. Les effets démarrent à 80 %, le public à 40 % et la musique à 0 %. Le bouton et les réglages de volume sont enregistrés séparément dans `pg.sound` et `petit-goal.mix.v1`. [Sound](../src/sound.ts) crée le contexte Web Audio à la demande et dirige les trois pistes vers le même compresseur, avec un gain général de 0,65. Le seuil est de −9 dB et le rapport de 5 pour 1.

- **Effets** regroupe appuis, frappes, montants, contacts, signaux de préparation, sifflet d’engagement et triple sifflet final. À Douala, un bruit d’eau synthétisé et spatialisé accompagne les appuis dans les flaques et l’entrée du ballon au sol. Son niveau dépend de la vitesse du contact. Sur le terrain, les seuls cris sont ceux de l’effort, de la frappe et de la joie.
- **Public** regroupe les réactions de la tribune concernée et les ambiances de rue, de pluie ou de plage. Pendant un cri, le fond baisse puis remonte. Le passage d’une moto ou d’une rame attend une accalmie.
- **Musique** joue un motif de quatre notes à l’engagement et au but, puis une boucle originale d’inspiration zouglou et coupé-décalé ([musicLoop.ts](../src/musicLoop.ts)) tant que le curseur est au-dessus de 0 %. La tonalité varie selon le stade.

Le [journal des sons](sons.md) détaille les déclencheurs, les textes, la génération et le cache. Les chœurs synthétiques jouent aussi sans prise régionale. La pause suspend le contexte et la coupure arrête les sources. La simulation et son générateur aléatoire restent indépendants de l’audio.

## Effets (prompt 7)

Les effets visuels ont un son par famille, déclaré dans [vfx/sons.ts](../src/vfx/sons.ts) et joué sur la piste **Effets** par les deux générateurs du mixeur (note glissée, bruit filtré). Aucun fichier son, aucune voix. Chaque recette a un transitoire bref, un corps et une queue courte. La carte « événement → sons joués » est dans le [journal des sons](sons.md#effets-prompt-7).

### Mesure

`CHROME_PATH=… node scripts/effets/interface-sons.mjs --md` remplace le contexte audio de la page par un `OfflineAudioContext` et laisse [Sound](../src/sound.ts) construire son graphe habituel. Chaque son est déclenché seul par les vraies fonctions du mixeur, à deux secondes du précédent, Chrome sans écran, 48 kHz, stade de Biyem-Assi, hasard à graine 1.

- **Crête** et **niveau moyen** sont lus à la sortie, après le compresseur, en dBFS. Le niveau moyen est la valeur efficace entre le premier et le dernier échantillon au-dessus de −60 dBFS (−36 dBFS pour le public, dont le fond ne s'arrête jamais) : cet intervalle est la **durée**.
- **Réduction** est le minimum de `DynamicsCompressorNode.reduction`, relevé toutes les 5,3 ms.
- Le compresseur de Chrome ajoute un gain de rattrapage fixe : la sortie est 2,9 dB au-dessus de son entrée tant que rien n'est compressé. Un son n'entre dans le genou (−9 dB) que si sa crête à l'entrée dépasse −9 dBFS, soit −6,1 dBFS à la sortie.
- La hauteur des frappes et le bruit sont tirés au hasard par le mixeur : d'une graine à l'autre, les crêtes bougent de ±1,5 dB.

### Repères : sons déjà présents

| Son | Crête | Niveau moyen | Durée | Écart à `strike(1)` | Réduction |
| --- | ---: | ---: | ---: | ---: | ---: |
| `strike(1)` seul, frappe à pleine force | −6,4 | −22,1 | 0,19 s | 0 dB | −0,05 dB |
| `strike(0,59)` seul, passe | −9,9 | −26,3 | 0,18 s | −3,5 dB | 0 dB |
| Frappe complète (`kick` : frappe et cri) | −5,8 | −23,3 | 0,25 s | +0,6 dB | 0 dB |
| Tacle (`tackle`) | −14,8 | −30,5 | 0,22 s | −8,4 dB | 0 dB |
| Arrêt (`save`) | −14,3 | −30,3 | 0,18 s | −7,9 dB | 0 dB |
| Montant (`post`) | −8,2 | −28,3 | 0,49 s | −1,8 dB | 0 dB |
| Esquive (`dodge`) | −28,1 | −42,4 | 0,12 s | −21,7 dB | 0 dB |
| Filet (`goal`, sans musique ni public) | −23,7 | −37,4 | 0,75 s | −17,3 dB | 0 dB |
| Sifflet (`out`) | −22,1 | −34,7 | 0,21 s | −15,7 dB | 0 dB |
| Triple sifflet | −22,6 | −35,2 | 0,98 s | −16,2 dB | 0 dB |
| Montée de spéciale (Tonnerre) | −31,0 | −42,3 | 0,35 s | −24,6 dB | 0 dB |
| Départ de spéciale (`boost`, souffle et cri) | −25,7 | −39,4 | 0,25 s | −19,3 dB | 0 dB |
| Combo d'équipe, impulsions des clubs 0, 4, 6 et 8 | −24,4 à −23,1 | −36,8 à −35,2 | 0,28 à 0,53 s | −18,0 à −16,7 dB | 0 dB |
| Pas de course | −33,4 | −46,9 | 0,06 s | −27,0 dB | 0 dB |
| Tribune, cinq réactions avec leurs prises | −12,0 à −7,5 | −27,6 à −26,1 | 0,77 à 1,76 s | −5,6 à −1,1 dB | 0 dB |
| Fond de tribune | −41,7 | −55,5 | continu | −35,3 dB | 0 dB |
| Musique, motif de quatre notes à 100 % | −27,1 | −37,3 | 0,56 s | −20,7 dB | 0 dB |

### Sons d'effets

Niveau demandé 1. Les familles demandent souvent moins (0,5 à 0,9), ce qui baisse d'autant.

| Son | Rôle | Crête | Niveau moyen | Durée | Écart à `strike(1)` | Réduction |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `SON.frappe` | Claquement d'une frappe puissante | −24,3 | −40,4 | 0,10 s | −17,9 dB | 0 dB |
| `SON.contact` | Arrêt, interception, duel gagné | −21,3 | −34,7 | 0,08 s | −14,9 dB | 0 dB |
| `SON.geste` | Geste technique réussi | −30,5 | −42,8 | 0,14 s | −24,1 dB | 0 dB |
| `SON.combo` | Petit combo réussi | −27,2 | −39,3 | 0,19 s | −20,8 dB | 0 dB |
| `SON.equipe` | Départ d'un combo d'équipe | −24,8 | −38,5 | 0,24 s | −18,4 dB | 0 dB |
| `SON.depart` | Départ d'une spéciale de champ | −19,3 | −34,0 | 0,14 s | −12,9 dB | 0 dB |
| `SON.arrivee` | Arrivée d'une spéciale | −19,8 | −32,3 | 0,14 s | −13,4 dB | 0 dB |
| `SON.gardien` | Spéciale de gardien | −20,6 | −33,1 | 0,21 s | −14,2 dB | 0 dB |
| `SON.but` | Éclatement du but | −33,5 | −46,3 | 0,18 s | −27,1 dB | 0 dB |
| `SON.tribune` | Drapeaux, papiers, fumigènes | −38,4 | −52,7 | 0,44 s | −32,0 dB | 0 dB |
| `SON.tension` | Avant un penalty | −21,6 | −35,4 | 0,24 s | −15,2 dB | 0 dB |
| `SON.bandeau` | Bandeau de but qui entre | −38,9 | −52,1 | 0,11 s | −32,5 dB | 0 dB |

### Règles tenues

| Règle | Cible de départ | Mesuré |
| --- | --- | --- |
| Crête de chaque accent sous celle d'une frappe | au moins 6 dB | 12,9 dB pour le plus fort (`SON.depart`), 32,5 dB pour le plus faible |
| Réduction du compresseur déclenchée par un son d'effet seul | 1 dB au plus | 0 dB pour les douze : le plus fort arrive à −22,3 dBFS à l'entrée, 13 dB sous le seuil |
| Durée | 0,35 s au plus, 0,9 s pour la tribune | 0,08 à 0,24 s, 0,44 s pour la tribune |
| Sous le public | — | chaque accent est au moins 7,3 dB sous la crête de la réaction de tribune la plus faible et 4,7 dB sous son niveau moyen |
| Sous la musique | — | les trois sons joués pendant le but (`but`, `tribune`, `bandeau`) sont 6,4 à 11,8 dB sous la crête du motif et 9 à 15,4 dB sous son niveau moyen |
| Aucun pic | — | pires empilements ci-dessous : 0,06 dB de réduction au plus |

Les accents du jeu courant (`depart`, `arrivee`, `gardien`, `contact`, `tension`) dépassent la crête du motif musical. C'est assumé : le motif ne joue qu'à l'engagement et au but, où aucun de ces accents ne sonne, et tous les sons de jeu déjà présents le dépassent aussi (sifflet −22,1, filet −23,7).

Deux garde-fous sont dans le code et dans `tests/vfx-sons.test.mjs` : la somme des niveaux des couches d'un accent ne dépasse pas le quart de celle de `strike(1)` (0,42 pour 1,68, soit −12 dB même si toutes les couches étaient en phase), et 0,11 pour les trois sons du but.

### Empilements

Ce qui sonne au même instant, avec les niveaux que les familles demandent vraiment.

| Instant | Sons | Crête | Niveau moyen | Réduction |
| --- | --- | ---: | ---: | ---: |
| Frappe puissante | frappe, cri, `SON.frappe` à 0,7 | −5,0 | −23,4 | −0,06 dB |
| Départ de spéciale sur un tir | frappe, cri, souffle du vol, `SON.depart` | −5,7 | −24,5 | 0 dB |
| Départ de spéciale de gardien | cri, souffle du vol, `SON.gardien` | −17,7 | −32,5 | 0 dB |
| Arrivée au montant | montant, `SON.arrivee` | −9,2 | −27,9 | 0 dB |
| Arrêt | arrêt, `SON.contact` à 0,5 | −14,3 | −30,0 | 0 dB |
| Duel gagné | tacle, cri, `SON.contact` à 0,6 | −12,8 | −30,5 | 0 dB |
| Départ de combo d'équipe | impulsions du club 4, `SON.equipe` à 0,6 | −21,3 | −34,9 | 0 dB |
| But, public et musique à 100 % | filet, cri de joie, motif, tribune « score », `SON.but`, `SON.tribune` | −10,3 | −28,7 | 0 dB |

Une frappe puissante seule est déjà à ±1,5 dB de −6 dBFS selon la hauteur tirée : les accents n'y ajoutent rien de mesurable.

### Ce qui a été baissé ou retiré

- Départ de spéciale (`boost`) : la note montante 175 → 740 Hz est retirée. Elle doublait la montée jouée pendant la charge et le corps de `SON.depart`. Le souffle du vol reste, de 0,18 à 0,12.
- `SON.equipe` est demandé à 0,6 et reste sous les impulsions du club (−29 contre −24 dBFS) : il ne fait que les asseoir dans le grave.

### Instant de départ

Dans la boucle de [main.ts](../src/main.ts), `audio.update` passe avant `scene.frame`. Un son demandé par un effet pendant l'image N est donc joué par la mise à jour audio de l'image N+1 : **une image de retard**, 16,7 ms à 60 images par seconde, jamais d'avance. Cette mise à jour a lieu au moment où l'image N s'affiche. Les sons déjà présents (frappe, sifflet) partent, eux, une image avant l'affichage. Si le haut-parleur est coupé ou le jeu en pause, la demande est abandonnée à l'image suivante : rien n'est joué en retard (`expire` de [catalogue.ts](../src/vfx/catalogue.ts)). Le test « le son part à l'image de l'effet » de `tests/vfx-sons.test.mjs` rejoue cet ordre et vérifie l'écart d'une image.
