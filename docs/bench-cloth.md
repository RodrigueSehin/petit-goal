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
