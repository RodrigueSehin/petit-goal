# De la peau au maillot

## Modèle et fabrication

Depuis la racine, `node scripts/motion-glb.mjs` recompile `public/models/motion.glb` à partir de la sculpture de `players.glb` et des patrons Python. Le programme requiert Python 3.10 ou plus. Pour repartir des sculptures initiales, lancer Blender avec `-b --factory-startup -t 3 --python-exit-code 1 -P scripts/players.py`. Cette commande reconstruit aussi la version modifiable dans `art/motion.blend`.

Les coordonnées du patron sont en mètres, Y vers le haut et Z devant. Dans `scripts/patron.py`, trois raccords définissent la topologie. Les emmanchures partagent 16 points avec les épaules, les cuisses ont une entrejambe commune et les 32 sommets de la mâchoire appartiennent aussi au cou. Les clavicules, les tendons et la nuque sont modelés dans la peau. Les boucles intermédiaires assurent la flexion aux coudes et aux genoux.

Le compilateur enlève les faces des groupes `cache_maillot` et `cache_short` après la construction du corps entier. Le contrôle des arêtes est exécuté avant cette coupe. Les points de contrôle de chaque boucle visible sont conservés dans les métadonnées des maillages pour lire les positions finales et les influences de la distribution.

Depuis le prompt 6, la tête est au bout de la chaîne `Chest` → `Neck` → `Head`. Le cou prend 61 % du tangage, 35 % du lacet et 67 % du roulis entre le buste et la tête ; la colonne et le buste prennent 5 % et 10 % du lacet de la tête ([couche corps](personnages.md#tronc-bassin-cou-et-tête-troncts)). L’ancienne règle (`Neck` à 34 % du lacet avec 62 ms de retard, `Spine` à 8,1 % avec 91 ms, dans `src/neck.ts`) ne vaut plus que les étages coupés. La hauteur du joueur, les collisions et les positions de main dans le moteur de match restent inchangées.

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

La ligne d'épaule du maillot et du maillot de gardien descend à 20° du point de col au sommet de la tête de manche (8,1° avant), puis s'arrondit sur le deltoïde : segments à 15,7°, 21,7°, 39,2° et 67,3°. La tête de manche descend de 37 mm, l'anneau suivant de 17 mm, le haut de l'emmanchure de 4 mm. Le col, l'aisselle et la hauteur du col ne changent pas à cette étape. La peau suit : 17,75° de la base du cou au deltoïde. Raisons et mesures dans [decisions.md](decisions.md#squelette-détail). La suite (coupe, ouvertures, os de tissu, plis) est dans la section « Maillot porté ».

## Maillot porté (prompt 6, chantier « tenues »)

But : qu'on voie un maillot porté par-dessus le corps, à la distance de jeu. Les valeurs « avant » sont celles du commit `21a26ac`.

### Coupe et aisance

`scripts/couture.py` mesure l'aisance à la compilation, en distance du vêtement à la surface du corps entier (parties cachées comprises), et la range dans le modèle (`extras.aisance` du maillage `P0_Jersey`). `tests/tenues.test.mjs` la relit.

| Zone | Aisance (mm) | Remarque |
|---|---:|---|
| Dessus d'épaule | 11,6 | appui, ligne à 21,1° (fixée à l'étape du squelette) |
| Poitrine, omoplates | 21,3 | 30 avant : le tissu s'appuie puis pend |
| Ventre, reins | 49,5 et 50,1 | espace visible, seuil de lecture 28 mm |
| Flanc en diagonale (45°) | 32 | section en tube : +7 % de rayon sur les diagonales |
| Flanc sous le bras | 2,2 | le bras est à 13 mm du torse : rien à gagner là |
| Taille | 64,3 | |
| Ourlet sur le short | 52 à 66 | bas arrondi de 9 mm |
| Col : côtés, nuque, pointe du V | 16,8 ; 26,9 ; 23,9 | encolure élargie, bord-côte de 25 mm en relief de 4 mm ; le dos du col a reculé de 4 mm à l'intégration pour laisser passer le cou élargi |
| Manche : dehors, dedans, devant, derrière | 34,9 ; 17,5 ; 46,6 ; 45,8 | 55 partout avant ; bord coupé en biais, derrière aussi (14 mm), revers en relief de 3 mm |
| Short : devant, dehors, derrière, dedans | 26 ; 56,7 ; 72,8 ; 44,4 | 54 partout avant : il pend des hanches et des fesses |

Tours du maillot : 1,125 m sous le bras, 1,217 m au ventre, 1,359 m à la taille, 1,397 m à l'ourlet (ligne en A). Demi-largeur du maillot 0,3733 m (0,3933 avant ; 0,3752 avant le retrait du rabat d'encre au revers des manches). Quatre coutures raglan en trait d'encre vont du col vers l'aisselle. La ceinture du short est froncée (7 mm plus étroite que le tissu dessous). Le maillot de gardien garde ses manches longues : du biceps au coude, six anneaux aux hauteurs de ceux de la peau, à 30 mm d'elle, avec les mêmes poids, pour que la manche plie comme le bras ; la tache de peau qui traversait le pli du coude en course a disparu des planches `g2-course-*`.

