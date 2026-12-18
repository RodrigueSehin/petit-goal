# Petit Goal · Les effets spéciaux (prompt 7)

19 décembre 2026 · [Audit et direction](effets.md) · [Recherche](recherche-effets.md) · [Décisions](decisions.md#effets-spéciaux-prompt-7) · [Relecture](relecture.md#effets) · [Clips](renders/effets/README.md)

Tous les effets du jeu passent maintenant par un système commun, [src/vfx](../src/vfx/). Les effets du terrain sont dessinés en 3D avec la profondeur, dans le style encré des personnages. Le calque 2D ne garde que les bulles du public et la craie d'entraînement. Aucune règle de jeu, aucune valeur de simulation, aucun personnage et aucun message réseau n'ont changé.

## Les étapes

| Étape | État | Preuve |
|---|---|---|
| 1 · Lecture et tests de départ | Fait | 412 tests réussis sur `c0f33eb`. |
| 2 · Audit | Fait | [effets.md](effets.md), sections 1 à 3 : inventaire, verdicts, moments sans effet. La traînée de spéciale couvrait le ballon jusqu'à 95–99 %, et 36 spéciales sur 44 ne se distinguaient que par la couleur. |
| 3 · Recherche et direction | Fait | Trois agents de recherche, plus de 140 sources lues : [recherche-effets.md](recherche-effets.md). Direction en neuf règles dans [effets.md](effets.md#direction). |
| 4 · Système commun et qualité | Fait | `src/vfx` : réserve de 768 particules, rubans, atlas peint au chargement, deux appels de dessin, caméra et temps, qualité Auto / Élevée / Économie, « Réduire les effets ». |
| 5 · Cinq familles | Fait | Spéciales, jeu, buts et tribune, penalties et caméra, interface et son : trois ou quatre passes chacune, journal de chaque passe dans [renders/effets/passes](renders/effets/passes/). |
| 6 · Intégration et budgets | Fait | Allocations ramenées sous le bruit de mesure, arrêt sur image propre, effets gardés pendant la réalisation des tirs au but, mots des sanctions retirés des sources. |
| 7 · Clips après | Fait, avec réserves | Voir « Clips » ci-dessous. |
| 8 · Relecture indépendante | Voir [relecture.md](relecture.md#effets) | Deux tours. |
| 9 · Documents | Fait | Ce document, [effets.md](effets.md), [specials.md](specials.md#effets), [combos.md](combos.md), [buts.md](buts.md), [filet.md](filet.md), [celebrations.md](celebrations.md), [penalty.md](penalty.md), [mixage.md](mixage.md), [sons.md](sons.md), [journal.md](journal.md). |
| 10 · Fusion et contrôles | Voir le journal | `npm test`, `npm run build`, `npm run portable`. |

## Ce qui a changé, en bref

- **Spéciales.** Quatre temps lisibles (préparation, départ, vol, arrivée). Chaque spéciale de champ a son ruban, son semis, son rythme et sa marque ; les onze gardiens ont une famille défensive à part, sans rien d'une frappe. Le sillage vit derrière le ballon.
- **Jeu.** Sol propre à chaque stade, étoile d'impact pour la frappe puissante, le poteau, la barre, l'arrêt et les tacles, forme propre à chacun des cinq gestes, lien encré des petits combos, motif de club sur les trois relais des combos d'équipe, repères de passe et de touche posés au sol.
- **Buts.** Éclatement en quatre paliers (ordinaire, spéciale, combo d'équipe, décisif) derrière le ballon, confettis 3D, tribune propre à chaque stade, filet selon la force du tir. La variante de célébration est la même sur les deux appareils du Wi-Fi.
- **Penalties et caméra.** Tension avant la frappe, arrêt aussi fort qu'un but, poteau lisible. Un seul module pour la secousse, le resserrement, l'arrêt sur image et le ralenti des effets, avec des limites par seconde ; la vue de dessus reste stable.
- **Interface et son.** Une seule écriture pour le bandeau de but (11 % de la hauteur au lieu de 40 %), la plaque du combo d'équipe, la carte de spéciale (qui ne couvre plus la cage) et la jauge. Douze sons d'effets synthétisés, mesurés dans le vrai mixage, tous au moins 12 dB sous une frappe.
- **Options.** « Réduire les effets » coupe secousses, éclairs, arrêts sur image, ralentis et resserrements, et garde particules, sillages et sons. « Qualité des effets » : Auto, Élevée, Économie.

## Mesures

| Mesure | Valeur | Comment |
|---|---|---|
| Ballon couvert par les effets, palier A | voir [couverture.json](renders/effets/apres/couverture.json) | Banc de tournage, image avec et sans effets, ΔRVB > 40 dans le disque du ballon |
| Particules vivantes | 640 au plus en Élevée, 224 en Économie ; 337 en pointe pendant un but décisif, 140 pour trois spéciales enchaînées | Tests `vfx*.test.mjs` |
| Surface additive | 7,3 % de l'écran au plus (plafond 20 %), 3,2 % en Économie (plafond 9 %) | Tests |
| Appels de dessin des effets | 2 | Construction |
| Allocations en jeu | Aucune structure créée ; hors moments, 99,5 % des images sans allocation mesurable par famille, 95 % pour l'ensemble | `tests/vfx.test.mjs`, médiane de trois parties identiques |
| Éclairs | 2 par seconde au plus, aucun éclair plein écran pendant le jeu | `feel.flash`, tests |
| Poids ajouté | +131 Ko de JavaScript (+50 Ko compressé), +4 Ko de CSS, 0 octet d'image ou de son | `npm run build`, comparé à `c0f33eb` |
| Tests | voir le journal | `npm test` |

Le débit d'images n'a pas été mesuré : les clips sont rendus sans carte graphique (WebGL logiciel, environ 0,4 s par image), ce qui ne dit rien d'un Mac ni d'un téléphone.

## Clips

Le plan complet du prompt (chaque moment, deux vues, deux formats, jour et nuit, quatre stades) aurait demandé plusieurs milliers de clips en rendu logiciel. Le plan réduit, ses raisons et les commandes sont dans [renders/effets/README.md](renders/effets/README.md) :

- **Palier A** : les 105 moments du catalogue en 960 × 540, vue de dessus, sur six stades de jour et de nuit, avant et après ;
- **Palier B** : moments clés en vue trois quarts et en 390 × 844 ;
- **Palier C** : quatre moments en 1 920 × 1 080, de jour et de nuit ;
- **Stades** : l'éclatement du but dans les dix stades, de jour et de nuit.

Les paires avant/après se comparent par `node scripts/filme-effets.mjs --cote-a-cote`.

## Ce qui reste

- **Mesurer le débit** sur le Mac et sur un téléphone Android de milieu de gamme, avec [le compteur intégré](https://petitgoal.lndev.me/?mesure=1&particules=24) : il affiche maintenant aussi les particules vivantes, la pointe, les refus, la surface additive et le palier de qualité. Le palier Auto baisse tout seul si le débit chute, mais ses seuils n'ont pas été réglés sur un vrai appareil.
- **Écouter** les douze sons d'effets : ils ont été mesurés, pas écoutés.
- **Deux appareils réels** en Wi-Fi : l'identité des effets est testée sur des instantanés simulés. Le texte et le délai des bulles du public restent tirés au hasard sur chaque appareil (`sound.ts`, hors du périmètre des effets).
- **Spéciales proches en niveaux de gris** : quelques paires restent voisines (voir [specials.md](specials.md#effets) et la relecture).
- **Clips manquants** : voir le journal du banc, `renders/effets/<tag>/journal.txt`.
