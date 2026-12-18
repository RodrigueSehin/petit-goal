# Archive 0.3.0 · Du menu à la relance

Cette page décrit le prototype 0.3. Pour les règles actuelles, consulter [la version 0.7](revision-07.md).

Sur la place de Biyem-Assi, le premier match se joue à trois sans gardien attitré. Le jeu démarre en style **Animé**, avec le son coupé. Appuyer sur **Jouer** suffit. Une flèche vers la droite conduit au **2-0 du dimanche**, avec un gardien dans chaque équipe.

## 1. Reconnaître le mode avant d’entrer sur le terrain

| Choix | Largeur × hauteur | Par équipe | Victoire |
| --- | --- | --- | --- |
| Petit Goal | 2,50 × 1,10 m | 3 de champ | Premier à 3 |
| 2-0 du dimanche | 4,80 × 1,90 m | 3 de champ et 1 gardien (effectif actuel) | 2-0 ou 0-2, sinon au score après 3 minutes |
| La Santé | 4,80 × 1,90 m | 3 de champ et 1 gardien (effectif actuel) | Au score après 3 minutes |
| Mini Goal | 1,65 × 0,85 m | 3 de champ | Premier à 3 |

Les deux règles au chrono départagent un nul par une séance de tirs au but. Un tacle grave dans la surface peut toujours donner un penalty isolé dans les quatre modes. Un coéquipier prend provisoirement la cage si le mode se joue sans gardien. Les petites cages gardent leurs dimensions.

Le niveau se choisit directement sous la règle. Le style et la difficulté sont mémorisés si le navigateur accepte le stockage local. Une nouvelle ouverture revient toujours à Petit Goal. Une revanche conserve la règle en cours.

## 2. Passer de l’illustration au personnage

- Le dessin du duel Aïcha–Loïc a été généré avec assistance à partir d’un rendu du jeu. Son [PNG transparent](../art/duel-anime.png) alimente [la couverture animée](../public/duel-anime.webp). La deuxième couverture est le [rendu Blender](../art/duel-classique.webp) des personnages révisés. Les deux sont incluses dans le fichier autonome.
- Les [portraits](portraits.md) ont chacun leurs tracés vectoriels. **Équipes** permet de sélectionner une tête pour observer son modèle en pied. Les six membres gardent les mêmes traits dans les deux styles. Le bouton **Style**, V ou R1/RB dans la galerie permet une comparaison immédiate.
- Sur le terrain, [ink.ts](../src/ink.ts) transforme l’éclairage du modèle en paliers et dessine un liseré sur les faces vues de biais. Les ombres, les rotations du crâne et les mouvements des mèches restent calculés en 3D. Le style classique retrouve les matériaux à dégradés continus. Les deux styles gardent les couleurs distinctives des gardiens.
- Le [travail Blender](personnages.md) sépare l’ourlet du t-shirt, le haut du short lié au bassin et les jambes qui suivent les cuisses. Les manches couvrent le haut des bras. Le contrôle de 2 400 positions de hanche n’a pas révélé de traversée du t-shirt. Il reste utile de refaire la vérification à chaque nouvelle pose. Les vêtements sont articulés et ne simulent pas les forces dans chaque fibre.
- En jeu, la fiche du joueur contrôlé indique la charge du tir. Une frappe boostée fait surgir un portrait en bord d’écran pendant 580 ms. Le jeu continue et l’option système de réduction des animations désactive cette intervention.

## 3. Viser depuis la droite

Le plan se lit depuis l’axe du point de tir. Sur une image 16:9, la cage des grands buts occupe environ 45 % de la largeur. La barre se trouve près du cinquième supérieur, la ligne de but à mi-hauteur et le ballon vers 69 % de la hauteur. Le tireur attend à droite, près de 70 % de la largeur. Le plan s’inverse à chaque changement de côté pour garder les mêmes repères.

Le cercle au sol indique le point de frappe. La petite cible sur la cage suit le stick. Orienter à gauche ou à droite et appuyer sur **Tir**. La cible se verrouille durant les 640 ms d’élan. Ne rien presser lance la frappe à la fin du délai. En défense, se déplacer latéralement pour couper la trajectoire. Les vues étroites élargissent le champ pour conserver les deux poteaux.

Le calcul est isolé dans [penalty.ts](../src/penalty.ts). Les [tests de projection](../tests/penalty-camera.test.mjs) suivent les positions du 9:21 au 21:9. Les [tests de visée](../tests/approach.test.mjs) couvrent aussi les écrans qui affichent plusieurs images entre deux mises à jour de la physique.

## 4. Donner une chance à chaque camp

Yvan porte l’indigo pour les Verts. Brice porte le jaune pour les Rouges. Les deux gardent le but, suivent l’angle et peuvent sortir dans leur surface. Une passe orientée vers son propre gardien est possible. Après une prise, le contrôle suit Yvan. **Passe** cherche le partenaire indiqué, **Dégager** envoie la balle plus loin. La relance devient automatique au bout de trois secondes en jeu courant ou quatre sur une sortie de but manuelle.

Le réglage agit sur le délai de lecture et le déplacement de Brice, après le départ du ballon. Les tirs excentrés et rapides sont les plus difficiles à capter. Un arrêt peut laisser le ballon en jeu. Le gardien des Verts garde le profil intermédiaire aux trois niveaux.

| Niveau adverse | Arrêts sur 164 tirs à 16,5 m/s | Arrêts sur 164 tirs à 24,8 m/s |
| --- | --- | --- |
| Débutant | 82 | 50 |
| Confirmé | 96 | 58 |
| Expert | 112 | 70 |

Ces valeurs proviennent de tirs contrôlés, sans défenseur de champ sur la trajectoire. Elles servent à détecter une régression du [moteur de match](simulation.md). La difficulté ressentie demande encore des essais humains. Le gardien du duel sur penalty a sa propre logique de choix de côté.

## 5. Refaire les essais sur le Mac

1. Ouvrir **Dev-Petit-Goal.command**. Sur l’adresse locale affichée, ajouter `?penos=1` et choisir **Jouer**. Tester une frappe de chaque côté, puis un arrêt.
2. Ajouter `?atelier=1` à l’adresse de base. **Parade** et **Prise** figent une trajectoire simulée au contact. **Péno** et **Frappe** montrent deux instants de l’élan. **Touche**, **Élan** et **Lâcher** servent à contrôler les bras. **Filet**, **Saut**, **Glisse** et **Finale** suivent le but. **Jeu** revient à l’engagement.
3. Comparer la galerie, le choix du style et une partie au chrono en paysage et en portrait. Le [lanceur Wi-Fi](telephone.md) ouvre seulement le jeu autonome à la demande. Les raccourcis de développement restent réservés au Mac.
4. Refaire la [recette](recette.md) après chaque changement de modèle, de cadrage ou de portée d’arrêt. Les points à mesurer sur appareils physiques sont dans la [feuille de route](feuille-de-route.md).
