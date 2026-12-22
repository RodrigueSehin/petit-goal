# Architecture et mode de travail

## Version 0.6.0

Le témoin 0.5.2 tourne sous PlayCanvas 2.25.0, Node 22.22.2 et Blender 5.3.1. Le modèle d’origine pèse 7 975 164 octets pour 296 137 triangles, 96 nœuds et 88 primitives. Aucun squelette de déformation et aucun clip glTF. Le quartier pèse alors 5 142 152 octets. Aucune mesure initiale de cadence sur téléphone n’était disponible.

| Modèle utilisé au démarrage | Octets | Contenu |
| --- | ---: | --- |
| motion.glb | 1 829 320 | 8 squelettes, trois primitives par acteur avant adaptation des coupes. 118 819 triangles au total, soit 14 852 en moyenne |
| town.glb | 2 853 492 | 116 nœuds et 96 maillages du quartier, dont 7 avec formes animées |
| anims.glb | 43 112 | 5 cycles de rotation en place, échantillonnés à 60 Hz |

Le budget de 4,9 Mo vise les trois modèles transférés en partie normale. Il exclut le moteur, les sons et les illustrations. Les deux anciens GLB sont conservés dans le dépôt pour la reconstruction et le mode de comparaison. La page autonome les exclut. Le nombre de primitives donne une estimation du travail de rendu des acteurs avant ombres. Les appels totaux dépendent du stade et de la caméra.

Le paramètre `?appuis=1` active les points de contact et une mesure sur 120 s. Le compteur de poses mesure le temps CPU de la boucle des joueurs, hors GPU. Sur le navigateur du Mac à 844 × 390, un échantillon de 10,5 s à Douala a affiché 119,9 i/s, 8,34 ms par image, 0,25 ms pour les poses et 193 appels sur l’image lue. Le Mac ne valide pas la cible sur Android. Le paramètre `?anim=legacy` active les pièces d’origine en développement et sur le site, hors version autonome.

La simulation reste à 120 Hz. Le changement de tenue et la prévisualisation du sol ne font pas avancer le match en cours. La [fiche de version](revision-06.md) relie les changements aux mesures.

## Notes antérieures et détails de construction

## Du navigateur jusqu’au match

1. [index.html](../index.html) contient le terrain WebGL, les contrôles, la galerie, le score et les panneaux de pause et de fin. [style.css](../src/style.css) adapte la disposition à la hauteur et à l’orientation. Au chargement, la langue principale du navigateur fixe l’attribut `lang` à `fr` pour le français et ses variantes, à `en` sinon. [localizeMenu.ts](../src/localizeMenu.ts) traduit les libellés fixes. [i18n.ts](../src/i18n.ts) fournit les textes dynamiques et garde le français pour les scripts sans DOM. Les polices Anton, Barlow, Barlow Condensed, Kalam et Permanent Marker sont intégrées à la compilation.
2. [main.ts](../src/main.ts) relie le menu aux options de Match, limite les transitions d’écran, déclenche le décompte de départ, gère la pause et actualise le score. Le [sélecteur de mode](../src/shootout/modes.ts) associe La Santé à `timed` et Petit Poto à `mini`. Les préférences persistantes concernent la difficulté, l’heure du décor, la taille des boutons et le côté du stick. Une indisponibilité du stockage local ne bloque pas le jeu.
3. [controls.ts](../src/controls.ts) fusionne clavier, Gamepad API et contacts tactiles. Le jeu lit les commandes à chaque image. Les événements brefs sont mémorisés par la simulation. L’interface affiche une seule personne aux commandes de toute l’équipe.
4. [match.ts](../src/match.ts) simule les joueurs et le ballon à 120 pas par seconde simulée, indépendamment des images. Il possède la règle du score et produit des événements. Voir [les paramètres](simulation.md). La phase de but dure 3,55 secondes. La boucle de présentation limite le temps traité par image à 80 ms pour éviter les bonds après un gel. Sur un appareil très lent, le temps simulé peut donc avancer plus lentement que le temps réel.
5. [scene.ts](../src/scene.ts) charge les deux GLB par le système de ressources de PlayCanvas. La scène de match affiche huit personnages sur grand terrain et six sur petits buts. Les deux modes chargent le même GLB. La fonction side(id) dans [match.ts](../src/match.ts) indique le camp de chaque personnage, y compris les deux nouveaux indices 6 et 7. Les bâtiments restent fixes. [neighborhood.ts](../src/neighborhood.ts) anime le public, les fanions, les oiseaux et les arbres. La lumière directionnelle, le remplissage et les ombres sont calculés dans le navigateur. Le menu montre trois joueurs qui [jonglent dans la cour](../src/courtyard.ts). [Le tirage des gestes](../src/rally.ts) se fait à chaque échange. La scène vise 30 images par seconde.
6. [pitch.ts](../src/pitch.ts) produit la texture du sol par couches de bruit avec graine fixe, les marques, les herbes en bordure, les cages, les filets et le ballon à panneaux. La géométrie de collision relève de la simulation. Le rayon visuel est légèrement majoré pour mieux suivre la balle.
7. [sound.ts](../src/sound.ts) réagit après chaque pas de présentation. Les bruits d’impact sont synthétisés, les tribunes suivent la caméra et le camp concerné. Le contexte audio est créé à la demande, lorsque le son est activé. Le jeu reste opérationnel en silence si l’activation est refusée.

