# Recherche pour les personnages (prompt 6)

18 décembre 2026. Trois lectures menées en parallèle avant de toucher au code : mouvement et squelette, tissu, visage-yeux-cheveux. Pour chaque source : ce qu’elle apporte, ce qu’on garde, ce qu’on écarte et pourquoi. Les nombres marqués « estimation » ne viennent d’aucune source et se règlent sur capture. Aucun extrait de code, modèle, animation ou image tiers n’entre dans le jeu. Les choix retenus sont dans [decisions.md](decisions.md#personnages-prompt-6).

## Recherche « mouvement et squelette » (prompt 6)

Rédigé le 18 décembre 2026 par l'agent de recherche mouvement. Aucun fichier du dépôt n'a été modifié.

### Méthode et limites

- Les pages ont été lues avec l'outil de lecture web, par questions ciblées sur le texte de chaque page. Les nombres ci-dessous viennent de ces lectures. Avant de s'appuyer sur un nombre au degré près, le revérifier dans la source (lien donné).
- Trois conférences GDC (Rosen, Bereznyak, Clavet) n'existent qu'en vidéo. Elles n'ont **pas** été lues directement. Je m'appuie sur des comptes rendus écrits, signalés à chaque fois.
- Le livre de Richard Williams n'est pas lisible légalement en ligne. Je m'appuie sur une fiche de cours qui en reprend une liste, signalée.
- La page Rigify du manuel Blender refuse les robots. J'ai lu à la place le code source de Rigify sur GitHub (lecture seule, rien n'est recopié).
- Quand un nombre est **mon estimation**, c'est écrit « estimation ». Quand il est un calcul, c'est écrit « calcul ».
- Repères du projet utilisés pour convertir : allures à 0 / 1,35 / 3,1 / 4,35 / 5,8 m/s (`src/locomotion.ts`), bassin à 0,91 m, épaule à (±0,205 ; 0,404) du bassin, `Chest` à 0,38, `Neck` à 0,477 (`scripts/motion-glb.mjs`, `src/scene.ts`).

### Ce que le code fait aujourd'hui (constats utiles aux recommandations)

