# Coupe du Monde de Maracana

La Maracana se joue à six contre six, sans gardien, sur un terrain proche de celui du handball. Depuis l’accueil, ouvre **Coupe** puis **Coupe du Monde de Maracana**. Le menu propose cinq entrées : **Jouer**, **Équipes**, **Calendrier**, **Classements** et **Règles**. En haut à droite, le trophée ouvre le **Palmarès** et l’engrenage règle le **Niveau** de l’IA.

## Le parcours

1. **Jouer** ouvre le choix de ta nation parmi les 24, avec le niveau. Le bouton **Hasard** choisit pour toi. Si une coupe est en cours, sa nation est présélectionnée et le bouton propose de la reprendre.
2. **Voir les poules** affiche le tirage : six poules de quatre, une nation de chaque chapeau. **Nouveau tirage** le relance tant que la coupe n’a pas commencé.
3. Choisis ton maillot (principal ou de rechange) et tes six titulaires parmi les neuf joueurs, puis **Lancer la coupe**.
4. Après chaque match, **Suivant** ramène au tableau de bord : classements des poules, puis tableau de la phase finale.
5. Une victoire en finale ouvre la remise du trophée dans la scène 3D du Palais du Maracana : les six joueurs de la nation arrivent en courant, le capitaine soulève le trophée, puis une **Photo souvenir** reprend l’image de la scène.

La coupe est sauvegardée après chaque match. Lancer une coupe avec une autre nation remplace la coupe en cours.

Chaque match se joue sur un terrain différent, tiré pour la coupe parmi les seize terrains du jeu, jamais deux fois de suite le même ; le tableau de bord l’annonce sous **Jouer**. La finale se joue toujours au **Palais du Maracana**, une salle couverte avec parquet bleu, zones de 6 m orange, tribunes pleines et projecteurs. Le tirage « au hasard » du match rapide ne choisit jamais cette salle, mais on peut la sélectionner à la main.

## Le format

| Phase | Matchs | Qualification |
| --- | ---: | --- |
| Poules (3 journées) | 36 | Les deux premiers de chaque poule et les quatre meilleurs troisièmes |
| Huitièmes de finale | 8 | Le 1er classé affronte le 16e, deux équipes d’une même poule ne se croisent pas |
| Quarts, demies, finale | 7 | Élimination directe, tirs au but en cas d’égalité |

Une victoire rapporte 3 points, un nul 1. Le départage se fait à la différence de buts, puis aux buts marqués, puis à la confrontation directe. Tu joues les matchs de ta nation ; les autres sont simulés d’après la force des équipes, celle de leur chapeau. Si ta nation est éliminée, la suite de la coupe est simulée jusqu’au champion.

Au tirage, chaque poule réunit une nation de chaque chapeau. Deux nations d’Amérique du Sud, d’Amérique du Nord ou d’Asie et Océanie ne tombent pas dans la même poule ; l’Europe et l’Afrique en ont au plus deux par poule.

## Les règles

| Règle | Dans le jeu |
| --- | --- |
| Terrain | 44 × 22 m, cages de 3 m sur 2 m, deux mi-temps |
| Zone des 6 m (ligne pleine) | Interdite à tous. Un défenseur qui y entre donne un penalty ; un attaquant qui s’y trouve au moment du tir fait refuser le but |
| Zone des 9 m (ligne pointillée) | Un but ne compte que si le tir part de l’intérieur de cette ligne |
| Hors-jeu, corner | Aucun. Derrière la ligne de but, remise au pied depuis la ligne des 6 m |
| Penalty | Tiré du point central vers le but vide ; le ballon doit entrer directement ou après un seul rebond |
| Contact | Interdit : un tacle est une faute, le porteur garde le ballon |

Un but refusé reste un instant au fond du filet, puis l’équipe adverse remet au pied depuis les 6 m. Le bandeau de l’arbitre en donne la raison et l’arbitre siffle longuement.

## L’arbitre et les cartons

| Carton | Quand | Conséquence |
| --- | --- | --- |
| Bleu | Contact sur le porteur | Compté dans les fautes d’équipe de la mi-temps |
| Jaune | Glissade sur le porteur | Deux jaunes valent un rouge |
| Rouge | Second jaune | Le joueur sort ; son équipe joue à cinq pendant 2 minutes de jeu, puis un remplaçant entre. Le joueur exclu manque le match suivant de la coupe |

