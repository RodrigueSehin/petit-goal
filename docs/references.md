# Étude jouable et plan de vérification

Le 18 décembre 2026, après la première préversion, les deux adresses ont été ouvertes dans le navigateur. Les points ci-dessous viennent des écrans et de manipulations du jeu. Les observations décrivent le résultat visible. Elles ne présument ni du moteur de rendu interne ni du procédé de fabrication des autres jeux. Aucun modèle, son, code, texture, texte d’interface ou personnage de ces titres n’est incorporé à Petit Goal.

## Lecture étape par étape

### [Bicycle Kicks](https://bicycle-kicks-e179jl.uat.rive.to/)

1. **Ouverture.** Le premier écran met en avant un geste et le ballon. Une fois entré dans le menu, on marche dans la rue avec le groupe. Les plans se déplacent à des vitesses différentes. La scène secondaire continue de vivre pendant le choix.
2. **Préparation.** J’ai ouvert le guide, examiné les onglets tactile, clavier et manette et sélectionné le niveau intermédiaire du match rapide. L’effet de la difficulté est expliqué avant l’engagement. Sur tactile, le côté du stick et la taille des commandes sont réglables.
3. **Mise en jeu.** Le score et le chrono sont groupés dans un coin. Le ballon, un indicateur et un appel de partenaire guident la première action. Les petites indications changent selon l’entrée utilisée.
4. **Déplacements.** Un départ à droite puis une passe mettent en évidence la flexion des appuis, l’anticipation du partenaire et le déplacement de la caméra vers la zone utile. Le jeu différencie la passe dans les pieds, l’envoi dans l’espace et la balle haute.
5. **Caméras.** J’ai basculé entre plusieurs distances pendant le match. Le cadrage rapproché favorise le duel et réduit l’information sur les partenaires. En 3 contre 3, montrer deux solutions de passe a davantage de valeur que de reproduire le même angle.
6. **Éclairage.** J’ai alterné jour et soir. Les façades, fenêtres et lumières de rue changent avec l’heure. Les grandes masses d’ombre sont découpées par le feuillage. L’herbe, les fleurs et le ciel donnent trois distances de lecture.
7. **But.** Pour décomposer la vitesse du tir, le contact du filet et la célébration, j’ai aussi repris la vidéo du créateur entre 20,4 et 25,9 s. Une coupe sépare les gestes pour que chacun soit lisible. L’essai interactif n’a pas porté sur les services en ligne de la référence.

### [Sunwind](https://sunwind-cycling-h7k9.tokengremlin.chatgpt.site/)

1. **À l’arrêt.** Les herbes proches, la piste usée, les reliefs, les nuages et la lumière dans la brume permettent d’évaluer les distances. La silhouette est lisible sur le chemin.
2. **Mise en mouvement.** J’ai activé la croisière puis pédalé. Entre 30 et 32 km/h, la trame au sol défile, les tiges proches passent rapidement et le fond glisse très peu. L’inclinaison et le retard du vêtement donnent du poids au virage.
3. **Changement d’échelle.** Le recul de la caméra rend l’itinéraire lisible. Le mode cinéma masque les informations et met les matières en évidence. Le contraste et la précision diminuent progressivement dans la distance.
4. **Transposition locale.** Les priorités pour Yaoundé sont les appuis, l’inertie des mèches, les bords végétalisés du terrain en terre, les collines au-delà des toits, les ombres et l’atmosphère du quartier. Garder les repères utiles aux six joueurs dans la zone de jeu.

## Ordre de réalisation

| Ordre | Écart constaté dans Petit Goal | Correction recherchée | Critère de revue |
| --- | --- | --- | --- |
| 1 | Demi-tours et appuis trop mécaniques | Freinage, conduite, réception, foulée | La balle reste accessible, les pieds rejoignent le sol, le joueur peut repartir |
| 2 | Options de passe peu différenciées | Appel en profondeur, passe haute, retour visuel sur le coéquipier | Trois gestes identifiables à partir du même porteur |
| 3 | Angle unique peu adapté aux phases rapides | Amortir le suivi, inclure la cible, faciliter le choix de vue | Conserver le ballon et la prochaine solution pendant la course |
| 4 | Surface uniforme et bords plats | Densifier la végétation, conserver la latérite, marquer les passages, ombres découpées | Limites blanches et ballon visibles même à l’ombre |
| 5 | Fond court et ciel uniforme | Horizons, soleil, nuages et éclairage de soirée | En vue basse, profondeur et contraste des silhouettes sans éblouissement |
| 6 | Décor et effets déconnectés des actions | Mouvement discret du quartier et du vent, ambiance atténuée, filet réactif, poussière | Les détails secondent la lecture de l’action et le son reste facultatif |
| 7 | Confort variable selon l’appareil | Latéralité tactile, taille, indication de niveau et aide contextuelle | Jouable sans clavier, test en portrait et paysage |
| 8 | Risque de régression | Tester le moteur, les gestes, les cas limites puis la version autonome | Résultats et réserves consignés dans la recette |

