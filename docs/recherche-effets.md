# Recherche pour les effets spéciaux (prompt 7)

18 décembre 2026 · [Audit et direction](effets.md) · [Décisions](decisions.md#effets-spéciaux-prompt-7)

Trois agents de recherche ont travaillé en parallèle avant toute retouche : (A) jeux de foot arcade et jeux stylisés, (B) techniques temps réel et performances web, (C) ressenti, lisibilité, son et confort. Chacun a lu ses sources lui-même et note, pour chacune, ce qu'elle apporte, ce qui est gardé pour Petit Goal et ce qui est écarté. **Aucun agent n'a pu regarder de vidéo** : les conférences et les extraits de jeu sont connus par transcriptions, comptes rendus et analyses écrites ; chaque partie se termine par sa liste « Non vérifié ». Les chiffres marqués « proposition » sont des valeurs de départ réglées ensuite sur les clips, pas des faits sourcés. Aucune image, forme, son ou ligne de code tiers n'entre dans le jeu : on ne garde que des principes.

## Ce que la refonte retient

| Sujet | Gardé | Écarté, et pourquoi |
|---|---|---|
| Structure d'un effet | Trois temps partout (élan, sommet dans le premier quart, retombée courte et plus terne). Une spéciale en trois pièces : départ, vol, arrivée, plus la préparation sur le joueur. | Cinématique par geste (Battle League, Captain Tsubasa) : elle coupe le match, lasse vite et retire la main. La mise en scène qui arrête le jeu est réservée au but. |
| Hiérarchie | Paliers fermés : ordinaire, appuyé, petit combo, spéciale, combo d'équipe, but. Chaque palier a un marqueur interdit aux paliers inférieurs. Pas de sillage sous le palier « appuyé ». | Monter l'intensité de tout : si tout brille, rien ne ressort. |
| Style | Formes nettes, contour d'encre, deux valeurs plus un rehaut, une dizaine de formes par effet, cadence dessinée (12 ou 24 poses par seconde) pour fumées et éclats. | Halo flou, fumée réaliste, nuage de particules, bloom plein écran (une passe plein écran de plus, trop chère sur téléphone). |
| Lisibilité | Rien ne couvre le ballon, le porteur, le receveur ni le gardien pendant le jeu ; un effet gênant est d'abord raccourci de moitié ; contrôle en niveaux de gris ; chaque spéciale doublée par une forme de sillage, une marque et un rythme. | Distinguer par la seule couleur (8 % des hommes voient mal le rouge ou le vert). Rouge saturé en éclair. |
| Arrêt sur image | Gradué et rare : 2, 3 et 5 images à 60 Hz, un par seconde au plus, au rendu seulement. | Les 7 à 16 images des jeux de combat : trop long pour huit joueurs et une simulation qui ne s'arrête pas. Mettre la simulation en pause : interdit (Wi-Fi). |
| Caméra | Secousse par « trauma » au carré et bruit continu, translation avant roulis, courte, réduite en vue de dessus. Un seul module, des intensités nommées. | Secousse à chaque frappe ; roulis en vue de dessus. |
| Confort | Deux éclairs par seconde au plus (la norme en tolère trois), aucun éclair plein écran en jeu, option « Réduire les effets » qui coupe secousses, éclairs, arrêts sur image, ralentis et resserrements. | Curseur d'intensité 0–100 % : une option de plus à régler pour peu de gain ; un interrupteur suffit ici. |
| Son | Son daté au même instant que l'image, jamais en avance ; transitoire, corps, queue courte ; légère variation de hauteur ; sous le public et la musique ; pas de pic. Synthèse Web Audio seulement. | Banques de sons : inutiles ici, et une licence de plus à suivre. Nouvelle génération ElevenLabs : crédits épuisés. |
| Technique | Un lot dynamique maison : tampon de sommets réécrit chaque image, deux appels de dessin (encré, additif), test de profondeur, réserve fixe de particules, rubans en file, atlas peint au chargement sur canvas (0 octet ajouté), qualité Auto avec hystérésis. | `ParticleSystemComponent` de PlayCanvas (pas de rafale pilotée par événement, un appel par émetteur) ; `CameraFrame` et bloom ; particules GPU sans état (inutile sous 700 particules). |
| Zéro allocation | Aucun objet, tableau ni fermeture créé en jeu ; état flottant dans des tableaux typés (un flottant de fermeture est alloué à chaque écriture par V8) ; pas de `Math.hypot` (non compilé en ligne). | Mesurer « zéro octet » au sens strict : tant qu'une fonction rare est interprétée, V8 alloue ses nombres temporaires. Le test juge le régime permanent et borne les instants d'émission. |

## Recherche A — Effets spéciaux des jeux de foot arcade et des jeux stylisés

Pour la refonte des effets visuels et sonores de Petit Goal. Recherche faite le 18 décembre 2026.

**Comment lire ce fichier.** Une entrée par source réellement ouverte. Tout est paraphrasé. Je n'ai regardé aucune vidéo : ce qui touche à l'apparence d'un tir, d'une explosion ou d'une cinématique vient de descriptions écrites (wikis de fans, critiques, manuels, transcriptions). Les pages ont été lues à travers un outil qui renvoie le contenu de la page sous forme de réponse à mes questions, pas le texte brut : les chiffres ci-dessous sont ceux que cet outil a rapportés, à recontrôler à la source avant de les graver dans le code. Rien n'est inventé ; quand une source ne dit rien, c'est écrit.

**Règle de fond.** Petit Goal ne reprend ni image, ni forme, ni son de ces jeux. On n'en tire que des principes. Les idées trop proches d'un original sont signalées par « Trop proche ».

---

### 1. Jeux de foot et de sport arcade

#### Hyper Strike — Super Mario Wiki (wiki de fans), page consultée en déc. 2026
https://www.mariowiki.com/Hyper_Strike

*Ce qu'elle apporte.* La page décrit la séquence complète du tir spécial de Mario Strikers: Battle League (2022). Il faut d'abord ramasser un orbe, puis charger un tir dans la moitié adverse : le jeu ralentit autour du tireur et une jauge en arc apparaît, avec une aiguille à arrêter deux fois dans une zone étroite. Vient ensuite une courte cinématique où l'image bascule dans un rendu cel-shading, avec trois arrêts sur le visage dont un gros plan sur les yeux, puis le jeu reprend et le tir se déroule sur le terrain. Chaque personnage a une trajectoire et un effet de terrain propres (spirale, arc, rebonds sur les murs, passage sous terre, tornade qui soulève les adversaires…). Un tir parfait est imparable ; sinon le défenseur doit marteler un bouton pour l'arrêter. Le but vaut deux points.

*Ce que je garde pour Petit Goal.*
- La charge se fait **dans le jeu, au ralenti**, pas en pause : l'adversaire peut encore tacler. L'anticipation est donc un vrai risque, pas un simple spectacle.
- Chaque spécial se reconnaît par la **forme de sa trajectoire** et par ce qu'il fait au terrain, pas par sa couleur. Pour 44 gestes, raisonner en familles de trajectoires (droite, courbe, lob, rebond, rasant, zigzag) puis en motifs de sillage.
- La qualité du geste (parfait / moyen / raté) change l'issue **et** se voit.

*Ce que j'écarte et pourquoi.*
- **Trop proche** : le triple arrêt sur le visage avec gros plan sur les yeux enflammés, et le basculement de style graphique. C'est la signature de ce jeu. Petit Goal est déjà en cel-shading : le contraste viendrait d'ailleurs (assombrir le terrain, épaissir le trait).
- Les trajectoires nommées (arc en forme de banane, cœur, œuf géant…) sont des idées de personnages Nintendo : ne pas les reprendre telles quelles.
- La cinématique non interactive : voir les deux critiques ci-dessous.

#### Mega Strike — Super Mario Wiki, page consultée en déc. 2026
https://www.mariowiki.com/Mega_Strike

*Ce qu'elle apporte.* Dans Mario Strikers Charged (Wii, 2007), le capitaine charge jusqu'à l'apparition d'une jauge ; un premier arrêt fixe le nombre de ballons (3 à 6), un second la vitesse. Le capitaine s'élève puis frappe, et le joueur adverse passe en vue du gardien pour arrêter les ballons un par un. Si le tir marque, une courte célébration suit.

*Ce que je garde.* L'idée qu'un tir spécial donne **quelque chose à faire au défenseur** : la retombée (arrêt, parade, poteau) est un moment de jeu avec son propre signal, pas seulement la fin d'une animation.

*Ce que j'écarte.* Le changement de point de vue et les ballons multiples : trop lourd pour du 3 contre 3 en vue de dessus sur téléphone. Note : cette page et la page du jeu ne décrivent pas le sens de balayage de la jauge de la même façon ; détail non tranché.

#### Mario Strikers Charged — Super Mario Wiki, page consultée en déc. 2026 (lue en partie : 100 000 premiers caractères)
https://www.mariowiki.com/Mario_Strikers_Charged

*Ce qu'elle apporte.* Le ballon lui-même porte l'état de charge : il passe par cinq couleurs, de la plus faible à la plus forte, à mesure que l'équipe enchaîne les passes ; une interception le fait redescendre, une feinte le conserve. Charger un tir compte comme une passe. Chaque capitaine a aussi un thème musical joué quand il marque.

*Ce que je garde.*
- **L'information de puissance vit sur le ballon**, là où tout le monde regarde déjà. Cinq paliers lisibles.
- Le combo d'équipe se construit par les passes et se perd à l'interception : l'effet monte et retombe avec le jeu.
- Une signature sonore courte par buteur.

*Ce que j'écarte.* **Trop proche** : la suite de couleurs elle-même. Et une échelle uniquement colorée est illisible pour un daltonien : dans Petit Goal, doubler chaque palier par une forme ou un rythme (nombre d'anneaux, épaisseur du contour, cadence de pulsation).

#### Mario Strikers: Battle League — Super Mario Wiki, page consultée en déc. 2026 (lue en partie)
https://www.mariowiki.com/Mario_Strikers:_Battle_League

*Ce qu'elle apporte.* Les passes libres, les tirs chargés et les tacles chargés ont chacun une petite jauge qui montre l'instant où le geste est le plus fort. Une esquive parfaitement minutée donne un léger gain de vitesse.

*Ce que je garde.* Le « parfait » est un palier à part entière, avec son propre retour. La partie lue ne décrit pas ce retour (éclair, son) : non vérifié.

*Ce que j'écarte.* Une jauge par geste à l'écran : trop d'interface pour un téléphone. Préférer un signal sur le joueur ou le ballon.

#### Review: Mario Strikers Battle League — Jordan Middler, Video Games Chronicle, 8 juin 2022
https://www.videogameschronicle.com/review/review-mario-strikers-battle-league-football/

*Ce qu'elle apporte.* Le critique trouve les tirs spéciaux très beaux mais reproche à leur animation d'être trop longue : selon lui elle devrait durer environ moitié moins, ou pouvoir être passée. Comme chaque personnage n'en a qu'une, elle devient vite du temps perdu et casse le rythme du match.

*Ce que je garde.* Une séquence qui interrompt le jeu doit être **courte, passable, et variée**. Une seule animation par geste vue cent fois lasse : prévoir des variations (angle, miroir, intensité) plutôt qu'une longue mise en scène unique.

*Ce que j'écarte.* Rien ; c'est un avertissement.

#### Mario Strikers: Battle League Review — Steve Watts, GameSpot, 8 juin 2022
https://www.gamespot.com/reviews/mario-strikers-battle-league-review/1900-6417891/

*Ce qu'elle apporte.* Confirme le mécanisme (orbe, jauge à balancier, tireur vulnérable aux tacles pendant l'élan, double point) et le passage à un rendu « croquis » pendant l'animation. Même reproche : répétitif, et pas d'option visible pour les couper.

*Ce que je garde.* Offrir un réglage « effets réduits / pas de mise en scène ».

*Ce que j'écarte.* Rien.

#### Captain Tsubasa: Rise of New Champions, description du système de jeu — Bandai Namco Europe, non datée dans ce que j'ai lu (jeu sorti fin août 2020)
https://en.bandainamcoent.eu/captain-tsubasa/news/captain-tsubasa-rise-of-new-champions-gameplay-description

*Ce qu'elle apporte.* Chaque joueur a une jauge d'énergie consommée par les sprints et les gestes spéciaux. Un tir spécial sort si la jauge de tir est remplie sans se faire tacler ; certains joueurs ont une jauge à deux étages qui donne un tir encore plus fort. Le gardien a sa propre jauge, que les tirs vident : le but arrive quand elle est à bout. Des défenseurs placés sur la trajectoire déclenchent automatiquement un contre. Une jauge d'équipe se remplit avec les dribbles et les interceptions.

*Ce que je garde.*
- Deux étages de charge = deux paliers visuels nets.
- Le contre automatique d'un défenseur sur la trajectoire : une retombée lisible de plus (but, arrêt, poteau, **contre**).
- La jauge d'équipe nourrie par les beaux gestes : bonne base pour les combos.

*Ce que j'écarte.* La jauge du gardien à user : la critique ci-dessous la juge déroutante. Aucune durée ni aucun détail visuel dans cette page.

#### Captain Tsubasa: Rise of New Champions Review — Chris Scullion, Nintendo Life, 3 septembre 2020
https://www.nintendolife.com/reviews/nintendo-switch/captain_tsubasa_rise_of_new_champions

*Ce qu'elle apporte.* Les animations des tirs démesurés sont le point fort du jeu. Mais le critique trouve très étrange qu'un super tir soit souvent arrêté quand même : il faut d'abord vider la barre du gardien, règle que le jeu explique mal. Il note aussi une caméra parfois erratique sur les passes.

*Ce que je garde.* **Le spectacle doit annoncer honnêtement le résultat.** Un effet de sommet suivi d'un arrêt banal donne un sentiment de tromperie. Si un spécial peut être arrêté, l'arrêt doit être aussi spectaculaire que le tir.

*Ce que j'écarte.* Rien.

#### Captain Tsubasa: Rise of New Champions Review — Toby Arguello, Screen Rant, 27 août 2020
https://screenrant.com/captain-tsubasa-rise-new-champions-game-review/

*Ce qu'elle apporte.* Chaque geste spécial a sa propre cinématique. Au mieux le match ressemble à un anime interactif ; au pire les pauses constantes deviennent pénibles, surtout quand on rejoue un match perdu.

*Ce que je garde.* La cinématique par geste ne tient pas la répétition. Dans un jeu de navigateur aux parties courtes, le spécial reste dans le flux.

*Ce que j'écarte.* Le modèle « un geste = une coupure ».

#### Inazuma Eleven 3: Bomb Blast, manuel électronique 3DS — Nintendo of Europe / Level-5, date non indiquée
https://www.nintendo.com/eu/media/downloads/games_8/emanuals/nintendo_3ds_2/inazuma_eleven_3_bomb_blast/ElectronicManual_Nintendo3DS_InazumaEleven3_BombBlast_EN.pdf

*Ce qu'elle apporte.* Dans les épisodes DS/3DS, un duel s'ouvre automatiquement quand le porteur touche un adversaire : on choisit une commande, dont une technique spéciale qui coûte des points. Au tir, on choisit la direction, le type et la force, puis éventuellement une technique. Un coéquipier placé sur la trajectoire peut **prolonger** le tir (chaîne), un adversaire peut le **bloquer** ou seulement l'affaiblir. Quatre éléments se battent en cycle ; les joueurs avantagés apparaissent plus lumineux.

*Ce que je garde.*
- La **chaîne de tir** : un coéquipier sur la trajectoire relance et grossit le tir. Excellent modèle pour un combo d'équipe lisible en vue de dessus (le sillage change à chaque relais).
- Le blocage partiel : un tir peut arriver affaibli, donc avec un sillage visiblement amoindri.

*Ce que j'écarte.* Le duel au menu, qui arrête le jeu. Le manuel ne dit ni si le temps s'arrête pendant les animations, ni si elles sont passables : non vérifié. L'avantage montré seulement par la luminosité : trop discret.

#### How Special Moves Work In Inazuma Eleven: Victory Road — Asad Khan, Operation Sports (repris par inkl), date non indiquée (jeu sorti en novembre 2025)
https://www.inkl.com/news/how-special-moves-work-in-inazuma-eleven-victory-road

*Ce qu'elle apporte.* Dans l'épisode récent, une jauge de tension d'équipe paie les techniques ; elle monte avec les passes réussies, les duels gagnés et les bons gestes défensifs. Chaque joueur a en plus une jauge personnelle : pleine, elle débloque la version la plus forte de sa technique, accompagnée d'une animation plus spectaculaire.

*Ce que je garde.* **Deux versions d'un même geste** : la version courante, sobre, et la version « pleine jauge », plus riche. La mise en scène forte est une récompense rare, pas le régime normal.

*Ce que j'écarte.* L'article ne décrit ni le ralenti, ni ce qui interrompt le jeu.

#### Inazuma Eleven: Victory Road Review — Dom Leighton, TheSixthAxis, 7 janvier 2026
https://www.thesixthaxis.com/2026/01/07/inazuma-eleven-victory-road-review/

*Ce qu'elle apporte.* Le critique décrit les matchs comme une suite de petites rencontres de jeu de rôle enchaînées, au rythme haché, plutôt que comme du football continu. Les techniques rivalisent d'invraisemblance, et c'est cette variété qui tient l'intérêt.

*Ce que je garde.* La variété des gestes est une valeur en soi. Mais le rythme haché est le prix d'un spécial qui coupe le jeu.

*Ce que j'écarte.* Le modèle « rencontre » pour un jeu d'arcade en temps réel.

#### Goal Explosion — Rocket League Wiki (Fandom), page consultée en déc. 2026
https://rocketleague.fandom.com/wiki/Goal_Explosion

*Ce qu'elle apporte.* L'explosion de but est un objet cosmétique introduit en juillet 2017 : celle du buteur se joue quand il marque. D'après la page, la plupart soufflent les voitures alentour ; deux exceptions sont citées, l'une qui les aspire, l'autre qui détruit celles proches du but.

*Ce que je garde.*
- Le but a une **conséquence physique sur tous les joueurs** (ils sont repoussés) : tout le monde le ressent, même sans regarder le ballon.
- L'effet appartient **au buteur** : c'est sa signature.

*Ce que j'écarte.* Les explosions thématiques à collectionner (dragon, dinosaure, frappe aérienne…) : sans rapport avec un terrain de quartier, et **trop proches** si on reprenait leurs thèmes. La page ne donne ni durée, ni règle de conception : non vérifié.

#### Anniversary Update: Competitive Season 4 Rewards — Psyonix, 8 juin 2017
https://www.rocketleague.com/news/competitive-season-4-rewards/

*Ce qu'elle apporte.* Psyonix présente les traînées « supersoniques » : elles n'apparaissent que lorsque la voiture atteint sa vitesse maximale, et servent explicitement de repère visuel de cet état.

*Ce que je garde.* **Un sillage n'apparaît qu'au-dessus d'un seuil.** En dessous, rien. C'est la garantie qu'un geste ordinaire ne ressemble jamais à un spécial : le ballon normal n'a pas de traîne du tout, ou une traîne d'un seul trait.

*Ce que j'écarte.* Les traînées par rang, cosmétiques.

#### Under the Hood: An Inside Look at HDR Audio — Psyonix (équipe audio : Mike Ault, Stephen Lichota, Miles Flanagan), 8 août 2019
https://www.rocketleague.com/news/under-the-hood--an-inside-look-at-hdr-audio-coming-to-rocket-league

*Ce qu'elle apporte.* Le mixage ne rend pas les sons importants plus forts : il baisse les autres pour les faire ressortir. La foule et l'ambiance s'effacent pour laisser entendre les voitures et la position du ballon. Premier mixage du jeu pensé pour le casque.

*Ce que je garde.* La hiérarchie sonore se fait **par soustraction** : quand un spécial part ou qu'un but tombe, on baisse l'ambiance et la musique au lieu de pousser l'effet. Cela protège aussi les petits haut-parleurs de téléphone.

*Ce que j'écarte.* Aucun chiffre (dB, durée) dans l'article.

#### Developing the stylish indie hit fighting game Lethal League Blaze — John Harris (entretien avec Dion Koster, Team Reptile), Game Developer, 21 décembre 2018
https://www.gamedeveloper.com/design/developing-the-stylish-indie-hit-fighting-game-i-lethal-league-blaze-i-

*Ce qu'elle apporte.* Koster a ajouté une pause à l'impact dès le prototype, puis l'a allongée à mesure que la vitesse de la balle augmente ; à très haute vitesse elle peut durer plusieurs secondes, ce qui fait monter la tension. L'équipe est passée d'une animation pleine à 60 images par seconde à une animation limitée faite de poses choisies, pour la lisibilité et le style. Au moment du K.-O., la caméra bouge et le décor devient un grand aplat rouge.

*Ce que je garde.*
- **La pause grandit avec la puissance du coup.**
- Des **poses fortes tenues** plutôt qu'une animation fluide.
- Au moment du sommet, le décor se simplifie en aplat pour que les personnages ressortent.

*Ce que j'écarte.* Des pauses de plusieurs secondes : acceptables dans un duel de frappes, pas dans un match de foot continu. **Trop proche** : l'aplat rouge précis du K.-O.

#### Lethal League Is a High-Speed Mash-Up of Pong and Fighting Games — Maxwell McGee, GameSpot, 17 juillet 2014
https://www.gamespot.com/articles/lethal-league-is-a-high-speed-mash-up-of-pong-and-/1100-6421166/

*Ce qu'elle apporte.* L'aperçu précise l'utilité de cette pause : quand la balle approche des vitesses extrêmes, le temps entre la frappe et le départ s'allonge, ce qui laisse à l'autre joueur le temps de se placer.

*Ce que je garde.* L'arrêt sur image n'est pas que du spectacle : c'est **du temps de lecture donné au défenseur**. Pour un tir spécial, la micro-pause à la frappe est ce qui permet au gardien humain de réagir.

*Ce que j'écarte.* Rien.

#### Windjammers, « The basics » — Windjammers France (wiki de fans), page consultée en déc. 2026
https://sites.google.com/view/windjammersfrance/wiki/wiki-en/the-basics

*Ce qu'elle apporte.* Quand le disque est envoyé en l'air, un réticule au sol marque le point de chute. Se placer dessous lance une charge automatique, sans marteler de bouton. Le joueur chargé peut alors lâcher l'un de trois super-lancers, dont un propre à son personnage. Un super-lancer mal reçu repousse le receveur vers son but. Les tirs « supersoniques » laissent une traînée distinctive.

*Ce que je garde.*
- Le **réticule au sol** pour toute balle aérienne : lisible en vue de dessus, sans couleur.
- La charge **par le placement** : convient au tactile, pas de bouton à tenir.
- La réception ratée d'un spécial a un effet visible (recul).

*Ce que j'écarte.* Les trajectoires propres aux personnages du jeu. L'apparence des super-lancers n'est pas décrite : non vérifié.

#### A Sensible Progression: Jon Hare Explains the Thinking Behind 'Sociable Soccer' — Mike Diver, Vice, 22 novembre 2015
https://www.vice.com/en/article/a-sensible-progression-jon-hare-explains-the-thinking-behind-sociable-soccer-1015/

*Ce qu'elle apporte.* Hare veut un jeu rapide, réglé d'abord pour la vue de dessus, avec une main pour le déplacement et un seul bouton d'action dont tout dépend du minutage. Il oppose cette simplicité aux nombreuses touches des simulations et tient à ce que le joueur ne puisse s'en prendre qu'à lui-même quand il perd.

*Ce que je garde.* En vue de dessus avec un bouton, **le minutage est le jeu** : le retour visuel doit donc dire avant tout « trop tôt / parfait / trop tard ».

*Ce que j'écarte.* Rien sur les effets : Sociable Soccer n'apporte aucun enseignement direct sur les effets spéciaux dans ce que j'ai trouvé (deux autres entretiens ouverts, Pocket Gamer 2020 et Time Extension 2025, n'en parlent pas non plus).

---

### 2. Effets dessinés : anime 2D et cel-shading

#### GuiltyGearXrd's Art Style: The X Factor Between 2D and 3D — Junya C. Motomura, Arc System Works, GDC 2015 (texte de la conférence, PDF)
https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf

*Ce qu'elle apporte.* L'équipe a supprimé l'interpolation entre les clés : chaque image est une pose réglée à la main, comme en animation image par image. L'ombrage est binaire (éclairé ou non, par un seuil), avec une teinte d'ombre choisie par l'artiste. Le contour est une coque inversée dont l'épaisseur se règle sommet par sommet. Chaque personnage a sa propre lumière, indépendante du décor, et l'échelle des membres est exagérée image par image.

*Ce que je garde.*
- **Deux tons** (clair, ombre) plus le trait : c'est la base à tenir aussi pour les effets.
- **Épaisseur du contour variable** : un moyen de hiérarchie sans couleur (trait fin = ordinaire, trait gras = spécial).
- Poses tenues, pas d'interpolation, pour les moments forts.

*Ce que j'écarte.* Le texte ne parle ni des effets (fumée, étincelles), ni de l'arrêt sur image, ni de durées de tenue.

#### The Animation of Guilty Gear Xrd & Dragon Ball FighterZ — Dan (New Frame Plus), vidéo ; lue par ses sous-titres anglais déposés sur Amara, date non relevée
https://amara.org/subtitles/bDmpkclvfB5I/en/1/download/The%20Animation%20of%20Guilty%20Gear%20Xrd%20%20Dragon%20Ball%20FighterZ.en.dfxp

*Ce qu'elle apporte.* L'animation limitée consiste à tenir un dessin le plus longtemps possible et à en utiliser le moins possible par seconde. Guilty Gear Xrd fait ses étirements de vitesse avec des formes pleines et lisses ; Dragon Ball FighterZ s'appuie davantage sur les lignes de vitesse classiques et tient ses poses plus longtemps. Les étincelles de coup et les lignes de vitesse sont des textures 2D animées ; les nuages de poussière aux pieds sont modélisés en 3D et animés image par image.

*Ce que je garde.*
- Deux recettes de vitesse : **forme pleine étirée** ou **lignes de vitesse**. En choisir une par famille de gestes aide à les distinguer.
- La poussière en formes pleines animées « par poses », pas en nuage de particules.

*Ce que j'écarte.* Aucun chiffre de tenue d'image. Connu seulement par transcription, sans les images.

#### Motion blur & smears — Bryn (canmom), 19 juillet 2020
https://canmom.art/animation/smears

*Ce qu'elle apporte.* L'article recense les façons dessinées de montrer la vitesse : intervalle étiré, flou au pinceau sec, lignes de vitesse, couleur qui déborde du trait, dessins multiples dans une même image, forme allongée le long du mouvement. Un étirement dure une image ou quelques-unes ; dans un exemple, l'éclair reste cinq images à l'écran et l'étirement n'occupe que la troisième. L'œil doit pouvoir revenir vite à un dessin juste ; un étirement à chaque image ne se lit plus comme de la vitesse mais comme une forme bizarre.

*Ce que je garde.*
- Étirement du ballon : **1 à 3 images au départ du tir**, puis retour à la forme ronde.
- Six procédés distincts = six façons de différencier des gestes sans couleur.

*Ce que j'écarte.* Le flou de mouvement calculé : contraire aux formes nettes du cel-shading.

#### Developing the VFX of Bayonetta Origins — Anju Kishi (artiste VFX), blog officiel de PlatinumGames, 10 mai 2023
https://www.platinumgames.com/official-blog/article/12867

