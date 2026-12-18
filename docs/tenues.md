# De la peau au maillot

## Modèle et fabrication

Depuis la racine, `node scripts/motion-glb.mjs` recompile `public/models/motion.glb` à partir de la sculpture de `players.glb` et des patrons Python. Le programme requiert Python 3.10 ou plus. Pour repartir des sculptures initiales, lancer Blender avec `-b --factory-startup -t 3 --python-exit-code 1 -P scripts/players.py`. Cette commande reconstruit aussi la version modifiable dans `art/motion.blend`.

Les coordonnées du patron sont en mètres, Y vers le haut et Z devant. Dans `scripts/patron.py`, trois raccords définissent la topologie. Les emmanchures partagent 16 points avec les épaules, les cuisses ont une entrejambe commune et les 32 sommets de la mâchoire appartiennent aussi au cou. Les clavicules, les tendons et la nuque sont modelés dans la peau. Les boucles intermédiaires assurent la flexion aux coudes et aux genoux.

Le compilateur enlève les faces des groupes `cache_maillot` et `cache_short` après la construction du corps entier. Le contrôle des arêtes est exécuté avant cette coupe. Les points de contrôle de chaque boucle visible sont conservés dans les métadonnées des maillages pour lire les positions finales et les influences de la distribution.

Le pivot de tête utilise l’angle de regard. `Neck` en reprend 34 % avec une constante de temps de 62 ms, `Spine` 8,1 % avec une constante de 91 ms. La hauteur du joueur, les collisions et les positions de main dans le moteur de match restent inchangées.

## Mesures

`node --experimental-strip-types --test tests/visages.test.mjs` décode le modèle compressé, restaure les matrices inverses au repos et applique les quatre influences du vertex shader. Le test vérifie la couture de la mâchoire et l’étirement sur 100 rotations de −70° à +70° pour chacun des huit squelettes.

## Coupe

Le maillot non rentré tombe jusqu’à 93,8 cm, environ 8 cm sous le sommet de la ceinture. Une ligne de col contrastée descend de 6,8 cm devant. Le short a un élastique de 3 cm, une échancrure de 4,9 cm de chaque côté, un dos relevé et deux ouvertures de 16 points. Les chaussettes remontent à 44,1 cm avec un revers en relief de 5,1 cm. Les plis du maillot et du short sont modelés, les six traits de `brush` suivent les faces du coton. Au moment du montage, le compilateur extrude une seconde peau vers l’intérieur de 5 mm et coud chaque bord. La doublure reprend 12 % du pigment linéaire plus une lumière ambiante. Le contour inverse déplace les faces de 7,5 mm vers l’extérieur du maillot et du short et de 4 mm autour des chaussettes.

| Triangles par tenue, sans contour | Près | Loin |
|---|---:|---:|
| Maillot | 2 128 | 976 |
| Short | 1 392 | 624 |
| Chaussettes | 576 | 230 |

Le modèle léger garde toutes les ouvertures et leurs tranches. Il est choisi à plus de 26 m de la caméra ou sur un appareil tactile à quatre cœurs logiques ou moins. Le fichier glTF mutualise les tampons binaires identiques. Les sommets restent modifiables par joueur.

`tests/tenues.test.mjs` lit les sommets pondérés des deux niveaux. Sur la coupe de référence au repos, la différence des rayons moyens entre chaque revers et le bras est de 46,7 mm, celle du short et de la cuisse de 57,1 mm, et l’ourlet garde une marge de 55,0 mm sur le short. Les points des épaules sont à 12,9 mm. Ce sont des mesures de coupe au repos.
