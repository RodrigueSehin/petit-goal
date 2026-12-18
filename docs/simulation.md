# Simulation de Petit Goal

## Règles de la version 0.7.0

Le [moteur du match](../src/match.ts) tourne à 120 Hz. Le bouton **Jouer** démarre La Santé. **Autres modes** permet de lancer la règle affichée. Au premier chargement, [la sélection](../src/shootout/modes.ts) migre l’ancien choix par défaut sans effacer les autres préférences. La Santé est aussi la proposition initiale à deux. Une partie à deux peut garder une autre règle explicitement choisie. Le lien `?penos=1` présente directement la transition de La Santé.

**3 contre 3 désigne toujours les joueurs de champ.** Les rencontres à grandes cages réunissent huit personnes. [La liste des modes chronométrés](../src/shootout/series.ts) contient La Santé et le 2-0 du dimanche.

| Mode | Cage | Distance du penalty | Gardien par équipe | Fin et tirs au but |
| --- | --- | --- | --- | --- |
| La Santé | 5,80 × 2,60 m | 7 m | 1 en plus des 3 joueurs | 180 s, puis 3 tirs par camp en cas de nul |
| 2-0 du dimanche | 5,80 × 2,60 m | 7 m | 1 en plus des 3 joueurs | 2-0 ou 0-2, sinon 180 s et 3 tirs par camp en cas de nul |
| Petit Goal | 2,50 × 1,10 m | 7 m | Aucun en jeu courant | Premier à 3 buts, sans séance |
| Mini Goal | 1,65 × 0,85 m | 7 m | Aucun en jeu courant | Premier à 3 buts, sans séance |

### Du dernier coup de sifflet au résultat

Une victoire ouvre la [feuille de match](fin-match.md) après le bandeau de fin. Un nul au chrono lance `series.intro`. Le bandeau dure 1,5 s, le titre du nul 1,2 s et le tirage animé 1,5 s. Le premier camp vient de la graine du match. Le glissement des noms modifie l’ordre avant le premier départ. Par défaut, les deux joueurs les plus calmes prennent les premier et troisième tirs. Les quatre joueurs, gardien inclus, passent avant le retour du premier.

La séance s’arrête dès qu’un camp ne peut plus revenir. Après trois tirs chacun à égalité, toute nouvelle paire laisse une réponse à l’adversaire. Une paire terminée avec un écart décide de la victoire. Une égalité au bout de dix paires reste un nul. Les tentatives se lisent dans `series.history`. Elles ne modifient jamais `score`. La première présentation doit aller jusqu’au bout. Par la suite, passer la présentation est possible. À deux, la revanche exige deux validations.

### Viser et défendre

La [visée](../src/shootout/aim.ts) exprime la largeur de −1 à +1 et la hauteur de 0 à 1. La marge de 15 % autour des poteaux et au-dessus de la barre autorise les tirs dehors. Le sens de la visée reste constant quand les camps alternent. Le cercle indique la dispersion. La jauge monte en 0,9 s, redescend puis recommence. Le tir part au relâchement ou après six secondes de décision. Une puissance entre 55 et 75 % donne une frappe rapide avec peu de dispersion.

| Support | Tir | Gardien |
| --- | --- | --- |
| Clavier | Flèches ou ZQSD/WASD, maintenir Espace puis relâcher. Maj pour frapper fort, Ctrl pour piquer. | Déplacement horizontal, direction et Espace pour plonger |
| Manette | Stick gauche, Croix ou A. R1/RB pour la puissance, L1/LB pour le piqué. | Stick gauche sur la ligne, stick droit et bouton pour le plongeon |
| Souris et tactile | Clic maintenu ou glissement du ballon à la cible. Sur téléphone, double tap pour piquer ou option de visée avec bouton séparé. | Glissement dans la zone de plongeon sur téléphone |

La commande `PenaltyShot` contient la cible, la puissance, le type et le délai. Un plongeon contient deux axes et le pas de départ. La simulation décide de l’erreur, du contact et des rebonds. Le rayon nominal du plongeon vaut 39 % de la largeur, soit 2,262 m, 0,975 m ou 0,6435 m selon la taille de cage. Un effleurement peut encore donner un but. Une parade ne compte que lorsque l’issue est connue. [Physique et mesures](physique-penalties.md) détaille les neuf gestes et les probabilités.

Sur une faute donnant penalty, le but s’ajoute au score de jeu courant. En petites cages, le troisième joueur se place au but pour ce seul duel. À distance, le [lien de séance](../src/shootout/link.ts) transmet les commandes validées et l’instant de départ. Les états de l’hôte synchronisent les appareils, y compris la feuille de match. Le [ralenti](../src/shootout/cinema.ts) rejoue une copie du geste. Le résultat est indépendant du zoom et des secousses.

### Les 44 spéciales

Les onze équipes ont quatre gestes chacune. Le [catalogue](../src/specials/catalog.ts) associe 15 frappes, 14 passes, 7 dribbles, 7 gestes de gardien et 1 geste défensif aux joueurs. Ces catégories désignent la fonction principale. Des actions changent selon le lieu et la hauteur du ballon. Les [commandes de charge](../src/charge.ts) utilisent 0,58 s de maintien, sauf pour Bico de Zeca qui demande 0,25 s. Chaque camp partage une recharge de 12 s de jeu. Le tacle maintenu peut armer une intervention défensive. Aucune spéciale ne peut être amorcée durant la présentation ou la séance.

Voir [le détail par joueur](specials.md), les [tests des 946 paires](../tests/specials.test.mjs), les [choix de réalisation](decisions.md) et [les différences avec les témoins de 0.6.0](regression-07.md).

