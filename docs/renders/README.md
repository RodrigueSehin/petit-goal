# Banc de comparaison du moteur

## Captures de la 0.8

Point de départ `f9f7603` avant le changement de tenues. Le dossier `avant` contient le rendu du code de ce commit, extrait avec `git archive`. La seule instrumentation de Vite active la lecture du canevas WebGL et expose les caméras de la scène au pilote local. Elle ne s'exécute pas à la construction du jeu.

Installer les dépendances et Chromium avec `npm ci` puis `npx playwright-core install chromium` ou définir `CHROME_PATH`. Installer également FFmpeg avec l’encodeur VP9. Lancer `npm run renders` puis `npm run planches`. Pour la référence, extraire le commit dans un répertoire séparé relié aux dépendances courantes, puis utiliser `npm run renders -- --root ../reference --tag avant --lot tenues,pieds,tacles,visages,chargement,deux-joueurs,public,stades`. Pour une prise isolée, utiliser par exemple `--lot tenues,pieds` ou `--lot stades --villes biyem,kribi`. Le paramètre `--suite` permet de ne pas recalculer les fichiers déjà présents.

## État initial

Le GLB animé pèse 1 829 320 octets. Le jeu de départ ne porte aucun dossard chiffré, soit 0 pixel pour le numéro. Il n’a ni doublure de patron ni ressort de tissu mesurable. La scène expose 12 emplacements nommés pour les prises de vues du public. Le salon précédent demande une opération réseau au joueur.

Les 272 images sont des sorties PlayCanvas et des captures de l’interface dans Chromium. Les deux formats sont 1 920 × 1 080 et 390 × 844 pixels. Les angles fixes incluent la face, le dos, le profil, le trois-quarts, le buste et les pieds, puis la vue de jeu normale. Les gestes posés servent à inspecter les contacts. Ils ne constituent pas une mesure d'un match continu. La graine de simulation vaut 73. Les huit emplacements d'effectif et quatre clubs sont représentés. La prise de vue commune utilise l’éclairage par défaut. L’ordre des vues détermine l’horloge du décor.

Les images de contrôle restent dans la documentation. Garder les sources hors de `public/`.

## Comparaison avec la version 0.8

- [Tenue de dos](tenues/planches/dos.webp), [frappe](tenues/planches/frappe.webp), [tacle](tacles/planches/tacle.webp), [portrait](visages/planches/visage-0.webp) et [écran de chargement](chargement/planches/chargement.webp). Chaque dossier contient les sources et une planche par cadrage commun. La référence supplémentaire sert au contrôle des volumes et du rendu.
- [Biyem-Assi](stades/biyem/planches/match.webp), [Douala](stades/douala/planches/match.webp) et [Londres](stades/london/planches/match.webp) illustrent la comparaison des [dix terrains](stades). La troisième vue reprend Biyem-Assi dans la même caméra.
- [Course](tenues/apres/tenues.webm), [regard](visages/apres/visages.webm), [réaction](public/biyem/apres/public.webm), [remise](ramasseurs/biyem/apres/ramasseurs.webm) et [chargement](chargement/apres/chargement.webm). Les dix villes ont chacune un film du public et un film de remise.
- Pour refaire les séquences, utiliser `npm run renders -- --lot mouvements,ramasseurs,supporters,film-charge`. Les films du moteur enregistrent 60 poses sur cinq secondes. Le film de la fresque échantillonne 120 images de la progression simulée. Aucun de ces encodages ne mesure le débit du jeu.
- `npm run silhouettes` reproduit les [mesures en pixels](../mesures-pixels.md). `npm run bench-cloth` mesure la [charge CPU](../bench-cloth.md). Les avis indépendants et les réserves sont dans le [journal de relecture](../relecture.md).

## Comparaison 0.8.0 → 0.9.0

La référence jouable est `3a6cb64`. Le commit `e803a1c` y ajoute le studio et les premières captures. La [relecture](../relecture.md) consigne les réserves.

