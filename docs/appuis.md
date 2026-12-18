# Appuis et conduite de balle

Le 18 décembre 2026, les essais ont conduit à revoir la course des six personnages. La priorité est de lire la poussée de chaque pied, la montée du genou et le balancier opposé des bras. Le déplacement du joueur et la possession restent calculés dans [la simulation](../src/match.ts).

## Utilisation

[La scène](../src/scene.ts) appelle [stridePose](../src/stride.ts) après avoir placé et orienté le joueur sur le terrain. Les gestes spéciaux gardent leurs propres réglages. La fonction reçoit le personnage, son état de jeu, le virage en radians, l’horloge et le pas de temps en secondes, puis un indicateur de possession. Elle conserve les coordonnées X et Z de la racine et règle sa hauteur, le buste, le regard et les quatre membres. Le champ `stride` transmet la phase en radians. Un état par personnage mémorise la cadence et les appuis. Une réapparition loin de la position précédente ou un changement de joueur invalide les anciens points de contact.

## Déroulé du pas

1. La norme de la vitesse détermine une cadence lissée. Les deux pieds sont décalés d’un demi-cycle. En marchant, le temps de contact occupe une plus grande part du cycle. En sprint, un bref envol sépare les deux appuis.
2. À la réception, chaque pied mémorise une position et une direction sur le terrain. Le bassin descend pendant l’amorti. La rotation du buste déplace aussi les hanches, ce que la résolution prend en compte.
3. Dans [le GLB](../public/models/players.glb), le tibia et la basket forment un même objet. Le profil inférieur de la semelle fournit la hauteur du genou en fonction de l’angle du tibia. Pour un roulement sans glissement, le déplacement horizontal du genou par radian est égal à cette hauteur. Le script intègre ce profil une fois au chargement, avec un échantillon tous les 0,005 radian.
4. Le solveur cherche l’angle qui permet à la cuisse de rejoindre le genou sans étirer la jambe. Il choisit la solution avec le genou vers l’avant. La déviation latérale participe au calcul de la longueur disponible.
5. Le talon se relève, le pied revient sous la hanche, le genou monte puis la jambe se déplie. Le buste s’incline à mesure que l’allure augmente. Le coude opposé accompagne l’avancée du genou.
6. En possession, la foulée raccourcit, sa fréquence augmente et l’intérieur du pied s’oriente vers la balle. Au repos, un pied reste un peu avancé. Le regard s’abaisse. Le mouvement de la balle reste indépendant de cette pose visuelle.

## Vérifications

Depuis la racine du projet avec la version de Node indiquée dans `package.json` et les dépendances installées, lancer la commande suivante.

```sh
node --experimental-strip-types --test tests/stride.test.mjs
```

[Les quatre essais](../tests/stride.test.mjs) relisent la hiérarchie et les sommets des chaussures du GLB distribué. Ils couvrent le repos des six personnages, la marche, le sprint, la conduite à 30, 60 et 120 images par seconde, les virages, l’arrêt et la reprise. À 5,8 m/s en ligne droite et 60 images par seconde, la mesure donne environ 25 % du cycle en appui par pied, un pic du genou à 73 cm du sol et 8 cm de dégagement maximal du pied le plus bas. Les chiffres concernent les modèles du jeu.

Le test de glissement mesure la dérive horizontale d’un même sommet tant qu’il reste à moins d’un millimètre du sol. Cette mesure distingue le déroulé de la semelle du déplacement du pied entier. Pour les allures contrôlées en ligne droite à 120 images par seconde, les seuils sont de 5 mm par image et de 3 cm cumulés en deux secondes sur les deux pieds.

## Limites

La trajectoire suppose un terrain horizontal. Un demi-tour ou une collision peut éloigner la hanche de l’appui initial. Le programme relâche alors cet appui pour maintenir une pose atteignable. De petites corrections latérales restent possibles. Le contrôle du ballon est suggéré par le geste et ne garantit pas un contact géométrique à chaque foulée. Une évolution du modèle qui sépare les chevilles ou modifie les semelles imposera de revoir le profil et de relancer les contrôles.