## Arbitrage de la version 0.6.0

Le moteur distingue les pressings, les petits tacles debout et la glissade accessible à partir de 4,8 m/s. Les joueurs accélèrent vers la balle pendant 220 ou 320 ms. Le glissé prévoit une seconde pour le geste entier. La mesure à 120 Hz précède la séparation des joueurs. Elle enregistre l’angle, le chemin, le premier contact, le retard après une passe, la vitesse, la zone estimée et le lieu. La faute grave historique dans la surface reste immédiate. Les autres fautes sont suivies d’un court temps de réaction puis d’un coup franc direct, ou d’un penalty dans la surface.

Un avantage peut différer le carton jusqu’au prochain arrêt de jeu. Le panneau de pause montre les joueurs sanctionnés. Voir la [règle d’exclusion](decisions.md). Pour le jeu solo historique à personnage imposé, le contrôle reste assigné à LN. Dans le mode équipe proposé par défaut, un autre joueur prend le relais en cas d’exclusion.

La version 0.6.0 ajoute aussi les paramètres des [sols](stades.md), les entrées et instantanés du [duo](reseau.md) ainsi que la lecture du dernier frappeur par le rendu. Les trois fichiers de `tests/fixtures` distinguent les matchs initiaux, la comparaison sans commandes de tacle et les événements après changement de l’arbitrage. Les 24 journaux solo avec cet arbitrage sont identiques avant et après ajout des terrains et du second joueur.

Sur 500 décisions IA, 13 sur 13 arrivées de dos avec chemin bloqué ont été sanctionnées et aucune des 412 interventions bien timées de face ou de côté n’a été sifflée. Les 100 poses de tacle testées dépassent le seuil de 90 % de contacts au rayon du ballon. Cette mesure porte sur des poses reconstruites. Les remarques ci-dessous décrivent aussi le comportement avant les changements de 0.6.

## Repères du moteur et affiche de départ

Les exemples suivants utilisent les Mboms du Bloc et les Têtus du Carrefour. Les couleurs verte et rouge désignent ici les deux camps de départ. Le jeu solo fonctionne dans le navigateur sans serveur de match.

## Jouer

Les Verts attaquent vers la droite et les Rouges vers la gauche. Chaque équipe aligne trois joueurs de champ. Sur les grandes cages, un gardien s’ajoute à chacun des trios. En jeu courant, le ballon a un rayon de 18 cm.

| Règles | Terrain | Verts | Rouges |
| --- | --- | --- | --- |
| La Santé, 2-0 du dimanche | 42 m × 24 m | LN (0), Aïcha (1), Nono (6) et Yvan (2) dans le but | Loïc (3), Mélissa (4), Grâce (7) et Brice (5) dans le but |
| Petit Goal, Mini Goal | 36 m × 20 m | LN (0), Aïcha (1), Yvan (2) | Loïc (3), Mélissa (4), Brice (5) |

Depuis le centre du grand terrain, la passe vers la gauche vise Yvan. Une passe vers le haut de l’écran cherche Aïcha, vers le bas Nono. Le chevron permet de confirmer le choix quand les joueurs changent de position.

**À l’engagement des Verts, prenez le temps de regarder le jeu.** Les adversaires restent en place et le chrono attend. Pour engager, poussez le stick, appuyez sur une direction, faites une passe ou tirez. La première commande joue réellement le ballon. Une fois le jeu lancé, s’arrêter ne réactive pas la protection.

Cette attente s’applique au début du match et chaque fois que les Verts reviennent au centre après un but adverse, dans les quatre modes. Les Rouges engagent sans attendre le joueur. Les touches, les corners, les sorties de but et les penalties gardent leurs propres délais.

Le porteur conduit la balle automatiquement. Pour faire une passe, viser un partenaire puis appuyer sur la commande choisie. Le repère indique le destinataire. Sans direction, le moteur privilégie le partenaire libre le mieux placé. À la réception, pousser le stick ou maintenir une direction pour orienter le premier appui.

| Geste | Quand le choisir | Résultat |
| --- | --- | --- |
| Passe au sol | Un partenaire est disponible près du porteur. | La passe vise ses pieds avec une légère avance sur sa course. Un adversaire sur la trajectoire peut la couper. |
| Passe en profondeur | Le partenaire peut accélérer vers le but. | Le ballon vise un point de 1,4 à 3,8 m devant le partenaire, ajusté à sa course et aux limites du terrain. Il rejoint automatiquement la trajectoire. |
| Passe lobée | Un adversaire coupe le couloir au sol. | La balle décrit une cloche vers le partenaire. Un défenseur peut encore intervenir avant la montée ou pendant la descente. La réception amortit progressivement la hauteur du ballon. |

Pour tirer, utiliser la commande de tir et viser en haut ou en bas de l’écran pour choisir un côté de la cage. Le tir sans direction cherche une ligne dégagée. La dispersion augmente à longue distance. Un tir ou une passe dans les 260 ms précédant un contrôle peut déclencher une remise en première intention.

