# Les huit portraits de Petit Poto

Les dessins reprennent les coiffures, les teintes de peau et les t-shirts de la [distribution 3D](personnages.md). Les références d’animation sportive ont guidé le choix des yeux allongés, des ombres franches et des contours à épaisseur variable. Les tracés sont originaux. Chaque visage a été dessiné pour le jeu en courbes de Bézier et en aplats directement dans [src/portraits.ts](../src/portraits.ts).

## Repères visuels

| Indice | Personnage | Détails distinctifs |
| --- | --- | --- |
| 0 | LN | Torsades dressées vers l’arrière, sourire en coin, t-shirt turquoise profond |
| 1 | Aïcha | Chignon bouclé, foulard jaune noué sur le côté, sourire ouvert, t-shirt menthe |
| 2 | Yvan | Mèches tombantes à pointes ambrées, taches de rousseur, sourcil relevé et t-shirt bleu turquoise |
| 3 | Loïc | Boucles libres sur le front, regard concentré et t-shirt corail |
| 4 | Mélissa | Queue de cheval haute, tresses perlées, clin d’œil et t-shirt framboise |
| 5 | Brice | Coupe courte aux pointes cuivrées, large sourire et t-shirt rouge orangé |
| 6 | Nono | Crête de torsades, pointes turquoise et t-shirt émeraude |
| 7 | Grâce | Deux chignons bouclés, attaches jaunes et t-shirt coquelicot |

Les partenaires s’orientent légèrement vers la droite et leurs adversaires vers la gauche. Dans la galerie, les portraits sont regroupés par équipe. Le chargeur les présente de chaque côté du ballon. Chaque fiche comporte le nom de la spéciale, une explication et la commande **Voir le geste**. La fiche du joueur contrôlé et l’apparition pendant le boost réutilisent ces tracés. Les blancs des yeux, les reflets dans les iris et les grandes masses de cheveux aident à distinguer les regards à 48 pixels.

## Affichage

L’export `portraits` contient huit chaînes SVG autonomes dans l’ordre des racines Blender P0 à P7. La [galerie](../src/roster.ts) utilise les indices 0, 1, 6, 2 puis 3, 4, 7, 5 pour les grands buts. Les petits buts gardent les indices 0 à 5. Chaque dessin occupe un carré de 200 unités de côté. Le fond est transparent. Le conteneur choisit sa taille, sa couleur de fond et sa découpe. Le style de la racine SVG évite que les réglages généraux des icônes modifient le dessin. Aucune image, police, URL de ressource ou référence à un identifiant d’élément n’est nécessaire.

```ts
import { portraits } from './portraits'

function afficherPortrait(zone: HTMLElement, id: number) {
  if (zone.dataset.joueur === String(id)) return
  zone.innerHTML = portraits[id] ?? ''
  zone.dataset.joueur = String(id)
}
```

Réserver ce conteneur au dessin. La chaîne vient du module local. Le contrôle avant insertion évite de reconstruire les formes à chaque image du match. Le SVG est décoratif et masqué aux lecteurs d’écran. Afficher le nom du personnage à côté ou donner un nom accessible au bouton qui le contient.

## Retouches et contrôle

- `people` regroupe les sept couleurs de chaque personnage, de la peau aux reflets du tissu. `shoulders` règle l’inclinaison, le col et les plis.
- `face`, `features`, `eye` et `gaze` définissent les contours du visage, l’expression et le regard. Les traits effilés sont des surfaces fermées.
- `cuts` et `poses` associent une coiffure et une orientation à chaque indice. Le chignon et la queue de cheval sont dessinés derrière les épaules. Lors d’une retouche du modèle 3D, vérifier aussi ces tracés indépendants.
- Les six premières sorties ont été analysées en XML et contrôlées à 400 et 48 pixels, avec des essais supplémentaires sous un masque rond à 180 et 72 pixels. La comparaison porte sur les silhouettes, les yeux, les mèches, les perles et les raccords du col. Les masques et fonds de contrôle restent extérieurs aux dessins.
- Depuis la racine du projet, relancer `./node_modules/.bin/tsc --noEmit`. Pour la vérification en jeu, afficher le même visage dans deux emplacements simultanés, changer de porteur puis passer en revue les huit personnages de la galerie sur grand terrain.
