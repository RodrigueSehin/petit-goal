# Les 44 spéciales de Petit Goal

## Comment jouer

- Maintenir **Tir** pendant 0,58 s. Zeca déclenche son pointu après 0,25 s. La recharge de **12 secondes** est partagée par toute l’équipe. Appuyer brièvement conserve l’action ordinaire.
- En défense, maintenir **Tacle** avec Narcisse pour glisser. Avec un autre défenseur, si le ballon adverse est dans le dernier tiers, la même commande prépare la parade du gardien lorsque son profil le permet.
- Avec Luz, préparer la reprise sur la passe puis attaquer un ballon à plus de 1,2 m près du but. Avec Darcy, viser le premier rebond. Une tentative hors de la fenêtre de contact ne dépense pas la recharge spéciale.
- Les relances et la feinte de sortie se jouent quand le gardien a le ballon dans sa surface. Les parades nécessitent un gardien en poste dans La Santé. Pendant les tirs au but, les spéciales des deux équipes sont bloquées.

## Les gestes des cinq nouveaux clubs

Les 16 équipes se partagent 11 répertoires. Chaque joueur conserve son prénom et les effets collectifs reprennent les couleurs de son club. Les commandes et les contres de chaque geste sont détaillés plus bas.

| Club | Attaque à trois | Premier joueur | Deuxième joueur | Gardien | Appui |
|---|---|---|---|---|---|
| Inter | Triangle de la Riviera | Seydou · Tonnerre | Fanta · Banane | Dramane · Flèche | Brahima · Relance fusée |
| Les Roses de Treichville | Bras de fer | Salimata · Canon | Franck · Feuille morte | Noël · Cloche | Rokia · Six mètres |
| Les Sables de Dakar | Express de Yopougon | Moussa · Tunnel | Awa · Ricochet | Bamba · Sortie de la Lagune | Fatou · Double crochet |
| Les Éclats de la Lagune | Marée haute | Aya · Cascade de Man | Koffi · Pagaie | Serge · Filet de pêcheur | Aminata · Marée |
| Atlas Casablanca | Vesuvio | Yassine · Tiraggiro | Salma · Cucchiaio | Amine · Rinvio a giro | Nora · Vicolo |

### Les deux équipes d’Abobo

Dans La Santé, Éloi et Mamadou gardent les cages. Dans Petit Goal, ils jouent dans le champ à la place de Ange et Affoué. Dans les deux modes, ils conservent leurs passes Flèche et Cloche. Dans La Santé, deux relances associent chaque gardien à son appui. Dans sa surface, le gardien peut maintenir **Sprint + Tir** pour déclencher le geste de Ange ou de Affoué sur la même recharge. Le gardien reste le lanceur. Le profil de l’appui détermine l’effet et la marque graphique.

Ange et Affoué peuvent aussi déclencher ces gestes dans leur propre surface. Plus haut, ils conservent respectivement la frappe rasante et la vrille de la version précédente. Les prénoms, les équipes et les postes restent ceux de la [feuille de match](../src/squads.ts).

## Au poste de gardien

Pour essayer ces gestes avec le club de ton choix, ouvre **Entraînement → Pause → Exercices → Spéciales des gardiens**. Les onze leçons sont facultatives.

Maintiens la commande indiquée **0,58 s**. L’entrée au clavier vaut aussi avec Espace. Sur manette, les boutons indiquent d’abord PlayStation puis Xbox. Les cinq actions avec possession partent après une prise. Pour les six parades, attends que l’adversaire entre dans ton dernier tiers. Si Narcisse est sélectionné, passe d’abord sur un autre joueur pour lui laisser sa glissade.

| Gardien et spéciale | Quand et pourquoi | Clavier | Manette | Téléphone | Contre |
|---|---|---|---|---|---|
| Éloi · **Flèche** | Viser un partenaire. Passe tendue dans la course du partenaire. | K | Cercle / B | Dégager | Passer devant le receveur |
| Mamadou · **Cloche** | Appel vers l’avant. Passe aérienne qui franchit le premier rideau. | K | Cercle / B | Dégager | Anticiper la retombée |
| Hervé · **Sortie de la Lagune** | Porteur dans la surface. Sortie de quatre mètres pour se coucher sur le ballon. | K | Cercle / B | Tacle | Piquer au-dessus |
| Yacouba · **Grande envergure** | Avant une frappe haute. Bras déployés, portée augmentée de 25 % pendant 1,5 s. | K | Cercle / B | Tacle | Tirer au ras du sol |
| Aristide · **Filet de pêcheur** | Avant la frappe. Bloque sans relâcher chaque tir à sa portée pendant 3 s. | K | Cercle / B | Tacle | Viser hors de portée |
| Ziad · **Main ferme** | Ballon aérien. Dégage du poing un tir aérien à portée. | K | Cercle / B | Tacle | Jouer à terre |
| Cauê · **Ímã** | Avant une frappe dans l’axe. Attire les tirs proches vers ses gants pendant 3 s. | K | Cercle / B | Tacle | Frapper fort au second poteau |
| Mati · **Salida** | Pression sur le gardien. Dans sa surface, évite le premier attaquant au pressing. | K | Cercle / B | Dégager | Envoyer un second presseur |
| Nino · **Rinvio a giro** | Relance du gardien. Relance enroulée vers l’ailier le plus large. | K | Cercle / B | Dégager | Revenir sur l’aile libre |
| Finn · **Bowling** | Relance en profondeur. Lancer par-dessus l’épaule jusqu’au milieu du terrain. | K | Cercle / B | Dégager | Contester au milieu |
| Haru · **Œil** | Guetter une frappe courbée. Attend 0,12 s de plus pour lire le prochain tir. | K | Cercle / B | Tacle | Viser tôt et fort |