Les réglages précis, les résultats et les réserves figurent dans le [journal](journal.md) et la [recette](recette.md).

## Résultat de la revue

| Priorité | Réalisation dans le jeu | Contrôle effectué |
| --- | --- | --- |
| 1 | [Freinage et contrôle](simulation.md), [ancrage des pieds](appuis.md), flexion des genoux, pas raccourci sur la balle | Tests de trajectoire et mesures sur les six semelles exportées. La conduite garde une portée de jeu simplifiée. |
| 2 | Choix d’un partenaire, passe au sol, en profondeur ou lobée et transfert du contrôle | Trois trajectoires testées, chevron vu en match. Appuis au clavier, sur contacts virtuels et manettes simulées. |
| 3 | Vue trois quarts par défaut, suivi amorti, anticipation du déplacement, plans larges et latéraux, focale distincte pour les pénos | Angles essayés dans le navigateur. Sur écran étroit, l’orientation d’un chevron signale une cible hors champ. |
| 4 | [Terre patinée et quatre groupes de végétation](terrain.md), passages dégagés | Inspection en plan large et en touche. Tests de marge des plantes autour des lignes. |
| 5 | Ciel continu, collines, brume et éclairage de soirée dans [sky.ts](../src/sky.ts) | Alternance de l’heure en jeu, vue latérale, contrechamp de célébration et portrait. |
| 6 | Regards et réactions du public, passages de moteur, poussière de glissade et [ondes sur le filet](filet.md) | Appel du public sur un montant observé en Mini Goal. Tests des deux dimensions de cage. Écoute du mix sur les téléphones à faire. |
| 7 | Commandes reconfigurables, chevauchement atténué automatiquement, explication du pressing | Essais 844 × 390 et 390 × 844, puis 812 × 375 sur la version autonome. Casque et manettes physiques à vérifier. |
| 8 | [Recette](recette.md), atelier à douze poses et essais isolés à la demande | Test automatique supplémentaire après correction de la pose Frappe. Les séquences de développement restent absentes du menu compilé. |

Les quatre modes, les personnages et la terre rouge restent propres à Petit Goal. La croisière, les règles et l’interface des titres observés ne font pas partie de cette version.

## Trois enregistrements du 18 décembre · 0.5

Le visionnage a porté sur les clips fournis et leurs séquences courtes. Les temps ci-dessous sont comptés depuis le début de chaque fichier. Les références servent à décrire la lecture d’une action. Aucun extrait, personnage, modèle ou élément d’interface de ces enregistrements n’est distribué dans Petit Goal.

| Nom de l’enregistrement | Observation | Choix pour Petit Goal |
| --- | --- | --- |
| 11.39.04 | Entre 6,4 et 7,4 s, le pied arrière pousse, le talon remonte et le bras opposé vient devant le buste. À 13,9–14,8 s, le bassin précède la prise de vitesse. Les fenêtres restent chaudes dans la nuit. | [Appuis et retour de jambe](appuis.md), coude plus fermé à haute vitesse, ajustement du pied à la balle, lampes et reflets localisés. |
| 11.42.02 | Vers 0,6–2,4 s, le groupe continue son activité pendant la navigation. Le ballon relie les protagonistes. | Scène jouée à droite, avec les joueurs et les tenues de notre quartier. La caméra cadre les jongles devant Chez Mado. |
| 11.58.30 | Vers 1,25 s, la caméra accompagne l’impact au filet. Vers 2,5 s, le score apparaît, puis le groupe fête le but vers 3,45 s. L’exercice suivant se lit vers 5,5 s. | Plan près du sol, ponctuation graphique à la couleur de l’équipe, score et prénom, sortie vers la danse ou la reprise du défi. |

Les captures jour et nuit ont servi à contrôler le contraste entre pelouse, maillots, ciel et fenêtres. Celles des commandes et de l’entraînement ont guidé le découpage par périphérique et la présentation d’un objectif à la fois. Les menus verts et or, les six défis et le décor de Biyem-Assi restent propres à Petit Goal.