8. [course.ts](../src/course.ts) construit le parcours et le sélecteur des exercices. [training.ts](../src/training.ts) gère les six bases, la jauge, les quatre combos et l’attaque du club choisi. [defence.ts](../src/defence.ts) termine le parcours avec le pressing, l’interception et le tacle. Le jeu libre reprend ensuite le match sans limite de temps. Le menu de pause donne aussi accès aux attaques et aux spéciales de gardien des onze clubs.
9. [street.css](../src/street.css) règle les proportions de la cour, du guide, des objectifs et de l’annonce de but. [guide.ts](../src/guide.ts) partage les actions entre les quatre onglets de commandes. [glyphs.ts](../src/glyphs.ts) fournit le même SVG au guide, aux rappels et aux défis.

10. [signboard.ts](../src/signboard.ts) prépare le score et les actions du panneau. Le chrono du match et la pause utilisent le même calcul. [signboard.css](../src/signboard.css) habille la pause, la fin de partie et le guide avec [l’enseigne](../src/pagne.svg). [matchday.css](../src/matchday.css) reprend ces couleurs sur le terrain. Le navigateur charge d’abord la vue du manguier correspondant à la lumière choisie et réutilise chaque image après son chargement.

## Animation

L’espace du jeu utilise X pour la longueur du terrain, Y pour la hauteur, Z vers la caméra. Le joueur regarde initialement vers +Z. Le [solveur de foulée](appuis.md) exploite le profil de la semelle et un point fixe au sol pour chaque pas. Le pivot général s’aligne progressivement avec la direction de déplacement. La vélocité commande fréquence et amplitude de foulée. Les genoux se replient sur le retour et les bras alternent. Une frappe amplifie le mouvement d’une jambe. La phase de but anime les bras et le bassin de l’équipe qui marque. La caméra présente d’abord le filet pendant 0,69 s. Elle retrouve ensuite le buteur, ou un coéquipier proche de la cage si l’auteur ne fait pas partie du camp crédité. Le plan de [célébration](../src/celebration.ts) réunit les trois partenaires dans une des [quatre chorégraphies](celebrations.md). Le [tirage](../src/goalShow.ts) exclut l’indice précédent et garde le hasard de présentation séparé du match. La hauteur du bassin se règle sur les points extrêmes des tibias et des chaussures. Une seconde caméra basse accompagne le mouvement. Ce placement est propre à la séquence filmée et ne déplace pas les joueurs dans la simulation.