Aucune de ces commandes ne déclenche une frappe. Les relances spéciales perdent leur vitesse avant la surface adverse. Mati reste à vingt centimètres des limites de sa surface pendant la feinte. Le gardien volant reste disponible en conduite ordinaire après avoir posé le ballon. Aucune spéciale en séance.

## Fiche de réglage

Le [catalogue](../src/specials/catalog.ts) centralise les noms et les six axes. Les circonstances indiquent quand tenter le geste. Certaines, comme le côté d’attaque ou le placement d’un adversaire, donnent un avantage sans être obligatoires.

Les vitesses de référence sont en m/s. La portée, la distance de passe et la position du joueur peuvent modifier la valeur réelle. Le facteur de dispersion multiplie le coefficient de tir spécial de 0,54. La courbe des gestes récents est un décalage latéral en mètres avant adaptation à la distance. Les tirs historiques indiquent une accélération latérale maximale. La durée des gestes sans frappe désigne la fenêtre active. Chaque résultat porte sur 300 essais du type indiqué. Un tiret signale une action vérifiée en situation sans pourcentage comparable.

### Les Flamboyants de Cocody · Cocody

| Joueur et geste | Effet et profil | Situation et contre | Préparation et marque | Son | Réglages | Réussites |
| --- | --- | --- | --- | --- | --- | --- |
| Kouadio · **Tonnerre** | Frappe puissante à effet latéral. Profil forte accélération. | Ballon au pied · Fermer le côté fort | Épaule en avant · éclair #FFCE46 | tonnerre | 24,8 m/s · 12 m/s² de courbe · dispersion ×1 | 228 buts |
| Aïssata · **Banane** | Enroulé ample qui contourne le défenseur. Profil courbe précoce. | Couloir intérieur · Bloquer le pied gauche | Intérieur grand ouvert · ruban #5FFFD6 | sifflement montant | 20,1 m/s · 38 m/s² de courbe · dispersion ×1 | 180 buts |
| Éloi · **Flèche** | Passe tendue dans la course du partenaire. Profil ras et tendu. | Viser un partenaire · Passer devant le receveur | Fouetté au sol · chevrons #73BEFF | claquement sec | 13,2 à 26 m/s | 272 passes |
| Ange · **Relance fusée** | Dans ta surface, passe rase au joueur libre. Plus haut, tir rasant. Profil fusée de dégagement. | Dans sa propre surface · Marquer le partenaire libre | Balancier bas · sillage #F6FAFF | souffle | 26 m/s en relance, 27,8 en tir | 265 passes |

### Les Têtus d’Abobo · Abobo

| Joueur et geste | Effet et profil | Situation et contre | Préparation et marque | Son | Réglages | Réussites |
| --- | --- | --- | --- | --- | --- | --- |
| Konan · **Canon** | Frappe droite très rapide à mi-hauteur. Profil tendu rectiligne. | Axe dégagé · Rester sur la ligne | Coup de pied bloqué · ondes #FF794A | détonation | 29,5 m/s · dispersion ×1 | 243 buts |
| Amenan · **Feuille morte** | Le ballon monte puis plonge sous la barre. Profil plongée à mi-vol. | Espace devant soi · Attendre la descente | Buste en retrait · pétales #FF7EBD | froissement | 18,7 m/s · dispersion ×1 | 211 buts |
| Mamadou · **Cloche** | Passe aérienne qui franchit le premier rideau. Profil lob haut et long. | Appel vers l’avant · Anticiper la retombée | Louche du cou-de-pied · anneaux #C79DFF | cloche | Vitesse calculée | 300 passes |
| Affoué · **Six mètres** | Dans ta surface, dégagement avec rebond long. Plus haut, enroulé inversé. Profil rebond de dégagement. | Depuis sa propre surface · Reculer au second rebond | Pied qui traverse · poussière #D99B50 | double rebond | 23,6 m/s · -42 m/s² de courbe | 273 passes |

### Les Sans-Frein de Yopougon · Yopougon