### Ouvertures

- **Ombre de contact.** Six bords par personnage (deux revers, deux jambes de short, col, ourlet) sont décrits dans le repère de l'os qui les porte et envoyés au shader en repère monde, juste avant le rendu (`src/tailoring.ts`, `src/encre/tissu.ts`). L'ombre suit donc le tissu. Elle a un bord net et multiplie la couleur finale par un lilas (0,38 ; 0,34 ; 0,50) : elle se voit aussi sur un personnage à contre-jour et sur un short blanc ; le fond d'une ouverture est encore divisé par deux. Longueurs hors du vêtement (`tailoring.ts`) : 85 mm sous l'ourlet, 95 mm sous les jambes du short, 85 mm sous le revers, 30 mm au col (2 px = 32 mm sur téléphone). Les manches longues du gardien n'ont pas d'ombre de revers.
- **Tranche et doublure.** La doublure s'épaissit sur 30 mm près de chaque bord (13 mm à l'ourlet et au short, 10 mm au col, 9 mm aux manches, 5 mm ailleurs) et prend deux tons : 34 % du pigment près du bord, 24,5 % au fond.
- **Trait d'encre.** La coque d'encre dépasse de 7 mm chaque bord libre : col, revers, ourlet et jambes du short sont cernés comme la silhouette.

### Os de tissu et particules

Poids (`scripts/transfert.py`) : le bas du maillot tient à `Drape` (plus à `Body`), l'épaule à `YokeL/R` avec le même champ que la part de clavicule de la peau, le col à `Collar` (62 %), le dos à `BackL/R` (40 % au plus), le devant à `Bib` (42 % au plus), l'ourlet à `Hem` et `HemTip` (80 %, 56 avant). La manche tient à `Sleeve`, le repère du bras sans sa torsion. Aucun poids de vêtement sur `Clavicle`, `ArmTwist` ni `ForearmTwist`.

Pilotes (`src/drape.ts`), lus sur les rotations réelles des os :

| Os | Pilote | Retard |
|---|---|---|
| `Drape` | 85 % du lacet de `Chest` par rapport à `Body`, 30 % de son balancement, déport du bas des côtes borné à 40 mm | ressort critique, demi-vie 90 ms |
| `YokeL/R` | rotation de la clavicule autour du pivot de la clavicule, plus 0,2° par degré d'élévation du bras au-delà de 45° (14° au plus) et 6° vers l'avant | aucun à la montée, 70 ms à la descente |
| `BackL/R` | −8° bras devant, +6° bras derrière, 2,5° de battement à chaque appui | 80 ms |
| `Collar` | monte de la moitié de la levée des épaules (15 mm au plus), avance de 12 mm buste penché | |
| `Bib` | s'écarte du ventre de 9° buste penché, rebond à chaque appui | ressort critique, 110 ms |

