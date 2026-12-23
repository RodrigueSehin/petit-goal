# Coupe TCHIN-TCHIN

Depuis l’accueil, ouvre **Coupe TCHIN-TCHIN**, choisis ton club et la difficulté, puis lance le **Tirage au sort**. Les flèches ou le stick parcourent les boutons. Valide avec Entrée, la croix sur PlayStation ou A sur Xbox. Sur téléphone, touche directement les écussons. Le bouton **Hasard** choisit aussi ton équipe.

## Les règles de la coupe

Avant le tirage, ouvre **Réglages de la coupe** avec l’engrenage à côté de **Palmarès**. Choisis ton mode de jeu.

- **La Santé** démarre avec trois joueurs de champ et un gardien par équipe. La partie dure trois minutes par défaut.
- **Petit Poto** se joue à trois contre trois, sans gardien dans le jeu courant. Par défaut, la rencontre s’arrête dès qu’une équipe marque son troisième but ou lorsque les trois minutes sont écoulées.

Tu peux régler la durée totale de 1 min 30 à 8 min par tranches de 30 secondes. Active **Mi-temps** pour partager cette durée en deux périodes et changer de camp. Le réglage **Buts pour gagner** te permet de fixer une cible de 2 à 10 buts. Dès qu’une équipe l’atteint, elle gagne. En désactivant le chrono, tu gardes une cible de buts et le match se joue d’une traite.

Avec un chrono, **Prolongation** ajoute 30 secondes si les deux équipes sont à égalité. En cas de nul au terme du temps de jeu, les tirs au but sont obligatoires dans les deux modes. La séance commence par trois tirs par équipe, avec arrêt anticipé si l’écart est décisif. La mort subite continue si nécessaire, même après dix paires à égalité. Les scores entre parenthèses dans le tableau correspondent aux tirs au but.

Appuie sur **Appliquer** pour vérifier ton choix en bas de l’écran. Le tirage fixe les règles pour toute la coupe, sans modifier celles du match rapide. Le tableau te les rappelle sous l’affiche du prochain match.

## Le parcours

Les seize équipes participent à chaque nouvelle coupe. Le tirage au sort détermine leur position dans le tableau. Pour décrocher le titre, gagne quatre matchs de suite, des huitièmes à la finale. Tu contrôles toujours le premier camp en match, quelle que soit ta place dans le tableau.

Sur un écran étroit, fais défiler le tableau horizontalement ou utilise les flèches de part et d’autre du titre pour consulter les tours suivants.

| Tour | Matchs du tableau | Lumière au départ | Supporters |
| --- | ---: | --- | ---: |
| Huitièmes de finale | 8 | Jour | 12 |
| Quarts de finale | 4 | Jour | 18 |
| Demi-finales | 2 | Après-midi | 27 |
| Finale | 1 | Nuit | 36 |

**Les quinze matchs ont quinze terrains différents.** Le jeu tire sans remise dans la liste des [seize stades](stades.md), y compris pour les rencontres simulées. Chaque terrain reste attaché à son affiche jusqu’à la fin. La sélection du match rapide reste indépendante. Chaque lieu garde sa lumière et son sol propres. Même en coupe, tu peux changer la lumière du match en cours.

Le jeu simule les autres rencontres à la fin de ton match avec la même durée, la même cible de buts et les mêmes règles de départage. Les deux équipes obtiennent des occasions selon le terrain et leurs spéciales. Si tu perds, la simulation termine le tableau jusqu’à la finale. **Mon parcours** récapitule tes propres rencontres, le nombre de buts, ton meilleur buteur et le joueur clé de ton équipe. Les tirs de la séance ne comptent pas dans les buts. Un arrêt pendant la séance compte dans la performance du gardien.

## Avant le coup d’envoi

Pour ton huitième de finale, les autocars des deux équipes se garent au bord du terrain. Les joueurs descendent, saluent le public et rejoignent le ballon au rond central. En finale, la caméra présente la coupe avant la photo des deux équipes. Les quarts et les demi-finales passent directement au décompte habituel.

Pour commencer plus vite, appuie sur **✕** sur PlayStation, **X** ou **A** sur Xbox, utilise une touche du clavier comme **Espace** ou touche **Passer**. Le chronomètre attend l’engagement. Si les effets réduits sont activés dans le jeu ou sur ton appareil, une courte série de plans fixes remplace les mouvements de caméra.