| Option du moteur | Comportement |
| --- | --- |
| `control: 'team'` | Le contrôle suit le porteur et passe au destinataire dès une passe. En défense il rejoint automatiquement un partenaire nettement mieux placé. Le changement manuel a priorité pendant 1,75 s hors prise de balle. |
| `control: 'solo'` | Le joueur 0 reste sous contrôle humain. Ses coéquipiers jouent librement. Appuyer sur passe lorsque l’un d’eux a la balle permet de la réclamer. L’appel reste valable 1,6 s. |
| `rule: 'three'` | Petit Goal. Premier à trois, sans chrono et sans gardien permanent. Cages de 2,50 m × 1,10 m. |
| `rule: 'timed'` | La Santé, règle par défaut. Trois joueurs de champ et un gardien par équipe. Cages de 5,80 m × 2,60 m. Trois minutes de jeu effectif. À égalité au terme des 180 secondes, une séance de tirs au but départage les équipes. |
| `rule: 'sunday'` | 2-0 du dimanche. Mêmes grandes cages, gardiens et chrono que La Santé, avec arrêt anticipé à 2-0 ou 0-2 exactement. Après 1-1, le chrono va au bout même si le score devient 3-1. |
| `rule: 'mini'` | Mini Goal. Premier à trois avec des cages de 1,65 m sur 85 cm. Les tirs restent plus bas. Un gardien temporaire prend place uniquement en cas de penalty pour faute grave. |

Le ballon doit franchir entièrement la ligne entre les poteaux et sous la barre. Il peut ressortir sur un montant. Après un but, le temps de jeu s’arrête pendant 3,55 s pour laisser place au saut et à la glissade du buteur. L’équipe qui vient d’encaisser réengage sauf si la rencontre est terminée ou qu’il s’agit d’une séance de tirs au but.

## Jouer avec un gardien

Dans La Santé et le 2-0 du dimanche, les joueurs 2 et 5 gardent leur cage. Les trois joueurs de champ assurent le pressing, la couverture, les touches et les corners. Les changements de défenseur restent entre eux. Pour jouer en retrait, viser franchement le gardien jusqu’à 22 m. Une passe sans direction cherche un joueur de champ.

- Le gardien se place dans l’axe de la balle et avance légèrement pour fermer un face-à-face. Il suit la trajectoire après le départ du tir. Un plongeon augmente sa portée d’un seul côté et réduit la hauteur qu’il peut atteindre en extension.
- Une prise maîtrisée donne la balle au gardien. L’adversaire se replie pour fermer les passes. Le gardien protège le ballon jusqu’à la relance ou la sortie en conduite. Une passe volontaire en retrait reste disputable au pied.
- Une frappe rapide, haute ou atteinte du bout du bras est repoussée vers le côté. Le ballon reste libre, ce qui permet de tenter une reprise. Le gardien reprend ses appuis pendant 310 ms.
- En contrôle équipe, orienter la relance vers le coéquipier signalé par le chevron. Utiliser Passe pour relancer, toucher brièvement Tir pour dégager en hauteur ou maintenir Tir pour la spéciale. Le gardien lève sa passe si la distance est importante ou si un défenseur peut fermer le couloir pendant le trajet. Il conserve le même destinataire. Le chrono continue pendant la prise et s’arrête sur sortie de but.
- À la réception d’une passe en retrait, le contrôle passe immédiatement à Yvan en conduite libre. L’axe qui a servi à viser sa propre cage est neutralisé jusqu’au recentrage ou au changement de direction. Le déplacement vers l’avant ou sur un côté reste disponible. La balle peut être disputée et le moteur ne déclenche aucune relance automatique.
- Après une prise à la main, la touche de changement permet de poser la balle. Une nouvelle combinaison Sprint + direction est un raccourci. Sans action, le gardien pose le ballon après 3 s et le joueur en garde le contrôle. Sur un six mètres, le délai de passe automatique reste de 4 s si le joueur ne fait rien.
- Balle au pied, une direction suffit pour avancer et franchir la ligne médiane. Un appui bref sur Tir déclenche une frappe vers la cage adverse. L’appui maintenu conserve la passe spéciale Flèche. Après une perte, une passe ou un tir, le gardien revient en courant, exposé aux contacts. Il reprend sa position de garde à moins de 45 cm de son point de repli, 92 cm devant le centre du but.
- En individuel, le joueur 0 reste contrôlé. Son gardien relance seul après 850 ms en jeu courant. Un appel du joueur 0 peut accélérer cette relance. Une sortie de but suit le délai des remises automatiques.
- Un penalty suspend les rôles courants. Le point se trouve à 7 m de la ligne, soit X = ±14 m avec gardiens permanents ou ±11 m sur le petit terrain. La vitesse va de 12 à 28 m/s en placé, de 15 à 31 m/s en puissant et de 9 à 11 m/s en piqué. Le gardien adverse choisit son départ entre 0,15 s avant et 0,10 s après la frappe. À la reprise, chacun retrouve son rôle habituel.

## Sorties, fautes et tirs spéciaux

Les règles suivantes sont des choix de jeu à faire essayer aux équipes de quartier. Elles remplacent les rebonds automatiques sur les lignes du premier essai. Le chrono de match est suspendu pendant les préparations, les penalties et les célébrations.

| Situation | Décision et commande |
| --- | --- |
| Ballon entièrement sorti par le côté | Touche à l’équipe opposée à celle du dernier contact, à la hauteur de la sortie. Choisir un partenaire et presser la passe pour un lancer à deux mains. Le tir donne un lancer plus tendu. |
| Ballon entièrement sorti au fond hors cage | Sortie de but si l’attaque l’a touché en dernier. Corner côté sortie si le dernier contact vient de la défense. La passe remet au pied vers le partenaire visé, le tir envoie un centre plus levé et rapide. |
| Aucune commande de remise | Choix automatique après 4 s pour une remise humaine. L’IA choisit en 1,2 à 1,65 s. Une touche ajoute ensuite 0,48 s de préparation au lancer. La mise en place est immédiate. Deux partenaires de champ se proposent sur un corner ou une touche. Les gardiens restent en place. |
| Tacle grave dans la surface | L’arbitre peut accorder un penalty dans les quatre modes sur un choc violent de dos ou de côté quand le ballon reste hors de portée. Le simple pressing et les tacles tardifs sans impact grave sont tolérés. |
| Penalty sur faute | Le joueur victime tire depuis 7 m. La visée couvre le cadre en deux dimensions. La puissance se dose au maintien. Le gardien choisi pour le duel prend place sur la ligne. |
| Séance de tirs au but | Après un nul au chrono, tirage du premier camp, jusqu’à trois tirs chacun puis mort subite par paires. |
| Spéciale | Maintenir Tir jusqu’au seuil du geste. Les commandes sont suspendues pendant les penalties et les séances. |

