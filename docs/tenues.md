# De la peau au maillot

## Modèle et fabrication

Depuis la racine, `node scripts/motion-glb.mjs` recompile `public/models/motion.glb` à partir de la sculpture de `players.glb` et des patrons Python. Le programme requiert Python 3.10 ou plus. Pour repartir des sculptures initiales, lancer Blender avec `-b --factory-startup -t 3 --python-exit-code 1 -P scripts/players.py`. Cette commande reconstruit aussi la version modifiable dans `art/motion.blend`.

Les coordonnées du patron sont en mètres, Y vers le haut et Z devant. Dans `scripts/patron.py`, trois raccords définissent la topologie. Les emmanchures partagent 16 points avec les épaules, les cuisses ont une entrejambe commune et les 32 sommets de la mâchoire appartiennent aussi au cou. Les clavicules, les tendons et la nuque sont modelés dans la peau. Les boucles intermédiaires assurent la flexion aux coudes et aux genoux.

Le compilateur enlève les faces des groupes `cache_maillot` et `cache_short` après la construction du corps entier. Le contrôle des arêtes est exécuté avant cette coupe. Les points de contrôle de chaque boucle visible sont conservés dans les métadonnées des maillages pour lire les positions finales et les influences de la distribution.

Le pivot de tête utilise l’angle de regard. `Neck` en reprend 34 % avec une constante de temps de 62 ms, `Spine` 8,1 % avec une constante de 91 ms. La hauteur du joueur, les collisions et les positions de main dans le moteur de match restent inchangées.

## Mesures

`node --experimental-strip-types --test tests/visages.test.mjs` décode le modèle compressé, restaure les matrices inverses au repos et applique les quatre influences du vertex shader. Le test vérifie la couture de la mâchoire et l’étirement sur 100 rotations de −70° à +70° pour chacun des huit squelettes.

## Coupe

Le maillot non rentré tombe jusqu’à 93,8 cm, environ 8 cm sous le sommet de la ceinture. Une ligne de col contrastée descend de 6,8 cm devant. Le short a un élastique de 3 cm, une échancrure de 4,1 cm de chaque côté, un dos relevé et deux ouvertures de 16 points. Les chaussettes remontent à 44,1 cm avec un revers en relief de 5,1 cm. Les plis du maillot et du short sont modelés, les six traits de `brush` suivent les faces du coton. Au moment du montage, le compilateur extrude une seconde peau vers l’intérieur de 5 mm et coud chaque bord. La doublure reprend 24,5 % du pigment linéaire plus une lumière ambiante. Le contour inverse déplace les faces de 7,5 mm vers l’extérieur du maillot et du short et de 4 mm autour des chaussettes.

| Triangles par tenue, sans contour | Près | Loin |
|---|---:|---:|
| Maillot | 2 128 | 976 |
| Short | 1 392 | 624 |
| Chaussettes | 576 | 230 |

Le modèle léger garde toutes les ouvertures et leurs tranches. Il est choisi à plus de 26 m de la caméra ou sur un appareil tactile à quatre cœurs logiques ou moins. Le fichier glTF mutualise les tampons binaires identiques. Les sommets restent modifiables par joueur.

`tests/tenues.test.mjs` lit les sommets pondérés des deux niveaux. Sur la coupe de référence au repos, la différence des rayons moyens entre chaque revers et le bras est de 46,7 mm, celle du short et de la cuisse de 54,0 à 54,2 mm, et l’ourlet garde une marge de 55,0 mm sur le short. Les points des épaules sont à 12,9 mm. Ce sont des mesures de coupe au repos.

### Ligne d'épaules (prompt 6)