| Joueur et geste | Effet et profil | Situation et contre | Préparation et marque | Son | Réglages | Réussites |
| --- | --- | --- | --- | --- | --- | --- |
| Kouassi · **Tunnel** | Petit pont vers un partenaire à travers un défenseur proche. Profil tunnel au sol. | Défenseur de face à moins de 3 m · Se décaler de profil | Cheville fermée · crevette #FF846B | claque humide | 16,2 m/s | 295 passes |
| Mariam · **Ricochet** | Rebond devant le gardien, puis le ballon accélère. Profil accélération au premier rebond. | Tir rasant · Avancer avant le rebond | Talons levés · gerbe #51D7FF | plouf sourd | 19,5 m/s · dispersion ×1 | 190 buts |
| Hervé · **Sortie de la Lagune** | Sortie de quatre mètres pour se coucher sur le ballon. Profil jaillissement sur 4 m. | Porteur dans la surface · Piquer au-dessus | Plongeon avant · vague #38588C | vague profonde | 8 m/s · 0,56 s | 152 arrêts |
| Lassina · **Double crochet** | Double crochet qui emporte un tacleur lancé. Profil deux temps latéraux. | Face à un tacleur · Temporiser | Épaules à contretemps · griffures #DC8853 | crissement | 5,75 m/s · 0,72 s | 251 duels |

### Les Caïmans de Yamoussoukro · Yamoussoukro

| Joueur et geste | Effet et profil | Situation et contre | Préparation et marque | Son | Réglages | Réussites |
| --- | --- | --- | --- | --- | --- | --- |
| Kouamé · **Brume** | Frappe flottante qui vacille deux fois en vol. Profil sans rotation. | Axe ouvert · Se rapprocher du tireur | Cou-de-pied raide · brume #88C7B4 | vent vif | 16,1 m/s · 0,4 m de courbe · dispersion ×1 | 194 buts |
| Akissi · **Noix de coco** | Petit lob par-dessus le premier défenseur. Profil piqué court. | Partenaire à 6–10 m · Suivre le receveur | Pointe sous le ballon · pomme #995635 | toc de bois | Vitesse calculée | 296 passes |
| Yacouba · **Grande envergure** | Bras déployés, portée augmentée de 25 % pendant 1,5 s. Profil déploiement des bras. | Avant une frappe haute · Tirer au ras du sol | Deux bras en croix · pin #26734A | bruissement | Sur place · 1,5 s | 162 arrêts |
| Narcisse · **Racine** | Glissade de côté, portée augmentée de 40 %. Un adversaire de dos protège son ballon. Profil allonge latérale. | Sans ballon, à hauteur du porteur · Protéger de dos | Jambe tendue de côté · racines #BE532F | craquement | 6,8 m/s · 0,72 s | — |

### Les Cocotiers de Bassam · Grand-Bassam

| Joueur et geste | Effet et profil | Situation et contre | Préparation et marque | Son | Réglages | Réussites |
| --- | --- | --- | --- | --- | --- | --- |
| Désiré · **Cascade de Man** | Monte au-dessus de la barre et plonge dans les cinq derniers mètres. Profil plongée tardive. | Frappe à distance · Couper avant la montée | Fouetté vertical · cascade #D9F9FF | chute d’eau | 22 m/s · dispersion ×1 | 224 buts |
| Nadège · **Pagaie** | Longue transversale arquée vers l’aile opposée. Profil large arc transversal. | Partenaire côté opposé · Couvrir l’aile | Balayage horizontal · sillage courbe #00EBCC | coup de pagaie | 19 m/s · 1,6 m de courbe | 289 passes |
| Aristide · **Filet de pêcheur** | Bloque sans relâcher chaque tir à sa portée pendant 3 s. Profil capture immédiate. | Avant la frappe · Viser hors de portée | Poignets serrés · maille #E9B520 | corde pincée | Sur place · 3 s | 141 arrêts |
| Ibrahim · **Marée** | Trois vagues d’accélération successives. Profil trois poussées. | Couloir libre · Intervenir entre les vagues | Trois foulées explosives · houle #009E92 | ressac | 7,8 m/s · 1,05 s | 262 duels |

### Les Filous du Métro · Paris

| Joueur et geste | Effet et profil | Situation et contre | Préparation et marque | Son | Réglages | Réussites |
| --- | --- | --- | --- | --- | --- | --- |
| Issa · **Lucarne** | Tir lent et précis vers la lucarne la plus éloignée. Profil hausse ajustée. | Gardien décalé · Se replacer avant le tir | Finition appuyée · carré #FFFAE8 | déclic | 11,3 m/s · dispersion ×1 | 200 buts |
| Cléo · **Ligne 6** | Passe très haute freinée à la retombée. Profil rétro à la chute. | Appel derrière la ligne · Aller au point de chute | Intérieur sous la semelle · rails #8CC345 | carillon | Vitesse calculée | 291 passes |
| Ziad · **Main ferme** | Dégage du poing un tir aérien à portée. Profil renvoi du poing. | Ballon aérien · Jouer à terre | Poing avant levé · étoile #ED3D57 | pouf | 21 m/s · 2 s | 141 arrêts |
| Sacha · **Roulette** | Tour complet autour du ballon pour contourner le défenseur. Profil pivot circulaire. | Duel de face · Fermer la sortie de tour | Pivot dos au défenseur · cercle #CDD9E5 | frottement | 5,6 m/s · 0,72 s | 241 duels |