## Gestes de l’affiche de départ

Les noms et textes d’aide figurent dans [src/signatures.ts](../src/signatures.ts), les trajectoires dans [src/match.ts](../src/match.ts) et la détection du maintien dans [src/charge.ts](../src/charge.ts).

| Joueur | Geste | Quand l’utiliser |
| --- | --- | --- |
| 0 · LN | Tonnerre | Tirer à 24,8 m/s avec un effet latéral modéré pour surprendre le gardien. |
| 1 · Aïcha | Banane | Contourner un joueur avec une courbe plus ample. La balle part moins vite, à 20,1 m/s. |
| 2 · Yvan | Flèche | Viser un partenaire qui prend de la vitesse. Le ballon file devant lui à faible hauteur, entre 13,2 et 26 m/s selon la distance. |
| 3 · Loïc | Canon | Profiter d’un axe dégagé avec un tir direct à 29,5 m/s et une faible élévation. |
| 4 · Mélissa | Feuille morte | Tirer à 18,7 m/s au-dessus d’un obstacle. Une accélération descendante supplémentaire de 26 m/s² à partir de 48 % du vol estimé fait retomber le ballon. |
| 5 · Brice | Cloche | Sauter le premier rideau adverse avec une passe en hauteur vers la course du partenaire. Le vol prévu dure entre 1,50 et 2,05 s. |
| 6 · Nono | Relance fusée | Passe rase depuis sa surface. Plus haut, frappe rasante à 27,8 m/s. |
| 7 · Grâce | Six mètres | Dégagement avec rebond long depuis sa surface. Plus haut, courbe inversée à 23,6 m/s. |

Yvan et Brice conservent leur geste de passe dans les deux modes sans gardien. Chaque équipe dispose d’une recharge indépendante de 12 s de jeu effectif. Un appui bref conserve le tir ou le dégagement simple. Une passe annule la charge et la perte de possession l’interrompt. Le tir ordinaire reste disponible pendant la recharge.

Les Rouges envisagent une spéciale après quatre secondes de jeu, au moment où ils ont déjà décidé de tirer ou de relancer. La probabilité de la choisir est de 12 %, 25 % ou 39 % par occasion admissible selon le niveau. La réussite dépend du trajet et de l’opposition. Les partenaires verts autonomes laissent la recharge au joueur humain.

## Relances et continuité de jeu

Lors d’une prise, le ballon accompagne le geste vers les mains puis redescend au pied. Deux partenaires s’écartent sur les côtés et le troisième, Nono ou Grâce, avance dans l’axe. Pour viser Nono sur six mètres, pousser vers l’avant. Le premier défenseur se place du côté court pour laisser un couloir central jouable. Une interception reste possible si un adversaire se replace à temps. Le moteur mémorise la direction de la commande si elle arrive entre deux pas physiques. Le joueur qui reçoit le contrôle rejoint la trajectoire en courant.

En grand but, le centre du ballon peut passer au-dessus des mains du gardien et sous la barre. Une frappe ordinaire prend davantage de hauteur avec la distance, jusqu’à une vitesse verticale initiale de 6,35 m/s. Dans l’axe, la portée en hauteur du gardien s’arrête à 1,83 m. En bout de plongeon, elle descend à 1,52 m, pour une portée latérale de 1,08 m du côté engagé. Les petites cages gardent leurs trajectoires plus basses.

Le premier contrôle amortit l’écart entre la balle et le pied sur plusieurs pas. Les partenaires laissent passer le ballon destiné à un autre joueur. Les adversaires peuvent intercepter s’ils se placent sur la trajectoire. Un ballon rapide ou qui arrive dans leur dos limite leur portée passive. Un adversaire placé directement dans le couloir peut notamment couper Flèche. À la sortie du terrain, le moteur réorganise les joueurs pour la remise arrêtée. Après un corner, le tireur revient sur le terrain pendant les 280 ms qui suivent le centre.

## Déroulement d’une touche

La sortie place le lanceur 27 cm derrière la ligne, tourné vers l’intérieur du terrain. Le chrono s’arrête. La direction donnée au moment de la passe ou du tir détermine le partenaire recherché. En l’absence de commande, le moteur décide à la fin du compte à rebours.

Dès cette validation, le destinataire et la puissance restent fixés pendant les 480 ms de l’élan à deux mains. Changer de direction, demander un autre geste ou changer de joueur ne peut plus modifier ce lancer. Le ballon simulé reste immobile pendant que le rendu le place dans les mains du joueur. Au lâcher, le centre du ballon se trouve à 1,94 m de haut et 12 cm à l’intérieur du terrain, devant le lanceur. Le chrono repart et le ballon suit sa trajectoire balistique. Le lanceur accompagne son geste en revenant sur le terrain en 340 ms.

## Référence avant extension de l’arbitrage en 0.5.2

Mesure initiale prise avec 24 graines de 1000 à 1023 dans `tests/fixtures/biyem-052.json`. Le contrôle à 120 Hz précède la séparation des corps. Le rayon de jeu vaut 1,13 m et la tolérance historique du premier contact vaut 18 ms. La fonction `seriousFoul` reste le seuil des pénalties immédiats.

