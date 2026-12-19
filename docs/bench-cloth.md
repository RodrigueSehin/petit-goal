# Temps CPU du tissu pour huit joueurs

## Reproduire la mesure

Depuis la racine du projet, avec les dépendances installées et Node 22.22.2, lancer la commande suivante.

```sh
node --experimental-strip-types scripts/bench-cloth.mjs
```

Le script écrit un relevé JSON sur la sortie standard. Il charge le modèle du jeu, décode les buffers Meshopt, puis crée les huit hiérarchies PlayCanvas. Pour chaque niveau de détail, il écarte 360 images de chauffe et en mesure 1 440 à pas fixe de 1/60 s. Chaque image comprend deux intégrations à 120 Hz des 22 ressorts de chacun des huit joueurs, soit 352 mises à jour de ressort.

Les trajectoires sont déterministes et décalées d’une demi-seconde par joueur. Chaque cycle de quatre secondes passe par un démarrage, un sprint à 5,8 m/s, une frappe, un virage, un arrêt et des bras levés. La préparation des poses et le décodage précèdent le chronométrage. Le script vérifie l’activation des quatre correctifs et cumule les positions pour contrôler la répétabilité.

## Résultats du premier passage instrumenté

Mac Apple M5, macOS 27.2.1, arm64, Node 22.22.2. Toutes les durées sont en millisecondes **pour huit joueurs réunis par image**. Le p95 correspond à la 1 368ᵉ durée classée par ordre croissant. Chaque cumul a son propre p95 calculé sur les 1 440 intervalles complets.

| Détail | Calcul | CPU moyen | CPU p95 | Temps écoulé moyen | Temps écoulé p95 |
|---|---|---:|---:|---:|---:|
| Proche | Ressorts, rotations et correctifs | 0,035 | 0,072 | 0,037 | 0,080 |
| Proche | Matrices de toutes les articulations | 0,042 | 0,106 | 0,048 | 0,112 |
| Proche | Ressorts, correctifs et matrices | 0,077 | 0,177 | 0,085 | 0,187 |
| Proche | Positions de 26 176 sommets | 0,946 | 1,391 | 1,007 | 1,659 |
| Proche | Total avec déformation CPU | 1,024 | 1,514 | 1,092 | 1,776 |
| Lointain | Ressorts, rotations et correctifs | 0,036 | 0,070 | 0,040 | 0,073 |
| Lointain | Matrices de toutes les articulations | 0,045 | 0,103 | 0,047 | 0,108 |
| Lointain | Ressorts, correctifs et matrices | 0,081 | 0,171 | 0,087 | 0,177 |
| Lointain | Positions de 12 072 sommets | 0,460 | 0,844 | 0,503 | 0,869 |
| Lointain | Total avec déformation CPU | 0,541 | 0,981 | 0,590 | 1,032 |

## Répétabilité

Trois lancements indépendants du script ont donné les mêmes sommes de contrôle. Les intervalles ci-dessous donnent les extrêmes des trois relevés CPU, en millisecondes par image.

| Détail | Calcul | Moyennes | p95 |
|---|---|---:|---:|
| Proche | Ressorts, rotations et correctifs | 0,026 à 0,052 | 0,031 à 0,099 |
| Proche | Ressorts, correctifs et matrices | 0,055 à 0,128 | 0,069 à 0,266 |
| Proche | Total avec déformation CPU | 0,791 à 1,302 | 0,925 à 2,012 |
| Lointain | Ressorts, rotations et correctifs | 0,026 à 0,043 | 0,030 à 0,088 |
| Lointain | Ressorts, correctifs et matrices | 0,054 à 0,102 | 0,065 à 0,219 |
| Lointain | Total avec déformation CPU | 0,389 à 0,588 | 0,456 à 1,064 |

## Portée et limites