### Os Lisos do Morro · Rio

| Joueur et geste | Effet et profil | Situation et contre | Préparation et marque | Son | Réglages | Réussites |
| --- | --- | --- | --- | --- | --- | --- |
| Zeca · **Bico** | Pointu bas et rapide préparé en 0,25 s. Profil charge express. | Défenseur en retard · Presser d’entrée | Pointe brève · étincelle #D7FC42 | tac | 26,7 m/s · dispersion ×2,75 · charge 0,25 s | 238 buts |
| Bia · **Tabelinha** | Le partenaire remet aussitôt le ballon dans ta course. Profil remise en une touche. | Ligne de retour ouverte · Intercepter la remise | Passe puis appel · flèches croisées #FFE747 | deux touches | 15,4 m/s | 294 passes |
| Cauê · **Ímã** | Attire les tirs proches vers ses gants pendant 3 s. Profil attraction latérale. | Avant une frappe dans l’axe · Frapper fort au second poteau | Mains ouvertes · halo vert #4FEE7A | batucada | Attraction bornée à 13 m/s² · 3 s | 158 arrêts |
| Nilton · **Elástico** | Extérieur puis intérieur du même pied. Profil inversion d’un pied. | Un adversaire sur l’appui · Attendre le retour intérieur | Extérieur-intérieur · élastique #33D951 | ressort | 5,8 m/s · 0,72 s | 235 duels |

### Los Pillos de Fiorito · Buenos Aires

| Joueur et geste | Effet et profil | Situation et contre | Préparation et marque | Son | Réglages | Réussites |
| --- | --- | --- | --- | --- | --- | --- |
| Tano · **Rabona** | Jambe croisée derrière l’appui, frappe à contre-pied. Profil frappe croisée. | Angle oblique · Fermer le côté opposé | Jambe derrière l’appui · croix #89DCFF | claque croisée | 17,6 m/s · 1,8 m de courbe · dispersion ×1 | 183 buts |
| Luz · **Chilena** | Retourné sur un ballon au-dessus de 1,2 m près du but. Profil volée descendante. | Centre haut à moins de 10 m du but · Couper le centre | Retourné aérien · soleil #9DEEFF | vent rapide | 24 m/s · dispersion ×2,85 | 227 buts |
| Mati · **Salida** | Dans sa surface, évite le premier attaquant au pressing. Profil feinte de sortie. | Pression sur le gardien · Envoyer un second presseur | Feinte du buste · halo ciel #86C1FF | olé | 5,5 m/s · 0,72 s | — |
| Dante · **Gambeta** | Zigzag qui évite le premier tacle. Profil alternance rapide. | Porteur pressé · Défendre à deux | Petits appuis de nandou · empreintes #DCB184 | pas rapides | 6,1 m/s · 0,72 s | 266 duels |

### I Lampi del Vicolo · Naples

| Joueur et geste | Effet et profil | Situation et contre | Préparation et marque | Son | Réglages | Réussites |
| --- | --- | --- | --- | --- | --- | --- |
| Ciro · **Tiraggiro** | Arc qui se referme de l’extérieur vers le second poteau. Profil courbe tardive. | Frappe depuis l’aile · Presser côté intérieur | Ouverture puis fermeture · spirale #188CEE | sifflement tournant | 21,6 m/s · 2,65 m de courbe · dispersion ×2 | 239 buts |
| Rosa · **Cucchiaio** | Piqué doux au-dessus du gardien avancé. Profil cloche courte. | Gardien sorti · Rester sur la ligne | Cou-de-pied en cuillère · cuillère #BDC5E5 | plop | 9,3 m/s · dispersion ×1 | 205 buts |
| Nino · **Rinvio a giro** | Relance enroulée vers l’ailier le plus large. Profil arc de sortie. | Relance du gardien · Revenir sur l’aile libre | Lancer en arc de cercle · arc citron #F3F774 | souffle aigu | 23 m/s · 2,4 m de courbe | 296 passes |
| Elio · **Vicolo** | Passe à l’opposé du regard qui trompe le marquage. Profil passe masquée. | Deux options de passe · Lire le corps du receveur | Regard dans le dos · linge #EFD7A9 | claquement de linge | 14,5 m/s | 297 passes |

### The Alley Foxes · Londres