Ces critères sont des choix de jeu à ajuster après des essais humains. La décision utilise les mêmes mesures pour chaque camp et chaque niveau de difficulté. [src/match.ts](../src/match.ts) repère le premier contact et [src/foul.ts](../src/foul.ts) calcule la gravité avant que le moteur écarte les joueurs.

1. Le défenseur doit commencer un tacle à plus de 83 cm du porteur. Pendant les 220 ms de l’action, seul le premier contact avec ce porteur est jugé. Un changement de possession ou un départ du ballon annule la tentative. Un joueur déjà au contact ne peut pas provoquer plusieurs décisions.
2. Le porteur et le milieu du choc doivent être dans la surface défendue par le tacleur, dans les cinq derniers mètres et à 4,50 m au plus de l’axe central. Cette zone de 5 m × 9 m est distincte du point de penalty. Le tacle doit avoir lieu du côté défendu par son auteur. Le moteur laisse jouer ailleurs.
3. Le calcul reconstruit l’instant d’impact sur le dernier pas de 1/120 s à partir des vitesses relatives. La vitesse du défenseur dirigée vers le porteur doit atteindre au moins 4,15 m/s et 76 % de sa vitesse totale. Les deux corps doivent se rapprocher à au moins 2,90 m/s. Un attaquant qui fonce sur un défenseur arrêté ne suffit donc pas.
4. L’arbitre recherche un choc dans le dos à partir de 4,95 m/s ou un choc latéral ou arrière à partir de 6,20 m/s. Ce second cas exige au moins 5,85 m/s de rapprochement et une vitesse projetée du défenseur d’au moins 5,42 m/s.
5. Le ballon bénéficie au défenseur s’il est à portée du pied avant le choc, dans les 18 ms qui suivent ou à moins de 4,5 cm au-delà de la portée de 1,13 m à l’impact. En cas de contact presque simultané, le jeu continue.

Sur penalty en match, un but peut suffire à conclure la rencontre. Après un arrêt, un montant ou un tir hors cadre, la défense remet au pied si la partie continue.

Dans les anciennes relectures uniquement, les joueurs de champ passaient tous avant le gardien. La rotation actuelle dépend du sang-froid et du choix du joueur.

## Pourquoi ces choix

- Une simulation TypeScript sans accès au DOM permet de rejouer les scénarios de match en ligne de commande et d’itérer sur l’IA indépendamment de la scène 3D.
- Un pas fixe de 1/120 s réduit le risque qu’un tir passe à travers un joueur entre deux images. Le temps reçu par appel est limité à 250 ms pour éviter qu’une reprise de veille décide d’un match.
- Le départ est vif et l’accélération diminue avec la vitesse. Le freinage est plus fort en sprint. Le regard suit la nouvelle direction avant la fin du freinage lors d’un demi-tour. Un choc absorbe le rapprochement des deux corps et préserve la vitesse qui longe le contact.
- Les touches dépendent de la distance parcourue. Le ballon passe d’un pied à l’autre et s’éloigne davantage en course droite. Un virage le rapproche du corps. À la prise de balle, le joueur contrôlé amortit son élan et pousse le premier appui dans la direction demandée. Le moteur garde la direction de la passe au moment de la pression, même si le stick revient au centre avant la prochaine mise à jour physique.
- Après une passe ou un tir, la balle suit sa propre trajectoire avec gravité, amortissement et rebond. En profondeur et en cloche, le partenaire rejoint le point de rencontre jusqu’au passage du ballon. Il peut toujours se faire devancer par un adversaire.
- La reprise de balle protège brièvement le porteur pendant 350 ms. Le joueur dépossédé récupère ses appuis pendant 520 ms. Ces deux délais évitent que la balle passe de l’un à l’autre à chaque image.
- Un tacle engage le défenseur 220 ms et demande 1,06 s de récupération avant une autre tentative. Une frappe puissante peut ressortir du contre au lieu de finir automatiquement contrôlée.
- Les fautes peuvent donner lieu à un avantage, à des cartons, à un coup franc ou à un penalty. Le hors-jeu reste désactivé.

## Intelligence artificielle

Le tableau `SKILLS` de [src/match.ts](../src/match.ts) contient les réglages. L’attaquant évalue l’espace entre lui, la cage et ses partenaires, avec une anticipation des déplacements adverses. Sous pression, il peut déborder ou faire une passe. Les autres joueurs se répartissent entre appel en largeur, relais en retrait, pressing, couverture de l’axe et fermeture de la passe dangereuse. Les coéquipiers humains pilotés par le jeu utilisent le profil 1 à tous les niveaux pour isoler l’effet de la difficulté adverse.

| Profil adverse | Décision moyenne visée | Course cible | Délai avant décision offensive | Portée de tir | Dispersion de base | Probabilité de tacle au contact |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0 | 255 ms | 3,60 m/s | 730 ms | 5,2 m | 3,40 m | 34 % |
| 1 | 155 ms | 4,50 m/s | 430 ms | 7,3 m | 2,13 m | 67 % |
| 2 | 85 ms | 5,45 m/s | 260 ms | 8,5 m | 1,25 m | 92 % |

Quand un joueur de champ porte la balle, son partenaire de champ le plus avancé cherche la profondeur. L’autre se place en retrait sur le côté opposé. Chacun compare cinq positions en fonction de la ligne de passe, de la distance aux adversaires et du trajet à effectuer. Ce choix vaut pour les deux camps. Sur perte de balle, le joueur le plus proche déclenche le pressing, un deuxième couvre l’axe et le troisième surveille la ligne de passe la plus dangereuse. La sélection de ces rôles exclut le gardien permanent.