Bas du maillot : 16 particules (8 à mi-hauteur, 8 sur l'ourlet) sous 8 ancres portées par `Drape`, dans le repère de `Body`, à 120 Hz, une itération par sous-pas, trois sous-pas au plus. Verlet (90 % de la vitesse gardée, 3 % de rappel vers le repos par sous-pas), 56 contraintes de distance (verticales et anneaux rigides à l'étirement, diagonales à 50 %, flexion à 10 %), une longe par particule de l'ourlet (chemin au repos + 3 %), sept capsules (bassin de 0,16 m de rayon, ventre, côtes, deux avant-bras, et chaque cuisse quand elle est levée) avec 40 % de frottement, bornes de 40 et 130 mm autour du repos, 100 mm de plus devant l'ourlet. Les particules donnent leur direction à `Hem k` et `Hem k Tip`, débattement borné à 25°, 15° de plus vers l'avant. Le niveau léger (plus de 26 m, ou téléphone à quatre cœurs) n'a pas de particules : pilotes sans retard, charnières d'avant. Manches et short gardent leurs six ressorts.

Retards ajoutés au tour de corrections : au freinage, un oscillateur à 1,3 Hz (amortissement 0,25) poussé par la décélération avance la forme visée du devant de l'ourlet, les côtés à moitié, le dos immobile, et l'accélération transmise au tissu passe de 1,2 à 3 fois celle du joueur ; au demi-tour, `Drape` prend un retard de lacet borné à 0,28 rad, le lacet total de `Drape` restant sous 0,25 rad ; au sprint, les jambes du short battent de 14° en plus de la foulée.

Bras levé au-dessus de 75°, la manche courte glisse vers l'épaule (60 mm à 130°) et s'aplatit contre le bras côté tempe (échelle 0,5 à 130°) au lieu d'aller toucher l'oreille ; la tête de manche tient à 42 % sur `Yoke` au premier rang.

### Plis de tension

