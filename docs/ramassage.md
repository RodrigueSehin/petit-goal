# Qui va chercher le ballon ?

La décision appartient à la simulation de l’hôte. Elle se prend une fois à la sortie, au même pas de 1/120 s que le choix du joueur de reprise. `Delivery` calcule d’abord la durée de la remise habituelle de l’enfant. Cette durée sert de référence, y compris quand un autre enfant fournit une balle de réserve.

## Choix et trajet

`planPickup` part de la position réelle du relanceur et du point de reprise du ballon. Pour estimer où la balle roulera encore, la simulation utilise la voie calculée par `locate`, le freinage du terrain et une projection bornée à 720 ms. Une balle immobile reste sur place.

Le relanceur intervient à moins de 4,5 m du point de reprise et moins de 2,5 m derrière la ligne correspondante, lorsque la balle se trouve sous 1 m et se déplace à moins de 6 m/s. La trajectoire doit rester du bon côté, à l’écart de la cage et des enfants. Les sorties derrière la clôture de Peckham restent confiées aux ramasseurs.

À 4,5 m/s, deux trajets de 4,5 m et un geste de 450 ms prennent 2,45 s. La simulation retient la plus longue distance entre cet aller-retour théorique et le trajet réel, y compris le détour pour contourner un poteau. Si l’estimation atteint 2,6 s ou le temps du ramasseur, l’enfant intervient. Sinon, le joueur emploie le temps disponible pour marcher sur les tronçons inférieurs à 2 m et ralentir à l’approche du ballon. La commande de passage limite le reste de la scène à 340 ms, arrondies au pas supérieur, soit 41 pas maximum.

Le lanceur de touche et le gardien qui ramasse se penchent, saisissent la balle à deux mains et la calent contre le buste. Le gardien repose le ballon au sol. Au corner et dans les modes sans gardien, le relanceur bloque le ballon de la semelle et le ramène par deux touches. Le gardien fait de même lorsque la balle roule encore à plus de 1,5 m/s à ras du sol. Ce choix de pose précède la commande de relance, qui reste disponible après le retour.

Le ramasseur le plus proche suit la balle et effectue un pas de 16 cm sur sa voie avant de revenir. Les six enfants restent dans la simulation. En duo, les deux bits hauts du masque des enfants indiquent qui agit et comment. Les trames avec récupération directe ajoutent deux octets pour le temps témoin et la flexion du corps. Une trame suffit à l’invité, même s’il a perdu celle de la sortie.

## Mesures

Commande sous Node 22.22.2 avec la campagne activée par défaut.

```sh
node --experimental-strip-types --test tests/ramassage.test.mjs
```

Les 180 matchs au chrono reprennent les deux modes de contrôle, les trois difficultés, les graines 0 à 29 et les entrées de la campagne de `tests/match.test.mjs`. Le test suit les mêmes six enfants à chaque image à 60 Hz, soit 2 581 506 contrôles de présence et de position sur la campagne mesurée.

| Remise | Relanceur | Ramasseur | Total |
| --- | ---: | ---: | ---: |
| Touche | 72 | 456 | 528 |
| Sortie de but | 2 | 140 | 142 |
| Corner | 0 | 21 | 21 |
| Ensemble | 74 | 617 | 691 |

Les relanceurs interviennent sur 10,71 % des sorties et les enfants sur 89,29 %. Le seuil de 4,5 m est conservé. Aucun des 21 corners de cette campagne ne réunit toutes les conditions. Les 50 corners proches construits pour le test vérifient donc séparément le contrôle à la semelle.

Les 300 cas dirigés couvrent 50 sorties proches et 50 éloignées par type. À 4,4 m, le tireur rejoint la balle. À 4,5 et 4,6 m, l’enfant la rapporte. La hauteur, la vitesse, la profondeur derrière la ligne et le grillage font aussi l’objet de cas distincts. Les tests comparent le choix à 60, 120 et 144 Hz, le décodage côté invité, la durée et la continuité du dernier pas.

Sur le squelette de `motion.glb`, six séquences à 120 Hz couvrent les trois remises sur les deux bords. Au moins un pied reste en appui à chaque pas. Le déplacement horizontal maximal entre deux pas consécutifs d’un même appui est inférieur à 0,01 mm. Par rapport à la surface du ballon affiché, l’écart maximal est de 6,91 mm aux paumes sur 24 images de prise et de 1,14 mm sous la chaussure sur 10 images de blocage.
