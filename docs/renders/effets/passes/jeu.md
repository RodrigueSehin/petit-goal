# Famille « jeu » : passes et jugements

Combos, gestes, frappes, contacts, ballon et sol. Code : `src/vfx/familles/jeu*.ts`, tests : `tests/vfx-jeu.test.mjs`. Les images jugées sont des prises du [banc](../README.md) en 960 × 540, vue de dessus, tournées depuis une copie du dépôt qui ne contient que cette famille (les quatre autres changeaient en même temps) ; l'ancien calque des spéciales y est coupé pour ne mesurer que nos effets.

## Choix pris sans demander, et pourquoi

| Choix | Raison |
|---|---|
| L'étoile d'impact (palier 1) est **dessinée à plat sur le sol**, en deux étoiles : celle du club déborde sous la blanche | Dressée entre deux joueurs, elle était cachée par leurs corps (test de profondeur). Au sol, joueurs et ballon passent devant, les branches dépassent autour des pieds, et la couverture du ballon reste nulle. La teinte du club dit qui agit. |
| Une étoile propre à la famille (`jeu-impact`, cinq branches charnues) | L'étoile fine du vocabulaire commun (`etoile`) ne fait que 8 px à l'échelle du terrain vu de dessus : illisible. |
| Poteau, barre et arrêt gardent un éclat dressé (`eclat`) | Ils sont en hauteur, sur le montant ou aux gants : rien ne les cache, et un éclat au sol ne dirait pas « cadre ». |
| L'arrêt est un **anneau fin qui se referme** autour du ballon (rayon ≥ 0,5 m), pas une étoile sur le ballon | La Direction interdit de couvrir le ballon en jeu. L'anneau qui se resserre dit « prise ». Il se distingue du poteau (éclat blanc, onde, éclats de peinture) sans la couleur. |
| Tacle et interception séparés par l'état, pas par un nouvel événement | `tackle` couvre cinq cas. On lit : possesseur à l'image précédente, `slide` du tacleur, passe encore en vol et camp du passeur. Tacle glissé : gerbe dans le sens de la glissade. Tacle debout : étoile et gerbe. Duel ou frappe contrée : étoile et deux arcs dos à dos. Interception : anneau au sol et deux chevrons qui se referment sur la ligne de passe. Ballon ramassé : deux éclats du sol (palier 0). |
| Le retour d'un geste part **au milieu du geste** (`ticks ≥ 42 %`), seulement si `trick.won` | C'est l'instant où le joueur passe son adversaire. Un geste dans le vide ne reçoit rien : il ne « passe » personne. |
| Le lien de palier 2 n'existe que pour une une-deux demandée ou un combo commandé (`link.queued`) | Toute passe crée un `link` : dessiner le lien à chaque passe en ferait un effet de palier 0. |
| Anneau du receveur : anneau fixe de 1,05 m et second anneau qui se referme à l'approche du ballon | L'ancien arc de cercle qui se remplit ne se dessine pas avec une case d'atlas. Deux anneaux disent la même chose (le ballon arrive) et restent des formes. C'est un repère de terrain, comme l'anneau du joueur actif (1,58 m) : il n'entre pas dans la limite de 0,6 m des formes émises au palier 0. |
| La visée de touche passe en 3D, la craie d'entraînement reste en 2D | La visée est une ligne au sol entre deux joueurs : mêmes tirets en marche que le lien, cachés par les joueurs, aussi lisible qu'avant (image `touche`). La craie est une consigne d'entraînement, que la Direction (§ 8) laisse au calque d'écran ; ses équerres de lucarne sont dans le plan du but, que l'atlas encré rendrait moins bien que le trait de craie. |
| Couleurs des clubs : accent et couleur principale, ou la seconde couleur du maillot quand l'une est trop sombre | Sept accents ou principales sont presque noirs (`#242339`, `#123766`…) : invisibles de nuit. Règle dans `jeu-teintes.ts`, appliquée une fois au chargement. |
| Deux teintes par sol, une claire et une sombre autour de `soil` | Des mottes de la couleur du terrain ne se voient pas de jour ; trop sombres, pas de nuit. Avec les deux, l'une tranche toujours. |
| Un sol dur ne lève rien sous une simple course (Paris, Rio, Naples, Londres, Tokyo) | Du bitume qui fume à chaque pas serait faux et bruyant. Sprint (> 5,6 m/s) ou coup de rein seulement ; glissades et tacles partout. |
| Appuis : ceux de l'animation quand elle existe, sinon une foulée tous les 1,05 m | `prints` de `sole.ts` vit côté navigateur (PlayCanvas) et la famille doit rester pure. `calque/jeu.ts` lit et consomme les empreintes comme avant, et les dépose dans `jeu-appuis.ts` ; la famille les relit une image plus tard. Sous Node, ou sans animation, la foulée se déduit de la distance parcourue. |
| Traces de Kribi plafonnées au cinquième de la réserve, vie de 3 s (1,5 s en Économie) | L'ancien calque gardait 72 traces. En priorité d'ambiance, elles cèdent leur place à tout le reste. |
| Tirages de la famille dans `jeu-hasard.ts`, pas dans `ctx.rng` | `rng.ts` garde son état dans une variable de fermeture : chaque tirage alloue un nombre. La poussière d'un appui tombe hors de tout moment, 6 fois par seconde. Même hachage, état local, tirages rangés d'avance. |
| Les graines des moments n'incluent pas le joueur | L'invité du Wi-Fi ne reçoit pas `lastKick` : `moment.actor` vaut −1 chez lui pour `kick`, `pass`, `power`, `post`. La famille resème avec le type et le rang du moment, et retrouve le tireur par `p.kick`. |
| Combo d'équipe lu sur `m.rush`, pas sur le drapeau `TEAM` | L'invité ne reçoit pas `comboResult` : la frappe finale lui arrive avec le drapeau `SMALL`. |
| `SON.equipe` joué à 0,6 sous le motif sonore du club | La mission le demande au départ du combo ; `sound.ts` joue déjà les impulsions du club. Accent bas, pas de doublon de timbre. `SON.frappe` (0,7) ne part que pour la frappe puissante, `SON.contact` pour l'arrêt (0,5), l'interception et le duel (0,6), `SON.geste` pour un geste gagné, `SON.combo` pour un petit combo. Rien sur tacle, poteau et esquive, qui ont déjà leur bruit. |
| Sillage de la frappe puissante : 0,15 s nourri, points de 1,5 m/vitesse, nourri 0,36 m derrière le ballon | Tient « ≤ 0,15 s, ≤ 1,5 m » à toute vitesse et ne touche jamais le ballon. |
| Ruban du combo d'équipe : 3 m au plus (points de 3 m/vitesse), nourri 0,46 m derrière le ballon | Palier 4 : 3 m. Onze rubans : cinq motifs ajoutés (Éclair, Ondes, Sillage, Brume, Soleil), six communs ; Ruban et Spirale partagent `bande` mais l'un ondule à plat et l'autre s'enroule en hélice. |

