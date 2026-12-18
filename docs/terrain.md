# La terre rouge et les abords du terrain

## Intention

L’aire de jeu garde sa latérite sur 36 × 20 m. La poussière claire apparaît surtout devant les buts et aux endroits où les joueurs pivotent. La végétation revient dans les angles et le long des touches. Le passage vers les bancs, la boutique et les cages reste plus dégagé. La terre sous les pieds reste plane pour conserver les contacts du ballon et les repères des joueurs.

## Fabrication

- `src/grass.ts` contient `verge(x,z)`. Cette fonction de densité sert à la fois pour le dégradé de couleur et pour la répartition des plantes. Elle tient compte de la distance à la ligne, des angles, des passages et de variations irrégulières. Les graines de génération sont fixes pour retrouver la même scène entre deux matchs.
- `paintField` crée au chargement une texture de 2 048 × 1 536 pixels, à raison de 44 pixels par mètre. Plusieurs échelles de grain se superposent au mélange de rouge, d’ocre et de vert. Des éclats de pierre, empreintes de semelles, traces de ballon, tiges couchées et lignes à la craie complètent la peinture. Les traces témoignent de matchs précédents et restent fixes pendant la partie.
- Des ombres diffuses plus froides et des trouées de soleil sont peintes en bordure pour évoquer la lumière filtrée par les manguiers. Elles s’ajoutent aux ombres en temps réel de la scène. Elles ne se déplacent pas avec les branches.
- `makeGrass` crée des touffes de cinq brins, plus sombres à la racine, et quelques fleurs crème, jaunes, orange ou rouges. Un seul triangle dessine un brin court. Les brins hauts ont un pli. Chaque brin reçoit les ombres de la scène sans lancer une passe d’ombre supplémentaire.
- `src/pitch.ts` installe le sol et transmet la fonction `updateGrass` à la scène. L’appeler avec le temps cumulé en secondes à chaque image. Quatre groupes oscillent avec des déphasages différents. Dans chaque groupe, deux rotations et un changement d’échelle déplacent les sommets horizontalement en proportion de leur hauteur. Le pied reste fixe et les sommets ne sont pas recalculés à chaque image. Le ciel est désormais géré séparément du terrain.

## Budget et vérification

| Profil de génération | Groupes | Sommets | Triangles |
| --- | ---: | ---: | ---: |
| Écran tactile ou pointeur grossier | 4 | 65 511 | 29 985 |
| Autres appareils | 4 | 115 277 | 61 767 |

Ces mesures concernent les brins et les fleurs. Chaque groupe utilise le même matériau opaque et tient dans des indices 16 bits. La texture du terrain conserve les dimensions de la version précédente. Aucune texture externe ni aucun modèle supplémentaire ne sont téléchargés.

Pour contrôler les chiffres depuis la racine du projet, lancer les commandes suivantes.

```sh
node --experimental-strip-types --test tests/terrain.test.mjs
./node_modules/.bin/tsc --noEmit
```

Les tests utilisent le périphérique de rendu virtuel de PlayCanvas pour contrôler les limites de triangles, les attaches des plantes et la marge libre autour du terrain, y compris au vent maximal. Ils ne mesurent pas la fluidité sur téléphone. Pour la revue visuelle, vérifier la lisibilité des lignes en vue haute, les fleurs et l’inclinaison des brins depuis la touche et le contraste de la terre sous les ombres en vue de but.