Quand le gardien vert sort balle au pied, LN et Aïcha se répartissent la profondeur et le soutien. Nono reste dans le camp vert et peut couper une contre-attaque ou proposer un relais. En cas de perte, si le gardien se trouve à plus de 4,50 m du centre de son but, les Rouges cherchent une frappe lointaine. Ils vérifient que le couloir de tir est libre et respectent leur délai de décision. La distance maximale est de 16, 26 ou 35 m selon le profil. Le tir part à 22,5 m/s et sa précision décroît avec la distance. Le ballon peut encore être contré ou manquer le cadre.

Le niveau Débutant ralentit le premier pressing à 52 % de la vitesse cible pendant les 1,6 s qui suivent l’engagement adverse. En entrant à moins de 2,5 m du ballon, le défenseur observe le porteur pendant au moins 420 ms avant d’intervenir. Une balle poussée directement dans ses pieds reste récupérable. Le tacle attend aussi au moins 720 ms après la prise de balle du porteur.

La fréquence de décision varie légèrement d’un joueur à l’autre. La dispersion est ajustée à la distance du but. Le pourcentage de tacle concerne une décision à portée hors récupération. Ce n’est pas un pourcentage de réussite.

## Contrat avec le rendu

- Construire `new Match()` ou `new Match({ difficulty: 1, control: 'team', rule: 'timed' })`. Lire les dimensions du match sur `m.pitch`, dont `halfLength`, `halfWidth`, `goalHalfWidth`, `crossbar`, `radius`, `spot`, `boxDepth` et `boxHalfWidth`. Les références `PITCH` et `SMALL_PITCH` donnent les dimensions de La Santé et de Petit Goal. Mini Goal reprend le petit terrain avec une ouverture distincte. La propriété facultative `seed` permet d’imposer une graine aléatoire.
- Utiliser `players[id].team` ou la fonction exportée `side(id)` pour un indice valide. Les identifiants 6 et 7 complètent les effectifs sans renuméroter les personnages existants. Tester la valeur −1 avant de lire une équipe. Les tableaux de joueurs, de vitesses et de cibles de tacle suivent la taille de l’effectif.
- Appeler `match.update(dt, input)` uniquement pendant le jeu et les célébrations. Le temps `dt` est en secondes. Les durées internes utilisent le même repère. Suspendre l’appel à la pause.
- `passPreview(dx, dz)` renvoie le coéquipier sélectionné pour les trois types de passe, y compris après une prise et sur sortie de but. La valeur −1 signifie qu’aucun joueur vert actif ne peut passer. `input.through` et `input.lob` sont des impulsions facultatives qui fonctionnent seules ou avec `input.pass`. En cas d’appui simultané la cloche est prioritaire. Chaque type émet `pass`. Sur une remise arrêtée ou sans ballon, ces deux commandes ont le comportement de la passe simple.
- Lire `players` et `ball` à chaque image. +X va à droite, +Z vers le bas de la vue de match. La composante Y de la balle est la hauteur de son centre. Les directions normalisées `fx` et `fz` pilotent les rotations. Le minuteur `kick` vaut au maximum 0,32 s. Les objets gardent leurs références à la remise au centre.
- `m.awaitingKickoff` indique que l’équipe verte attend sa première action au centre. La phase reste `play`, ce qui permet à la scène et à l’ambiance sonore de continuer. La simulation suspend le chrono, les déplacements, le pressing et les recharges, sans accumuler de temps à rattraper. Elle démarre au pas physique de la première action utile. Une direction doit atteindre une amplitude de 0,20 sur les axes déjà filtrés. Une passe au sol, en profondeur ou en cloche et un tir validé démarrent aussi le jeu. Caméra, pause, changement de joueur, Sprint seul et bruit de stick restent sans effet. L’entraînement, les séquences de démonstration et les séances de tirs au but n’activent pas cette attente.
- Lire `active` pour le marqueur du personnage contrôlé. `owner` et `receiver` indiquent respectivement qui tient la balle et qui attend la passe. La valeur -1 représente l’absence de porteur ou de destinataire. `scorer` désigne la dernière équipe ayant marqué.
- Consommer toutes les valeurs de `events` après chaque mise à jour. `pass`, `kick`, `tackle`, `save`, `post`, `goal`, `end`, `out`, `penalty`, `miss` et `boost` sont des impulsions pour le son et l’interface. Le signal `boost` accompagne les gestes spéciaux. Un tir ajoute `kick` et une passe ajoute `pass`. Le tableau est vidé au début de l’appel suivant.
- `restartKind` est nul en jeu libre et vaut `throw`, `corner`, `goalKick` ou `penalty` pendant la préparation. `restartPlayer`, `restartTeam` et `restartTime` donnent le joueur, le camp et les secondes avant la décision automatique.
- Pendant l’élan, `restartKind` reste à `throw`, `restartTime` vaut zéro et `throwWindup` indique la progression de 0 vers 1 en 0,48 s. Au lâcher, `throwWindup` revient à zéro, l’événement `pass` est envoyé et `receiver` prend la valeur du destinataire. `thrower` et `throwTime` indiquent le lanceur et le temps restant sur les 340 ms du geste final.
- Le raccourci local de développement `startThrowForTesting()` simule une sortie adverse à mi-terrain sur la ligne proche (+Z). Utiliser `startThrowForTesting(-1)` pour la ligne opposée. La méthode est réservée à la règle `three` en jeu libre. Elle refuse d’interrompre une remise, un penalty, un geste de lancer ou une célébration.
- `hasKeepers` indique si la règle inclut des gardiens permanents. `isKeeper(id)` identifie les joueurs 2 et 5 dans ce rôle en jeu courant. Il renvoie faux pendant le duel sur penalty et la séance de tirs au but.
- `keeperRoaming(id)` couvre la sortie en conduite et le retour en course. Le rôle `isKeeper(id)` reste vrai pendant ce temps. `keeperRelease` et `catchPose` valent alors zéro. Pour animer les appuis du porteur, `dribblePhase` exprime la phase du cycle de conduite en radians.
- `keeperDive(id)` donne l’extension du gardien entre −1 et 1, orientée sur l’axe Z du terrain. Une valeur nulle correspond au repos. L’événement `save` signale aussi bien un ballon capté qu’une parade. Le premier donne un porteur, le second laisse `owner` à −1.
- `catchPose` vaut 1 pendant la prise puis revient à 0 entre 2,74 et 3 s pour le joueur ou entre 480 et 740 ms pour l’IA. La relance peut interrompre la pose. Une passe en retrait reste au pied.
- `keeperRelease` indique les secondes restantes avant la pose automatique au pied du gardien humain en jeu courant, ou zéro sinon. Sur sortie de but, lire `restartTime`. Un dégagement vers un coéquipier émet `pass`.
- `keeper` identifie le gardien du penalty, ou -1 en son absence. `penaltyAim` est le point visé sur l’axe Z en mètres. La commande horizontale est inversée dans les coordonnées du terrain quand le tireur change de côté pour conserver la même gauche et la même droite à l’écran. La cible complète et les données du plongeon sont dans `m.spot`.
- `penaltyActive` couvre la préparation, le vol et le retour visuel après un échec. `missTime` vaut initialement 3,15 s pour un arrêt et 1,85 s pour une tentative manquée. `series.intro` pilote séparément la présentation.
- `shootout` reste vrai jusqu’à l’écran de résultat inclus. `penaltyShots` compte les tentatives de la séance dès la frappe et `penaltyScore` les réussites. Les buts hors séance alimentent uniquement `score`.
- Le raccourci `?penos=1` appelle `startShootoutForTesting()` qui avance un match chronométré à égalité jusqu’à 180 s et applique la même décision de fin que le jeu courant. Il refuse une rencontre hors chrono, un score inégal, une célébration, un penalty ou un lancer déjà en cours, une séance commencée ou une partie terminée.
- `goalPlayer` donne le dernier joueur à avoir touché le ballon lors du but. `goalHalfWidth` et `crossbar` adaptent le rendu au mode. `boosted` reste vrai pendant le vol de la spéciale jusqu’au premier contact. `boostPlayer` donne l’auteur de la dernière spéciale, ou −1 avant la première. `canBoost` indique si le porteur actif peut charger. `boostCooldown` compte les secondes restantes pour les Verts, indépendamment des Rouges.
- `phase` prend les valeurs `play`, `goal` ou `end`. `time` mesure le temps de jeu écoulé hors célébrations. Pour une revanche, créer un nouveau match.