- `solver` exécute la fonction du jeu `tailoring`. Elle calcule forces et limites, pose les rotations et écrit les poids correctifs des deux niveaux de détail dans les tableaux de contrôle de `skin-sample.mjs`. Le coût de l’instance graphique PlayCanvas est exclu.
- `matrices` reconstruit les matrices de tous les os, y compris ceux partagés avec le corps. Ce coût dépasse donc la seule mise à jour des os propres au tissu.
- `positions` applique sur CPU les correctifs et les quatre poids de chaque sommet des six maillots, deux tenues de gardien, huit shorts et huit paires de chaussettes affichés. La doublure et l’encre sont incluses. Dans le jeu, la déformation des sommets passe par le GPU. Le calcul CPU sert au contrôle du maillage. Il exclut normales, ombres, transferts GPU et rendu.
- `process.threadCpuUsage()` additionne les microsecondes utilisateur et système du thread JavaScript. `performance.now()` mesure aussi l’attente. Le coût des lectures d’horloge reste inclus. Charge concurrente, gestion thermique et compilation à chaud peuvent faire varier les chiffres.
- Le budget de 1,5 ms est respecté sur ce Mac pour le solveur et pour son cumul avec les matrices sur les trois relevés. Au niveau proche, le p95 du contrôle complet sur CPU dépasse 1,5 ms lors de deux lancements sur trois. Aucune mesure Android, GPU ou de cadence d’un match complet n’est déduite de cet essai.

Le SHA-256 de `public/models/motion.glb` est `d6793c583ee2dd2ebcd383c5b47a22eb95b3a225111ee55c691ffcbacaffda02`. Les sommes de contrôle arrondies valent 103 086 786 et 47 748 464 pour les niveaux proche et lointain.

## Squelette 0.10 (étape 3 du prompt 6)

Le squelette passe de 50 à 66 os et le banc chronomètre maintenant la couche corps avec les ressorts (`r.apply` puis `tailoring`), comme dans le jeu. Mesure du 18 décembre 2026 sur le poste de travail du prompt 6, pas sur le Mac : Linux x86_64, Xeon à 2 cœurs partagés avec un autre travail, Node 22.23. Sur cette machine `process.threadCpuUsage()` n'a qu'une résolution de 4 ms : le p95 CPU n'y a pas de sens, les p95 ci-dessous sont des temps écoulés. Trois lancements de chaque code, millisecondes par image pour huit joueurs.

| Détail | Calcul | Avant (`2075ba7`), moyenne | Avant, p95 | Squelette 0.10, moyenne | Squelette 0.10, p95 |
|---|---|---:|---:|---:|---:|
| Proche | Corps, ressorts et correctifs | 0,059 à 0,075 | 0,085 à 0,099 | 0,072 à 0,100 | 0,103 à 0,133 |
| Proche | Matrices de toutes les articulations | 0,078 à 0,106 | 0,121 à 0,142 | 0,088 à 0,148 | 0,124 à 0,194 |
| Proche | Corps, ressorts, correctifs et matrices | 0,137 à 0,181 | 0,193 à 0,225 | 0,160 à 0,248 | 0,196 à 0,307 |
| Lointain | Corps, ressorts, correctifs et matrices | 0,098 à 0,149 | 0,130 à 0,195 | 0,145 à 0,166 | 0,181 à 0,248 |

