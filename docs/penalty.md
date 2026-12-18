# Penalties côté gardien

## Diagnostic avant correction · 0.8.0

[Journal des 200 tirs](penalty-avant.csv) · `node --experimental-strip-types scripts/diagnostic-penalty.mjs penalty-avant.csv` sur le commit des mesures initiales. La Santé, tireur IA normal, graines et puissance réelles consignées. Le banc fait passer les entrées par PenaltyDesk puis Match à 120 Hz. Il confirme la bonne direction 10 pas avant le tir, au clavier avec Tir, au stick gauche avec A, au doigt par glissement. La gauche et la droite sont celles de la vue du tireur en 0.8.0. La zone centrale couvre le tiers du but. Le haut commence à mi-hauteur.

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