## Préparer un exercice

Utiliser une instance dédiée de `Match` avec la règle `timed` et le contrôle `team`. Appeler `m.placeForTraining(id, x, z, held = false)` avec un indice vert de 0, 1, 2 ou 6 et une position en mètres. La méthode vérifie l’indice et les coordonnées. Elle renvoie faux sans modification sur une demande invalide. En cas de succès, elle replace tous les joueurs, remet les scores, la charge et les compteurs à zéro, puis donne le contrôle et le ballon au joueur choisi. Yvan commence balle au pied, y compris dans la surface. Pour travailler une prise à la main, le placer dans sa surface et fournir true en quatrième argument.

Le drapeau `m.training` passe à vrai. L’horloge publique reste à zéro et la limite de trois minutes est suspendue. Les réactions de l’IA, gestes, recharges et trajectoires continuent à leur rythme réel. Régler `m.trainingSpeed[id]` entre 0 et 1 pour chaque joueur. À 0, le joueur reste immobile en jeu courant et peut faire obstacle sans prendre la balle au porteur. À 0,5, sa vitesse cible est divisée par deux. À 1, il joue normalement. Le réglage survit aux réinitialisations d’exercice. Positionner les autres joueurs après `placeForTraining`. Les remises arrêtées et les engagements continuent de réorganiser les formations.

## Vérifications historiques et suite

[tests/match.test.mjs](../tests/match.test.mjs) contient 47 scénarios automatisés de base. Lancer `npm test` depuis la racine. Les tests incluent un même scénario calculé sous 30, 60 et 144 images par seconde, un tir dans une cage dégagée, le freinage, le demi-tour, le contrôle orienté, les contacts, les démarquages, les trois types de passe et leurs interceptions, les frappes chargées, les trois tailles de cage, les tacles, les remises, l’élan des touches sur les deux lignes, les penalties, les changements de gardien, la mort subite, le chrono et des matchs terminés par chacun des trois adversaires.

Un scénario laisse les Verts au centre pendant 181 secondes sans action, puis ajoute 5 secondes de bruit de stick et de commandes annexes. Les 24 combinaisons des règles, contrôles et difficultés gardent les mêmes joueurs, le ballon au centre et le chrono à zéro. Les premières actions sont aussi vérifiées à 30, 60 et 144 images par seconde, avec remise au centre protégée après un but rouge et engagement automatique après un but vert.

Les tests de sortie et de but ont conservé leur distance à la ligne sur le nouveau terrain. Les scénarios de faute vérifient les nouvelles limites de la surface indépendamment des sept mètres de tir. Dans les tests avec `classicPenalties`, la graine 0 de séance départage les équipes en trois paires dans les cages de 5,80 m. La graine 59 conserve le scénario à cinq paires et la graine 404 vérifie le nul au plafond de dix. Le test des cages compare notamment une frappe cadrée en Petit Goal qui touche la barre en Mini Goal.