| Sujet | Constat | Fichier |
| --- | --- | --- |
| Épaule | `Arm` est enfant de `Body`. `scene.ts` réécrit sa position locale à chaque image : `(±.205, .404 + .045 pour la touche, 0)`. Les 4,5 cm de la touche sont déjà une élévation d'épaule faite à la main. | `scene.ts` l. 521 |
| Lissage des bras | `slerp(précédent, courant, .66 − .22·|virage|)` par image, sans `dt` : le retard dépend de la fréquence d'affichage (τ ≈ 15 ms à 60 Hz, ≈ 31 ms à 30 Hz, calcul). | `locomotion.ts` l. 96 |
| Lissages corrects | Nuque τ = 62 ms, haut du buste τ = 91 ms, allure τ = 55 ms, tous en `1 − exp(−dt/τ)`. | `neck.ts`, `locomotion.ts` |
| Cou | La nuque reçoit 30 % du tangage, 34 % du lacet, 31 % du roulis de la tête ; `Spine` reçoit 8,1 % du lacet. | `neck.ts` |
| Buste en course | `Chest` : lacet ±2,2°·niveau (±8,8° au sprint), roulis ±niveau°, tangage ±1,2° à deux fois la cadence. `Body` : lacet 9°·foulée, tête −6°·foulée. | `locomotion.ts`, `scene.ts` l. 475-478 |
| Coude | Flexion (0 = bras tendu) : marche 16-34°, trot 26-68°, course 33-87°, sprint 29-99°. Le poignet a déjà 9 % de cycle de retard. | `locomotion.ts` l. 14-20, 39 |
| Torsion | La pronation est écrite dans `Forearm` lui-même (`reachPalm` : `side·(38 − 82·low)`°, `grip` : roulis autour de l'axe). Sans os de torsion, toute la torsion casse au coude. | `keeperPose.ts`, `throw.ts` |
| Gardien | Écart des pieds 0,36 à 0,65 m (40 à 72 % de la longueur de jambe). Penalty : poussée 75-100 ms, extension 210-250 ms, chute 0,35-0,70 s, relevé à partir de 0,78 s. | `keeperPose.ts` |

---

### Sources

#### A. Animation procédurale

##### 1. David Rosen, « Animation Bootcamp: An Indie Approach to Procedural Animation », GDC 2014
- Liens : [GDC Vault](https://gdcvault.com/play/1020583), [compte rendu techarthub](https://techarthub.com/first-do-no-harm-to-the-gameplay/), [réimplémentation Little Polygon](https://blog.littlepolygon.com/posts/loco1/), [projet étudiant TAMU](https://people.engr.tamu.edu/sueda/courses/CSC474/2016W/demos/ismithgr/index.html).
- **Lecture : indirecte.** La conférence est une vidéo sans transcription. J'ai lu le compte rendu de techarthub (liste des étapes de la conférence), le billet de Little Polygon (réimplémentation chiffrée) et le projet TAMU.
- Apport : la règle de base, « First, do no harm to the gameplay » : l'animation habille un déplacement décidé par le code. Locomotion d'Overgrowth avec 13 poses clés. Ordre des couches : déplacement réactif, rotation vers la vitesse, inclinaison selon l'accélération, roue de foulée avec poses « passage » et « contact », plusieurs allures mélangées, rebond vertical, pose accroupie additive, ressorts amortis entre poses. Chez Little Polygon : inclinaison autour de l'axe `haut × accélération`, plafonnée à 45°, lissée par un ressort critique de 0,25 s ; lacet lissé sur 0,1 s et ralenti à basse vitesse ; règle « frottement = 4 / temps voulu ».
- On garde : exactement la situation de Petit Goal (la simulation décide, le rendu habille). L'inclinaison pilotée par l'accélération mesurée plutôt que par la seule vitesse. L'idée de couches qu'on peut couper une à une pour juger chacune sur capture. La phase de foulée liée à la distance (déjà fait par `stride.ts`).
- On écarte : la roue de foulée complète (le solveur d'appui du projet fait mieux), le ragdoll actif, et le coefficient d'inclinaison de Little Polygon (unités Unreal, non transposable). Je propose un coefficient physique plus bas (voir R6).

##### 2. Alexander Bereznyak, « IK Rig: Procedural Pose Animation », GDC 2016
- Liens : [GDC Vault](https://gdcvault.com/play/1023279/), [entretien 80.lv](https://80.lv/articles/how-ubisoft-revolutionises-animation-in-games), [notes d'un développeur qui l'a reproduit](https://sketchpunklabs.github.io/old_protos/src/fungi_v5_5/_ik/index.html).
- **Lecture : indirecte.** Vidéo sans support écrit. J'ai lu le résumé officiel, l'entretien 80.lv et la page de Sketchpunk.
- Apport : décrire une pose par un petit jeu de chaînes IK et de cibles (mains, pieds, bassin) au lieu de la hiérarchie complète, puis appliquer des règles à chaque image (accroupi, objet porté avec mains contraintes et léger rebond, poids de l'objet, fatigue). La page Sketchpunk ajoute un solveur « balancement + torsion » qui interpole deux directions le long de la colonne.
- On garde : pour la touche, le gardien et les célébrations, décrire la pose par cinq effecteurs (bassin, deux pieds, deux mains) plus une direction de buste et une cible de regard, puis résoudre. `keeperPose.ts` et `throw.ts` le font déjà pour les mains et les pieds ; on y ajoute la clavicule et la répartition colonne.
- On écarte : le transfert d'animations entre personnages (aucune capture à transférer, un seul squelette).

##### 3. Simon Clavet, « Motion Matching and The Road to Next-Gen Animation », GDC 2016
- Liens : [GDC Vault](https://www.gdcvault.com/play/1022985/Motion-Matching-and-The-Road), [compte rendu J.-C. Delannoy](https://gamedeveloper.com/programming/most-inspiring-game-animation-tech-talks-of-2016) (version nucl.ai 2016 de la même présentation), [reprise d'un compte rendu Game Anim](https://www.cnblogs.com/corgi/p/5513049.html).
- **Lecture : indirecte.** Vidéo. J'ai lu le résumé officiel et deux comptes rendus.
- Apport : le déplacement est simulé par le code (ressort amorti sur la vitesse voulue), l'animation est un habillage ; le centre de masse animé reste à environ 15 cm du point simulé. Le choix de la pose suivante compare peu de choses : position et vitesse des pieds, vitesse locale, trajectoire future. Ne pas accélérer une animation de plus de 10 % ni la ralentir de plus de 20 % : mieux vaut laisser glisser le corps et verrouiller la pointe du pied au sol. But affiché : être prévisible plutôt que le plus réactif possible. Liste de mouvements à couvrir : départs, arrêts, cercles, pivots plantés à 45, 90, 135 et 180°.
- On garde : (a) choisir le pied d'appui d'un demi-tour par la phase (le prochain pied à toucher le sol plante) ; (b) la liste des transitions à couvrir et à capturer en planche : départ, arrêt en deux ou trois pas, pivots 45/90/135/180°, courbes ; (c) la tolérance de 15 cm entre bassin rendu et position simulée comme plafond pour le report de poids et l'appel du gardien.
- On écarte : la base de capture et la recherche de poses (aucune capture dans le projet).

##### 4. Daniel Holden, « Spring-It-On: The Game Developer's Spring-Roll-Call », 2021
- Lien : [theorangeduck.com](https://theorangeduck.com/page/spring-roll-call). **Lu directement.**
- Apport : amortisseur exact indépendant de la fréquence d'affichage, `x ← lerp(x, cible, 1 − 2^(−dt/demi-vie))`. Ressort amorti critique exact, paramétré par la demi-vie : `y = 2·ln2/demi-vie`, `j0 = x − cible`, `j1 = v + j0·y`, `x' = e^(−y·dt)·(j0 + j1·dt) + cible`, `v' = e^(−y·dt)·(v − j1·y·dt)`. Version quaternion (l'écart est un vecteur angle-axe). Retard en régime de suivi ≈ demi-vie / ln2. « Inertialisation » : au changement de pose, on mémorise l'écart et sa vitesse, puis on les fait décroître par ce même ressort au lieu de fondre deux poses.
- On garde : tout. C'est la formule à utiliser pour chaque retard (avant-bras, main, clavicule, cou, bassin) et pour chaque raccord entre deux sources de pose (locomotion vers frappe, garde vers plongeon, touche).
- On écarte : les variantes à durée fixée et le ressort double (pas nécessaires ici). L'article ne recommande aucune valeur : les demi-vies de la section R5 sont mes estimations.

##### 5. Daniel Holden, « Simple Two Joint IK », 2017
- Lien : [theorangeduck.com](https://theorangeduck.com/page/simple-two-joint). **Lu directement.**
- Apport : IK à deux os en deux temps (loi des cosinus pour la longueur, puis rotation vers la cible). Borner la distance cible à `[ε, a + b − ε]`. Près de l'extension complète, l'axe de pliage obtenu par produit vectoriel devient instable et la pose saute : il faut un vecteur de référence stable (l'avant du coude ou un pôle).
- On garde : la borne et le pôle explicite. `reachPalm` et `grip` ont déjà un pôle projeté. À ajouter : borne haute à 98,5 % de la longueur (estimation) pour que le coude ne se verrouille jamais.
- On écarte : rien.

#### B. Principes d'animation

##### 6. Richard Williams, « The Animator's Survival Kit », 2001 (éd. augmentée 2009)
- Liens : [fiche de critique d'un cours de Willamette University](https://people.willamette.edu/~gorr/classes/ids352/resources/critique.pdf), [article Wikipédia « Walk cycle »](https://en.wikipedia.org/wiki/Walk_cycle) (extrait de recherche seulement).
- **Lecture : indirecte.** Le livre n'a pas été lu. La fiche reprend sa liste de quinze moyens de donner de la vie à une marche.
- Apport (liste de la fiche) : pencher le corps, jambe tendue au contact et à la poussée, tordre le corps (épaules opposées aux hanches, ceinture qui penche vers la jambe basse), retarder des parties, contre-mouvements (vêtements, cheveux), « casser » les articulations en chaîne, davantage de haut et de bas pour le poids, des rythmes différents pour jambes, bras, tête et corps. Quatre poses par pas : contact, bas, passage, haut.
- On garde : la lecture « épaules contre hanches » comme convention visuelle, le retard en chaîne épaule → coude → poignet, la ceinture qui penche, et l'idée que bras, tête et buste n'ont pas exactement la même phase.
- On écarte : l'exagération de dessin animé élastique (étirements, double rebond) : LN veut du naturel sur des personnages déjà stylisés.

#### C. Biomécanique

##### 7. Ludewig et al., « Motion of the Shoulder Complex During Multiplanar Humeral Elevation », J Bone Joint Surg Am, 2009
- Lien : [PMC2657311](https://pmc.ncbi.nlm.nih.gov/articles/PMC2657311). **Lu directement** (texte intégral). Complément non lu en entier : Braman et al. 2009, [PMC2841046](https://pmc.ncbi.nlm.nih.gov/articles/PMC2841046) (extrait de recherche : rapport 2,3 à la montée, 2,7 à la descente).
- Apport : capteurs fixés dans l'os, 12 sujets, élévation du bras jusqu'à 120° et plus. Rapport gléno-huméral / scapulo-thoracique : 2,4 en flexion, 2,2 dans le plan de l'omoplate, 2,1 en abduction. Sur l'élévation : gléno-humérale ≈ 85°, rotation de l'omoplate vers le haut ≈ 39°. Clavicule (sterno-claviculaire) : élévation +6° seulement (11° → 17°), recul +16° (23° → 39°), rotation axiale arrière 31°. La clavicule est plus reculée en abduction qu'en flexion, jusqu'à 15° d'écart. Au repos : 19° de recul, 6° d'élévation.
- On garde : environ un tiers de l'élévation du bras vient de la ceinture scapulaire ; la clavicule monte peu mais recule beaucoup bras levé sur le côté, et avance bras devant. Un seul os `Clavicle` doit donc porter la somme « clavicule + omoplate » exprimée comme déplacement du centre de l'épaule (conversion en R2).
- On écarte : un os d'omoplate séparé et la rotation axiale de la clavicule (trop fin pour un maillage stylisé à 4 influences).

##### 8. Preece et al., deux études de la colonne et du bassin en course (Université de Salford, 2016)
- Liens : [« How do elite endurance runners alter movements of the spine and pelvis as running speed increases? »](https://salford-repository.worktribe.com/OutputFile/1494422), [« The coordinated movement of the spine and pelvis during running »](https://salford-repository.worktribe.com/OutputFile/1495107). **Lus directement** (manuscrits acceptés).
- Apport, étude 1 (28 coureurs, 3,3 à 5,6 m/s) : c'est en rotation axiale que l'amplitude augmente le plus avec la vitesse : thorax +3,4° par m/s, bassin +3,7 à +4,3° par m/s, lombaires +2,4 à +2,8° par m/s. Plan frontal : thorax +1,3° par m/s, bassin +0,6° par m/s. Inclinaison moyenne : bassin +1,4 à +1,5° par m/s ; thorax +1,1° par m/s chez les coureurs amateurs, +0,1° chez l'élite (qui reste droite).
- Apport, étude 2 (3,9 m/s) : en rotation axiale le thorax précède le bassin de 4 % du cycle (écart-type 6 %). Le bassin tourne d'abord un peu vers la jambe d'appui, puis s'en écarte. Plan frontal : au contact le bassin est plus bas du côté opposé à l'appui, puis ce côté remonte et finit plus haut à la poussée ; thorax et bassin y sont en opposition. Plan sagittal : flexion maximale du thorax à 15 % du cycle, bascule arrière maximale du bassin à 14 %, bascule avant maximale à 28 % (début de la suspension). Ordres de grandeur cités : bassin ≈ 10° en rotation, thorax ≈ 25° (Seay 2011, tapis).
- On garde : les pentes par m/s pour faire croître les amplitudes avec l'allure, les phases dans le cycle, et l'opposition thorax/bassin dans le plan frontal.
- On écarte : l'idée d'une opposition parfaite en rotation axiale pendant la course. Les données montrent un déphasage partiel et variable (voir aussi sources 9 et 10).

##### 9. Pontzer, Holloway, Raichlen, Lieberman, « Control and function of arm swing in human walking and running », J Exp Biol, 2009
- Lien : [texte intégral](https://cob.silverchair.com/jeb/article-split/212/4/523/18953/Control-and-function-of-arm-swing-in-human-walking). **Lu directement.**
- Apport : amplitude de rotation des épaules 8,1° en marche à 1,5 m/s et 23,75° en course à 3,0 m/s ; lacet de la tête 5,2° en marche et 6,1° en course. Bras immobilisés : rotation des épaules 35,7° et lacet de tête 11,3° en course. Déphasage bassin-épaules : ≈ 149° en marche, ≈ 94° en course (grande dispersion ; l'outil de lecture a signalé une possible incohérence de copie sur cette dernière valeur). Les bras se comportent comme des masses passives : l'accélération du bras suit le déplacement de l'épaule, celle des épaules suit la torsion du tronc (R = 0,59 chacun).
- On garde : (a) la chaîne bassin → tronc → épaule → bras, chaque maillon en retard sur le précédent ; (b) la tête ne laisse passer qu'un quart du lacet des épaules en course (6,1 / 23,75) et les deux tiers en marche (5,2 / 8,1) ; (c) le lacet des épaules triple entre marche et trot.
- On écarte : rien. Réserve : l'article ne précise pas dans le passage lu si « amplitude » est crête à crête ; je la prends comme telle (hypothèse prudente : demi-amplitude = moitié).

##### 10. Li et al., « Upper trunk-pelvis axial rotation coordination during treadmill running », actes ISBS (année non vérifiée, vers 2015) ; Nagahara et al., « Kinematics of the thorax and pelvis during accelerated sprinting », 2017
- Liens : [Li et al.](https://ojs.ub.uni-konstanz.de/cpa/article/view/6591/5952) (**lu directement**), [Nagahara et al., notice](https://www.iat.uni-leipzig.de/datenbanken/iks/dvmf/Record/4054485) (**résumé seulement**).
- Apport, Li : 20 coureurs, 2,2 à 5,4 m/s. Le haut du tronc précède toujours le bassin ; le retard vaut 1,5 à 34 % de la foulée et augmente de 1,23 % par 0,45 m/s. Le temps passé en opposition varie de 4 à 63 % selon les personnes.
- Apport, Nagahara : 12 sprinteurs sur 60 m. Pendant l'accélération l'obliquité diminue (thorax depuis 15,3°, bassin depuis 8,8°) et la rotation augmente jusqu'à 23,5° puis plafonne vers 16° (le résumé ne dit pas clairement quel segment porte quelle valeur ; je lis thorax 23,5°, bassin ≈ 16°). Inclinaison en fin d'accélération : thorax ≈ 10° vers l'avant, bassin ≈ 3°. Meilleure accélération : buste moins penché sur le côté, rotation du tronc retardée.
- On garde : au sprint, bassin ≈ 16° et thorax ≈ 24° de rotation totale ; le buste ne penche que d'environ 10° à vitesse stabilisée (le projet en met jusqu'à 19°) ; au départ, plus de bascule latérale et moins de rotation, puis l'inverse.
- On écarte : rien.

##### 11. Coude et balancier des bras
- Liens : Yegian et al., « Straight arm walking, bent arm running », J Exp Biol 2019 ([résumé](https://hsrc.himmelfarb.gwu.edu/smhs_psych_facpubs/1801), **résumé seulement**) ; tableau d'une étude du Journal of Sports Science and Medicine sur les deux premiers pas d'un sprint ([tableau](https://www.jssm.org/tablejssm-13-128.xml/table002.xml), **extrait de recherche seulement**, la page n'a pas pu être chargée).
- Apport : marche à ≈ 1,4 m/s bras presque tendus, course à ≈ 3 m/s bras pliés. Plier le coude réduit le couple à l'épaule d'un tiers (−33 % en marche, −32 % en course) et augmente celui du coude. Marcher bras pliés coûte 11 % d'oxygène en plus. Sprint, deux premiers pas : amplitude d'épaule ≈ 111 à 118°, coude du bras avant ≈ 101 à 103° de flexion, bras arrière ≈ 45 à 52° (définition de l'angle non vérifiée).
- On garde : coude presque tendu en marche, fermé dès le trot, autour de l'angle droit au sprint, plus fermé devant que derrière.
- On écarte : aucune loi continue « angle = f(vitesse) » n'a été trouvée dans une source lue ; le tableau R4 est donc mon estimation appuyée sur ces points.

##### 12. Stabilisation de la tête et regard
- Liens : Pozzo, Berthoz, Lefort, « Head stabilization during various locomotor tasks in humans », Exp Brain Res 1990 ([résumé](https://www.doi.org/10.1007/BF00230842)) ; Hirasaki et al., 1999 ([résumé](https://link.springer.com/doi/10.1007/s002210050781)) ; Freedman, revue de la coordination œil-tête, 2008 ([PMC2605952](https://pmc.ncbi.nlm.nih.gov/articles/PMC2605952)).
- **Lecture : résumés seulement pour Pozzo et Hirasaki ; texte lu pour Freedman** (les 100 000 premiers caractères sur 140 000).
- Apport, Pozzo : marche, course sur place et sauts. La tête monte et descend de 1 à 25 cm, mais sa rotation en tangage reste sous 20° et sous 140°/s ; la rotation résiduelle compense la translation. Fréquences dominantes 0,4 à 3,5 Hz.
- Apport, Hirasaki : au-dessus de 1,2 m/s, le tangage de la tête est en opposition avec sa translation verticale, ce qui pointe la tête vers un point fixe devant soi. Le tangage du tronc ne change presque pas avec la vitesse. Cadence de tête ≈ 2 Hz entre 0,8 et 1,8 m/s.
- Apport, Freedman (surtout chez le singe, quelques données humaines) : la tête ne participe presque pas sous 20 à 25° de déplacement du regard. L'œil sature vers 35° ; champ oculaire ≈ ±40°. La saccade part 25 à 40 ms avant la tête ; la tête continue environ 250 ms après la fin de la saccade pendant que les yeux reviennent en sens inverse.
- On garde : la tête est une plate-forme stable (tangage et lacet résiduels petits), la compensation verticale vise un point (le ballon), les yeux partent avant la tête, la tête finit après.
- On écarte : les gains exacts des réflexes vestibulaires (controversés dans la revue elle-même).

##### 13. Répartition de la rotation dans la colonne
- Liens : « Intervertebral range of motion characteristics of normal cervical spinal segments (C0-T1) during in vivo neck motions », article en accès libre ([PMC6938025](https://pmc.ncbi.nlm.nih.gov/articles/PMC6938025)) ; tableau de synthèse d'[Anatomy Standard](https://anatomystandard.com/biomechanics/spine/rom-of-spine.html). **Lus directement.**
- Apport : rotation axiale cervicale totale 103° (8 sujets) dont 73 % entre C1 et C2 ; flexion-extension 94,5° dont C0-C2 ≈ 21 % ; inclinaison latérale 60,5° dont C0-C2 ≈ 16 %. Par région et par côté (synthèse) : rotation axiale cervicale 85°, thoracique 47°, lombaire 15° ; inclinaison latérale 49 / 30 / 30° ; flexion + extension 127 / 48 / 96°.
- On garde : la torsion du tronc se fait surtout dans le thorax (≈ 75 %) et peu dans les lombaires (≈ 25 %) ; le « oui » et l'inclinaison de la tête se font surtout dans le bas du cou, le « non » surtout en haut.
- On écarte : appliquer tel quel le 73 % en haut du cou pour le lacet. Sur un cou court skinné en linéaire, cela recrée la cassure sous le crâne que LN voit. On répartit davantage (R5), c'est un choix visuel assumé.

##### 14. Gardien de but
- Liens : Ibrahim et al., « Angular velocity, moment, and power analysis of the ankle, knee, and hip joints in the goalkeeper's diving save », 2020 ([PMC7739716](https://pmc.ncbi.nlm.nih.gov/articles/PMC7739716)) ; Ibrahim et al., « The effect of preparatory posture on goalkeeper's diving save performance », 2019 ([Frontiers](https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2019.00015/full)) ; extrait de « Complete Soccer Goalkeeper » ([Human Kinetics](https://us.humankinetics.com/blogs/excerpt/stop-goals-with-proper-diving-technique)). **Lus directement.** Manuels d'académie (Carlisle United, fédération de Guam) : extraits de recherche seulement.
- Apport, Ibrahim 2020 (7 gardiens d'élite) : petit pas latéral de la jambe côté ballon, puis poussée de la jambe opposée, puis poussée de la jambe côté ballon. En temps normalisé du début du plongeon au décollage : jambe opposée 16 → 75 % (ballon haut) ou 23 → 83 % (bas) ; jambe côté ballon 52 → 100 %. Pics dans l'ordre hanche, genou, cheville : jambe opposée vers 46-64 %, jambe côté ballon hanche 74-77 %, genou 87-89 %, cheville 93-94 %. La cheville côté ballon a la plus forte puissance (1 502 W sur ballon haut).
- Apport, Ibrahim 2019 : posture préférée, genoux fléchis à ≈ 58-62°, hanches ≈ 63°, écart des pieds 33 à 50 % de la longueur de jambe. Posture la plus rapide : écart de 75 % (genoux ≈ 55°), plongeon en 1,05 s (haut) et 0,97 s (bas) depuis le signal, soit 0,03 s de mieux que la posture préférée. Contre-mouvement vertical 8 à 14 cm sur ballon haut. Vitesse latérale du centre de masse à la poussée opposée : 1,1 à 1,4 m/s (haut), 0,6 à 1,0 m/s (bas). L'écart des pieds culmine à ≈ 90 % de la longueur de jambe pendant le pas latéral.
- Apport, Human Kinetics : poids sur l'avant des pieds, genoux fléchis, buste un peu en avant. Les épaules restent face au terrain (pas de plongeon « à plat ventre »). Le pied proche du ballon pointe en diagonale vers la trajectoire et donne l'impulsion ; les hanches traversent. Plongeon bas : on s'effondre du bas vers le haut, cheville, côté du mollet, cuisse, hanche ; les deux mains vont ensemble au ballon, paumes vers lui ; le ballon tenu amortit la chute.
- Apport, manuels (extraits) : mains à hauteur de taille devant le corps, coudes rentrés, nez à l'aplomb des orteils ; prise haute pouces presque joints derrière le ballon, doigts écartés (forme en W) ; réception sur le flanc et l'épaule ; la jambe du dessus aide à se relever.
- On garde : l'ordre pas côté ballon → poussée opposée → poussée côté ballon (cheville en dernier), le recouvrement des deux poussées, la posture chiffrée, la réception en chaîne sur le flanc, les épaules face au jeu.
- On écarte : les durées absolues (≈ 1 s, mesurées avec un ballon lancé à 1,2 s de vol). Un penalty du jeu laisse environ 0,3 s : on garde les **proportions**, pas les secondes.
- Remarque : le cahier des charges dit « appel du pied côté balle ». La mesure dit que ce pied fait le premier pas **et** la dernière poussée, mais que la première poussée vient de la jambe opposée.

#### D. Squelette et déformation

##### 15. Kavan, Collins, Žára, O'Sullivan, « Skinning with Dual Quaternions », I3D 2007
- Lien : [PDF](https://users.cs.utah.edu/~ladislav/kavan07skinning/kavan07skinning.pdf). **Lu directement.**
- Apport : le skinning linéaire additionne des matrices ; la somme de deux rotations n'est plus une rotation mais une transformation affine qui rétrécit, d'où l'effet « papillote ». Les quaternions doubles mélangés puis normalisés donnent toujours une transformation rigide, avec les mêmes poids. Limites écrites : pas d'échelle ni de cisaillement, signes à garder dans le même hémisphère, coût un peu supérieur.
- On garde : l'explication de la cause, qui dit quoi faire en linéaire : ne jamais demander à une seule jonction de mélanger deux rotations très différentes autour de l'axe du membre.
- On écarte : passer aux quaternions doubles. PlayCanvas skinne en linéaire, et le projet met des os à l'échelle (`Head`, étirement des bras dans `grip`), ce que la méthode ne supporte pas sans seconde passe.

##### 16. Lewis, Cordner, Fong, « Pose Space Deformation », SIGGRAPH 2000
- Lien : [PDF](https://www.scribblethink.org/Work/PSD/PSD.pdf). **Lu directement.**
- Apport : le skinning par os ne peut produire que des formes d'un certain sous-espace ; aucun réglage de poids ne corrige un coude qui s'écrase, et une torsion de 180° fait disparaître l'avant-bras. Remède : sculpter la forme voulue dans quelques poses, stocker l'écart dans le repère local avant skinning, interpoler selon la pose avec des fonctions radiales gaussiennes. Le coude s'interpole sur une dimension (l'angle), l'épaule sur deux ou plus ; l'exemple d'épaule de l'article n'utilise que deux poses sculptées.
- On garde : des formes correctives pilotées par l'angle, stockées comme cibles de morphing avant skinning (le projet en a déjà quatre pour le tissu). Une dimension par correctif, fenêtre lisse.
- On écarte : l'interpolation radiale générale en plusieurs dimensions (trop pour trois correctifs d'épaule).

##### 17. Rigify (Blender), type de membre `limbs`
- Lien : [code source `limb_rigs.py`](https://github.com/blender/blender/blob/main/scripts/addons_core/rigify/rigs/limbs/limb_rigs.py). **Code lu directement** ; la [page du manuel](https://docs.blender.org/manual/en/latest/addons/rigify/rig_types/limbs.html) refuse les robots et n'a pas été lue.
- Apport : par défaut chaque os du membre est coupé en 2 segments de déformation, chacun subdivisé en 10. Le premier segment vise le suivant sans torsion (balancement seul) ; les contrôles intermédiaires copient le précédent puis le suivant avec un poids égal à leur rang divisé par le nombre de segments. La torsion est donc répartie linéairement : 0 à la racine du membre, ½ au milieu, 1 au bout.
- On garde : la règle « 0 à la racine, linéaire jusqu'au bout », et la séparation balancement / torsion autour de l'axe long.
- On écarte : les os courbes subdivisés (10 sous-segments), propres à Blender.

##### 18. Unity, Animation Rigging, « Twist Correction »
- Lien : [documentation 1.3](https://docs.unity3d.com/Packages/com.unity.animation.rigging@1.3/manual/constraints/TwistCorrection.html). **Lue directement.**
- Apport : extraire la rotation d'une source autour d'un axe et en redistribuer un pourcentage à des nœuds de torsion. Ces nœuds sont des feuilles sans enfant, de même parent, orientés comme la source au repos. Cas cités : épaules, poignets, haut des jambes.
- On garde : des os de torsion en feuilles, calculés après la pose par une seule passe.
- On écarte : rien.

##### 19. Unreal Engine, os de torsion du mannequin
- Liens : [fil de forum Epic « Wrist twist collapse »](https://forums.unrealengine.com/t/wrist-twist-collapse-in-editor/430689) (**lu**), documentation du nœud Twist Corrective (extrait de recherche seulement : ce nœud pilote des morphings selon la torsion, pas des os).
- Apport : deux os de torsion à l'avant-bras, enfants directs de l'avant-bras et non en chaîne : un près du poignet, un au milieu ; la peau est coupée en trois zones (coude, milieu, poignet). Leur rotation est reliée à celle du poignet par une passe après animation. D'autres fils (extraits) citent des réglages d'utilisateurs entre 25 % et 80 %.
- On garde : la disposition en feuilles et les trois zones de poids.
- On écarte : les pourcentages cités, qui sont des réglages d'utilisateurs, pas une référence.

---

### Recommandations chiffrées

#### R1. Hiérarchie d'os proposée

```
Root
└ Body                      inchangé : position, cap, inclinaison générale (scene.ts)
  ├ Pelvis        NOUVEAU   pivot au milieu des deux hanches ; lacet, roulis, bascule du bassin
  │  ├ ThighL/R → Shin → Foot → Toe, Short, Rear          (mêmes noms, mêmes repères)
  ├ Hem0..7 (+Tip)          restent sous Body : le bas du maillot ne suit pas le bassin
  └ Spine (+0,16) → Chest (+0,22)                         inchangés
       ├ Neck               DÉPLACÉ sous Chest (≈ +0,097 au-dessus de Chest)
       │  └ Head            DÉPLACÉ sous Neck → Socket, Eye, Light, Hair
       └ ClavicleL/R  NOUVEAU  pivot sternal ≈ (±0,025 ; +0,065 ; +0,03) depuis Chest (estimation)
          └ ArmL/R          DÉPLACÉ sous Clavicle, même position monde qu'aujourd'hui
             ├ ArmTwistL/R      NOUVEAU, feuille à l'épaule, fraction 0,25
             ├ SleeveL/R
             └ ForearmL/R
                ├ ForearmTwist1L/R  NOUVEAU, feuille au tiers, fraction ⅓
                ├ ForearmTwist2L/R  NOUVEAU, feuille aux deux tiers, fraction ⅔
                ├ CuffL/R
                └ HandL/R                                 fraction 1
```

- 9 os nouveaux par personnage (50 → 59) : `Pelvis`, 2 `Clavicle`, 2 `ArmTwist`, 4 `ForearmTwist` ; 11 (→ 61) si l'on retient la variante B ci-dessous.
- Longueur de la clavicule avec ces positions : ≈ 0,19 m (calcul). Une rotation de 10° déplace l'épaule de 3,3 cm, 15° de 4,9 cm (calcul).
- `Pelvis` au milieu des hanches : un lacet de 8° avance une hanche de ≈ 1,2 cm et recule l'autre (calcul, demi-largeur 0,09 m estimée). Le solveur d'appui doit tourner **après** `Pelvis`, il lit déjà la position monde de la hanche.
- Points d'écriture à adapter (constat) : `scene.ts` l. 521 écrit la position locale de `Arm` dans le repère de `Body` ; elle devient une rotation de `Clavicle` (les 4,5 cm de la touche ≈ 14° d'élévation, calcul). `neck.ts` lit les angles locaux de `Head` comme « relatifs au bassin » : avec la chaîne, il faut retrancher ce que `Neck`, `Chest` et `Spine` ont déjà tourné.

**Torsion de l'avant-bras, deux variantes.**
- Variante A (recommandée) : une passe après la pose décompose la rotation locale de `Forearm` en balancement et torsion autour de l'axe coude → main. `Forearm` ne garde que le balancement, la torsion est reportée sur `Hand` (dont l'origine est sur l'axe, donc immobile), et les feuilles reçoivent torsion^⅓ et torsion^⅔. Aucun appelant existant n'est modifié.
- Variante B : `Forearm` garde toute sa rotation et trois feuilles contre-tournent (fractions 0, ⅓, ⅔). Un os de plus par bras.
- Bras : `Arm` garde toute sa rotation (il porte le coude). `ArmTwist` contre-tourne de 75 % de la torsion de `Arm` par rapport à `Clavicle`, donc la calotte de l'épaule ne reçoit que 25 % (estimation ; Rigify met 0 à la racine).

**Perte de rayon en skinning linéaire (calcul : à mi-chemin entre deux os tournés de θ l'un par rapport à l'autre autour de l'axe, le rayon est multiplié par cos(θ/2)).**

| Torsion totale | 1 jonction | 2 jonctions (0, ½, 1) | 3 jonctions (0, ⅓, ⅔, 1) |
| --- | --- | --- | --- |
| 45° | −7,6 % | −1,9 % | −0,9 % |
| 82° (maximum écrit par `reachPalm`) | −24,5 % | −6,3 % | −2,8 % |
| 90° | −29,3 % | −7,6 % | −3,4 % |
| 180° | −100 % (confirmé par Lewis 2000) | −29,3 % | −13,4 % |

Cible de test proposée : rayon de l'avant-bras ≥ 96 % du rayon au repos à 90° de torsion.

**Poids.** Trois influences au plus sur les membres. Épaule : `Chest`, `Clavicle`, `ArmTwist`, `Arm`. Rampe `ArmTwist` → `Arm` entre 0 et 55 % de la longueur du bras (estimation). Avant-bras : zones coude / tiers / deux tiers / poignet, rampes linéaires centrées sur 1/6, 1/2 et 5/6 de la longueur.

#### R2. Clavicule : rapports avec le bras

Mesure de référence (Ludewig 2009) : rapport gléno-huméral / scapulo-thoracique 2,1 à 2,4 ; sur ≈ 120° d'élévation, clavicule +6° d'élévation et +16° de recul, omoplate +39°.
Conversion pour un seul os qui porte clavicule et omoplate (**estimation**, calée sur une montée du centre de l'épaule de 4 à 5 cm bras au-dessus de la tête) :

| Mouvement du bras (dans le repère de `Chest`) | Rotation de `Clavicle` | Plafond |
| --- | --- | --- |
| Élévation e au-delà de 30° | montée 0,15° par degré | 18° (≈ 5,8 cm) ; 22° toléré en célébration |
| Bras vers l'avant (flexion) | avance 0,20° par degré | 18° |
| Bras vers l'arrière (extension) | recul 0,15° par degré | 10° |
| Élévation sur le côté (abduction) | recul supplémentaire 0,07° par degré | 8° |
| En locomotion (balancier) | les trois lignes ci-dessus × 0,5 | ±7° d'avance et de recul |
| Respiration au repos | montée ±1,2° à la fréquence de respiration existante | |

- Suivi par ressort critique, demi-vie 40 ms (estimation).
- Vérification : bras à l'horizontale devant → 9° de montée, 18° d'avance ; bras en l'air sur le côté (150°) → 18° de montée, 8° de recul ; ce sont les sens mesurés par Ludewig.
- Pente de l'épaule au repos : la clavicule réelle monte de 6° vers l'extérieur (Ludewig). Cible de silhouette proposée : ligne base du cou → sommet de l'épaule à 18-24° sous l'horizontale (**estimation**, ordre de grandeur d'anthropométrie du vêtement, non relu dans une source ici). À mesurer sur capture avant de la fixer.
- Formes correctives (une dimension chacune, fenêtre lisse, estimation) : « bras levé » de 60° à 150° d'élévation ; « bras en avant » de 30° à 90° de flexion ; « bras en arrière » de 15° à 50° d'extension ; « coude fermé » de 90° à 135° de flexion.

#### R3. Bassin et buste selon l'allure

Demi-amplitudes (±). Sources : Pontzer 2009 (épaules 8,1° à 1,5 m/s, 23,75° à 3,0 m/s), Preece 2016 (pentes par m/s, bassin ≈ 10° à 3,9 m/s), Nagahara 2017 (sprint 23,5° et ≈ 16°, obliquités 15,3° et 8,8°). Les valeurs de marche du bassin et tout le roulis hors sprint sont des **estimations**.

| Allure (m/s) | Lacet thorax | Lacet bassin | Écart de phase bassin / thorax | Roulis bassin | Roulis thorax (opposé) | Bascule avant moyenne du bassin |
| --- | --- | --- | --- | --- | --- | --- |
| Repos (0) | 0 | 0 | | report de poids ±3° (estimation) | ±1,5° | 0° |
| Marche (1,35) | ±4° | ±4° (estimation) | ≈ 150° (quasi-opposition) | ±3° (estimation) | ±2° | +2° |
| Trot (3,1) | ±12° | ±3,5° | ≈ 90° | ±3,5° | ±4° | +4,5° |
| Course (4,35) | ±13° | ±6° | ≈ 90° | ±4° | ±4,5° | +6,5° |
| Sprint (5,8) | ±14° | ±8° | ≈ 90° | ±4,5° | ±5° | +8,5° |

- Sens : l'épaule opposée à la jambe avant est en avant au contact. Le thorax **précède** le bassin (Preece : 4 % du cycle ; Li : 1,5 à 34 %). En marche le bassin avance du côté de la jambe avant. En course les sources divergent (Pontzer ≈ 94° ± 61°) : je recommande un quart de cycle de retard et de juger sur capture.
- Torsion relative maximale thorax / bassin au sprint : ≈ 16° (calcul, 14° et 8° à 90° de phase). Répartition : `Spine` 25 %, `Chest` 75 % (rotation axiale lombaire 15° contre thoracique 47° par côté).
- Roulis : au contact le bassin est plus bas du côté de la jambe libre, puis ce côté remonte et finit plus haut à la poussée (Preece). Au départ arrêté, +50 % de roulis et −50 % de lacet pendant les quatre premiers pas, puis retour au tableau (Nagahara, traduction estimée).
- Bascule du bassin : oscillation ±1° (marche) à ±2,5° (sprint) à deux fois la cadence, maximum arrière à 14 % du cycle après le contact, maximum avant à 28 % (Preece). La pente de la moyenne (+1,5° par m/s) est mesurée entre 3,3 et 5,6 m/s ; sa prolongation vers la marche est une estimation.
- Inclinaison du buste : ≈ 10° à vitesse stabilisée au sprint (Nagahara), +1,1° par m/s chez l'amateur (Preece). Le code met `5 + 14·run` soit 19°. Proposition : 5 + 6·run en régime stabilisé, le reste piloté par l'accélération (R6).

#### R4. Bras, coude, main

Flexion du coude, 0° = bras tendu. **Estimation** appuyée sur Yegian 2019 (marche bras tendus, course bras pliés), le tableau JSSM (≈ 102° devant au sprint) et la fourchette d'entraîneurs 70-110°.

| Allure | Code actuel (min-max) | Proposition (ouvert derrière → fermé devant) |
| --- | --- | --- |
| Repos | 18-22° | 15-20° |
| Marche | 16-34° | 18-32° |
| Trot | 26-68° | 60-85° |
| Course | 33-87° | 72-95° |
| Sprint | 29-99° | 75-105° |

- Le défaut visible aujourd'hui est le minimum trop ouvert au trot et en course (26 à 33°) : le bras se détend presque droit derrière, ce qui se lit comme un pendule raide.
- Jamais sous 5° de flexion. En IK, distance cible bornée à 98,5 % de la longueur bras + avant-bras (estimation ; principe : Holden).
- Balancier de l'épaule (amplitude totale) : marche ≈ 40°, trot ≈ 75°, sprint ≈ 110 à 128° (le code est déjà dans ces ordres de grandeur ; JSSM : 111 à 118° sur les premiers pas).
- Une part du balancier doit venir du lacet du thorax avec un retard (Pontzer : bras passifs entraînés par les épaules), pas d'une courbe indépendante.
- Main : pouce vers l'avant ou le haut = torsion d'avant-bras neutre ; en course ±10° de torsion au plus (estimation).
- Corriger le lissage des bras de `locomotion.ts` : remplacer la fraction fixe par image par `1 − exp(−dt/τ)` avec τ = 15 ms en ligne droite et 29 ms en virage serré (calcul : équivalents à 60 Hz des valeurs actuelles 0,66 et 0,44).

#### R5. Retards, colonne, cou, tête, regard

**Retards (ressort amorti critique, formule de Holden ; valeurs = estimations).** La durée du cycle complet vaut 0,85 s en marche, 0,60 s au trot, 0,41 s au sprint (calcul depuis `5 + 1,77·v` rad/s). Un retard ne doit pas dépasser 10 % du cycle, sinon le bras paraît mou.

| Élément | Retard dans un cycle | Demi-vie hors cycle (arrêts, frappes, plongeons) | Retard de suivi équivalent |
| --- | --- | --- | --- |
| Clavicule sur le bras | 0 | 40 ms | 58 ms |
| Avant-bras sur l'épaule | 4 à 5 % du cycle (16 à 43 ms) | 25 ms | 36 ms |
| Main sur l'avant-bras | 9 à 10 % du cycle (37 à 85 ms ; 9 % déjà en place) | 35 ms | 50 ms |
| Thorax sur le bassin | −4 % (le thorax précède) | 60 ms | 87 ms |
| Cou | | 43 ms (τ actuel 62 ms) | 62 ms |
| Raccord entre deux sources de pose (inertialisation) | | 70 ms, 100 ms pour le relevé du gardien | |

- Critique, donc sans dépassement : c'est la réponse à « sans rebond mou ». Repère de métier : un chevauchement d'une à deux images à 24 images/s vaut 42 à 83 ms (tradition d'animation, source indirecte).

**Répartition des rotations (pourcentage de l'angle voulu de la tête par rapport au bassin).**

| Axe | Spine | Chest | Neck | Head | Mesure anatomique | Code actuel |
| --- | --- | --- | --- | --- | --- | --- |
| Lacet (non) | 5 % | 10 % | 30 % | 55 % | cervical : 73 % en C1-C2, ≈ 23 % en dessous | Spine 8 %, Neck 34 % |
| Tangage (oui) | 0 % | 10 % | 55 % | 35 % | cervical : ≈ 79 % sous C2 | Neck 30 % |
| Roulis | 0 % | 10 % | 60 % | 30 % | cervical : ≈ 84 % sous C2 | Neck 31 % |

- Les pourcentages sont des **estimations** entre la mesure et la tenue du maillage. Le changement principal est de déplacer tangage et roulis vers le bas du cou.
- Butées : tête par rapport au buste ±70° en lacet (le code ; mesures 51 à 85° par côté), au-delà le buste tourne jusqu'à ±20° (estimation), puis les pieds.

**Stabilisation de la tête.**

| Axe | Règle | Source |
| --- | --- | --- |
| Lacet | La tête garde ≈ ±3° dans le monde quelle que soit l'allure : gain de compensation = 1 − 3° / demi-amplitude du thorax, soit ≈ 0,25 en marche, 0,75 au trot, 0,78 au sprint | Pontzer : tête 5,2° et 6,1° pour épaules 8,1° et 23,75° |
| Tangage, inclinaison tenue | Compenser 65 % de l'inclinaison du buste (code : 58 %) ; le regard reste un peu plongeant vers le ballon | estimation |
| Tangage, secousse de foulée | Tangage = −atan(écart vertical de la tête / distance au ballon), limité à ±10° et 140°/s | Pozzo 1990, Hirasaki 1999 |
| Roulis | Compenser 70 % du roulis du buste (code : 58 %) | estimation |

**Regard.** Sous 20° d'écart, les yeux seuls. Au-delà, les yeux partent d'abord (jusqu'à 35°), la tête démarre 30 ms plus tard avec une demi-vie de 80 ms (estimation), les yeux reviennent vers le centre pendant que la tête finit (≈ 250 ms). Source : Freedman 2008.

#### R6. Inclinaisons selon l'accélération et le virage (estimation, base physique)

- L'angle d'équilibre d'un corps soumis à une accélération a est atan(a / 9,81) : 5,8° pour 1 m/s², 17° pour 3 m/s² (calcul).
- Avant-arrière : 3° par m/s² (≈ la moitié de l'équilibre), borné à +16° en accélération et −8° au freinage, demi-vie 100 ms.
- Virage : 45 % de atan(v·ω / 9,81) vers l'intérieur, borné à ±15°, demi-vie 100 ms. Le code met au plus 8° (`sin(turn)·run·8`).
- Bassin rendu à 15 cm au plus de la position simulée pour les reports de poids et l'appel du gardien (Clavet, compte rendu).

#### R7. Gardien : posture, phases et durées

**Posture d'attente** (Ibrahim 2019 ; manuels en extraits) : genoux fléchis à 55-60°, hanches ≈ 60°, écart des pieds 0,36 à 0,45 m en garde (40 à 50 % de la longueur de jambe ; valeur actuelle 0,364 m) et jusqu'à 0,68 m (75 %) juste avant la frappe ; poids sur l'avant des pieds, talons décollés de 1 à 2 cm (estimation) ; buste 15 à 20° en avant, nez à l'aplomb des orteils ; mains à hauteur de taille, devant le corps, coudes rentrés, paumes face à face ou vers le ballon.

**Plongeon.** Proportions mesurées par Ibrahim 2020, converties sur la fenêtre que le jeu laisse avant le décollage (≈ 0,30 s au penalty : poussée 75-100 ms puis extension 210-250 ms). Les millisecondes sont une **conversion estimée**, les pourcentages sont la mesure.

| Phase | Part du temps jusqu'au décollage | Durée dans le jeu | Corps |
| --- | --- | --- | --- |
| Petit saut d'appel | avant | déjà en place (148 ms, 4,9 cm) | les deux pieds retombent écartés |
| Pas côté ballon | 0 → 20 % | 0 → 60 ms | pied proche posé 15 à 25 cm plus loin, pointe en diagonale (30 à 45°) vers la trajectoire ; écart jusqu'à 90 % de la longueur de jambe |
| Poussée de la jambe opposée | 16 → 75 % (ballon haut), 23 → 83 % (bas) | 48 → 225 ms | hanche puis genou puis cheville ; le bassin part de côté à 1,1-1,4 m/s (haut) ou 0,6-1,0 m/s (bas) ; contre-mouvement 8 à 14 cm si ballon haut |
| Poussée de la jambe côté ballon | 52 → 100 % | 155 → 300 ms | hanche à 75 %, genou à 88 %, cheville à 93 % : la cheville finit, c'est elle qui donne l'extension complète |
| Envol | | 300 → 450 ms | épaules face au terrain, corps sur le flanc (roulis 67 à 83° déjà écrit), bras proche tendu vers le ballon, main du dessus par-dessus |
| Réception | | 450 → 700 ms | ballon haut : mains et ballon d'abord ; ballon bas : cheville, côté du mollet, cuisse, hanche, puis flanc et épaule ; jamais sur le ventre ni sur le coude |
| Relevé | | à partir de 780 ms | la jambe du dessus passe devant, appui de la main libre, retour en garde |

- Mains : au-dessus de la poitrine, forme en W (pouces presque joints derrière le ballon, doigts écartés vers le haut, coudes fléchis) ; sous la poitrine, « corbeille » (petits doigts joints, paumes vers le haut) ; au sol, main basse derrière le ballon, main haute dessus.
- Pas chassés : pieds au ras du sol, ne se touchent pas, haut du corps immobile ; pas croisé seulement au-delà de ≈ 1,8 m à couvrir (seuil déjà dans le code).
- Arrêt bref à la frappe : les deux pieds au sol et écartés au moment où le ballon part, puis le pas côté ballon.
- Rien de ceci ne change une décision de jeu : seuls l'ordre et le recouvrement des appuis, la clavicule (montée jusqu'à 18° du bras tendu) et la répartition de la torsion changent.

#### R8. Ordre d'évaluation conseillé par image

1. Pose de base existante (locomotion, frappe, touche, gardien).
2. `Pelvis` (lacet, roulis, bascule), puis solveur d'appui des jambes.
3. `Spine` et `Chest` (contre-rotation, inclinaisons).
4. Bras : cycle ou IK, puis clavicule automatique, puis retard avant-bras et main.
5. `Neck` et `Head` : cible de regard, répartition, stabilisation.
6. Passe de torsion (`ArmTwist`, `ForearmTwist1/2`), puis correctifs de pose, puis tissu.

Les étapes 4 et 6 dépendent de la rotation monde de `Chest` : elles doivent venir après l'étape 3.

### Ce qui reste incertain

- La phase exacte bassin / thorax en course : trois études, trois réponses. À régler sur capture de profil et de dessus.
- La loi coude / vitesse : aucune source lue ne la donne en continu.
- Les coefficients de clavicule sont une conversion de mesures osseuses vers un os unique : à valider par la montée du sommet de l'épaule en centimètres (cible 4 à 6 cm bras levé).
- La pente de trapèze cible n'a pas de source relue ici.
- Les trois conférences GDC et le livre de Williams n'ont été lus qu'à travers des comptes rendus.


## Recherche « tissu et vêtements » (prompt 6, Petit Goal)

Agent de recherche tissu, 18 décembre 2026. Aucun fichier du dépôt n'a été modifié. Les nombres issus d'une source portent le nom de la source ; les nombres marqués « estimation » sont les miens et restent à juger sur captures.

### 0. État des lieux mesuré dans le dépôt

Lecture de `scripts/patron.py`, `scripts/couture.py`, `scripts/transfert.py`, `scripts/doublure.mjs`, `scripts/motion-glb.mjs`, `src/tailoring.ts`, `src/fabric.ts`, `src/ink.ts`, `docs/tenues.md`, `docs/mesures-pixels.md`, des références `tenues.webp` et `tissu.webp`, et des captures `avant/buste`, `troisquarts`, `match`.

**Échelle de lecture.** Le dossard fait 24 cm d'encre pour 15 px en 390 × 844 (`docs/mesures-pixels.md`), soit environ 16 mm par pixel sur téléphone. Sur `match.webp` (1 400 px de large) le joueur central fait environ 120 px de haut, soit 13 à 14 mm par pixel (estimation). Conséquence : un détail de moins de 25 à 30 mm (2 px) ne se lit pas à la distance de jeu. La doublure de 5 mm vaut 0,3 px.

**Les ouvertures tournées vers le bas ne sont jamais vues de l'intérieur.** `docs/mesures-pixels.md` le dit déjà : les décomptes d'intérieur viennent de gros plans en contre-plongée, et la doublure du col est entièrement masquée de face. La caméra de match est en plongée (30 à 40°, estimation d'après `match.webp`). Manches, bas du maillot et jambes du short s'ouvrent vers le bas : leur doublure foncée ne peut pas porter la lecture. Ce qui reste visible d'en haut : le décrochement de silhouette, l'ombre du bord sur le corps en dessous, l'épaisseur du bord, et le col (seule ouverture tournée vers la caméra).

**Aucune ombre de contact sur les parties visibles du corps** (teinte `c` des sommets dans `patron.py` et `couture.py`) :
- bras : rangs 0 à 2 à 0,73 (y 1,313 à 1,178), tous cachés par le maillot ; le rang 3 (y 1,162, au niveau du bord de manche vers 1,11 à 1,165) est à 0,97. La peau sous le bord de manche est en pleine lumière ;
- cuisses : rangs 0 à 2 à 0,75 (cachés), rang 3 (y 0,619) à 0,98, bord du short vers y 0,58. Même constat ;
- short sous l'ourlet du maillot : rangs de ceinture à 0,76 à partir de y 0,987, mais 0,96 à y 0,913. L'ourlet est à y 0,938 : l'assombrissement visible fait au plus 11 % sur 25 mm ;
- cou : rang `cou0` à 0,89, pas de bande sous le col.

**Aisance actuelle, rayon vêtement moins rayon peau, au repos** (profils du patron) :

| Zone | Côté | Devant | Remarque |
|---|---:|---:|---|
| Col, anneau du haut (y 1,405) | 17 mm | 41 mm au creux du V | dos 33 mm ; l'anneau se resserre en montant (0,124 puis 0,115 puis 0,098) comme un col montant |
| Épaule | 12,9 mm | | mesure de `tests/tenues.test.mjs` |
| Poitrine (y 1,297) | 31 mm | 30 mm | tour du maillot 1,21 m, tour de peau 1,03 m : 18,7 cm d'aisance |
| Sous le bras (y 1,207) | **6 mm** | 31 mm | tour du maillot 1,08 m : le maillot se resserre de 11 % |
| Taille (y 0,999) | 79 mm | 60 mm | tour du maillot 1,31 m : il s'évase de 21 % |
| Ourlet sur le short (y 0,938) | 66 mm | 52 mm | tour du maillot 1,38 m ; 55 mm mesurés par le test |
| Revers de manche | 46,7 mm | | anneaux concentriques au bras |
| Ouverture du short | 54 mm | | anneaux concentriques à la cuisse |

Lecture : l'aisance totale est déjà celle d'un vêtement ample, mais elle est mal répartie. Le maillot colle au flanc sous le bras (6 mm) puis s'évase en cloche : profil « sablier puis jupe », qui est celui d'un corps peint prolongé d'une jupe, pas d'un tube de tissu qui pend. Manches et jambes de short sont des cônes centrés sur le membre, alors qu'un tube de tissu repose sur le dessus du membre et pend dessous.

**Épaules carrées côté vêtement.** La ligne d'épaule du maillot va de (x 0,124 ; y 1,39) à (0,175 ; 1,379), soit 12° de pente, puis tombe à (0,219 ; 1,341). La tête de manche (rang 0 : centre x 0,224, rayon 0,066, relevé de 0,81 r) culmine vers (0,29 ; 1,36), plus haut que le point d'épaule : c'est une épaulette. La peau a la même cause (de x 0,115 à 0,177, 8 mm de chute, soit 7°) ; elle relève de l'agent squelette.

**Le bas du maillot suit le bassin.** `Hem0` à `Hem7` sont enfants de `Body`, et sous y 1,22 le maillot est pondéré à 100 % sur `Body` (`shoulder=clamp((y-1.22)/.108)`). `fabric.ts` remet `Chest` à zéro hors des gestes libres (`if(!free)chest.setLocalEulerAngles(0,0,0)`). Quand le nouveau squelette fera tourner le buste contre le bassin, l'ourlet restera verrouillé sur les hanches comme un maillot rentré dans le short. Un maillot sorti pend du thorax et le bassin tourne dessous : pour 20° de contre-rotation et 0,25 m de rayon, c'est 87 mm de glissement de l'ourlet sur le short (6 px), le signe le plus lisible d'un vêtement séparé.

**Moteur.** PlayCanvas 2.25 passe les matrices d'os par texture (`texture_poseMap` lu par `texelFetch`, vérifié dans `node_modules/playcanvas/build/playcanvas.mjs`). Il n'y a donc pas de plafond d'os lié aux uniformes. Les limites réelles sont l'index d'os sur 8 bits (256), les 4 influences, et le CPU des matrices : 0,042 ms en moyenne pour 8 × 50 os sur le Mac (`docs/bench-cloth.md`), soit environ 0,1 µs par os.

### 1. Sources lues

#### A. Solveurs par contraintes

**1. « Advanced Character Physics », Thomas Jakobsen (IO Interactive), GDC 2001, republié en 2003.** https://www.gamedeveloper.com/programming/advanced-character-physics
- Apport : intégration de Verlet sans vitesse stockée (position courante et précédente), contraintes de distance résolues par relaxation, collisions par projection hors de l'obstacle, frottement en réduisant le déplacement tangentiel selon la profondeur de pénétration. Pour le tissu de Hitman, une seule itération suffit le plus souvent ; le jeu en utilisait de 1 à 10 selon l'objet. L'erreur d'une relaxation arrêtée tôt se rattrape aux images suivantes. Changer le facteur 2 en 1,99 ajoute un léger frein.
- On garde : positions seules, relaxation dans un ordre fixe, projection hors des capsules, frottement tangentiel, une itération par pas.
- On écarte : l'approximation de la racine carrée (inutile en JavaScript moderne) et l'octree de triangles (nos obstacles sont des capsules).

**2. « Position Based Dynamics », Müller, Heidelberger, Hennix, Ratcliff (AGEIA), VRIPhys 2006, revue 2007.** https://alecjacobson.com/seminar/mueller-et-al-2007.pdf
- Apport : boucle prédiction, contraintes, vitesse déduite des positions. Contrainte d'étirement sur chaque arête, contrainte de flexion sur l'angle dièdre. Attache cinématique en mettant l'inverse de la masse à zéro. Raideur corrigée par itération, k′ = 1 − (1 − k)^(1/n). Contraintes de collision générées une fois par pas. Mesures de 2006 sur Pentium 4 à 3 GHz : 1 364 sommets à 30 images/s avec auto-collision.
- On garde : ancres cinématiques (anneau d'appui), contraintes unilatérales pour les collisions, génération des collisions hors de la boucle.
- On écarte : auto-collision, amortissement global par moment cinétique, contrainte dièdre (trop chère pour 30 particules ; une distance « à travers l'arête » suffit, voir source 5).

**3. « XPBD: Position-Based Simulation of Compliant Constrained Dynamics », Macklin, Müller, Chentanez (NVIDIA), MIG 2016.** https://matthias-research.github.io/pages/publications/XPBD.pdf
- Apport : la souplesse α (inverse de la raideur) remplace k ; α̃ = α/Δt² rend la raideur indépendante du nombre d'itérations et du pas. Coût mesuré : 0,97 ms contre 0,95 ms pour 20 itérations sur 64 × 64 particules, soit moins de 2 % de surcoût. XPBD ne converge pas plus vite que PBD.
- On garde : α = 0 pour l'étirement, α > 0 pour cisaillement et flexion, afin que le réglage survive à un changement de fréquence.
- On écarte : le suivi des multiplicateurs entre itérations (une seule itération par sous-pas, donc λ repart de 0).

**4. « Small Steps in Physics Simulation », Macklin, Storey, Lu, Terdiman, Chentanez, Jeschke, Müller, SCA 2019.** https://diglib.eg.org/bitstreams/5ccd0aa4-edd9-48a1-8ed5-1c50d227a37a/download
- Apport : à budget égal, n sous-pas d'une itération battent un pas de n itérations, parce que l'erreur de position croît avec Δt². Tissu de 150 000 particules : 30 itérations en 12,4 ms avec étirement visible, 30 sous-pas en 13,5 ms sans. Détection de collision une fois par image. Réserves : précision simple avec beaucoup de sous-pas, amortissement non réduit par les sous-pas, collisions manquées sans marge.
- On garde : pas fixe de 1/120 s (2 sous-pas à 60 images/s, déjà celui de `tailoring.ts`), une itération par sous-pas, capsules évaluées une fois par image avec une marge de 10 mm.
- On écarte : plus de 2 sous-pas (le graphe a deux niveaux sous des ancres cinématiques).

**5. « The secret of cloth simulation », Matthias Müller, Ten Minute Physics n° 14 (diapositives, date non relevée).** https://matthias-research.github.io/pages/tenMinutePhysics/14-cloth.pdf
- Apport : étirement à souplesse nulle sur les arêtes, et flexion par une simple contrainte de distance souple entre les deux sommets opposés de deux triangles voisins. Le tissu ne s'étire que de 0 à 5 %. Un seul paramètre à régler, la flexion.
- On garde : flexion par distance souple (entre l'ancre et l'ourlet, et entre voisins de rang 2 sur un anneau).
- On écarte : rien. La page lue ne détaille ni les sous-pas ni la démonstration sur téléphone annoncée dans le sommaire.

**6. « Long Range Attachments », Kim, Chentanez, Müller-Fischer (NVIDIA), SCA 2012.** https://matthias-research.github.io/pages/publications/sca2012cloth.pdf
- Apport : chaque particule libre reçoit une contrainte unilatérale de distance maximale à son point d'attache (l'épaule, la ceinture). Elle empêche l'étirement global sans gêner les plis. Coût inférieur à 2 % du solveur ; usage courant de 3 à 5 itérations ; vêtement de 1 500 sommets en 0,91 ms sur un cœur ; tolérance d'étirement réglable (0, 10, 20 %). La distance se mesure le long de la surface, pas en ligne droite.
- On garde : une longe par particule vers son ancre, tolérance de 3 % ; c'est ce qui fait « tomber des épaules » sans itérer.
- On écarte : le calcul géodésique (le maillage simplifié est assez régulier pour sommer les longueurs de ses arêtes).

#### B. Chaînes d'os à ressorts

**7. Spécification VRMC_springBone 1.0, consortium VRM (version 1.0).** https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md
- Apport : algorithme de référence d'un os à ressort. Inertie de Verlet multipliée par (1 − traînée), rappel vers la direction de repos, gravité, remise à la longueur de l'os, collision sphère ou capsule en repoussant l'extrémité puis en remettant la longueur, rotation « de l'axe vers l'extrémité ». L'inertie se mesure dans un repère de référence choisi (« center »), pas dans le monde.
- On garde : simulation dans le repère du joueur plutôt que dans le monde, conversion particule vers rotation d'os, collision suivie d'une remise à longueur.
- On écarte : le pseudo-code tel quel, dont l'inertie n'est pas mise à l'échelle du pas de temps.

**8. KawaiiPhysics, pafuhana1213, greffon Unreal sous licence MIT (README et pages « Internals » du portail, lus en décembre 2026).** https://github.com/pafuhana1213/KawaiiPhysics et https://pafuhana1213.github.io/KawaiiPhysics-Portal/en/docs/internals/simulation
- Apport : pseudo-physique par os avec amortissement, rappel vers la pose animée, amortissement du déplacement du personnage, limite d'angle en cône ou par axe. Pas fixe à 60 Hz par défaut, 4 sous-pas au plus, le temps en trop est jeté. Les jupes tiennent grâce à des contraintes de distance XPBD entre os de chaînes voisines, une itération avant et une après collision par défaut. La longueur des os est restaurée en dernier, parents d'abord.
- On garde : contraintes de distance entre chaînes voisines (anneau d'ourlet), plafond de sous-pas avec temps jeté, limite d'angle, restauration de longueur en dernier.
- On écarte : le code (Unreal, tiers) et les collisions avec le décor.

**9. AnimDynamics, documentation Unreal Engine, Epic Games.** https://dev.epicgames.com/documentation/en-us/unreal-engine/animation-blueprint-animdynamics-in-unreal-engine
- Apport : nœud de physique légère sans collision calculée. Le mouvement est borné par des limites linéaires, angulaires, en cône, par des plans et par des sphères (dehors ou dedans). Epic conseille environ quatre fois plus d'itérations avant la mise à jour qu'après.
- On garde : borner plutôt que simuler les collisions quand c'est possible (cône et sphère de distance maximale), ce que fait déjà `barrier()`.
- On écarte : les corps rigides en boîte.

**10. Composant Cloth, manuel Unity 6.** https://docs.unity.com/en-us/engine/6000.7/manual/physics-section/physics-overview/class-cloth
- Apport : le tissu ne heurte que des sphères, des capsules et des capsules coniques (deux sphères), dans un seul sens. Des longes limitent l'éloignement des particules libres. Deux réglages dosent la part de vitesse et d'accélération du personnage transmise au tissu.
- On garde : la liste fermée d'obstacles, et le dosage de l'accélération du joueur (`tailoring.ts` le fait déjà avec 0,65 et des plafonds).
- On écarte : particules virtuelles et auto-collision. La page ne définit pas la distance maximale ni la pénétration de surface.

#### C. Plis

**11. « Animated Wrinkle Maps », Christopher Oat (AMD), cours SIGGRAPH 2007.** https://www.advances.realtimerendering.com/s2007/Oat%20-%20Wrinkles%20-%20Course%20notes%20(SIGGRAPH%202007).pdf
- Apport : une carte de normales de base et deux cartes de plis (étirement, compression). Huit masques de zone dans deux textures RGBA. Un poids par zone dans [−1, 1] : négatif pour l'étirement, positif pour la compression. Mélange : addition des composantes x et y, produit des z, puis normalisation, ce qui garde le détail de base.
- On garde : le modèle « masque de zone × poids animé » et le signe du poids.
- On écarte : les textures. Le masque devient un attribut de sommet, le motif une fonction.

**12. « Practical and Realistic Facial Wrinkles Animation », Jimenez, Echevarria, Oat, Gutierrez, GPU Pro 2, 2011.** https://graphics.unizar.es/papers/JimenezWrinkles_low.pdf
- Apport : normales stockées en dérivées partielles (x/z, y/z) que l'on additionne. Carte de plis en 256², masques en 64², 96 Ko en tout. 9 instructions et 3 lectures par pixel ; 0,09 à 0,31 ms selon la carte graphique.
- On garde : l'addition de pentes (une somme de gradients), et le fait qu'un masque basse fréquence suffit.
- On écarte : les cartes sculptées.

**13. « Pose Space Deformation », Lewis, Cordner, Fong, SIGGRAPH 2000.** https://www.scribblethink.org/Work/PSD/PSD.pdf
- Apport : le skinning linéaire ne sort pas du sous-espace de ses os (coude qui s'effondre, torsion qui s'écrase vers 180°). Remède : des corrections sculptées dans le repère local, avant skinning, interpolées dans l'espace des poses par des fonctions gaussiennes. 1 à 10 poses suffisent en général ; l'exemple d'épaule en utilise deux.
- On garde : des clés correctives appliquées avant skinning (ce que font les clés du GLB), pilotées par des rampes sur un angle. C'est le cas à une dimension de la méthode.
- On écarte : la résolution de fonctions radiales à plusieurs dimensions.

**14. « Example-Based Wrinkle Synthesis for Clothing Animation », Wang, Hecht, Ramamoorthi, O'Brien, SIGGRAPH 2010.** https://escholarship.org/content/qt6dm9k9dz/qt6dm9k9dz.pdf
- Apport : les plis fins d'un vêtement dépendent surtout de l'articulation voisine. Base de plis par articulation, échantillonnée tous les 15 ou 30°, additionnée entre articulations. Simulation grossière de 600 à 800 sommets pour la dynamique. Les auteurs disent la méthode inadaptée aux vêtements amples.
- On garde : la séparation dynamique grossière et plis par pose, et la somme des contributions par articulation.
- On écarte : la base de données (50 à 100 Mo).

**15. « Swish: Neural Network Cloth Simulation on Madden NFL 21 », EA SEED, exposé SIGGRAPH 2021 (noms des auteurs non relevés sur la page lue).** https://media.contentapi.ea.com/content/dam/ea/seed/presentations/seed-swish-cloth-simulation-madden-nfl.pdf
- Apport : maillots sans dynamique. Un petit réseau prédit, à partir des rotations de la colonne, des poids de formes et un choix de carte de normales. Par instance sur console : 20 µs de réseau, 115 µs de déformation GPU, 5 µs de normales. Environ 3 Mo par vêtement.
- On garde : la preuve qu'un maillot de sport crédible peut ne dépendre que de la pose du tronc. Clés de pose d'abord, dynamique en appoint.
- On écarte : le réseau, les 3 Mo, les données simulées par un outil tiers.

#### D. Rendu stylisé et ouvertures

**16. « GuiltyGearXrd's Art Style: The X Factor Between 2D and 3D », Junya C. Motomura (Arc System Works), GDC 2015.** https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf
- Apport : un canal de couleur de sommet décale le seuil d'ombre ; à zéro la zone est toujours à l'ombre, avec un bord net. Contour par coque inversée dont la largeur vient d'un canal de sommet. Pas de carte de normales sur les personnages, normales retouchées à la main. Environ 40 000 triangles et 500 os par personnage, sans simulation.
- On garde : l'ombre de contact comme décalage de seuil par sommet (bord net, cohérent avec `ink.ts`) plutôt que comme assombrissement doux de l'albédo.
- On écarte : 500 os et l'animation image par image.

**17. « Guilty Gear Toon Line Control Techniques », ASW Academy (Arc System Works), date non relevée.** https://docswell.com/s/ASW_Academy/5LVY67-GG-Toonline-Eng
- Apport : alpha de sommet pour l'épaisseur de trait (0 : pas de trait ; 0,5 : normal ; 1 : double). Un autre canal recule la coque pour cacher les traits intérieurs. Dans les creux de plis le trait « flotte » : on y réduit l'épaisseur (0,5 à 0,1). Près de l'ouverture des manches et des gants, la valeur est mise à 0 pour que le bord dessine un trait stable. Tissu replié : on corrige la coque de la face intérieure. Largeur compensée par la distance et l'angle de champ.
- On garde : coque d'encre réduite à 0 sur la doublure et sur les 15 derniers millimètres avant un bord, pleine sur l'arête extérieure du bord.
- On écarte : le second jeu de normales.

**18. « Tips & Tricks » pour avatars temps réel, CLO Virtual Fashion.** https://support-connect.clo-set.com/hc/en-us/articles/51485404185497-Tips-Tricks
- Apport : fermer une ouverture par simple épaisseur ne laisse aucun espace entre vêtement et corps, donc aucune ombre d'occlusion ; la surface paraît plate. Réservé aux zones ajustées. Extruder vers l'arrière pour garder la silhouette.
- On garde : le diagnostic. Sans espace ni ombre, pas de lecture « porté ».
- On écarte : la fermeture des ouvertures. La page ne donne aucune valeur en millimètres.

**19. « CC Clothing Modeling Guidelines », Reallusion.** https://wiki.reallusion.com/Content_Dev:CC_Clothing_Modeling_Guidelines
- Apport : bords de col, poignets et ourlets repliés vers l'intérieur, cols en volume à deux faces, écart entre couches au repos, soin des poids à l'aisselle. Aucun nombre d'écart.
- On garde : le repli de bord, déjà fait par `doublure.mjs`. Source faible pour les chiffres.

#### E. Coupe

**20. Article sur l'aisance, Threads Magazine n° 221 (fichier `T221-FT-Ease-Place.pdf` ; titre exact et auteur non relevés).** https://www.threadsmagazine.com/membership/pdf/260641/T221-FT-Ease-Place.pdf
- Apport : aisance minimale de 2,5 à 3 pouces à la poitrine, 2 à 3 aux hanches. Classes d'aisance totale à la poitrine : ajusté 3 à 4 pouces, semi-ajusté 4 à 5, ample 5 à 8, très ample 8 et plus. L'aisance se place là où le corps en a besoin.
- On garde : la classe « ample », 13 à 20 cm de tour, soit 20 à 32 mm d'écart radial moyen. Le maillot actuel a 18,7 cm à la poitrine : dans la classe. C'est la répartition qu'il faut corriger.
- On écarte : rien. La page n'explique pas le tombé depuis les épaules.

**21. « Raglan vs. Set-In Sleeves: Football Jersey Comparison », Wooter Apparel, 2026 (page commerciale).** https://wooter.com/articles/raglan-vs-set-in-sleeves-football-jersey-comparison/
- Apport : raglan, couture diagonale du col à l'aisselle, sans couture d'épaule, plus de liberté bras levés. Manche montée, couture autour de l'épaule, coupe plus structurée. La page annonce 85 % de manches montées, sans source.
- On garde : la géométrie des deux coutures. Le chiffre de 85 % n'est pas fiable.

**22. Guide des tailles, Football Shirt Collective.** https://footballshirtcollective.com/blogs/collectors-club/size-guide
- Apport : taille M pour 96 à 101 cm de poitrine ; maillots de joueur une demi-taille à une taille plus serrés que les répliques. Pas de largeur à plat.
- On garde : un maillot de match est plus près du corps qu'une réplique. Rester en bas de la classe « ample ».

#### F. Poids des vêtements amples

**23. « Robust Skin Weights Transfer via Weight Inpainting », Abdrashitov, Raichstat, Monsen, Hill (Epic Games), SIGGRAPH Asia 2023.** https://www.dgp.toronto.edu/~rinat/projects/RobustSkinWeightsTransfer/preprint.pdf
- Apport : le transfert au plus proche échoue hors du moulant (manche qui prend le torse, jambe qui prend l'autre jambe). Deux étapes : ne copier que si la distance est sous 5 % de la diagonale de la boîte englobante et l'écart de normales sous 35°, puis propager aux autres sommets par un problème de lissage sous contraintes (somme à 1, poids positifs). Lissage final à l'aisselle et à l'entrejambe.
- On garde : les deux seuils comme garde-fou dans `transfert.py`. Diagonale du maillot d'environ 0,95 m manches comprises (estimation), donc seuil d'environ 48 mm : la taille et l'ourlet le dépassent, les revers sont à la limite ; ces sommets ne doivent pas copier la peau la plus proche.
- On écarte : le solveur creux (les zones du patron jouent déjà ce rôle).

**24. « Smooth Skinning Decomposition with Rigid Bones », Le et Deng, SIGGRAPH Asia 2012.** https://graphics.cs.uh.edu/wp-content/uploads/papers/2012/2012_SA_SSDR_preprint.pdf
- Apport : approximation d'une animation de maillage par peu d'os rigides et 4 poids par sommet. Sur les modèles très déformables : erreur 26,5 avec 3 os, 7,4 avec 10, 5 avec 20 (cheval écrasé).
- On garde : l'ordre de grandeur. Passer de 3 à 10 os divise l'erreur par 3,6, de 10 à 20 par 1,5 seulement. Une dizaine d'os par pièce est le bon régime.
- On écarte : l'extraction automatique (pas de simulation de référence à décomposer).

### 2. Sources non lues directement

- **Dynamic Bone** (Will Hong, Unity Asset Store) : produit payant, documentation hors ligne. Seuls des extraits du ReadMe ont été vus dans les résultats de recherche (Damping, Elasticity, Stiffness, Inert, Radius, Update Rate). Remplacé par la spécification VRM et KawaiiPhysics.
- **Kavan, Sloan, O'Sullivan, « Fast and Efficient Skinning of Animated Meshes » (2010)** : extrait seulement (plafond de 4 poids, os qui suivent les plis).
- **Bender, Müller, Macklin, « A Survey on Position Based Dynamics » (2017)** : non ouverte.
- **Raman et al., « Mesh-Tension Driven Expression-Based Wrinkles » (WACV 2023)** : extrait seulement. L'idée de la tension mesurée en 5.3 est reprise ici sans avoir lu l'article.
- **Uncharted 4** (os, clés correctives, cartes de plis) : un message de forum Polycount, pas l'exposé.
- **80.lv (Avasilcutei, épaisseurs exagérées)** et **« How To Draw A Soccer Jersey »** : extraits seulement.
- **Fils de forum sur les limites d'os mobiles** (three.js, Unity) : extraits. Remplacés par la lecture du moteur installé.

### 3. Recommandations chiffrées

#### 3.1 Os de tissu à ajouter (urgent, avant le gel du squelette)

Repère : mètres, Y en haut, Z devant. Au repos `Body` (0 ; 0,91 ; 0), `Chest` (0 ; 1,29 ; 0), `Arm` (±0,205 ; 1,314 ; 0).

| Os | Parent | Position locale | Position monde au repos | Rôle |
|---|---|---|---|---|
| `Drape` | `Body` | (0 ; +0,309 ; 0) | (0 ; 1,219 ; 0) | Le bas du maillot d'un bloc. `Hem0` à `Hem7` deviennent ses enfants, à (0,224 sin a ; 0 ; 0,149 cos a), mêmes positions monde. Identité au repos. |
| `YokeL`, `YokeR` | `Chest` | (±0,105 ; +0,100 ; 0) | (±0,105 ; 1,390 ; 0) | Empiècement d'épaule : couture d'épaule, tête de manche, haut du devant et du dos près de l'emmanchure. Pivot au point col-épaule. |
| `BackL`, `BackR` | `Chest` | (±0,090 ; +0,010 ; −0,125) | (±0,090 ; 1,300 ; −0,125) | Panneaux du dos sur les omoplates : tension quand le bras avance, plis au milieu quand il recule, battement en course. |
| `Collar` | `Chest` | (0 ; +0,102 ; +0,012) | (0 ; 1,392 ; 0,012) | Anneau du col (rangs 10 à 12 et haut de doublure). Il reste sur les épaules pendant que le cou bouge dedans. |
| `Bib` (facultatif) | `Chest` | (0 ; −0,030 ; +0,135) | (0 ; 1,260 ; 0,135) | Plastron : le devant se décolle du ventre buste penché. À défaut, la clé `Lean` reste seule. |

Total : 6 os, 7 avec `Bib`. Les 24 os de tissu existants gardent leur nom. Avec 9 à 11 os de corps attendus (clavicules, torsions, bassin), le squelette passe de 50 à environ 66 à 68 os : +0,014 ms de matrices en moyenne pour huit joueurs sur le Mac (0,1 µs par os), sans coût GPU par os.

Trois points à trancher dans le même commit :
1. **`Hem0` à `Hem7` changent de parent** (`Body` vers `Drape`). Seul `tailoring.ts` les écrit. `Drape` vaut l'identité au repos, donc les rotations locales gardent leur sens et les tests au repos ne bougent pas. `Drape` reste sous `Body` et non sous `Chest` : sans pilote (niveau léger, téléphones à quatre cœurs) on retrouve exactement le comportement actuel. Sous `Chest`, 20° de buste penché déplaceraient l'ourlet avant de 120 mm dans le ventre.
2. **`SleeveL` et `SleeveR` doivent hériter du balancement du bras, pas de sa torsion.** Un tube de tissu ne tourne pas avec l'humérus ; le bras tourne dedans. Les accrocher au repère du haut du bras sans torsion, ou retrancher la torsion dans `tailoring.ts`. Même chose pour `CuffL` et `CuffR` : repère de l'avant-bras sans pronation (torsion 0).
3. **Le maillot ne prend aucun poids sur les clavicules ni sur les os de torsion.** Dans `transfert.py`, tout poids transféré depuis la peau vers une clavicule va vers `Yoke` et `Chest`, tout poids vers une torsion va vers le bras sans torsion, et sous y 1,22 le poids `Body` du maillot devient `Drape`. Le short et les chaussettes gardent `Body`, ou le nouvel os de bassin.

Pilotes (estimations, à régler sur captures) :
- `Drape` : lacet = 0,85 × lacet de `Chest` par rapport à `Body`, filtré par un ressort critique de demi-vie 90 ms. Translation = décalage horizontal du bas des côtes par rapport au bassin, borné à ±40 mm (au-delà le dos du maillot touche les reins). Tangage et roulis : 0,3 × ceux du buste. Faire tourner du même lacet les coordonnées passées à `clearance()`.
- `YokeL/R` : lever = 0,8 × élévation de la clavicule + 0,2 × (élévation du bras − 45°), plafond 14°. Avancée = 0,5 × protraction. Glissement vers le col de 10 mm × clamp((élévation − 60°)/60°). Ressort critique de demi-vie 70 ms : le tissu arrive après l'épaule.
- `BackL/R` : rotation autour de la verticale de −8° (bras devant, panneau tendu) à +6° (bras derrière, pli au milieu), plus 2 à 3° de battement vertical à chaque appui en course.
- `Collar` : moyenne des levers des deux `Yoke` × 0,5, et bascule avant de 0 à 8° quand le buste penche de 8 à 22° (même rampe que `Lean`).

Répartition des poids du maillot (4 influences au plus) :

| Zone | Os et parts indicatives |
|---|---|
| Col (rangs 10 à 12) | `Collar` 0,6 ; `Chest` 0,25 ; `Yoke` du côté 0,15 |
| Épaule (rangs 8 et 9, \|x\| > 0,10) et tête de manche (rangs 0 et 1) | `Yoke` 0,55 à 0,70 ; `Chest` 0,20 à 0,30 ; `Sleeve` ou bras sans torsion 0,10 à 0,25 |
| Poitrine et haut du dos (y 1,22 à 1,33) | `Chest` 0,6 à 0,8 ; `Back` 0,2 à 0,4 au dos ; `Drape` de 0 à 0,3 en descendant |
| Flancs et ventre (y 1,06 à 1,22) | `Drape` et `Chest` pour la base ; `Hem k` et `Hem k+1` jusqu'à 0,56 (inchangé) |
| Bas (y < 1,06) | `Drape` ; `HemTip k` et `HemTip k+1` |
| Manche (rangs 2 à 6) | `Sleeve` jusqu'à 0,53 ; bras sans torsion |

#### 3.2 Petite simulation par contraintes qui pilote ces os

Elle remplace les 22 charnières indépendantes par des particules liées, sans nouvel os : chaque particule donne à un os existant sa direction.

| Pièce | Ancres cinématiques | Particules libres | Os pilotés |
|---|---|---|---|
| Corps du maillot | 8, aux pivots `Hem k` sous `Drape` (y 1,219) | 8 à mi-hauteur (y 1,091) et 8 sur l'ourlet (y 0,938) | `Hem k` vers la particule du milieu, `HemTip k` vers celle de l'ourlet |
| Manche (× 2) | 3 sur la tête de manche (`Yoke`) | 3 sur le revers : dessous, devant, derrière | `Sleeve` : balancement, glissement le long du bras ≤ 20 mm, échelle 0,85 à 1,15 |
| Jambe de short (× 2) | 4 sur la ligne de hanche (bassin) | 4 sur l'ouverture : devant, derrière, dehors, dedans | `Short` (devant), `Rear` (derrière), écartement existant |
| **Total par joueur** | **22** | **30** | 24 os existants |

Contraintes, environ 170 par joueur :
- distance à souplesse nulle sur les arêtes verticales (16 + 6 + 8) et sur les anneaux (16 + 6 + 8) [sources 3 et 5] ;
- cisaillement en diagonale, α = 1,4 × 10⁻⁴ (corrige la moitié de l'écart par sous-pas, masses unité, h = 1/120 s ; estimation) : 32 + 6 + 8 ;
- flexion par distance souple, α = 1,2 × 10⁻³ (10 % par sous-pas ; estimation) : ancre vers ourlet (8) et voisins de rang 2 sur chaque anneau (16 + 8) [source 5] ;
- longe unilatérale de chaque particule libre vers son ancre, longueur du chemin au repos + 3 % (30) [source 6].

Boucle, au pas fixe de 1/120 s déjà utilisé, une itération par sous-pas, trois sous-pas au plus par image et le reste jeté [sources 4 et 8] :
1. placer les ancres depuis les matrices d'os de l'image, interpolées entre sous-pas ;
2. Verlet dans le repère du joueur [source 7] : vitesse × 0,87 par sous-pas (équivaut à l'amortissement 0,42 à 3,25 Hz d'aujourd'hui ; estimation), gravité, pseudo-forces déjà calculées (`drive`, `turn`, `breeze`, `flap`) ;
3. rappel vers la position skinnée de repos, 3 % de l'écart par sous-pas (équivaut à 3,25 Hz ; estimation) ;
4. contraintes, des ancres vers l'ourlet, puis longes ;
5. capsules, puis frottement : retirer 30 à 50 % du déplacement tangentiel des particules en contact [source 1]. C'est ce qui fait glisser le tissu en étant un peu entraîné par le corps ;
6. sphère de distance maximale autour de la position skinnée : 40 mm au milieu, 90 mm à l'ourlet, 35 mm au revers, 45 mm au short. Cette borne garantit le test de traversée [sources 9 et 10] ;
7. après le dernier sous-pas : rotation « du repos vers la particule » pour chaque os, en repère parent, puis limites d'angle actuelles (25°, 20°, 18°).

Capsules, rayon avec 10 mm de marge, dans le repère de leur os (estimation d'après les profils de `patron.py`) : bassin, capsule transversale (±0,07 ; 0,93 ; 0) de rayon 0,125 ; ventre et reins (±0,055 ; 1,07 ; 0) de rayon 0,115 ; côtes (±0,075 ; 1,25 ; 0) de rayon 0,130 ; deux cuisses (rayon 0,084, déjà dans le code) ; deux bras (rayon 0,066, déjà dans le code) pour les particules de flanc et de manche. Chaque particule teste 2 à 4 capsules, soit environ 85 tests par sous-pas. Les capsules transversales suivent mieux l'ellipse du tronc (0,19 × 0,124) que le cylindre de rayon 0,14 actuel.

**Budget CPU.** Banc jetable hors dépôt (`/tmp/tissu/xpbd-bench.mjs` : 8 joueurs, 56 particules dont 32 libres, 200 contraintes, 6 capsules par particule libre, 2 sous-pas, conversion en 26 rotations), donc plus chargé que le schéma ci-dessus. Sur cette machine (Xeon à 2,3 GHz) : 0,065 à 0,086 ms en moyenne et 0,09 à 0,11 ms au 95ᵉ percentile, par image, pour les huit joueurs. Le solveur actuel y prend 0,073 ms contre 0,035 ms sur le Mac de LN, soit un rapport de 2,1. Estimation sur le Mac : 0,03 à 0,04 ms en moyenne, environ 0,05 ms au 95ᵉ percentile. Ajouté au 95ᵉ percentile actuel (0,177 à 0,266 ms) et aux matrices des nouveaux os (+0,04 ms), on reste entre 0,27 et 0,36 ms, sous le budget de 0,5 ms. Sur un téléphone Android de milieu de gamme, 4 à 6 fois plus lent que le Mac en JavaScript (estimation non mesurée), 0,15 à 0,25 ms par image, soit 1 à 1,5 % d'une image à 60 Hz.

**Niveau léger** (au-delà de 26 m ou quatre cœurs logiques ou moins) : pas de particules. Garder les charnières actuelles et les seuls pilotes cinématiques de `Drape`, `Yoke`, `Back`, `Collar`.

#### 3.3 Aisance par zone

Écart au repos entre la face extérieure du vêtement et la peau (ou le short). Seuil de lecture : 28 mm (2 px). Estimations cadrées par la classe « ample » de la source 20 et par la règle du tombé : contact aux points d'appui, espace là où le corps se creuse. Le tour de poitrine actuel est conservé.

| Zone | Aujourd'hui | Cible | Raison |
|---|---:|---:|---|
| Dessus d'épaule | 12,9 mm | 4 à 8 mm | Appui : le tissu repose. |
| Pectoraux, omoplates | 30 mm | 8 à 12 mm aux sommets, 25 à 30 ailleurs | Lignes d'appui d'où le tissu pend. |
| Col contre cou, côtés | 17 mm | 28 à 32 mm | Voir deux croissants d'ombre de 2 px. |
| Col contre nuque | 33 mm | 35 à 40 mm | Montrer l'intérieur du dos du col vu de face. |
| Col, creux du V | 41 mm, V de 68 mm | inchangé | |
| Sous l'aisselle | 30 mm | 25 à 30 mm | |
| Flanc sous le bras (y 1,21) | **6 mm** | **35 à 40 mm** | Supprimer le sablier : rayons (0,226 ; 0,150) au lieu de (0,193 ; 0,148). |
| Ventre et reins (y 1,11) | 42 à 47 mm | 45 à 55 devant, 60 à 70 côtés, 50 à 60 dos | Rayons (0,236 ; 0,158). |
| Taille (y 1,00) | 60 à 79 mm | inchangé, rayons (0,244 ; 0,166) | |
| Ourlet sur le short | 52 à 66 mm | inchangé (0,256 ; 0,176) | Silhouette du bas conservée. |
| Manche, dessus du bras | 47 mm | 5 à 8 mm | La manche repose sur le bras. |
| Manche, dessous du bras | 47 mm | 70 à 85 mm | Tout l'excès pend dessous : décaler les anneaux de 30 à 35 mm vers le bas et le corps. |
| Short, ceinture | contact | contact, 6 à 8 mm plus étroite que le tissu dessous | Fronces de l'élastique. |
| Short, ouverture | 54 mm partout | devant 25, dehors 45, derrière 75, dedans 35 | Le short pend des hanches et des fesses. |
| Chaussette | contact | contact, revers en relief de 5 mm | Inchangé. |

Le tour du maillot vaut aujourd'hui 1,21 m à la poitrine, 1,08 m sous le bras, 1,16 m au ventre, 1,31 m à la taille et 1,38 m à l'ourlet. La cible est 1,21, 1,21, 1,26, 1,31 et 1,38 m : une ligne en A régulière (+14 %) au lieu d'un sablier. Tour de poitrine, taille et ourlet inchangés.

**Épaules.** Pente de couture de 18 à 22° du point de col (0,105 ; 1,40) au point d'épaule (0,215 ; 1,36), et tête de manche sous le prolongement de cette ligne : son sommet passe de (0,29 ; 1,36) à (0,29 ; 1,325 au plus), soit 30 à 35 mm plus bas (estimation). Dessiner la couture en raglan (diagonale du col à l'aisselle, environ 18 cm, soit 11 à 13 px) par deux traits d'encre de type `stroke` devant et deux derrière. Une couture de manche montée se confond avec le bord de la silhouette et ne se lit pas. `kits.ts` n'est pas touché.

#### 3.4 Rendre les ouvertures lisibles

À la caméra de match, quatre signes portent la lecture, par ordre d'effet attendu (estimation) :

1. **Ombre de contact sur le corps sous chaque bord**, bande de 30 à 45 mm (2 à 3 px), coût d'exécution nul :
   - bras : rang 3 (y 1,162) à 0,70, rang 4 (1,121) à 0,80, rang 5 (1,079) à 0,93 ;
   - cuisses : rang 3 (y 0,619) à 0,70, rang 4 (0,581) à 0,74, rang 5 (0,547) à 0,86, rang 6 (0,506) à 0,97 ;
   - short sous l'ourlet du maillot : rang 1 de ceinture (y 0,913) à 0,70, et un anneau à y 0,885 à 0,92 pour arrêter le dégradé ;
   - cou et haut du torse sous le col : `cou0` à 0,72, `cou1` à 0,85, peau du V à 0,75 sur 20 mm.
   Mieux pour le style : porter cette occlusion dans le canal alpha de la couleur de sommet (toujours 255 aujourd'hui) et l'utiliser dans `ink.ts` pour abaisser `band` d'environ 0,55 × (1 − alpha). L'ombre tombe alors dans le ton d'ombre du dessin avec un bord net [source 16], au lieu d'un dégradé gris.
2. **Col ouvert et posé sur les épaules** : anneau du haut élargi à 0,112 à 0,118 de côté et 0,105 derrière, haut du col abaissé de y 1,405 à 1,395 au plus, pour qu'il repose sur le trapèze au lieu de remonter le cou. Bord-côte de 18 à 22 mm de large, en relief de 4 mm sur le maillot. Dos du col 10 à 15 mm plus haut que le devant : son intérieur se voit de face au-dessus de la nuque.
3. **Bord épais** : sur les 25 à 30 derniers millimètres avant chaque bord, retrait de la doublure porté de 5 à 12 à 14 mm (5 mm ailleurs). La tranche fait alors environ 1 px, plus le trait. Coque d'encre à 0 sur la doublure et pleine sur l'arête extérieure [source 17]. Vérifier ensuite les marges du test de traversée ; le col doit avoir été élargi avant.
4. **Doublure en deux tons** : 0,45 × le pigment sur les 30 mm proches du bord, 0,25 × au-delà (aujourd'hui 0,245 partout, plus 0,012). Sur un maillot sombre, 0,245 × donne presque la couleur du trait ; le ton clair près du bord garde la lecture « intérieur ».

S'y ajoute le mouvement de 3.1 et 3.2 : glissement de l'ourlet sur le short par `Drape`, retard des épaules par `Yoke`, manche qui pend sous le bras.

#### 3.5 Plis de tension sans texture lourde

**Clés correctives par pose** [sources 13, 14, 15]. Garder `Overhead`, `Lean`, `KickL`, `KickR`. Ajouter, pilotées par des rampes comme aujourd'hui (amplitudes estimées) :

| Clé | Pièces | Pilote | Forme |
|---|---|---|---|
| `ReachL`, `ReachR` | maillot, gardien | flexion du bras vers l'avant de 30 à 80° | Dos tendu entre l'omoplate et la colonne (creux de 6 à 8 mm aplanis), 2 ou 3 plis de compression devant l'aisselle, relief de 6 à 9 mm. |
| `TwistL`, `TwistR` | maillot, gardien | lacet du buste contre le bassin de 6 à 20° | 3 plis diagonaux de l'épaule vers la hanche opposée, relief de 6 à 10 mm, espacés de 70 mm. |
| `ElbowL`, `ElbowR` | gardien | flexion du coude de 40 à 110° | 3 plis de compression au creux du coude, relief de 5 à 7 mm. |

Soit 8 clés sur le maillot, 10 sur le gardien, 2 sur le short. Coût en fichier estimé à 100 à 200 Ko pour les quatre nouvelles clés sur les quatre maillages de maillot (tampons mutualisés entre joueurs) : `motion.glb` resterait sous 2,6 Mo. À mesurer après compilation.

**Normale procédurale mélangée par la tension** [sources 11 et 12], sans texture :
- motif : un pli est une onde, hauteur = A × sin(2π × (u cos φ + v sin φ) / λ), avec (u, v) les UV0 du patron, déjà en mètres. Sa pente s'ajoute à celle de la normale [source 12]. Le repère tangent vient des dérivées d'écran de la position et des UV : pas de tangentes dans le GLB ;
- longueur d'onde λ de 70 mm sur le tronc et 45 mm à l'aisselle et à la manche (4 à 5 px et 3 px) ; inclinaison maximale de la normale de 30° à poids 1, pour faire basculer `band` dans l'ombre et dessiner un pli net, de la même famille que les six traits `brush` ; 4 plis au plus par zone ;
- poids, variante A (à faire d'abord) : comme Oat, un masque de zone par sommet et un poids par zone dans [−1, 1], passé en uniforme par maillage. Les poids sont les rampes des clés ci-dessus. 6 zones : aisselles gauche et droite, dos haut, flancs gauche et droit, ventre ;
- poids, variante B (essai de 2ᵉ ou 3ᵉ passe) : mesurer l'étirement dans le shader. Les UV étant en mètres, le rapport entre les dérivées d'écran de la position déformée et celles des UV donne les deux étirements principaux. Sous 0,94 (plein effet à 0,80), plis perpendiculaires à la compression ; au-dessus de 1,05 (plein effet à 1,20), lignes de tension le long de l'étirement. Réserves : la mesure est constante par triangle (facettes de 3 à 4 cm, visibles en gros plan), et le patron à plat n'a pas un étirement de 1 partout au repos (stocker le rapport de repos dans un octet de sommet) ;
- la perturbation doit entrer dans la normale avant l'éclairage (bloc de normale du matériau), pas dans `combineColor`, sinon `dDiffuseLight` l'ignore ;
- couper l'effet au niveau léger : au-delà de 26 m un pli fait moins de 2 px.

#### 3.6 Ordre conseillé et contrôles

1. Avec le squelette : les 6 ou 7 os, le changement de parent des `Hem`, les manches hors torsion. Poids du maillot selon 3.1. Tests `tenues` au repos inchangés.
2. Coupe (3.3) et ombres de contact (3.4, point 1) : pas de code d'exécution, effet immédiat sur captures.
3. Pilotes cinématiques de `Drape`, `Yoke`, `Back`, `Collar`, puis col et bords épais.
4. Particules (3.2) derrière le niveau de détail, `npm run bench-cloth` étendu, `scripts/intersections.mjs` sur les poses élargies.
5. Clés de pose, puis normale procédurale variante A, puis essai de la variante B.

Mesures à ajouter aux tests : aisance par zone (tableau 3.3) via `scripts/fit-probe.mjs` ; largeur des bandes d'ombre de contact d'au moins 2 px à la caméra de match dans `npm run silhouettes` ; glissement de l'ourlet par rapport au short d'au moins 40 mm pour 15° de contre-rotation ; retard de `Yoke` de 60 à 90 ms.


## Recherche « visage, yeux et cheveux » (prompt 6)

Agent de recherche, 18 décembre 2026. Aucun fichier du dépôt n'a été modifié. Les nombres « mesurés » viennent de sondes lancées hors dépôt (`/tmp/visage/s/*.mjs`) sur `public/models/motion.glb` et sur `src/haircuts.ts`. Les nombres marqués **(estimation)** sont les miens : ils ne viennent d'aucune source et doivent être jugés sur capture.

### 0. État mesuré avant travail

Unités du modèle : mètres, repère de la tête (`Head`, pivot à y = 1,448). La tête est stylisée : demi-largeur 0,22 m (environ 2,8 fois une tête réelle), globe de rayon 74 mm (environ 6,2 fois un œil réel de 12 mm). Toute valeur anatomique en millimètres doit donc être convertie **en fraction du rayon du globe ou du diamètre de l'iris**, jamais recopiée.

| Mesure | Valeur actuelle | Origine |
|---|---|---|
| Rayon du globe, centre | 74 mm, (±82 ; 186 ; 115) mm | `scripts/orbit.mjs` |
| Rayon de l'iris (anneau 0,354 rad), avec liseré d'encre (0,404 rad) | 25,6 mm, 29 mm | calcul sur `orbit.mjs` |
| Bord de la paupière supérieure au repos, au milieu | +34 mm au-dessus du centre (× `fullness` 0,92 à 1,11) | calcul sur `orbit.mjs` |
| Bord de la paupière inférieure | −31 mm | idem |
| Part de l'iris couverte par la paupière supérieure, regard à l'horizontale | 0 % (du blanc reste visible au-dessus de l'iris) | calcul |
| Épaisseur de paupière au-dessus du globe | 3,8 à 4,3 mm (5 à 6 % du rayon) | `orbit.mjs` |
| Apex du globe par rapport à l'arcade sourcilière | au même niveau, à ±5 mm (z ≈ 0,176 à 0,189 contre 0,177 à 0,181) | sonde sur `P0`, `P3`, `P4` |
| Course de `Blink_L` : paupière supérieure / inférieure | −42 à −46 mm / +22 à +26 mm | sonde |
| Suivi du regard par la paupière | `0,11 × clip(pitch/10)` : au plus 2,8 mm pour 7,7 mm de course d'iris (gain 0,36), vers le bas seulement ; la paupière inférieure monte de 1,6 mm au lieu de descendre | `src/expression.ts` |
| Reflets | deux disques (8,7 et 3,5 mm) sur un pivot qui tourne de 5,6° et 3,6° au plus avec le soleil | `orbit.mjs`, `expression.ts` |
| Blanc de l'œil | (255, 241, 222), maintenu à 91 % au moins de son albédo par `src/ink.ts` : il ne prend jamais l'ombre | `ink.ts` |
| Clignement | 132 ms (48 ms de fermeture, 84 ms d'ouverture), 12 à 15 par minute | `expression.ts`, `docs/tenues.md` |
| Saccades de fixation | 1,58 Hz, ±2°, constante 38 ms ; la tête suit au-delà de 23° | `expression.ts` |
| Cou | demi-largeur 74 à 85 mm de y = −0,05 à +0,01, soit 34 à 39 % de la demi-largeur de la tête | sonde |
| Cheveux | volumes opaques de 1 136 à 2 568 triangles (le double avec la coque d'encre), 2 clés et 1 pivot, 2 ressorts `Hinge` (3,5 Hz, ζ 0,44 et 3 Hz, ζ 0,49) à 120 Hz | `src/haircuts.ts` |
| Squelette | 50 os par joueur | `motion.glb` |
| Rendu | tampon principal avec `antialias: true` ; `Material.alphaToCoverage` existe dans PlayCanvas 2.25 | `src/scene.ts`, `playcanvas.d.ts` |

Lecture des captures `visage-0` à `visage-7` : sclère blanche uniforme cernée d'un trait épais, iris souvent entouré de blanc sur tout son tour, aucune ombre sous la paupière ni dans le creux ; cou étroit sous une tête large avec un trait noir continu sous la mâchoire ; coiffures faites de tubes lisses de même calibre. La référence `docs/references/visages.webp` montre des iris nettement coupés par la paupière supérieure et des cheveux en mèches de tailles inégales.

### 1. Sources lues

#### 1.1 Yeux, paupières, regard

**S1. Ruhland, Peters, Andrist, Badler, Badler, Gleicher, Mutlu, McDonnell, « A Review of Eye Gaze in Virtual Agents, Social Robotics and HCI », Computer Graphics Forum, 2015.** [Copie lue](https://scispace.com/pdf/a-review-of-eye-gaze-in-virtual-agents-social-robotics-and-2c9hut2mca.pdf) (les 100 000 premiers caractères sur 160 000 : sections 2, 3 et les conseils d'animation).
- Apport : une saccade courante de 5 à 10° dure 30 à 40 ms ; 30° se font en moins de 0,1 s à environ 500°/s ; latence 200 ms ; intervalle minimal entre saccades 150 ms. La tête accompagne au-delà de 15 à 20° (les travaux d'infographie prennent souvent 10 à 15°) et part 20 à 50 ms après les yeux. Clignements (méta-étude de Doughty) : 8 à 21 par minute en regard droit, 10,5 à 32,5 en conversation, 1,4 à 14,4 en lecture ; la fermeture est environ deux fois plus rapide que l'ouverture ; un clignement accompagne souvent un déplacement du regard de plus de 30°. Toute saccade verticale s'accompagne d'une saccade de paupière ; un modèle cité (Normoyle) rend le déplacement de la paupière proportionnel à la rotation de l'œil. Conseil d'animateur repris : paupière au repos ouverte à environ 80 %.
- On garde : le suivi proportionnel de la paupière, synchrone avec l'œil ; la règle des 80 % ; le clignement lié aux grands changements de regard ; la baisse des clignements quand l'attention visuelle est forte.
- On écarte : les modèles de regard social (conversation, attention conjointe), sans objet dans un match ; le modèle de pupille.

**S2. Mastropietro, Alves, Velasco e Cruz, « Upper and lower eyelid position in different degrees of downgaze and upgaze », Arq Bras Oftalmol 72(6), 2009.** [PDF lu](https://biblat.unam.mx/hevila/Arquivosbrasileirosdeoftalmologia/2009/vol72/no6/5.pdf)
- Apport : sur 10 sujets, distance bord supérieur–pupille de 4,1 mm en regard droit, 3,1 mm à 30° vers le bas, 2,55 mm à 30° vers le haut ; distance bord inférieur–pupille 6,6 mm, puis 4,8 mm (bas) et 9,0 mm (haut) ; fente de 10,8 mm, 7,8 mm à 30° vers le bas.
- On garde : la paupière supérieure reste presque collée à la pupille. Mon calcul, avec un rayon de rotation supposé de 13 mm (pupille déplacée de 6,5 mm à 30°) : gain de suivi de la paupière supérieure 0,84 vers le bas et 0,76 vers le haut ; paupière inférieure 0,72 vers le bas et 0,63 vers le haut.
- On écarte : les seuils cliniques de ptosis.

**S3. Wong, Phelps, Patel, « Upper Eyelid Retraction », EyeWiki (American Academy of Ophthalmology), page à jour en 2026.** [Page lue](https://eyewiki.aao.org/Upper_Eyelid_Retraction)
- Apport : au repos la paupière supérieure descend 1 à 2 mm sous le limbe supérieur ; la distance pupille–bord normale est de 4 à 5 mm ; du blanc visible entre paupière et cornée est un signe clinique de rétraction.
- On garde : la cible de recouvrement. Avec un iris d'environ 11,7 mm (valeur usuelle, non tirée de la page), 1 à 2 mm font 9 à 17 % du diamètre. Les yeux actuels, avec du blanc au-dessus de l'iris, se lisent donc comme surpris ou figés.
- On écarte : le reste (diagnostic).

**S4. Blender, Rigify, `rigs/face/skin_eye.py` (Blender Foundation, branche `main` lue en 2026).** [Source lue](https://github.com/blender/blender/blob/main/scripts/addons_core/rigify/rigs/face/skin_eye.py)
- Apport : le réglage par défaut « Eyelids Follow » vaut 0,2 en horizontal et 0,7 en vertical.
- On garde : ces deux rapports comme pratique d'atelier, cohérents avec S2.
- On écarte : le système de contraintes de Rigify (notre paupière est une clé de forme). Aucun code n'est repris.

**S5. Epic Games, « Digital Humans », documentation Unreal Engine 4.27.** [Page lue](https://dev.epicgames.com/documentation/en-us/unreal-engine/digital-humans?application_version=4.27)
- Apport : l'œil réaliste est un assemblage : globe avec bombé cornéen, feuille d'occlusion posée devant l'œil, géométrie de liquide lacrymal le long de la paupière inférieure, géométrie de fondu de la caroncule, géométrie « occlusion et flou » qui assoit l'œil dans la tête. Le matériau expose un assombrissement du limbe, une ombre de sclère (rayon et dureté) qui approche l'ombre de la paupière, une couleur d'assombrissement des coins, des spécularités séparées pour l'iris et la sclère.
- On garde : la liste des endroits à assombrir (sous la paupière supérieure, coins, limbe) et l'idée que l'ombre appartient à l'orbite, pas au globe qui tourne.
- On écarte : réfraction cornéenne, normales doubles, diffusion, feuilles translucides empilées : trop coûteux sur téléphone et hors du style à aplats.

**S6. « Practical And Cost-effective Rendering – Character Eyes », tutoriel Cocos Creator, forum Cocos, 2021.** [Page lue](https://forum.cocosengine.org/t/tutorial-cocos-creator-practical-and-cost-effective-rendering-character-eyes/54929)
- Apport : version économique pour jeu : sclère et iris superposés, parallaxe légère pour la profondeur de l'iris, bord d'iris durci par un exposant, et surtout un maillage masqué non éclairé placé devant le globe pour l'occlusion des paupières (l'auteur rappelle que cuire l'occlusion sur un œil qui bouge ne marche pas). Le reflet par MatCap est reconnu comme un compromis : il ne répond pas aux lumières de la scène. Proportion donnée : diamètre d'iris voisin du rayon du globe.
- On garde : l'ombre attachée aux paupières et non au globe ; le constat qu'un reflet fixe ne suit pas la lumière.
- On écarte : MatCap et parallaxe (textures et échantillonnages en plus ; notre œil est fait de couleurs de sommets).

**S7. Jimenez et von der Pahlen, « Next-Generation Character Rendering », GDC 2013 : non lu directement.** Les diapositives sont un PPTX de 323 Mo ([annonce](https://www.iryoku.com/?p=1639)) que l'outil de lecture ne peut pas ouvrir ; la copie Scribd ne livre pas le texte et le cours « Digital Ira and Beyond » (USC ICT) a renvoyé une erreur. Seul le plan visible dans les résultats de recherche a été vu : l'occlusion y est présentée comme indispensable pour les yeux comme pour la peau, avec une occlusion des reflets. Je n'en tire aucun nombre.

#### 1.2 Clignements, micro-mouvements, effort

**S8. Kwon, Shipley, Edirisinghe, Ezra, Rose, Best, Cameron, « High-speed camera characterization of voluntary eye blinking kinematics », J. R. Soc. Interface, 2013.** [Article lu](https://pmc.ncbi.nlm.nih.gov/articles/PMC4043155)
- Apport : 25 sujets filmés à 600 images/s. Clignement volontaire : fermeture 76 ms, œil fermé 58 ms, ouverture 438 ms, total 572 ms ; vitesse de pointe 243 mm/s à la fermeture contre 157 mm/s à l'ouverture ; fente de 9,8 mm. L'introduction rappelle environ 12 clignements par minute et un tiers de seconde par clignement.
- On garde : l'asymétrie (fermeture brève, ouverture en deux temps) et l'ordre de grandeur de 0,2 à 0,35 s pour un clignement spontané.
- On écarte : la durée de 572 ms, propre au clignement volontaire, trop lente pour un joueur en action.

**S9. Alexander, Macknik, Martinez-Conde, « Microsaccade Characteristics in Neurological and Ophthalmic Disease », Frontiers in Neurology, 2018.** [Article lu](https://pmc.ncbi.nlm.nih.gov/articles/PMC5859063)
- Apport : micro-saccades à 1 ou 2 Hz chez le sujet sain ; dérive lente de moins de 2°/s entre elles ; tremblement autour de 84 Hz, d'amplitude voisine d'un photorécepteur ; seuil de 0,5° utilisé pour apparier les petites saccades.
- On garde : la cadence de 1 à 2 Hz, qui valide le 1,58 Hz actuel.
- On écarte : dérive et tremblement, invisibles à l'échelle du jeu ; la pathologie.

**S10. Huang, Chou, Chen, Chiou, « Frowning and Jaw Clenching Muscle Activity Reflects the Perception of Effort During Incremental Workload Cycling », J. Sports Sci. Med., 2014.** [Article lu](https://pmc.ncbi.nlm.nih.gov/articles/PMC4234963). Complété par le résumé seul de de Morree et Marcora, « The face of effort », Biological Psychology, 2010 ([notice](https://kar.kent.ac.uk/26250)).
- Apport : sur 33 cyclistes en charge croissante, le corrugateur (froncement) et le masséter (mâchoire serrée) ne se contractent nettement qu'aux fortes puissances ; le masséter suit de près la fréquence cardiaque (r de 0,86 à 0,89), le corrugateur beaucoup moins (r de 0,37 à 0,41).
- On garde : le visage d'effort n'apparaît qu'en haut de l'échelle (sprint, fin de course) ; la mâchoire et la bouche portent l'effort plus sûrement que les sourcils.
- On écarte : toute proportionnalité fine entre effort et sourcils, que les données ne soutiennent pas.

**S11. Ekman, Friesen, Hager, Facial Action Coding System (1978, révisé 2002), lu par la synthèse [Wikipédia « Facial Action Coding System »](https://en.wikipedia.org/wiki/Facial_Action_Coding_System).** Le manuel lui-même n'a pas été lu.
- Apport : joie = AU6 (joues qui remontent, yeux qui se plissent) + AU12 (coins des lèvres tirés) ; tristesse = AU1 + AU4 + AU15 ; surprise = AU1 + AU2 + AU5 + AU26 ; colère = AU4 + AU5 + AU7 + AU23. Le sourire sincère (Duchenne) engage le tour de l'œil, le sourire de politesse non. Intensités de A (trace) à E (maximum).
- On garde : une joie lisible plisse les yeux ; la déception abaisse les coins de la bouche et rapproche les sourcils ; la concentration combine AU4 léger, AU7 et lèvres serrées.
- On écarte : le codage complet ; le jeu n'a que douze clés.

**S12. Université Masaryk, faculté des sports, manuel en ligne, chapitre « The respiratory system ».** [Page lue](https://www.fsps.muni.cz/emuni/data/reader/book-4/09.html)
- Apport : environ 16 respirations par minute au repos, autour de 40 au maximum de l'effort, jusqu'à 60 chez les sportifs entraînés, moins de 10 au repos chez eux.
- On garde : 0,27 Hz au repos, 0,5 Hz en course, 0,7 à 0,85 Hz après un sprint.
- On écarte : les volumes.

#### 1.3 Cheveux : rendu

**S13. Scheuermann, « Hair Rendering and Shading », GDC 2004 (version longue de « Practical Real-Time Hair Rendering and Shading », SIGGRAPH 2004 Sketches), ATI Research.** [Diapositives lues](https://web.engr.oregonstate.edu/~mjb/cs557/Projects/Papers/HairRendering.pdf)
- Apport : cheveux en plaques polygonales sur plusieurs couches, occlusion ambiante par sommet. Diffus adouci : `saturate(lerp(0,25 ; 1 ; N·L))`. Spéculaire de mèche avec le demi-vecteur : `sin(T,H)^p × smoothstep(−1, 0, T·H)`. Deux reflets obtenus en décalant la tangente le long de la normale, `T' = normalize(T + s·N)` : le premier glisse vers la pointe, le second, coloré, vers la racine et est modulé par un bruit. Tri approché : un tampon d'indices figé de l'intérieur vers l'extérieur et trois ou quatre passes (opaque en découpe avec écriture de profondeur, puis faces arrière et avant en fondu). Le test alpha désactive l'élimination précoce en profondeur, d'où une passe de profondeur préalable.
- On garde : la tangente décalée, les deux reflets de signes opposés, le bruit par mèche, le diffus adouci, l'occlusion par sommet.
- On écarte : les passes en fondu et le tri (interdits par le cahier des charges) ; les textures de décalage et de bruit (remplacées par un attribut de sommet).

**S14. Tariq, « Real-Time Hair Rendering on the GPU », NVIDIA, SIGGRAPH 2008.** [Diapositives lues](https://developer.download.nvidia.com/presentations/2008/SIGGRAPH/RealTimeHairRendering_SponsoredSession2.pdf). Vaut lecture indirecte de Kajiya et Kay (1989), dont l'article d'origine n'a pas été lu.
- Apport : Kajiya-Kay : diffus `sqrt(1 − (T·L)²)`, spéculaire `[(T·L)(T·E) + sin(T,L)·sin(T,E)]^p`. Le fondu exige un tri ; l'alpha-à-couverture l'évite mais demande le multi-échantillonnage et, pour l'élimination précoce, une passe de profondeur. Tangentes bruitées par mèche pour casser un reflet trop continu.
- On garde : les formules ; la condition « alpha-à-couverture = MSAA actif ».
- On écarte : brins générés au GPU, cartes d'opacité profondes, 8×MSAA : hors budget.

**S15. Yuksel et Tariq, « Advanced Techniques in Real-time Hair Rendering and Simulation », cours SIGGRAPH 2010.** [Notes lues en partie](https://developer.download.nvidia.com/presentations/2010/SIGGRAPH/HairCourse_SIGGRAPH2010.pdf) (100 000 caractères sur 145 000).
- Apport : des bandes de triangles plutôt que des lignes, effilées vers la pointe, donnent une vraie largeur et des niveaux de détail ; le MSAA lisse les bords des polygones mais pas leur intérieur (donc pas une découpe alpha) ; contraintes de distance résolues par itérations.
- On garde : cartes effilées ; l'anticrénelage d'une découpe doit venir de la couverture.
- On écarte : le reste (simulation de brins, ombres volumiques).

**S16. Golus, « Anti-aliased Alpha Test: The Esoteric Alpha To Coverage », 2017.** [Article lu](https://bgolus.medium.com/anti-aliased-alpha-test-the-esoteric-alpha-to-coverage-8b177335ae4f)
- Apport : le test alpha crénelle parce que la décision est binaire par pixel ; le fondu ne se trie pas par pixel. L'alpha-à-couverture convertit l'alpha en masque d'échantillons : 5 niveaux avec 4 échantillons. Sans correction les bords sont flous et les couches ne se cumulent pas. Correction : resserrer l'alpha sur un pixel, `a' = (a − seuil) / max(fwidth(a), ε) + 0,5`. Les mipmaps mangent la couverture : conserver la couverture à la génération des mips, ou multiplier l'alpha par `1 + 0,25 × niveau de mip`. Seuil par défaut 0,4 (plage 0,15 à 0,85). Sans MSAA la technique retombe sur un test alpha.
- On garde : tout, c'est la recette des cartes de mèches.
- On écarte : les contournements propres aux ombres en cascade d'Unity.

**S17. Android Developers (avec Arm), « Materials and Shaders », guide d'optimisation.** [Page lue](https://developer.android.com/games/optimize/materials)
- Apport : la transparence coûte toujours plus cher que l'opaque, davantage encore sur mobile ; éviter les couches empilées ; mesurer test alpha contre fondu ; soustraire et multiplier sont bon marché, division, puissance et trigonométrie sont chères ; déplacer le calcul vers les sommets.
- On garde : masse opaque d'abord, cartes rares et jamais empilées ; un reflet sans `pow`.
- On écarte : les conseils propres à Unity et Unreal.

**S18. Motomura (Arc System Works), « GuiltyGearXrd's Art Style: The X Factor Between 2D and 3D », GDC 2015.** [Support lu](https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf)
- Apport : environ 40 000 triangles et 500 os par personnage ; un canal de couleur de sommet décale le seuil d'ombre (zéro = toujours dans l'ombre), un autre règle l'épaisseur du contour jusqu'à l'effacer ; normales retouchées à la main sur le visage ; un vecteur de lumière par personnage ; coque inversée pour le trait.
- On garde : l'ombre « peinte » par décalage de seuil (creux de l'orbite, dessous du menton) ; l'épaisseur du trait modulée par sommet (jonction mâchoire-cou) ; les normales lissées à la jonction.
- On écarte : l'animation image par image, les 500 os, la lumière propre à chaque personnage (le reflet des yeux doit suivre la vraie lumière).

**S19. « Practical And Cost-effective Rendering – Character Hair », tutoriel Cocos Creator, 2021** ([page lue](https://forum.cocosengine.org/t/tutorial-cocos-creator-practical-and-cost-effective-rendering-character-hair/54912)) **et Unity Toon Shader, « Angel Ring »** ([page lue](https://docs.unity3d.com/Packages/com.unity.toonshader@0.13/manual/AngelRing.html)).
- Apport : le premier applique Kajiya-Kay à un jeu avec test alpha, écriture de profondeur et faces doubles, deux bandes (une claire, une teintée par la couleur des cheveux), direction de mèche décalée le long de la normale par une texture de gris ; ses extraits de code sont incohérents entre eux. Le second colle un anneau de reflet dessiné, fixe vu de la caméra, par un second jeu d'UV.
- On garde : deux bandes, dont une teintée ; l'idée d'une bande franche, dessinée.
- On écarte : l'anneau fixe (il ne suit pas la lumière) ; le code Cocos.

#### 1.4 Cheveux crépus, tresses, locks

**S20. Dove (Unilever) et Open Source Afro Hair Library, « Code My Crown », 2023 ; A.M. Darke, contributrice principale.** Guide lu en entier en deux passes ([copie Unilever](https://www.unilever.com/files/code-my-crown-dove-unilever-guide.pdf) ; le [lien du projet](https://hive-beta.unilever.com/files/code-my-crown-dove-unilever-guide.pdf) donne le même fichier).
- Apport : enquête (1 002 joueurs, 160 développeurs) : 85 % des joueurs noirs jugent leurs cheveux mal représentés. Typologie d'Andre Walker (1 à 4, A à C), donnée comme point de départ, une même tête mêlant plusieurs textures. Seize coiffures détaillées. Consignes récurrentes : tracer les raies avant les mèches (erreur la plus fréquente des débutants) ; le cuir chevelu en texture ou en normales plutôt qu'en géométrie ; dégradé fait en texture : zone peinte, bruit, puis couche plus sombre et légèrement relevée pour les courtes boucles ; tresses effilées aux deux bouts, pointes glissées sous les tresses principales ; « baby hairs » fins, propres à chaque coiffure, à partir de courbes effilées ; afro et puff sculptés par sections de tailles variées, jamais une sphère parfaite recouverte d'une texture ; matériau plus rugueux pour les cheveux naturels, léger reflet piloté par l'angle de vue. Cartes de mèches : recouvrements et traversées visibles, surtout sur les teintes claires. Une seule cible chiffrée : moins de 50 000 triangles pour le carré de locks. À éviter : nattes feutrées, plaques chauves à la place des raies, afros disco géants, locks négligées.
- On garde : les raies visibles, le dégradé en couleur de sommet avec grain, les pointes effilées, la silhouette irrégulière par touffes, le reflet large et faible sur cheveux crépus, la liste des écueils.
- On écarte : XGen, sculpture haute définition, cuisson de normales, 50 000 triangles : outils et budgets d'un personnage de premier plan, pas de huit joueurs sur téléphone.

**S21. Darke, Olander, Kim, « More Than Killmonger Locs: A Style Guide for Black Hair (in Computer Graphics) », cours SIGGRAPH 2024.** [Notes lues](https://par.nsf.gov/servlets/purl/10637184) (200 000 caractères sur 222 000 ; elles reprennent S20 et S22).
- Apport : cadrage : 41 articles fondateurs ne montrent que des cheveux lisses ou ondulés ; deux articles techniques seulement montraient des cheveux afro-texturés en 2021. Rappelle qu'une boucle serrée vue de loin paraît presque pleine.
- On garde : le traitement de chaque type de cheveux comme un sujet propre, pas comme une variante du cheveu lisse.
- On écarte : rien de plus que pour S20.

**S22. Shi, Wu, Parr, Darke, Kim, « Lifted Curls: A Model for Tightly Coiled Hair Simulation », Proc. ACM CGIT 6(2), SCA 2023.** [Article lu](https://par.nsf.gov//servlets/purl/10431374)
- Apport : modèle hyperélastique pour des boucles dont le rayon approche 5 mm (types 3 et 4) : étirement, flexion et torsion calculés sur les positions de quatre sommets consécutifs. Environ 100 sommets par brin ; 17,7 à 57 s par image pour 200 000 cheveux sur 4 cœurs.
- On garde : l'échelle (boucles de 5 mm, donc sous le pixel à distance de jeu : c'est la touffe qu'on dessine, pas le brin) et l'observation que la masse reste cohésive.
- On écarte : la simulation elle-même, quatre ordres de grandeur trop lente pour nous.

**S23. Wu, Shi, Darke, Kim, « Curly-Cue: Geometric Methods for Highly Coiled Hair », SIGGRAPH Asia 2024 : article non lu directement** (le PDF de Yale a renvoyé une erreur). Lu à la place : [l'article de Yale Engineering](https://engineering.yale.edu/news-and-events/news/researchers-publish-landmark-study-hair-animation), 2024.
- Apport : trois phénomènes nommés : près du crâne une couche épaisse et spongieuse, puis les hélices voisines s'accordent en boucles cohérentes (verrouillage de phase) ; un cheveu quitte par moments sa boucle (saut de période) ; le sens de l'enroulement s'inverse en cours de mèche (« switchback »).
- On garde : une masse dense près du crâne, des touffes distinctes en surface, quelques fibres qui s'échappent au bord : exactement « masse, touffes, quelques fibres sur cartes ».
- On écarte : les méthodes géométriques (Fourier, optimisation), faites pour 234 000 brins.

**S24. Open Source Afro Hair Library.** [Page d'accueil lue](https://afrohairlibrary.org) : modèles 3D libres de textures et coiffures noires, faits par des artistes noirs. Les pages « Models » et « License » n'ont pas été lues. On n'importe aucun modèle (règle du projet) ; la bibliothèque sert de référence visuelle.

#### 1.5 Mouvement des cheveux

**S25. Consortium VRM, spécification `VRMC_springBone-1.0`.** [Spécification lue](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md)
- Apport : par articulation : rayon de contact, raideur (rappel vers la pose de repos), gravité (force et direction), traînée de 0 à 1. Mise à jour de Verlet de la pointe : inertie `(actuelle − précédente) × (1 − traînée)`, plus rappel, plus gravité ; puis remise à la longueur de l'os ; puis collisions : sphère ou capsule (point le plus proche du segment, borné aux extrémités), la pointe est repoussée de la profondeur de pénétration et la longueur réappliquée. Ordre racine vers pointe. « Espace centre » : l'inertie se calcule par rapport à un nœud choisi, pour que la mèche réagisse à la tête et non à la course entière.
- On garde : tout l'algorithme (décrit ici en mots, aucun code repris), sphères et capsules, l'espace centre réglé sur le buste.
- On écarte : le format de fichier ; la dépendance au pas de temps (on reste au pas fixe de 120 Hz du projet).

**S26. Jakobsen, « Advanced Character Physics », GDC 2001.** [Article lu](https://edelkas.github.io/n/files/bib/jakobsen.pdf)
- Apport : Verlet `x' = 2x − x* + a·Δt²` à pas fixe ; un coefficient de 1,99 au lieu de 2 ajoute une traînée ; collisions par projection hors de l'obstacle ; contraintes de distance par relaxation, une seule itération suffisant souvent pour du tissu (1 à 10 dans Hitman) ; une particule se fixe en lui donnant une masse infinie.
- On garde : pas fixe, projection, une itération par pas à 120 Hz.
- On écarte : l'approximation de racine carrée (inutile pour une centaine de particules) ; les corps rigides.

### 2. Ce que les sources disent ensemble

1. **Un œil est « dans » le visage quand trois choses sont vraies** : la paupière supérieure mord sur l'iris (S3), elle suit le regard (S1, S2, S4), et l'ombre appartient à l'orbite : sous la paupière, dans les coins, au limbe (S5, S6). Aucune n'est vraie aujourd'hui (section 0).
2. **Le reflet doit dépendre de la lumière** ; un reflet collé est un compromis assumé par ceux qui le font (S6, S19). Il doit aussi disparaître sous la paupière (S7, par son plan seulement).
3. **Le visage vivant tient à des cadences mesurées** : micro-saccades 1 à 2 Hz (S9), clignements 8 à 21 par minute, fermeture deux fois plus rapide que l'ouverture (S1, S8), respiration 16 puis 40 à 60 par minute (S12), visage d'effort seulement à haute intensité et d'abord par la mâchoire (S10).
4. **Cheveux temps réel sur mobile** : une masse opaque, des cartes rares en découpe avec alpha-à-couverture (S16, S17), un reflet de Kajiya-Kay à tangente décalée (S13, S14), réduit à une bande franche pour le style dessiné.
5. **Cheveux crépus** : volume cohésif, spongieux près du crâne, touffes en surface, fibres qui s'échappent (S22, S23) ; reflet large et faible (S20) ; raies, bord d'implantation et dégradé comptent autant que le volume (S20).
6. **Tresses et locks** : chaînes de Verlet à longueur fixe, collisions par sphères et capsules, inertie relative au buste (S25, S26).

### 3. Recommandations chiffrées

#### 3.1 Yeux

| Réglage | Aujourd'hui | Recommandé | Source |
|---|---|---|---|
| Recouvrement de l'iris par la paupière supérieure, au repos | 0 % | **10 à 15 % du diamètre de l'iris** (cible 12,5 %) | S3 (9 à 17 %), S2 (15 %), S1 (paupière ouverte à 80 %) |
| Bord supérieur au milieu, au-dessus du centre du globe | +34 mm | **+21 mm ± 2** (soit `opening` supérieur 0,038 → 0,025 dans `orbit.mjs`), `fullness` conservé par profil | calcul ; estimation pour le partage ci-dessous |
| Rayon de l'iris | 25,6 mm | **28 mm** (anneau 0,354 → 0,388 rad ; liseré jusqu'à 0,436) | estimation : limite la fermeture nécessaire |
| Hauteur d'œil ouverte | 65 mm | 52 mm (−20 %) | conséquence ; à juger sur capture |
| Enfoncement : recul du centre du globe | z = 115 mm | **z = 104 mm (−11 mm)**, bords de paupières laissés en place | estimation |
| Marche entre bord de paupière et globe | 4 mm (0,05 r) | **10 mm (0,13 r)**, avec une tranche de paupière orientée vers l'œil | estimation (un bord réel d'environ 2 mm sur un globe de 12 mm ferait 0,17 r ; valeur anatomique usuelle, non sourcée ici) |
| Avancée de l'arcade au-dessus de l'apex du globe | 0 ± 5 mm | **16 à 20 mm** (recul du globe + arcade avancée de 6 à 8 mm par `inset`) | estimation, à valider de profil |
| Suivi vertical de la paupière supérieure | 0,36 vers le bas, 0 vers le haut | **0,75 dans les deux sens** | S2 (0,76 à 0,84), S4 (0,7) |
| Suivi vertical de la paupière inférieure | sens inverse | **0,5** (même sens que l'œil) | S2 (0,63 à 0,72), abaissé pour garder la ligne des cils stable (estimation) |
| Suivi horizontal | 0 | 0,2 au plus, facultatif | S4 |
| Retard de la paupière sur l'œil | constante propre | **aucun** : même constante que l'œil | S1 |
| Butées du regard vertical | ±6° | **−8° (haut) à +10° (bas)**, possibles une fois le suivi en place | estimation |

En millimètres du modèle : pour 6° de regard vers le bas l'iris descend de 7,7 mm ; la paupière supérieure doit descendre de 5,8 mm, l'inférieure de 3,9 mm.

**Mise en œuvre conseillée.** Une clé de forme nouvelle par œil, `Lid_L` et `Lid_R`, définie pour +10° de regard vers le bas (bord supérieur −9,6 mm, bord inférieur −6,4 mm, glissés sur le globe, effet décroissant jusqu'à zéro sur les 46 mm de peau au-dessus et 27 mm en dessous) et pilotée par un poids signé de −0,8 à +1. Les rangées de paupières sont déjà analytiques dans `orbit.mjs`. Repli sans clé nouvelle : porter le coefficient de `Blink` de 0,11 à 0,17 (gain 0,55 vers le bas) ; la paupière inférieure monte alors de 2,4 mm, ce qui se lit comme un plissement, et rien ne suit vers le haut.

**Où et combien assombrir** (facteurs multiplicatifs sur la couleur ; estimations de valeur, emplacements tirés de S5 et S6) :

| Zone | Étendue | Facteur |
|---|---|---|
| Ombre de la paupière supérieure sur le globe, première bande | 0 à 6 mm sous le bord | × 0,62 |
| Seconde bande | 6 à 15 mm (15 mm au milieu = 0,2 r ; 7 mm aux coins) | × 0,82 |
| Sous la paupière inférieure (au-dessus de son bord) | 0 à 4 mm | × 0,88 |
| Coins interne et externe | 10 mm autour de chaque commissure | × 0,75 |
| Sclère, teinte de base | (255, 241, 222) | × 0,88, soit environ (224, 212, 195) : seul le reflet reste blanc pur |
| Plancher de luminosité du blanc dans `ink.ts` | 0,91 | 0,74 : le blanc prend environ 80 % de l'ombre du visage |
| Peau, sous l'arcade et pli de la paupière supérieure | du bord à 15, 32 puis 46 mm | 0,58 → 0,70 → 0,85 → 1 (aujourd'hui 0,62 sur une seule rangée puis 0,78) |
| Peau, coin interne contre la racine du nez | rayon 18 mm | × 0,75 |
| Peau, sillon sous la paupière inférieure | du bord à 15 puis 27 mm | 0,74 → 0,90 → 1 |

L'ombre sur le globe doit multiplier ce qu'elle recouvre : l'iris fonce sous la paupière au lieu de devenir lilas. La bande opaque actuelle (8 mm, teinte fixe) ne le permet pas. Deux voies :
- voie conseillée : calcul dans le fragment. Les sommets du globe sont marqués (canal alpha des couleurs, inutilisé par un matériau opaque) ; le maillage reçoit en uniformes le centre de chaque œil, deux axes de la tête et la hauteur courante de chaque bord de paupière (repos + suivi + clignement) ; l'ombre est une fonction de la distance verticale au bord, en deux marches lissées par `fwidth` comme les autres bandes de `ink.ts`. Aucun appel de dessin ni transparence en plus ;
- repli : garder la bande en géométrie, portée à 15 mm, en deux rangées, et teinter l'iris par une seconde rangée plus sombre. Moins juste quand l'œil tourne.

Les ombres de peau passent par les couleurs de sommets existantes (canal rouge des rangées de `orbit.mjs`) ou par un décalage de seuil d'ombre par sommet (S18). Sur les carnations foncées (teintes Monk 8 à 10), ne pas descendre sous × 0,58 et garder l'ombre chaude déjà prévue dans `ink.ts` : l'orbite ne doit pas devenir un masque noir, et la sclère abaissée à 88 % réduit le contraste qui donne aujourd'hui un effet d'autocollant.

**Reflet lié à la lumière.** Sur une sphère le reflet se place là où la normale vaut le demi-vecteur `H = normalize(L + V)` (géométrie du spéculaire, S13 et S14). Recommandation :
- calculer `H` dans le repère de la tête à partir de la direction du soleil (ou du projecteur le plus proche de nuit) et de la direction de la caméra ;
- orienter le pivot `Light` vers `H`, lacet borné à ±32°, tangage borné de −10° à +8° ; le bord supérieur est à +21 mm, et +8° place le centre du reflet à 10 mm et son sommet à 19 mm, donc entièrement sous la paupière (borne de lisibilité : estimation) ;
- occlusion : si le reflet s'approche à moins de 6 mm du bord de la paupière (suivi et clignement compris), réduire son rayon linéairement jusqu'à zéro ;
- lisser par une constante de 100 ms pour que le reflet ne tremble pas avec la caméra (estimation) ;
- tailles conservées : 8,7 mm (0,12 r) pour le principal, 3,5 mm pour le second, placé à l'opposé à mi-distance ; −20 % de nuit.
Le gain actuel (5,6° au plus) est remplacé par la moitié de l'angle entre lumière et caméra, soit jusqu'à 32° après bornage.

#### 3.2 Visage vivant, avec les douze clés existantes

Rappel de ce que font les clés (`scripts/motion-glb.mjs`) : `Smile` et `Focus` touchent bouche et sourcils ; `Frown` la bouche (coins abaissés) ; `BrowUp_L/R` lèvent un sourcil de 11 mm ; `BrowDown` abaisse les deux ; `Shout`, `Effort`, `Surprise` ouvrent la bouche (large, moyenne étroite, ronde). Il n'existe pas de clé de joue : la joie plisse les yeux par `Blink_L/R`.

**Cadences**

| Phénomène | Aujourd'hui | Recommandé | Source |
|---|---|---|---|
| Micro-saccades | 1,58 Hz, ±2° | inchangé (1 à 2 Hz) ; ±0,5° seulement pendant la concentration | S9 |
| Constante de saccade | 38 ms | 20 à 25 ms (5 à 10° en 30 à 40 ms) | S1 |
| Seuil d'entraînement de la tête | 23° | 18° (15 à 20°) ; la tête part 20 à 50 ms après les yeux | S1 |
| Clignements au repos | 12 à 15 par minute | inchangé (8 à 21) | S1, S8 |
| Durée d'un clignement | 48 + 84 = 132 ms | **50 ms de fermeture, 30 ms fermé, 150 ms d'ouverture = 230 ms** | S8 (asymétrie, un tiers de seconde), S1 (rapport 2) ; valeurs choisies : estimation |
| Clignement après un grand changement de regard | absent | probabilité 0,6 si le regard saute de plus de 30° | S1 ; probabilité : estimation |
| Clignements en concentration | inchangés | suspendus de 0,8 s avant la frappe jusqu'au contact, un clignement dans les 300 ms qui suivent | S1 (1,4 à 14,4 par minute en attention visuelle) ; durées : estimation |
| Respiration | 0,42 Hz constant | **0,27 Hz au repos, 0,5 Hz en course, 0,7 à 0,85 Hz après un sprint** ; montée en 4 s, retour en 12 s | S12 ; temps de montée : estimation |

**Micro-mouvements au repos** (amplitudes : estimations, à garder sous le seuil d'une expression) :
- souffle : `Effort` 0,03 ± 0,025 à la cadence respiratoire ;
- sourcils : dérive lente 0,10 ± 0,06 à 0,13 Hz sur `BrowUp_L/R` en opposition de phase partielle, plus un haussement d'un seul côté (+0,25 pendant 0,4 s) toutes les 4 à 9 s ; conserver l'oscillation actuelle à 0,5 Hz pour que le test de repos (variation de 0,025 en moins de 0,533 s) reste vert ;
- bouche : `Smile` 0,04 ± 0,03 à 0,09 Hz ;
- paupières : `Blink_L/R` 0,03 ± 0,02 à 0,2 Hz, en plus du suivi du regard ;
- fréquences incommensurables entre elles et déphasage par joueur, comme le fait déjà `id`.

**Expressions** (poids de clés ; les codes FACS viennent de S11, les poids sont des estimations) :

| État | Lecture FACS | Clés |
|---|---|---|
| Course modérée | AU25 | `Effort` 0,20 ± 0,10 à 0,5 Hz ; sourcils neutres |
| Sprint, fin d'effort | AU25 + AU26, AU4 et AU7 tardifs | `Effort` 0,45 ± 0,15 à 0,75 Hz ; `BrowDown` 0 jusqu'à 60 % d'effort puis jusqu'à 0,35 ; `Blink_L/R` +0,10 ; après le sprint `Shout` 0,25 sur les deux premières expirations |
| Concentration avant une frappe | AU4 léger + AU7 + lèvres serrées | `Focus` 0,75 ; `Blink_L/R` 0,12 ; micro-saccades réduites à ±0,5° ; souffle retenu (`Effort` 0) 0,3 s avant le contact |
| Anticipation et relâchement | | `BrowUp_L/R` 0,30 pendant 200 ms avant le geste ; au contact `Shout` 0,35 pendant 250 ms |
| Joie | AU6 + AU12 (+ AU25) | `Smile` 0,9 ; `Blink_L/R` 0,15 (yeux plissés : sourire de Duchenne) ; `BrowUp_L/R` 0,15 ; au-delà de 0,92 les pulsations `Shout` actuelles |
| Déception | AU1 + AU4 + AU15, regard bas | `Frown` 0,78 (inchangé) ; `BrowDown` 0,55 au lieu de 0,72 (0,72 se lit comme de la colère) ; regard +8° avec paupières qui suivent ; clignement lent de 350 ms ; un soupir : `Effort` 0,30 sur 1,2 s |
| Surprise | AU1 + AU2 + AU5 + AU26 | `Surprise` 0,84 et `BrowUp` 0,95 (inchangés) ; paupière supérieure relevée jusqu'à découvrir tout l'iris (`Lid` −0,8) |

Le coefficient actuel `BrowDown = 0,41 × focus + 0,16 × effort` devient `0,41 × focus + 0,35 × smoothstep(0,6 ; 1 ; effort)` : le froncement n'arrive qu'aux fortes intensités (S10). La surprise gagne en contraste puisque le repos ne montre plus de blanc au-dessus de l'iris.

#### 3.3 Cheveux

**Principe commun.** La masse reste opaque avec sa coque d'encre. Les cartes ne servent qu'au bord : fibres échappées, pointes, cheveux fins de la lisière. Elles sont dessinées après la masse, sans coque, avec écriture de profondeur, deux faces, aucune transparence triée.

**Découpe.** `alphaToCoverage = true`, pas de fondu. Dans le fragment : `a' = (a − 0,45) / max(fwidth(a), 0,0001) + 0,5` (S16). Mipmaps à couverture conservée, sinon alpha multiplié par `1 + 0,25 × niveau de mip` (S16). Le tampon principal est créé avec `antialias: true` : 4 échantillons donnent 5 niveaux de couverture. Sans MSAA la même carte retombe sur une découpe nette, ce que le cahier des charges admet. Texture : un atlas unique 256 × 256 à un canal, 8 vignettes dessinées par le projet (3 fibres en ressort, 2 mèches, 2 cheveux de lisière, 1 pointe de tresse), alpha en dégradé doux sur 3 à 4 texels pour que le resserrement fonctionne. Couleur : teinte du joueur × 0,55, pour que les fibres se lisent comme des traits de plume. Deux cartes superposées au plus en tout point ; surface totale de cartes sous 12 % de la surface projetée de la coiffure (estimation, d'après S17).

**Par famille** (triangles hors coque d'encre ; aujourd'hui 1 136 à 2 568 ; budgets : estimations fondées sur l'existant) :

| Famille | Masse opaque | Cartes | Chaînes × os | Fréquence propre, amortissement ζ | Débattement |
|---|---|---|---|---|---|
| Afro | 1 800 à 2 200 tri ; 48 à 56 touffes de rayons 35 à 65 mm (38 touffes égales de 47 mm aujourd'hui), noyau dense | 28 à 36 cartes (56 à 144 tri), 45 à 70 mm × 30 à 45 mm, dans une couronne de 25 à 40 mm | 0 ; un ressort de masse | 6,5 Hz, ζ 0,8 | 2 à 3 % du rayon (5 à 7 mm) ; cartes ±4 mm |
| Boucles | 1 600 à 2 000 tri, touffes de 30 à 55 mm | 20 à 28 cartes | 0 ; un ressort de masse | 5 Hz, ζ 0,65 | 8 à 10 mm |
| Tresses, queue | 1 150 à 1 450 tri (tubes actuels) | 10 à 14 cartes de pointe + 8 à 12 de lisière | **6 × 3** (18 nœuds) | 1,8 Hz à la racine, ζ 0,30 ; gravité active | 35° par os |
| Locks | 1 500 à 1 600 tri, diamètres inégaux (±20 %), pointes arrondies | 8 à 12 cartes à la racine | **6 × 3** | 2,2 Hz, ζ 0,35 (plus lourdes, moins de fouet) | 30° |
| Vanilles | 1 500 à 1 600 tri | 8 cartes de lisière | **6 × 2** (12 nœuds) | 3 Hz, ζ 0,45 | 22° |
| Couettes, chignon | 1 200 à 2 300 tri | 12 à 16 cartes de bord + 8 de lisière | 2 × 2 et 1 × 1 | 4,5 à 5 Hz, ζ 0,6 à 0,7 | 6 à 10° |
| Crête | 1 500 tri | 6 à 8 cartes au sommet | 0 ou 1 × 1 | 5 Hz, ζ 0,7 | 4° |
| Court, taper, nattes collées | court 600 à 1 150 tri ; taper jusqu'à 2 400 (dessus en mèches, comme aujourd'hui) ; nattes 2 100 | 0 ; 6 à 10 cartes de lisière facultatives | 0 ; le dessus du taper garde le ressort actuel (gain 1,25) | immobile sur les côtés et la nuque | 0 |

Total par joueur : 2 500 triangles au plus hors coque, 5 000 avec, 18 nœuds de chaîne au plus. Niveau de détail léger (au-delà de 26 m ou téléphone à 4 cœurs logiques ou moins) : ni cartes ni chaînes, retour aux deux ressorts actuels.

Ce que disent les sources sur le mouvement : les boucles serrées s'accrochent entre elles et forment un volume cohésif (S22, S23), d'où un afro qui ne fait que frémir ; tresses et locks sont des pendules à longueur fixe (S25, S26). Les fréquences sont des estimations calées sur l'existant (3 à 3,5 Hz, ζ 0,44 à 0,49) et sur un pendule de 0,11 m de longueur réelle (1,5 Hz). Le retard au freinage voulu par le cahier des charges vient du ζ bas des tresses (deux à trois oscillations visibles).

**Chaînes.** Algorithme de S25 au pas fixe de 120 Hz : inertie avec traînée, rappel vers la pose de repos, gravité, remise à la longueur, collisions, de la racine vers la pointe ; inertie mesurée dans le repère du buste. Six chaînes pilotent les 11 à 22 tubes d'une coupe : chaque tube suit la chaîne la plus proche avec un déphasage de 0 à 40 ms et un gain de 0,8 à 1,2 propres à lui, ce qui évite un mouvement en bloc (estimation). Les coiffures étant construites dans `haircuts.ts`, la déformation peut rester sur le GPU sans os de squelette : un indice de chaîne et une abscisse par sommet, et les 18 positions de nœuds passées en uniformes. Coût attendu sur le processeur : 144 particules pour huit joueurs, de l'ordre de 0,01 à 0,02 ms (estimation, à confirmer par `npm run bench-cloth`).

**Sphères et capsules de collision** (repère de la tête, d'après les sondes ; les épaules sont à recaler sur le nouveau squelette de la partie 6.1) :

| Volume | Position | Rayon |
|---|---|---|
| Crâne | sphère centrée (0 ; 0,19 ; −0,01) | 0,205 m |
| Cou | capsule de (0 ; −0,07 ; −0,01) à (0 ; 0,03 ; −0,01) | 0,090 m |
| Haut du dos et trapèzes | sphère (0 ; −0,17 ; −0,06), liée au buste | 0,16 m |
| Épaules | deux sphères liées au buste, centrées sur les têtes d'humérus | 0,11 m |
| Rayon de contact d'un nœud | rayon du tube | 0,02 à 0,03 m |

La marge existante (cheveux à 49 mm au moins au-dessus du col sur 5 280 poses) reste le critère de test ; les sphères d'épaules l'étendent aux gestes de match.

**Ombrage anisotrope stylisé.** Base (S13, S14) : `T' = normalize(T + s·N)`, `H = normalize(L + V)`, reflet `sin(T',H)^p`. Passer `sin^p` par un seuil θ revient à tester `|T'·H| < w` avec `w = sqrt(1 − θ^(2/p))`. La version dessinée n'a donc besoin ni de puissance ni de racine (S17) :

`bande = 1 − smoothstep(w − aa, w + aa, |T'·H|)`, avec `aa = fwidth(T'·H)`, multipliée par `smoothstep(−1, 0, T'·H)` et par l'occlusion du sommet.

| Reflet | Décalage s | Demi-largeur w | Équivaut à | Couleur et intensité |
|---|---|---|---|---|
| Principal (vers la pointe) | −0,10 + 0,12 × (aléa de mèche − 0,5) | 0,17 | p = 48, θ = 0,5 | teinte éclaircie de 35 % vers le blanc, + 0,22 |
| Secondaire (vers la racine) | +0,12 | 0,27 | p = 14, θ = 0,6 | teinte × 1,6, + 0,10, modulée par l'aléa de mèche |

Diffus : `saturate(lerp(0,25 ; 1 ; N·L))` avant les seuils d'aplats de `ink.ts` (S13). `T` est l'axe du tube (déjà calculé dans `lock()`), l'axe long de la carte, et pour une touffe une direction tournante propre à chaque touffe. L'aléa de mèche est un attribut de sommet, pas une texture. Modulation par famille (S20 : cheveux crépus plus rugueux, léger reflet lié à l'angle de vue) : afro et boucles : principal × 0,35 et élargi (w = 0,40), secondaire nul, on garde le liseré de contre-jour existant ; tresses, vanilles, locks : tangente alternée de ±25° d'un croisement à l'autre pour une suite de chevrons plutôt qu'un ruban, intensité × 0,6 (× 0,4 pour les locks, mates) ; court et taper : principal sur le dessus seulement, nul dans le dégradé. Valeurs de w, d'intensité et d'alternance : estimations à régler sur capture.

**Lisière et dégradés** (S20 pour la méthode ; dimensions à l'échelle du modèle : estimations) :
- dégradé en couleurs de sommets sur le crâne, sans géométrie : opacité de la teinte des cheveux 0 au bord bas, 0,35 à 15 mm, 0,7 à 35 mm, 1 à 55 mm ; hauteur de la bande : 40 mm pour un taper (tempes et nuque seulement), 80 mm pour un dégradé moyen ; grain de points de 2 à 3 mm pour suggérer des boucles rases plutôt qu'un aérographe lisse ;
- ligne frontale nette mais vivante : irrégularité de 1 à 1,5 mm, angles de tempes arrondis sur 12 à 18 mm, pointe de tempe marquée sur taper et crête ;
- nuque : fondu sur les 20 à 30 derniers millimètres, en arrondi ou en pointe selon le profil ;
- raies visibles : pour nattes collées, tresses et vanilles, une bande de couleur de peau de 4 à 6 mm entre les rangées, tracée avant les mèches ;
- cheveux de lisière (chignon, couettes, tresses, queue) : 8 à 12 cartes de 12 à 20 mm le long du front et des tempes, fines et dessinées ;
- pointes de tresses effilées, extrémités de locks arrondies, calibres inégaux d'une mèche à l'autre.

À ne pas faire (S20) : sphère lisse texturée pour un afro, afro démesuré, nattes sans raies, plaques de peau au hasard, locks toutes identiques ou hirsutes. Les termes du projet restent ceux des coiffures elles-mêmes (afro, nattes collées, tresses, vanilles, locks, dégradé, taper).

#### 3.4 Jonction tête-cou-col

Aucune source lue ne chiffre cette jonction : les valeurs sont des estimations bâties sur les mesures de la section 0 ; S18 fournit les outils (normales retouchées, seuil d'ombre et épaisseur de trait par sommet).

| Réglage | Aujourd'hui | Recommandé |
|---|---|---|
| Demi-largeur du cou sous la mâchoire | 74 à 85 mm (34 à 39 % de la tête) | **100 à 105 mm (46 à 48 %)** |
| Demi-largeur à la base du cou | 115 mm | 125 à 135 mm, raccordée aux trapèzes par une pente de 20 à 25° |
| Profondeur du cou | 137 mm | 160 à 170 mm |
| Chaîne d'os | `Head` et `Neck` enfants de `Body` | `Chest` → `Neck` → `Head` (section 4.2 du cahier des charges) |
| Partage de la rotation de la tête | 34 % recopiés dans la nuque | lacet : cou 40 %, tête 60 % ; tangage 40 / 60 ; roulis 50 / 50 |
| Zone de mélange des poids | couture de 32 arêtes à la mâchoire | 40 à 50 mm de part et d'autre de la mâchoire, trois boucles d'arêtes au moins, décroissance lissée |
| Normales | propres à chaque pièce | moyennées à travers la couture mâchoire-cou |
| Ombre du menton sur le cou | absente | bande toujours dans l'ombre sur les 25 à 35 mm du haut du cou, × 0,62 à 0,70 |
| Trait d'encre sous la mâchoire | plein | épaisseur × 0,5 du menton à l'angle de la mâchoire, nulle sur la boucle haute du cou |
| Col | bord au contact du cou | ouverture = demi-largeur de la base du cou + 8 à 12 mm ; bord épais de 6 à 8 mm ; doublure sombre visible ; peau prolongée 30 mm sous le bord ; anneau d'occlusion × 0,8 sur 10 à 15 mm de cou |
| Nuque | lisière haute | fondu des cheveux 25 à 35 mm au-dessus de la base du cou |

Contrôle : le test des 800 poses (`tests/visages.test.mjs`) reste le garde-fou ; ajouter une vue de dos et une de profil à ±60° de lacet et ±20° de tangage dans les captures.

### 4. Sources non lues directement

- Jimenez et von der Pahlen, « Next-Generation Character Rendering » (GDC 2013) : PPTX de 323 Mo illisible par l'outil ; plan entrevu seulement (S7).
- Kajiya et Kay, « Rendering Fur with Three Dimensional Textures » (1989), et Marschner et al. (2003) : connus par S13 et S14.
- La note d'une page de Scheuermann à SIGGRAPH 2004 : lue par sa version longue GDC 2004 (S13).
- Wu et al., « Curly-Cue » (SIGGRAPH Asia 2024) : PDF en erreur ; article de Yale lu à la place (S23). Le PDF de « Lifted Curls » sur le site de Yale était aussi en erreur ; la copie NSF a été lue (S22).
- de Morree et Marcora, « The face of effort » (2010) : résumé seulement.
- Doughty (2001), Evinger et al. (1991), Becker et Fuchs (1988) : à travers S1.
- Manuel FACS : à travers la synthèse Wikipédia (S11).
- Documentation CryEngine du shader d'œil (maillage d'occlusion) : corps de page non servi.
- Open Source Afro Hair Library : page d'accueil seule ; licence non lue.
- Müller et al., « Position Based Dynamics » (2007) : non lu ici (relève de l'agent tissu) ; S25 et S26 couvrent le besoin.
- Yeux d'Overwatch, d'Arcane et de Spider-Verse : aucune présentation technique primaire trouvée ni lue. Les recommandations « stylisées » reposent sur S5, S6 et S18 et sur mes estimations.
- Lus en partie : S1 (100 000 caractères sur 160 000), S15 (100 000 sur 145 000), S21 (200 000 sur 222 000).


