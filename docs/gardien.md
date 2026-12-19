# Le gardien

| Format | Dans les buts |
|---|---|
| La Santé | Un gardien par camp en plus des trois joueurs de champ |
| Petit Goal | Aucun gardien. Avec les équipes de départ, Yvan et Brice jouent dans le champ |
| Tirs au but après un nul dans La Santé | Le gardien désigné par la simulation pour le duel |
| Entraînement | Un gardien par camp sur grand terrain |

Pour essayer la sortie d’Yvan, ouvre **Entraînement → Pause → Exercices → Les bases → Gardien volant**. Le chapitre **Spéciales des gardiens** donne accès aux [11 gestes de gardien](specials.md#au-poste-de-gardien) sans devoir terminer le parcours.

## Du départ de la balle à la relance

`src/keeperPose.ts` lit la position, la vitesse, le dernier frappeur, l’âge de l’action, les arrêts et la direction du plongeon. La simulation de `Match` conserve les décisions et les contacts. Le rendu ne lit jamais la cible du tireur pour prédire le côté. En sortie volontaire et pendant le retour dans le camp, la course ordinaire reprend. On peut donc contrôler une passe en retrait et continuer à conduire.

La garde emploie un écart de départ de 36,4 cm entre les pointes. Les appuis latéraux suivent la distance parcourue, avec une foulée croisée pour les longues corrections. Le saut d’appel retombe à 148 ms. Les mains s’ouvrent dans un duel rapproché. La hauteur de la balle et la distance latérale commandent la flexion et l’inclinaison du buste. Les bras visent le point de contact par cinématique inverse à deux segments, sans étirer les os. Le poignet tourne selon la hauteur pour distinguer la corbeille et la prise en W. La correction horizontale du corps reste inférieure à 30 cm.

Une prise rejoint ensuite la poitrine. Après une parade, les bras suivent brièvement la déviation et le buste se redresse. Une remise à la main adapte le mouvement à la portée et à la hauteur de départ. Si le ballon est au pied, l’animation de frappe conserve la priorité. Le mode `?anim=legacy` garde la pose antérieure.

## Vérification

Lancer `node --experimental-strip-types --test tests/keeperPose.test.mjs tests/keepers.test.mjs`. Les tests lisent les pivots réels de `motion.glb` dans des nœuds PlayCanvas et jouent les actions de `Match` sans navigateur.

| Banc reproductible | Résultat observé |
|---|---|
| 100 arrêts aux deux extrémités, trois niveaux | 100 avec une paume à moins de 18 cm du centre, 99 avec les deux et 45 prises sur 45 avec les deux |
| 100 départs de tirs, dont 25 penalties | Deux chaussures en l’air dès le départ dans 100 cas |
| Pas chassé à 2 m/s, 60 Hz, 87 intervalles d’appui | Vitesse moyenne de la pointe de 1,58 cm/s, aucun intervalle au-dessus de 20 cm/s, hauteur maximale de 3,08 mm |

Ce banc mesure la géométrie des os au contact. Il ne mesure ni la qualité du dessin des doigts ni la fluidité perçue sur téléphone. Les mouvements sont procéduraux. La réception complète sur le flanc, la séparation de chaque variante en clip Blender, les transitions entre appui et pas croisé en virage et les gestes spécifiques après un but restent à affiner.

## Le corps du gardien (prompt 6)

`src/keeperPose.ts` garde les décisions : côté, cible des gants, instant du contact, départ des relances. À chaque image posée il laisse une note au corps (`noter`, trois appels ajoutés). `src/corps/gardien.ts`, dernier étage de la [couche corps](personnages.md#squelette-010-et-couche-corps), exécute la pose avec le squelette complet. Il ne lit pas la cible du tireur et n'écrit rien dans `Match`.

| Moment | Ce que fait le corps |
|---|---|
| Garde | Bassin 14 cm plus bas à l'arrêt (genoux fléchis de 89 à 96°), pieds écartés de 7 cm chacun et genoux ouverts, buste penché de 21°, coudes bas et écartés, paumes vers le ballon à 0,86 m, 47 cm devant le bassin et 40 cm de l'axe, doigts vers le haut ; les mains suivent le ballon de 25° au plus. Ballon adverse à moins de 16 m : rebond de 3 cm à 1,9 Hz. Les chevilles reviennent où `keeperPose` les a posées, écart compris |
| Saut d'appel | Amorti à la retombée : le bassin plonge de 3 cm puis remonte |
| Ballon en main | Après 0,25 s, le gardien arme sa relance en 0,3 s : ballon derrière la hanche droite, buste tourné de 46° et en arrière, bassin reculé de 6 cm |
| Prise | Les deux paumes sur le ballon par cinématique inverse : en W au-dessus de la poitrine, en corbeille en dessous, devant et dessous quand le ballon est serré. Les épaules avancent de 14 cm au plus si une main est trop courte |
| Plongeon en jeu | Engagé quand l'écart latéral prévu à l'arrivée du ballon dépasse 0,64 m (en deçà la simulation capte debout). Le corps part le long de la ligne de but, épaules face au terrain : poussée sur la jambe côté ballon jusqu'à l'extension, envol balistique (bassin 12 cm plus haut au milieu de l'envol), réception jambe puis hanche puis flanc, 0,1 s au sol, relevé en 0,95 s sur le pied du dessus et la main du dessus. Parade en vol : seul le bras le plus proche du ballon y va, le bras du dessus passe devant le corps. Une dernière passe sort tout gant de la boîte devant le visage (repère de la tête, menton et longueur du gant compris) par le côté, le dessus ou le dessous, sauf au contact du ballon. Aucun gant, poignet ni avant-bras n'entre dans la sphère du crâne et de la coiffure (0,29 m) : le coude passe de l'autre côté, sinon la main passe au-dessus ou à côté de la tête ; une main sur le ballon y reste, seul son coude change de côté |
| Penalty | Le bassin reste celui de `src/shootout/physics.ts`, le gant qui va au ballon celui de `keeperPose`. En garde, les mains de la simulation (menton, coudes à hauteur d'épaule) sont remplacées par une garde basse : mains 16 cm au-dessus du bassin, 40 cm devant, paumes vers le tireur ; une feinte garde sa levée. Pendant l'appel, bras tendus vers le côté du plongeon. Le corps ajoute les clavicules, les jambes en ciseau puis couchées, la main du dessus en appui, la tête vers le ballon. Aucun état : la pose se lit sur l'horloge du tir |
| Relance à la main | Le buste part armé (tourné de −34°, en arrière de 10°) et passe à +34° penché de 24°, le bassin avance de 15 cm, chevilles tenues. La paume est derrière le ballon à la première image, le bras se tend vers la cible, puis les bras reviennent à la garde en 0,26 s |

La fenêtre de la simulation est courte : le plongeon s'allonge en 0,13 à 0,25 s, la parade bloque le gardien 0,31 s, puis il repart en pas chassés. Le corps affiché continue donc seul après le contact, sur une trajectoire monde, à 1,2 m au plus du gardien simulé (0,93 m mesuré). Il se presse quand la simulation le demande : nouveau tir pendant qu'il est au sol (relevé 3,2 fois plus rapide), gardien simulé qui repart (jusqu'à 1,8 fois), écart qui grandit. Si le jeu reprend le gardien pendant qu'il est à terre (ballon repris au pied, sortie), `keeperPose` ne le pose plus : le corps finit son relevé trois fois plus vite vers la pose que le jeu écrit (0,32 s mesuré, 15 cm de bassin par image au plus) au lieu de sauter du sol à la station debout. Une spéciale de gardien en cours passe devant : aucun plongeon ne s'engage et les bras restent à son geste. Sans couche corps (`?anim=legacy`, squelette sans clavicules), la pose est celle d'avant.

Mesures de `node --experimental-strip-types --test tests/gardien.test.mjs`, relevé du 19 décembre 2026 :

| Banc | Résultat |
|---|---|
| Garde, 130 images | Semelles à 1 mm du sol, genoux fléchis de 89 à 96°, paumes à 0,86 m, 47 cm devant le bassin |
| Pas chassés à 2 m/s | Glissement moyen de la semelle 0,120 m/s, contre 0,140 m/s étage au repos |
| 40 plongeons sur 107 tirs, deux gardiens | Peau, gants et chaussures au plus bas à +1 mm ; tissu à −33 mm ; écart maximal à la simulation 0,94 m ; durée 1,30 à 1,45 s ; d'un genou au sol à debout en 0,25 s au moins ; 0 image où un gant masque le visage |
| 100 arrêts | Paume la plus proche du ballon : 0,1 mm en médiane, 2,1 mm au 9ᵉ décile, 37 mm au pire. 51 prises, deux paumes : 4,2 mm au 9ᵉ décile, 6,9 mm au pire. Ballon tenu : 0 mm |
| 18 plongeons de penalty | Peau au plus bas à +1 mm, tissu à +14 mm, épaule du dessous à 17 cm du sol, paume d'appui entre 2,0 et 5,8 cm du sol |
| Relance | Paume à 43 mm du ballon au lâcher, coude ouvert à 160° |
| 5 plongeons repris par le jeu (ballon au pied) | Relevé en 0,32 s au plus, bassin à 15 cm par image au plus, peau au-dessus du sol |
| 200 penalties de référence, corps posé | 148 arrêts, 46 buts, 6 ratés, comme `penalty-apres.csv` |

Limites. Le pied ne peut pas décoller le talon en garde : la correction d'appuis de `src/sole.ts` pose la semelle à plat. Couché, le maillot et le short passent jusqu'à 33 mm sous le sol, la peau non. Au penalty le bassin simulé reste à 32 cm du sol une fois couché, l'épaule du dessous flotte à 17 cm. Pour un ballon à moins d'un mètre de l'axe, la simulation amène l'épaule près du ballon : les bras sont pliés au contact, l'extension complète ne se voit qu'au-delà. Pendant le relevé, la hâte est bornée à 1,25 (3,2 sur un nouveau tir, davantage seulement pour poser au pied un ballon tenu) : d'un genou au sol à debout en 0,25 s au moins sur les 40 plongeons du banc. La relance n'a qu'un élan simulé : le ballon passe sur la hanche pendant la prise, puis repart du point de la simulation.
