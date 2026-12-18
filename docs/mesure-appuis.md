# Appuis à 60 Hz

Le 18 décembre 2026, les quatre séquences de [grounding.test.mjs](../tests/grounding.test.mjs) ont été rejouées pour les huit personnages. Chaque séquence dure deux secondes. Un échantillon représente un pied à une image, soit 1 920 observations par ligne. Le test se lance depuis la racine du projet.

```sh
node --experimental-strip-types --test tests/grounding.test.mjs
```

| Séquence | Contacts mesurés | Vitesse moyenne de la pointe (cm/s) | Intervalles verrouillés | Dont plus de 20 cm/s | Semelle la plus haute en contact (mm) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sprint à 5,8 m/s | 285 | 0,003 | 283 | 0 % | 3,24 |
| Freinage jusqu’à l’arrêt en 0,41 s | 910 | 1,438 | 860 | 0,47 % | 7,99 |
| Deux coupes à 90° à 4,35 m/s | 264 | 0,096 | 262 | 0 % | 5,30 |
| Dribble à 5,2 m/s | 319 | 0,003 | 317 | 0 % | 4,19 |

Sur ces quatre essais, la pénétration maximale est inférieure à 0,002 mm au niveau des sommets mesurés. C’est de l’ordre de la précision de calcul. Les seuils bloquants sont une vitesse moyenne sous 2 cm/s, moins de 5 % d’intervalles verrouillés rapides, 5 mm en dessous et 10 mm au-dessus du terrain en appui.

## Mesure

- [rig-sample.mjs](../scripts/rig-sample.mjs) relit les pivots et sommets de chaussure du modèle source. Le test ajoute les nœuds Foot et Toe aux deux tibias selon [motion-glb.mjs](../scripts/motion-glb.mjs) et applique la pondération de la semelle. Il mesure la pointe depuis le nœud d’orteil dans le repère du monde.
- [stridePose](../src/stride.ts) fournit chaque pose. La conduite reprend deux pas de simulation du ballon par image. Le test reproduit la levée de cheville de [fabric.ts](../src/fabric.ts) et exécute le même [FootLock](../src/grounding.ts) que le jeu.
- Les contacts sont comptés quand la pointe est à moins de 5 cm du sol et que sa vitesse tridimensionnelle est sous 0,2 m/s. Pour le taux d’échec, le dénominateur est distinct. On prend tous les intervalles entre deux images verrouillées, quelle que soit la vitesse. La première image sert à établir la position de départ.
- La validation porte sur les semelles sources avec les pivots et poids du jeu, sur terrain horizontal. La décimation du modèle final, les collisions, les célébrations, les chutes et le rendu GPU restent à contrôler en jeu. Les trajectoires sont prescrites pour isoler la marche des décisions de l’IA.

## Correction

La hauteur du point le plus bas tient compte du profil convexe de [la semelle](appuis.md), du talon à la pointe. Le contact commence avec une semelle à moins de 6 mm, une pointe sous 5 cm et une vitesse sous 0,5 m/s. Le verrouillage débute sur la position courante, puis la médiane des cinq dernières détections confirme l’appui. On évite ainsi d’attendre trois images avant de corriger une foulée courte. La cheville reçoit la correction dans son repère local, sans déplacer le bassin. L’ancre se libère si le pied se lève, dépasse 16 cm de portée horizontale ou si l’écart vertical atteint 8 mm. La correction décroît sur 120 ms pendant un déroulé normal. Un geste de frappe ou de chute reprend directement la main.
