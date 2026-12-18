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

## Mouvement

La compilation nécessite également Blender 5.3. L’exécutable est lu dans `BLENDER`, le PATH ou l’installation macOS standard. `scripts/transfert.py` crée le modificateur Data Transfer de Blender en mode POLYINTERP_NEAREST, puis applique six lissages à 0,47. Chaque pièce filtre les influences des membres voisins à l’aisselle et à l’entrejambe, conserve 22 % de ses poids de construction et réserve progressivement les derniers 53 à 56 % aux ressorts. Les côtés et la doublure héritent ensuite de ces valeurs. Les quatre influences principales sont normalisées en octets de somme 255.

| Chaînes | Fréquence en Hz | Amortissement | Débattement maximal |
|---|---:|---:|---:|
| Hem0 à Hem7, chacune prolongée par Tip | 3,25 puis 3 | 0,42 puis 0,40 | 25° |
| SleeveL et SleeveR | 3,7 | 0,50 | 20° |
| ShortL, ShortR et RearL, RearR | 2,8 et 2,65 | 0,48 et 0,47 | 18° |

Les 22 ressorts s’intègrent à 120 Hz dans le rendu. L’accélération est projetée sur la direction du joueur. Le poids des pans, le vent lié à la vitesse et le roulis excitent les chaînes. Une oscillation à 7,2 Hz apparaît à partir de 4 m/s. Les limites vers le corps proviennent des enveloppes de collision dans le repère parent. Sur les côtés, le débattement est réduit à hauteur des avant-bras. Un intervalle supérieur à 120 ms remet les ressorts au repos. Le temps fourni par le montage des penalties ralentit également les ressorts.

Les clés correctives `Overhead`, `Lean`, `KickL` et `KickR` remontent le bas du maillot de 52 mm bras levés, ouvrent le devant de 30 mm en course et dégagent les cuisses sur la flexion. La correction du short dégage l’arrière du genou. Les deux niveaux de détail utilisent ces mêmes clés.

Le test de traversée effectue un balayage spatial par cubes de 6 cm puis un test arête contre triangle. Il compare les surfaces extérieures du maillot et du short avec la peau, ainsi qu’entre elles. Il couvre une seconde par allure à 60 Hz et un prélèvement par match sur 24 graines, soit 324 poses. Les traits et les enveloppes d’encre sont exclus de la surface extérieure. Ce contrôle ne couvre pas chaque instant des matchs ni les poses de chaque cinématique. L’arrêt est considéré stabilisé quand l’ourlet reste à moins de 2 mm de sa position de repos.

## Marquage et gardiens

Le maillot de gardien utilise un patron long en huit rangées par manche, avec poignets sur `CuffL` et `CuffR`, et conserve son épaisseur et ses contours. Compter 2 256 triangles hors contour, 1 024 en version légère. Les gants reprennent la main articulée, avec doigts rembourrés, poignet sombre et teinture du gardien. La prise du ballon reste disponible.

Les UV0 du maillot et du short sont en mètres sur le patron à plat. Le shader choisit la zone dos ou cuisse et projette les cellules du même atlas de dix chiffres. La hauteur de dessin au dos est de 30,2 cm avec marge transparente, soit environ 24 cm d’encre. Le petit numéro de cuisse occupe environ 10 cm. Les motifs sont calculés dans le repère du tissu. La doublure et le contour restent exclus du marquage.

Sur le cadrage vertical 390 × 844, un maillot dans le plan moyen mesure environ 11 px. Le dossard physique seul reste donc sous le seuil de 14 px. Dans ce cas un numéro supplémentaire de 21 px de corps s’affiche près de l’épaule des joueurs de dos, avec contour et évitement des autres visages et rappels. Ce rappel ne remplace pas la mesure du dossard sur le tissu.