[tests/signatures.test.mjs](../tests/signatures.test.mjs) vérifie les vitesses, courbes, trajectoires, réceptions et recharges des huit personnages. [tests/charge.test.mjs](../tests/charge.test.mjs) vérifie le maintien à 30, 60 et 144 Hz, l’annulation et les commandes du gardien. La série des sorties de but combine les trois difficultés, deux côtés de sortie, trois directions de passe, cinq commandes et douze graines. Dans les 1 080 cas, le joueur signalé a reçu la balle en courant. Un cas séparé place un défenseur sur la trajectoire et vérifie son interception.

[tests/teams.test.mjs](../tests/teams.test.mjs) vérifie les effectifs par règle, les trois cibles depuis le centre et les huit directions d’Yvan après une passe en retrait à 30, 60 et 144 Hz. Les nouveaux joueurs ont chacun droit au penalty après une faute grave. Le test de séance suit les vingt tentatives jusqu’au plafond de dix paires. Les scénarios de touche, corner et six mètres vérifient les placements et les réceptions.

[tests/keepers.test.mjs](../tests/keepers.test.mjs) ajoute 34 scénarios de placement, de réaction, de plongeon, de remise en jeu et de sortie. Les cas de sortie vérifient la conduite immédiate, le recul volontaire, la pose manuelle ou automatique, la traversée du milieu balle au pied, le choix entre tir et Flèche, le retour sans saut de position, la perte de balle et le tir de loin en réponse. Un tir axial passe au-dessus du gardien et sous la barre. Le banc de tir isole le gardien des défenseurs de champ. Il envoie 51 frappes depuis l’axe à chacune des distances de 4, 6, 8 et 10 m. Les cibles vont de −2,50 à +2,50 m par pas de 10 cm. Chaque trajectoire ordinaire est rejouée avec deux graines pour vérifier que la réaction et l’issue restent identiques. La série rapide compare la vitesse de frappe sur des trajectoires droites, sans reproduire la courbure de la frappe spéciale. Un scénario distinct envoie de vraies commandes de tir avec et sans boost depuis la même position pour vérifier les arrêts dans l’axe et les buts dans les angles.

| Profil du gardien adverse | Réaction | Vitesse maximale de replacement | Arrêts à 16,5 m/s | Arrêts à 24,8 m/s |
| --- | ---: | ---: | ---: | ---: |
| 0 | 330 ms | 2,45 m/s | 92 / 204 (45,1 %) | 56 / 204 (27,5 %) |
| 1 | 270 ms | 3,45 m/s | 112 / 204 (54,9 %) | 70 / 204 (34,3 %) |
| 2 | 215 ms | 4,3 m/s | 138 / 204 (67,6 %) | 84 / 204 (41,2 %) |

Ces taux résultent du placement, du délai de réaction et du contact avec la trajectoire en jeu courant. Le gardien des Verts utilise toujours le profil 1. La séance de tirs au but conserve sa logique distincte de choix du côté. Les taux du banc de tir ne prédisent pas les résultats d’un match avec des adversaires en mouvement.

Lancer `PETIT_GOAL_SOAK=1 npm test` pour ajouter 180 matchs au chrono. À chaque engagement vert, le scénario pousse vers le but durant une image à 60 Hz, puis demande une passe à Yvan 0,8 s après chaque prise en main en mode équipe. Les sorties de but sans intervention restent automatiques. Sur Node.js 22.22.2, le 18 décembre 2026, les 180 simulations se sont terminées avec des coordonnées finies et un indice de contrôle valide. Chaque ligne cumule 30 rencontres de La Santé, graines 0 à 29. Une relance réussie désigne une passe du gardien vert contrôlée d’abord par le destinataire prévu.

| Contrôle | Profil adverse | Buts verts | Buts rouges | Relances vertes réussies |
| --- | ---: | ---: | ---: | ---: |
| Équipe | 0 | 0 | 282 | 130 / 130 |
| Équipe | 1 | 0 | 521 | 159 / 168 |
| Équipe | 2 | 0 | 465 | 67 / 68 |
| Individuel | 0 | 19 | 115 | 95 / 101 |
| Individuel | 1 | 24 | 321 | 68 / 73 |
| Individuel | 2 | 20 | 311 | 31 / 31 |

Ce test de stabilité ne mesure ni l’équilibre face à des humains ni les performances graphiques. Le contrôle équipe bascule sur le porteur, qui reste alors immobile dans ce scénario. En individuel, les trois coéquipiers verts jouent de façon autonome.

En Petit Goal, sur les mêmes 30 graines, une mesure du temps avant la première récupération après une poussée de 1/120 s à l’engagement donne en moyenne 2,60 s, 1,30 s et 1,07 s du premier au troisième niveau. En plaçant le défenseur de face à 98 cm du ballon après 2,1 s de jeu, les moyennes passent à 0,65 s, 0,05 s et 0,01 s. Le test de duel artificiel fixe la position des trois adversaires pendant les 2,1 premières secondes et réactive immédiatement le premier défenseur. L’équilibre réel reste à vérifier.

Pour la prochaine séance, faire jouer des débutants et des habitués sur chaque profil. Relever les délais avant première passe et premier tir, les changements de joueur involontaires, les buts encaissés sans possibilité de réaction et la fréquence des revanches. Ajuster ensuite la précision, le délai de décision et le pressing séparément. Comparer les trajectoires au ralenti avec les contacts des modèles Blender avant de modifier la physique.
