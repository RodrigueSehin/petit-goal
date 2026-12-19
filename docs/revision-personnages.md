# Petit Goal · Personnages (prompt 6) · Bilan des onze étapes

19 décembre 2026 · [Personnages](personnages.md) · [Tenues](tenues.md) · [Visages et cheveux](visages-cheveux.md) · [Appuis](appuis.md) · [Gardien](gardien.md) · [Avant et après](renders/README.md#personnages-prompt-6) · [Relecture](relecture.md#personnages-prompt-6) · [Décisions](decisions.md#personnages-prompt-6) · [Recherche](recherche-personnages.md)

Le travail porte sur les seuls personnages : squelette, mouvement des joueurs et des gardiens, épaules, bras, tronc, cou et tête, visage et yeux, cheveux, maillots, shorts et chaussettes. La simulation (`src/match.ts`), les règles, les menus, les stades, le public, les sons et la vidéo n'ont pas changé. Les noms, couleurs, numéros et carrures des 44 profils sont gardés.

| Étape | État | Tests réussis | Preuve |
|---|---|---:|---|
| 1 · Référence | Fait | 412 | `npm test` sur `c0f33eb` (0.9.0). [Captures « avant »](renders/personnages/) : série historique de `renders.mjs` (90 fichiers) et série `npm run personnages` sur `2075ba7` (178 planches, 15 films, 2 ralentis). |
| 2 · Recherche | Fait | 412 | [Trois lectures](recherche-personnages.md) (mouvement et squelette, tissu, visage-yeux-cheveux) et [les choix](decisions.md#personnages-prompt-6). |
| 3 · Squelette | Fait | 426 | 66 os par personnage, chaîne `Body` → `Spine` → `Chest` → `Neck` → `Head`, clavicules, `Pelvis`, os de torsion, os de tissu. Parité avec l'ancien squelette : 0,021 mm au plus sur 43 120 poses. Gelé à `21a26ac`. |
| 4 · Cinq chantiers | Fait | 432 à 438 selon la branche | Corps (quatre passes), tenues, visage, cheveux, gardien (trois passes chacun), chaque passe jugée sur ses propres films et commitée. Les mesures des chantiers sont reprises dans [tenues.md](tenues.md#os-de-tissu-et-particules), [gardien.md](gardien.md#le-corps-du-gardien-prompt-6), [visages-cheveux.md](visages-cheveux.md#cheveux) et [bench-cloth.md](bench-cloth.md#os-de-tissu-et-particules-étape-4-du-prompt-6-chantier--tenues-). |
| 5 · Intégration et budgets | Fait, budget non démontré | 474 | Cinq branches rejouées sur `main`, neuf conflits de comportement corrigés ([décisions](decisions.md#ce-qui-cassait-une-fois-ensemble)). Budgets mesurés sur le poste de travail Linux seulement. La passe d'optimisation ([bench-cloth.md](bench-cloth.md#passe-doptimisation-du-budget-19-décembre-2026)) ne change aucune pose (mêmes sommes de contrôle) et n'apporte pas de gain mesurable au niveau proche sur ce poste. **Le 95ᵉ centile de 0,5 ms sur le Mac et les 60 images/s sur Android ne sont pas démontrés.** |
| 6 · Captures « après » | Fait | 474 | [Planches, films et côte à côte](renders/README.md#personnages-prompt-6) en 1 920 × 1 080, 390 × 844 et 960 × 540. |
| 7 · Relecture | Fait, avec une réserve | 481 | Quatre tours, chacun par un relecteur séparé ([relecture](relecture.md#personnages-prompt-6)). Trois tours renvoyés en correction, le quatrième valide les douze critères à 4. Réserve écrite dans la relecture : la note de lisibilité vaut pour l'ordinateur ; sur téléphone, l'avant et l'après restent proches. |
| 8 · Documentation | Fait | 479 définis | Cette fiche, [personnages.md](personnages.md#le-corps-en-mouvement-prompt-6), [tenues.md](tenues.md#os-de-tissu-et-particules), [visages-cheveux.md](visages-cheveux.md#cheveux), [appuis.md](appuis.md#prompt-6--arrêts-demi-tours-et-pieds-tenus), [journal](journal.md). |
| 9 · Fusion avec `main`, tests, build, fichier autonome | Fait | 633 sur 636 sur ce poste | `origin/main` (`27a25a5`, 78 commits : effets, anglais, entraînement, coupe, trophée, célébration d'équipe) fusionné par un commit de fusion ([décisions](decisions.md#fusion-avec-main)). Trois conflits, tous dans la documentation. La remise de la coupe passe par la couche corps. `npx tsc --noEmit`, `npm run build` et `npm run portable` réussis, `node scripts/controle-portable.mjs` réussi dans les trois tailles. Les trois tests qui ne passent pas sont trois tests de navigateur qui dépassent leurs délais en rendu logiciel, sur `main` seul comme après la fusion (détail sous le tableau). |
| 10 · Envoi | Autrement que prévu | | Le cahier des charges demandait un seul push. À la demande de LN, la branche `p6-personnages` a été poussée au fil du travail ; la fusion est poussée sur cette branche puis sur `main` en dernier, après la rédaction de cette fiche. |
| 11 · Rapport à LN | Après le dernier push | | Rapport court en français : ce qui a changé, où sont les films, les notes de la relecture, ce qui reste. |

Nombre de tests : 412 au départ, 426 après le squelette, 474 après l'intégration, 481 à la fin des quatre tours de relecture, 636 après la fusion avec `main` : les 481 de la branche, ceux que `main` a ajoutés (effets, coupe, langues, défense, parcours, réglages, tournage) et les trois de `tests/ceremonie.test.mjs`. Deux exécutions complètes après la fusion, le 19 décembre sur le poste de travail : 631 réussis sur 633 (avant l'ajout des trois tests), puis **633 réussis sur 636, 1 échec, 2 interrompus**. Les trois tests qui ne passent pas jouent le vrai jeu dans Chrome en rendu logiciel et dépassent leurs délais :

- « Coupe · du tirage au souvenir des champions » (`tests/cup-browser.test.mjs`) : attente de 30 s dépassée avant la photo souvenir, aux deux exécutions. Même échec sur `27a25a5` seul. Depuis une copie aux délais allongés, il passe après la fusion en 247 s, sans erreur de page.
- « Navigateur • chargeur, réglages, modes, pause et entraînement bilingues » (`tests/language.test.mjs`) : limite de 150 s, aux deux exécutions. Même échec sur `27a25a5` seul. Délais allongés : il passe après la fusion en 742 s.
- « Deux navigateurs • invitations et coups d'envoi en anglais et en français dans les deux modes » (`tests/deux-joueurs.test.mjs`) : limite de 120 s. Réussi à la première exécution (105 s), interrompu à la seconde et trois fois de suite lancé seul, quand la machine était plus lente ; interrompu aussi sur `27a25a5` seul au même moment. La version plus courte de ce test, celle de la branche avant la fusion, passait alors en 110 s.

Aucun de ces trois tests n'a été modifié ni désactivé. Ils restent à relancer sur une machine avec processeur graphique.

## Notes de la relecture

Les notes par critère, tour par tour, et le verdict sont dans la section [« Personnages (prompt 6) » de relecture.md](relecture.md#personnages-prompt-6). Tour 1 : deux critères à 4. Tour 2 : cinq. Tour 3 : huit. Tour 4 : les douze critères à 4, validé, avec une réserve sur la lisibilité au téléphone.

## Mesures

Sauf mention contraire, relevées le 19 décembre 2026 sur le code de `209687c` par les tests ciblés cités (les mêmes tests passent après les tours 3 et 4 et après la fusion), sur le poste de travail (Linux x86_64, deux cœurs, sans processeur graphique).

### Corps

| Mesure | Valeur | Source |
|---|---|---|
| Pente des épaules au repos, maillot, col → tête de manche | 21,1° (cible 20 ± 1,5° ; 8,1° avant), segments 19,4°, 21,7°, 60,8°, 70,3° : aucun angle droit | `tests/squelette.test.mjs` |
| Pente des épaules au repos, peau, base du cou → deltoïde | 17,75° (14,1° avant) | idem |
| Pronation de 90°, perte de volume de l'avant-bras | 3,7 % avec les os de torsion, 14,9 % sans ; rayon minimal 3,5 % contre 28,9 % ; 8,2 % coude plié à 60° (seuil du cahier des charges : 10 %) | idem |
| Parité avec le squelette d'avant, étages coupés | 0,021 mm au plus sur 43 120 poses, 0,002 mm dans le moteur réel | idem, étape 3 |
| Contre-rotation, demi-amplitude bassin / thorax | marche ±8,6 / ±11,8°, trot ±10,2 / ±21,3°, course ±12,7 / ±26,0°, sprint ±14,8 / ±27,8° ; corrélation −0,66 à −0,83 ; tête ±2,0 à ±4,4° | `tests/corps.test.mjs` |
| Flexion du coude par allure | repos 28 à 32°, marche 26 à 46°, trot 51 à 88°, course 41 à 101°, sprint 39 à 106° (le coude s'ouvre à environ 140° derrière le buste) ; jamais sous 5° | idem |
| Forme corrective du coude | section minimale à 90° : 71 → 100 % ; 105° : 61 → 95 % ; 120° : 51 → 84 % | idem |
| Clavicule | bras levé 18° (épaule montée de 5,7 cm), bras devant 26° (8,2 cm), bras derrière 14° ; en course montée de −4,7 à 14,4°, avance de −13,9 à 25,5° ; ±20° sans triangle retourné sur le modèle distribué | `tests/corps.test.mjs`, `tests/squelette.test.mjs` |
| Cou-tête, 1 600 poses par squelette | 0 triangle retourné, y compris à tangage ±32° et roulis ±18° (80 avant) ; cou de 87 à 103 mm de demi-largeur de la base à la mâchoire (74 à 103 avant) | `tests/squelette.test.mjs`, `tests/visages.test.mjs` |
| Pieds par geste | 100 % des semelles posées entre −3 et +5 mm ; cheville étirée de plus de 2 cm : 0 au repos (468 images avant le chantier « corps »), 1 en course, 26 à la touche | `tests/pieds.test.mjs`, [appuis.md](appuis.md#prompt-6--arrêts-demi-tours-et-pieds-tenus) |
| Demi-tour du jeu, 4 cas | pied d'appui posé pendant tout le pivot, glissement de 4,2 mm au pire | `tests/pieds.test.mjs` |

### Tissu

| Mesure | Valeur | Source |
|---|---|---|
| Aisance du maillot au repos | épaule 11,6 mm, poitrine et omoplates 21,3 mm, ventre 49,5 mm, reins 50,1 mm, taille 64,3 mm, ourlet sur le short 52 à 66 mm ; col 16,8 / 26,9 / 23,9 mm (côtés, nuque, pointe du V) ; manches 17,5 à 46,6 mm (55 partout avant) ; short 26 à 72,8 mm (54 partout avant) | `tests/tenues.test.mjs` |
| Os de tissu | ourlet qui glisse de 55,6 mm sur le short pour 15° de buste (demi-réponse 0,133 s) ; épaule du maillot qui suit la clavicule de 49,4 mm pour 20° | idem |
| Freinage, banc synthétique | ourlet avancé de 138 mm, plus de 60 mm pendant 0,22 s | journal du chantier « tenues », second tour |
| Traversées, échantillons exigés | 0 sur 324 poses d'origine, 0 sur 260 poses de gestes élargis (maillot de gardien compris) | `tests/tenues.test.mjs` |
| Traversées, sonde de quatre matchs simulés | Après la fusion (règles `mini` et `timed`, `three` et `sunday` n'existent plus) : 53 poses fautives sur 3 500 : repos 2 / 424, course 17 / 2 440, frappe en course 6 / 71, duel et frappe 4 / 24, tacle glissé 10 / 15 (et 3 sur 5 de ses variantes), ballon en main et touche 9 / 46, plongeon 1 / 4, garde 0 / 453. Avant la fusion : 53 sur 3 500 aussi, réparties autrement (course 23 / 2 344, touche 3 / 14, tacle glissé 7 / 12) | `scripts/traversees-match.mjs`, [tenues.md](tenues.md#traversées-en-match) |

### Visage et cheveux

| Mesure | Valeur | Source |
|---|---|---|
| Couverture de l'iris par la paupière supérieure | 7,6 à 14,0 % au repos, 2,6 à 16,1 % sur toute la course du regard (0 % avant) ; suivi du regard 0,75 à 0,89 en haut, 0,48 à 0,58 en bas ; fente 44 à 58 mm | `tests/visages.test.mjs` |
| Reflet | du côté de la lumière, 3,7 mm au moins sous le bord de la paupière | idem |
| Clignement | 50 ms de fermeture, 33 ms fermé, 147 ms d'ouverture ; 12 à 15 par minute au repos | `tests/expression.test.mjs` |
| Bouches | six bouches sculptées, une au plus entière à la fois, choisie par l'action | idem |
| Cheveux | 1 330 à 2 422 triangles hors coque, 0 à 18 nœuds, 0 à 31 cartes ; cheveux à 53,6 mm au moins du maillot des épaules sur 15 840 poses ; tresse : 0,30 m de dépassement au freinage, revenue au repos en 6 s | `tests/cheveux.test.mjs` |

### Gardien

| Mesure | Valeur | Source |
|---|---|---|
| Arrêts inchangés | 200 penalties de référence, corps posé à chaque image : 148 arrêts, 46 buts, 6 ratés, comme [penalty-apres.csv](penalty-apres.csv) | `tests/gardien.test.mjs` |
| Garde | semelles à 1 mm du sol, genoux fléchis de 89 à 96°, paumes à 0,86 m, 47 cm devant le bassin | idem |
| 40 plongeons sur 107 tirs | peau au plus bas à +1 mm, tissu à −33 mm, 0,94 m au plus de la simulation, 1,30 à 1,45 s, aucun gant devant le visage hors contact | idem |
| Penalty, 18 plongeons | peau à +1 mm, tissu à +14 mm, main d'appui entre 2,0 et 5,8 cm du sol | idem |

### Budgets

| Mesure | Valeur |
|---|---|
| `npm run bench-cloth`, couche corps, tissu et matrices, huit joueurs | Poste de travail Linux à deux cœurs (Xeon 2,1 GHz). À l'intégration : 95ᵉ centile 0,50 à 0,55 ms au niveau proche, 0,38 à 0,46 ms au niveau léger ; 0,193 à 0,225 ms pour le code d'avant le prompt 6. Après la passe d'optimisation : 0,47 à 0,57 ms. Après la fusion, quatre lancements alternés avec le commit d'avant la fusion, machine dont la vitesse varie d'un lancement à l'autre : moyenne 0,40 à 0,62 ms et 95ᵉ centile 0,54 à 0,92 ms après, 0,42 à 0,62 ms et 0,60 à 0,91 ms avant, mêmes sommes de contrôle des deux côtés. La fusion ne change donc ni les poses ni le coût. **Pas mesuré sur le Mac de LN** : l'estimation va de 0,20 à 0,57 ms au 95ᵉ centile selon la méthode ([bench-cloth.md](bench-cloth.md#le-mac)), le budget de 0,5 ms n'est pas démontré. |
| Hors banc, par image | cheveux des huit coiffures les plus chargées 0,041 ms ; regard et expressions 0,023 ms au 95ᵉ centile ; étage du gardien 0,09 ms par gardien qui pose |
| `public/models/motion.glb` | 1 915 364 octets (1 887 980 avant le prompt 6, budget 2,6 Mo) ; somme avec `anims.glb` et `town.glb` 4 812 056 octets, sous le plafond de 4 900 000 du test |
| Géométrie | 66 os par personnage ; 17 386 triangles affichés au niveau proche (18 455 pour un gardien), 13 800 au niveau léger, plus 1 330 à 2 422 pour la coiffure |
| Niveau léger | au-delà de 26 m ou sur téléphone à quatre cœurs logiques ou moins : sans particules de l'ourlet, sans cartes de mèches, sans forme du coude |
| Fichier autonome | 15,64 Mo après la fusion (12,32 Mo avant : `main` y ajoute la coupe et ses images), `node scripts/controle-portable.mjs` réussi en 1 280 × 800, 844 × 390 et 390 × 844 |
| 60 images/s sur téléphone Android de milieu de gamme | **non mesuré** : le poste n'a ni téléphone ni processeur graphique |

## Planches et films avant et après

Tout est dans [docs/renders/personnages/](renders/personnages/), décrit dans [renders/README.md](renders/README.md#personnages-prompt-6) :

- `planches/avant`, `planches/apres`, `planches/cote-a-cote` : 178 planches par série, en 1 920 × 1 080 et 390 × 844 (`-mobile`) ; face, dos, profil, trois quarts, épaules, col, manches, visage, en course, et les douze coupes de profil et de dos.
- `films/avant`, `films/apres`, `films/cote-a-cote` : quinze films de 5 s en 960 × 540 (repos, marche, course, sprint, freinage, demi-tour, conduite, passe, frappe, tacle, touche, célébration, gardien en attente, en plongeon, en relance), deux ralentis des épaules et du maillot de face et de dos, le penalty du gardien et les prises au niveau léger (`-leger`). Prises de relecture : appuis en caméra fixe (`appuis-*`), distance de match en 960 × 540 et 390 × 844 (`match-*`), cheveux en course pour les douze coupes (`cheveux-course-*`).
- `tenues`, `pieds`, `tacles`, `visages` : la série historique de `scripts/renders.mjs`, `avant` et `apres`.

Pour les refaire :

```sh
npm run personnages -- --tag apres
git worktree add ../pg-avant 2075ba7 && ln -s "$PWD/node_modules" ../pg-avant/node_modules
npm run personnages -- --root ../pg-avant --tag avant
npm run personnages -- --lot cote-a-cote --debit 520k --qualite 66
node scripts/renders.mjs --tag apres --out docs/renders/personnages --lot tenues,pieds,tacles,visages
```

Sur le poste de travail (rendu logiciel, deux cœurs), une série complète de planches prend environ 4 min, quinze films environ 10 min, les 22 prises de relecture environ 21 min.

## Ce qui reste

### Non mesuré

- **Rien n'a été mesuré sur le Mac de LN.** Le budget de 0,5 ms au 95ᵉ centile pour les poses, ressorts et matrices des huit joueurs n'est pas démontré : le poste de travail donne 0,50 à 0,55 ms, et l'estimation pour le Mac va de 0,21 à 0,80 ms. À mesurer avec `npm run bench-cloth`.
- **Rien n'a été mesuré sur un téléphone Android.** Les 60 images par seconde avec huit joueurs et le public ne sont pas démontrées. Le niveau léger est choisi comme avant (26 m, quatre cœurs logiques), sans mesure sur appareil.
- **Aucun processeur graphique réel.** Toutes les prises sont en rendu logiciel. L'alpha-à-couverture des cartes de mèches n'a jamais été vu sur un GPU de téléphone ou d'ordinateur ; l'ombre des paupières, les ombres de contact et les plis dessinés par le shader non plus.
- Les trois tests de navigateur cités plus haut dépassent leurs délais sur ce poste (deux à chaque exécution, le troisième selon la charge). À relancer sur une machine avec processeur graphique.

### Défauts, du plus visible au moins visible

Relevés par le relecteur du tour 4, aucun classé net, non corrigés :

- **Manche en entonnoir.** La manche s'ouvre en entonnoir sombre, plus large que l'épaule, pendant trois à quatre images quand le bras recule vers la caméra (gros plans de dos, `cheveux-course-queue` de 2,23 à 2,30 s).
- **Tache grise sur le short.** Un rectangle gris sur le devant du short dans `ralenti-epaules-face` (0,63, 1,04 et 3,13 s) : l'ombre de contact de l'ourlet se lit comme une salissure.
- **Main à l'oreille.** En course, la main avant monte jusqu'à l'oreille (`cheveux-course-taper` à 1,46 s). Elle n'entre pas dans la tête, mais le geste est trop haut.
- Réserves : sur téléphone l'avant et l'après restent proches (la note de lisibilité vaut pour l'ordinateur) ; la mèche du taper se lit comme une boule sombre sur le front vu de face ; la queue de cheval reste plus châtain que l'orange d'origine ; le short bouge encore peu au sprint.

Défauts relevés pendant le travail :

1. **Distance de match et téléphone.** Aux trois premiers tours, le relecteur distingue à peine l'avant de l'après dans la vue de match, plus encore en 390 × 844, où un joueur fait une quarantaine de pixels : on y lit le V du col, la séparation maillot-short, les coiffures et la pente d'épaules. Les plis, l'ombre des manches, les cartes de mèches et le reflet des cheveux ne s'y lisent pas.
2. **Bouche peu lisible en plan large.** À 960 × 540, dans le sprint, la course et le freinage, la bouche ouverte fait 3 à 4 pixels : une tache, pas une forme. À la frappe, la concentration se lit aux sourcils seulement. Les yeux sont plus petits (fente de 44 à 58 mm contre 65) et moins blancs qu'avant, ce qui rend les visages plus sérieux ; LN perd son grand sourire de repos. À l'échelle du match, le regard ne fait ni mieux ni pire qu'avant (4 à 6 pixels par œil sur téléphone).
3. **Mains à la touche.** Les paumes prennent le ballon plus sur les côtés (part latérale 0,84 contre 0,76), mais restent en partie dessous : le bras est déjà allongé de 21 % par le jeu, 35 % avec la nouvelle prise. À la touche, la cheville est étirée de plus de 2 cm sur 26 images sur 1 264 et le talon se lève sur 17 % des appuis ; la manche du bras levé touche la tempe sur 2 poses de la sonde.
4. **Demi-tour.** Quand le pied d'appui est planté à 22 cm sur le côté et que le corps pivote de 180°, les pieds peuvent finir croisés (7 poses de course sur 2 344) et l'ourlet touche le dos du short. Le retard du bas du maillot au demi-tour est mesuré mais peu lisible ; au-delà de 16° de retard, il entre dans le short. Sur le test synthétique, le pivot se fait sur un pied posé dans 11 cas sur 18.
5. **Gardien.** Pour un ballon à moins d'un mètre de l'axe, les bras sont pliés au contact : l'extension complète ne se voit qu'au-delà. La relance au pied n'est pas traitée (geste de la frappe du jeu) ; le lâcher de la relance à la main ressemble à l'avant de face ; le ballon armé repart du point de la simulation (saut d'environ 30 cm à la première image du lancer, non mesuré). La garde se lit peu de face à la distance de jeu. Talons à plat en garde. Couché, le tissu passe jusqu'à 33 mm sous le sol ; au penalty, l'épaule du dessous flotte à 17 cm. Glissement des pas chassés 0,120 m/s (0,091 au premier tour de corrections). Au penalty, le gant du dessus finissait dans les cheveux au second tour de corrections ; le bras a été allongé depuis (`14f6483`), sans film relu dans cette fiche. Aucune prise en plongeant n'a pu être filmée : la simulation n'en produit pas.
6. **Freinage.** Le dos cabré (28° à 1,2 s, 16° à 1,6 s) se lit mal de face.
7. **Cheveux.** La calotte du modèle garde son casque anguleux et ses rainures sous toutes les coupes sauf le taper ; un léger rebord du voile se devine aux coins de la nuque. Les touffes crépues gardent des facettes de près. Le reflet anisotrope se voit peu sur les teintes sombres. Les tresses sont des cordons à croisements peints, sans raie dessinée sur le crâne. Les vanilles bougent peu (butée 18°) ; les locks font 5 cm de diamètre, ont perdu leurs perles jaunes et leurs pointes descendent 1,3 mm sous la hauteur du haut du col. Le frémissement de l'afro (1,5°) n'est pas visible. Sur les prises de l'étape 6, la coupe « court » sur peau claire finissait par une ligne horizontale nette à la nuque ; non revérifié après les corrections de la calotte.
8. **Plis de tension discrets.** Les plis sont dessinés par le shader et ne se voient qu'en gros plan ; ceux du dos (bras en avant) et les diagonales (buste tourné) n'ont été vérifiés que sur une planche forcée et par test. Le mélange de cartes de normales piloté par l'étirement demandé n'est pas fait ; les clés `Reach` et `Twist` ont été retirées pour tenir la taille du modèle.
9. **Épaules et manches.** Aucune forme corrective du deltoïde ni de l'aisselle : la peau n'existe pas sous le maillot dans le modèle distribué. De face, la tête de manche reste une petite épaulette ; de profil en course, le dessus de la manche garde un angle et une encoche, et le trait d'encre est double par endroits. La manche courte reste pleine de face. Le raglan d'une autre couleur de la référence de LN n'est pas fait, pour ne pas toucher aux couleurs des tenues.
10. **Tissu en match.** Hors échantillons exigés, la sonde de quatre matchs trouve encore 53 poses fautives sur 3 500, surtout des genoux et des cuisses qui se frôlent en course et l'ourlet devant la cuisse levée aux frappes en course (7 sur 74) et aux tacles glissés (7 sur 12). L'ombre de l'ourlet ne se voit pas sur un short sombre. Le relecteur a vu le bas d'un short prendre par endroits une teinte grise ; non expliqué.
11. **Mouvement.** La marche ne change presque pas à l'œil ; la touche, la passe et la célébration changent peu.
12. **Pieds.** Un pied frôlait le sol pendant trois images à la reprise après un demi-tour (premier tour de corrections, non revérifié). Au tacle glissé, le glissement atteint 100 mm au pire sur un appui repris.
13. **Tête et cou.** Le trait de mâchoire reste marqué de face et une ombre plate remplit le V du col.
14. **Technique.** Le niveau léger ne coupe ni le recul des globes, ni les chaînes de cheveux, ni la coque d'encre des coiffures. Le modèle de secours `players.glb` n'a pas l'ombre des paupières. La séparation balancement / torsion de l'avant-bras est indéfinie à 180° de balancement.

### Ce que la fusion avec `main` laisse de côté

- **Remise de la coupe.** Vérifiée sur films, sur la photo souvenir du vrai jeu et par `tests/ceremonie.test.mjs` (paume à 1,7 mm du socle au plus), pas par un relecteur séparé. Le test ne couvre ni le tissu ni les pieds de la cérémonie : ils ne sont vus que sur les films. Pendant le saut, la main d'un partenaire passe contre son bandeau, comme sur `main`. La main basse du gardien et celle de son voisin se superposent sur la photo, comme sur `main`.
- **Effets de `main` et gros plans.** De près, la poussière et les marques de sol couvrent le pied d'appui, et l'éclat de l'arrêt couvre le buste du gardien. À la distance de jeu ce sont de petites marques. Le banc des personnages les masque ; dans le jeu, rien n'est changé.
- **Série « après ».** Elle n'est pas refaite : effets masqués, sept prises refaites après la fusion sont identiques à l'octet près à la série commitée. Elle montre donc les personnages sans les effets de `main`.
- **Studio des bandes-annonces.** Son greffon de caméra vise une ligne de `scene.ts` que `main` a supprimée avec l'arrivée de `src/vfx` ; seules `trio`, `filet` et le but de `tonnerre` gardent leur cadrage. Antérieur à la fusion, non corrigé (hors périmètre). Les deux bandes-annonces livrées montrent les personnages d'avant.
- **Tests des personnages.** Les matchs `sunday` et `three` de quatre fichiers de tests et de la sonde de traversées sont devenus `timed` et `mini` ; aucun plafond n'a bougé.
- Toujours vrai après la fusion : **rien n'est mesuré sur le Mac de LN ni sur un téléphone Android**, et aucune image ne vient d'un vrai processeur graphique.