| Joueur et geste | Effet et profil | Situation et contre | Préparation et marque | Son | Réglages | Réussites |
| --- | --- | --- | --- | --- | --- | --- |
| Darcy · **Demi-volée** | Frappe explosive juste après le premier rebond. Profil reprise au rebond. | Ballon qui rebondit · Contester la retombée | Jambe lancée en avant · flash #F3FAFD | craquement bref | 33 m/s · dispersion ×3,08 | 232 buts |
| Reni · **Off the wall** | Passe déviée par une bordure vers le partenaire. Profil ricochet latéral. | Le long de la touche · Fermer le point de renvoi | Intérieur vers la ligne · grille #FF9634 | grillage | 26 m/s | 256 passes |
| Finn · **Bowling** | Lancer par-dessus l’épaule jusqu’au milieu du terrain. Profil grand lancer aérien. | Relance en profondeur · Contester au milieu | Lancer de l’épaule · arc rouge #F53638 | souffle de lancer | Vitesse calculée | 294 passes |
| Jem · **Panna** | Petit pont suivi d’une reprise de l’autre côté. Profil poussée puis reprise. | Défenseur de face · Resserrer les appuis | Pied piqué entre les jambes · graffiti #E7A35A | clameur | 6,5 m/s · 0,72 s | 279 duels |

### Yoru no Neko · Tokyo

| Joueur et geste | Effet et profil | Situation et contre | Préparation et marque | Son | Réglages | Réussites |
| --- | --- | --- | --- | --- | --- | --- |
| Sōta · **Trivela** | Extérieur du pied à courbure inversée. Profil effet extérieur inversé. | Face au pied faible · Protéger le poteau opposé | Extérieur en travers · S néon #BE70FF | synthétiseur | 23,1 m/s · -2,1 m de courbe · dispersion ×2,98 | 207 buts |
| Mio · **Ura** | Talonnade aveugle vers le joueur en retrait. Profil départ à reculons. | Partenaire derrière · Surveiller la seconde ligne | Dos au partenaire · éclat arrière #FFFCED | clic de talon | 13,2 m/s | 297 passes |
| Haru · **Œil** | Attend 0,12 s de plus pour lire le prochain tir. Profil lecture retardée. | Guetter une frappe courbée · Viser tôt et fort | Regard par-dessus le poing · iris #EA2238 | battement | Sur place · 12 s | 103 arrêts |
| Rui · **Ashiura** | Retrait de la semelle et demi-tour. Profil freinage puis pivot. | Pression frontale · Fermer le retour | Semelle en retrait · semelle #2AE8F7 | semelle frottée | 5,4 m/s · 0,72 s | 287 duels |

## Effets

Chaque spéciale se joue en quatre temps, dessinés en 3D par [le système d’effets](../src/vfx/familles/speciales.ts), avec la profondeur : un joueur placé devant un effet le cache.

| Temps | Ce qu’on voit | Déclencheur |
| --- | --- | --- |
| Préparation | Un anneau épais aux pieds du joueur, sa marque au sol derrière ses talons et des traits qui convergent. Le tout grandit avec la charge, à huit poses par seconde. À pleine charge, l’anneau claque une fois. La Lucarne pose aussi sa marque sur la lucarne visée. | La charge du joueur, de l’ordinateur ou de l’invité du Wi-Fi (`chargeAt`) |
| Départ | Étoile et anneau de choc à plat sous le ballon, la marque qui claque au sol, un éclair bref, des traits de recul. L’étoile tient six images. Resserrement moyen du champ et arrêt sur image de trois images. | Événement `boost` |
| Vol | Le sillage de la signature : un ruban à motif, un semis rythmé au mètre et la marque du joueur laissée tous les 1,7 m. Pour un dribble ou la glissade, le ruban suit le joueur au ras du sol et sa marque reste posée derrière ses talons pendant tout le geste. | `boosted` et `boostPlayer` |
| Arrivée | Dans le filet, la marque dressée derrière la ligne, sans secousse : le but a la sienne. Sur le gardien, le montant ou un contre, une étoile au sol et des éclats autour du ballon, avec une secousse moyenne. À la réception d’une passe, un anneau aux pieds du receveur. | Fin de `boosted`, avec `goal`, `save`, `post` ou `tackle` |

Le ballon reste visible : la tête du ruban se tient à 0,46 m derrière son centre, les semis partent plus loin encore, et tout ce qui est grand est posé à plat au sol, sous lui. Une spéciale ne dépasse pas 2,5 m ni quatorze formes par temps, hors semis.

Chaque signature garde sa couleur, son nom et sa marque du [catalogue](../src/specials/catalog.ts). Une couleur sombre est seulement tirée vers la crème des rehauts, pour rester lisible de nuit. Les 44 marques de [mark.ts](../src/specials/mark.ts) sont peintes une fois dans l’atlas des effets. La [table](../src/vfx/familles/speciales-table.ts) donne à chaque spéciale de champ un couple ruban et semis qui n’appartient qu’à elle. Trois canaux la font reconnaître sans la couleur : le motif et la silhouette du ruban, la marque, et le rythme du semis, compté en mètres pour se lire sur une image fixe.

### Tirs

