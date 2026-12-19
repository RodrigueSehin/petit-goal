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