## Passe 1 — poser les effets

Regardé : `frappe-puissante` (Douala, nuit), `poteau` (Tokyo, nuit), `transversale` (Londres, jour), `arret` (Rio, jour), `tacle` (Biyem, jour), `tacle-glisse` (Douala, jour), `interception` (Kribi, nuit), `une-deux` (Londres, jour), `crochet`, `triangle` (Rio, nuit), `vesuvio` (Douala, nuit), `sortie` (Kribi), `touche` (Biyem, nuit). Images fixes agrandies trois fois.

Défauts vus, corrections faites dans la passe :

- **Tout était trop petit.** Étoile de 0,7 m à quatre branches fines : 8 px. Traits et mottes invisibles. → étoile charnue, tailles portées aux plafonds des paliers (1,2 m au palier 1), mottes de 0,24 à 0,45 m.
- **Les traits de vitesse de la frappe étaient sous le tireur** (posés derrière le point de départ). → posés là où le ballon vient de passer, de part et d'autre de sa course.
- **Barre : les traits le long de la barre étaient cachés par l'éclat.** → déportés de 1,15 m de chaque côté du choc.
- **Arrêt et poteau se ressemblaient** (éclat et croissant, seule la couleur changeait). → l'arrêt devient l'anneau qui se referme.
- **Tacle : l'étoile dressée était cachée par les deux joueurs.** → étoile à plat, deux teintes.
- **Étincelles en croix invisibles** (`croix`, trop fine). → éclats de peinture (`grain`) pour le cadre.
- **Petit combo : chevrons sous le joueur.** → chevrons devant, au sol ; une-deux : vers le but adverse et non le long de la remise reçue.
- **Sortie : le repère était sous le ballon.** → tiret sur la ligne et chevron vers le terrain, à l'intérieur.
- **Mottes de la couleur du sol à Douala.** → deux teintes par sol.
- **Geste : rien à l'image.** La prise `crochet` du banc laisse le rival à plus de deux mètres : le geste n'est pas gagné. Ajout de cinq moments `*-reussi` en fin de `scripts/effets/moments.mjs`.
- **Mesure d'allocation.** La famille allouait à chaque appui (flottants passés en argument, `ctx.rng`). → dessin immédiat sans argument flottant, tirages locaux. 100 % d'images propres hors moments sur terre et sur sable, dans un processus à part.

