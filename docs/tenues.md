# De la peau au maillot

## Modèle et fabrication

Depuis la racine, `node scripts/motion-glb.mjs` recompile `public/models/motion.glb` à partir de la sculpture de `players.glb` et des patrons Python. Le programme requiert Python 3.10 ou plus. Pour repartir des sculptures initiales, lancer Blender avec `-b --factory-startup -t 3 --python-exit-code 1 -P scripts/players.py`. Cette commande reconstruit aussi la version modifiable dans `art/motion.blend`.

Les coordonnées du patron sont en mètres, Y vers le haut et Z devant. Dans `scripts/patron.py`, trois raccords définissent la topologie. Les emmanchures partagent 16 points avec les épaules, les cuisses ont une entrejambe commune et les 32 sommets de la mâchoire appartiennent aussi au cou. Les clavicules, les tendons et la nuque sont modelés dans la peau. Les boucles intermédiaires assurent la flexion aux coudes et aux genoux.

Le compilateur enlève les faces des groupes `cache_maillot` et `cache_short` après la construction du corps entier. Le contrôle des arêtes est exécuté avant cette coupe. Les points de contrôle de chaque boucle visible sont conservés dans les métadonnées des maillages pour lire les positions finales et les influences de la distribution.

Le pivot de tête utilise l’angle de regard. `Neck` en reprend 34 % avec une constante de temps de 62 ms, `Spine` 8,1 % avec une constante de 91 ms. La hauteur du joueur, les collisions et les positions de main dans le moteur de match restent inchangées.

## Mesures

`node --experimental-strip-types --test tests/visages.test.mjs` décode le modèle compressé, restaure les matrices inverses au repos et applique les quatre influences du vertex shader. Le test vérifie la couture de la mâchoire et l’étirement sur 100 rotations de −70° à +70° pour chacun des huit squelettes.