- Clé de pose ajoutée au maillot de gardien : `ElbowL/R` (coude plié de 40 à 110°, le creux du coude bourre vers l'avant). Les clés `Reach` et `Twist` (dos plaqué, plis diagonaux en relief de 8 mm) ont été essayées puis retirées : 50 ko de modèle, et la somme des trois fichiers de modèles dépassait la limite de 4,9 Mo de `tests/motion.test.mjs`, pour un relief qui ne se voit pas à la distance de jeu.
- Plis dessinés par le shader, sans texture : une onde le long du patron (UV en mètres) ; l'ombre de chaque pli part d'un bord net et s'éteint sur 40 % du pas, et assombrit le tissu de 26 % au plus. Trois diagonales pour le buste tourné, deux à trois plis devant l'aisselle et sur l'omoplate pour le bras en avant, deux en travers du ventre buste penché ; atténués sur le cartouche du numéro. Quatre poids par personnage, les mêmes rampes que les clés. Rien au repos. `src/ink.ts` marque le matériau du maillot et du short d'une définition (`TISSU_PATRON`) : c'est le seul ajout fait hors de `src/encre/tissu.ts`. La mesure de l'étirement dans le shader (variante B de la recherche) n'a pas été essayée.

### Contrôles

`motion.glb` pèse 1 915 364 octets au commit `5bfbe6f` (1 913 056 au départ de l'étape 4, budget 2,6 Mo) ; la somme des trois fichiers de modèles fait 4 812 056 octets, sous la limite de 4 900 000 de `tests/motion.test.mjs`. Les normales sont arrondies au pas de 1/512 depuis l'intégration ([décisions](decisions.md#taille-du-modèle)). Maillot de gardien : 2 880 triangles hors encre (budget relevé de 2 500 à 2 900 pour les anneaux du coude et le poignet). Coût par image : voir [bench-cloth.md](bench-cloth.md).

`tests/tenues.test.mjs` : aisance par zone ; ouvertures sur sept poses de référence (repos, bras levés, bras devant, buste penché, buste tourné, épaules levées, cuisse levée) ; ombre de chaque bord placée sur le bord ; glissement de l'ourlet (55,6 mm pour 15° de buste, demi-réponse 0,133 s) ; épaule du maillot qui suit la clavicule (49,4 mm pour 20°, retombée en 0,083 s) ; niveau léger ; plis ; 324 poses d'origine et 260 poses de gestes élargis (touche ballon derrière la tête, bras levés devant et sur le côté, buste tourné, clavicules, buste penché, bassin, frappe, garde ; maillot de gardien compris) sans traversée, relevé du 19 décembre 2026.

### Traversées en match

`scripts/traversees-match.mjs` joue quatre matchs simulés (graines 517, 73, 911 et 29), pose chaque joueur comme `scene.ts` (pose de jeu, couche corps, tissu, appuis) et croise les surfaces extérieures du maillot, du short et de la peau sur une image sur douze, soit environ 3 500 poses en 30 s. Elle donne les paires de surfaces les plus fréquentes (os dominants de chaque triangle, geste) et, par geste, les poses fautives.

```sh
node --experimental-strip-types scripts/traversees-match.mjs                     # quatre matchs
SEED=73 IMAGES=600 node --experimental-strip-types scripts/traversees-match.mjs  # un match, plus court
```

`tests/tenues.test.mjs` la lance sur le match de graine 73 et fixe des plafonds par geste.

| Geste, poses fautives / poses | 14f6483 | Après le tour « traversées » |
|---|---:|---:|
| Repos | 25 / 559 | 4 / 559 |
| Course | 119 / 2 344 | 23 / 2 344 |
| Frappe en course | 9 / 74 | 7 / 74 |
| Garde du gardien | 4 / 453 | 0 / 453 |
| Touche (ballon tenu) | 3 / 14 | 3 / 14 |
| Duel et frappe, tacle glissé | 5 / 18, 7 / 12 | 5 / 18, 7 / 12 |
| Tacle glissé avec frappe, avec fente | | 2 / 2, 1 / 1 |
| Plongeon du gardien | | 1 / 4 |
| Total | | 53 / 3 500 |

La dernière colonne a été relancée le 19 décembre 2026 sur `209687c` (quatre matchs, 32 s sur le poste de travail). Les autres gestes (conduite avec geste technique, garde avec prise, lancer, frappe à l'arrêt, duel seul ou avec fente) ont 0 pose fautive.

Après la fusion avec `main`, les règles `three` et `sunday` n'existent plus : les quatre matchs de la sonde sont `mini`, `timed`, `mini`, `timed` (mêmes graines), donc d'autres séquences. Relevé du 19 décembre 2026 sur le code fusionné (46 s) : 53 poses fautives sur 3 500, soit repos 2 / 424, course 17 / 2 440, frappe en course 6 / 71, duel et frappe 4 / 24, duel seul 1 / 10, ballon tenu 9 / 40, lancer 0 / 6, garde 0 / 453, prise 0 / 4, plongeon 1 / 4, tacle glissé 10 / 15, avec frappe 2 / 4, avec fente 1 / 1. Le petit terrain donne plus de touches (40 poses ballon en main contre 14) avec la même part de poses fautives, manche contre la tête. Le match de graine 73, celui des plafonds du test, garde la règle `timed` : aucun plafond n'a changé.

Causes et corrections :
- **Genoux qui se croisent** (short d'une jambe dans la cuisse de l'autre, 95 % des poses fautives en course, presque toutes au demi-tour). Le pied tourné de 70° au pivot emmenait le genou vers l'intérieur. Le genou reste maintenant à 75 mm au moins de l'axe du bassin, de son côté : la jambe tourne autour de l'axe hanche-cheville, ce qui ne déplace pas la cheville (`ecarterGenou`, `src/sole.ts`, appelé par `stride.ts` pour le pied en l'air et par `sole.ts` pour le pied posé) ; le pied garde son orientation. La cuisse ne suit la rotation du pied que jusqu'à 35° vers l'intérieur et 45° vers l'extérieur (`HANCHE`, `stride.ts`) : au-delà, short et cuisse tournaient avec le pied.
- **Bras dans le flanc du maillot** au pivot du demi-tour : le bas du maillot tourne en retard sur le buste et le flanc sous le bras n'a que 2 mm d'aisance. Écart des bras au pivot 20° et 14° (12 et 8 avant, `VOLTE_BRAS`, `src/corps/epaules.ts`).

Ce qui reste : au demi-tour, quand le pied d'appui est planté à 22 cm sur le côté et que le corps pivote de 180° sans tourner autour de lui, les pieds finissent croisés ; le genou ne peut plus rester de son côté (7 poses de course sur 2 344) et l'ourlet touche le dos du short (une dizaine). Le pied d'appui au centre ou un bassin qui se déporte au-dessus de lui supprimeraient le croisement, mais changent le geste demandé. À la touche, la manche du bras à la verticale touche la tempe à l'armé (2 poses) : l'aplatir davantage montre la doublure sombre sur les images, essai retiré. Frappes en course : l'ourlet devant la cuisse levée, inchangé ; agrandir la capsule de cuisse aggrave les tacles glissés.

Limites connues : sous la manche longue, la peau du bras n'est pas croisée avec le maillot (le pli du coude enterre l'avant-bras de la manche dans le bras) ; elle se juge sur les planches. Au-delà de 135° sur le côté, la cloche de la manche courte touche l'oreille. Gardien au sprint avec 22° de buste imposés : cinq arêtes de manche frôlent la cuisse levée. L'ombre de l'ourlet ne se voit pas sur un short sombre.

## Mouvement

La compilation nécessite également Blender 5.3. L’exécutable est lu dans `BLENDER`, le PATH ou l’installation macOS standard. `scripts/transfert.py` crée le modificateur Data Transfer de Blender en mode POLYINTERP_NEAREST, puis applique six lissages à 0,47. Chaque pièce filtre les influences des membres voisins à l’aisselle et à l’entrejambe, conserve 22 % de ses poids de construction et réserve progressivement les derniers 53 à 56 % aux ressorts. Les côtés et la doublure héritent ensuite de ces valeurs. Les quatre influences principales sont normalisées en octets de somme 255.

| Chaînes | Fréquence en Hz | Amortissement | Débattement maximal |
|---|---:|---:|---:|
| Hem0 à Hem7, chacune prolongée par Tip | 3,25 puis 3 | 0,42 puis 0,40 | 25° |
| SleeveL et SleeveR | 3,7 | 0,50 | 20° |
| ShortL, ShortR et RearL, RearR | 2,8 et 2,65 | 0,48 et 0,47 | 18° |

Ce tableau et le paragraphe suivant décrivent le tissu d’avant le prompt 6. Depuis, les huit chaînes `Hem` sont orientées par les particules de `src/drape.ts` (section « Os de tissu et particules ») ; elles gardent ces réglages au niveau léger, et les six ressorts des manches et du short restent en service. Les 22 ressorts s’intègrent à 120 Hz dans le rendu. L’accélération est projetée sur la direction du joueur. Le poids des pans, le vent lié à la vitesse et le roulis excitent les chaînes. Une oscillation à 7,2 Hz apparaît à partir de 4 m/s. Les limites vers le corps proviennent des enveloppes de collision dans le repère parent. Sur les côtés, le débattement est réduit à hauteur des avant-bras. Un intervalle supérieur à 120 ms remet les ressorts au repos. Le temps fourni par le montage des penalties ralentit également les ressorts.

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

Les yeux sont deux sphères de rayon 74 mm dans le repère de la tête, avec une pupille, une couronne d’iris et deux reflets par œil. Le globe est logé 11 mm derrière les paupières (`orbite.recul`, appliqué par `src/expression.ts` aux os `Eye` et `Light`, squelette inchangé). La paupière supérieure a une tranche de 2 mm et couvre 7,6 à 14,0 % de l’iris au repos selon le visage ; l’ombre qu’elle porte sur le globe est calculée dans le fragment (`src/encre/yeux.ts`). Les clés `Lid_L` et `Lid_R` font suivre le regard aux paupières (0,75 en haut, 0,5 en bas). En plongée de 10 à 30° et entre 5 et 11 m, les paupières s’écartent et le globe avance de 8 mm pour que le blanc reste lisible à la caméra de match. Le regard suit le ballon avec de petits changements de fixation, puis la tête accompagne le mouvement au-delà de 18°. Le modèle de jeu ne contient plus de visèmes.

Expressions. La bouche de repos sculptée dans `scripts/players.py` est un sourire ouvert chez six visages sur huit, et les anciennes clés de bouche (`Shout`, `Effort`, `Surprise`) sont des mélanges de `Smile` et `Focus` : en match, toutes les bouches étaient des sourires. `scripts/bouche.mjs` retrouve, pour chacun des 180 sommets de bouche, sa colonne et son bord dans le tracé paramétré de `lips()` (écart nul sur les huit visages), puis calcule six bouches : `Calme` (lèvres closes, coins à 0, largeur 84 % du repos), `Souffle` (ovale ouvert de 62 mm, dents du haut), `Grimace` (84 mm, dents serrées, coins à −22 mm), `Joie` (90 mm, ouverture 64 mm, coins à +40 mm), `Moue` (coins à −24 mm), `Pince` (38 mm, fermée). Les sommets des bandes de bouche fermée (dents, langue) ont une surface nulle au repos : leur normale d'origine pointait vers le haut et assombrissait les dents des visages 2, 3 et 6 ; elle est remplacée par la normale de la peau. La clé `Focus` ne garde que les yeux et les sourcils. `src/expression.ts` répartit au plus une bouche entière par ordre de priorité (joie, déception, grimace, concentration, souffle) et donne le reste à `Calme` ; dans les menus le sourire du portrait reste celui d’origine. Signaux : course et sprint ouvrent la bouche dès l'effort (au moins 0,6 de `Souffle`, sourcils baissés de 0,35 en plus), puis au rythme du souffle (0,28 Hz au repos, 0,80 Hz chargé) ; conduite du ballon hors sprint et frappe : lèvres pincées, sourcils bas, aucun clignement jusqu’à 120 ms après le geste ; tacle, plongeon et joueur taclé (`rush`, transmis par `src/scene.ts`) : grimace, yeux serrés, détente en 0,4 s ; but encaissé ou tir manqué : moue, intérieur des sourcils relevé (`BrowDown` négatif), paupières basses ; célébration : rire, yeux plissés, sourcils hauts, pour toute l'équipe qui marque (les autres font la moue). Les clignements (50 + 30 + 150 ms) viennent toutes les 4 à 6 s au repos, jusqu’à 1,6 fois plus souvent sous l’effort, et en réflexe à l’entrée d’un effort brusque, au premier éclat de joie et quand la charge d’effort passe 0,6 (vers 1,7 s de course).

Les tests de repos échantillonnent les huit visages pendant 30 s à 60 Hz. Le délai maximal entre deux variations d’au moins 0,025 sur une clé est de 0,8 s au relevé du 19 décembre 2026 (la version précédente de ce document donnait 0,533 s). C’est une mesure des poids de l’animation, indépendante de la taille du visage à l’écran. Les 44 séquences de paupières de 60 s à 120 Hz donnent 12 à 15 clignements chacune.

La coiffure de secours intégrée au GLB est remplacée au changement d’équipe. Les 44 implantations utilisent douze coupes, construites à l’exécution ; les tresses, la queue, les locks, les vanilles, le chignon, les couettes et les coupes crépues ont des chaînes d’os simulées à 120 Hz, avec collisions contre le crâne, le cou, les épaules et le haut du dos ([visages et cheveux](visages-cheveux.md#cheveux)). Le test de dégagement (`tests/cheveux.test.mjs`) joue 15 840 poses de gestes sur les 44 implantations : cheveux à 53,6 mm au moins du maillot des épaules ; au-dessus du col, toutes les coupes gardent au moins 20 mm sauf les locks, dont les pointes descendent 1,3 mm sous la hauteur du haut du col ; elles restent à 53,6 mm au moins du maillot des épaules (la valeur la plus basse des douze coupes). Cette séquence ne couvre pas tous les gestes d’un match.

### Lecture de profil

Les globes sont logés à 115 mm du pivot de la tête en profondeur. La coque d’encre suit le creux de l’orbite. Pour éviter que l’iris devienne un trait blanc sous un angle rasant, le jeu applique avant le rendu une correction graphique à l’œil proche. Elle débute à 37° d’azimut et entraîne aussi les cils et les reflets sur le profil. L’orbite opposée recule de 8 mm au maximum derrière le nez. De face, la correction s’annule et le regard reprend sa direction de jeu.

Le test de projection balaie les deux profils de 0° à 90° par pas de 3° sur les huit visages, ballon à l’opposé. Le produit scalaire entre l’axe pupillaire et la direction de la caméra garde un minimum de 0,503. Il mesure l’orientation du disque avant occultation. Le contrôle visuel de la frappe et du sprint le complète.