Couverture du ballon mesurée sur ces images : 0 à 13 % (pire : `tacle-glisse` à +0,1 s, la gerbe passe sous le ballon). `triangle` montait à 90 % dans la copie d'origine : c'est l'ancienne traînée 2D des spéciales (le finisseur y joue sa spéciale), pas la famille.

Reste à voir en passe 2 : gerbe du tacle glissé, geste réussi, traces de Kribi, nuit et petit écran.

## Passe 2 — corriger ce que les images montrent

Regardé : `tacle-glisse` à Douala (jour) et à Kribi, `crochet-reussi` (Londres, nuit), `sortie` (Kribi), `touche` (Biyem, nuit), `neon` (Tokyo, nuit), `passe` (Kribi), l'image d'avant de `tacle-glisse`.

- **Des points blancs traînaient derrière le joueur qui court.** Agrandis douze fois : ce sont les rehauts des mottes. Les mottes sombres se confondaient avec la terre, il n'en restait que le point clair ; devenues claires, elles rétrécissaient jusqu'à trois pixels. → teintes plus claires que le sol, cernées d'encre ; les éclats ne rétrécissent plus qu'à 72 % et vivent 0,22 à 0,32 s : ils s'éteignent nets au lieu de finir en poussière de pixels.
- **La gerbe du tacle glissé restait sous les deux joueurs.** → elle part 0,35 m devant le ballon, plus fort et plus haut, et retombe à deux mètres : on la voit sortir dans le sens de la glissade (image `tackle+0.05` puis `+0.15`). Couverture du ballon : 0 % sur les trois images.
- **Geste réussi : le crochet se lit**, une équerre fléchée à plat près des pieds, aux couleurs du club, cachée par le joueur quand il passe devant. Trait trop fin : épaissi de 40 %, forme portée à 1,15 m.
- **Sortie** : tiret sur la ligne et chevron vers le terrain, visibles à côté du ballon.
- **Visée de touche en 3D** : tirets jaunes et pointe, lisibles de nuit, cachés par les joueurs. Aussi lisible que le trait 2D : elle quitte le calque.
- **Néon était blanc.** La règle de couleur prenait la couleur principale de Tokyo (crème). → l'accent s'il est clair et coloré, sinon la plus vive des deux couleurs du maillot : rose pour Tokyo, orange pour Londres, bleu pour Naples.
- **Plafonds.** Sous Node, le match replace ses joueurs à plus de 30 m/s après un but : la foulée déduite semait une forme par image (129 particules). → au-delà de 9 m/s, ce n'est plus une course. Traces de Kribi plafonnées. Pointe de la famille seule sur un match : 93 particules à Kribi en qualité élevée, 52 en Économie, 31 sur terre sèche.

Non corrigé, noté : en vue de dessus à 540 lignes, un éclat de 0,3 m fait sept pixels. Les mottes d'un simple appui restent un détail d'ambiance, pas un effet qu'on lit ; c'est voulu au palier 0.

## Passe 3 — minutage, hiérarchie, nuit, petit écran

Regardé, depuis le dépôt complet (les cinq familles ensemble) : `frappe-puissante` (Buenos Aires, jour), `poteau` (Dschang, nuit) et `vesuvio` (Naples, nuit) en vue trois quarts 960 × 540 et en 390 × 844 vue de dessus ; les planches et les films de `triangle`, `vesuvio`, `neon` au palier A.