Chaque décision s’affiche dans un bandeau et l’arbitre siffle deux coups secs. Sous le score, la ligne de l’arbitre suppléant tient le compte des fautes d’équipe, l’infériorité numérique et son décompte. L’IA ne tacle jamais à la Maracana.

## Fatigue et remplacements

Chaque joueur se fatigue en courant, davantage en sprintant, et récupère un peu en marchant. À bout de forces, il court un cinquième moins vite. Les remplaçants récupèrent sur le banc.

- **Avant le match**, touche un titulaire puis un remplaçant dans la composition du tableau de bord pour les échanger. Un joueur suspendu passe automatiquement au banc.
- **Pendant le match**, ouvre la pause puis l’onglet **Remplacements** : choisis un joueur sur le terrain puis un remplaçant. Le changement se fait sans arrêter le jeu, comme le permet la règle. Les barres montrent l’endurance de chacun.
- Sous le score, un message signale ton joueur le plus fatigué.
- L’IA change ses joueurs épuisés, loin du ballon pour ne pas couper une action.

## Les nations

Les 24 pays sont réels ; leurs joueurs sont fictifs (règle D6), désignés par un prénom courant du pays, sans nom de famille. Chaque nation a six titulaires et trois remplaçants, hommes et femmes comme les clubs du jeu. L’écran **Équipes** ouvre la fiche de chaque nation : force, composition, palmarès (titres et finales, toutes coupes confondues) et meilleurs buteurs de tes matchs.

| Chapeau | Nations |
| --- | --- |
| 1 (têtes de série) | Côte d’Ivoire, Brésil, France, Argentine, Sénégal, Maroc |
| 2 | Cameroun, Nigeria, Espagne, Allemagne, Portugal, Angleterre |
| 3 | Ghana, Égypte, Italie, Uruguay, Colombie, Mexique |
| 4 | États-Unis, Japon, Corée du Sud, Arabie saoudite, Australie, Qatar |

