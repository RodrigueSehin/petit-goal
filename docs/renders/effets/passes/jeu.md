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