| Joueur et geste | Ruban | Silhouette | Semis | Rythme | Marque |
| --- | --- | --- | --- | --- | --- |
| Kouadio · **Tonnerre** | éclair brisé | 0,62 × 2,4 m, droit | éclairs | deux éclairs de côté tous les 0,9 m | éclair `thunder` |
| Aïssata · **Banane** | ruban vrillé | 0,5 × 2,5 m, sinueux | croissants | un croissant tous les 0,8 m | ruban `bend` |
| Konan · **Canon** | bande pleine | 0,7 × 2,2 m, droit | ondes de choc | une onde en travers tous les 1,5 m | ondes `drive` |
| Amenan · **Feuille morte** | tige à pétales | 0,6 × 2,2 m, sinueux | pétales | un pétale qui tombe tous les 0,55 m | pétales `dip` |
| Mariam · **Ricochet** | pointillés | 0,52 × 2 m, droit | gouttes | une goutte tous les 0,7 m, gerbe à chaque rebond | gerbe `skip` |
| Kouamé · **Brume** | nuage festonné | 0,62 × 2,3 m, sinueux | bouffées | une bouffée lente tous les 0,75 m | brume `float` |
| Désiré · **Cascade de Man** | chapelet de gouttes | 0,6 × 2,3 m, droit | traits de pluie | trois traits verticaux tous les 0,4 m | cascade `fall` |
| Issa · **Lucarne** | cadres carrés | 0,46 × 2 m, droit | viseurs | un viseur debout tous les 1,2 m | carré `top` |
| Zeca · **Bico** | tiret-point | 0,44 × 1,5 m, droit | étincelles | une étincelle tous les 0,5 m, sillage court | étincelle `toe` |
| Tano · **Rabona** | croix enchaînées | 0,46 × 2,2 m, droit | croix croisées | deux croix qui se croisent tous les 0,9 m | croix `cross` |
| Luz · **Chilena** | rayons couchés | 0,6 × 2 m, droit | étoiles | une étoile qui tourne tous les 0,7 m | soleil `bike` |
| Ciro · **Tiraggiro** | torsade | 0,62 × 2,4 m, en vrille | perles | une perle en hélice tous les 0,3 m | spirale `spiral` |
| Rosa · **Cucchiaio** | filet fin | 0,7 × 2,4 m, droit | croix au sol | une croix au sol tous les 0,9 m | cuillère `spoon` |
| Darcy · **Demi-volée** | chevrons | 0,66 × 1,7 m, droit | traits de vitesse | deux traits tous les 0,6 m, sillage court et large | flash `half` |
| Sōta · **Trivela** | vague en S | 0,46 × 2,4 m, sinueux | losanges | un losange tous les 0,6 m | S néon `outside` |

### Passes

| Joueur et geste | Ruban | Silhouette | Semis | Rythme | Marque |
| --- | --- | --- | --- | --- | --- |
| Ange · **Relance fusée** | filet fin | 0,72 × 2,5 m, droit | poussière | une bouffée au ras du sol tous les 0,7 m | sillage `skid` |
| Affoué · **Six mètres** | zigzag | 0,58 × 2,2 m, droit | grains | deux grains qui rebondissent tous les 0,6 m | poussière `clear` |
| Kouassi · **Tunnel** | tiret-point | 0,46 × 1,8 m, droit | chevrons au sol | un chevron au sol tous les 0,6 m | crevette `thread` |
| Akissi · **Noix de coco** | écailles | 0,5 × 2 m, droit | aiguilles | une aiguille qui tombe tous les 0,6 m | pomme `chip` |
| Nadège · **Pagaie** | vague en S | 0,56 × 2,5 m, sinueux | coups de pagaie | une onde au sol tous les 1,3 m, un côté puis l’autre | sillage courbe `switch` |
| Cléo · **Ligne 6** | rails | 0,66 × 2,4 m, droit | stations | un point fixe tous les mètres | rails `stop` |
| Bia · **Tabelinha** | chevrons | 0,46 × 2 m, droit | flèches de retour | une flèche vers l’arrière tous les 0,8 m | flèches croisées `wall` |
| Elio · **Vicolo** | corde à linge | 0,5 × 2,2 m, à peine ondulé | bouts de linge | un carré de linge tous les 0,6 m | linge `blind` |
| Reni · **Off the wall** | grillage | 0,5 × 2,2 m, droit | losanges | un losange tous les 0,9 m, éclat au ricochet | grille `rail` |
| Mio · **Ura** | bande pleine | 0,4 × 1,3 m, droit | éclats arrière | un éclat vers l’arrière tous les 0,6 m, sillage court | éclat arrière `heel` |

### Dribbles et défense