- **Minutage.** Les étoiles et éclats d'impact duraient 0,12 à 0,14 s, soit huit images. La Direction en accorde six. → 0,1 s partout. Sommet atteint en deux poses (cadence dessinée de 24), puis la forme se coupe. Retombées : 0,22 à 0,34 s ; petit combo : 0,42 s ; rien des paliers 0 à 2 ne dépasse 0,6 s (test).
- **Hiérarchie mesurée** (test, image du moment) : passe 2 formes, 0,36 m, 0,27 s ; frappe puissante 9 formes, 1,20 m, 0,28 s ; petit combo 16 formes, 1,40 m, 0,42 s ; départ de combo d'équipe 23 formes, 2,40 m, 0,70 s (3 m à la frappe finale). À l'image, la frappe tient autour du pied, le petit combo autour d'un joueur, le combo d'équipe sous trois joueurs et le long du ballon. L'écart de durée entre passe et frappe est mince (0,01 s) : c'est la taille et l'étoile qui les séparent.
- **Vue trois quarts.** Étoile au sol, nuages de terre et les deux traits de la frappe se lisent mieux que de dessus ; le ballon reste dégagé (0 %). L'éclat du poteau est franc de nuit. Les anneaux du Vesuvio se couchent bien dans la perspective, les joueurs les cachent.
- **Téléphone 390 × 844.** L'étoile, les nuages et le sillage de la frappe se lisent ; l'éclat du poteau aussi. Les anneaux du combo d'équipe sont nets, la ronde du motif (petits anneaux de la Spirale) se devine. Rien ne passe sous les boutons.
- **Nuit.** Blanc cassé et teintes vives des clubs ressortent ; les repères pâles (anneau du receveur) sont plus lisibles de nuit que sur le sable de Kribi en plein jour, où seul le trait d'encre les détache.
- **Avec les autres familles.** `triangle` : le finisseur joue sa spéciale, le sillage de la famille « spéciales » prend le relais du ruban du club, le but ouvre l'éclatement de la famille « buts ». Pas de conflit de rubans (un seul des nôtres à la fois, clés 860–867 et 880–887).

Couverture du ballon sur les films du palier A (`--couverture`, une image sur trois en jeu) :

| Clip | Stade | Ballon, moyenne | Ballon, pointe | Porteur, pointe |
|---|---|---:|---:|---:|
| `triangle` | Rio, nuit | 0,6 % | 27 % | 9 % |
| `vesuvio` | Douala, nuit | < 1 % | 3 % | — |
| `neon` | Tokyo, nuit | < 1 % | 1 % | — |

Sur les images fixes des autres moments (famille seule) : 0 à 13 % au pire (`tacle-glisse` avant la correction de la gerbe, 0 % après). Cible tenue : ≤ 15 % en moyenne, ≤ 35 % en pointe.

## Ce qui reste faible ou non vérifié

- **Films du palier A.** La machine de tournage était partagée par six tournages : cinq à sept minutes par clip. Seuls les clips listés dans le tableau ci-dessus étaient finis à la remise ; les autres moments de la famille ont été jugés sur images fixes. Pour les refaire : `node scripts/filme-effets.mjs --tag apres --palier A --seul frappe-puissante,poteau,transversale,arret,tacle,tacle-glisse,interception,une-deux,crochet-reussi,sortie,coup-envoi --couverture`.
- **Fin de match** (`jeu.fin`) : jamais vue à l'image, le banc ne rendant pas ce moment ; vérifiée par test seulement (trois anneaux, une seule fois, éteints en moins de deux secondes).
- **Duel gagné, esquive, quatre gestes sur cinq, trois petits combos sur quatre, sol de Tokyo** : vérifiés par test, pas à l'image. Seuls le crochet, l'une-deux, Douala, Kribi, Biyem, Buenos Aires, Rio, Londres et Dschang ont été regardés.
- **Tacle debout** : l'étoile au sol reste en partie sous les deux joueurs ; on lit surtout sa teinte de club et la gerbe. C'est le plus discret des effets du palier 1.
- **Mottes d'un simple appui** : sept pixels en 540 lignes. Détail d'ambiance.
- **Chez l'invité**, le tacle et l'interception se séparent par le possesseur de l'image précédente : si l'événement arrive après l'instantané qui porte le nouveau possesseur, un tacle debout peut se lire comme un ballon ramassé (deux éclats au lieu de l'étoile).