- Les [buts](buts) des dix villes ont chacun quatre angles à 1 280 × 720. Chaque rue a un film de 30 secondes dans [passants](passants). Voir aussi le [plan de chaque stade](../stades/).
- Les [dix penalties](penalty), les [dix sélections défensives](changement), les [dix sorties proches et dix lointaines](ramassage) et les [buts marqués](celebrations) sont en 640 × 360. Les séries de buts marqués contiennent trois célébrations avant et cinq après.
- [Commandes](commandes), [pause](pause) et [partage](partage) comparent les interfaces. Dans la pause, les fichiers « suite » montrent la fin du panneau défilant et les fichiers « joueurs » l’onglet portrait.
- Les nouvelles séries montrent les [cinq gestes](gestes/apres), la [vue de dessus](camera/apres), les [combos](combos/apres), les [spéciales de gardien](combos/apres/gardiens) et les [leçons](combos/apres/lecons).

Pour reproduire les séries après installation des outils indiqués en tête de page, lancer les commandes suivantes sur le code 0.9. Le studio utilise des positions et des entrées imposées. Les films sont muets et leur cadence est indépendante du débit du jeu.

```sh
npm run reportage -- apres buts,penalty,visee,sorties,defense,buts-marques,camera,pause,menu,mobile
npm run reportage -- apres rue,gestes,appuis,desserte
npm run portable
node scripts/controle-portable.mjs
PG_FRAMES=600 node scripts/rythme.mjs
```

Pour les prises antérieures, utiliser le studio de la révision `e803a1c` dans une copie séparée avec le paramètre `avant`. Ne pas remplacer les preuves de référence par des prises du moteur actuel.

## Personnages (prompt 6)

`npm run personnages` (`scripts/personnages.mjs`) produit les prises qui servent à juger les personnages. La référence est le commit `2075ba7`, avant tout changement du corps. Les séries sont dans `personnages/planches/<tag>/` et `personnages/films/<tag>/`.

- **Planches** : 178 images WebP, en 1 920 × 1 080 et 390 × 844 (suffixe `-mobile`). Cinq personnages des Mboms et des Têtus (`j0`, `j1`, `j4`, `j6` et le gardien `g2`, maillot à manches longues) : face, dos, profil, trois quarts, puis gros plans des épaules de face et de dos, du col, des manches et du visage au repos, et les épaules, le col et les manches en course (`course-…`). Les douze familles de coupes ont chacune un profil et un dos (`cheveux-<coupe>-…`), prises chez un joueur de champ quand la coupe en a un.
- **Films** : quinze films de 5 s en WebM VP9, 30 images par seconde, 960 × 540. Repos, marche, course, sprint, freinage, demi-tour, conduite, passe, frappe, tacle, touche, célébration, gardien en attente, plongeon, relance. Deux ralentis à 0,25 (`ralenti-epaules-face`, `ralenti-epaules-dos`). Le film `gardien-penalty` (ajouté au tour de corrections) montre la garde, l'appel et une parade plongée au penalty. `--leger` force le niveau de détail léger (tenues basses) et suffixe les fichiers en `-leger` : les prises ordinaires restent identiques. L'« avant » de ces prises (`gardien-penalty`, `gardien-plongeon-leger`, `gardien-penalty-leger`) est tourné avec `--root` sur un worktree de `2075ba7`.
- **Prises de relecture** (ajoutées pour trois critères que les films suivis ne permettaient pas de juger) :
  - **Appuis en caméra fixe** : `appuis-frappe`, `appuis-freinage`, `appuis-demi-tour`, `appuis-course`, `appuis-repos`, `appuis-gardien`. Caméra immobile à 40 cm du sol (45 cm pour le gardien), visée à 20 cm, à 1,6 à 2,9 m, cadrée sur les pieds et les tibias. Le point visé est l'appui décisif, lu dans le journal de `Match` (identique avant et après, la logique de jeu ne change pas) : pied d'appui de la frappe en x = 5,6, fin du freinage en x = −3,95, point de demi-tour en x = 3,05, milieu des allers-retours de course en x = −1,07, gardien en x = −20,08. Frappe, freinage et demi-tour sont les gestes des films du même nom, filmés au ralenti 0,5 (2,5 s de jeu) ; la course est un aller-retour de 1,25 s qui traverse le champ quatre fois, demi-tours hors champ ; le gardien est la garde et les pas chassés de `gardien-attente`, filmés de face.
  - **Distance de match** : `match-course` (conduite, sprint, freinage, demi-tour) et `match-actions` (conduite, passe, une-deux, frappe), en 960 × 540 et en 390 × 844 (`-mobile`). Caméra du jeu, celle que `frame` pose en vue par défaut ; niveau de détail choisi par `frame` (plus de 26 m : léger), pas forcé. Les huit joueurs sont placés en attaque placée et jouent ; les adversaires avancent à 20 % de leur vitesse (mode entraînement de `Match`) pour que le scénario ne soit pas interrompu par un tacle. Le gardien du camp opposé au ballon sort du cadre quand le jeu est dans l'autre moitié, comme en match.
  - **Cheveux en mouvement** : `cheveux-course-<coupe>` pour les douze familles, sur le joueur choisi par `setSquads` comme pour `cheveux-<coupe>-profil`. Tête et épaules, caméra de trois quarts dos (azimut −125°, 1,55 m) qui suit la tête ; départ, course, sprint, freinage à 2,5 s, demi-tour à 3,3 s (le visage passe alors de trois quarts face). Visée à 1,50 m, 1,58 m pour le chignon.