| Joueur et geste | Ruban | Silhouette | Semis | Rythme | Marque |
| --- | --- | --- | --- | --- | --- |
| Lassina · **Double crochet** | griffures | 0,72 × 1,8 m, droit | coups de griffe | une griffe au sol tous les 0,45 m | griffures `cut` |
| Narcisse · **Racine** | racines | 0,75 × 2,2 m, droit | mottes | deux mottes tous les 0,3 m | racines `slide` |
| Ibrahim · **Marée** | vague en S | 0,66 × 2,2 m, sinueux | embruns | un embrun tous les 0,4 m | houle `waves` |
| Sacha · **Roulette** | bande pleine | 0,44 × 2,4 m, droit | cercles | ruban en cercle, un rond tous les 0,5 m | cercle `turn` |
| Nilton · **Elástico** | zigzag | 0,62 × 1,8 m, droit | spires | une spire au sol tous les 0,5 m | élastique `flip` |
| Dante · **Gambeta** | pointillés | 0,5 × 1,8 m, droit | empreintes | une empreinte tous les 0,34 m, gauche puis droite | empreintes `zig` |
| Jem · **Panna** | chevrons | 0,5 × 1,6 m, droit | gouttes de peinture | trois points de peinture tous les 0,4 m | graffiti `nutmeg` |
| Rui · **Ashiura** | rails | 0,56 × 1,6 m, droit | poussière | une bouffée tous les 0,4 m | semelle `sole` |

### Gardiens

| Gardien et geste | Forme | Où | Rythme | Marque |
| --- | --- | --- | --- | --- |
| Éloi · **Flèche** | balises en chevron | au sol, sous le ballon | une balise au sol tous les 1,1 m | chevrons `lead` |
| Mamadou · **Cloche** | balises en anneau | au sol, sous le ballon | un anneau au sol tous les 2,2 m, plus grand quand le ballon est haut | anneaux `bell` |
| Hervé · **Sortie de la Lagune** | fronts de vague | au sol, devant lui | un front de vague tous les 0,5 m de sortie | vague `rush` |
| Yacouba · **Grande envergure** | deux ailes | debout, de part et d’autre des épaules | deux ailes ouvertes, tenues 1,5 s | pin `reach` |
| Aristide · **Filet de pêcheur** | nappe de mailles | debout, derrière lui | une nappe tendue, tenue 3 s | maille `grip` |
| Ziad · **Main ferme** | pan de mur | debout, derrière lui | un mur de briques, tenu 2 s | étoile `punch` |
| Cauê · **Ímã** | aimants | au sol, devant la cage | deux aimants qui reviennent aux gants, cinq temps | halo vert `magnet` |
| Mati · **Salida** | ronds de leurre | au sol, à sa place de départ | la marque reste sur place, un rond tous les 0,5 m de feinte | halo ciel `fake` |
| Nino · **Rinvio a giro** | balises en arc | au sol, sous le ballon | un arc au sol tous les 1,4 m, tourné vers la courbe | arc citron `arc` |
| Finn · **Bowling** | balises en point | au sol, sous le ballon | un point au sol tous les 0,9 m | arc écarlate `bowl` |
| Haru · **Œil** | œil | au-dessus de la tête | un œil dont la pupille suit le ballon | iris `read` |

Les onze gardiens forment une famille à part, dans [speciales-gardien.ts](../src/vfx/familles/speciales-gardien.ts). Elle est défensive : rien n’y ressemble à une frappe. Ni ruban, ni étoile de départ, ni éclair, ni arrêt sur image. La préparation trace une ligne de garde au sol devant la cage et deux anneaux à hauteur de mains. Une parade dure son temps de jeu sur une horloge partie du départ. Les quatre relances ne laissent pas de sillage en l’air mais des balises au sol, sous la trajectoire.

En Wi-Fi, tout se déduit de ce que l’invité reçoit : les événements, `boosted`, `boostPlayer`, les positions, la recharge d’équipe et la charge transmise sur un octet. Aucune forme ne dépend de la phase fine d’un geste. Chez l’invité l’événement précède l’état d’un dixième de seconde : le départ attend que la recharge de l’équipe, repartie de douze secondes, confirme l’état. Le hasard des effets est semé par le rang du départ et du lot, identique sur les deux écrans.

Un cas reste sans effet de départ, faute d’événement dans la simulation : une parade ou une glissade armée pendant le vol d’une autre spéciale. Sa préparation, elle, se voit.

Le code d’un vol de spéciale ne tourne qu’une seconde toutes les douze : laissé tel quel, V8 l’exécute en interprété et y alloue chaque nombre flottant, 0,8 à 4 Ko par image. La famille recopie donc à chaque image, en nombres, ce qu’elle lit du match ([speciales-etat.ts](../src/vfx/familles/speciales-etat.ts)), et joue une fois au chargement les quatre temps des 44 spéciales sur un état factice et une réserve privée (`echauffer`, 4 passes). Mesuré sur un match de deux minutes, famille seule : 99,86 % d’images sans allocation et 49 Ko au total, contre 98,41 % et 236 Ko avant.

## Simulation et présentation