*Ce qu'elle apporte.* Pour rester dans un rendu de livre d'images, l'équipe s'est imposé trois interdits : pas de luminescence, pas de flou, pas de particules d'aspect numérique. Les textures sont dessinées à la main, volontairement un peu rugueuses et asymétriques, et certaines sont animées image par image, ce que l'autrice dit coûteux mais nécessaire. Un rugissement est rendu par plusieurs traits fins au lieu d'une onde lumineuse.

*Ce que je garde.* Les **trois interdits** comme règle de style des effets de Petit Goal : pas de halo, pas de flou, pas de nuage de particules. La puissance s'exprime par des **traits et des aplats**.

*Ce que j'écarte.* L'animation image par image de toutes les textures : trop chère. La réserver au but et à quelques gestes de sommet. Le refus des signes de bande dessinée : au contraire, étoiles d'impact et traits conviennent à un dessin animé de quartier.

#### Creating Stylized Combat VFX in The Legend of Zelda Style — Soenke Seidel « Warby », 80.lv, 21 janvier 2021
https://80.lv/articles/creating-stylized-combat-vfx-in-the-zelda-style/

*Ce qu'elle apporte.* L'auteur a reconstitué, en décortiquant des captures image par image, les nuages tourbillonnants de Breath of the Wild : chaque nuage a deux couches, se déforme puis se dissout, et sa rotation accélère au fil de sa vie. Critiqué parce que son nuage d'explosion prenait trop de place, il en a divisé la durée de vie par deux, l'a fait s'effacer plus vite et l'a rendu plus transparent. Il insiste sur un temps de respiration au début et à la fin de l'effet.

*Ce que je garde.*
- Quand un effet gêne : **d'abord diviser sa durée par deux**, avant de toucher à sa taille.
- Une fumée stylisée est une forme qui **tourne et se troue**, pas un nuage qui s'estompe.

*Ce que j'écarte.* La reconstitution du nuage de Zelda lui-même : **trop proche**. Pas de nombre de tons ni de durées dans l'article.

#### Wind Waker Graphics Analysis : Fire and Haze — @gordonnl (Medium), série ouverte en novembre 2016
https://medium.com/@gordonnl/b4561743b17

*Ce qu'elle apporte.* Le feu de Wind Waker est fait de quelques rectangles plats portant de très petites textures, avec une poignée d'images de flamme jouées en boucle ; la vie de chaque rectangle pilote sa hauteur et son opacité. L'auteur en recrée une version avec 8 rectangles pour un feu fixe et 12 pour un feu mobile.

*Ce que je garde.* **Très peu d'éléments, très simples** : une dizaine de formes suffisent à un effet lisible. Bon ordre de grandeur pour le budget d'un navigateur sur téléphone.

*Ce que j'écarte.* Le mélange additif (les flammes s'additionnent en lumière) : il blanchit l'image et contredit les aplats. L'analyse de la fumée et des explosions de ce jeu est annoncée par l'auteur mais je ne l'ai pas trouvée : non couvert.

---

### 3. Lisibilité, hiérarchie et bruit visuel (Riot, Blizzard et autres)

#### Clarity in League — Riot Games (blog des développeurs), vers 2021 (l'article annonce des mises à jour « pour 2021 »)
https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/

*Ce qu'elle apporte.* Riot pose trois engagements : le jeu doit se comprendre par l'image et le son, la hiérarchie doit toujours être respectée, le bruit doit rester minimal. Un sort mérite plus d'attention s'il fait plus de dégâts, s'il immobilise, s'il peut être esquivé ou s'il change le cours de la partie. La zone visible doit coïncider avec la zone réelle ; un projectile doit indiquer sa direction même à l'arrêt ; un son peut précéder l'effet pour laisser réagir. Les effets d'attaques de base d'un habillage, d'abord trop vifs et opaques, ont été atténués.

*Ce que je garde.*
- Les **quatre critères** pour décider de l'intensité d'un geste : danger pour le but, effet sur les adversaires, possibilité de le contrer, poids sur le match.
- **Un son d'élan avant l'effet**.
- La traîne dit la direction même sur une image fixe.

*Ce que j'écarte.* Les règles propres aux habillages payants. L'article ne dit rien du daltonisme.

#### Visual Effects within League of Legends (guide de style VFX) — discipline VFX de Riot Games, rédigé par Jin Ho Yang « Riot Jino », octobre 2017 ; lu par une copie sur Yumpu, le PDF officiel n'étant plus servi
https://www.yumpu.com/pt/document/view/64528768/vfx (adresse d'origine, aujourd'hui redirigée : https://nexus.leagueoflegends.com/en-us/2017/10/dev-leagues-vfx-style-guide/)

*Ce qu'elle apporte.* Quatre buts : clarté du jeu, peu d'encombrement, servir le thème du personnage, surprendre. Chaque effet se compose d'éléments primaires (contraste fort, silhouette nette, opaques, mouvement intense) et secondaires (petits, flous, peu opaques, mouvement discret). Une échelle d'importance va des particules d'attente à l'attaque de base, au sort défensif, au sort de dégâts, au sort décisif et à l'ultime ; taille, saturation, opacité, plage de valeurs et mouvement montent ensemble. Tout effet a une anticipation et une dissipation ; la sortie est plus terne et plus transparente ; les effets ne s'attardent pas.

*Ce que je garde.*
- **L'échelle à six paliers**, à transposer : rien → passe / tir normal → geste défensif → tir chargé → geste spécial → combo d'équipe et but.
- La distinction **primaire / secondaire** : dans Petit Goal, le primaire a un contour d'encre et des aplats, le secondaire n'a pas de contour.
- Éviter le noir pur et le blanc pur, réservés au décor et à l'interface.

*Ce que j'écarte.* Les plages de valeurs chiffrées sont des schémas en image : je n'ai pas pu les lire. Les motions floues recommandées par le guide (style peint de League) ne conviennent pas à un dessin net.

#### 10 Design Tips from the League of Legends VFX Style Guide — VFX Apprentice (école fondée par Jason Keyser, ancien de Riot), 22 octobre 2026
https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips

*Ce qu'elle apporte.* Résumé commenté du guide. Il précise que le corps d'un effet se peint dans les valeurs moyennes et que les valeurs les plus hautes sont gardées pour l'éclair instantané. La durée de vie suit une courbe en trois temps, et le pic doit être pleinement atteint **dans le premier quart** de la durée. Une couleur domine, sa complémentaire reste désaturée et limitée à de petits accents. Le bord avant d'une forme porte la luminosité et le contraste les plus forts, pour que l'œil la suive.

*Ce que je garde.* Le pic dans le premier quart ; le blanc gardé pour l'éclair d'impact ; une teinte dominante par effet, un accent au plus ; le contraste maximal **à la tête** du sillage.

*Ce que j'écarte.* Aucune durée absolue n'est donnée.

#### /Dev: Behind the Scenes of VFX Updates — Riot Sirhaian (artiste VFX senior), avec Riot Riru, Riot Games, 25 avril 2022
https://www.leagueoflegends.com/en-au/news/dev/dev-behind-the-scenes-of-vfx-updates/

*Ce qu'elle apporte.* Les mises à jour d'effets ont un ordre de priorité fixe : d'abord corriger les zones fausses ou absentes, ensuite améliorer la visibilité, réduire le bruit et régler la puissance visuelle (ni trop brillant, ni trop discret), enfin seulement le thème. Les textures chargées de détails fins inutiles sont simplifiées.

*Ce que je garde.* L'ordre de travail pour la refonte : **1. justesse** (l'effet est là où la chose se passe), **2. lisibilité et bruit**, **3. style**.

*Ce que j'écarte.* Les barèmes par prix d'habillage.

#### Constructing VFX Worthy of League of Legends — Kevin Leroy (entretien), 80.lv, 27 septembre 2017
https://80.lv/articles/constructing-vfx-worthy-of-league-of-legends/

*Ce qu'elle apporte.* Un projectile a trois parties : l'effet de lancer, le projectile, l'effet d'impact. Le projectile est la partie la plus importante ; son point chaud, à l'avant, est ce que l'adversaire esquive et doit coïncider avec la boîte de collision. La traîne indique la direction et l'origine ; les éléments secondaires persistent un peu plus qu'elle. L'image d'impact doit être très brève, 0,1 seconde étant sa préférence ; ensuite la lueur s'éteint, puis les étincelles, puis les points résiduels. Assombrir le fond sous un effet lui donne plus de contraste (fond à 0,5 : marge de 0,5 ; fond à 0,2 : marge de 0,8).

*Ce que je garde.*
- Découper chaque tir en **lancer / vol / impact**.
- **Éclair d'impact : 0,1 s** (6 images à 60 images par seconde).
- La sortie en cascade : d'abord l'éclat, puis les étoiles, puis la poussière.
- **Assombrir le terrain** sous un spécial plutôt que d'éclaircir l'effet : c'est l'« assombrissement » de l'anticipation, chiffré.

*Ce que j'écarte.* Les lueurs, reflets d'objectif et points flous : hors style.

#### Artistic Principles of VFX (conférence GDC 2017) — Jason Keyser (Riot) et Hadidjah Chamberlain (Blizzard) ; connue seulement par des notes anonymes prises sur la vidéo
https://digital-garden-asr1.vercel.app/art-and-design/vfx-and-visual-effects-in-games

*Ce qu'elle apporte.* D'après ces notes, la conférence pose le jeu en premier puis quatre leviers : forme, contraste, couleur, minutage. Les formes pointues se lisent d'emblée comme dangereuses. Le joueur doit savoir quoi regarder, et la hiérarchie se règle d'abord par les valeurs : les notes rapportent la formule « If everything's important, nothing is. » et conseillent de **vérifier l'effet en niveaux de gris avant d'ajouter la couleur**. Côté minutage : écrasement et étirement pour la vitesse, un instant d'avertissement avant une explosion, un départ en rafale suivi d'une longue sortie lente, et une action secondaire comme une traîne.

*Ce que je garde.*
- **Le test en niveaux de gris** comme contrôle obligatoire de chaque effet.
- Pointu = danger ; rafale courte puis sortie lente.

*Ce que j'écarte.* Source de seconde main, auteur des notes inconnu : à ne pas citer comme parole des conférenciers.

#### The Must-Know Artistic Principles of Video Game VFX — VFX Apprentice, 5 décembre 2023
https://www.vfxapprentice.com/blog/five-artistic-principles-gaming-vfx

*Ce qu'elle apporte.* Six principes : informer le joueur, langage des formes, plages de valeurs et « budget » visuel, palettes, minutage et durée de vie des particules, composition. La valeur (clair contre sombre) y est donnée comme le meilleur moyen d'attirer l'œil ; réduire le temps de présence des particules désencombre l'écran.

*Ce que je garde.* La notion de **budget d'attention** par effet.

*Ce que j'écarte.* Aucun chiffre.

#### The Soul of Effects: What is Timing in VFX? — VFX Apprentice, 20 août 2025
https://www.vfxapprentice.com/blog/the-soul-of-effects-what-is-timing-in-vfx

*Ce qu'elle apporte.* Vocabulaire du minutage : élan, sommet, retombée, pointes d'intensité. Repère du battement de cœur : plus rapide qu'un cœur se lit comme agressif, plus lent comme bienveillant (moins de 60 battements par minute conseillés pour un soin). Deux familles de motifs : l'impulsion (éclat immédiat ou crescendo) et le rythme (régulier ou perturbé). Régler le minutage sur des formes grises simples avant tout habillage.

*Ce que je garde.*
- **Le rythme distingue sans couleur** : pulsation lente = état calme (ballon tenu, charge qui monte), pulsation rapide = danger (spécial prêt).
- Maquetter chaque effet en formes grises pour caler le temps d'abord.

*Ce que j'écarte.* Rien.

#### How UX design can help with VFX — Kirill Leshyshak, Mighty Bear Games (Medium), 7 février 2022
https://medium.com/mighty-bear-games/how-ux-design-can-help-with-vfx-a0925f80e0f0

*Ce qu'elle apporte.* Réutiliser les associations déjà connues des joueurs. Formes : grands cercles autour d'un personnage = sécurité ; triangles volants = danger à éviter ; formes fines et allongées = mouvement rapide. Un mouvement lent, prévisible, à pulsation régulière inquiète moins qu'un mouvement rapide et chaotique. Budget d'attention : attaque de base brève et simplifiée parce qu'elle revient sans cesse ; contrôles et bonus d'équipe marqués, avec zone, cibles et durée ; ultime prolongé avec une phase de retombée. Un sort puissant peut être précédé d'un pré-signal, 0,2 seconde dans son exemple.

*Ce que je garde.*
- Le **code de formes** : cercle = protection (arrêt du gardien, contre), pointe = menace (tir spécial), trait long = vitesse.
- **Pré-signal de 0,2 s** (12 images) avant un geste puissant.
- Plus un geste est fréquent, plus son effet est court et simple.

*Ce que j'écarte.* Les associations de couleur (vert = soin, etc.) : propres aux jeux de combat de sorts.

#### VFX as game design tools — Antonio Gil (artiste VFX senior), Game Developer, 21 octobre 2024
https://www.gamedeveloper.com/design/vfx-as-game-design-tools-the-ludology-of-vfx-in-god-of-war-ragnarok-and-halo-infinite

*Ce qu'elle apporte.* Six attributs porteurs de sens : forme, couleur, minutage, échelle, contraste, appartenance au monde du jeu. Dans Halo Infinite, la silhouette de la flamme de bouche diffère d'une arme à l'autre, ce qui permet d'identifier l'arme de loin même à palette voisine. Une explosion grossit vite puis s'attarde juste assez pour qu'on enregistre sa taille finale. Un effet essentiel au jeu doit rester lisible sur tous les décors.

*Ce que je garde.* **La silhouette de l'effet identifie sa source.** Et l'effet d'un geste clé doit être testé sur tous les terrains de Petit Goal (latérite, béton, sable, nuit).

*Ce que j'écarte.* Aucun chiffre.

#### Creating visual effects for a god with the Junker Queen Mythic skin — Blizzard Entertainment (propos de Greg Knowlton, artiste VFX senior), date non affichée (vers janvier 2023)
https://overwatch.blizzard.com/en-us/news/23899162

*Ce qu'elle apporte.* Les habillages les plus riches ne doivent donner aucun avantage ni obliger l'adversaire à réapprendre un langage visuel. Un héros doit rester reconnaissable à ses projectiles avant même qu'on le voie. Les effets fondamentaux ne sont pas modifiés. Les textures sont peintes à la main.

*Ce que je garde.* **On doit savoir qui tire rien qu'au sillage.** Si Petit Goal ajoute des variantes (équipes, quartiers), la forme de base du geste ne change pas.

*Ce que j'écarte.* Rien.

#### Diablo 3 Visual Effects of the Necromancer Q&A Panel (compte rendu) — Aaron « BLU3 », BlizzPro, 4 novembre 2017 (propos de Julian Love et Jayne Johnston)
https://blizzpro.com/?p=69359

*Ce qu'elle apporte.* Les compétences du joueur doivent se distinguer de celles des monstres, et l'image doit dire qui est touché. Trois malédictions empilées ont été désaturées pour ne pas paraître criardes, et devaient rester lisibles depuis la seule vue de caméra. Une première version d'un sort, sombre et énorme, était méconnaissable en jeu : refaite. Surtout, face au fouillis de quatre joueurs invocateurs, l'équipe a créé un outil qui rend **une partie d'un effet visible seulement du joueur local**, puis l'a appliqué à toutes les classes.

*Ce que je garde.*
- **Détail local** : les fioritures d'un geste ne s'affichent que pour celui qui le fait ; les autres voient la version essentielle.
- Vérifier ce qui se passe quand plusieurs effets se superposent.

*Ce que j'écarte.* Compte rendu de seconde main ; la page contient aussi des lignes de liens publicitaires sans rapport, ignorées.

#### Creative Chronicles: VFX — Creative Assembly, 22 février 2019
https://creative-assembly.com/node/4446

*Ce qu'elle apporte.* Rappel des mêmes piliers (jeu, valeur, couleur, forme, minutage). Un effet doit durer assez pour attirer l'œil mais laisser au joueur le temps de comprendre et de réagir. Éviter les grosses particules superposées et plafonner leur nombre, pour la lisibilité comme pour les performances.

*Ce que je garde.* Plafonner le nombre de particules par effet et au total.

*Ce que j'écarte.* Rien de nouveau.

---

### 4. Arrêt sur image et sensation d'impact

#### Thoughts on Hitstop — Masahiro Sakurai (chronique de Famitsu, vol. 490-491), traduction de l'équipe Source Gaming, 11 novembre 2015
https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/

*Ce qu'elle apporte.* L'arrêt à l'impact fige l'attaquant et la cible pendant la même durée, d'autant plus longue que le coup est fort, avec un plafond. Les projectiles en reçoivent moins. Sakurai le garde plus court qu'il ne voudrait parce qu'à plusieurs un troisième joueur profiterait du gel. Pendant l'arrêt, la cible vibre, l'attaquant un peu aussi ; seule l'image tremble, pas la zone de collision ; l'amplitude diminue au fil de l'arrêt et s'adapte à la distance de caméra.

*Ce que je garde.*
- Arrêt **proportionnel à la puissance, plafonné**.
- Arrêt **plus court dès qu'il y a plus de deux joueurs** : c'est le cas de Petit Goal.
- Le ballon est un projectile : arrêt bref au vol, plus marqué à la frappe et à la parade.
- **Vibration décroissante**, purement visuelle, plus ample quand la caméra est loin (vue de dessus).

*Ce que j'écarte.* Aucune durée chiffrée dans la chronique, sauf une transition de quatre images.

#### Hitlag — SmashWiki (wiki de fans), page consultée en déc. 2026
https://www.ssbwiki.com/Hitlag

*Ce qu'elle apporte.* Les formules de l'arrêt, épisode par épisode. Pour un coup à 15 % sans modificateur : 8 images dans Melee, 10 dans Brawl et Smash 4, 15 dans Ultimate. Plafond de 20 images dans Melee, 30 ensuite. Dans Ultimate, au-delà de 10 images, l'arrêt est réduit selon le nombre de joueurs : facteur 1 à deux, 0,925 à trois, 0,862 à quatre, jusqu'à 0,75 à huit. Seul ce qui frappe et ce qui est frappé se fige : les particules et les autres objets continuent.

*Ce que je garde.*
- Ordre de grandeur : **8 à 15 images (130 à 250 ms) pour un coup moyen, 20 à 30 images (330 à 500 ms) au maximum**, à 60 images par seconde.
- **Réduire l'arrêt quand il y a plus de joueurs** (jusqu'à un quart en moins).
- **Geler seulement le ballon et le tireur**, pas le monde : les autres joueurs continuent, le match ne s'arrête pas.

*Ce que j'écarte.* Formules reconstituées par des fans : sérieuses, mais pas une parole du studio.

#### Impact Freeze — Maj, Sonic Hurricane, 12 janvier 2010
https://sonichurricane.com/?p=1043

*Ce qu'elle apporte.* Dans la plupart des jeux de combat, l'auteur relève environ 9 images de gel pour un coup léger, 11 pour un moyen, 13 pour un fort ; les vieux Street Fighter II gelaient environ 14 images quelle que soit la force. Un projectile gèle la victime mais pas le tireur.

*Ce que je garde.* **Trois paliers séparés de deux images** suffisent pour qu'on sente la différence de force.

*Ce que j'écarte.* Ces durées conviennent à un duel ; pour un match à six joueurs de champ elles sont longues. Estimations d'un auteur de 2010.

#### « Le hitstop est une combinaison de pause, de tremblement et de coefficient » — chapitre 08-2 d'un livre en ligne coréen sur la sensation d'impact, auteur non nommé (wikidocs), consulté en déc. 2026
https://wikidocs.net/461505

*Ce qu'elle apporte.* Le chapitre rapporte que Jan Willem Nijman (Vlambeer) dit figer le jeu une vingtaine de millisecondes quand un ennemi est touché. Il résume des travaux de recherche : en réalité virtuelle, l'arrêt seul suffit à donner une sensation de force, mais un arrêt long réduit l'impression de contrôler l'action (Ban et Ujitoko, 2021) ; une réaction retardée affaiblit l'impression de cause à effet, qu'un son ou un éclair au bon instant rétablit (Guski et Troje, 2003) ; une étude de commentaires de joueurs associe arrêt, cohérence sonore et travail de caméra aux jeux jugés percutants, sans prouver la cause (Lin et autres, 2022).

*Ce que je garde.*
- Borne basse : **environ 20 ms (une image)** pour un coup ordinaire.
- **L'éclair et le son tombent exactement sur l'image du contact** : c'est ce qui lie le geste à son effet.
- Un arrêt long coûte en sensation de contrôle : le réserver au but.

*Ce que j'écarte.* Source de seconde main, auteur inconnu ; les études citées n'ont pas été lues directement. L'exemple « 6 images pour un coup fort » est donné par l'auteur comme illustratif, pas comme résultat.

---

### 5. Distinguer sans la couleur

#### Ensure no essential information is conveyed by a fixed colour alone — Game Accessibility Guidelines, page consultée en déc. 2026
https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-fixed-colour-alone/

*Ce qu'elle apporte.* La couleur doit doubler une information, jamais la porter seule : l'associer à un texte, un symbole, un motif ou une forme, de préférence par défaut. La difficulté à percevoir le rouge ou le vert touche environ 8 à 10 % des hommes. Le rouge paraît souvent plus sombre aux daltoniens : vérifier les contrastes avec un simulateur. Pour deux équipes, une palette orange contre bleu fonctionne pour les trois types les plus courants, et y ajouter un contraste clair contre foncé couvre d'autres cas. Les filtres plein écran sont jugés grossiers. Tester au simulateur, puis avec de vrais joueurs daltoniens.

*Ce que je garde.*
- **Chaque information portée par une couleur l'est aussi par une forme, un motif ou un rythme, par défaut**, pas dans une option.
- Équipes : **orange contre bleu, plus clair contre foncé**. Les couleurs chaudes de Petit Goal s'y prêtent.
- Ne pas compter sur un rouge pour signaler l'urgence.

*Ce que j'écarte.* Le filtre daltonien global.

#### Game Maker's Toolkit explores how devs can design for colorblindness — rédaction de Game Developer (d'après une vidéo de Mark Brown), 23 août 2018
https://www.gamedeveloper.com/design/game-maker-s-toolkit-explores-how-devs-can-design-for-colorblindness

*Ce qu'elle apporte.* Compléter la couleur par des formes, des symboles, des ombrages et de l'animation. Exemple donné : un jeu où ennemis et armes sont codés par couleur ajoute des flèches blanches très contrastées orientées selon la couleur. Contre-exemple : des coups dont seule la teinte dit s'ils sont parables. Cas à surveiller : équipes rouge contre vert. La forme la plus courante touche les verts. Outils de simulation cités, dont Color Oracle.

*Ce que je garde.* Le cas « parable ou non » est exactement celui d'un tir arrêtable ou imparable : **le dire par la forme du sillage** (plein contre creux, lisse contre dentelé), jamais par sa teinte seule.

*Ce que j'écarte.* Résumé d'une vidéo non vue.

---

### Sources ouvertes mais sans apport utile

Lues, rien à en tirer pour les effets ; listées pour ne pas les rouvrir.
- Pocket Gamer, entretien Jon Hare (Cameron Bald, 28 janv. 2020) et Time Extension, entretien Jon Hare (Jack Yarwood, 9 avr. 2025) : rien sur caméra, effets ou lisibilité.
- Operation Sports, critique d'Inazuma Eleven: Victory Road (Franklin Bellone Borges, 24 nov. 2025) : mentionne les duels « Focus » sans décrire leur mise en scène.
- 80.lv, « A Behind-the-Scenes Look at the Effects in Hades » (8 oct. 2020) : la copie lue ne contient que l'annonce, pas le détail du travail de Josh Barnett.
- MCV/Develop, entretien Jen Zee sur l'art de Hades (7 juin 2021) : style encre et influences, rien sur les effets ni la lisibilité.
- 80.lv, « The Making Of Hi-Fi Rush's 3D Toon Rendering Style » (10 juil. 2024) : annonce d'une conférence sur le rendu, rien sur les effets.
- JangaFX, « Exploring and Modernizing The VFX Methods of Diablo 3 » (2026) : technique de textures, pas les principes de lisibilité de la conférence de Julian Love.
- VFX Voice, portrait de Rachel Day, Blizzard (24 juin 2018) ; CG Channel, entretien Christina Wun, Riot (10 oct. 2015) : généralités. Une idée à retenir chez Day : pousser l'effet trop loin puis le réduire ; chez Wun : étudier les effets image par image.
- Game Developer, note sur la conférence « The Art of Screenshake » de Vlambeer (Alex Wawro, 2 janv. 2014) : deux astuces citées seulement (dont une secousse d'écran dans le sens opposé au tir).
- PlayStation Blog, « Inside the art and gameplay of Super Mega Baseball 3 » (4 juin 2020) : style satirique des stades, rien sur les effets.
- Medium, index « Wind Waker Graphics Analysis » ; Polycount, fil de Warby sur Wind Waker : renvois, pas de contenu sur la fumée.

---

### Règles tirées

Les chiffres marqués **(source)** viennent d'une source ci-dessus. Ceux marqués **(proposition)** sont mes déductions à partir de ces sources, à régler en jeu : ce ne sont pas des faits.

1. **Trois temps, toujours.** Élan → sommet → retombée. Le sommet est atteint dans le premier quart de la durée de l'effet (source : VFX Apprentice sur le guide Riot). La retombée est plus terne, plus transparente, et courte.
2. **Éclair d'impact de 0,1 s**, soit 6 images à 60 images par seconde (source : Leroy). C'est le seul moment où le blanc pur est permis ; le reste de l'effet vit dans les valeurs moyennes (source : guide Riot).
3. **Pré-signal de 0,2 s** avant tout geste puissant (source : Mighty Bear), avec un **son d'élan qui précède l'image** (source : Riot, Clarity in League). Pendant la charge, le jeu ralentit mais ne s'arrête pas et le tireur reste taclable (source : Hyper Strike).
4. **Échelle d'intensité à paliers fermés** (source : guide Riot, transposé) : passe et tir normal → geste défensif → tir chargé → geste spécial → combo d'équipe → but. Taille, épaisseur du trait, nombre de valeurs et durée montent ensemble d'un palier à l'autre, et **chaque palier possède un marqueur que les paliers inférieurs n'ont jamais** (proposition) : sillage à partir du tir chargé ; assombrissement du terrain à partir du spécial ; arrêt sur image de plus de quelques images et effet plein écran pour le but seul.
5. **Pas de sillage sous le seuil.** Un ballon ordinaire n'a pas de traîne ; elle n'apparaît qu'à partir d'un état précis (source : traînées supersoniques de Rocket League). C'est la règle la plus simple pour qu'un geste ordinaire ne ressemble jamais à un spécial.
6. **Arrêt sur image gradué, plafonné, et réduit parce qu'on est nombreux.** Repères sourcés : environ 20 ms pour un coup courant (Nijman, rapporté) ; 9 / 11 / 13 images pour léger / moyen / fort en combat à deux (Sonic Hurricane) ; 8 à 15 images pour un coup moyen et plafond de 20 à 30 images dans Smash (SmashWiki) ; réduction jusqu'à 25 % quand les joueurs sont nombreux (SmashWiki) ; moins d'arrêt pour un projectile (Sakurai). **Proposition pour Petit Goal, à tester** : tir normal 0 à 1 image ; tir chargé 2 à 3 ; spécial 4 à 6 ; parade ou poteau sur spécial 4 à 6 ; but 10 à 15, jamais plus de 20.
7. **Ne geler que le ballon et celui qui le frappe**, pas le monde (source : SmashWiki). Pendant l'arrêt, le ballon vibre avec une amplitude qui décroît, sans que sa zone de collision bouge (source : Sakurai). La pause sert aussi à laisser le gardien lire le tir (source : aperçu de Lethal League).
8. **Le spécial ne coupe pas le match.** Les jeux qui passent par une cinématique à chaque geste sont critiqués pour cela : animation jugée deux fois trop longue, non passable, toujours la même (sources : VGC, GameSpot, Screen Rant). Toute mise en scène qui retire la main est réservée au but, courte, passable, et désactivable dans les réglages.
9. **Chaque tir en trois pièces : lancer, vol, impact** (source : Leroy). En vol, la tête du sillage porte le contraste le plus fort et coïncide avec la collision du ballon ; la traîne donne la direction même sur une image fixe ; les éléments secondaires (étoiles, poussière) persistent un peu plus que la traîne, puis sortent en cascade.
10. **Style des effets : 2 valeurs plus le trait, 3 au plus avec l'éclair** (source : ombrage binaire de Guilty Gear Xrd ; le « 3 au plus » est une proposition). **Pas de halo, pas de flou, pas de nuage de particules** (source : Bayonetta Origins). Primaire = aplat opaque avec contour d'encre ; secondaire = petit, sans contour, vite effacé (source : guide Riot, adapté).
11. **Peu de formes, grosses.** Une dizaine d'éléments par effet suffit (source : 8 à 12 rectangles pour le feu de Wind Waker). Plafonner le nombre de particules par effet et à l'écran (source : Creative Assembly). Les fioritures ne s'affichent que pour le joueur qui fait le geste (source : Diablo III).
12. **Vitesse dessinée : 1 à 3 images d'étirement au départ, pas plus** (source : canmom ; son exemple place l'étirement sur une image parmi cinq). Poses tenues sans interpolation sur les gestes forts (source : Arc System Works ; Lethal League Blaze).
13. **Quand un effet gêne, diviser d'abord sa durée par deux**, puis le rendre plus transparent, avant de réduire sa taille (source : Warby). Pour faire ressortir un effet, **assombrir le terrain dessous** plutôt qu'éclaircir l'effet : un fond ramené de 0,5 à 0,2 fait passer la marge de contraste de 0,5 à 0,8 (source : Leroy).
14. **Sans la couleur.** Contrôle obligatoire : chaque effet doit se lire **en niveaux de gris** (source : notes sur la conférence GDC 2017). Toute information est doublée par défaut par une forme, un motif ou un rythme (source : Game Accessibility Guidelines ; 8 à 10 % des hommes voient mal le rouge ou le vert). Quatre canaux disponibles pour distinguer 44 gestes (proposition, appuyée sur Mighty Bear, canmom, VFX Apprentice et Hyper Strike) : **forme de la trajectoire** (droite, courbe, lob, rebond, rasant, zigzag) ; **silhouette du sillage** (plein, creux, dentelé, pointillé, double, spirale) ; **procédé de vitesse** (étirement plein, lignes, multiples) ; **rythme** (pulsation lente = calme, plus rapide qu'un battement de cœur = danger). Pointu = menace, cercle = protection, trait long = vitesse.
15. **Équipes : orange contre bleu, plus clair contre foncé** (source : Game Accessibility Guidelines). La charge se lit sur le ballon par un nombre d'anneaux ou une épaisseur de trait, pas par une suite de couleurs (la suite de couleurs de Mario Strikers Charged serait à la fois trop proche de l'original et illisible pour un daltonien).
16. **Le but reste le sommet parce qu'il est le seul à cumuler** : conséquence sur tous les joueurs (souffle, source : Rocket League), arrêt le plus long, effet plein écran, signature du buteur, et **son par soustraction** — on baisse la foule et la musique au lieu de pousser l'effet (source : audio de Rocket League). Corollaire : **le spectacle annonce honnêtement l'issue** ; un arrêt du gardien sur un spécial doit être aussi marqué que le tir (source : Nintendo Life sur Captain Tsubasa).

