# Penalties côté gardien

## Diagnostic avant correction · 0.8.0

[Journal des 200 tirs](penalty-avant.csv) · `node --experimental-strip-types scripts/diagnostic-penalty.mjs penalty-avant.csv` sur le commit des mesures initiales `e803a1c`. La Santé, tireur IA normal, graines et puissance réelles consignées. Le banc fait passer les entrées par PenaltyDesk puis Match à 120 Hz. Il confirme la bonne direction 10 pas avant le tir, au clavier avec Tir, au stick gauche avec A, au doigt par glissement. La gauche et la droite sont celles de la vue du tireur en 0.8.0. La zone centrale couvre le tiers du but. Le haut commence à mi-hauteur.

| Entrée | Tirs | Arrêts | Buts | Ratés sans arrêt |
|---|---:|---:|---:|---:|
| Clavier | 67 | 22 | 39 | 6 |
| Stick | 67 | 26 | 33 | 8 |
| Glissement | 66 | 23 | 38 | 5 |
| Total | 200 | 71 | 110 | 19 |

Les temps sont en millisecondes par rapport à la frappe. Pour comparer même les ballons arrêtés, les deux mains sont échantillonnées à l'instant où le tir aurait atteint la ligne sans obstacle, en mètres monde. La distance minimale échantillonnée à 120 Hz relie le centre de la balle à l'axe le plus proche du squelette de collision, avant soustraction des rayons.

- **35,5 % d'arrêts malgré le bon choix.** En haut 23 sur 89, en bas 48 sur 111. Au-delà de 80 % de la demi-largeur, seulement 2 arrêts sur 41. Sur les buts, l'écart médian à l'axe du corps ou du membre le plus proche atteint 43,6 cm.
- Le ballon rejoint la ligne en 330 ms en médiane. Le gardien attend déjà 100 ms avant d'allonger le bras et termine le geste à 350 ms. La main extérieure plafonne à environ 2,1 m en bas et 1,7 m en haut sur les 2,9 m disponibles. La tolérance de contact au gant n'est que de 21 cm, ballon compris.
- Le choix confirmé part immédiatement, ici 83 ms trop tôt dans les 200 cas. Sans confirmation, une direction seule déplace le gardien sur la ligne. Le stick gauche cumule déplacement et choix du côté. Un choix anticipé peut même entraîner une correction du tir IA avant la frappe.
- Les deux gants, les bras, le tronc et les jambes sont déjà testés. Aucun passage à moins de 11 cm sans contact dans cet échantillon. Les trois sous-pas à 120 Hz réduisent le risque sans garantir la détection en cas de contact tangent.

## Après correction

[Rejeu des 200 mêmes tirs](penalty-apres.csv), régénéré avec `node --experimental-strip-types scripts/diagnostic-penalty.mjs`. Les 200 impulsions partent à la frappe. On obtient 52 arrêts au clavier, 50 au stick et 46 au doigt, soit 148 arrêts, 46 buts et 6 ratés.

Sur le banc distinct à puissance constante de 65 %, `tests/penalty.test.mjs` vérifie les mêmes 1 000 verdicts par cas à 60, 120 et 144 images/s.

| Lecture | Arrêts |
|---|---:|
| Bonne direction et bonne hauteur | 71 % |
| Bonne direction, hauteur inversée | 25,2 % |
| Côté opposé | 3 % |
| Choix des six secteurs au hasard | 19,7 % |
| Gardien IA contre des visées uniformes | 18,6 % |

Les gants atteignent environ 2,60 m sur 2,90 m. La marge autour du gant, en plus des rayons physiques, vaut 18,9 cm du bon côté. La main accompagne la hauteur de la balle sur les derniers décimètres. Les mains et les bras sont balayés en mouvement à chaque sous-pas. Les prises, renvois, claquettes et contacts légers dépendent de la vitesse et de l'incidence. Le test du squelette GLB conserve sa limite de 5 cm sur 500 arrêts.

En défense, incline le stick gauche, utilise les flèches ou ZQSD, ou glisse sur la moitié droite de l'écran. Une diagonale vers le haut vise le haut du but. La direction horizontale garde le bas. Choisis à nouveau avant la frappe pour corriger. Le dernier choix reste indiqué sur ton écran, hors écran partagé. Maj ou RT/R2 avec la direction permet de se décaler, comme la moitié gauche de l'écran tactile. L, Carré/X ou Feinte lève les bras. Le gardien peut encore finir son extension après une décision dans les 150 ms. Au-delà, il pousse tard. Le ralenti marque 60 à 75 ms d'arrêt à l'impact, sauf en effets réduits.

## Le duel à l’écran

En séance, le tireur place la balle puis recule et regarde le gardien pendant 2,50 s. L'attente et les 72 pas d'élan portent la durée avant le tir à 4,05–5,9 s. Le joueur peut déjà préparer sa frappe. Après le premier tir, Passe ou le bouton « Passer l’entrée » saute la pose. Le chronomètre de l'hôte pilote les deux écrans, y compris le saut. Les 50 séances à deux instances avec 150 ms de retard dans chaque sens vérifient l'ordre, les résultats et les scores.

La caméra du tireur conserve la projection utilisée pour viser et le repère de précision. Sur l'écran du gardien, le filet passe au premier plan en transparence et les commandes horizontales s'inversent une seule fois pour suivre la nouvelle vue. Le journal après correction donne donc le choix horizontal vu du gardien, opposé à l'axe du tireur. En local sur écran commun, la vue reste celle du tireur et le repère du gardien est caché. Le tableau de séance reste visible. Les encouragements et les sifflets proviennent des deux tribunes opposées.