## Reprise et palmarès

Le tableau et ses règles sont sauvegardés dès le tirage et après chaque résultat. Les coupes commencées avant l’ajout de l’engrenage reprennent en mode **La Santé** avec trois minutes de jeu et les tirs au but en cas de nul. **Reprendre la coupe** indique le tour en cours. Si tu quittes une partie avant le coup de sifflet final, tu reprends cette rencontre depuis le coup d’envoi avec le même adversaire et le même stade. Pour tirer une autre coupe avant la fin, choisis **Abandonner** et confirme. La série en cours s’arrête alors. Le palmarès reste disponible.

**Palmarès** suit les participations, les finales atteintes, les titres par club, la meilleure série de matchs gagnés et le meilleur buteur sur l’ensemble des coupes. Le navigateur conserve ces données et le dernier tableau dans `pg.cup.v1`, sur l’appareil et le site utilisés. Les anciennes coupes à huit équipes se terminent avec leur tableau d’origine, leurs résultats et leurs terrains. Le premier tirage suivant utilise les seize équipes. Dans les palmarès à onze ou treize clubs, seuls les compteurs des clubs supplémentaires démarrent à zéro. Effacer les données du site efface aussi le palmarès. En cas de refus du stockage, un avertissement invite à garder la page ouverte.

## Remise de la coupe

Dans le stade de la finale, les coéquipiers rejoignent le capitaine. Il soulève le trophée et la caméra cadre l’équipe. **Passer** rejoint la pose finale. **Photo souvenir** enregistre sur ton appareil une image PNG de cette victoire. Enregistre-la avant de passer à **Mon parcours**. En mode effets réduits, le jeu passe directement à la pose de groupe. Le son reste désactivé au lancement du jeu.

## Fabrication et contrôles

- [Le tirage et les résultats](../src/cup/competition.ts) utilisent des identifiants de clubs et de terrains. Le jeu vérifie la cohérence des équipes, des matchs et du vainqueur à la lecture de la sauvegarde. Les [statistiques de match](../src/ui/report.ts) comptabilisent tous les buts et toutes les passes décisives indépendamment des six temps forts affichés.
- [L’écran de coupe](../src/cup/desk.ts) utilise les écussons du jeu et le [décor de quartier](../src/cup/hills.svg). Les indications de l’interface suivent la langue choisie dans les réglages (français par défaut). Les cris du public gardent leur langue.
- [L’avant-match](../src/cup/intro.ts) suit une [chronologie indépendante du match](../src/cup/entrance.ts). Les [autocars](../src/cup/coach.ts), les [joueurs](../src/cup/procession.ts) et le [podium](../src/cup/forecourt.ts) sont animés dans la scène du stade. Le décor temporaire disparaît avant le décompte, même si le joueur passe la séquence.
- [La scène de remise](../src/cup/ceremony.ts) anime les joueurs dans PlayCanvas, avec le trophée 3D `public/cup/trophy_tchin-tchin.glb` (voir [la Coupe du Monde de Maracana](maracana.md#la-remise-des-trophées-en-3d), qui partage cette scène). Les bras du capitaine suivent les prises du socle. [La photo](../src/cup/victory.ts) est capturée juste après le rendu WebGL, puis légendée localement. Aucun service externe ne reçoit la photo.
- [Le script du trophée](../art/cup/trophy.py) utilise Blender 5.3 et les outils WebP `cwebp` et `img2webp`. Depuis la racine, `blender --background --factory-startup --python-exit-code 1 --python art/cup/trophy.py` régénère le modèle glTF et les deux images dans `public/cup`. Ajoute `-- --blend /chemin/Coupe.blend` pour générer le fichier éditable. Le menu charge l’animation à l’ouverture de la coupe. Le jeu prépare le modèle dès la finale. La version autonome embarque les trois fichiers.
- `node --experimental-strip-types --test tests/competition.test.mjs tests/cup-match.test.mjs tests/cup-browser.test.mjs` vérifie le tirage, le stockage, les règles et le parcours dans Chromium. Le dernier test accélère les fins de rencontre via un serveur réservé au test. La variable `PG_CUP_CAPTURE` accepte un dossier pour les captures. Pour tout vérifier, exécuter `npm run portable`, `npm test` et `node scripts/controle-portable.mjs`.