- [Match](../src/match.ts) décide des contacts, des actions, de la recharge et de la dispersion sur la graine du match. [Flight](../src/specials/flight.ts) calcule les vols et les rebonds au pas de 1/120 s. L’effet latéral est approché par une courbe dont les différences successives corrigent la vitesse. Brume produit deux oscillations par vol. La plongée de Désiré retire 1,5 m sur les derniers mètres. Le rebond de Ricochet augmente la vitesse horizontale de 23 %. Ces profils servent le jeu d’arcade et ne simulent pas tous les effets aérodynamiques d’un ballon réel.
- [Play](../src/specials/play.ts) pilote la conduite et les décalages au pied. Une perte de balle arrête la conduite spéciale. Les dérobades consomment leur première esquive. Le tacle de Narcisse garde le contrôle des fautes.
- [Gesture](../src/specials/gesture.ts) module le squelette par profil pendant la préparation et le geste. Le retourné est une pose animée sur le squelette existant. Il reste à affiner avec une prise de mouvement complète. [Mark](../src/specials/mark.ts) porte les 44 tracés des marques. Leur dessin, le sillage et le resserrement du champ de 2,3 % appartiennent au système d’effets, décrit dans la section [Effets](#effets). [Rays](../src/specials/rays.ts) ne garde que la condition de vol et le compteur du lien de mesure. « Réduire les effets » coupe le resserrement, l’arrêt sur image et la secousse. Les particules et le sillage restent.
- [Sound](../src/specials/sound.ts) prépare une montée synthétique par profil dès 18 % de charge, via le bus d’effets existant. La spéciale réussie peut déclencher une réaction des [tribunes](sons.md). Les joueurs ne prononcent aucune réplique.
- L’ordinateur prépare les nouvelles frappes et actions offensives au moment choisi. Les réflexes défensifs et les anciennes actions de l’ordinateur gardent leur chronologie et peuvent donner moins de préavis. Les deux postes de l’hôte utilisent leur propre charge. [Visual](../src/specials/visual.ts) estime le geste actif sur l’invité à partir de la recharge transmise au vingtième de seconde. Un octet déjà réservé envoie aussi le joueur qui arme et la progression de sa charge. En coopération, la préparation de l’IA est prioritaire si les deux commencent ensemble.

## Protocole et résultats

Lancer `node --experimental-strip-types --test tests/specials.test.mjs` avec Node 22. Les [tests](../tests/specials.test.mjs) contrôlent le catalogue, les commandes, les trajectoires et la galerie.

| Contrôle | Résultat |
| --- | --- |
| 17 · Couverture | 44 profils pour 44 personnes, vérifiés dans les deux camps |
| 18 · Unicité | 946 paires vérifiées sur les six axes, trois différences au minimum dont une de jeu |
| 19 · Distance de vol | 105 paires de tirs. Minimum de 0,581 m entre Tonnerre et Chilena |
| 20 · Tirs | 15 profils. Moyenne de 71,13 % de buts, écart maximal de 11,13 points |
| 20 · Passes | 14 profils. Moyenne de 95,60 % de réceptions, écart maximal de 10,26 points |
| 20 · Dribbles | 7 profils. Moyenne de 86,71 % de ballons conservés, écart maximal de 8,95 points |
| 20 · Parades | 6 profils de défense du but. 141 arrêts sur 300 sans geste. Avec geste, de 103 à 162 arrêts, écart maximal de 12,67 points |
| 21 · Régression | 6 trajectoires, écart maximal inférieur à 0,000001 m sur les 600 premières millisecondes |
| 22 · Séance | Aucun départ de spéciale malgré les commandes forcées des deux camps pour les 44 profils |

Pour les distances, le joueur démarre à 11,1 m du centre dans l’axe et vise à −0,8 au stick. Le point de départ au sol est commun. La hauteur initiale suit les conditions propres à chaque reprise. Les positions en trois dimensions sont comparées toutes les 50 ms pendant le temps de vol commun avant interception ou impact.

Chaque série d’équilibrage comporte 300 essais reproductibles. Les tirs partent de trois positions, (14, 0), (13, −2,5) et (13, 2,5), avec des visées réparties sur la largeur du but et un gardien normal. Les passes sont lancées directement pour isoler le trajet, avec un défenseur stationnaire décalé autour du destinataire, à trois hauteurs de départ. La talonnade place le partenaire derrière le passeur. Le une-deux doit revenir au lanceur. Les dribbles durent environ 0,69 s face à un opposant dont la profondeur, le côté et le moment du tacle varient.

Les six gestes de parade affrontent exactement les mêmes tirs avec et sans activation. Les relances sont mesurées parmi les passes. La feinte de sortie et la glissade ont un contrôle de commande et de déplacement ou de portée distinct. Ces bancs vérifient des actions isolées. Ils ne prédisent pas le taux de réussite en partie complète.

Les six [traces historiques](../tests/fixtures/specials-060.json) ont été capturées sur la révision `8617ee8` avant modification, en galerie, toutes les 50 ms. Les effets des spéciales ont leurs propres [tests](../tests/vfx-speciales.test.mjs) : table complète, couples ruban et semis distincts, gardiens sans ruban, plafonds, identité entre hôte et invité, ballon dégagé. Ils ne constituent pas une mesure de fréquence sur téléphone.