Depuis le prompt 6, une couche « corps » ([src/corps/](../src/corps/index.ts)) s’applique après toutes les poses de jeu : bassin, contre-rotation du buste, clavicules, torsion répartie, retards de l’avant-bras et corps du gardien ([personnages](personnages.md#squelette-010-et-couche-corps)). Les coiffures sont construites à l’exécution ; tresses, queues, locks et vanilles pendent à des chaînes d’os simulées à 120 Hz avec collisions ([cheveux](visages-cheveux.md#cheveux)). Le bas du maillot est porté par 16 particules sous contraintes, le reste du tissu par des os pilotés et des ressorts ([tenues](tenues.md#os-de-tissu-et-particules)). La galerie accentue la respiration et les mouvements au repos pour rendre le détail visible.

Dans **Équipes**, parcourir LN, Aïcha, Yvan, Loïc, Mélissa et Brice. Ces prénoms de travail désignent des personnages fictifs. Les couleurs vert-turquoise et rouge-corail restent les repères à l’écran.

## Présentation et interactions

- [arcade.css](../src/arcade.css) met en page l’affiche, le tableau de score, les panneaux et les boutons. [roster.ts](../src/roster.ts) relie les [huit portraits](portraits.md) à la galerie, au porteur et à la frappe spéciale.
- [ink.ts](../src/ink.ts) prépare et réutilise les variantes du matériau des joueurs pour le style animé et les deux maillots de gardien. Les huit personnages utilisent les mêmes contours en galerie, en démonstration et en match.
- [penalty.ts](../src/penalty.ts) calcule la focale et la trajectoire de prise d’élan selon le rapport largeur sur hauteur. [Les choix de réalisation](revision-04.md) précisent les cadrages et les mesures des gardiens.

- Le [logo Petit Poto](../src/logo.webp), en WebP transparent de 1 232 × 412 pixels, porte un O en ballon, la carte de la Côte d’Ivoire et trois bandes. [loading.ts](../src/loading.ts) calcule la rotation de douze panneaux autour d’une sphère éclairée. Les pourcentages correspondent à des étapes pondérées de préparation du moteur, du terrain et des deux GLB. Le rappel du mode est une transition sans mesure de débit.
- La vue par défaut en trois quarts accompagne la balle depuis 5,22 m de haut à l’arrêt, avec une anticipation sur la passe. La vitesse du porteur pilote le panoramique. Un filtre exponentiel amortit le suivi et la caméra gagne 42 cm de haut en pleine course. Les vues large et latérale restent au choix. Sur téléphone tenu verticalement, la caméra monte pour donner de la profondeur de jeu. Aux pénos, elle bascule côté dos du tireur. Le sens des commandes est adapté par la simulation. La vue large reste disponible hors pénos.
- [sky.ts](../src/sky.ts) calcule deux panoramas de 2 048 × 400 pixels qui partagent les mêmes nuages et entourent les toits à 57 mètres. La disposition des crêtes, des arbres et des toits est fictive. La [nuit](eclairage.md) ajoute cinq points de lumière, des vitres chaudes, une lune et des lucioles. [grass.ts](../src/grass.ts) fabrique et anime les bordures du [terrain](terrain.md).
- [visibility.ts](../src/visibility.ts) mémorise les disques des boutons tactiles aux changements de disposition. Leur recouvrement est testé à partir de la projection du ballon et d’un segment tête-pied par joueur. L’opacité revient après une marge de 140 ms.
- [approach.ts](../src/approach.ts) sépare la visée du tireur de la dernière foulée avant un penalty. Le délai d’élan de 640 ms est inclus dans le temps limite de tir. Le gardien reste libre de se déplacer. Le moteur de match reçoit une seule impulsion de tir.
- Le [filet](filet.md) réunit le fond, les côtés et le toit. Un montant touché entraîne une vibration qui se transmet aux panneaux. Après un but validé, une impulsion amortie prolonge visuellement la balle et déforme localement le filet. Les bords sont fixés. La taille des cages suit les dimensions du moteur.
- [signatures.ts](../src/signatures.ts) porte les huit noms, couleurs et descriptions. [charge.ts](../src/charge.ts) verrouille la visée au relâchement. [strike.ts](../src/strike.ts) ajoute la préparation et la frappe à la foulée. [trail.ts](../src/trail.ts) dessine les motifs le long du vol projeté.
- [showcase.ts](../src/showcase.ts) avance une simulation dédiée à chaque démonstration. Le délai de fin part du contact ou de la réception. Le ralenti s’adapte à la durée de la passe de Brice.
- [effects.ts](../src/effects.ts) projette les points du monde vers un second canevas pour la poussière, la visée, les confettis, la trajectoire lumineuse et les répliques. Les points de parole du public suivent les têtes. Si la personne est hors cadre, la mention Public précède le texte.
- [throw.ts](../src/throw.ts) calcule une trajectoire commune aux mains et à la balle. Les épaules se haussent, les coudes s’ouvrent, les phalanges encadrent la balle pendant une préparation de 480 ms. Après libération, les poignets et les épaules rejoignent la pose de course en 340 ms. Le solveur articulaire autorise un léger allongement des segments dans la pose haute. La décision du destinataire est verrouillée avant l’élan.
- [charge.ts](../src/charge.ts) ne retarde que le tir lorsque le porteur peut charger. Lâcher le bouton tire immédiatement. Une perte de balle ou une interruption annule la préparation. Les tirs au but et les remises ont leurs propres commandes.
- Dans les deux modes, [match.ts](../src/match.ts) vérifie la trajectoire du pied au ballon pour chaque tacle. Les seuils de portée et les fenêtres d’esquive sont détaillés dans [la simulation](simulation.md#duels-et-esquives).
- La [mise en relation](reseau.md) passe par une fonction Vercel, puis le match circule directement entre les deux navigateurs. Le lanceur de développement appelle Vite uniquement sur la boucle locale. Le raccourci `?penos=1` ouvre directement la séance de La Santé.

## Produire une nouvelle édition

- Créer une branche de travail ou une sauvegarde avant de régénérer les scènes. Les scripts Blender remplacent leurs propres fichiers. Une retouche manuelle doit aussi être conservée séparément.
- Les pages [personnages](personnages.md) et [quartier](quartier.md) décrivent les scripts et les coordonnées. Après une modification des pivots, vérifier les neuf contacts du ballon dans le menu et les reprises de course.
- [Sons](sons.md) détaille les réactions des tribunes, le cache, la génération et les limites de crédits.
- Lancer `npm test`, puis `npm run portable`. Vérifier ensuite le bouton Jouer dans le navigateur, la galerie, un changement de mode, la pause et la revanche.
- Le [générateur autonome](../scripts/portable.mjs) lit la sortie de Vite, transforme les ressources binaires en URL locales de type Blob et incorpore les notices. Il intègre les modèles, les deux illustrations WebP et les éventuelles prises des tribunes. Actualiser son contrôle si l’inventaire change.
- Le projet Vercel existant publie la compilation Vite. Pour les contrôles de domaine et la mesure des visites, voir [Site et statistiques](publication.md).

## Compatibilité et repères

Le jeu utilise [PlayCanvas](https://developer.playcanvas.com/user-manual/engine/) et [le chargement de modèles GLB](https://developer.playcanvas.com/user-manual/assets/models/building/). Le moteur retenu vise WebGL 2. Les commandes s’appuient sur le [mappage standard des manettes](https://www.w3.org/TR/gamepad/#remapping). Les MP3 sont décodés localement par Web Audio. Il n’y a ni authentification de joueur ni serveur de simulation partagé. Seule la version de production sur le domaine principal charge [Vercel Web Analytics](publication.md).
