# Fin de match et tirs au but

## À l’écran

Après le coup de sifflet, le bandeau reste visible pendant 1,5 seconde, dont 0,3 seconde d’entrée. En **Petit Poto**, le tableau final apparaît après le troisième but d’une équipe ou au terme des trois minutes. À égalité, il indique un nul aux deux joueurs, sans séance ni vainqueur.

Dans **La Santé**, le match dure trois minutes quel que soit le score. Une victoire mène au tableau final. En cas de nul, le match passe par trois écrans avant le premier tir.

| Temps | Écran | Action |
| --- | --- | --- |
| De 0 à 1,5 s | Temps écoulé | Fin du temps de jeu |
| De 1,5 à 2,7 s | Match nul | Le score et les quatre noms de chaque équipe apparaissent |
| De 2,7 à 4,2 s | Tirs au but | Une pièce tourne 0,8 seconde et révèle le camp qui tire en premier |
| Dès 4,2 s | Séance | Deux rangées de pastilles suivent les tirs |

Un glissement sur un nom change sa place dans l’ordre des tireurs. Au clavier, placer le focus sur un nom puis utiliser les flèches verticales. À deux sur le même appareil, les deux listes sont modifiables en face à face. À distance, chaque joueur modifie son équipe. En solo, le jeu gère l’adversaire. Le quatrième tireur attend la mort subite. Les quatre tireurs passent avant que le premier puisse tirer à nouveau.

La première présentation de la session va jusqu’au bout. Lors des séances suivantes, **Passer** permet de démarrer plus vite. Les pastilles sont vides avant le tir. Une coche signale un but et une croix indique un arrêt ou un tir manqué. Chaque symbole porte un libellé accessible. Après trois tirs par camp à égalité, le tableau ajoute une paire de cases à chaque nouvelle manche de mort subite, avec une limite de dix paires en tout. Si le score est toujours à égalité, le résultat final est un nul. Le bandeau **Plus rattrapable** signale une victoire acquise avant les six premières tentatives.

## Lire le résultat

Le tableau final reste ouvert. **Revanche** relance le match avec la même affiche, **Changer d’équipe** ouvre le choix des équipes et **Menu** revient à l’accueil. En réseau, la demande de revanche attend la réponse de l’autre appareil. Le bilan distingue le score du match et celui des tirs au but, entre parenthèses.

Les statistiques cumulent le temps de jeu et la séance éventuelle. Chaque tentative ajoute un tir, chaque but ou arrêt un tir cadré et chaque parade réussie un arrêt. Le score du match reste séparé du résultat de la séance. Les cinq lignes indiquent les tirs, les tirs cadrés, la possession, les tacles réussis et les arrêts. La simulation crédite comme cadrés les buts et les tentatives arrêtées. Une entrée dans le but balle au pied ajoute une tentative cadrée. La possession mesure les pas de simulation où un joueur a effectivement la balle. Les ballons en vol et les temps d’attente n’entrent pas dans ce calcul. Si personne n’a eu le ballon, chaque équipe reçoit 50 %.

Les six moments clés donnent priorité aux buts, puis aux spéciales réussies. Les égalités de priorité suivent l’ordre du match. La dernière passe réussie au buteur donne une passe décisive si l’équipe a conservé le ballon. Une frappe spéciale est mentionnée sur la ligne du but. Une passe spéciale exige une réception, un dribble exige 0,64 seconde de possession et un geste défensif exige une intervention réussie. Le détail des tirs au but suit les moments du match dans la liste déroulante. Le nom du gardien apparaît en cas d’arrêt.

### Joueur ou joueuse du match

| Action | Points |
| --- | ---: |
| But dans le jeu | +3 |
| Passe décisive | +2 |
| Récupération ou contre réussi | +1 |
| Arrêt, séance comprise | +1 |

Un gardien qui réalise deux arrêts ou plus pendant la séance passe en tête. Si les deux le font, priorité au plus grand nombre d’arrêts dans la séance. Le total de points, puis le camp vainqueur et enfin l’ordre des identifiants départagent les égalités. Un but contre son camp reste visible sans donner de points à son auteur.

### Animation derrière le tableau

Les deux aperçus des tenues alternaient sur le terrain toutes les 55 ms, même pendant une qualification. [La scène](../src/scene.ts) produit maintenant les deux vignettes et le portrait une seule fois à la création de la fiche, avant de rendre le groupe dans le même stade. La caméra du groupe reste fixe. La rotation des aperçus reste disponible dans le choix des équipes.

Le vainqueur, tirs au but compris, célèbre avec [quatre gestes](../src/resultPose.ts) selon la composition de l’équipe. Sur un nul, deux joueurs de chaque camp se tiennent au calme. Avec les mouvements réduits, la pose reste fixe. La remise du trophée après une finale gagnée conserve sa propre mise en scène.

Les poignets suivent un arc autour de l’épaule. Le coude se plie vers l’extérieur et le haut du bras reste couvert quand la manche remonte. Cette limite de recul de la manche vaut uniquement pendant les poses de victoire. Pendant [la cérémonie](../src/cup/ceremony.ts), les partenaires s’écartent du capitaine et passent des applaudissements aux bras levés à des instants différents. Les deux mains du capitaine suivent le socle pendant la levée.

Les tests du [bilan](../tests/resultPose.test.mjs) et de [la cérémonie](../tests/ceremonie.test.mjs) utilisent les modèles du jeu. Ils vérifient la forme du coude, la jonction entre le tissu et le bras, la distance aux tempes et l’espace entre les joueurs pendant le saut et sur la photo.

## Fabrication et vérification

[Le relevé](../src/ui/report.ts) s’exécute après chaque pas de 1/120 s. Il conserve les indices des joueurs et les nombres nécessaires au bilan. L’invité vérifie les bornes des valeurs avant de reprendre le relevé de l’hôte. [Les écrans](../src/ui/endScreens.ts) utilisent les noms locaux, les écussons des équipes, le portrait rendu par la scène et [les traductions](../src/ui/endText.ts). Les couleurs des maillots décorent les cartes. Les libellés restent sur un fond de contraste indépendant des équipes. Les trois boutons du résultat mesurent au moins 48 px en hauteur.

Pour rejouer les [contrôles de fin](../tests/endScreens.test.mjs) sur Node 22, exécuter cette commande à la racine du projet.

```sh
node --experimental-strip-types --test tests/endScreens.test.mjs
```

Dans La Santé, le test des 200 nuls avance les 504 pas de présentation à 60 images par seconde. Il vérifie la succession des panneaux et le premier tireur. Le test des 200 victoires répartit les équipes, les scores et les perspectives des deux joueurs. Il déclenche les buts au franchissement de la ligne et contrôle les six lignes prioritaires. Ces tests accélèrent le temps entre les buts. Ils vérifient le contenu produit pour les écrans, sans carte graphique ni appareil physique. Dans Petit Poto, les tests vérifient que les scores 0-0, 1-1 et 2-2 à trois minutes donnent un nul en solo, en coopération et en face à face. Les autres contrôles portent sur les deux modes, les passes décisives, les cartes, les gestes spéciaux, les tirs décisifs, le gardien, la transmission des données et les couleurs des symboles.
