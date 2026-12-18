# Course et conduite de balle

Révision 0.4 du 18 décembre 2026. Les six personnages conservent les mêmes pivots, les mêmes chaussures et les mêmes longueurs de membres. La [simulation](../src/match.ts) détermine où va chaque joueur. [La scène](../src/scene.ts) oriente le modèle et appelle [stridePose](../src/stride.ts) pour animer le déplacement. Les gestes spéciaux et leurs transitions restent pilotés par la scène.

## Ce qui a changé

Dans le passage étudié de 14,26 à 15,06 secondes, le talon se replie vite, le genou prend ensuite le relais et les bras fléchis équilibrent le virage. Les nouvelles trajectoires des personnages de Petit Goal sont dessinées à partir de ces observations. La séquence vidéo et ses personnages ne sont pas incorporés au jeu.

1. Au démarrage le buste se penche plus franchement. Au freinage il se redresse et le bassin descend. Une mémoire de vitesse et de virage amortit les changements de direction. Dans la courbe, le regard anticipe, les appuis s’élargissent et le bras extérieur aide à équilibrer le corps.
2. La vitesse détermine la cadence. Les pieds sont décalés d’un demi-cycle. Au sprint à 5,8 m/s en ligne droite, chaque jambe parcourt environ 2,16 cycles par seconde. Le porteur du ballon raccourcit le geste et accélère le retour du pied. Ce changement est progressif à la prise et à la perte de balle.
3. Pendant l’appui, le pied mémorise son emplacement et sa direction. Le tibia et la chaussure forment un seul objet dans [le GLB](../public/models/players.glb). Le profil de la semelle donne la hauteur du genou à chaque inclinaison. Son intégrale décrit l’avancée du genou pendant que la chaussure roule. La table est calculée une seule fois avec un pas de 0,005 radian. Le solveur place le genou en respectant la longueur de la cuisse.
4. Après la poussée, les courbes `thighArc` et `calfArc` règlent séparément le recul de la cuisse, le repli du talon, la montée du genou et le déplié vers l’avant. Chaque courbe est interpolée entre neuf poses. Leur poids augmente avec la vitesse puis revient à zéro avant le contact. Dans un virage serré, une vérification du profil relève la pointe si le bassin est descendu trop bas.
5. L’épaule et le coude suivent des rythmes légèrement décalés. Le coude recule derrière le bassin et la main opposée remonte vers la poitrine. Les épaules contrebalancent le genou en avant. Le regard et la respiration restent mobiles à l’arrêt.

La mémoire d’appui est attachée à chaque modèle. Une téléportation, un nouveau match ou une interruption prolongée réinitialisent la référence. Le septième paramètre facultatif de `stridePose` fixe une phase en cycles pour [les célébrations](celebrations.md). Cette pose isolée laisse intacts les appuis du match.

## Mesures et contrôle

Depuis la racine du projet, lancer les contrôles de mouvement et de cadrage.

```sh
node --experimental-strip-types --test tests/stride.test.mjs
./node_modules/.bin/tsc --noEmit
```

Les [essais](../tests/stride.test.mjs) reconstruisent la hiérarchie du GLB distribué et relisent directement les sommets des chaussures. Sur deux secondes de course de Junior à 5,8 m/s et 60 images par seconde, chaque pied reste en appui environ 27 % du temps. Le genou monte à 69,5 cm. Au plus haut de l’envol, le pied le plus bas se trouve à 8,4 cm du sol. La pointe avance de 53 cm par rapport à la racine en sprint libre et de 42 cm en conduite à 5,2 m/s dans ces essais.

Le test de glissement suit un même sommet tant qu’il reste à moins d’un millimètre du sol. En ligne droite à 120 images par seconde, la limite est de 5 mm par image et de 3 cm cumulés sur les deux chaussures en deux secondes. Les contrôles supplémentaires vérifient le talon haut et le recul du coude sur les deux côtés des six modèles, puis des virages alternés à 30, 60 et 120 images par seconde.

Le terrain est supposé horizontal. Un demi-tour ou une collision peut rendre l’ancien point d’appui inaccessible. L’animation le relâche pour ne pas étirer une jambe. La trajectoire visuelle du pied ne garantit pas que la chaussure touche exactement le ballon à chaque pas. Une future séparation des chevilles demandera de revoir le profil et les angles de retour.