Ordre de travail conseillé pour la refonte (source : Riot Sirhaian) : d'abord la justesse (l'effet est là où la chose se passe, à la bonne taille), ensuite lisibilité et bruit, enfin le style.

#### Idées trop proches d'un original, à ne pas reprendre
- Le triple arrêt sur le visage avec gros plan sur les yeux enflammés, et le changement de rendu pendant le tir (Mario Strikers: Battle League).
- La suite de cinq couleurs du ballon (Mario Strikers Charged).
- Les trajectoires et motifs propres à des personnages (cœur, banane, œuf, comète de glace, notes de musique…) et les techniques nommées d'Inazuma Eleven ou de Captain Tsubasa.
- L'aplat rouge du K.-O. de Lethal League Blaze ; le nuage tourbillonnant de Breath of the Wild ; les explosions de but thématiques de Rocket League.

---

### Non vérifié / connu seulement par description

- **Aucune vidéo regardée.** L'apparence réelle des Hyper Strikes, des hissatsu, des tirs de Captain Tsubasa, des explosions de but et des effets de Zelda, Guilty Gear ou Dragon Ball FighterZ n'est connue que par des textes. Les durées de ces séquences ne figurent dans aucune source lue : je n'en donne aucune.
- **Lecture indirecte.** Les pages ont été lues par un outil qui en restitue le contenu en réponse à mes questions. Les chiffres (0,1 s, 0,2 s, 9/11/13 images, formules de Smash, 8 à 10 %, 0,5 / 0,2 / 0,8) sont à recontrôler sur la page avant usage définitif.
- **Guide de style VFX de Riot** : le PDF officiel n'est plus servi (redirection). Lu par une copie tierce et par un résumé. Ses plages de valeurs chiffrées sont des schémas en image, non lus.
- **Conférence GDC 2017 de Keyser et Chamberlain** : connue par des notes anonymes seulement.
- **Vidéo de New Frame Plus** : lue par ses sous-titres, sans les images ; date non relevée.
- **Conférences GDC de Julian Love sur Diablo III (2012, 2013)** et **conférences GDC sur Overwatch** : vidéos, pas de transcription trouvée ; non lues.
- **Rien de solide trouvé** sur : les effets de Hades (Supergiant), les effets de Hi-Fi Rush, la fumée et les explosions de Wind Waker, Okami, Golf Story, les effets de Super Mega Baseball, une source propre à Dragon Ball FighterZ, les règles de conception des explosions de but de Rocket League. Sociable Soccer : aucune source ne parle de ses effets.
- **Inazuma Eleven** : le wiki de fans n'a pas pu être ouvert. Arrêt du temps pendant les animations, possibilité de les passer, affichage du nom de la technique : non vérifiés.
- **Rocket League** : que « la plupart des explosions repoussent les voitures » vient d'un wiki de fans ; je n'ai pas pu vérifier si ce souffle tient à l'objet cosmétique ou au but lui-même. Aucune durée.
- **Mario Strikers** : le retour visuel et sonore d'un geste « parfait » dans Battle League n'est pas décrit dans la partie lue ; le sens de balayage de la jauge du Mega Strike diffère entre deux pages du même wiki.
- **Arrêt sur image** : les formules de Smash sont reconstituées par des fans ; les 9/11/13 images sont des estimations d'un auteur de 2010 ; les 20 ms de Nijman sont rapportées de seconde main par un livre en ligne sans auteur nommé, de même que les études de recherche qu'il résume.
- **Dates manquantes** : description Bandai Namco de Captain Tsubasa, manuel d'Inazuma Eleven 3, article d'Operation Sports sur les techniques, article Blizzard sur Junker Queen, « Clarity in League ».
- Les valeurs marquées « proposition » dans les règles (paliers d'arrêt pour Petit Goal, « 3 valeurs au plus », marqueurs réservés par palier, liste des canaux sans couleur) sont des déductions de ma part, pas des données.

---

## Recherche B — effets temps réel et performances web pour `src/vfx/` (Petit Goal)

Rédigé le 18 décembre 2026. Cible : PlayCanvas 2.25.0 (WebGL 2), Vite 7, TypeScript, 60 images/s sur Android de milieu de gamme, simulation à 120 Hz.

### Comment lire ce document

- **Lu** = j'ai lu la source (code local ou page web). **Exécuté** = j'ai fait tourner un essai et relevé le résultat.
- Le code du moteur cité est celui installé dans `node_modules/playcanvas` (`version` 2.25.0, `revision` ef8f7b4). Les chemins `…/src/` ci-dessous sont relatifs à `node_modules/playcanvas/build/playcanvas/src/`, les types à `node_modules/playcanvas/build/playcanvas.d.ts`.
- Cette recherche n'a modifié aucun fichier du dépôt. En fin de recherche, `git status` y montrait des modifications faites par une autre session (`src/effects.ts`, `src/main.ts`, `src/scene.ts`, `src/sound.ts`, `docs/renders/effets/`) : les numéros de ligne cités pour ces fichiers et la description de `effects.ts` valent pour l'état lu en début de recherche. Les essais sont dans `essais jetables (non versionnés) : ` (sources TypeScript dans `src/`, pages d'essai dans `www/`, résultats bruts dans `main.out`, `cf.out`, `couche.out`).
- Essais navigateur : Google Chrome sans écran piloté par `playwright-core` du dépôt, WebGL 2 logiciel (`ANGLE … llvmpipe`), canevas 256 × 256, lecture de pixels et comptage des appels GL. **Ces essais prouvent le comportement, pas la vitesse** : aucun téléphone n'a été mesuré.
- Essais Node : Node 22.23.5 avec `--expose-gc`, moteur chargé avec `NullGraphicsDevice`.

### Résultats d'essais locaux (résumé)

| Essai | Résultat |
|---|---|
| Lot dynamique, `ShaderMaterial`, 1 quad puis 600 quads | 1 appel `drawElements` dans les deux cas ; 1er envoi par `bufferData`, puis 1 `bufferSubData` partiel par image |
| Couleur d'écran `188,188,188` opaque | pixel lu `188,188,188` (pas de double correction gamma) |
| Rouge alpha 0,5 normal + bleu additif, même appel, `BLEND_PREMULTIPLIED` | pixel `128,0,128` : normal et additif cohabitent dans un seul état de mélange |
| Sprite derrière une boîte opaque, `depthTest=true` | boîte visible (`0,255,0`) : les joueurs masqueront les effets |
| Sprite alpha 0,5 devant une boîte verte, `depthWrite=false` | `128,127,0` : le mélange se fait **dans l'espace d'écran (gamma)**, comme le canvas 2D actuel |
| Quad à plat **coplanaire** au sol (y = 0), sans décalage | 9 682 pixels perdus sur 21 796 (z-fighting) |
| Même quad, `depthBias = -1`, `slopeDepthBias = -1` | 0 pixel perdu sur 21 796 |
| Même quad levé de 1 mm, 1 cm, 2 cm, sans décalage (tampon de profondeur 24 bits, near 0,18, far 100, jusqu'à 70 m) | 0 pixel perdu |
| `StandardMaterial` non éclairé sur le même maillage | fonctionne ; couleur de sommet lue comme **linéaire** (128 → 188 à l'écran) ; alpha appliqué après la correction gamma |
| Couche dédiée « Vfx » après `World` transparent, tri manuel | ordre obtenu : `World(O) Depth(O) Skybox(O) World(T) Vfx(T) Immediate(O) Immediate(T) UI(T)` ; test de profondeur conservé ; `layer.enabled=false` coupe tout |
| 300 particules + 1 ruban par `reserve()` + écriture directe | 1 appel pour le lot ; pixels attendus |
| `ParticleSystemComponent`, 1 émetteur sans tri | 2 appels de dessin et 2 changements de cible par image (1 passe de simulation hors écran + 1 dessin) |
| `ParticleSystemComponent`, tri par distance | `emitter.useCpu === true`, 1 appel + 1 `bufferSubData` par émetteur ; 6 émetteurs = 6 appels |
| `CameraFrame` seul (aucun effet) | +1 dessin plein écran, 2 changements de cible, cible `PIXELFORMAT_RG11B10F` (18) |
| `CameraFrame` + vignette | pas de passe en plus (dans la composition) |
| `CameraFrame` + bloom (canevas 256 × 256) | 16 dessins et 16 changements de cible par image, soit 14 passes de plus |
| Allocations du moteur seul (`app.update` + `app.render`, scène presque vide, Chrome) | ≈ 5,6 à 6,9 Ko par image : **le moteur lui-même n'est pas « zéro allocation »** |
| Allocations de l'écriture du lot (600 quads + `unlock(0, n)`) dans Chrome | ≈ 1 octet par image (bruit) |
| Node : réserve 600 particules + ruban + écriture dans le vrai `VertexBuffer` (`src/chaud.ts`) | 3 808 octets pour 7 200 images (bruit de mesure), 0 ramasse-miettes, y compris avec l'intégration de fonctions désactivée |
| Node : même travail en passant les flottants **par arguments** (`billboard(...)` → `quad(17 nombres)`) | plusieurs Mo par fenêtre de 2 minutes : à proscrire dans les boucles chaudes |
| Node : coût CPU de 600 particules (2 pas à 120 Hz + écriture) | ≈ 48 µs par image sur un Xeon 2,1 GHz (indicatif, pas un téléphone) |

---

### Sources lues

#### A. Code local

#### Tampons de sommets et d'indices — PlayCanvas 2.25.0, 2026
`…/src/platform/graphics/vertex-buffer.js`, `index-buffer.js`, `webgl/webgl-buffer.js`, `vertex-format.js` ; types `VertexBuffer` (ligne 7827), `VertexFormat` (ligne 7614).
*Ce qu'elle apporte.* Le constructeur est `new VertexBuffer(device, format, numVertices, { usage, data, storage })`. `lock()` renvoie **toujours le même objet** `this.storage` (un `ArrayBuffer` alloué une fois si l'on ne passe pas `data`). `unlock(byteOffset?, byteLength?)` accepte une plage partielle (décalage et longueur multiples de 4) ; côté WebGL le premier envoi fait `gl.bufferData(target, storage, usage)`, les suivants `gl.bufferSubData`, avec une vue `Uint8Array` gardée en cache (`uploadView`). `BUFFER_DYNAMIC` devient `gl.DYNAMIC_DRAW`, `BUFFER_STREAM` devient `gl.STREAM_DRAW`. `IndexBuffer(device, format, numIndices, usage, initialData)` suit le même schéma. Un `VertexFormat` sans troisième argument est entrelacé ; pour position 3 × f32 + UV 2 × f32 + couleur 4 × u8 normalisés, `format.size` vaut 24 octets (exécuté).
*Ce que je garde.* Deux vues créées une fois (`Float32Array` et `Uint32Array`) sur `vertexBuffer.lock()`, puis `unlock(0, quads * 4 * 24)` chaque image : aucun objet créé (exécuté : ≈ 0 octet par image).
*Ce que j'écarte et pourquoi.* `Mesh.setPositions/setColors/update()` chaque image : c'est le chemin de `app.drawLines` (`immediate-batch.js`), qui recopie tout par des itérateurs et recalcule la boîte englobante ; plus lent et moins maîtrisé. `VertexBuffer.setData(data)` : exige un tampon de la taille exacte et renvoie tout.

#### Maillage, instance, tri et culling — PlayCanvas 2.25.0, 2026
`…/src/scene/mesh.js`, `mesh-instance.js`, `layer.js`, `renderer/culler.js`, `renderer/forward-renderer.js`, `platform/graphics/webgl/webgl-graphics-device.js` (lignes 1568 à 1606).
*Ce qu'elle apporte.* `mesh.primitive[0]` est un objet `{ type, base, baseVertex, count, indexed? }` relu à **chaque** dessin (`device.draw(mesh.primitive[style], indexBuffer, …)`), donc changer `count` suffit pour dessiner moins de quads. Le constructeur `new MeshInstance(mesh, material, node)` lit `mesh.vertexBuffer` tout de suite (définitions de shader liées au format) : il faut poser `mesh.vertexBuffer` avant. Le culler garde une instance si `visible` est vrai et que `!drawCall.cull || drawCall._isVisible(camera)` ; `cull = false` évite donc le test de frustum, `visible = false` saute l'instance. Tri des transparents par défaut `SORTMODE_BACK2FRONT` : clé `_drawBucket * 1e9 + distance`, triée en décroissant, la distance venant de `aabb.center` ou d'un `calculateSortDistance` ; un **seau plus grand est dessiné plus tôt**, un seau plus petit par-dessus (défaut 127, 0 à 255). `SORTMODE_MANUAL` trie par `drawOrder` croissant. `layer.addMeshInstances(instances, skipShadowCasters?)` ajoute une instance faite main.
*Ce que je garde.* Deux `MeshInstance` faites main, `cull = false`, `castShadows = false`, `pick = false`, `visible = quads > 0`, dans une couche dédiée triée à la main.
*Ce que j'écarte et pourquoi.* Rester dans `LAYERID_WORLD` avec `drawBucket` : ça marche (exécuté), mais l'ordre entre le lot « sol » et le lot « air » dépendrait des seaux et des centres de boîtes ; la couche dédiée donne un ordre fixe et un interrupteur unique.

#### Mélange, profondeur, décalage — PlayCanvas 2.25.0, 2026
`…/src/scene/materials/material.js` (table `blendModes`, lignes 45 à 55), `platform/graphics/depth-state.js`, `webgl-graphics-device.js` (lignes 2080 à 2090).
*Ce qu'elle apporte.* Facteurs exacts : `BLEND_NORMAL` = (SRC_ALPHA, ONE_MINUS_SRC_ALPHA) avec alpha source ONE ; `BLEND_PREMULTIPLIED` = (ONE, ONE_MINUS_SRC_ALPHA) ; `BLEND_ADDITIVE` = (ONE, ONE) ; `BLEND_ADDITIVEALPHA` = (SRC_ALPHA, ONE). Poser `blendType` rend le matériau transparent (`material.transparent`), donc classé dans la sous-couche transparente. `material.depthBias` et `material.slopeDepthBias` aboutissent à `gl.enable(POLYGON_OFFSET_FILL)` puis `gl.polygonOffset(depthBiasSlope, depthBias)`. `material.cull` vaut `CULLFACE_BACK` par défaut.
*Ce que je garde.* Un seul état : `BLEND_PREMULTIPLIED`, `depthWrite = false`, `depthTest = true`, `cull = CULLFACE_NONE`. Pour le sol : `depthBias = -1`, `slopeDepthBias = -1` (exécuté : supprime tout le z-fighting d'un quad coplanaire).
*Ce que j'écarte et pourquoi.* Deux matériaux `BLEND_NORMAL` + `BLEND_ADDITIVE` : deux appels de dessin de plus et un ordre à gérer entre eux, pour un résultat que le prémultiplié donne en un seul.

#### `ShaderMaterial`, gamma, brouillard — PlayCanvas 2.25.0, 2026
`…/src/scene/materials/shader-material.js`, `scene/shader-lib/programs/shader-generator-shader.js`, `scene/camera-shader-params.js`, `scene/shader-lib/glsl/chunks/common/frag/gamma.js`, `fog.js`, `tonemapping/tonemapping.js`, `platform/graphics/shader-chunks/frag/gles3.js` et `vert/gles3.js`, `scene/renderer/renderer.js` (lignes 153 à 185), `forward-renderer.js` (lignes 55 à 69) ; type `ShaderDesc` (ligne 23259). Usage existant dans le dépôt : `src/stands.ts`.
*Ce qu'elle apporte.* Forme exacte : `{ uniqueName: string, vertexGLSL?, fragmentGLSL?, vertexWGSL?, fragmentWGSL?, attributes?: { [nom]: SEMANTIC_* }, fragmentOutputTypes? }` (l'ancienne forme `vertexCode`/`fragmentCode`/`shaderLanguage` est encore convertie). En WebGL 2 le moteur ajoute `#version 300 es` et des macros : `attribute`, `varying`, `gl_FragColor`, `texture2D` restent utilisables. Uniformes fournis par le moteur si le shader les déclare : `matrix_viewProjection`, `matrix_model`, `matrix_view`, `matrix_viewInverse`, `matrix_projection`, `view_position`, `camera_params`, `uScreenSize`, `exposure`, `fog_color`, `fog_start`, `fog_end`, `fog_density`. Définitions injectées : `GAMMA` (`NONE` ou `SRGB`), `TONEMAP` (`LINEAR`, `FILMIC`, …, `NONE`), `FOG` (`NONE`, `LINEAR`, `EXP`, `EXP2`). Morceaux inclus par `#include "gammaPS"` (`gammaCorrectOutput(vec3)`, `decodeGamma`), `"tonemappingPS"` (`toneMap(vec3)`), `"fogPS"` (`addFog(vec3)`, `getFogFactor()`, variable `dBlendModeFogFactor`). Rien n'est appliqué d'office : sans appel explicite, la sortie n'a ni gamma, ni tonemapping, ni brouillard. `shaderOutputGamma` vaut `GAMMA_SRGB` tant que la cible n'est pas sRGB/HDR : le shader écrit des valeurs d'écran et **le mélange se fait en espace gamma**.
*Ce que je garde.* GLSL seul (le jeu est en WebGL 2). Couleurs de sommet en **couleur d'écran prémultipliée** : en rendu direct le shader les écrit telles quelles (même rendu que le canvas 2D actuel, exécuté) ; sous `#if (GAMMA == NONE)` il les décode, ce qui garde le lot correct si un jour une cible linéaire est utilisée (exécuté sous `CameraFrame` : 188 lu).
*Ce que j'écarte et pourquoi.* WGSL : inutile tant que le moteur tourne en WebGL 2. `toneMap()` : la caméra est en `TONEMAP_LINEAR` et les effets sont des aplats ; l'appeler changerait leurs couleurs.

#### `StandardMaterial` non éclairé — PlayCanvas 2.25.0, 2026
`…/src/scene/materials/standard-material.js` (lignes 928 à 952, 1045 à 1051), `standard-material-options-builder.js`, `scene/shader-lib/glsl/chunks/standard/frag/opacity.js`, `chunks/lit/vert/litMain.js` ; types ligne 36476 et suivantes.
*Ce qu'elle apporte.* Les propriétés existent bien en 2.25 : `useLighting`, `useFog`, `useTonemap`, `useSkybox`, `emissive`, `emissiveMap`, `emissiveVertexColor`, `emissiveVertexColorChannel`, `opacityMap`, `opacityMapChannel`, `opacityVertexColor`, `opacityVertexColorChannel`, `vertexColorGamma` (faux par défaut : couleurs de sommet lues comme linéaires). Les anciens noms `emissiveMapVertexColor` et `opacityMapVertexColor` ne sont plus que des alias.
*Ce que je garde.* Rien pour le lot ; c'est la solution de repli si l'on veut zéro GLSL (exécuté : elle dessine correctement le même maillage en `BLEND_NORMAL`).
*Ce que j'écarte et pourquoi.* Le shader généré passe par toute la chaîne « lit » ; les couleurs de sommet sont linéaires (conversion à faire côté CPU pour retrouver les `#rrggbb` du jeu) ; le mélange « normal + additif dans le même appel » n'est pas exprimable proprement (émission et opacité sont deux canaux séparés).

#### `ParticleSystemComponent` — PlayCanvas 2.25.0, 2026
Types ligne 59046 et commentaire d'en-tête (lignes 58997 à 59044) ; `…/src/scene/particle-system/particle-emitter.js`, `cpu-updater.js`, `gpu-updater.js` ; `webgl-graphics-device.js` (lignes 809 à 811).
*Ce qu'elle apporte.* Un composant = un émetteur = une `MeshInstance`. Méthodes : `reset()`, `play()`, `stop()`, `pause()`, `resume()`, `isPlaying()` ; **aucune méthode d'émission par rafale** à une position donnée : le débit vient de `rate`, `lifetime`, `loop`, la forme de `emitterShape`, et tout le reste de courbes (`Curve`, `CurveSet`) évaluées sur la vie de la particule. Simulation GPU par défaut, CPU si `sort` n'est pas `PARTICLESORT_NONE` ou si `device.supportsGpuParticles` est faux ; en WebGL ce drapeau est faux quand le vendeur démasqué est `ARM` avec un modèle Samsung `SM-…` dans l'agent utilisateur, ou quand le moteur de rendu démasqué correspond à `/\bMali-G52+/`. En mode CPU, `addTime` crée une vue `new Float32Array(this.vertexBuffer.lock())` à chaque image et trie avec une fermeture. `numParticles` est plafonné à `maxTextureSize`. La documentation du type prévient elle-même : « it's not recommended to simulate thousands of particles on them » (à propos des mobiles).
*Ce que je garde.* Rien pour les effets pilotés par événements.
*Ce que j'écarte et pourquoi.* Pour un éclat à l'impact, il faudrait une réserve d'émetteurs repositionnés puis `reset()` + `play()` : un appel de dessin par émetteur actif (exécuté : 6 émetteurs = 6 appels), plus une passe hors écran par émetteur en mode GPU (exécuté : 2 dessins et 2 changements de cible pour un seul émetteur), pas de couleur ni de vitesse par particule décidées par le jeu, pas d'atlas partagé avec les rubans et les décalcomanies.

#### Textures depuis un canvas — PlayCanvas 2.25.0, 2026
`…/src/platform/graphics/texture.js` (constructeur lignes 83 à 115, `setSource` ligne 501, `upload` ligne 605), `webgl/webgl-texture.js`, `constants.js`. Usage existant : `src/pitch.ts` (fonction `texture`).
*Ce qu'elle apporte.* Options vérifiées : `width`, `height`, `format` (`PIXELFORMAT_RGBA8` = 7, `PIXELFORMAT_SRGBA8` = 20), `mipmaps` (vrai par défaut), `premultiplyAlpha` (faux par défaut ; transmis à `UNPACK_PREMULTIPLY_ALPHA_WEBGL`), `flipY`, `minFilter`, `magFilter`, `addressU`, `addressV`, `anisotropy`, `numLevels`. `setSource(canvas)` prend la taille du canvas et envoie tout de suite ; les mipmaps sont générées par `gl.generateMipmap`.
*Ce que je garde.* Atlas blanc (seul l'alpha porte la forme), format linéaire `PIXELFORMAT_RGBA8`, `premultiplyAlpha: true`, mipmaps, filtrage trilinéaire, `ADDRESS_CLAMP_TO_EDGE`.
*Ce que j'écarte et pourquoi.* `PIXELFORMAT_SRGBA8` pour l'atlas : inutile puisque le shader ne lit que l'alpha, et un atlas coloré prémultiplié en sRGB serait décodé de travers sur les bords. Un format à un canal (`PIXELFORMAT_R8`) depuis un canvas : non essayé.

#### `CameraFrame`, bloom, vignette — PlayCanvas 2.25.0, 2026
Types `CameraFrame` (ligne 73042), `Rendering` (ligne 72914), `BloomEffect` (ligne 71947), `VignetteEffect` (ligne 72186) ; `…/src/extras/render-passes/frame-pass-camera-frame.js`.
*Ce qu'elle apporte.* API 2.25 : `new CameraFrame(app, cameraComponent)`, puis `cameraFrame.rendering.{ renderFormats, stencil, renderTargetScale, samples, sceneColorMap, sceneDepthMap, toneMapping, sharpness }`, `cameraFrame.bloom.{ intensity (0 = coupé), blurLevel, threshold, highQuality }`, `cameraFrame.vignette.{ intensity, inner, outer, curvature, color }`, `cameraFrame.update()`, `cameraFrame.destroy()`. La scène est rendue dans une cible hors écran (formats préférés RG11B10F, RGBA16F, RGBA32F ; sans format flottant le bloom se coupe) puis composée en plein écran. Le tonemapping de la caméra n'est plus appliqué, celui de `rendering.toneMapping` le remplace.
*Ce que je garde.* Rien en jeu.
*Ce que j'écarte et pourquoi.* Voir le point 7 de la recommandation : une passe plein écran et une cible hors écran de plus même sans effet, 14 passes de plus pour le bloom sur un petit canevas, anticrénelage à reconfigurer (`rendering.samples`), et bascule du mélange en linéaire qui change l'aspect de tous les matériaux transparents existants.

#### Couches par défaut et résolution — PlayCanvas 2.25.0, 2026
`…/src/framework/app-base.js` (lignes 191 à 203, 640 à 662), `platform/graphics/graphics-device.js` (ligne 572) ; usage existant `src/scene.ts` (lignes 93 à 107).
*Ce qu'elle apporte.* Composition par défaut : World opaque, Depth, Skybox, World transparent, Immediate opaque, Immediate transparent, UI. `LayerComposition` offre `insertTransparent(layer, index)`, `getTransparentIndex(layer)`, `getLayerById(id)`. Le mutateur `maxPixelRatio` ne fait que stocker la valeur : il faut ensuite `app.setCanvasResolution(pc.RESOLUTION_AUTO)` et `app.resizeCanvas(w, h)`, ce que `scene.ts` fait déjà. Le dépôt crée l'application avec `antialias: true, alpha: false` et plafonne déjà la surface à 1,17 million de pixels sur mobile, rapport de pixels 1,42 au plus.
*Ce que je garde.* La même séquence pour le réglage de qualité, appelée rarement.
*Ce que j'écarte et pourquoi.* Changer la résolution à chaque seconde : chaque changement réalloue le tampon d'affichage.

#### Effets actuels du dépôt — Petit Goal, 2026
`src/effects.ts`, `src/trail.ts`, `src/specials/rays.ts`, `src/metrics.ts`, `src/scene.ts`.
*Ce qu'elle apporte.* État des lieux (version lue en début de recherche, avant la réécriture de `effects.ts` par une autre session) : canvas 2D plein écran (`#effects`, rapport de pixels plafonné à 1,5) effacé et redessiné chaque image, avec `shadowBlur`, `globalCompositeOperation = 'lighter'`, projections par `cam.worldToScreen` ; 160 particules au plus dans un tableau d'objets recréé par `filter` ; sillage de 16 points espacés d'au moins 0,24 m, recréé par `trail.map(project)` ; `rays.ts` envoie 24 segments (300 en mesure) par `app.drawLines`. `metrics.ts` range les écarts d'images dans un `number[]` et trie avec une fermeture pour le 95ᵉ centile.
*Ce que je garde.* Les plafonds actuels comme niveau « Économie » (160 particules, 10 à 16 points de sillage) : la refonte ne doit jamais faire moins bien que l'existant.
*Ce que j'écarte et pourquoi.* Les tableaux d'objets, `filter`, `map`, les tuples `[x, y, z]` : chacun alloue à chaque image.

#### B. Web

#### Optimization Guidelines — PlayCanvas, s. d. (consulté le 18 déc. 2026)
https://developer.playcanvas.com/user-manual/optimization/guidelines/
*Ce qu'elle apporte.* Préallouer vecteurs et matrices pour éviter le ramasse-miettes ; viser 100 à 200 appels de dessin sur mobile bas de gamme ; limiter les instances mélangées, qui remplissent plusieurs fois les mêmes pixels ; les effets de post-traitement coûtent cher en remplissage ; ajuster le rapport de pixels à l'exécution selon l'appareil ; couper le culling de frustum quand tout est toujours visible.
*Ce que je garde.* Budget d'appels : les effets doivent tenir en 2 appels. Réglage du rapport de pixels comme dernier levier de qualité.
*Ce que j'écarte et pourquoi.* Les « batch groups » : ils fusionnent des entités de la scène, pas un tampon réécrit chaque image.

#### Particles — PlayCanvas, s. d. (consulté le 18 déc. 2026)
https://developer.playcanvas.com/user-manual/graphics/particles/
*Ce qu'elle apporte.* Pour déclencher par script : couper le démarrage automatique puis appeler `reset()` et `play()` sur le composant. Les particules douces (`depthSoftening`) exigent le rendu de la carte de profondeur par la caméra.
*Ce que je garde.* La confirmation qu'un déclenchement relance un émetteur entier.
*Ce que j'écarte et pourquoi.* Les particules douces : une carte de profondeur de scène en plus, hors budget mobile.

#### Modern Post Processing (CameraFrame) — PlayCanvas, s. d. (consulté le 18 déc. 2026)
https://developer.playcanvas.com/user-manual/graphics/posteffects/cameraframe/
*Ce qu'elle apporte.* `CameraFrame` est présenté comme la voie principale du post-traitement (HDR, effets intégrés) ; `renderTargetScale` (0,1 à 1) rend la scène et les effets à résolution réduite puis étire ; chaque réglage se termine par `cameraFrame.update()`. La page ne donne aucun conseil propre aux mobiles.
*Ce que je garde.* `renderTargetScale` comme piste si un jour un post-traitement devient souhaitable sur ordinateur.
*Ce que j'écarte et pourquoi.* L'activer en jeu sur téléphone (voir recommandation 7).

#### HDR Rendering / Linear Workflow — PlayCanvas, s. d. (consulté le 18 déc. 2026)
https://developer.playcanvas.com/user-manual/graphics/linear-workflow/hdr-rendering/
*Ce qu'elle apporte.* Hors cible sRGB, l'encodage gamma est fait dans le shader ; avec `CameraFrame`, le mélange alpha se fait en espace linéaire HDR et les matériaux transparents peuvent changer d'intensité ; le bloom HDR demande un format flottant affichable et des émissifs très intenses.
*Ce que je garde.* L'explication de l'essai local : en rendu direct, le mélange est en espace d'écran.
*Ce que j'écarte et pourquoi.* Rien.

#### Shaders (ShaderMaterial) — PlayCanvas, s. d. (consulté le 18 déc. 2026)
https://developer.playcanvas.com/user-manual/graphics/shaders/
*Ce qu'elle apporte.* Description `uniqueName` + sources + `attributes` ; GLSL natif en WebGL 2, WGSL conseillé pour WebGPU ; préprocesseur avec `#include "nom"` ; `gammaPS`, `tonemappingPS`, `fogPS` fournissent `gammaCorrectOutput()`, `toneMap()`, `addFog()` ; ordre conseillé : couleur linéaire, brouillard, tonemapping, gamma.
*Ce que je garde.* Les trois inclusions, concordantes avec le code local.
*Ce que j'écarte et pourquoi.* `transformCoreVS` : le lot écrit des positions monde, pas besoin de matrice de modèle, de skinning ni d'instanciation.

#### Arm GPU Best Practices Developer Guide, révision 3.4 — Arm, 2025
https://documentation-service.arm.com/static/67a62b17091bfc3e0a947695 (lu jusqu'à la section 5.2, le reste dépassait la fenêtre de lecture)
*Ce qu'elle apporte.* Opaques d'abord, d'avant en arrière, mélange coupé ; transparents ensuite, d'arrière en avant. Le mélange fait échouer l'élimination des fragments cachés (Forward Pixel Kill). `discard`, alpha-to-coverage et écriture de profondeur dans le shader forcent le test de profondeur tardif. Hypothèse de budget : surdessin moyen de 2,5. Moins de 500 appels de dessin environ par image en OpenGL ES. Ne pas modifier un tampon encore référencé par des dessins en attente ; ne pas modifier le contenu des tampons d'indices. Mipmaps conseillées en 3D. Éviter les passes de profondeur préalables.
*Ce que je garde.* Pas de `discard` dans le shader des effets : mélange seul. Tampon d'indices statique. Un seul envoi de sommets par lot et par image, avant le dessin. Budget de surdessin chiffré.
*Ce que j'écarte et pourquoi.* `glMapBufferRange` non synchronisé : PlayCanvas n'expose que `bufferSubData`.

#### Post-processing Effects on Mobile: Optimization and Alternatives — Arm Community, 2018
https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/post-processing-effects-on-mobile-optimization-and-alternatives
*Ce qu'elle apporte.* Sur un GPU à tuiles, relire une scène déjà rendue oblige à l'écrire en mémoire principale puis à la relire ; le flou est le pire cas. Chiffres d'un jeu réel : bloom ≈ 3 ms par image ; faux bloom cuit dans une texture ou porté par un plan face caméra : moins de 1 ms ; passer le terrain de 1080p à 720p : de 9,3 ms à environ 5 ms.
*Ce que je garde.* Le faux halo par sprite face caméra à la place du bloom.
*Ce que j'écarte et pourquoi.* Le bloom cuit dans les textures de matériau : sans rapport avec des effets dynamiques.

#### Hidden Surface Removal in Mali GPUs — Arm Community, s. d.
https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/hidden-surface-graphics-removal-methods-in-mali-gpus
*Ce qu'elle apporte.* Test de profondeur précoce avant le shader, tardif après ; `discard` conditionnel, couverture ou profondeur modifiées par le shader imposent le test tardif et coupent les mécanismes d'élimination ; les très petits triangles alourdissent les files internes.
*Ce que je garde.* Alpha-blend plutôt qu'alpha-test pour les sprites ; pas de particules de moins de 3 ou 4 pixels.
*Ce que j'écarte et pourquoi.* Rien.

#### The Mali GPU: An Abstract Machine, Part 2 – Tile-based Rendering — Arm Community, s. d.
https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/the-mali-gpu-an-abstract-machine-part-2---tile-based-rendering
*Ce qu'elle apporte.* Deux temps : géométrie de toute l'image rangée par tuiles de 16 × 16 pixels, puis ombrage tuile par tuile dans une mémoire locale. Le mélange y est rapide en lui-même puisque la couleur de destination est déjà dans la tuile.
*Ce que je garde.* Le coût du mélange n'est pas l'opération mais le **nombre de fragments ombrés** : c'est la surface des sprites qu'il faut plafonner, pas leur nombre.
*Ce que j'écarte et pourquoi.* Rien.

#### Adreno GPU on Mobile: Best Practices — Qualcomm, s. d. (consulté le 18 déc. 2026)
https://docs.qualcomm.com/doc/80-78185-2/topic/mobile_best_practices.html (lu sur les 100 000 premiers caractères)
*Ce qu'elle apporte.* Préférer le mélange alpha à `discard` ; `discard` coupe le rejet précoce et peut couper le Z basse résolution ; le Z basse résolution est aussi coupé par le mélange. Regrouper les mises à jour d'un tampon de sommets avant tout dessin qui l'utilise, sinon le pilote peut garder plusieurs copies. Sur l'anticrénelage : « MSAAx2 is likely to be practically free ». Triangles idéalement d'au moins 4 pixels et pas beaucoup plus grands qu'une tuile.
*Ce que je garde.* Même conclusion que chez Arm : mélange sans `discard`, un envoi par lot, sprites petits.
*Ce que j'écarte et pourquoi.* Les conseils Vulkan (sous-passes) : sans objet en WebGL.

#### Optimize performance and graphics for Adreno GPU for low power gaming — Qualcomm, 2025
https://www.qualcomm.com/developer/blog/2025/08/optimize-performance-and-graphics-for-adreno-gpu-low-power-gaming
*Ce qu'elle apporte.* Sous contrainte thermique, réduire d'abord le post-traitement non essentiel, puis les particules et l'éclairage dynamique, plutôt que laisser chuter le débit ; mesurer au moins 10 minutes de jeu continu sur de vrais appareils.
*Ce que je garde.* L'ordre de dégradation, et la durée de mesure pour la recette sur téléphone.
*Ce que j'écarte et pourquoi.* Les outils Snapdragon : hors navigateur.

#### Building a Million Particle System — Lutz Latta, Game Developer, 2004
https://gamedeveloper.com/programming/building-a-million-particle-system
*Ce qu'elle apporte.* Deux familles : particules **sans état** (position calculée par une fonction fermée des valeurs de départ et du temps, pas de réaction à l'environnement, adaptées aux petits effets comme éclats et étincelles) et particules **à état** (positions et vitesses dans des textures, intégration itérative). Limite citée pour le CPU de l'époque : environ 10 000 particules, le transfert vers le GPU étant le goulot.
*Ce que je garde.* L'ordre de grandeur : 200 à 600 particules sont très loin du seuil où le GPU devient nécessaire.
*Ce que j'écarte et pourquoi.* Les particules sans état dans le shader de sommets : elles obligent à garder un tampon de valeurs de départ et un attribut de temps, interdisent le rebond au sol et le freinage par événement, et n'économisent ici que ≈ 50 µs de CPU (essai local).

#### Billboards — opengl-tutorial.org, s. d.
http://www.opengl-tutorial.org/intermediate-tutorials/billboards-particles/billboards/
*Ce qu'elle apporte.* Coin = centre + droite caméra × (x × taille) + haut caméra × (y × taille) ; variante à taille d'écran fixe (décalage après projection) ; variante verticale (axe haut du monde fixe).
*Ce que je garde.* La formule sphérique, avec rotation dans le plan écran ; la variante verticale pour d'éventuels panneaux debout.
*Ce que j'écarte et pourquoi.* La taille d'écran fixe : les effets doivent rapetisser avec la distance comme le reste du terrain.

#### Particles / Instancing — opengl-tutorial.org, s. d.
http://www.opengl-tutorial.org/intermediate-tutorials/billboards-particles/particles-instancing/
*Ce qu'elle apporte.* Réserve de taille fixe avec réutilisation des cases mortes ; émission proportionnelle au temps mais plafonnée pour qu'une image longue ne crache pas une rafale ; envoi par image du seul nombre de particules vivantes ; tri d'arrière en avant pour le mélange ; le remplissage est la vraie limite, d'où le conseil de rogner les quads sur la zone opaque.
*Ce que je garde.* Réserve fixe, plafond d'émission par image, envoi partiel.
*Ce que j'écarte et pourquoi.* L'instanciation : pour 600 quads elle n'économise que de la bande passante mémoire (≈ 58 Ko par image ici) et complique le mélange avec les rubans, qui ne sont pas des quads identiques. Le tri par particule : inutile avec des couleurs prémultipliées proches et de l'additif.

#### Ribbon/billboard trails (fil de forum) — GameDev.net, s. d.
https://www.gamedev.net/forums/topic/523540-ribbonbillboard-trails/5092233/
*Ce qu'elle apporte.* Méthode : garder les N dernières positions, deux sommets par point, côté = produit vectoriel de la direction du segment et d'un vecteur de vue. Défauts constatés avec la direction de vue globale : le ruban disparaît vu dans l'axe et se froisse dans les virages. Correction qui a marché pour l'auteur : croiser avec la direction **du point vers la caméra**.
*Ce que je garde.* Côté = tangente × (œil − point), tangente moyennée entre voisins (essai local : raccords exacts entre segments, pas de valeur invalide dans l'axe).
*Ce que j'écarte et pourquoi.* Le calcul dans le shader de sommets : il faudrait un second format de sommets et un second matériau.

#### Trail Renderer — Unity Manual, 6000.7, s. d.
https://docs.unity.com/en-us/engine/6000.7/manual/visual-effects/lines-trails-billboards/rendering-trails/class-trail-renderer
*Ce qu'elle apporte.* Les réglages utiles d'un sillage : distance minimale entre points, durée de vie d'un point, courbe de largeur échantillonnée à chaque sommet, alignement face caméra, modes de texture (étirée une fois, répétée selon la longueur, répartie par segment), sommets d'angle et d'extrémité pour arrondir.
*Ce que je garde.* Le vocabulaire du catalogue : `minDistance`, `life`, `width`, `taper`, texture étirée de la queue à la tête.
*Ce que j'écarte et pourquoi.* Les sommets d'angle et de bout : l'extrémité effilée à largeur nulle et un sprite rond à la tête suffisent.

#### Premultiplied alpha — Shawn Hargreaves, 2009
https://www.shawnhargreaves.com/blog/premultiplied-alpha.html
*Ce qu'elle apporte.* Équation classique `src.rgb × src.a + dst × (1 − src.a)` contre prémultipliée `src.rgb + dst × (1 − src.a)` ; le filtrage de texture et le mélange commutent en prémultiplié, d'où l'absence de liseré sombre ; alpha nul avec couleur non nulle donne un ajout pur : le prémultiplié « is a superset of both conventional and additive blending ».
*Ce que je garde.* Tout : c'est le fondement du lot unique.
*Ce que j'écarte et pourquoi.* Rien.

#### Improved Alpha-Tested Magnification for Vector Textures and Special Effects — Chris Green (Valve), SIGGRAPH 2007
https://steamcdn-a.akamaihd.net/apps/valve/2007/SIGGRAPH2007_AlphaTestedMagnification.pdf
*Ce qu'elle apporte.* Champ de distance signé calculé depuis une image binaire haute résolution (4096² vers 64²), bord à 0,5 ; rendu par seuil ou `smoothstep` ; reste net à l'agrandissement ; arrondit les coins vifs ; contour, lueur et ombre portée par simple seuillage.
*Ce que je garde.* Rien dans la première version.
*Ce que j'écarte et pourquoi.* Les formes sont dessinées par Canvas 2D à la taille d'usage et les grands cercles sont faits en géométrie (rubans) : pas d'agrandissement à compenser. Le champ de distance demanderait un générateur, un second chemin dans le shader et des dérivées d'écran.

#### WebGL best practices — MDN, s. d. (consulté le 18 déc. 2026)
https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices
*Ce qu'elle apporte.* Regrouper les dessins, l'atlas servant à ne pas couper les lots ; mipmaps (≈ 33 % de mémoire en plus) dès qu'une texture est vue réduite ; réduire le tampon d'affichage et garder la taille CSS pour gagner en remplissage ; préférer RGBA8 ; ne pas appeler `getError`, `getParameter` ni `readPixels` en production (allers-retours bloquants) ; prévoir des réglages de qualité ; conseil général : « Avoid alpha:false, which can be expensive ».
*Ce que je garde.* Atlas unique en RGBA8 avec mipmaps ; lecture de `UNMASKED_RENDERER_WEBGL` une seule fois (le moteur la fait déjà à la création).
*Ce que j'écarte et pourquoi.* Revenir sur `alpha: false` dans `scene.ts` : hors du périmètre des effets, à mesurer sur appareil avant d'y toucher.

#### WebGLRenderingContext.pixelStorei() — MDN, s. d.
https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/pixelStorei
*Ce qu'elle apporte.* `UNPACK_PREMULTIPLY_ALPHA_WEBGL` multiplie l'alpha dans les canaux de couleur à l'envoi, faux par défaut ; `UNPACK_FLIP_Y_WEBGL` retourne l'image.
*Ce que je garde.* `premultiplyAlpha: true` sur la texture d'atlas.
*Ce que j'écarte et pourquoi.* Rien.

#### WebGLRenderingContext.polygonOffset() — MDN, s. d.
https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/polygonOffset
*Ce qu'elle apporte.* `factor` met à l'échelle un décalage variable (selon la pente), `units` un décalage constant dépendant de l'implémentation ; il faut activer `POLYGON_OFFSET_FILL` ; le décalage s'applique avant le test et l'écriture de profondeur.
*Ce que je garde.* `slopeDepthBias` (factor) et `depthBias` (units) à −1 tous les deux pour le lot « sol ».
*Ce que j'écarte et pourquoi.* De grandes valeurs : elles feraient passer les décalcomanies devant les pieds des joueurs.

#### Depth Precision Visualized — NVIDIA Developer, s. d.
https://developer.nvidia.com/content/depth-precision-visualized
*Ce qu'elle apporte.* Le tampon de profondeur stocke une fonction de 1/z : la précision s'entasse près du plan proche et se raréfie au loin ; plus le plan proche est près, plus c'est déséquilibré ; le Z inversé en flottant corrige presque tout.
*Ce que je garde.* La raison pour laquelle un simple décollement ne suffit pas partout : avec `nearClip = 0,18` la marge au fond du terrain dépend du nombre de bits du tampon.
*Ce que j'écarte et pourquoi.* Le Z inversé : réglage global du rendu, hors périmètre.

#### Static Memory JavaScript with Object Pools — Colt McAnlis, web.dev, 2013
https://web.dev/articles/speed-static-mem-pools
*Ce qu'elle apporte.* La courbe en dents de scie de la mémoire trahit un fort roulement d'objets ; le ramasse-miettes passe quand il veut et bloque l'exécution ; remède : tout allouer au démarrage et réutiliser, une réserve par type d'objet très sollicité, dimensionnée d'après le pic mesuré ; contreparties : démarrage plus long, mémoire jamais rendue.
*Ce que je garde.* Réserves dimensionnées au plafond du niveau « Élevée », créées au chargement.
*Ce que j'écarte et pourquoi.* Les réserves d'**objets** : des tableaux typés en structure de tableaux font mieux (pas d'objet du tout, essais locaux).

#### v8.getHeapStatistics() — Node.js, documentation, s. d.
https://nodejs.org/api/v8.html
*Ce qu'elle apporte.* Champs documentés (`total_heap_size`, `used_heap_size`, `malloced_memory`, `external_memory`, …) et, dans la version en ligne, `total_allocated_bytes` (octets alloués depuis la création de l'isolat). `v8.setFlagsFromString` existe mais changer des options après le démarrage est déconseillé.
*Ce que je garde.* Rien directement.
*Ce que j'écarte et pourquoi.* `total_allocated_bytes` : **absent de Node 22.23.5** (exécuté : le champ n'est pas renvoyé), alors que le dépôt exige Node ≥ 22.22. Le test doit s'appuyer sur `process.memoryUsage().heapUsed` et sur les événements `gc` de `perf_hooks`.

#### Performance.measureUserAgentSpecificMemory() — MDN, s. d.
https://developer.mozilla.org/en-US/docs/Web/API/Performance/measureUserAgentSpecificMemory
*Ce qu'elle apporte.* Estimation de la mémoire de la page ; exige un contexte sécurisé et l'isolation d'origine croisée ; expérimentale ; pensée pour des échantillons espacés au hasard sur une session, valeurs non comparables entre navigateurs.
*Ce que je garde.* Rien.
*Ce que j'écarte et pourquoi.* Asynchrone, lourde, soumise à des en-têtes d'isolation que le site n'a pas : inutilisable pour compter des allocations par image.

#### Allocation timeline (Memory panel) — Chrome DevTools, s. d.
https://developer.chrome.com/docs/devtools/memory-problems/allocation-profiler
*Ce qu'elle apporte.* Profil « Allocations on timeline » : barres bleues = objets encore vivants à la fin, grises = alloués puis ramassés ; on sélectionne un intervalle pour voir quels constructeurs ont alloué.
*Ce que je garde.* L'outil de diagnostic à la main quand le test Node échoue : une image de jeu ne doit montrer aucune barre venant de `src/vfx/`.
*Ce que j'écarte et pourquoi.* En faire un test automatique : trop fragile.

#### Navigator.deviceMemory, Navigator.hardwareConcurrency, WEBGL_debug_renderer_info, requestAnimationFrame — MDN, s. d.
https://developer.mozilla.org/en-US/docs/Web/API/Navigator/deviceMemory · https://developer.mozilla.org/en-US/docs/Web/API/Navigator/hardwareConcurrency · https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_debug_renderer_info · https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame
*Ce qu'elle apporte.* `deviceMemory` : puissance de deux arrondie et bornée, non standard, contexte sécurisé, pas partout. `hardwareConcurrency` : nombre de processeurs logiques, que le navigateur peut minorer. `WEBGL_debug_renderer_info` : chaînes vendeur et moteur de rendu, parfois indisponibles selon les réglages de confidentialité. `requestAnimationFrame` suit la fréquence de l'écran (60, 75, 120, 144 Hz), s'arrête en arrière-plan, et son horodatage a au moins 1 ms de précision.
*Ce que je garde.* Ces indices ne servent qu'à choisir le **niveau de départ** ; la mesure du débit décide ensuite. Les seuils doivent tenir compte d'un écran à plus de 60 Hz et ignorer les retours d'onglet.
*Ce que j'écarte et pourquoi.* Une base de modèles de GPU : invérifiable ici et vite périmée.

#### PerformanceMonitor — pmndrs/drei, s. d.
https://drei.docs.pmnd.rs/performances/performance-monitor
*Ce qu'elle apporte.* Moyenne du débit sur des fenêtres de 250 ms, 10 fenêtres gardées, action quand 75 % d'entre elles sortent d'une bande [bas, haut] ; facteur de qualité de 0 à 1 par pas de 0,1 ; compteur d'allers-retours (`flipflops`) qui, atteint, fige une qualité de repli.
*Ce que je garde.* Bande morte entre seuil de baisse et seuil de hausse, et verrouillage après deux allers-retours.
*Ce que j'écarte et pourquoi.* Le facteur continu : trois niveaux nommés suffisent et se testent.

#### SceneOptimizer — Babylon.js, s. d.
https://doc.babylonjs.com/features/featuresDeepDive/scene/sceneOptimizer
*Ce qu'elle apporte.* Cible de 60 images/s vérifiée toutes les 2 secondes ; optimisations appliquées par priorité croissante jusqu'à atteindre la cible : d'abord ombres et fusion de maillages, puis post-traitements et particules, puis taille des textures, enfin l'échelle de rendu ; un mode inverse remonte la qualité.
*Ce que je garde.* L'échelle de dégradation : ce qui se voit le moins d'abord, la résolution en dernier.
*Ce que j'écarte et pourquoi.* Couper toutes les particules d'un coup : on réduit des plafonds, on ne supprime pas la lisibilité du jeu.

#### Math for Game Programmers: Juicing Your Cameras With Math — Squirrel Eiserloh (SMU Guildhall), GDC 2016
http://www.mathforgameprogrammers.com/gdc2016/GDC2016_Eiserloh_Squirrel_JuicingYourCameras.pdf (diapositives ; fiche de la session : https://gdcvault.com/play/1023146/Math-for-Game-Programmers-Juicing)
*Ce qu'elle apporte.* Un niveau de « trauma » entre 0 et 1 ; les événements en ajoutent (exemples : +0,2, +0,5) ; il décroît linéairement ; secousse = trauma² ou trauma³ ; en 2D : angle = angleMax × secousse × aléa, décalage = décalageMax × secousse × aléa ; en 3D : lacet, tangage, roulis chacun avec son maximum ; appliquer à une copie de la caméra faite à chaque image. En 3D la translation est jugée très mauvaise et la rotation agréable. Conseil central : « Use Perlin noise for shakes », une graine par axe, ce qui donne un mouvement lisse, qui suit la pause et le ralenti, de fréquence réglable et rejouable. Aucune valeur maximale n'est recommandée.
*Ce que je garde.* Le modèle entier, en rotation surtout, avec un bruit continu fonction du temps de rendu.
*Ce que j'écarte et pourquoi.* La translation comme composante principale : en vue de dessus elle déplace tout le terrain ; je la limite à quelques centimètres.

#### 2D Screen Shake (exemple) — Bevy, s. d.
https://bevy.org/examples/camera/2d-screen-shake/
*Ce qu'elle apporte.* Une mise en œuvre commentée du modèle d'Eiserloh : décroissance 0,5 par seconde, exposant 2, angle maximal 10°, décalage maximal 20 px, vitesse du bruit 20, +0,4 par événement, trauma borné à [0, 1] ; trois lectures du même bruit décalées de 0, 100, 200 ; la transformation d'origine est sauvegardée puis restaurée pour que la secousse ne fuie pas dans la logique.
*Ce que je garde.* La structure (ajout borné, bruit décalé par axe, restauration) et l'ordre de grandeur de la fréquence.
*Ce que j'écarte et pourquoi.* Les amplitudes : 10° et 20 px conviennent à une démonstration 2D, pas à une caméra de match qu'il faut continuer à lire.

---

### Recommandation d'architecture

Les chiffres ci-dessous sont des **choix** tirés des sources et des essais, pas des mesures sur téléphone ; ils sont à valider sur un Android de milieu de gamme.

#### 1. Un lot dynamique maison, pas le `ParticleSystemComponent`

- `src/vfx/` possède **deux lots** de quads réécrits chaque image, qui partagent un format de sommets, un shader et un atlas :
  - lot **sol** (décalcomanies : anneaux de passe, cibles, traces, craie du tutoriel) : 256 quads au plus, matériau cloné avec `depthBias = -1` et `slopeDepthBias = -1`, quads à y = +0,012 m ;
  - lot **air** (rubans, particules, halos) : 1 024 quads au plus.
- **Appels de dessin : 2 pour tous les effets**, quel que soit leur nombre (0 quand rien ne vit). Aucun changement de texture entre les deux.
- Format : position 3 × f32, UV 2 × f32, couleur 4 × u8 normalisés = **24 octets par sommet**, 96 par quad. Mémoire : 98 304 + 24 576 octets de sommets, 12 288 + 3 072 octets d'indices `UINT16` statiques.
- État unique : `BLEND_PREMULTIPLIED`, `depthWrite = false`, `depthTest = true`, `cull = CULLFACE_NONE`. La couleur de sommet est une **couleur d'écran prémultipliée** : `rgb = #rrggbb × alpha`, `a = alpha × (1 − additif)`. `additif = 1` donne un ajout pur, 0 un recouvrement normal, entre les deux un mélange.
- Couche dédiée « Vfx », transparente, `SORTMODE_MANUAL`, insérée juste après `World` transparent ; `drawOrder` 0 pour le sol, 1 pour l'air. L'ordre dans un lot est l'ordre d'écriture : rubans, puis particules, puis halos. Pas de tri par particule.
- Le `ParticleSystemComponent` est écarté : pas d'émission par rafale, un appel (et en mode GPU une passe hors écran) par émetteur, pas de contrôle par particule.

#### 2. Particules sur le CPU, à état, en structure de tableaux

- 200 à 600 particules coûtent ≈ 50 µs par image sur un processeur de bureau (essai) ; même à dix fois plus sur téléphone, c'est 3 % d'une image. Ni GPU ni particules « sans état » ne se justifient ; l'état permet le rebond au sol et le freinage.
- La simulation des particules tourne **au rendu** (dt de rendu), pas dans la boucle à 120 Hz du match : elle ne touche pas au déterminisme des journaux. Les événements du match (`m.events`) déclenchent les émissions.
- **Plafonds par qualité** (Économie / Moyenne / Élevée) :

| | Économie | Moyenne | Élevée |
|---|---|---|---|
| Particules vivantes | 160 | 320 | 600 |
| Points par ruban (4 rubans au plus) | 10 | 16 | 24 |
| Quads du lot sol | 64 | 128 | 256 |
| Halos additifs simultanés | 2 | 3 | 4 |
| Rayon maximal d'un halo (pixels d'écran) | 92 | 108 | 120 |
| Surface additive ou translucide large, par image | 6 % du canevas | 12 % | 20 % |
| Facteur sur l'échelle de rendu actuelle | 0,8 | 0,9 | 1 |

  Sur le plafond mobile actuel de 1,17 million de pixels, 6 %, 12 % et 20 % font environ 70 000, 140 000 et 234 000 pixels. Le niveau Économie reprend les plafonds d'aujourd'hui (160 particules).
- Une particule reste petite : rayon moyen de 14 pixels d'écran au plus (600 × 28² ≈ 470 000 pixels, soit 0,4 fois l'écran dans le pire cas). Surdessin dû aux effets dans le pire cas théorique : **≈ +0,6 écran en Élevée** (0,4 de particules + 0,2 de halos) et **≈ +0,2 en Économie** (160 × 28² ≈ 125 000 pixels + 6 % de halos), à comparer à l'hypothèse de 2,5 d'Arm pour l'image entière.
- Formes **pleines au centre, bord doux étroit** : un grand dégradé transparent coûte autant de fragments qu'un disque plein et ne se voit presque pas. Pas de `discard` (Arm et Qualcomm) ; le mélange seul.
- Émission plafonnée par image (une image longue ne doit pas cracher une rafale) et refusée quand la réserve est pleine : on ne recycle pas une particule vivante.

#### 3. Rubans, décalcomanies, billboards

- **Ruban** : historique en anneau de N points (`Float32Array`), nouveau point quand la tête a avancé de `minDistance` (0,24 m aujourd'hui), le dernier point suit la tête entre-temps, expiration par âge. Un quad par segment ; côté du point = tangente moyenne × (œil − point), normalisé ; si le produit est nul on reprend le côté précédent, s'il s'inverse on le retourne. Largeur = `width × t^taper`, t allant de 0 à la queue à 1 à la tête ; U de 0 à 1 le long du ruban, V en travers. Un sprite rond coiffe la tête.
- **Cercles et arcs au sol** (anneau du receveur, jauge) : des rubans à plat (24 à 32 segments) plutôt qu'une grande case d'atlas : nets à toute taille, sans champ de distance.
- **Décalcomanie** : quad à plat à y = +0,012 m dans le lot sol. Le décalage de profondeur supprime le z-fighting même à hauteur nulle (essai) ; le petit décollement couvre un pilote qui appliquerait mal le décalage.
- **Billboard sphérique** : centre ± droite × r ± haut × r, tourné dans le plan écran. **Aligné sur la vitesse** : axe long = vitesse normalisée × demi-longueur, axe court = vitesse × (œil − position) normalisé × demi-largeur ; rien n'est écrit si la vitesse pointe vers l'œil.

#### 4. Atlas

- **Un atlas de 512 × 512, `PIXELFORMAT_RGBA8`, généré au chargement par Canvas 2D** : 0 octet ajouté au poids du jeu, ≈ 1,4 Mo de mémoire GPU avec mipmaps.
- Grille de base 64 px (64 cases), formes dessinées dans 48 px, soit **8 px de marge transparente** autour de chaque forme ; quelques cases de 128 px pour le halo et la poussière. UV rentrés d'un demi-texel.
- Formes **blanches**, la teinte vient du sommet ; le shader ne lit que l'alpha. Conséquences : pas de bavure de couleur entre cases, seulement de la transparence ; le format linéaire convient ; `premultiplyAlpha: true` évite la perte de précision d'un aller-retour non prémultiplié.
- Mipmaps et filtrage trilinéaire : les particules font 8 à 40 px à l'écran pour 48 px de source.
- Pas de champ de distance dans la première version.

#### 5. Zéro allocation : ce que les essais imposent

- **Portée honnête de l'objectif** : le moteur alloue lui-même environ 6 Ko par image rendue (essai Chrome, scène presque vide). « Aucune allocation » ne peut donc s'exiger que du code de `src/vfx/`, et se vérifie hors navigateur.
- Règles tirées des mesures :
  1. Tout l'état flottant vit dans des `Float32Array` / `Float64Array` créés au chargement (réserve, anneaux, horloge, paramètres d'émission, caméra recopiée).
  2. **Aucun flottant en argument ni en valeur de retour** d'une fonction appelée dans une boucle chaude : V8 le met en boîte sur le tas dès que la fonction n'est pas intégrée. Mesuré : `billboard(...)` → `quad(17 nombres)` alloue des Mo par fenêtre de 2 minutes ; la même logique écrite directement dans les vues du tampon alloue 0. Les entiers courts, booléens et objets passent sans coût.
  3. Pas de flottant dans une variable capturée par une fermeture (`let x = 0.5` modifiée par une fonction interne) : mesuré ≈ 6 octets par écriture. Une propriété d'objet flottante, elle, n'a pas alloué dans cet essai, mais les tableaux typés restent plus sûrs.
  4. Pas de `map`, `filter`, `forEach`, `for…of`, déstructuration, littéral `[x, y, z]` ou `{…}`, gabarit de chaîne, `Array.prototype.sort` avec fermeture dans une image. Mesuré : `forEach` avec fermeture et `for…of` déclenchent des dizaines de ramasse-miettes en 2 minutes ; la déstructuration est parfois éliminée par le compilateur, donc imprévisible.
  5. `Float32Array.prototype.sort()` sans comparateur n'alloue pas (essai) : utilisable pour le centile.
  6. Le code froid alloue toujours : pendant les premières secondes (avant optimisation par V8) chaque opération flottante crée un objet. Le test doit donc chauffer puis juger le régime établi.
- **Test « aucune allocation pendant 2 minutes de match »** (Node, `--expose-gc`) : une fonction `tick(t)` appelée 14 400 fois par fenêtre, **trois fenêtres** de 2 minutes ; avant chacune `gc()` deux fois ; on relève `process.memoryUsage().heapUsed` avant et après et le nombre d'événements `gc` (`PerformanceObserver`, `entryTypes: ['gc']`). On exige de la **dernière** fenêtre : 0 ramasse-miettes et moins de 16 Ko de croissance (le bruit de la mesure est de 3 à 4 Ko). Vérifié : ce test passe sur le code de référence et échoue pour une fuite de 16 octets tous les 8 pas. Le script `npm test` doit recevoir `--expose-gc`, sinon le test se saute.
- Le lot peut être créé sous `NullGraphicsDevice` en Node (essai) : le test couvre donc aussi l'écriture dans le vrai `VertexBuffer`.

#### 6. Qualité Auto / Élevée / Économie

- Trois niveaux internes (tableau ci-dessus). « Élevée » et « Économie » fixent le niveau ; « Auto » laisse un régulateur choisir.
- **Mesure** : écart entre deux `requestAnimationFrame`, rangé dans un anneau de 120 valeurs (`Float32Array`) ; à chaque fenêtre pleine (≈ 2 s) : moyenne et 95ᵉ centile par copie puis `sort()`.
- **Hystérésis** (cible 16,7 ms) : fenêtre mauvaise si moyenne > 18,5 ms ou 95ᵉ centile > 25 ms ; bonne si moyenne < 17,2 ms et 95ᵉ centile < 19 ms ; entre les deux, rien. Baisse après 2 fenêtres mauvaises de suite (≈ 4 s), hausse après 8 bonnes de suite (≈ 16 s), 2 fenêtres de repos après tout changement, **verrouillage au niveau bas après 2 allers-retours**. On jette les écarts nuls, supérieurs à 250 ms, et tout ce qui arrive onglet caché.
- **Ordre de dégradation** : plafonds de particules et de halos, puis longueur des rubans et décalcomanies, enfin l'échelle de rendu (le seul levier qui réalloue le tampon d'affichage).
- **Niveau de départ** : Élevée sur ordinateur, Moyenne sur mobile, Économie si `navigator.deviceMemory <= 2` ou `navigator.hardwareConcurrency <= 4` sur mobile ; le dernier niveau stable est mémorisé (`localStorage`). `app.graphicsDevice.unmaskedRenderer` n'est qu'un indice de journal.
- `metrics.ts` peut reprendre cet anneau : il n'allouera plus.