Les drapeaux viennent de [flag-icons](https://github.com/lipis/flag-icons) (licence MIT) ; `node scripts/flags.mjs` copie les 24 drapeaux utiles dans `public/flags/` avec la licence. Quand deux maillots se confondent, l’équipe visiteuse passe en tenue de rechange (couleurs inversées).

## Pour les développeurs

| Fichier | Rôle |
| --- | --- |
| `src/match.ts` | Règle `maracana` : 12 corps, terrain `MARACANA_PITCH`, zones, penalty central, contact, endurance, buts refusés |
| `src/layout.ts` | Taille d’équipe du match en cours (3 ou 6) |
| `src/maracanaZones.ts` | Géométrie des zones de 6 et 9 m (distance à l’ouverture de la cage) |
| `src/discipline.ts` | Cartons, fautes d’équipe et exclusions |
| `src/maracana/competition.ts` | Calendrier, simulation, classements, phase finale, suspensions |
| `src/maracana/nations.ts`, `squads.ts`, `draw.ts` | Nations, effectifs, tirage des poules, tenues de rechange |
| `src/maracana/bench.ts`, `benchPane.ts` | Banc, remplacements, ligne de l’arbitre sous le score |
| `src/maracana/menu.ts`, `pick.ts`, `groups.ts`, `victory.ts` | Menu, choix de la nation, tableau de bord, cérémonie (texte, confettis et photo par-dessus la scène 3D) |
| `src/cup/ceremony.ts`, `src/cup/podium.ts` | La remise des trophées en 3D, commune aux deux coupes : le trophée, la prise des mains, le cadre de la caméra, et qui arrive où (`podium.ts`, pur et testé) |
| `src/maracana/records.ts`, `store.ts` | Palmarès et préférences gardés dans le navigateur |
| `src/hallGround.ts`, `src/stadiumFloor.ts` | Décor et parquet du Palais du Maracana (terrain `salle`) |
| `src/ui/trophyStage.ts` | Trophée 3D qui tourne dans les écrans de choix (nation de Maracana, coupe TCHIN-TCHIN) |
| `public/maracana/trophy.glb`, `public/cup/trophy_tchin-tchin.glb`, `art/maracana/trophy.py`, `scripts/optimize-trophy.mjs` | Les deux modèles de trophée (50 000 triangles, 3,2 et 2,8 Mo) et le procédé qui les prépare |

### Le trophée 3D

Les deux trophées suivent le même procédé. Les modèles d’origine (`source/trophy_maracana.glb`, 168 Mo, et `source/trophy_tchin-tchin.glb`, 39 Mo, hors du dépôt) ne sont pas utilisables tels quels. Pour Maracana, le modèle d’origine pèse 168 Mo : un seul maillage de 5 millions de triangles et trois textures de 4096 px. Il n’est pas utilisable tel quel (limite d’un fichier statique sur Vercel, mémoire des téléphones). On le prépare en trois temps, tous reproductibles :

1. `node scripts/optimize-trophy.mjs source/trophy_maracana.glb detaille.glb 800000 2048 plain` : simplification qui garde les textures d’origine (800 000 triangles, erreur 0,09 %), sans compression, pour Blender.
2. `blender --background --factory-startup --python-exit-code 1 --python art/maracana/trophy.py -- detaille.glb cuit.glb 50000 2048` : maillage léger, nouveau dépliage de texture, puis cuisson de la couleur, du relief et du métal/rugosité du modèle détaillé. Le lanceur Blender du Microsoft Store n’affiche rien : lire le journal `cuit.glb.log` et attendre `cuit.glb.done`.
3. `node scripts/optimize-trophy.mjs cuit.glb public/maracana/trophy.glb 50000 1536` : textures à 1536 px et compression `EXT_meshopt_compression`, décodée par le jeu comme celle de `neighborhood.glb`. Chaque flux est vérifié à la relecture.

Le jeu affiche ce trophée avec PlayCanvas dans un second canevas (`src/ui/trophyStage.ts`), qui passe d’un écran à l’autre et ne dessine que tant qu’un écran le montre. L’image fixe reste en repli (chargement, WebGL indisponible, contexte perdu). **Deux précautions, testées par `tests/trophy.test.mjs`** : PlayCanvas réécrit « l’application en cours » à la création de chaque application et au début de chaque image de sa boucle. Cette scène est donc créée avant celle du jeu (`createScene`) et **n’est jamais démarrée** : on appelle nous-mêmes `update()` et `render()`. Sinon les entités créées par le jeu se retrouvent dans la scène du trophée et disparaissent du match.

Sauvegardes du navigateur : `pg.maracana.v1` (nation, niveau, maillot, tirage), `pg.maracana.cup.v1` (coupe en cours) et `pg.maracana.records.v1` (palmarès).

Seuls `src/discipline.ts`, `src/ui/gradeLabels.ts` et `src/maracana/rules.ts` nomment les sanctions ; le reste du jeu reste couvert par le test « aucune sanction » de `tests/tacles.test.mjs`.

Tests : `tests/maracana.test.mjs` (moteur, zones, nations, tirage), `tests/discipline.test.mjs`, `tests/worldcup.test.mjs` (51 matchs, classements, tirs au but sans gardien, palmarès) et `tests/bench.test.mjs` (fatigue, remplacements, suspensions).

## Limites connues

- La durée par défaut est de 4 minutes en deux mi-temps, loin des 2 × 10 minutes officielles.
- Il n’y a pas d’arbitres visibles sur le terrain ni de voix propres à la Maracana.
- Le trophée TCHIN-TCHIN porte l’inscription « COUPE DES QUARTIERS » sur son socle, alors que la coupe s’appelle TCHIN-TCHIN dans le jeu.
- La force des nations simulées dépend de leur chapeau ; les matchs de l’IA ne comptent pas de buteurs.

### La remise des trophées en 3D

`src/cup/ceremony.ts` pose les joueurs de la nation victorieuse dans la scène du match : le capitaine (corps 0, ou 6 si la nation jouait de l’autre côté) tient le socle du trophée par deux points (`TROPHIES`, mètres), les coéquipiers courent chacun sur un trajet (`src/cup/podium.ts`, cinq à Maracana, deux ou trois à TCHIN-TCHIN), puis tout le monde fête la victoire. Les deux trophées sont ramenés à 0,78 m et posés sur leur socle à l’origine. Un peu de lumière propre leur est ajoutée, l’or cuit restant sombre sous les projecteurs.

Pour la voir sans jouer une coupe entière, en développement local seulement (`npm run dev`) : `?ceremony=world` (Maracana ; `&side=1` pour la nation à l’extérieur ; `&at=2.5` pour démarrer à 2,5 s) ou `?ceremony=cup` (TCHIN-TCHIN). Ajouter « mouvement réduit » dans le navigateur saute directement à la pose de la photo. Le déclencheur n’existe pas dans la version publiée. Dans Chromium sans écran, utiliser `--use-angle=swiftshader` pour que les joueurs s’affichent.
