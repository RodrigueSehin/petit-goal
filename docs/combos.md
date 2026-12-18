# Combos

## Enchaîner deux touches de balle

Le passeur lance l’action. Utilise le trajet pour préciser ce que son partenaire doit faire. Un anneau grandit à la réception et devient doré après la commande. La flèche suit le joueur qui attend le retour. Le gardien avance sur un tir annoncé. La course, la direction d’arrivée du ballon, la hauteur et la pression changent la dispersion.

Les [commandes détaillées](commandes.md#combos) donnent les équivalents du clavier, de la manette et du téléphone. Pour les quatre essais, le terrain et les défenseurs de niveau normal sont identiques à ceux de la série témoin. Chaque position reçoit 500 graines. L’essai témoin déclenche le tir 0,2 s après le contrôle. L’une-deux est suivie d’une frappe du joueur lancé. Pour mesurer l’interception, on ajoute un défenseur au milieu de la trajectoire de la première passe.

| Action | Geste | Buts / 1 500 | Après contrôle / 1 500 | Gain | Interceptions / 1 500 |
|---|---|---:|---:|---:|---:|
| Une-deux | Maintiens Appel et passe, puis redemande avant la réception dans les 1,5 s | 471 | 257 | +14,27 pts | 1 500 |
| Passe et frappe directe | Passe puis tire pendant le trajet | 438 | 257 | +12,07 pts | 1 500 |
| Profondeur et reprise | Sers dans l’espace et tire en vol, la tête prend les ballons hauts | 242 | 62 | +12,00 pts | 1 174 |
| Talonnade et frappe | Passe vers l’arrière et tire sur la remise | 378 | 174 | +13,60 pts | 1 500 |

## Jouer à trois

Chaque passe réussie rapporte un point. Une interception de passe en donne deux et un petit combo réussi ajoute trois points aux passes. Les gains doublent à la 135e seconde de jeu. Au plafond de 30, une équipe en possession dans le camp adverse peut utiliser une seule fois son enchaînement, hors engagement, touche, penalty et séance. Un contre dépense aussi la jauge.

Les deux relais sont de vrais ballons en jeu. Le ralenti à 60 % dure au maximum 180 pas de simulation, soit 2,5 secondes à l’écran. Les tribunes réagissent au départ. Le liseré reprend la couleur du maillot. Les effets distinguent les styles. Un finisseur avec une spéciale de frappe compatible et prête peut la jouer à la conclusion d’une frappe en force. Les autres spéciales restent désactivées pendant le mouvement collectif.

| Équipe | Combo | Enchaînement | Clavier · manette · tactile | Contre | Motif et son | Buts / 300 |
|---|---|---|---|---|---|---:|
| Les Mboms du Bloc · Yaoundé | **Triangle du Bloc** | Appui court, diagonale et frappe en force | O · L1 + R1 / LB + RB · Combo | Ferme la diagonale | Éclair · trois coups de tambour | 140 |
| Les Têtus du Carrefour · Yaoundé | **Bras de fer** | Remise en retrait puis passe appuyée et tir bas | O · L1 + R1 / LB + RB · Combo | Presse le pivot | Ondes · double choc | 121 |
| Les Sans-Frein de New Bell · Douala | **Express de New Bell** | Relais lointain, ballon décroisé et reprise | O · L1 + R1 / LB + RB · Combo | Suis le coureur | Sillage · sifflement bref | 122 |
| Les Coupe-Brume · Dschang | **Crête du matin** | Leurre intérieur, ballon haut et volée | O · L1 + R1 / LB + RB · Combo | Coupe le second ballon | Brume · écho montant | 118 |
| Les Talons de Sel · Kribi | **Marée haute** | Passe au large, centre en retrait et piqué | O · L1 + R1 / LB + RB · Combo | Bloque le centre | Vague · roulis | 149 |
| Les Filous du Métro · Paris | **Correspondance** | Passe masquée, talonnade et frappe rasante | O · L1 + R1 / LB + RB · Combo | Colle au dernier relais | Rails · deux notes de quai | 125 |
| Os Lisos do Morro · Rio | **Escada** | Dribble en diagonale, deux appels croisés et frappe | O · L1 + R1 / LB + RB · Combo | Serre le premier appui | Ruban · batucada | 128 |
| Los Pillos de Fiorito · Buenos Aires | **Patio** | Dos au but, déviation de côté et reprise | O · L1 + R1 / LB + RB · Combo | Ferme le retour | Soleil · claquements | 121 |
| I Lampi del Vicolo · Naples | **Vesuvio** | Renversement enroulé, remise et ballon piqué | O · L1 + R1 / LB + RB · Combo | Reste devant le finisseur | Spirale · sifflet ascendant | 124 |
| The Alley Foxes · Londres | **Underpass** | Relance tendue, rebond et demi-volée | O · L1 + R1 / LB + RB · Combo | Attaque le rebond | Chevrons · impact métallique | 136 |
| Yoru no Neko · Tokyo | **Néon** | Deux relais éclair inversés, extérieur du pied | O · L1 + R1 / LB + RB · Combo | Ferme le côté ouvert | Zigzag · impulsion double | 133 |

Ces mesures portent sur une attaque placée autour de dix mètres du but avec une première passe ouverte. Elles ne prédisent pas le score d’un match. La série défensive place ensuite un adversaire sur la ligne du premier relais. Les 11 enchaînements peuvent être coupés.

## Refaire les mesures

Le [banc de tests](../tests/combos.test.mjs) rejoue les entrées réelles et les séquences du moteur. Les 27 démonstrations et les exercices utilisent les mêmes commandes. Les 200 buts alternent les deux camps, deux formats d’écran, cinq animations, le Chrono et le Dimanche. Les gardiens n’apparaissent plus dans le plan du trio.

La campagne longue ajoute 30 graines pour chaque couple de difficulté et de contrôle. Le pilote vert conduit pendant 1,5 s avant de passer et tire dans les douze derniers mètres. La disponibilité est le premier instant où la commande est autorisée pour le camp humain. Le pilote ne la consomme pas. Sur 180 matchs, il a pu la déclencher dans 132 cas (73,33 %), tous après 60 % du temps de jeu.

`PETIT_GOAL_SOAK=1 node --experimental-strip-types --test tests/combos.test.mjs`