- **Remise de la coupe** (ajoutée à la fusion avec `main`) : `trophee` et `trophee-mobile` (caméra de la cérémonie, de 0,6 à 5,6 s, la dernière image est celle de la photo souvenir), `trophee-capitaine` et `trophee-capitaine-dos` (mains sur le socle, épaules et dos, de 1,4 à 6,4 s), `celebration-equipe` et `celebration-equipe-dos` (les quatre personnages, de 0,9 à 5,9 s), `trophee-photo` (la pose de la photo en mouvement réduit, durée nulle à chaque image, caméra qui tourne de 360°). Ces prises appellent `scene.ceremony` (`src/cup/ceremony.ts`), hors `Match` ; le banc attend le chargement de `public/cup/trophy.glb`. Elles n'existent pas sous le tag `avant` : la cérémonie date de `main`.
- **Effets du jeu masqués** : depuis la fusion, `src/vfx` dessine poussière, marques d'impact et éclats dans la scène. De près ils couvrent le pied d'appui et le gardien ; le banc les masque par défaut, `--effets` les garde. Effets masqués, les prises refaites après la fusion sont identiques à l'octet près à la série `apres` commitée (vérifié sur `repos`, `sprint`, `freinage`, `frappe`, `gardien-plongeon`, `appuis-frappe`, `appuis-freinage`).
- **Méthode** : une `Match` réelle avance à 120 Hz avec des entrées écrites à l'avance, graine 73, Biyem-Assi de jour, puis `frame` pose les personnages à 60 Hz. Le rendu se fait image par image, donc la vitesse de la machine ne change rien. Chaque prise part d'une page neuve : refaire un seul film avec `--seulement` donne le même fichier, à l'octet près, que la série complète.
- **Mise en scène, à connaître avant de juger** : le quartier et le public sont masqués (`--decor` les garde, le rendu logiciel est alors trois fois plus lent). Les joueurs hors du plan sont figés par le mode entraînement de `Match` et masqués. Un ballon libre qui s'éloigne est arrêté avant la ligne, sauf pour le but de la célébration. Dans les films sans ballon, il attend à huit mètres devant le joueur, masqué. Le tireur adverse des films de gardien et le partenaire de la passe et de la frappe rejouent hors champ, ballon rendu. Les planches tournent le personnage devant une caméra fixe placée du côté de la vue de jeu. Hors `match-*-mobile`, les films au format 390 × 844 n'existent pas. Les films de match ne masquent aucun joueur.

