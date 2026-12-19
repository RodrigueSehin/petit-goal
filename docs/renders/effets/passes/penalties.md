# Passes · penalties, caméra et temps

Famille `src/vfx/familles/penalties.ts` et module commun `src/vfx/feel.ts`. Images prises avec le [banc](../README.md), en 960 × 540 sauf mention. Les cinq agents écrivent en même temps dans le dépôt : pour ne pas filmer le travail à moitié fait des autres, les passes 1 et 2 sont tournées depuis une copie de `HEAD` où seuls mes fichiers sont à jour (`--root`), les clips « après » depuis le dépôt.

## Choix pris sans poser de question

| Choix | Raison |
| --- | --- |
| Les effets lisent `m.spot` (pas de frappe, contact, poteau, résultat), pas les moments du match | La réalisation (`cinema.ts`) montre une **copie** du match pendant son ralenti et sa reprise : cette copie n'a aucun événement. `m.spot` existe sur la copie comme chez l'invité (`shootout/link.ts` l'envoie tel quel). |
| Tension = couronne de **lignes de concentration** posée au sol, pas un voile sombre | Un assombrissement ne se voit pas sur un sol déjà sombre (Tokyo et Londres de nuit). Des coins sombres à liseré clair se lisent partout, et rappellent les cases de manga sans emprunter un dessin précis. Le centre reste vide : ballon et tireur ne sont jamais couverts. |
| Élan en trois battements : deux couronnes qui se referment (0 et 0,3 s), la frappe est le troisième | `SON.tension` joue deux coups à 0,3 s d'écart, l'élan dure 0,6 s : image et son tombent ensemble, et la frappe arrive sur le temps suivant. |
| Éclat **creux** au gant (dix rayons autour d'un vide de 0,45 m) | Le gardien est vu de dos ou de face selon l'écran (vue du tireur, vue du gardien) : rien ne peut être « derrière le ballon » dans les deux vues. Un éclat creux entoure gant et ballon sans les couvrir, d'où qu'on regarde. |
| Formes d'impact comptées en temps réel (`tune`) | Le cinéma gèle la scène 60 à 75 ms puis la ralentit à 0,3 : une forme de 0,1 s y resterait 0,4 s à l'écran. L'éclat et l'éclair vivent donc 0,03 s de scène pendant le ralenti (0,1 s réel avec le gel), 0,1 s sinon. Les éclats et les ondes, eux, suivent le ralenti comme le ballon. |
| Le gel de la séance reste celui de `cinema.ts` ; `feel.stop` n'est demandé qu'au poteau et au but vus en direct | Pendant le ralenti le pas de la scène est étiré : un arrêt sur image de 83 ms y durerait 280 ms. Le gel du cinéma tient déjà l'image de l'impact, effets dessinés. |
| Secousse de l'arrêt : enveloppe et horloge du cinéma, passées à `feel.drive` | La mise en scène garde sa durée (0,27 s) et son enchaînement ; le module commun applique ses limites (deux départs par seconde, plafond de 0,16 m, option « Réduire les effets »). L'ancienne secousse valait 1,3 px au plus : invisible. Elle vaut maintenant celle d'un but. |
| Débris selon le sol : brins sur l'herbe, grains et bouffée sur la terre et le sable, bouffée claire sur le dur | Les anciens éclats 2D dessinaient des traits verts sur le béton de Rio et de Londres. |
| Arrêt sur image : l'image de l'impact est rendue, puis tenue ; les effets attendent pendant l'arrêt | Tel que livré, `index.ts` sautait le rendu dès l'image de la demande : l'écran gardait l'image d'**avant** l'impact et la forme d'impact n'était jamais vue à sa naissance. Contourné dans `feel.ts` (voir passe 1). |

## Passe 1 · poser les effets

Regardé : images fixes de `penalty-arrete` (Tokyo, jour), `penalty-marque` (Kribi, nuit), `penalty-poteau` (Londres, nuit) à huit instants chacune, puis les trois clips du palier A et leurs images extraites ; `camera-poteau` et `camera-but` image par image.

Défauts vus, et ce qui a été corrigé dans la passe :

- **Couronne de tension invisible** au repos (opacité 0,3, presque éteinte entre deux battements) et perdue sur le bleu nuit de la surface. Opacité 0,62, liseré clair sur les deux bords des coins, rayon ramené de 3,7 à 2,9 m.
- **Éclat d'arrêt trop gros** : une étoile pleine de 2 m cachait le buste du gardien pendant le gel. Remplacée par dix rayons séparés ; l'anneau d'or épais (aspect de cible) par deux cercles fins.
- **Éclats illisibles** à 24 m : des traits de 0,3 m ne montrent que leur contour d'encre, des aiguilles noires. Sept lentilles de 1 m, grosses et peu nombreuses.
- **Bouffée verte** sur le ballon à la frappe (teinte de l'herbe). Sur l'herbe, seuls des brins volent.
- **But** : trois anneaux épais faisaient une cible de 6 m et le dernier, crème, fondait en brouillard. Un anneau épais aux couleurs du tireur puis deux cercles fins, plus courts.
- **Poteau** : l'étoile couvrait le ballon à 78 %. Elle se pose sur le montant du côté opposé au ballon (33 % sur l'image du choc, 0 % ensuite).
- **Arrêt sur image du système** (`camera-poteau`, `camera-but`) : image de l'impact rendue, puis image tenue 2 et 5 pas, reprise nette. Le banc rend chaque image filmée même quand le jeu en sauterait une ; ces deux moments refont ce que fait la boucle du jeu.

Restent pour la passe 2 :

- l'étoile de la frappe couvre le ballon : **69 %** au pire sur `penalty-poteau` (image 57), au-dessus du plafond de 35 % ;
- le but de penalty est joué deux fois si la famille « buts » éclate aussi en séance ;
- rien n'a été regardé en vue du gardien, en 390 × 844 ni avec « Réduire les effets ».

Mesures du palier A (copie isolée) : particules en pointe 27 (`penalty-marque`), 22 (`penalty-arrete`), 18 (`penalty-poteau`) ; ballon couvert au plus 0,4 %, 11 % et 69 % ; boîte du tireur 6 %, 9 %, 7 %.

## Passe 2 · corriger ce que les images montrent

Regardé : `penalty-gardien` (nouveau moment, vue du gardien, Douala de jour, six instants), `penalty-arrete` du palier B en vue trois quarts et en 390 × 844 (Naples), `camera-poteau` et `camera-but` du palier B image par image, et une séance entière sous Node avec toutes les familles enregistrées (liste de chaque effet joué).

- **Étoile de la frappe** : relevée à 0,92 m, sa pointe basse touche le ballon sans le couvrir. Vue du gardien : 19 % du ballon sur l'image de la frappe, 0 % ensuite.
- **But joué deux fois** : la famille « buts » éclate aussi les buts de penalty vus en direct (éclat, arrêt fort, secousse forte, son). Plutôt que de doubler, `penalties.but` attend 0,075 s et se tait si le son du but a été demandé entre-temps. Il reste seul pour les buts que « buts » ne peut pas voir : ballon effleuré par le gant (le cinéma montre sa copie, sans événement) et but décisif rejoué par la reprise. Vérifié sur une séance : un seul éclat par but, en direct comme en reprise.
- **Vue du gardien** : la couronne se lit de loin sur la terre de Douala, l'éclat naît devant le gardien vu de dos et son corps le cache en partie, comme tout objet de la scène. Rien à changer.
- **390 × 844** : couronne, onde de frappe, rayons et cercles se lisent ; la cage fait la moitié de la largeur et l'éclat d'arrêt 45 px. Ballon couvert à 11 % au contact, 0 % ensuite.
- **Arrêt sur image en jeu** (`camera-poteau`, trois vues) : l'image du choc est tenue un pas de film, la reprise ne saute pas plus qu'une image perdue. Le pointeur HTML du joueur actif glisse de 6 px sur l'image tenue : défaut de `scene.ts`, décrit dans [effets.md](../../../effets.md).
- **Arrêt sur image au but** (`camera-but`) : l'image tenue est la dernière du plan large, le mot « BUT ! » monte dessus, puis la caméra de filet coupe. La secousse forte se joue sur le plan de filet, après l'arrêt.
- **Tests** : avec les familles des autres agents, trois de mes tests comparaient des comptes qui ne dépendent pas de moi (images tenues, particules des tribunes). Ils comptent maintenant les particules nées de mes effets seulement.

Restent pour la passe 3 : filmer depuis le dépôt (les clips ci-dessus viennent de la copie isolée), régler le minutage au vu des clips complets, vérifier la nuit en vue du gardien et le 1920 × 1080.

## Passe 3 · minutage, hiérarchie, nuit, petit écran

Regardé : les sept clips du palier A tournés depuis le dépôt, toutes familles présentes ([apres/A/penalties](../apres/A/penalties/), [apres/A/camera](../apres/A/camera/)), leurs images extraites autour de la frappe et de l'issue, les fiches de couverture, puis des images fixes de `penalty-poteau` après correction.

- **Hiérarchie.** L'onde de la frappe faisait 3,6 m, plus que l'éclat d'un arrêt. Elle est ramenée à 2,4 m (1,2 m de rayon, le plafond du palier « appuyé »), l'étoile de la frappe et celle du poteau à 1,2 m. L'arrêt reste le sommet de la séance : éclat de 1,9 m, ondes jusqu'à 3,4 m, éclair, gel et ralenti du cinéma, secousse.
- **Minutage de l'arrêt.** Avec le ralenti du cinéma, les cercles restaient 0,7 s à l'écran. Durées de scène ramenées à 0,11 et 0,15 s : sur le clip, l'éclat tient trois images de film (0,1 s), le cercle d'or part à 0,13 s, tout a disparu 0,6 s après le contact, avant la réception du plongeon.
- **Frappe sur sol dur** (Londres) : la bouffée naissait entre la caméra du tireur et le ballon, **42 %** du ballon couvert sur l'image de la frappe. Elle naît maintenant là où était le ballon, quatre images après son départ : **18 %** sur l'image de la frappe (les traits de côté), 0 % ensuite.
- **Poteau** : étoile tournée de 45° et écartée de 0,7 m, le ballon tombe entre deux branches : 19 % sur l'image du choc, 0 % ensuite.
- **But en direct** : sur `penalty-marque`, l'éclat est celui de la famille « buts » (74 particules en pointe, arrêt sur image fort) ; `penalties.but` s'est tu, comme prévu.
- **Nuit** : Kribi (couronne, frappe, but) et Londres (frappe, poteau) se lisent, grâce au liseré clair de la couronne et au blanc cassé des impacts.
- **Vue du gardien** (`penalty-gardien`) : le pire instant mesuré (43 % du ballon) est la bulle du public posée sur le ballon pendant la reprise au ralenti, pas un effet de cette famille.

Couverture du ballon par clip du palier A (maximum, moyenne) : `penalty-marque` 0,7 % et 0,03 % ; `penalty-arrete` 10,6 % et 0,3 % ; `penalty-poteau` 42 % et 2 % avant correction, **17,4 % et 1,1 %** sur le clip refait ; `penalty-gardien` 43 % (bulle du public) et 2 %. Boîte du tireur : 9 % au plus. Particules en pointe : 22 (arrêt), 24 (poteau), 16 (vue du gardien), 74 avec l'éclat de la famille « buts ».

### Ce qui reste faible ou non vérifié

- Le banc était saturé par les tournages des autres familles (charge 19 sur 2 cœurs, cinq prises refusées au chargement de la page) : `penalty-poteau` a été refait après correction, les autres clips du palier A datent d'avant les deux dernières retouches (bouffée de la frappe, étoile du poteau), qui ne changent rien à ce qu'ils montrent sauf la frappe sur sol dur.
- Palier B : `camera-poteau` et `camera-but` en vue trois quarts ([apres/B/jeu](../apres/B/jeu/)) et en 390 × 844 (`apres/B/portable/`, sur le disque seulement : la règle `portable/` du `.gitignore` écarte ce dossier du dépôt) viennent de la **copie isolée** de la passe 2 (`HEAD` d'alors, `feel.ts` identique à aujourd'hui, sans les effets des autres familles). Trois reprises depuis le dépôt ont échoué au chargement, la dernière avec un processus tué faute de mémoire. `penalty-arrete` du palier B et le 1920 × 1080 n'ont été jugés que sur images fixes.
- Le penalty de match (hors séance) passe par le même `m.spot` et le même code ; il n'a pas de moment au banc et n'a pas été filmé.
- « Réduire les effets » : vérifié par les tests (mêmes particules, aucune secousse, aucun éclair, aucun arrêt), pas à l'image : dans le jeu, `scene.ts` coupe aujourd'hui tous les effets avec cette option (voir [effets.md](../../../effets.md)).
- La secousse de l'arrêt n'a été jugée qu'en images fixes ; son amplitude vient du calcul (3 px en 960 × 540 au contact), pas d'une mesure sur écran réel.