#### 7. Post-traitement : écarté en jeu

- `CameraFrame` sans aucun effet coûte déjà une cible hors écran flottante et une composition plein écran ; le bloom ajoute 14 passes sur un canevas de 256 px (davantage de niveaux à la résolution d'un téléphone, chacun plus petit que le précédent) ; l'anticrénelage du canevas ne s'applique plus à la scène (`rendering.samples` à régler) ; le mélange passe en linéaire, ce qui modifie tous les transparents déjà réglés. Arm chiffre un bloom de jeu réel à ≈ 3 ms par image.
- À la place : **faux halo** = sprite additif de l'atlas (case de 128 px, dégradé radial), compté dans le budget de surface ci-dessus. **Vignette** : dégradé CSS fixe par-dessus le canevas, ou rien en Économie.
- `CameraFrame` reste envisageable hors match (écran titre, photo) sur ordinateur.

#### 8. Secousse de caméra

- Trauma ∈ [0, 1] ; +0,2 pour un choc léger (tacle, poteau), +0,5 pour un choc fort (but, frappe chargée), borné à 1.
- Secousse = trauma² ; décroissance linéaire de 1,4 par seconde (un choc fort s'éteint en 0,36 s).
- Sortie : lacet ±0,7°, tangage ±0,5°, roulis ±0,9°, décalage ±0,04 m, chacun = maximum × secousse × bruit(temps × 22 + graine de l'axe). Ces amplitudes sont une **proposition de départ**, pas une valeur tirée de la conférence.
- Bruit de valeur 1D lissé (interpolation quintique entre deux hachages entiers), fonction du **temps de rendu** : il se fige en pause et ralentit avec le ralenti.
- Appliquée à la pose de la caméra **après** le cadrage logique et retirée avant le calcul suivant ; jamais pendant la visée d'un penalty ; ×0,25 (ou 0) quand `prefers-reduced-motion` est actif, comme le fait déjà `scene.ts` pour d'autres effets. La secousse existante de `src/shootout/direction` est à fondre dans ce modèle.
- Limites : la rotation déplace davantage les objets lointains ; garder les amplitudes sous 1° pour que les repères au sol restent lisibles ; ne pas cumuler avec la variation de champ de `rays.ts` au-delà de ces bornes.

---

### Extraits vérifiés PlayCanvas 2.25

Tous les extraits ci-dessous compilent avec `tsc --strict` contre `node_modules/playcanvas/build/playcanvas.d.ts` (sans `skipLibCheck`). Ceux marqués « exécuté » ont tourné dans Chrome (WebGL 2) ou dans Node. Ils sont dans un dossier d’essais jetable, non versionné.

#### Lot dynamique, atlas, matériaux (`lot.ts`) — exécuté dans Chrome et dans Node

```ts
// Extrait de vérification (hors dépôt) : lot dynamique de quads pour PlayCanvas 2.25.
import * as pc from 'playcanvas'

/** Atlas dessiné au chargement par Canvas 2D : formes blanches, alpha = couverture. */
export function makeAtlas(device: pc.GraphicsDevice, size = 512, cell = 64, margin = 4): pc.Texture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.fillStyle = '#fff'
  // case 0 : disque plein à bord doux ; case 1 : carré plein (sert aux tests)
  const r = cell / 2 - margin
  const g = c.createRadialGradient(cell / 2, cell / 2, r * .7, cell / 2, cell / 2, r)
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = g; c.fillRect(0, 0, cell, cell)
  c.fillStyle = '#fff'; c.fillRect(cell + margin, margin, cell - 2 * margin, cell - 2 * margin)
  const texture = new pc.Texture(device, {
    name: 'vfx-atlas', width: size, height: size,
    format: pc.PIXELFORMAT_RGBA8,            // linéaire : le blanc ne dépend pas de l'encodage, la teinte vient des sommets
    mipmaps: true, premultiplyAlpha: true,   // UNPACK_PREMULTIPLY_ALPHA_WEBGL à l'envoi
    minFilter: pc.FILTER_LINEAR_MIPMAP_LINEAR, magFilter: pc.FILTER_LINEAR,
    addressU: pc.ADDRESS_CLAMP_TO_EDGE, addressV: pc.ADDRESS_CLAMP_TO_EDGE
  })
  texture.setSource(canvas)
  return texture
}

const vertexGLSL = /* glsl */`
attribute vec3 aPosition;
attribute vec2 aUv;
attribute vec4 aColor;
uniform mat4 matrix_viewProjection;
varying vec2 vUv;
varying vec4 vColor;
void main(void) {
  vUv = aUv;
  vColor = aColor;
  gl_Position = matrix_viewProjection * vec4(aPosition, 1.0);
}`

const fragmentGLSL = /* glsl */`
#include "gammaPS"
#include "fogPS"
uniform sampler2D uAtlas;
varying vec2 vUv;
varying vec4 vColor;
void main(void) {
  // vColor : couleur d'écran (sRGB) déjà multipliée par l'alpha ; a = alpha × (1 − additif).
  vec4 c = vColor * texture2D(uAtlas, vUv).a;
  #if (FOG != NONE)
    c.rgb = mix(gammaCorrectOutput(fog_color) * c.a, c.rgb, getFogFactor());
  #endif
  #if (GAMMA == NONE)
    // Cible linéaire (CameraFrame, cible sRGB) : le moteur attend du linéaire.
    c.rgb = decodeGamma(c.rgb);
  #endif
  gl_FragColor = c;
}`

export type SpriteBatch = ReturnType<typeof createSpriteBatch>

export function createSpriteBatch(app: pc.AppBase, atlas: pc.Texture, maxQuads: number, layerId = pc.LAYERID_WORLD) {
  const device = app.graphicsDevice
  const format = new pc.VertexFormat(device, [
    { semantic: pc.SEMANTIC_POSITION, components: 3, type: pc.TYPE_FLOAT32 },
    { semantic: pc.SEMANTIC_TEXCOORD0, components: 2, type: pc.TYPE_FLOAT32 },
    { semantic: pc.SEMANTIC_COLOR, components: 4, type: pc.TYPE_UINT8, normalize: true }
  ])
  const STRIDE = format.size            // 24 octets
  const vertexBuffer = new pc.VertexBuffer(device, format, maxQuads * 4, { usage: pc.BUFFER_DYNAMIC })
  const storage = vertexBuffer.lock() as ArrayBuffer   // toujours le même ArrayBuffer : vues créées une seule fois
  const f32 = new Float32Array(storage)
  const u32 = new Uint32Array(storage)

  const indices = new Uint16Array(maxQuads * 6)        // 16 384 quads au plus en UINT16
  for (let q = 0, i = 0, v = 0; q < maxQuads; q++, v += 4) {
    indices[i++] = v; indices[i++] = v + 1; indices[i++] = v + 2
    indices[i++] = v; indices[i++] = v + 2; indices[i++] = v + 3
  }
  const indexBuffer = new pc.IndexBuffer(device, pc.INDEXFORMAT_UINT16, indices.length, pc.BUFFER_STATIC, indices)

  const mesh = new pc.Mesh(device)
  mesh.vertexBuffer = vertexBuffer
  mesh.indexBuffer[0] = indexBuffer
  const primitive = mesh.primitive[0]
  primitive.type = pc.PRIMITIVE_TRIANGLES
  primitive.base = 0
  primitive.baseVertex = 0
  primitive.count = 0
  primitive.indexed = true
  mesh.aabb = new pc.BoundingBox(new pc.Vec3(0, 2, 0), new pc.Vec3(60, 10, 40))

  const material = new pc.ShaderMaterial({
    uniqueName: 'PetitGoalVfxSprites',
    vertexGLSL, fragmentGLSL,
    attributes: { aPosition: pc.SEMANTIC_POSITION, aUv: pc.SEMANTIC_TEXCOORD0, aColor: pc.SEMANTIC_COLOR }
  })
  material.setParameter('uAtlas', atlas)
  material.blendType = pc.BLEND_PREMULTIPLIED   // ONE, ONE_MINUS_SRC_ALPHA : normal et additif dans le même appel
  material.depthWrite = false
  material.depthTest = true
  material.cull = pc.CULLFACE_NONE
  material.update()

  const node = new pc.GraphNode('vfx-sprites')
  const meshInstance = new pc.MeshInstance(mesh, material, node)
  meshInstance.cull = false            // pas de test de frustum : le lot couvre tout le terrain
  meshInstance.castShadows = false
  meshInstance.receiveShadows = false
  meshInstance.pick = false
  meshInstance.drawBucket = 100        // < 127 : dessiné après les autres transparents en SORTMODE_BACK2FRONT
  meshInstance.visible = false
  const layer = app.scene.layers.getLayerById(layerId)!
  layer.addMeshInstances([meshInstance], true)

  let quads = 0
  return {
    mesh, material, meshInstance, vertexBuffer, STRIDE, maxQuads,
    /** Vues sur le stockage du tampon : 6 mots de 32 bits par sommet (x y z u v couleur), 24 par quad. */
    f32, u32,
    begin() { quads = 0 },
    /**
     * Réserve `n` quads et renvoie l'indice (en mots de 32 bits) du premier, ou -1 si le lot est plein.
     * L'appelant écrit ensuite directement dans f32/u32 : aucun flottant ne passe par des arguments
     * (un flottant passé à une fonction que V8 n'intègre pas est mis en boîte sur le tas).
     */
    reserve(n: number): number {
      if (quads + n > maxQuads) return -1
      const o = quads * 24
      quads += n
      return o
    },
    /** Confort pour les essais et les cas rares ; à éviter dans les boucles chaudes (17 flottants en arguments). */
    quad(ax: number, ay: number, az: number, bx: number, by: number, bz: number,
         cx: number, cy: number, cz: number, dx: number, dy: number, dz: number,
         u0: number, v0: number, u1: number, v1: number, abgr: number) {
      if (quads >= maxQuads) return
      let o = quads++ * 24                // 4 sommets × 6 mots de 32 bits
      f32[o] = ax; f32[o + 1] = ay; f32[o + 2] = az; f32[o + 3] = u0; f32[o + 4] = v1; u32[o + 5] = abgr; o += 6
      f32[o] = bx; f32[o + 1] = by; f32[o + 2] = bz; f32[o + 3] = u1; f32[o + 4] = v1; u32[o + 5] = abgr; o += 6
      f32[o] = cx; f32[o + 1] = cy; f32[o + 2] = cz; f32[o + 3] = u1; f32[o + 4] = v0; u32[o + 5] = abgr; o += 6
      f32[o] = dx; f32[o + 1] = dy; f32[o + 2] = dz; f32[o + 3] = u0; f32[o + 4] = v0; u32[o + 5] = abgr
    },
    end() {
      meshInstance.visible = quads > 0
      primitive.count = quads * 6
      if (quads > 0) vertexBuffer.unlock(0, quads * 4 * STRIDE)   // bufferSubData partiel, multiple de 4 octets
    },
    get quads() { return quads },
    destroy() {
      layer.removeMeshInstances([meshInstance], true)
      meshInstance.destroy(); material.destroy(); atlas.destroy()
    }
  }
}

/** Couleur prémultipliée : rgb d'écran (sRGB, 0..255 comme un #rrggbb), alpha 0..1, additif 0 (normal) .. 1 (additif pur). */
export function packPremultiplied(r: number, g: number, b: number, alpha: number, additive: number): number {
  const R = (r * alpha + .5) | 0, G = (g * alpha + .5) | 0, B = (b * alpha + .5) | 0
  const A = (alpha * (1 - additive) * 255 + .5) | 0
  return (A << 24 | B << 16 | G << 8 | R) >>> 0
}

/** Variante sans shader maison : StandardMaterial non éclairé, teinte et opacité par sommet. */
export function unlitStandardMaterial(atlas: pc.Texture): pc.StandardMaterial {
  const m = new pc.StandardMaterial()
  m.useLighting = false
  m.useSkybox = false
  m.diffuse.set(0, 0, 0)
  m.emissive.set(1, 1, 1)
  m.emissiveMap = atlas
  m.emissiveVertexColor = true
  m.opacityMap = atlas
  m.opacityMapChannel = 'a'
  m.opacityVertexColor = true
  m.opacityVertexColorChannel = 'a'
  m.blendType = pc.BLEND_NORMAL
  m.depthWrite = false
  m.cull = pc.CULLFACE_NONE
  m.update()
  return m
}

/** Décalcomanie au sol : même lot, autre matériau cloné avec un décalage de profondeur. */
export function decalState(material: pc.Material) {
  material.depthBias = -1        // gl.polygonOffset(slopeDepthBias, depthBias)
  material.slopeDepthBias = -1
}
```

#### Couche dédiée (`ruban.ts`, extrait) — exécuté dans Chrome

```ts
/** Couche transparente dédiée, dessinée juste après le monde transparent, ordre manuel par drawOrder. */
export function createVfxLayer(app: pc.AppBase, camera: pc.CameraComponent): pc.Layer {
  const layers = app.scene.layers
  const world = layers.getLayerById(pc.LAYERID_WORLD)!
  const layer = new pc.Layer({ name: 'Vfx', transparentSortMode: pc.SORTMODE_MANUAL })
  layers.insertTransparent(layer, layers.getTransparentIndex(world) + 1)
  camera.layers = [...camera.layers, layer.id]     // une fois, à la création
  return layer
}
```

Mise en place des deux lots (exécuté) :

```ts
const layer = createVfxLayer(app, cam.camera!)
const atlas = makeAtlas(app.graphicsDevice)
const ground = createSpriteBatch(app, atlas, 256, layer.id)
const air = createSpriteBatch(app, atlas, 1024, layer.id)
ground.meshInstance.material = ground.material.clone()   // matériau distinct pour porter le décalage
decalState(ground.meshInstance.material)
ground.meshInstance.material.update()
ground.meshInstance.drawOrder = 0
air.meshInstance.drawOrder = 1
// chaque image : begin() → écritures → end() sur chacun des deux lots
// tout couper (effets réduits, autre caméra) : layer.enabled = false
```

#### Boucles chaudes sans flottant en argument (`chaud.ts`) — exécuté dans Node (0 allocation) et dans Chrome

```ts
// Extrait de vérification (hors dépôt) : boucles chaudes sans flottant en argument.
import type { SpriteBatch } from './lot'

/** Réserve de particules en structure de tableaux. Les cases de l'atlas sont décrites par 4 flottants (u0 v0 u1 v1). */
export function createPool(max: number) {
  return {
    max, alive: 0,
    x: new Float32Array(max), y: new Float32Array(max), z: new Float32Array(max),
    vx: new Float32Array(max), vy: new Float32Array(max), vz: new Float32Array(max),
    age: new Float32Array(max), life: new Float32Array(max), size: new Float32Array(max), spin: new Float32Array(max),
    color: new Uint32Array(max),      // 0xAABBGGRR prémultiplié, couleur d'écran
    cell: new Uint8Array(max)         // case de l'atlas
  }
}
export type Pool = ReturnType<typeof createPool>

/** Vue caméra recopiée une fois par image dans un tableau typé : droite (0..2), haut (3..5), œil (6..8). */
export const view = new Float32Array(9)

/** Avance la simulation ; `step[0]` = dt, `step[1]` = gravité. Retrait par échange avec la dernière vivante. */
export const step = new Float32Array(2)
export function updatePool(p: Pool) {
  const dt = step[0], g = step[1]
  for (let i = 0; i < p.alive;) {
    const a = p.age[i] + dt
    if (a >= p.life[i]) {
      const l = --p.alive
      p.x[i] = p.x[l]; p.y[i] = p.y[l]; p.z[i] = p.z[l]; p.vx[i] = p.vx[l]; p.vy[i] = p.vy[l]; p.vz[i] = p.vz[l]
      p.age[i] = p.age[l]; p.life[i] = p.life[l]; p.size[i] = p.size[l]; p.spin[i] = p.spin[l]; p.color[i] = p.color[l]; p.cell[i] = p.cell[l]
      continue
    }
    p.age[i] = a
    p.vy[i] -= g * dt
    p.x[i] += p.vx[i] * dt; p.y[i] += p.vy[i] * dt; p.z[i] += p.vz[i] * dt
    i++
  }
}

/** Écrit toutes les particules vivantes en billboards sphériques ; opacité = 1 − (âge/vie)². */
export function writePool(batch: SpriteBatch, p: Pool, cells: Float32Array) {
  const n = p.alive
  if (n === 0) return
  const start = batch.reserve(n)
  if (start < 0) return
  const f = batch.f32, u = batch.u32
  const rx = view[0], ry = view[1], rz = view[2], ux = view[3], uy = view[4], uz = view[5]
  let o = start
  for (let i = 0; i < n; i++) {
    const t = p.age[i] / p.life[i], fade = 1 - t * t
    const c = p.color[i]
    // prémultiplié : on atténue les quatre canaux d'un même facteur
    const abgr = ((((c >>> 24) * fade) << 24) | ((((c >>> 16) & 255) * fade) << 16) | ((((c >>> 8) & 255) * fade) << 8) | ((c & 255) * fade)) >>> 0
    const r = p.size[i], a = p.spin[i] * p.age[i], cs = Math.cos(a) * r, sn = Math.sin(a) * r
    const ax = rx * cs + ux * sn, ay = ry * cs + uy * sn, az = rz * cs + uz * sn
    const bx = ux * cs - rx * sn, by = uy * cs - ry * sn, bz = uz * cs - rz * sn
    const x = p.x[i], y = p.y[i], z = p.z[i], k = p.cell[i] * 4
    const u0 = cells[k], v0 = cells[k + 1], u1 = cells[k + 2], v1 = cells[k + 3]
    f[o] = x - ax - bx; f[o + 1] = y - ay - by; f[o + 2] = z - az - bz; f[o + 3] = u0; f[o + 4] = v1; u[o + 5] = abgr
    f[o + 6] = x + ax - bx; f[o + 7] = y + ay - by; f[o + 8] = z + az - bz; f[o + 9] = u1; f[o + 10] = v1; u[o + 11] = abgr
    f[o + 12] = x + ax + bx; f[o + 13] = y + ay + by; f[o + 14] = z + az + bz; f[o + 15] = u1; f[o + 16] = v0; u[o + 17] = abgr
    f[o + 18] = x - ax + bx; f[o + 19] = y - ay + by; f[o + 20] = z - az + bz; f[o + 21] = u0; f[o + 22] = v0; u[o + 23] = abgr
    o += 24
  }
}

/** Émission : paramètres dans `spawn` (x y z, vitesse, dispersion, vie, taille), puis emit(pool, n, case, couleur). */
export const spawn = new Float32Array(8)
let seed = 12345
export function emit(p: Pool, n: number, cell: number, color: number) {
  const x = spawn[0], y = spawn[1], z = spawn[2], speed = spawn[3], spread = spawn[4], life = spawn[5], size = spawn[6]
  for (let k = 0; k < n && p.alive < p.max; k++) {
    const i = p.alive++
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0; const a = (seed >>> 8) / 16777216 * 6.2831853
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0; const b = (seed >>> 8) / 16777216
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0; const c = (seed >>> 8) / 16777216
    p.x[i] = x; p.y[i] = y; p.z[i] = z
    p.vx[i] = Math.cos(a) * spread * b; p.vz[i] = Math.sin(a) * spread * b; p.vy[i] = speed * (.5 + .5 * c)
    p.age[i] = 0; p.life[i] = life * (.7 + .6 * c); p.size[i] = size * (.6 + .8 * b); p.spin[i] = (b - .5) * 8
    p.color[i] = color; p.cell[i] = cell
  }
}

/** Ruban : historique en anneau ; le point à ajouter et l'heure sont lus dans `head` (x y z t). */
export function createRibbon(capacity: number) {
  return { capacity, first: 0, count: 0, xyz: new Float32Array(capacity * 3), born: new Float32Array(capacity), head: new Float32Array(4) }
}
export type Ribbon = ReturnType<typeof createRibbon>
export const ribbonStyle = new Float32Array(8)   // minDistance, vie, largeur, effilement, u0, v0, u1, v1

export function updateRibbon(r: Ribbon) {
  const cap = r.capacity, p = r.xyz, x = r.head[0], y = r.head[1], z = r.head[2], now = r.head[3]
  const minD = ribbonStyle[0], life = ribbonStyle[1]
  if (r.count > 1) {                                  // le dernier point suit la tête tant qu'elle n'a pas assez avancé
    const q = ((r.first + r.count - 2) % cap) * 3
    const dx = x - p[q], dy = y - p[q + 1], dz = z - p[q + 2]
    if (dx * dx + dy * dy + dz * dz < minD * minD) r.count--
  }
  if (r.count === cap) { r.first = (r.first + 1) % cap; r.count-- }
  const i = (r.first + r.count) % cap
  p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z; r.born[i] = now; r.count++
  while (r.count > 0 && now - r.born[r.first] > life) { r.first = (r.first + 1) % cap; r.count-- }
}

/** Un quad par segment ; côté = tangente moyenne × (œil − point) ; largeur × t^effilement ; U de 0 (queue) à 1 (tête). */
export function writeRibbon(batch: SpriteBatch, r: Ribbon, abgrTail: number, abgrHead: number) {
  const n = r.count
  if (n < 2) return
  const start = batch.reserve(n - 1)
  if (start < 0) return
  const f = batch.f32, u = batch.u32, p = r.xyz, cap = r.capacity
  const width = ribbonStyle[2], taper = ribbonStyle[3], u0 = ribbonStyle[4], v0 = ribbonStyle[5], u1 = ribbonStyle[6], v1 = ribbonStyle[7]
  const ex = view[6], ey = view[7], ez = view[8]
  let lx = 0, ly = 0, lz = 0, rx = 0, ry = 0, rz = 0, psx = 0, psy = 0, psz = 0, pu = u0, o = start
  for (let i = 0; i < n; i++) {
    const a = ((r.first + (i > 0 ? i - 1 : 0)) % cap) * 3, b = ((r.first + i) % cap) * 3, c = ((r.first + (i < n - 1 ? i + 1 : i)) % cap) * 3
    const tx = p[c] - p[a], ty = p[c + 1] - p[a + 1], tz = p[c + 2] - p[a + 2]
    const dx = ex - p[b], dy = ey - p[b + 1], dz = ez - p[b + 2]
    let sx = ty * dz - tz * dy, sy = tz * dx - tx * dz, sz = tx * dy - ty * dx
    let len = Math.sqrt(sx * sx + sy * sy + sz * sz)
    if (len < 1e-6) { sx = psx; sy = psy; sz = psz; len = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1 }
    else if (sx * psx + sy * psy + sz * psz < 0) { sx = -sx; sy = -sy; sz = -sz }
    const t = i / (n - 1), half = .5 * width * Math.pow(t, taper) / len
    sx *= half; sy *= half; sz *= half
    const nlx = p[b] - sx, nly = p[b + 1] - sy, nlz = p[b + 2] - sz, nrx = p[b] + sx, nry = p[b + 1] + sy, nrz = p[b + 2] + sz
    const nu = u0 + (u1 - u0) * t
    if (i > 0) {
      const abgr = t < .5 ? abgrTail : abgrHead
      f[o] = lx; f[o + 1] = ly; f[o + 2] = lz; f[o + 3] = pu; f[o + 4] = v1; u[o + 5] = abgr
      f[o + 6] = nlx; f[o + 7] = nly; f[o + 8] = nlz; f[o + 9] = nu; f[o + 10] = v1; u[o + 11] = abgr
      f[o + 12] = nrx; f[o + 13] = nry; f[o + 14] = nrz; f[o + 15] = nu; f[o + 16] = v0; u[o + 17] = abgr
      f[o + 18] = rx; f[o + 19] = ry; f[o + 20] = rz; f[o + 21] = pu; f[o + 22] = v0; u[o + 23] = abgr
      o += 24
    }
    lx = nlx; ly = nly; lz = nlz; rx = nrx; ry = nry; rz = nrz; psx = sx; psy = sy; psz = sz; pu = nu
  }
}
```

#### Réglage de qualité (`qualite.ts`) — exécuté dans Node

```ts
// Extrait de vérification (hors dépôt) : réglage de qualité adaptatif, sans allocation par image.
export const LEVELS = [
  { name: 'Économie', particles: 160, ribbonPoints: 10, groundQuads: 64, halos: 2, haloPixels: 92, additiveShare: .06, pixelScale: .8 },
  { name: 'Moyenne', particles: 320, ribbonPoints: 16, groundQuads: 128, halos: 3, haloPixels: 108, additiveShare: .12, pixelScale: .9 },
  { name: 'Élevée', particles: 600, ribbonPoints: 24, groundQuads: 256, halos: 4, haloPixels: 120, additiveShare: .20, pixelScale: 1 }
] as const

/** Horloge partagée : [0] écart entre deux images (ms), [1] temps de rendu (s), [2] dt de rendu (s). Les flottants ne passent pas par des arguments. */
export const timing = new Float64Array(3)

export function createGovernor(start: number, onChange: (level: number) => void) {
  const WINDOW = 120                                   // ≈ 2 s à 60 Hz
  const ring = new Float32Array(WINDOW), sorted = new Float32Array(WINDOW)
  let n = 0, at = 0, level = start, bad = 0, good = 0, cooldown = 0, flips = 0, lastMove = 0, locked = false   // entiers courts : pas de boîte
  const stats = new Float32Array(2)                    // [0] moyenne, [1] 95e centile : un flottant rangé dans une variable de fermeture irait sur le tas
  return {
    stats, get level() { return level }, get locked() { return locked },
    /** À appeler une fois par image ; lit timing[0], l'écart entre deux requestAnimationFrame en millisecondes. */
    frame(hidden: boolean) {
      const deltaMs = timing[0]
      if (hidden || deltaMs <= 0 || deltaMs > 250) { n = 0; at = 0; return }     // retour d'onglet, pause : on repart de zéro
      ring[at] = deltaMs; at = (at + 1) % WINDOW
      if (++n < WINDOW || at !== 0) return                                        // on juge une fenêtre pleine à la fois
      let sum = 0
      for (let i = 0; i < WINDOW; i++) { sum += ring[i]; sorted[i] = ring[i] }
      sorted.sort()                                                              // tri numérique d'un tableau typé : pas de fermeture
      const mean = sum / WINDOW, p95 = sorted[Math.floor(WINDOW * .95)]
      stats[0] = mean; stats[1] = p95
      if (cooldown > 0) { cooldown--; return }
      if (locked) return
      // Cible 60 images/s (16,7 ms). Bande morte entre les deux seuils : hystérésis.
      if (mean > 18.5 || p95 > 25) { bad++; good = 0 } else if (mean < 17.2 && p95 < 19) { good++; bad = 0 } else { bad = 0; good = 0 }
      let move = 0
      if (bad >= 2 && level > 0) move = -1                                       // ≈ 4 s mauvaises : on baisse
      else if (good >= 8 && level < LEVELS.length - 1) move = 1                  // ≈ 16 s bonnes : on remonte
      if (move === 0) return
      if (lastMove !== 0 && move !== lastMove && ++flips >= 2) { locked = true; if (move > 0) return }   // deux allers-retours : on reste en bas
      level += move; lastMove = move; bad = 0; good = 0; cooldown = 2            // ≈ 4 s sans juger après un changement
      onChange(level)
    }
  }
}
```

Application du niveau à la résolution, avec la séquence déjà utilisée dans `scene.ts` :

```ts
// `scale` = l'échelle calculée aujourd'hui par resize() ; à n'appeler que sur changement de niveau.
app.graphicsDevice.maxPixelRatio = scale * LEVELS[level].pixelScale
app.setCanvasResolution(pc.RESOLUTION_AUTO)
app.resizeCanvas(innerWidth, innerHeight)
```

#### Secousse de caméra (`secousse.ts`) — exécuté dans Node

```ts
// Extrait de vérification (hors dépôt) : secousse de caméra « trauma » (d'après Eiserloh, GDC 2016).
import { timing } from './qualite'

/** Bruit de valeur 1D lissé, dans [-1, 1], continu, sans table ni allocation. Entrée et sortie par tableau typé. */
const io = new Float64Array(2)
function noise() {
  const x = io[0], i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10)
  let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16
  const a = (h >>> 8) / 8388608 - 1
  h = Math.imul((i + 1) ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16
  const b = (h >>> 8) / 8388608 - 1
  io[1] = a + (b - a) * u
}
export function noise1(x: number): number { io[0] = x; noise(); return io[1] }   // confort pour les essais, pas pour les boucles chaudes

/** Réglages (constantes) : décroissance par seconde, fréquence (Hz), lacet/tangage/roulis max (degrés), décalage max (m). */
export const SHAKE = { decay: 1.4, frequency: 22, maxYaw: .7, maxPitch: .5, maxRoll: .9, maxOffset: .04 } as const
/** État et sortie dans un tableau typé : [0] trauma, [1] lacet, [2] tangage, [3] roulis, [4] x, [5] y. */
export const shake = new Float32Array(6)
const MAX = [SHAKE.maxYaw, SHAKE.maxPitch, SHAKE.maxRoll, SHAKE.maxOffset, SHAKE.maxOffset]

/** Niveaux fixes plutôt qu'un flottant en argument : léger (+0,2) ou fort (+0,5). */
export function addTrauma(strong: boolean) { shake[0] = Math.min(1, shake[0] + (strong ? .5 : .2)) }

/** Lit timing[1] (horloge du rendu : s'arrête en pause, ralentit au ralenti) et timing[2] (dt). */
export function updateShake(reduced: boolean) {
  const s = shake[0] * shake[0] * (reduced ? .25 : 1), t = timing[1] * SHAKE.frequency
  for (let k = 0; k < 5; k++) { io[0] = t + k * 101.3; noise(); shake[1 + k] = MAX[k] * s * io[1] }   // une graine par axe
  shake[0] = Math.max(0, shake[0] - SHAKE.decay * timing[2])                                          // décroissance linéaire
}
```

#### Patron du test « aucune allocation » — exécuté dans Node 22.23.5

```js
// node --expose-gc --test tests/vfx-allocations.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {PerformanceObserver} from 'node:perf_hooks'

// `tick(t)` est appelé une fois par pas de simulation. On mesure trois fenêtres de 2 minutes :
// les premières absorbent la compilation à la volée (code optimisé et retours de type vivent aussi dans le tas).
async function allocatedDuring(tick){
  let collections=0
  const observer=new PerformanceObserver(list=>{collections+=list.getEntries().length})
  observer.observe({entryTypes:['gc']})
  const windows=[]
  for(let w=0,t=0;w<3;w++){
    globalThis.gc();globalThis.gc()
    await new Promise(r=>setTimeout(r,20));collections=0
    const before=process.memoryUsage().heapUsed
    for(let i=0;i<14400;i++)tick(t++)            // 2 minutes à 120 Hz
    const bytes=process.memoryUsage().heapUsed-before
    await new Promise(r=>setTimeout(r,20))
    windows.push({bytes,collections})
  }
  observer.disconnect()
  return windows
}
// matchTick(t) : un pas de match à 120 Hz + les effets (émissions, mise à jour, écriture du lot une fois sur deux).

test('aucune allocation pendant 2 minutes de match',{skip:typeof globalThis.gc!=='function'&&'lancer avec --expose-gc'},async()=>{
  const windows=await allocatedDuring(matchTick)
  console.log('  fenêtres',JSON.stringify(windows))
  const last=windows[2]
  assert.equal(last.collections,0,'un ramasse-miettes est passé')
  assert.ok(last.bytes<16384,'le tas a grossi de '+last.bytes+' octets')
})
```

---

### Non vérifié

- **Toute performance sur téléphone.** Aucun appareil Android n'a été mesuré ; les durées viennent d'un processeur de bureau et d'un rendu logiciel. Les plafonds par qualité, le budget de surface additive et les seuils du régulateur sont des choix à valider sur un milieu de gamme (au moins 10 minutes de jeu continu, comme le conseille Qualcomm).
- **Décalage de profondeur sur de vrais pilotes mobiles** et comportement avec un tampon de profondeur de 16 bits : l'essai portait sur 24 bits en rendu logiciel.
- **Coût réel de `CameraFrame` et du bloom sur mobile**, et nombre de passes du bloom à la résolution d'un téléphone (compté seulement à 256 × 256).
- **Fiabilité de `supportsGpuParticles`** sur de vrais appareils Mali ou Samsung : seul le test dans le code a été lu.
- **Écrans à 90 ou 120 Hz et navigateurs bridés à 30 images/s** (économie d'énergie) : les seuils du régulateur supposent 60 Hz ; il faudra soit plafonner le rendu, soit estimer la période de l'écran et décaler les seuils.
- **Heuristiques par nom de GPU** (`UNMASKED_RENDERER_WEBGL`) : aucune liste de modèles n'a été validée ; je n'en recommande pas.
- **Option `numLevels` de `pc.Texture`** (pour borner la chaîne de mipmaps de l'atlas) et **format à un canal depuis un canvas** : présents dans les types, non essayés.
- **Ordre `SORTMODE_MANUAL`** : lu dans le code (`drawOrder` croissant) ; l'essai d'inversion ne recouvrait pas les deux lots au pixel testé, donc pas mis en défaut à l'exécution.
- **WebGPU / WGSL** : non couvert, le jeu tourne en WebGL 2.
- **Canal `tonemapping`** : `toneMap()` existe et la page PlayCanvas le décrit, mais je ne l'ai pas appelé dans un essai.
- **Sources non lues ou lues en partie** : l'article « Premultiplied alpha » de Tom Forsyth (page tronquée avant l'article ; je m'appuie sur Shawn Hargreaves) ; la section `process.memoryUsage()` de la documentation Node (page tronquée ; le comportement utilisé a été mesuré directement) ; la FAQ Adreno « alpha test vs alpha blend » (redirigée) ; le guide Arm au-delà de la section 5.2 et le guide Adreno au-delà de 100 000 caractères ; la vidéo de la conférence d'Eiserloh (seules les diapositives ont été lues). L'auteur et l'année de « Depth Precision Visualized », de « The Mali GPU: An Abstract Machine » et de « Hidden Surface Removal in Mali GPUs » n'apparaissaient pas dans le texte lu.
- **Un premier essai combiné** (émetteurs de particules créés puis détruits, puis `CameraFrame` dans la même page) n'a pas abouti dans le temps imparti en rendu logiciel ; relancé seul, l'essai `CameraFrame` a réussi. Cause non cherchée.
- **`alpha: false`** dans `scene.ts` contre le conseil général de MDN : non mesuré, hors périmètre.

---

## Recherche C — Ressenti, lisibilité, son et confort des effets (Petit Goal)

Date de la recherche : 18 décembre 2026. Méthode : WebSearch puis WebFetch sur chaque page. WebFetch renvoie une lecture résumée de la page par un petit modèle : les chiffres ci-dessous sont ceux que cette lecture a relevés sur la page ; je signale quand une valeur ne vient que d'un extrait de résultat de recherche ou d'une source secondaire. Aucune vidéo n'a été regardée. Aucun fichier n'a été téléchargé.

Conventions : « i » = image à 60 i/s (16,7 ms) ; « tic » = pas de simulation de Petit Goal à 120 Hz (8,3 ms). Les pages lues sur les jeux de combat comptent en « frames » sans donner la cadence ; je suppose 60 i/s (hypothèse courante, non écrite sur ces pages).

---

### 1. Game feel / juice

#### Vlambeer co-founder shares advice on building better action games — Alex Wawro, Game Developer, 2014
https://gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games
- *Ce qu'elle apporte* : compte rendu écrit de la conférence « The art of screenshake » de Jan Willem Nijman (Control Conference, Amsterdam, novembre 2013, cycle INDIGO Classes, près de 45 min). Nijman part d'un jeu de tir plat et lui applique 30 petites retouches. L'article n'en détaille que deux : une secousse d'écran dirigée à l'opposé du tir, et 33 % de chances qu'un ennemi explose (sans dégât) en mourant.
- *Ce que je garde pour Petit Goal* : la secousse a une **direction** (opposée à la frappe, donc dans l'axe du tir) plutôt qu'un tremblement au hasard ; une part d'aléatoire (≈ 1 fois sur 3) pour les « bonus » purement décoratifs afin qu'ils ne deviennent pas un tic.
- *Ce que j'écarte et pourquoi* : l'escalade « plus d'ennemis, plus de balles » : c'est du réglage de jeu de tir, pas des effets.

#### GxD 10 — Game Feel (diapositives de cours) — Jochen Koubek, Université de Bayreuth, 2017
https://medienwissenschaft.uni-bayreuth.de/wp-content/uploads/GxD-10-Game-Feel.pdf
- *Ce qu'elle apporte* : la seule liste complète et ordonnée que j'ai pu lire des 30 retouches de Nijman (animation et son de base, balles plus grosses, éclair de bouche, effet d'impact, animation de coup reçu, recul de l'ennemi, permanence des traces, caméra interpolée, position de caméra, secousse, recul du joueur, « sleep » = pause du jeu à l'impact, plus de basses dans les sons, coup de caméra opposé au tir, ralenti final…) et des 18 étapes de « Juice it or lose it » (couleur, interpolations/easing, délai aléatoire, étirement, rotation, « wobble », changement de couleur à l'impact, son, musique, particules, éclats, traînée de balle, secousse, yeux, couleur d'écran…). Elle ajoute une section « contre-indications » : du juice sans contexte casse l'immersion (poussière de pas en l'air, objet dur qui rebondit comme du caoutchouc).
- *Ce que je garde* : l'ordre de construction (d'abord animation + son, ensuite impact, ensuite caméra, le ralenti en dernier et rarement) ; la règle de cohérence physique (un poteau ne « rebondit » pas comme une gelée).
- *Ce que j'écarte* : les yeux sur les briques et la multiplication des balles (propres à un casse-briques).

#### Juicy Breakout (dépôt du projet de la conférence « Juice it or lose it ») — Martin Jonasson et Petri Purho, 2012
https://github.com/grapefrukt/juicy-breakout
- *Ce qu'elle apporte* : le README confirme l'origine (exemple fait pour une conférence à Nordic Game Indie Night), la définition visée (un jeu qui répond à tout ce que fait le joueur, avec beaucoup de réaction pour peu d'entrée) et renvoie aux fonctions d'easing de Robert Penner. Licence zlib.
- *Ce que je garde* : le principe « une entrée minime, une cascade de réponses » appliqué au contact pied-ballon (écrasement du ballon, son, poussière, léger coup de caméra, dans cet ordre de priorité).
- *Ce que j'écarte* : le README ne liste ni effets ni valeurs ; je n'ai pas pu lire le code (accès GitHub à ce dépôt refusé dans cette session).

#### Game Feel: The Secret Ingredient — Steve Swink, Gamasutra / Game Developer (date non relevée sur la page ; article de l'auteur du livre « Game Feel », 2008)
https://www.gamedeveloper.com/design/game-feel-the-secret-ingredient
- *Ce qu'elle apporte* : les six composantes de Swink (entrée, réponse, contexte, finition, métaphore, règles). La « finition » (particules à l'impact, secousse, écrasement-étirement, sons) sert à faire sentir les propriétés physiques des objets ; elle ne remplace pas la réponse aux commandes. Avertissement : la finition est un gouffre de temps, à limiter à ce dont le prototype a besoin.
- *Ce que je garde* : un effet doit dire quelque chose de physique (masse du ballon, dureté du poteau, force de la frappe) ; sinon il est à supprimer.
- *Ce que j'écarte* : l'article ne donne aucun seuil chiffré.

#### Review: Game Feel by Steve Swink — Liz England, blog, s. d.
https://lizengland.com/blog/review-game-feel-by-steve-swink/
- *Ce qu'elle apporte* : résumé du livre (contrôle en temps réel, espace simulé, finition) et son seuil de réponse : la machine doit boucler sa part du cycle en moins de 100 ms pour que le contrôle paraisse immédiat.
- *Ce que je garde* : **aucun effet ne doit retarder la réponse à une commande** ; le retour visuel et sonore part au même tic que l'action, bien en dessous de 100 ms.
- *Ce que j'écarte* : rien ; la date de parution donnée (2009) diffère de celle de la consigne (2008) : le livre est sorti fin 2008 avec un copyright 2009 (à confirmer, non vérifié sur une page éditeur).

#### Designing Game Feel. A Survey — Martin Pichlmair et Mads Johansen, arXiv 2011.09201, 2020
https://ar5iv.arxiv.org/html/2011.09201
- *Ce qu'elle apporte* : état de l'art universitaire. Trois familles de travail : réglage (physique), « juicing » (amplification), « streamlining » (assistance à l'intention du joueur). Distingue hit-stop (pause de l'animation de quelques objets) et arrêt sur image (tout l'écran). Préfère une secousse dirigée par une courbe d'easing à un tremblement aléatoire, parce qu'elle porte plus d'information. Critique : trop de retours empêche de voir ce qui compte mécaniquement ; cite l'étude de Kao où des niveaux moyen et élevé de juice font mieux que « aucun » et « extrême ».
- *Ce que je garde* : hit-stop **local** (ballon + tireur) plutôt qu'arrêt de tout l'écran ; secousse dirigée ; viser un niveau « moyen », jamais « extrême ».
- *Ce que j'écarte* : le cadre théorique détaillé.

#### The effects of juiciness in an action RPG — Dominic Kao, Entertainment Computing 34, 2020 (résumé seulement)
https://dblp.uni-trier.de/rec/journals/entcom/Kao20.html (résumé lu dans l'extrait de recherche de x-mol.com ; la page elle-même demandait une vérification humaine)
- *Ce qu'elle apporte* : expérience sur 3 018 joueurs, quatre versions d'un même jeu (aucun, moyen, élevé, extrême). « Aucun » et « extrême » réduisent le temps de jeu, l'expérience, la motivation et la performance par rapport à « moyen » et « élevé ».
- *Ce que je garde* : la preuve que l'excès coûte autant que l'absence ; justifie un plafond global d'effets simultanés.
- *Ce que j'écarte* : pas de valeurs d'effets dans le résumé ; article complet non lu.

#### Indies, resist the urge to « Juice it or lose it » — Game Developer (rédaction), 2014
https://gamedeveloper.com/design/video-indies-resist-the-urge-to-juice-it-or-lose-it-
- *Ce qu'elle apporte* : compte rendu de « Don't Juice It or Lose It » de Folmer Kelly (GDC Europe 2014). Il admet que la finition rend un jeu vivant, mais soutient qu'elle se paie en immersion et que le « bonbon visuel » passe trop souvent avant le contexte.
- *Ce que je garde* : chaque effet doit se justifier par le match (qui a tiré, où, avec quelle force).
- *Ce que j'écarte* : compte rendu court ; l'argument complet n'est connu que par cette description.

#### 2D screen shake (exemple officiel Bevy suivant la conférence d'Eiserloh) — contributeurs Bevy, s. d.
https://bevy.org/examples/camera/2d-screen-shake/
- *Ce qu'elle apporte* : mise en code commentée du modèle « trauma » de Squirrel Eiserloh (GDC 2016). Une valeur de trauma entre 0 et 1 s'ajoute à chaque évènement et décroît linéairement ; la secousse vaut trauma², ce qui écrase les petits chocs et fait ressortir les gros. Les déplacements viennent d'un bruit de Perlin (continu) et non d'un tirage aléatoire par image (qui fait « téléporter » la caméra). Constantes de l'exemple : décroissance 0,5/s (1 → 0 en 2 s), exposant 2, rotation max 10°, translation max 20 px, +0,4 de trauma par évènement, vitesse du bruit 20. La secousse ne touche que le rendu : la transformation d'origine est restaurée à chaque image.
- *Ce que je garde* : trauma cumulable et borné à 1, secousse = trauma², bruit continu avec trois graines (x, y, roulis), secousse appliquée **au rendu seulement**, jamais à la simulation à 120 Hz.
- *Ce que j'écarte* : les valeurs elles-mêmes (10°, 2 s) sont celles d'une démo, trop fortes et trop longues pour une vue de dessus où l'on suit un ballon.

#### Screen Shake (recette Godot d'après la même conférence) — KidsCanCode, s. d.
https://kidscancode.org/godot_recipes/3.x/2d/screen_shake/
- *Ce qu'elle apporte* : seconde mise en œuvre indépendante : décroissance 0,8, décalage max 100 × 75 px, roulis max 0,1 rad (le commentaire du code demande de l'utiliser peu), exposant 2 ou 3, bruit OpenSimplex (période 4, 2 octaves) échantillonné à une graine différente par axe.
- *Ce que je garde* : exposant 2 à 3 ; roulis très faible ; confirme l'intérêt du bruit.
- *Ce que j'écarte* : 100 px de décalage.

#### GDC16 – Day 1 (notes de conférence) — blog « dpatter », Johnson County Community College, 2016
https://blogs.jccc.edu/dpatter/2016/03/15
- *Ce qu'elle apporte* : seul compte rendu d'auditeur que j'ai trouvé de la conférence d'Eiserloh. Point retenu par l'auteur : en 2D, secousse en translation **et** en rotation ; en 3D, rotation seulement, car une translation peut faire entrer la caméra dans un mur ; en réalité virtuelle, pas de translation.
- *Ce que je garde* : Petit Goal est en 3D mais vu de dessus, sans mur près de la caméra : une petite translation dans le plan de l'écran est possible, et la rotation (roulis) doit rester minime car elle fait tourner tout le terrain.
- *Ce que j'écarte* : rien, mais c'est une source de seconde main (voir « Non vérifié »).

#### Thoughts on Hitstop — Masahiro Sakurai (chronique Famitsu vol. 490), traduction Source Gaming, 2015
https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/
- *Ce qu'elle apporte* : le hit-stop gèle attaquant et cible le même temps pour donner du poids. Dans Smash, la durée croît avec les dégâts, avec un modificateur par coup, moins pour les projectiles, un plafond, et une vibration de l'attaquant et de la cible pendant la pause (les boîtes de collision, elles, ne bougent pas) ; la victime passe à sa pose de douleur en 4 images. Limite : à plus de deux joueurs, geler deux personnages offre une ouverture à un troisième, d'où des pauses plus courtes que souhaité.
- *Ce que je garde* : vibration **visuelle** seulement, physique intacte ; durée proportionnelle à la force ; à 5 contre 5 ou plus, pause courte et locale.
- *Ce que j'écarte* : le gel réel des deux personnages : au foot, le jeu continue autour.

#### Hitlag — SmashWiki (ssbwiki.com), page communautaire, consultée déc. 2026
https://ssbwiki.com/Hitlag
- *Ce qu'elle apporte* : formules par épisode. Pour un coup à 15 % sans modificateur : 8 images (Melee), 10 (Brawl et Smash 4), 15 (Ultimate). Plafonds : 20 images (Melee), 30 ensuite. Effet électrique ×1,5. Dans Ultimate, la pause est réduite quand il y a 3 joueurs ou plus (×0,925 à 3 joueurs jusqu'à ×0,75 à 8).
- *Ce que je garde* : l'ordre de grandeur haut (8 à 15 images ≈ 133 à 250 ms pour un coup moyen de jeu de combat) et l'idée de **réduire quand il y a plus d'acteurs**.
- *Ce que j'écarte* : ces durées telles quelles : elles servent aussi de fenêtre d'entrée dans un jeu de combat, pas dans un jeu de ballon continu.

#### SF Seminar — Capcom (Shadaloo C.R.I., Street Fighter V), s. d.
https://game.capcom.com/cfn/sfv/column/131545?lang=en
- *Ce qu'elle apporte* : définition officielle du hit-stop/block-stop, exemple à 8 images, et hypothèse pédagogique de 8 / 12 / 16 images pour coup léger / moyen / fort. Les coups à touches multiples ont un hit-stop plus court pour ne pas paraître lourds ; le lanceur d'un projectile ne subit pas de pause.
- *Ce que je garde* : échelle à trois crans selon la force ; pas de pause pour l'émetteur d'un objet déjà parti (une passe ne fige pas le passeur).
- *Ce que j'écarte* : les valeurs absolues (133 à 267 ms).

#### Hitstop/Hitfreeze/Hitlag/Hitpause — Critpoints (blog), 2017
https://critpoints.net/2017/05/17/hitstophitfreezehitlaghitpausehitshit/
- *Ce qu'elle apporte* : le hit-stop laisse quelques images à l'œil pour enregistrer le contact et suggère la résistance de l'objet frappé ; Street Fighter II gèle environ 10 images. Dans les jeux d'action solo il sert surtout la lisibilité ; un jeu sans hit-stop a des coups difficiles à percevoir. Les étincelles d'impact montrent **où** le contact a eu lieu.
- *Ce que je garde* : une étincelle courte au point de contact pied-ballon ou ballon-poteau comme marqueur de lieu.
- *Ce que j'écarte* : la page ne dit pas quand le hit-stop gêne.

#### What Features Influence Impact Feel? — Zhonghao Lin, Haihan Duan, Zikai Alex Wen, Wei Cai, arXiv 2208.06155, 2022
https://arxiv.org/pdf/2208.06155
- *Ce qu'elle apporte* : grille de 19 caractéristiques du retour d'impact, classement de jeux d'action à partir d'avis Steam. Trois traits séparent les mieux classés : hit-stop, cohérence du son (un décalage image/son casse l'effet) et caméra dédiée. Donnée chiffrée : Guilty Gear Xrd gèle 7 images sur coup léger et environ 10 sur coup fort.
- *Ce que je garde* : le trio pause courte + son calé + caméra ; 7 à 10 images comme borne haute « jeu de combat ».
- *Ce que j'écarte* : étude corrélationnelle sur petits échantillons, avis en chinois seulement (limites dites par les auteurs).

#### This Week in Sakurai — Fine-tuning hit stop — Nintendo Wire, 2022
https://nintendowire.com/news/2022/12/12/this-week-in-sakurai-12-5-12-11-fine-tuning-hit-stop-and-cheating-the-system/
- *Ce qu'elle apporte* : liste écrite des huit techniques de la vidéo de Sakurai : secouer davantage le personnage touché, ne pas bouger la boîte de collision, secouer à l'horizontale au sol et à la verticale en l'air, atténuer la secousse au fil de la pause, doser la durée, interpoler vers la pose de douleur, laisser l'attaquant avancer un peu, et **adapter l'amplitude à la distance de la caméra**.
- *Ce que je garde* : amplitude de vibration proportionnelle à la distance caméra (essentiel en vue de dessus et sur téléphone) ; secousse décroissante.
- *Ce que j'écarte* : aucune valeur ; la vidéo n'a pas été vue.

#### Fil « gamefeel » sur BF'88 — Don Bellenger (@superscarysnake), Twitter via Thread Reader, 2018
https://threadreaderapp.com/thread/986389297107382272.html
- *Ce qu'elle apporte* : retours de praticien. Secouer l'interface (HUD) ou un seul personnage donne la sensation de secousse sans ses problèmes de lisibilité ; un petit « coup de zoom » désoriente moins qu'une secousse ; la secousse part à l'opposé de la visée. Variation de hauteur par défaut de ses sons : de −0,25 à +0,1 ; ne pas faire varier la hauteur des « stingers » ; les sons d'impact hors écran mangent la marge du mixage.
- *Ce que je garde* : secouer **l'objet** (ballon, filet, poteau, score) avant de secouer la caméra ; ne pas désaccorder le jingle de but ; atténuer les impacts hors champ.
- *Ce que j'écarte* : ses sauts de temps, qu'il dit lui-même trop utiliser.

---

### 2. Lisibilité en plein jeu

#### Clarity in League — Riot Games, s. d.
https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/
- *Ce qu'elle apporte* : trois règles pour un jeu vu de dessus : le jeu doit se lire, la hiérarchie doit tenir (ce qui compte le plus à l'instant attire le plus l'œil), le bruit doit rester minimal car il s'additionne vite dans les mêlées. Un projectile doit montrer sa direction même à l'arrêt (traîne floutée) ; un effet qui ne correspond pas à la zone réelle de collision est une source majeure de frustration.
- *Ce que je garde* : hiérarchie fixe ballon > porteur > receveur/gardien > reste ; traînée du ballon orientée ; aucun effet plus grand que la zone de jeu qu'il représente.
- *Ce que j'écarte* : les considérations de « skins ».

#### 10 Design Tips from the League of Legends VFX Style Guide — VFX Apprentice, 2026
https://www.vfxapprentice.com/blog/10-league-of-legends-vfx-design-tips
- *Ce qu'elle apporte* : résumé du guide de style VFX de Riot (le PDF d'origine redirige désormais vers l'accueil du site). Éléments primaires (porteurs du signal de jeu : valeurs hautes, silhouette nette, opacité forte) contre secondaires (valeurs et opacité basses, formes floues). Éviter le noir et le blanc purs ; réserver la pointe de luminosité à l'instant de l'impact. Décor peu saturé, effets plus saturés. Courbe en trois temps : anticipation brève, pic atteint dans le premier quart de la durée de vie, dissipation douce. Un effet qui traîne masque les cibles et coûte en « overdraw ».
- *Ce que je garde* : pic dans le premier quart ; dissipation coupée dès que l'effet n'informe plus ; blanc pur réservé à l'impact ; pelouse désaturée par rapport aux effets.
- *Ce que j'écarte* : aucun chiffre de saturation ou de valeur n'y figure ; les plages chiffrées du PDF d'origine restent non lues.

#### How UX design can help with VFX — Kirill Leshyshak, Mighty Bear Games (Medium), 2022
https://medium.com/mighty-bear-games/how-ux-design-can-help-with-vfx-a0925f80e0f0
- *Ce qu'elle apporte* : « budget d'attention » par effet : action de base brève et simple, évènement décisif plus riche. Un mouvement lent et prévisible inquiète moins qu'un mouvement rapide et chaotique. Un pré-signal d'environ 0,2 s avant un coup puissant aide à lire la situation.
- *Ce que je garde* : passe = effet minimal, tir puissant = plus riche, but = budget maximal ; anticipation d'environ 0,2 s sur la frappe chargée.
- *Ce que j'écarte* : le code couleur de sorts (vert soin, rouge dégât).

#### Top-Down Combat VFX Readability in 2026 — GamineAI (blog), 2026
https://gamineai.com/blog/top-down-combat-vfx-readability-2026-color-timing-system-busy-screens
- *Ce qu'elle apporte* : modèle à quatre « couloirs » de priorité (annonce de menace, confirmation d'impact, état, ambiance) et budgets proposés : pic d'éclair d'impact 40 à 90 ms, extinction 120 à 220 ms, un effet d'impact ≤ 12 à 18 % de la fenêtre, contrôle en niveaux de gris pour vérifier que les couloirs se séparent par la valeur et pas seulement par la teinte.
- *Ce que je garde* : le test en niveaux de gris ; les ordres de grandeur comme point de départ.
- *Ce que j'écarte* : ces chiffres ne sont **pas sourcés** (l'auteur le dit) ; je ne les reprends que comme propositions.

---

### 3. Confort et accessibilité

#### Understanding SC 2.3.1 Three Flashes or Below Threshold (niveau A) — W3C, WCAG 2.2
https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html
- *Ce qu'elle apporte* : le critère (traduction de travail, le texte normatif est à l'URL) : les pages ne contiennent rien qui « flashes more than three times in any one second period », ou bien l'éclair reste sous les seuils d'éclair général et d'éclair rouge. Définitions : un éclair général est une paire de variations opposées de luminance relative d'au moins 10 % du maximum (1,0), quand l'image la plus sombre est sous 0,80 ; un éclair rouge est toute paire de transitions opposées impliquant un rouge saturé (R/(R+G+B) ≥ 0,8). Surface : le contenu passe si la zone cumulée qui clignote ne dépasse pas 0,006 stéradian dans tout champ visuel de 10° (soit 25 % de ce champ) ; repère : un rectangle de 341 × 256 px sur un écran 1024 × 768. Trois éclairs ou moins par seconde passent d'office. La page note que la distance réelle (joueur collé à l'écran, zoom) n'est pas couverte.
- *Ce que je garde* : compteur global : **jamais plus de 3 paires d'éclairs par seconde glissante, tous effets confondus** ; pas d'éclair rouge saturé ; grands éclairs sous 10 % de variation de luminance, ou confinés à une petite zone.
- *Ce que j'écarte* : rien. Calcul de ma part : 341 × 256 px représente environ 11 % de la surface d'un écran 1024 × 768.

#### Understanding SC 2.3.3 Animation from Interactions (niveau AAA) — W3C, WCAG 2.2
https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html
- *Ce qu'elle apporte* : une animation de mouvement déclenchée par une interaction doit pouvoir être désactivée, sauf si elle est essentielle à la fonction ou à l'information. Raison : troubles vestibulaires (vertiges, nausées, maux de tête, migraines). Les changements de couleur ou d'opacité qui ne modifient ni taille, ni forme, ni position perçues ne comptent pas comme animation de mouvement. Techniques suffisantes : requête `prefers-reduced-motion` en CSS (C39) ou en JavaScript (SCR40), ou préférence propre au site.
- *Ce que je garde* : l'option « Effets réduits » remplace les mouvements non essentiels (secousse, zoom, écrasement d'interface) par des fondus ; elle est **préréglée** d'après `prefers-reduced-motion`.
- *Ce que j'écarte* : le déplacement du ballon et des joueurs est essentiel, donc hors du critère.

#### Understanding SC 2.2.2 Pause, Stop, Hide (niveau A) — W3C, WCAG 2.2
https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
- *Ce qu'elle apporte* : tout contenu qui bouge, clignote ou défile, démarre seul, dure plus de 5 s et s'affiche à côté d'autre chose doit pouvoir être mis en pause, arrêté ou masqué. Un clignotement plus rapide que 3 par seconde devient un éclair et relève de 2.3.1 ; un éclair au-delà du seuil n'est toléré pour aucune durée, contrairement à un clignotement bref.
- *Ce que je garde* : aucun effet décoratif en boucle de plus de 5 s dans les menus sans moyen de le couper ; le clignotement d'un indicateur reste sous 3 Hz.
- *Ce que j'écarte* : le jeu lui-même (mouvement essentiel).

#### prefers-reduced-motion — MDN Web Docs (Mozilla), consultée déc. 2026
https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- *Ce qu'elle apporte* : la requête média détecte le réglage système « réduire les animations » (valeurs `no-preference` et `reduce`), avec l'emplacement du réglage sous Windows, macOS, iOS, Android, GNOME, KDE. Les animations de mise à l'échelle ou de déplacement de grands objets peuvent gêner les personnes ayant un trouble vestibulaire ; l'exemple remplace une pulsation d'échelle par un fondu d'opacité.
- *Ce que je garde* : lecture au démarrage (via `matchMedia` en JavaScript, technique SCR40 du W3C) pour choisir la valeur par défaut de l'option, que le joueur peut ensuite changer.
- *Ce que j'écarte* : rien.

#### Xbox Accessibility Guideline 117: Visual distractions and motion settings — Microsoft, v3.2 (2023, page archivée)
https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/117
- *Ce qu'elle apporte* : éviter secousse de caméra, balancement, flou de mouvement, ou offrir de les couper. Exemple Halo Infinite : curseurs séparés de 0 à 100 % pour flou radial, secousse d'écran, effets plein écran et lignes de vitesse. Offrir aussi le réglage des mouvements automatiques de caméra. Les comportements au cœur du jeu sont hors champ. La page ne dit rien du ralenti.
- *Ce que je garde* : curseur d'intensité (0 à 100 %) pour la secousse plutôt qu'un simple interrupteur, et un interrupteur pour les effets plein écran.
- *Ce que j'écarte* : champ de vision et balancement d'arme (vue subjective).

#### Xbox Accessibility Guideline 118: Photosensitivity — Microsoft, v3.2 (2023, page archivée)
https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118
- *Ce qu'elle apporte* : environ 1 personne sur 4 000 peut faire une crise devant certaines images. Échec si des éclairs (variation de 10 % de luminance, valeur sombre sous 0,8) dépassent environ 3 par seconde sur environ 20 % de l'écran ou plus ; même logique pour le rouge saturé, avec un seuil de déclenchement plus bas ; motifs en bandes contrastées (plus de 10 % de contraste) sur 20 % de l'écran ou plus. Supprimer le contenu à risque vaut mieux qu'un avertissement. Outil cité : test Harding FPA.
- *Ce que je garde* : seuil de surface le plus prudent des trois textes (environ 11 % selon WCAG, 20 % ici, 25 % chez GAG) ; attention aux **filets de but et bandes de tonte de la pelouse**, qui sont des motifs à bandes : contraste entre bandes sous 10 %.
- *Ce que j'écarte* : rien.

#### Avoid flickering images and repetitive patterns — Game Accessibility Guidelines, s. d.
https://gameaccessibilityguidelines.com/avoid-flickering-images-and-repetitive-patterns/
- *Ce qu'elle apporte* : à éviter : séquence d'éclairs de plus de 5 s ; plus de 3 éclairs par seconde sur 25 % de l'écran ou plus ; motifs répétés en mouvement sur 25 % ou fixes sur 40 % (plus de 5 bandes contrastées en mouvement ou 8 fixes). Tout passage vers ou depuis le rouge compte comme éclair. Si c'est inévitable : avertissement et option de désactivation. Ne jamais nommer un réglage « mode sans épilepsie » : décrire ce qu'il fait.
- *Ce que je garde* : libellé descriptif (« Réduire les effets », « Éclairs d'écran ») ; aucune séquence d'éclairs longue, y compris la célébration de but.
- *Ce que j'écarte* : rien.

#### Avoid (or provide option to disable) any difference between controller movement and camera movement — Game Accessibility Guidelines, s. d.
https://gameaccessibilityguidelines.com/?p=3296
- *Ce qu'elle apporte* : tout écart entre ce que fait le joueur et ce que montre la caméra (secousse ou inclinaison de caméra, flou de mouvement, aberration chromatique, caméra qui se tourne seule) peut provoquer le mal des simulateurs ; le risque augmente avec chaque effet ajouté. Niveau « intermédiaire », catégorie vision.
- *Ce que je garde* : l'option coupe ensemble secousse, inclinaison, zooms automatiques, flou et aberration chromatique ; ne pas empiler ces effets même quand l'option est inactive.
- *Ce que j'écarte* : rien.

#### Making Games Better for Players with Cognitive Disabilities (transcription) — Mark Brown, Game Maker's Toolkit, s. d.
https://amara.org/subtitles/XpwT9alZRHzV/en/1/download/Making%20Games%20Better%20for%20Players%20with%20Cognitive%20Disabilities%20%20Designing%20for%20Disability.en.txt
- *Ce qu'elle apporte* : le mal des simulateurs vient du désaccord entre l'œil (qui voit du mouvement) et l'oreille interne (immobile) ; laisser couper secousse, balancement et flou ; préférer les transitions douces aux coupes sèches et aux zooms rapides. La surcharge sensorielle vient surtout des éclairs rapides et des motifs réguliers en mouvement.
- *Ce que je garde* : zoom de but progressif, pas de « snap ».
- *Ce que j'écarte* : conseils propres à la vue subjective.

#### Motion Sickness Accessibility in Video Games — Madeline Miller (blog), s. d.
https://madelinemiller.dev/blog/motion-sickness-accessibility/
- *Ce qu'elle apporte* : déclencheurs courants : champ de vision, secousse d'écran et balancement, flou de mouvement, grandes textures répétées, cadence d'images. Les options doivent être accessibles **avant** le début de la partie.
- *Ce que je garde* : option visible dès le premier écran et dans le menu pause.
- *Ce que j'écarte* : le chiffre « jusqu'à un tiers des gens », donné sans source.

#### Ensure no essential information is conveyed by a colour alone — Game Accessibility Guidelines, s. d.
https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-colour-alone/
- *Ce qu'elle apporte* : la confusion rouge-vert touche environ 8 à 10 % des hommes. Doubler la couleur par un texte, un symbole, un motif ou une forme, de préférence par défaut. Pour deux équipes : orange contre bleu, avec en plus un écart de clarté (bleu clair contre orange foncé). Les filtres qui recolorent tout l'écran sont déconseillés ; laisser choisir les couleurs. Tester avec un simulateur (Color Oracle) à sévérité maximale ; le rouge paraît souvent plus sombre.
- *Ce que je garde* : équipes distinguées par la clarté **et** un motif de maillot ; effets d'équipe (traînée, halo du porteur) doublés par une forme ; jamais « vert = bon, rouge = mauvais » seul.
- *Ce que j'écarte* : rien.

#### Types of Color Vision Deficiency — National Eye Institute (NIH), s. d.
https://www.nei.nih.gov/learn-about-eye-health/eye-conditions-and-diseases/color-blindness/types-color-blindness
- *Ce qu'elle apporte* : trois familles : rouge-vert (deutéranomalie, la plus fréquente, protanomalie, protanopie, deutéranopie), bleu-jaune (tritanomalie, tritanopie) et monochromatie (rare). Protanomalie et tritanopie rendent aussi certaines couleurs moins lumineuses.
- *Ce que je garde* : le rouge ne doit jamais porter seul une alerte : il peut paraître sombre.
- *Ce que j'écarte* : aucun chiffre de fréquence sur cette page.

#### Color Universal Design — Masataka Okabe et Kei Ito, date non relevée sur la page
https://jfly.uni-koeln.de/color/
- *Ce qu'elle apporte* : fréquence de la confusion rouge-vert chez les hommes : environ 8 % (origine européenne), 5 % (asiatique), 4 % (africaine) ; tritanopie donnée à 0,001 %. Principes : palette identifiable par tous, **formes, positions, types de trait et motifs en plus de la couleur**, noms de couleur explicites. Remplacer le rouge pur par du vermillon et le vert par un vert bleuté ; assurer un contraste de clarté et de saturation ; les couleurs peu saturées se confondent.
- *Ce que je garde* : vermillon, vert bleuté, orange, bleu, bleu ciel, jaune comme base de palette d'effets ; teintes vives, jamais deux pastels à distinguer.
- *Ce que j'écarte* : la palette n'est donnée qu'en image sur la page : je n'ai pas lu ses valeurs RVB (seul le vermillon #FF2000 figure en clair).

#### Designing for Color blindness — Martin Krzywinski, Canada's Michael Smith Genome Sciences Centre, s. d.
https://mkweb.bcgsc.ca/colorblind
- *Ce qu'elle apporte* : environ 8 % des hommes et 0,5 % des femmes d'origine européenne ont une forme de déficience ; palette de 7 couleurs plus le noir d'après Wong (2011).
- *Ce que je garde* : les deux fréquences.
- *Ce que j'écarte* : pas de valeurs de palette en clair.

#### Understanding SC 1.4.1 Use of Color (A) et SC 1.4.11 Non-text Contrast (AA) — W3C, WCAG 2.2
https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html · https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- *Ce qu'elles apportent* : la couleur ne doit pas être le seul moyen visuel de porter une information ; deux couleurs dont le rapport de contraste de luminance atteint 3:1 offrent déjà une distinction supplémentaire, sauf si le joueur doit reconnaître une couleur précise. Les composants d'interface et objets graphiques utiles doivent avoir 3:1 avec les couleurs voisines. Formules : L = 0,2126 R + 0,7152 V + 0,0722 B (canaux linéarisés) ; contraste = (L1 + 0,05) / (L2 + 0,05).
- *Ce que je garde* : **3:1 minimum** entre un effet porteur d'information (anneau du porteur, marqueur du receveur, ballon) et la pelouse, vérifié de jour **et** de nuit.
- *Ce que j'écarte* : les exceptions (logos, éléments inactifs).

#### Accessible colour palettes — Office des publications de l'UE, Data Visualisation Guide, s. d.
https://data.europa.eu/apps/data-visualisation-guide/accessible-colour-palettes
- *Ce qu'elle apporte* : 1 homme européen sur 12 a une faiblesse rouge-vert. Le bleu est la base la plus sûre ; bleu avec orange ou rouge restent distincts dans les trois grands types. Des couleurs qui diffèrent en clarté restent lisibles en noir et blanc. Un liseré blanc entre éléments voisins les garde séparables.
- *Ce que je garde* : liseré clair ou sombre autour du ballon et des marqueurs.
- *Ce que j'écarte* : conseils propres aux graphiques.

---

### 4. Son des effets

#### Recommandation UIT-R BT.1359-1, Relative timing of sound and vision for broadcasting — UIT, 1998
https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1359-1-199811-I!!PDF-E.pdf
- *Ce qu'elle apporte* : seuils moyens de détection du décalage : environ +45 ms (son en avance) à −125 ms (son en retard) ; seuils d'acceptabilité : environ +90 ms à −185 ms. Une note de dégradation correspond à environ 60 ms de plus.
- *Ce que je garde* : le son d'impact ne part **jamais avant** l'image de plus de 45 ms, et n'arrive pas plus de 125 ms après. L'oreille tolère mieux un son en retard qu'en avance.
- *Ce que j'écarte* : la chaîne de diffusion télévisée. Mesures faites sur de la télévision, pas sur un jeu interactif : pour un geste du joueur, je vise plus serré (voir règles).

#### Web Audio API (spécification), sections DynamicsCompressorNode et latence — W3C Audio Working Group, brouillon de l'éditeur, 2026
https://webaudio.github.io/web-audio-api/
- *Ce qu'elle apporte* : valeurs par défaut du compresseur : seuil −24 dB (de −100 à 0), genou 30 dB (0 à 40), rapport 12 (1 à 20), attaque 0,003 s, relâchement 0,25 s (0 à 1 s chacun) ; anticipation fixe de 0,006 s, donc 6 ms de latence et une queue ; gain de rattrapage automatique. `latencyHint` vaut « interactive » par défaut ; `baseLatency` (exemple : 2 × 128 / 44 100 ≈ 5,8 ms) et `outputLatency` exposent la latence. Les échantillons ont une plage nominale de [−1, 1] sans y être limités.
- *Ce que je garde* : le compresseur commun ajoute 6 ms à tout ; garder `latencyHint: "interactive"` ; lire `baseLatency + outputLatency` pour le diagnostic ; régler explicitement seuil, rapport, attaque et relâchement au lieu de garder les défauts (rapport 12 et gain de rattrapage automatique font « pomper »).
- *Ce que j'écarte* : rien. Remarque de ma part, non sourcée ici : avec 3 ms d'attaque, ce nœud n'est pas un limiteur strict ; un transitoire très bref peut passer.

#### DynamicsCompressorNode — MDN Web Docs, consultée déc. 2026
https://developer.mozilla.org/en-US/docs/Web/API/DynamicsCompressorNode
- *Ce qu'elle apporte* : le nœud baisse les passages les plus forts pour éviter écrêtage et distorsion quand plusieurs sons s'additionnent ; attaque et relâchement sont définis comme le temps pour réduire ou remonter le gain de 10 dB ; `reduction` donne la réduction en cours.
- *Ce que je garde* : surveiller `reduction` en développement : si le compresseur travaille en permanence, c'est le mixage amont qui est trop fort.
- *Ce que j'écarte* : rien.

#### AudioParam.setTargetAtTime() — MDN Web Docs, consultée déc. 2026
https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/setTargetAtTime
- *Ce qu'elle apporte* : approche exponentielle d'une cible : après n constantes de temps, le chemin parcouru vaut 1 − e⁻ⁿ (63,2 % à 1, 86,5 % à 2, 95 % à 3, 99,3 % à 5). Pour atteindre environ 95 % en une durée donnée, prendre une constante égale au tiers de cette durée. Adaptée aux phases de chute et de relâchement d'une enveloppe ; pour une arrivée à heure fixe, utiliser `exponentialRampToValueAtTime`, qui échoue si une valeur vaut 0.
- *Ce que je garde* : queue d'un son et retour de « ducking » par `setTargetAtTime` avec constante = durée / 3 ; attaque par `linearRampToValueAtTime` ; cible minimale 0,001 plutôt que 0 pour les rampes exponentielles.
- *Ce que j'écarte* : rien.

#### Web Audio API best practices — MDN Web Docs, consultée déc. 2026
https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices
- *Ce qu'elle apporte* : créer ou reprendre le contexte dans un geste de l'utilisateur (sinon état `suspended`) ; pour tout ce qui dépend du temps, passer par les méthodes d'automation des `AudioParam` plutôt que par `.value`, les méthodes l'emportant sur une affectation directe ; tampons pour les sons courts, élément média pour les longues pistes.
- *Ce que je garde* : déverrouillage au premier appui (clavier, manette, toucher) ; aucune affectation de `.value` pendant une enveloppe.
- *Ce que j'écarte* : les bibliothèques tierces.

#### A Tale of Two Clocks — Chris Wilson, web.dev (Google), date non relevée sur la page
https://web.dev/articles/audio-scheduling
- *Ce qu'elle apporte* : les minuteries JavaScript glissent de dizaines de millisecondes (mise en page, ramasse-miettes) ; l'horloge audio `currentTime` est précise à l'échantillon et tourne sur un autre fil. Schéma : une minuterie toutes les 25 ms qui programme ce qui tombe dans les 100 ms à venir ; un rappel dû à 270 ms exécuté à 320 ms ne casse rien. Le dessin (`requestAnimationFrame`) lit l'horloge audio. Latence du système audio : de quelques millisecondes à environ 50 ms.
- *Ce que je garde* : tout son est daté en `currentTime` ; un impact immédiat part à `currentTime` (sans anticipation) ; les séquences (jingle de but, chant du public) utilisent la fenêtre 25 ms / 100 ms.
- *Ce que j'écarte* : l'anticipation de 100 ms pour les impacts : elle ajouterait du retard perceptible à un geste.

#### Advanced techniques: Creating and sequencing audio — MDN Web Docs, consultée déc. 2026
https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Advanced_techniques
- *Ce qu'elle apporte* : exemples complets : enveloppe par `setValueAtTime` puis `linearRampToValueAtTime` (après `cancelScheduledValues`), bruit blanc dans un `AudioBuffer` filtré par un passe-bande (1 000 Hz par défaut), nouvel oscillateur et nouvelle source créés à chaque déclenchement, ordonnanceur 25 ms / 0,1 s.
- *Ce que je garde* : un tampon de bruit **partagé** créé une fois, des sources jetables par déclenchement ; toujours `cancelScheduledValues` puis `setValueAtTime` avant une rampe.
- *Ce que j'écarte* : la page n'explique ni le caractère jetable des nœuds ni leur coût.

#### Web Audio API performance and debugging notes — Paul Adenot (Mozilla), 2016
https://padenot.github.io/web-audio-perf
- *Ce qu'elle apporte* : coût par nœud : `GainNode` quasi gratuit, `BiquadFilterNode` léger (environ 5 multiplications et 4 additions par échantillon), compresseur peu coûteux avec 6 ms d'anticipation, panoramique `equalpower` bon marché, HRTF et `ConvolverNode` très chers. Un `AudioBuffer` pèse longueur × canaux × 4 octets et peut être partagé. Latence de sortie : environ 10 ms sous Windows, quelques millisecondes sous macOS/iOS, 30 à 40 ms sous Linux/PulseAudio, de 12,5 à 150 ms sous Android. Sur mobile, remplacer la convolution par retards et filtres.
- *Ce que je garde* : pas de HRTF ni de convolution ; filtres biquad, gains et panoramique `equalpower` ou stéréo ; tampons mono partagés ; budget de latence par plateforme.
- *Ce que j'écarte* : conseils sur le traitement en JavaScript.

#### Mobile Audio Issues — Abratabia (guide web), 2026
https://www.abratabia.com/web-game-audio/mobile-audio-issues.php
- *Ce qu'elle apporte* : un seul `AudioContext` ; l'interrupteur silencieux de l'iPhone coupe tout le Web Audio sans que le script le sache ; reprise après interruption sur `statechange` ; suspendre le contexte quand la page est masquée ; limiter à 16 à 20 sons simultanés sur mobile (32 à 64 sur ordinateur) ; le Bluetooth ajoute 100 à 300 ms que le script ne peut pas compenser.
- *Ce que je garde* : plafond de voix distinct mobile/ordinateur avec vol de la voix la plus ancienne ou la plus faible ; `suspend()` sur `visibilitychange` ; message d'aide « vérifiez le mode silencieux » si aucun son.
- *Ce que j'écarte* : les chiffres de voix et de mémoire ne sont pas sourcés : à mesurer sur appareil.

#### BaseAudioContext.state — MDN Web Docs, consultée déc. 2026
https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state
- *Ce qu'elle apporte* : états `suspended`, `running`, `closed`, et `interrupted` sur Safari iOS quand l'utilisateur quitte la page ou éteint l'écran ; il faut alors appeler `resume()` avant de rejouer.
- *Ce que je garde* : vérification de l'état avant chaque déclenchement.
- *Ce que j'écarte* : rien.

#### Synthesising Sounds with Web Audio API — Aqilah Misuary, Sonoport, 2016 (d'après Chris Lowis)
https://sonoport.github.io/synthesising-sounds-webaudio.html
- *Ce qu'elle apporte* : recettes chiffrées de percussions sans échantillon. Grosse caisse : deux oscillateurs superposés (triangle 120 Hz et sinus 50 Hz) dont fréquence et gain chutent en rampe exponentielle vers 0,001 en 0,5 s. Caisse claire : bruit de 0,2 s passé dans un passe-haut glissant de 100 à 1 000 Hz, plus un triangle à 100 Hz. Charleston : six carrés aux rapports inharmoniques, passe-bande 10 kHz, passe-haut 7 kHz, 0,05 s.
- *Ce que je garde* : gabarit d'un impact de ballon : corps tonal à chute de hauteur (frappe grave) + bruit filtré court (claquement du cuir) ; poteau = partiels inharmoniques ; filet = bruit filtré plus long.
- *Ce que j'écarte* : les durées de 0,5 s, trop longues pour un contact répété. L'article d'origine de Chris Lowis (dev.opera.com) redirige désormais ailleurs : non lu.

#### First-person shooter gun sound design — Mark Kilborn, Li & Ortega, 2025
https://www.liortega.com/post/first-person-shooter-gun-sound-design
- *Ce qu'elle apporte* : découpage en cinq couches réglables séparément : transitoire (attaque), corps, sous-grave, mécanique, queue. Le grave est visé vers 80 Hz, qui passe mieux sur ordinateur portable et petits haut-parleurs ; la queue entre en léger fondu pour laisser respirer le corps ; un petit décalage entre transitoire et corps change la taille perçue ; rendre les sons à leur niveau d'usage.
- *Ce que je garde* : trois couches par impact (transitoire, corps, queue) avec gains séparés ; pas d'énergie utile sous environ 80 Hz, inaudible sur téléphone.
- *Ce que j'écarte* : la chaîne de plugins et les enregistrements d'armes.

#### What Makes Combat Hits Feel Heavy in Action Games? — Moiz Banoori, eXputer, 2026
https://exputer.com/features/what-makes-combat-hits-feel-heavy-action-games/
- *Ce qu'elle apporte* : même découpage (contact bref et brillant, corps, couche grave qui donne le poids, queue courte) ; le son remplit la pause du hit-stop et s'allonge avec elle ; un son qui arrive juste après le contact visuel paraît détaché.
- *Ce que je garde* : moduler surtout la couche grave et la durée selon la force de frappe.
- *Ce que j'écarte* : article en partie promotionnel, sans mesure.

#### The Power of Pitch Shifting — George Prosser, Game Developer (blog), s. d.
https://gamedeveloper.com/audio/the-power-of-pitch-shifting
- *Ce qu'elle apporte* : un petit décalage de hauteur aléatoire à chaque lecture réduit la répétition sans s'entendre comme tel ; un demi-ton vaut un facteur 2^(1/12) ≈ 1,06 ; monter d'un demi-ton par action enchaînée ; lier la hauteur à l'intensité du choc.
- *Ce que je garde* : variation aléatoire légère sur passes, contrôles et pas ; montée par demi-ton sur une série de passes réussies ; hauteur liée à la vitesse du ballon.
- *Ce que j'écarte* : aucune plage chiffrée pour l'aléatoire.

#### How to maintain immersion (+ reduce repetition & listening fatigue) in game audio — Bjørn Jacobsen, A Sound Effect, 2018
https://www.asoundeffect.com/game-audio-immersion/
- *Ce qu'elle apporte* : la fatigue vient des sons fréquents, pas des grands moments. Découper un son en couches à variantes multiplie les combinaisons (5 variantes sur 3 couches = 125). Environ dix variantes quasi identiques pour des pas ; une variante qui ressort relance la détection de motif. Empêcher une même couche de se superposer à elle-même. « Score de nuisance » relevé en test de jeu.
- *Ce que je garde* : soigner d'abord passe, contrôle et pas ; variantes proches les unes des autres ; une même couche ne se recouvre pas ; noter en test les sons qui agacent.
- *Ce que j'écarte* : aucune plage de variation chiffrée.

#### IESD Mix Recommendations (Mix Ref Levels v03.02) — Game Audio Network Guild, IESD, 2015
https://www.audiogang.org/wp-content/uploads/2015/04/IESD-Mix-Ref-Levels-v03.02.pdf
- *Ce qu'elle apporte* : sonie moyenne recommandée : −24 LUFS (± 2) pour console, **−16 LUFS (± 2) pour mobile et portable**, crête vraie ≤ −1 dBTP, mesure selon UIT-R BS.1770.
- *Ce que je garde* : cible −16 à −18 LUFS pour un jeu de navigateur joué sur téléphone et portable ; crête ≤ −1 dBTP.
- *Ce que j'écarte* : niveaux d'écoute de studio.

#### Mastering a Game with Wwise, Part 1 — Audiokinetic (blog), 2024
https://audiokinetic.com/en/mastering-a-game-with-wwise-part1
- *Ce qu'elle apporte* : cibles PlayStation rappelées : −24 LUFS (console), −18 LUFS (portable), crête max −1 dBTP, plage de sonie max 20, mesure sur au moins 30 minutes représentatives. Le limiteur final ne doit attraper que des crêtes occasionnelles (vers −1 ou −2 dBFS) ; le mixage doit atteindre la cible sans lui ; la compression générale apporte peu à un jeu très dynamique et peut « pomper ».
- *Ce que je garde* : équilibrer les trois bus pour que le compresseur commun reste presque toujours inactif ; mesurer sur un match entier.
- *Ce que j'écarte* : outils Wwise.

#### Wwise HDR: Overview and Best Practices for Game Mixing — Audiokinetic (blog), s. d.
https://www.audiokinetic.com/en/blog/wwise-hdr-overview-and-best-practices-for-game-mixing
- *Ce qu'elle apporte* : principe du « ducking » par priorité : un son au-dessus du seuil baisse les autres selon l'écart de niveau ; suivre l'enveloppe du son déclencheur (légère attaque, fin anticipée) pour que les autres remontent sous sa queue ; une queue longue baisse trop longtemps ; ne pas confondre sonie et importance ; musique, voix et interface restent souvent hors du système.
- *Ce que je garde* : la baisse du public et de la musique suit l'enveloppe de l'évènement et se relâche **avant** la fin du son ; seuls quelques évènements (tir puissant, poteau, but, sifflet) déclenchent la baisse.
- *Ce que j'écarte* : pas de valeurs en dB ni en secondes transposables.

#### Bonus Feature: Game Audio Theory: Ducking — Game Developer (rédaction), 2009
https://gamedeveloper.com/audio/bonus-feature-game-audio-theory-ducking-
- *Ce qu'elle apporte* : résumé d'un article de Zachary Quarles : baisser discrètement tout sauf la piste prioritaire pour que l'information passe ; une action sans relâche devient un mur de bruit que le joueur finit par couper.
- *Ce que je garde* : prévoir des creux ; le public ne reste pas au maximum.
- *Ce que j'écarte* : aucune valeur ; l'article complet n'a pas été lu.

---

### 5. Sons libres de droits

#### CC0 1.0 Universal (résumé de la licence) — Creative Commons
https://creativecommons.org/publicdomain/zero/1.0/
- *Ce qu'elle apporte* : copie, modification, diffusion et usage commercial sans demander d'autorisation ni créditer ; ne couvre ni brevets ni marques, ni droits à l'image ou à la vie privée de tiers ; aucune garantie.
- *Ce que je garde* : CC0 (ou domaine public) est la seule famille de licences sans aucune obligation pour un jeu ; garder quand même un fichier de provenance.
- *Ce que j'écarte* : rien.

#### Freesound FAQ (licences) — Freesound, Music Technology Group, Universitat Pompeu Fabra
https://freesound.org/help/faq/
- *Ce qu'elle apporte* : la licence est choisie son par son par la personne qui dépose : CC0 (libre), CC BY (crédit obligatoire, usage commercial permis), CC BY-NC (pas d'usage commercial), ancienne Sampling+ (à éviter). Freesound ne garantit pas les droits ; du contenu illicite peut passer.
- *Ce que je garde* : si un échantillon est un jour nécessaire : filtrer sur CC0, vérifier le dépôt, noter l'URL et la date.
- *Ce que j'écarte* : CC BY-NC et Sampling+ dès qu'un sponsor ou une publicité entre en jeu.

#### Support (licence des ressources) — Kenney
https://kenney.nl/support
- *Ce qu'elle apporte* : toutes les ressources de jeu des pages de ressources sont en CC0, usage commercial permis, crédit facultatif. La page ne mentionne pas l'audio à part : vérifier le fichier de licence de chaque paquet.
- *Ce que je garde* : banque fiable de secours.
- *Ce que j'écarte* : rien.

#### GameAudioGDC (archive gratuite) — Sonniss
https://sonniss.com/gameaudiogdc/
- *Ce qu'elle apporte* : lots annuels (2015 à 2024, puis 2026) libres de redevance et utilisables commercialement, sans crédit obligatoire, à vie ; interdits : revente comme sons ou dans une banque, entraînement d'IA.
- *Ce que je garde* : utilisable dans un jeu fini ; ce n'est **pas** du CC0 (licence propriétaire à relire).
- *Ce que j'écarte* : le texte complet de la licence n'a pas été ouvert.

---

### Règles tirées

Chaque puce sépare ce qui est **sourcé** de ce qui est **ma proposition** pour Petit Goal.

1. **Réponse aux commandes.** Sourcé : moins de 100 ms pour paraître immédiat (Swink, via England). Proposition : le retour visuel et sonore d'un geste part au tic même de l'action ; aucun effet ne retarde une entrée.
2. **Durée d'un effet d'impact.** Sourcé : pic atteint dans le premier quart de la vie de l'effet, pas de traîne (guide Riot via VFX Apprentice). Non sourcé mais cohérent : pic 40 à 90 ms, extinction 120 à 220 ms (GamineAI). Proposition : pic 2 à 4 i (33 à 67 ms, 4 à 8 tics), disparition complète en 12 à 18 i (200 à 300 ms, 24 à 36 tics) ; au-delà, seulement des traces au sol qui ne couvrent pas le ballon.
3. **Hit-stop.** Sourcé : jeux de combat 7 à 16 i (≈ 117 à 267 ms) selon la force (Guilty Gear 7 et 10 ; Capcom 8, 12, 16 ; Smash 8 à 15 pour un coup à 15 %, plafonds 20 à 30) ; réduit quand il y a plus de joueurs (Smash Ultimate ×0,925 à ×0,75) ; projectiles et coups multiples plus courts ; vibration visuelle seulement, collisions intactes (Sakurai). Proposition : **aucune pause de la simulation à 120 Hz** ; « arrêt » local et visuel du ballon et du tireur : 0 pour passe et contrôle, 2 à 3 i (33 à 50 ms) pour tir fort, tacle ou arrêt du gardien, 4 à 6 i (67 à 100 ms) pour poteau ou barre ; ralenti ou pause globale réservés au but, quand le ballon n'est plus en jeu.
4. **Secousse de caméra, modèle.** Sourcé : trauma de 0 à 1 cumulé, secousse = trauma² (exposant 2 à 3), bruit continu, appliquée au rendu seulement (Eiserloh via Bevy et Godot) ; dirigée à l'opposé de l'action (Nijman) ; amplitude adaptée à la distance caméra (Sakurai). Proposition : trois graines de bruit (x, y, roulis), direction principale dans l'axe du tir.
5. **Secousse, amplitude et durée.** Sourcé (démos) : 20 px et 10° au maximum, 2 s de décroissance (Bevy) ; 0,1 rad de roulis à utiliser peu (Godot). Proposition : translation max ≈ 0,5 à 1 % de la hauteur d'écran (5 à 10 px en 1080p), roulis ≤ 0,5°, durée ≤ 150 ms pour un choc courant et ≤ 400 ms pour un but ; décroissance du trauma 2,5 à 6 par seconde ; **pas de secousse tant que le ballon est en jeu près d'un joueur humain**, sauf poteau et but ; préférer secouer le filet, le poteau ou le score (Bellenger).
6. **Éclairs.** Sourcé : au plus 3 éclairs par seconde ; éclair = paire de variations opposées ≥ 10 % de luminance relative avec image sombre < 0,80 ; rouge saturé R/(R+G+B) ≥ 0,8 ; zone sûre ≤ 25 % d'un champ de 10° (≈ 341 × 256 px sur 1024 × 768, soit ≈ 11 % de l'écran ; calcul de ma part) (WCAG 2.3.1) ; ≈ 20 % de l'écran (XAG 118) ; 25 % de l'écran et pas de séquence de plus de 5 s (GAG). Proposition : compteur global ≤ 2 éclairs par seconde glissante tous effets confondus ; tout éclair couvrant plus de 10 % de l'écran reste sous 10 % de variation de luminance ; un seul éclair plein écran par but, jamais rouge.
7. **Motifs.** Sourcé : bandes contrastées (contraste > 10 %) sur 20 % de l'écran ou plus = risque (XAG 118) ; plus de 5 bandes en mouvement sur 25 % (GAG). Proposition : bandes de tonte de la pelouse et maille du filet à moins de 10 % d'écart de luminance.
8. **Contraste et hiérarchie.** Sourcé : 3:1 de contraste de luminance pour un élément porteur d'information (WCAG 1.4.1 et 1.4.11) ; hiérarchie stricte, bruit minimal, effet à la taille de la zone réelle (Riot). Proposition : ballon, anneau du porteur, marqueur du receveur et gardien ≥ 3:1 sur la pelouse de jour et de nuit (de nuit : effets moins lumineux, liseré sombre ou clair) ; aucun effet opaque à plus de ≈ 30 % dans un rayon de deux diamètres de ballon ; un effet d'impact ≤ 12 à 18 % de la fenêtre (chiffre GamineAI, non sourcé) ; contrôle en niveaux de gris.
9. **Petit écran et vue de dessus.** Sourcé : amplitude à adapter à la distance caméra (Sakurai). Proposition : tailles d'effets exprimées en diamètres de ballon et en pourcentage d'écran, jamais en pixels fixes ; sur téléphone, moitié moins de particules et pas d'effet d'ambiance pendant l'action.
10. **Daltonisme.** Sourcé : ≈ 8 % des hommes et 0,5 % des femmes d'origine européenne (Okabe et Ito ; Krzywinski), deutéranomalie la plus fréquente (NEI) ; doubler la couleur par forme, motif ou symbole ; orange contre bleu avec écart de clarté (GAG) ; vermillon plutôt que rouge pur (Okabe et Ito). Proposition : équipes séparées par clarté + motif de maillot ; marqueurs d'état doublés d'une forme (anneau plein pour le porteur, chevron pour le receveur) ; test au simulateur à sévérité maximale.
11. **Synchronisation image/son.** Sourcé : détection à +45 ms (son en avance) et −125 ms (son en retard), acceptabilité +90 / −185 ms (UIT-R BT.1359-1) ; compresseur 6 ms ; sortie ≈ 10 ms (Windows), quelques millisecondes (macOS, iOS), 30 à 40 ms (Linux), 12,5 à 150 ms (Android) (Adenot) ; Bluetooth +100 à 300 ms (Abratabia). Proposition : son déclenché au même tic que l'image, daté en `currentTime` ; objectif ≤ 50 ms de retard total, jamais d'avance ; option « décalage audio » si casque Bluetooth.
12. **Niveaux.** Sourcé : −16 LUFS (GANG) à −18 LUFS (Sony, via Audiokinetic) pour mobile, crête ≤ −1 dBTP, limiteur presque inactif. Proposition (non sourcée) : crêtes d'effets vers −6 dBFS avant le compresseur, public 9 à 12 dB sous les effets, musique 12 à 15 dB sous les effets pendant le jeu ; compresseur réglé en filet de sécurité (seuil ≈ −6 dB, rapport 4 à 8, attaque 3 ms, relâchement 100 à 250 ms) ; à mesurer sur un match entier.
13. **Ducking.** Sourcé : la baisse suit l'enveloppe du son prioritaire et se relâche avant sa fin ; peu de sons y ont droit (Audiokinetic) ; 95 % de la cible atteints en 3 constantes de temps (MDN). Proposition (non sourcée) : public et musique −3 à −6 dB pendant 150 à 400 ms sur tir fort, poteau, sifflet ; −9 dB au plus sur le but ; descente en 20 à 30 ms (`linearRamp`), remontée par `setTargetAtTime` avec constante = durée / 3.
14. **Variation et synthèse.** Sourcé : un demi-ton = ×1,06 (Prosser) ; −0,25 à +0,1 chez Bellenger ; environ dix variantes pour des pas, variantes proches (Jacobsen) ; couches transitoire + corps + queue, grave utile vers 80 Hz (Kilborn) ; chute de hauteur exponentielle + bruit filtré (Sonoport) ; `GainNode` et biquad bon marché, pas de HRTF ni de convolution (Adenot) ; 16 à 20 voix sur mobile (Abratabia, non sourcé). Proposition : hauteur aléatoire ± 1 demi-ton (×0,94 à ×1,06) et gain ± 1,5 dB sur les sons fréquents, rien sur le jingle de but ; impact = transitoire 2 à 5 ms + corps 30 à 80 ms + queue ≤ 150 ms ; plafond 16 voix sur mobile et 32 sur ordinateur ; même son jamais relancé à moins de 30 ms d'intervalle.
15. **Ce que « Réduire les effets » doit couper.** Sourcé : secousse et inclinaison de caméra, flou de mouvement, aberration chromatique, mouvements automatiques de caméra (GAG, XAG 117) ; éclairs et effets plein écran (GAG, XAG 117) ; animations de mouvement non essentielles, remplacées par des fondus (WCAG 2.3.3, MDN) ; valeur par défaut tirée de `prefers-reduced-motion` ; curseur 0 à 100 % plutôt qu'interrupteur seul (Halo Infinite cité par XAG 117) ; accessible avant la partie (Miller) ; libellé descriptif, jamais « mode épilepsie » (GAG). Proposition : coupe aussi le ralenti et le zoom de but, l'arrêt visuel local, les particules d'ambiance, et ramène les éclairs à un simple changement de teinte ≤ 5 % de luminance ; **garde** le son, les marqueurs de jeu (porteur, receveur), la traînée courte du ballon et un retour d'impact statique.

---

### Non vérifié / connu seulement par description

- **« The art of screenshake » (Nijman, 2013)** : vidéo non vue. Connue par l'article de Game Developer, la liste des diapositives de Bayreuth et une recréation (devlog de DK Liao, sans chiffres). La durée de pause « d'environ 20 ms » attribuée à Nijman ne vient que d'une page secondaire en coréen (wikidocs.net/461505) : non vérifiée.
- **« Juice it or lose it » (Jonasson et Purho, 2012)** : vidéo non vue ; README du dépôt et liste de Bayreuth seulement ; code source non lu (accès refusé).
- **« Game Feel » (Swink)** : livre non lu ; article Gamasutra de l'auteur, une recension et la synthèse arXiv. Le cycle de correction de 240 ms (100 + 70 + 70 ms) et le seuil de 50 ms n'apparaissent que dans des extraits de recherche (page « skill » tierce, PocketGamer.biz) : non repris dans les règles.
- **« Juicing Your Cameras With Math » (Eiserloh, GDC 2016)** : vidéo et diapositives non lues (le site des diapositives était injoignable). Modèle connu par deux mises en œuvre qui s'en réclament (Bevy, KidsCanCode) et une note d'auditeur ; la règle « translation + rotation en 2D, rotation seule en 3D » repose sur cette seule note et des commentaires de forum vus en extrait.
- **Vidéos de Sakurai** (« Eight Hit Stop Techniques », « Screen Shake ») : non vues ; la première par le résumé de Nintendo Wire, la seconde seulement par un extrait de la page coréenne (petite secousse verticale seule, moyenne avec ajout d'horizontale) : non vérifiée.
- **Guide de style VFX de League of Legends (PDF Riot, 2017)** : l'URL redirige vers l'accueil ; connu par le résumé de VFX Apprentice. Ses plages chiffrées de valeur et de saturation ne sont pas lues.
- **Kao (2020)** : résumé seulement. **Ban et Ujitoko (2021)** (une pause longue réduit le sentiment d'être l'auteur du geste) : connu par la page coréenne seulement.
- **Folmer Kelly, « Don't Juice It or Lose It »** : vidéo non vue, compte rendu court.
- **Article d'origine de Chris Lowis** sur la synthèse de batterie : l'URL redirige ; lu à travers l'adaptation de Sonoport.
- **Ralenti et accessibilité** : aucune recommandation trouvée dans XAG 117 ni dans les pages GAG lues ; la coupure du ralenti par « Effets réduits » est ma proposition.
- **Durée maximale d'un effet pendant l'action, opacité maximale près du ballon, amplitude de secousse en pourcentage d'écran, niveaux relatifs des bus, profondeur et durée du ducking, plage de variation de hauteur** : aucune valeur normative trouvée ; toutes les valeurs données sont mes propositions, à valider en test de jeu.
- **Chiffres d'Abratabia** (16 à 20 voix, Bluetooth 100 à 300 ms) et **de GamineAI** : affirmations d'auteur sans source.
- **ASWG-R001 de Sony** : non lu directement (cité par Audiokinetic et par des extraits). **EBU R37, ATSC IS-191** : non lus.
- **Comportement de l'interrupteur silencieux d'iOS** : confirmé par un guide tiers et des extraits de tickets WebKit (le ticket 237878 ouvert ne l'explique pas) ; à tester sur appareil, le comportement ayant changé selon les versions d'iOS.
- **Cadence de 60 i/s** des jeux de combat cités : hypothèse de conversion, non écrite sur les pages lues.