```sh
# après, avec le code courant
npm run personnages -- --tag apres
# avant, depuis le commit de référence
git worktree add ../pg-avant 2075ba7 && ln -s "$PWD/node_modules" ../pg-avant/node_modules
npm run personnages -- --root ../pg-avant --tag avant
# côte à côte étiqueté, pour chaque fichier présent sous les deux tags
npm run personnages -- --lot cote-a-cote
# planches-contact JPEG dans personnages/apercus/<tag>/ (non commitées)
npm run personnages -- --lot apercu --tag apres
npm run personnages -- --lot apercu --tag cote-a-cote
# un seul film, une seule planche, un instant précis d'un film
npm run personnages -- --tag apres --seulement gardien-plongeon
npm run personnages -- --tag apres --lot planches --seulement 'j0-col*'
npm run personnages -- --tag apres --lot apercu --seulement gardien-plongeon --fenetre 0.9,1.7
# seulement les prises de relecture (22 films par tag)
npm run personnages -- --tag apres --lot films --seulement 'appuis-*,match-*,cheveux-course-*'
```

La série côte à côte commitée est encodée avec `--lot cote-a-cote --debit 520k --qualite 66` (22,0 Mo au lieu de 34).

`--lot planches,films,ralentis,apercu,cote-a-cote` choisit les lots, `--suite` garde les fichiers présents, `--images` conserve les images d'un film, `--journal` écrit l'état de `Match` image par image, `--cam az,d,h,y` déplace la caméra d'un film, `--aide` liste le reste.

Mesures de la série `avant` en rendu logiciel sur deux cœurs : 178 planches en 212 à 275 s, quinze films en 618 s (41 s par film, 0,21 à 0,29 s par image), deux ralentis en 85 à 140 s, 29 planches-contact en 25 s. Planches 12,5 Mo, films 11,0 Mo, soit 23,6 Mo par tag. Les films sont encodés en qualité constante 32 plafonnée à 950 kbit/s : le sol texturé qui défile coûterait sinon 1,7 à 3,2 Mo par film. Un film côte à côte pèse environ 1,2 Mo.

Prises de relecture, rendu logiciel sur deux cœurs partagés : 22 films par tag en 1 242 à 1 313 s (30 à 113 s par film selon la charge de la machine), côte à côte des 22 films en 634 s. 14 Mo par tag et 14 Mo de côte à côte (`--debit 520k --qualite 66`), soit 42 Mo. `cmp` sur `repos` et `marche` refaits avec `--root` sur `2075ba7` : fichiers identiques à ceux de la série `avant` commitée.

Limites des prises de relecture : les appuis de frappe, freinage et demi-tour sont au ralenti (0,5 ou 0,35) et l'appui décisif occupe 1,5 à 2,5 s du film, le reste montre le sol vide ou le joueur à l'arrêt. `appuis-course` montre quatre traversées, les demi-tours sont hors champ. Les adversaires des films de match sont ralentis à 20 %, ce n'est pas le rythme d'un match. Le décor (quartier, public) reste masqué. Dans `cheveux-course-*`, la caméra garde son azimut : après le demi-tour on voit la coupe de trois quarts face, pas de dos ; le haut du chignon touche le bord de l'image sur quelques images.

Limites de la série `avant` : le plongeon du jeu actuel dure 0,3 s, il se lit avec `--fenetre 0.9,1.7` plutôt que sur la planche-contact entière. Le second arrêt du film de plongeon est une prise basse sur le côté, pas une extension. Dans le film de tacle, le porteur adverse avance en ligne droite sur une vitesse imposée. La célébration filmée est la glissade, une variante sur cinq. Les planches en course figent un seul instant de la foulée, après 0,7 s de course.
