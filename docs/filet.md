# Filets et montants de Petit Goal

## Comportement attendu

Les cages mesurent 5,80 × 2,60 m dans La Santé et 1,65 × 0,85 m en Petit Goal. Dans les deux cas, la profondeur au repos vaut 80 % de la hauteur de la cage au sol et 44 % à la traverse. Sur les petites cages, des tubes blancs relient les pieds et remontent en diagonale. La longueur du panneau incliné détermine le nombre de mailles. Le déplacement vertical du toit décroît avec sa profondeur pour éviter une boucle au-dessus du cadre. Le centre du ballon recule en fonction de la hauteur sur la pente et de la déformation locale du tissu. La simulation du match dans `src/match.ts` garde la main sur les buts et les rebonds. L’animation illustre les conséquences d’un choc déjà décidé par le jeu.

| Événement | Mouvement visible |
| --- | --- |
| But | À 0,065 s du début du plan, le ballon arrive au fond. Le tissu se creuse à la hauteur et à la position latérale du tir. À force moyenne, la poche atteint environ 71 cm dans La Santé et 52 cm en Petit Goal vers 0,18 s. Le filet revient en avant et l’onde gagne les flancs et le toit. |
| Poteau | Les pieds des poteaux restent ancrés. Le cadre avant vibre, avec un premier déplacement en haut de 4,5 cm dans La Santé et 2,6 cm en Petit Goal. Une onde se propage sur le flanc frappé puis atteint le fond. |
| Barre | Le cadre vibre et le toit se soulève au voisinage du ballon. L’effet se propage vers l’arrière. |
| Fin du mouvement | Les oscillations s’atténuent progressivement. Le choc du cadre dure 0,84 s au maximum. L’effet du but dure jusqu’à 1,12 s si le plan se poursuit. Un changement de taille réinitialise la cage. |

## Comment le jeu commande le filet

Dans `src/scene.ts`, appeler à chaque image la fonction renvoyée par `makePitch` dans `src/pitch.ts`, y compris quand le ballon s’éloigne. Les deux cages possèdent des horloges de vibration indépendantes.

```ts
const wave = netMotion(w, h, t, side, y, z, dt, post)
```

- `w` est la demi-largeur de la cage et `h` sa hauteur, en mètres.
- `t` correspond au temps écoulé en secondes depuis le début du plan de but. Passer zéro en jeu courant. `side` désigne la cage du but, −1 à gauche et +1 à droite sur l’axe X.
- `y` et `z` situent le centre du ballon en hauteur et en largeur, en mètres. La position au premier instant du choc sert de référence pendant le mouvement.
- `dt` est la durée de l’image en secondes. `post` indique la cage ayant reçu un tir sur le cadre, −1 à gauche, +1 à droite ou zéro sans choc. Une impulsion suffit. La distance aux montants et à la barre détermine la partie frappée.
- `wave` donne le déplacement signé en mètres le long de la profondeur de la cage, positif vers le fond. Le plan de but l’ajoute à la profondeur du ballon avant de rétablir le signe du côté. Un simple choc contre le cadre renvoie zéro.

Le diamètre visuel du ballon atteint 42,3 cm. Le plan de but et la poche du filet utilisent les mêmes marges de 22,2 cm au sol et 26 cm sous la barre et le long des poteaux. Si la taille du ballon ou le rythme du plan change, conserver ces réglages et le temps de contact cohérents dans `src/scene.ts`, `src/net.ts` et le test de trajectoire.

## Construction et coût

`src/net.ts` génère quatre panneaux pour chaque cage, soit 1 806 sommets et 3 264 triangles. Les panneaux partagent la même équation aux coutures afin de rester raccordés. Les rangées se resserrent vers les attaches. Le bord inférieur du fond glisse sur la terre lors d’un but. Les coins arrière restent fixes.

`src/pitch.ts` applique la même rotation au cadre et aux attaches avant. Une texture répétée de 256 × 256 pixels dessine les cordons et les nœuds. L’espacement reste voisin de 14 cm dans les deux tailles. Chaque filet utilise un seul maillage dynamique. Au repos, les positions et les normales ne sont plus recalculées ni transférées. Les coordonnées de texture sont recalculées au redimensionnement.

L’onde est calculée à partir du temps et de la distance au choc. Cette approximation permet de retrouver un instant précis du ralenti et de limiter le coût du rendu. Elle ne simule pas la tension de chaque corde. L’amplitude dépend du format de la cage et, depuis la refonte des effets, de la force du tir.

## Force du tir

`netForce(force)` de `src/net.ts` règle l’animation du prochain but, de 0 (ballon poussé) à 1 (frappe lourde). Ce n’est que de l’animation : la simulation ne lit jamais cette valeur, et la géométrie de collision n’existe pas dans ce fichier.

| Force | Poche à 0,18 s (grand but) | Onde du fond | Onde du toit et des flancs |
| --- | --- | --- | --- |
| 0 | 61 cm | × 0,7 | × 0,75 |
| 0,5 (référence, valeur par défaut) | 71 cm | × 1 | × 1 |
| 1 | 81 cm | × 1,3 | × 1,25 |

La famille d’effets « buts » ([src/vfx/familles/buts.ts](../src/vfx/familles/buts.ts)) appelle `netForce` à chaque but avec la vitesse du ballon à l’image d’avant (le but la remet à zéro) : 8 m/s ou moins donne 0, 26 m/s ou plus donne 1. L’invité du Wi-Fi reçoit cette vitesse au tiers de mètre par seconde : sa poche peut différer de quelques millimètres, sans autre conséquence. La profondeur du ballon affiché suit la poche (`ballDepth`) : un tir fort s’enfonce donc de 10 cm de plus, toujours devant le premier obstacle de chaque stade. À 0,5 les sommets sont exactement ceux d’avant : les essais de `tests/filet.test.mjs` n’ont pas changé. `tests/vfx-buts.test.mjs` vérifie aux forces 0 et 1, sur les deux cages de match et une taille intermédiaire réservée aux essais, qu’aucun sommet n’entre dans le ballon, que le filet revient au repos et que le ballon reste devant le décor.

## Vérification

Depuis la racine du projet avec Node 22 récent et les dépendances installées, exécuter les commandes suivantes.

```sh
node --experimental-strip-types --test tests/filet.test.mjs
./node_modules/.bin/tsc --noEmit
```

Les treize tests couvrent les trois tailles de test, la direction du but, les coutures, la localisation de la poche, le retour au repos, les chocs sur les flancs, la barre à 30 et 60 images par seconde et le redimensionnement. Le contrôle des lucarnes et tirs bas compare les sommets du filet à la sphère du ballon à douze instants du plan. Il ne couvre pas chaque point de chaque triangle entre deux images.

Pour la revue visuelle, essayer un tir au ras du sol, un tir en lucarne et un tir sur chaque partie du cadre. Vérifier le départ de l’onde du bon côté, l’absence de jour entre le cadre et le filet, puis la visibilité du retour élastique avant le changement de plan à 0,69 s. Refaire la passe dans les deux modes.