La ligne d'épaule du maillot et du maillot de gardien descend à 20° du point de col au sommet de la tête de manche (8,1° avant), puis s'arrondit sur le deltoïde : segments à 15,7°, 21,7°, 39,2° et 67,3°. La tête de manche descend de 37 mm, l'anneau suivant de 17 mm, le haut de l'emmanchure de 4 mm. La carrure (demi-largeur 0,3933 m), le col, l'aisselle et le bord de manche ne changent pas. La peau suit : 17,75° de la base du cou au deltoïde. Raisons et mesures dans [decisions.md](decisions.md#squelette-détail). Les os de tissu du haut (`Drape`, `Yoke`, `Back`, `Collar`, `Bib`) existent dans le squelette et n'ont pas encore de poids.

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

Sur le cadrage vertical de référence en 390 × 844, le nouveau flocage et le champ resserré en portrait donnent [15 px sur le tissu](mesures-pixels.md), contre 8 au premier essai. Le rappel d'épaule mesure 19 px avec son contour. Les deux valeurs ont été mesurées séparément. Une rotation du joueur, un éloignement ou le choix de la vue large peut réduire la hauteur visible.

Le [banc d'essai huit joueurs](bench-cloth.md) donne les coûts du solveur, des matrices et d'une reconstruction de contrôle sur CPU.

## Retouches en flexion

Les ouvertures de cuisse sont alignées sur le côté de la hanche. Les poids passent progressivement du bassin aux deux cuisses. Au tacle, la montée simultanée des genoux réduit la correction du maillot pour éviter de retourner son bord. Le contour inverse du short s’interrompt à l’intérieur de la fourche. La doublure sombre reste visible en contre-plongée. Le contrôle des 324 poses reste à zéro traversée après ces retouches.

## Visage et cheveux

Les yeux sont deux sphères de rayon 74 mm dans le repère de la tête, avec une pupille, une couronne d’iris et deux reflets par œil. Les pivots de reflet suivent la direction du soleil. Les paupières ont des cils et une clé de fermeture par côté. Le regard suit le ballon avec de petits changements de fixation, puis la tête accompagne le mouvement au-delà de 23°. Les sourcils, la bouche et les paupières réagissent à la course, à la surprise, à la déception et à la joie. Le modèle de jeu ne contient plus de visèmes.

Les tests de repos échantillonnent les huit visages pendant 30 s à 60 Hz. Le délai maximal entre deux variations d’au moins 0,025 sur une clé est de 0,533 s. C’est une mesure des poids de l’animation, indépendante de la taille du visage à l’écran. Les 44 séquences de paupières de 60 s à 120 Hz donnent 12 à 15 clignements chacune.

La coiffure de secours intégrée au GLB est remplacée au changement d’équipe. Les 44 implantations utilisent douze coupes. Les mèches comportent deux clés de déformation et un pivot, commandés par des ressorts à 120 Hz. Le test de dégagement fait tourner la tête de −68° à +68° avec un tangage de 15°, du roulis et une excitation des mèches à 2 et 3 Hz. Sur les deux côtés de jeu et les 44 coiffures, les 5 280 poses laissent les cheveux au moins 49 mm au-dessus du point le plus haut du col, marge de 31 mm déduite pour les gabarits et contours. Cette séquence ne couvre pas tous les gestes d’un match.

### Lecture de profil

Les globes sont logés à 115 mm du pivot de la tête en profondeur. La coque d’encre suit le creux de l’orbite. Pour éviter que l’iris devienne un trait blanc sous un angle rasant, le jeu applique avant le rendu une correction graphique à l’œil proche. Elle débute à 37° d’azimut et entraîne aussi les cils et les reflets sur le profil. L’orbite opposée recule de 8 mm au maximum derrière le nez. De face, la correction s’annule et le regard reprend sa direction de jeu.

Le test de projection balaie les deux profils de 0° à 90° par pas de 3° sur les huit visages, ballon à l’opposé. Le produit scalaire entre l’axe pupillaire et la direction de la caméra garde un minimum de 0,503. Il mesure l’orientation du disque avant occultation. Le contrôle visuel de la frappe et du sprint le complète.