Le p95 le plus haut relevé, 0,307 ms, reste sous le budget de 0,5 ms sur une machine environ deux fois plus lente que le Mac de référence. La mesure sur le Mac reste à refaire. Les sommes de contrôle valent 103 073 191 et 47 716 939 (elles changent avec la ligne d'épaules) ; le SHA-256 de `public/models/motion.glb` est `787118965add0adffcde9bd02cefabf7e7e97c71d5df34500613ca6a7ecd6c50`.

## Os de tissu et particules (étape 4 du prompt 6, chantier « tenues »)

Le tissu calcule en plus, par joueur et par image : les pilotes de `Drape`, `Yoke`, `Back`, `Collar` et `Bib`, 16 particules et 56 contraintes pour le bas du maillot (deux sous-pas), cinq capsules, et six bords d'ombre de contact. Le niveau lointain n'a pas de particules. Le banc passe maintenant `leger` et `gardien` à `tailoring`.

Mesures du 18 décembre 2026 sur le poste du prompt 6 (Linux x86_64, 2 cœurs partagés entre cinq chantiers, charge moyenne de 5 à 13 pendant les essais, Node 22.23), pas sur le Mac. Dans ces conditions le p95 n'a pas de sens : celui du code de départ varie lui-même de 0,41 à 1,42 ms d'un lancement à l'autre. Seules les moyennes se comparent. Millisecondes par image pour huit joueurs.

| Mesure | Départ (`21a26ac`) | Avec os de tissu et particules | Écart |
|---|---:|---:|---:|
| Tissu seul, niveau proche, meilleure de 12 séries de 600 images | 0,039 | 0,125 | +0,086 |
| Tissu seul, niveau lointain, même mesure | 0,039 | 0,085 | +0,046 |
| Couche corps, tissu et matrices, niveau proche, même mesure | 0,114 | 0,218 | +0,104 |
| `bench-cloth`, cumul solveur et matrices, niveau proche, moyenne de deux lancements | 0,34 à 0,46 | 0,44 à 0,63 | ×1,3 à 1,4 |

Rapport avec le Mac : la recherche tissu donne un facteur 2,1 entre cette machine au calme et le Mac de LN pour le solveur d'avant (0,073 ms contre 0,035). Sous la charge des essais ci-dessus, le facteur mesuré est de 4,5 à 6 (cumul de départ 0,34 à 0,46 ms ici, 0,077 ms sur le Mac). En appliquant le rapport des moyennes (×1,3 à 1,4) au p95 du Mac (0,177 à 0,266 ms), l'estimation est de 0,25 à 0,37 ms au 95ᵉ percentile, sous le budget de 0,5 ms. C'est une estimation : la valeur est à mesurer sur le Mac avec `npm run bench-cloth`.

Le niveau lointain coûte encore 0,046 ms de plus qu'au départ : pilotes et bords d'ombre y restent calculés.

## Après intégration des cinq chantiers (étape 5 du prompt 6)

Le banc passe maintenant à la couche corps le contexte du jeu (vitesse, phase de foulée, horloge, geste libre, coupure à la première image seulement) : contre-rotation, clavicules, retards et report de poids font leur vrai travail. Avant ce changement chaque image était traitée comme une coupure.

Mesure du 19 décembre 2026 sur le poste du prompt 6, seul sur la machine (Linux x86_64, Xeon 2,1 GHz, 2 cœurs, charge moyenne 1,6, Node 22.23). **Pas sur le Mac.** Temps écoulés, millisecondes par image pour huit joueurs, trois lancements.

| Détail | Calcul | Moyenne | 95ᵉ centile |
|---|---|---:|---:|
| Proche | Corps, ressorts, particules et correctifs | 0,283 à 0,295 | 0,357 à 0,389 |
| Proche | Matrices de toutes les articulations | 0,119 à 0,123 | 0,165 à 0,174 |
| Proche | Corps, tissu et matrices | 0,403 à 0,418 | 0,500 à 0,546 |
| Lointain | Corps, ressorts et correctifs | 0,209 à 0,227 | 0,255 à 0,314 |
| Lointain | Corps, tissu et matrices | 0,315 à 0,342 | 0,375 à 0,456 |

Sur la même machine, le code d'avant le prompt 6 (`2075ba7`) donnait 0,137 à 0,181 ms de moyenne et 0,193 à 0,225 ms au 95ᵉ centile pour le cumul proche : le cumul a été multiplié par 2,3 à 3,0.

Conversion vers le Mac de LN, deux méthodes, aucune n'est une mesure :

- par le rapport des machines (2,1 d'après la recherche tissu, 1,8 à 2,35 d'après les moyennes d'avant : 0,137 à 0,181 ms ici pour 0,077 ms sur le Mac) : 0,21 à 0,30 ms au 95ᵉ centile ;
- par le rapport des moyennes appliqué au 95ᵉ centile relevé sur le Mac (0,177 à 0,266 ms × 2,3 à 3,0) : 0,41 à 0,80 ms. Cette méthode est pessimiste, le 95ᵉ centile du Mac venant surtout de pauses qui ne grandissent pas avec la charge.

Le budget de 0,5 ms au 95ᵉ centile n'est donc **pas démontré** : il tient selon la première méthode, pas selon la seconde. À mesurer sur le Mac avec `npm run bench-cloth`.

Hors banc, mesurés par les chantiers sur ce poste (machine alors chargée) et à ajouter par image : simulation des cheveux des huit coiffures les plus chargées 0,04 ms, regard et expressions 0,023 ms au 95ᵉ centile, étage du gardien 0,09 ms par gardien quand il pose (0,022 ms au repos).

Ce que coupe le niveau léger (au-delà de 26 m, ou téléphone à quatre cœurs logiques ou moins) : les 16 particules de l'ourlet et le plastron (−0,07 ms pour huit joueurs), les cartes de mèches (huit appels de dessin), la forme corrective du coude. Il garde les pilotes des os de tissu, les ombres de contact, les chaînes de cheveux, l'ombre des paupières (calculée dans le fragment) et le recul des globes.

Tailles : `motion.glb` 1 813 440 octets (budget 2,6 Mo ; somme avec `anims.glb` et `town.glb` 4 710 132 octets, plafond du test 4,9 Mo). Fichier autonome `npm run portable` : 12,32 Mo, contrôlé par `node scripts/controle-portable.mjs` en 1 280 × 800, 844 × 390 et 390 × 844. 66 os par personnage ; 17 386 triangles affichés au niveau proche (18 455 pour un gardien), 13 800 au niveau léger, plus 1 247 à 2 358 pour la coiffure. Sommes de contrôle du banc : 109 423 488 et 50 431 903 ; SHA-256 du modèle mesuré `948c1460ad00695b2e8d9e03bd09097b775095ec32c2df397380c386d6fc9d1d` (avant la simplification des maillages légers qui garde les couleurs ; elle ne change pas le nombre de triangles).

Cadence sur téléphone Android de milieu de gamme : non mesurée. Le poste n'a ni téléphone ni processeur graphique.


Les deux tours de corrections de la relecture (demi-tour planté sur un pied, élan de l'ourlet au freinage, bouches, garde du gardien) n'ont pas été remesurés avec ce banc : les valeurs ci-dessus sont celles de l'intégration.

### Tour 3 de corrections (lot tissu, 19 décembre 2026)

Mesures sur le poste du prompt 6, **pas sur le Mac**, machine chargée par les rendus des autres lots (charge moyenne 3,9 à 4,1). Le banc `npm run bench-cloth` y est trop bruité pour conclure. En alternant le code de départ du tour (`cb074c0`) et ce tour, à l'appel suivant : 0,377 et 0,383 ms de moyenne pour « solver » au niveau proche, 0,681 et 0,729 ms au 95ᵉ centile pour « solverAndMatrices ».

Ce que compte « solver » dans le banc : pour huit joueurs, la couche corps (`apply`) puis le tissu (`tailoring` : pilotes des os de tissu, particules de l'ourlet, charnières, correctifs et, sans application, les ombres de contact recalculées à chaque image). Part du tissu, mesurée seule par une copie du banc qui chronomètre `tailoring` à part, médiane par image pour huit joueurs, trois paires alternées : 0,183 à 0,194 ms au départ, 0,183 à 0,188 ms après. L'élan de l'ourlet, son évasement et la poussée du short ont été ajoutés sans coût net, grâce à quatre changements :
- capsules du corps lues sur les rotations locales, sans matrice monde ;
- capsules écartées d'un test de sphère englobante quand elles sont loin ;
- cuisses pendantes non testées ;
- pas de Verlet déroulé.

Dans le jeu, les ombres de contact ne sont plus recalculées au `prerender` pour un joueur dont aucun maillot n'a été dessiné à l'image précédente.

Répartition dans le tissu, profil à 50 µs :
- particules et pilotes de `drape.ts` : 56 %, dont pilotes 12 %, écriture des os 8 %, capsules 9 % ;
- ombres de contact : 21 %. Presque tout ce temps vient de la synchronisation des matrices monde qu'elles déclenchent, qui serait faite de toute façon avant le dessin.

L'objectif de 0,45 ms au 95ᵉ centile pour « solverAndMatrices » n'est pas atteint : le tissu n'en représente qu'environ 0,19 ms, le reste vient de la couche corps et des matrices.

## Passe d'optimisation du budget (19 décembre 2026)

Poste du prompt 6 (Linux x86_64, Xeon 2,1 GHz, 2 cœurs, Node 22.23), **pas le Mac**. Un rendu de films tournait pendant toute la passe (charge moyenne 2,4 à 3,5) : les chiffres ci-dessous sont des mesures alternées dans la même fenêtre, code de départ de la passe (`a4d68a0`) puis code optimisé, six paires de lancements complets de `npm run bench-cloth`. Le banc donne maintenant aussi la médiane (`median`).

### Où part le temps

Profil du banc réel (`node --cpu-prof`, échantillons de 25 µs). La déformation CPU de contrôle prend 63 % du lancement ; elle vide les caches entre deux images, si bien que le solveur et les matrices partent chaque image de données froides. Dans « solverAndMatrices » :

| Bloc | Part |
|---|---:|
| Tissu (`tailoring`) | 47 % |
| dont particules de l'ourlet et pilotes (`drape.ts`) | 18 % |
| dont ombres de contact (presque tout : synchronisation des matrices monde qu'elles déclenchent) | 12 % |
| Couche corps (`appliquer`) | 25 % |
| Matrices (synchronisation des 36 os restants, 66 produits par la matrice inverse, `reprendre`) | 28 % |

Les fonctions de la hiérarchie PlayCanvas (`getWorldTransform`, `setLocal*` et marquage des sous-arbres, `mul2`) font environ 40 % du total. Elles ne sont pas répétées : un compteur posé sur `_sync` relève 67 synchronisations par joueur et par image dans le banc pour 77 nœuds, une seule par nœud ; `findByName` n'est appelé que 0,07 fois par joueur et par image (redistribution des paramètres d'ombre, toutes les 90 images). Le reste est du calcul réparti sans point chaud : aucune ligne de notre code ne dépasse 2 % du temps du solveur et des matrices.

### Changements, tous sans effet sur les poses

- Tissu : contraintes de l'ourlet dans des tableaux typés, pseudo-forces des particules calculées une fois par image, test de la sphère englobante avant l'appel de la capsule, bornes précalculées, parts de retard des pilotes calculées une fois sans fermeture créée à chaque image, une seule écriture de rotation pour manches et poignets, drapeau des clés de frappe calculé à la construction (un `startsWith` par clé et par image avant).
- Niveau léger : butées des charnières d'ourlet calculées une fois par image au lieu d'une fois par sous-pas, amortissement des côtés précalculé (une puissance par charnière et par image avant).
- Couche corps : état du geste remis à zéro champ par champ au lieu de deux `Object.assign`, nuque et buste d'avant la 0.10 non recalculés quand les étages les réécrivent (la mémoire de la nuque avance toujours), ressort `Spring` qui garde sa pulsation et ne recalcule l'exponentielle que si `dt` change.
- Hors banc : clés des visages (`expression.ts`) et nœuds des maillots (ombres de contact au `prerender`) cherchés une fois au lieu de par nom à chaque image.
- Lecteur `skin-sample.mjs` : os dans un tableau comme `SkinInstance`, au lieu d'une recherche dans une `Map` par os et par image, et pas de recopie du contexte quand la couche est déjà appliquée. Ce gain est du banc, pas du jeu : environ 0,01 ms sur « matrices ».

Parité : un banc hors dépôt joue le scénario de `bench-cloth` (niveaux proche et léger, 900 images, une sur cinq relevée) et deux matchs simulés de 12 s avec `tests/fixtures/vivant.mjs` (étage du gardien actif, tissu compris), avec l'ancien et le nouveau code. Il compare les 66 matrices de peau, un sommet déformé sur onze des maillots, shorts et chaussettes affichés, les poids correctifs, les bords d'ombre et les plis, puis les matrices monde de tous les nœuds du match : 7 856 641 valeurs, **écart maximal 0** (résultats identiques au bit). Même chose pour le regard et les expressions (1 404 000 valeurs). La sonde `scripts/traversees-match.mjs` rend la même sortie, et les sommes de contrôle du banc ne changent pas (109 148 420 et 50 283 603).

### Résultats sur ce poste

Millisecondes par image pour huit joueurs, temps écoulé, « solverAndMatrices », six lancements de chaque code alternés.

| Détail | Mesure | Départ (`a4d68a0`) | Après | Écart |
|---|---|---:|---:|---:|
| Proche | Médiane des six médianes | 0,377 | 0,360 | −4 % |
| Proche | Moyenne des six médianes | 0,376 | 0,387 | bruit (un lancement à 0,51) |
| Proche | Moyenne des six moyennes | 0,407 | 0,430 | bruit (un lancement à 0,55) |
| Proche | 95ᵉ centile, extrêmes | 0,445 à 0,528 | 0,475 à 0,759 | bruit |
| Léger | Moyenne des six moyennes | 0,380 | 0,336 | −12 % |
| Léger | Moyenne des six médianes | 0,329 | 0,305 | −7 % |

Au niveau proche, le gain se perd dans le bruit de la machine chargée : seules les matrices baissent nettement (0,113 à 0,135 ms de moyenne au départ, 0,105 à 0,118 après, surtout le lecteur). Le budget de 0,45 ms au 95ᵉ centile sur ce poste n'est **pas atteint** : le 95ᵉ centile reste entre 0,47 et 0,57 ms hors lancement perturbé.

### Ce que le banc ne compte pas

Mesurés à part sur ce poste avec le même scénario, après le tissu, machine chargée, millisecondes par image pour huit joueurs :

| Calcul | Moyenne | Médiane | 95ᵉ centile |
|---|---:|---:|---:|
| Regard et expressions (`gaze`, clignements, bouches, sourcils) | 0,046 à 0,060 | 0,038 à 0,041 | 0,070 à 0,082 |
| Cheveux simulés, huit coiffures à chaînes (tresses, locks, queue, vanilles) | 0,068 à 0,082 | 0,056 à 0,069 | 0,086 à 0,122 |

Une partie de ces temps est la synchronisation des matrices de la tête et du buste qu'ils lisent, qui serait faite de toute façon avant le dessin. Le banc ne compte pas non plus les appuis (`sole.ts`) : dans un match simulé (pose, couche corps, appuis, tissu), le compteur relève 98 synchronisations par joueur et par image au lieu de 67 à 77, parce que les appuis lisent des positions monde puis réécrivent les jambes. C'est la piste suivante pour le jeu ; le banc ne la voit pas.

### Le Mac

Non mesuré. Sur le code d'avant le prompt 6 (`2075ba7`), le rapport entre ce poste et le Mac est de 1,6 à 2,35 sur les moyennes (0,137 à 0,181 ms ici, 0,077 à 0,085 ms sur le Mac) mais seulement de 1,0 à 1,2 sur le 95ᵉ centile (0,193 à 0,225 ms ici, 0,187 ms sur le Mac, dont le 95ᵉ centile vient surtout de pauses). Appliqués au 95ᵉ centile relevé ici après la passe (0,47 à 0,57 ms), ces rapports donnent **0,20 à 0,36 ms** par les moyennes et **0,39 à 0,57 ms** par les 95ᵉ centiles. Le budget de 0,5 ms au 95ᵉ centile sur le Mac est donc probable mais pas démontré ; la mesure reste à faire sur le Mac avec `npm run bench-cloth`.

## Après la fusion avec `main` (19 décembre 2026)

`main` ne touche ni la couche corps, ni le tissu, ni le lecteur de matrices ; la fusion ajoute deux états à la couche (`prise`, `fete`), lus une fois par personnage et par image. Quatre lancements alternés du commit d'avant la fusion (`6b17441`) et du code fusionné, sur ce poste, dont la vitesse varie d'un lancement à l'autre (deux paliers, autour de 0,40 et de 0,60 ms de moyenne). Millisecondes par image pour huit joueurs, temps écoulé, « solverAndMatrices », moyenne / médiane / 95ᵉ centile.

| Lancement | Avant la fusion, proche | Après, proche | Avant, léger | Après, léger |
|---|---|---|---|---|
| 1 | 0,415 / 0,389 / 0,601 | 0,395 / 0,377 / 0,537 | 0,335 / 0,312 / 0,483 | 0,324 / 0,308 / 0,423 |
| 2 | 0,612 / 0,564 / 0,890 | 0,620 / 0,564 / 0,921 | 0,454 / 0,397 / 0,747 | 0,423 / 0,387 / 0,615 |
| 3 | 0,573 / 0,538 / 0,771 | 0,593 / 0,554 / 0,898 | 0,415 / 0,377 / 0,650 | 0,392 / 0,349 / 0,650 |
| 4 | 0,622 / 0,579 / 0,914 | 0,567 / 0,527 / 0,844 | 0,414 / 0,380 / 0,612 | 0,388 / 0,359 / 0,603 |

Sommes de contrôle identiques des deux côtés (109148420 au niveau proche, 50283603 au niveau léger) : les poses du banc n'ont pas changé. L'écart entre avant et après est plus petit que l'écart entre deux lancements du même code. Rien de nouveau sur le Mac : la mesure y reste à faire.
