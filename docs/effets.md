# Effets spéciaux : audit de la 0.9.0 et direction

Audit du code du commit `c0f33eb`, lu dans la copie propre `../pg-avant`. Les numéros de ligne renvoient à ce commit. Les preuves viennent du [banc de tournage](renders/effets/README.md) : 93 moments, rendus avec les vraies commandes du jeu, hasard à graine et temps simulé.

Chaque verdict porte sa source :

- **[image]** image fixe prise par le banc (`--images`), dans [renders/effets/avant/images](renders/effets/avant/images/) ;
- **[mesure]** part du ballon couverte par les effets à cet instant (`--couverture`, seuil ΔRVB > 40) ;
- **[essai]** chronologie des événements d’un essai sans image (`--essai`) ;
- **[code]** lecture du code seule, rien n’a été filmé.

Les films des paliers A, B et C ne sont pas encore tournés au moment de cet audit. Il repose sur 57 images fixes de 28 moments, toutes en 960 × 540 et vue de dessus, nommées `moment_instant.webp`, et sur une prise filmée de `thunder` ([film](renders/effets/avant/A/speciales/thunder.webm), [planche](renders/effets/avant/planches/thunder.webp)). Les chiffres de couverture seront à confirmer sur `renders/effets/avant/couverture.json` après le tournage. Rien n’a été regardé en vue trois quarts, en 390 × 844 ni en 1920 × 1080.

## 1. Inventaire

Abréviations : 2D = calque `<canvas id="effects">` de [effects.ts](../src/effects.ts), dessiné par-dessus le rendu WebGL ; `k` = `clamp(hauteur/740, 0,63, 1,4)`, soit 0,73 en 960 × 540 ; « pas » = pas de simulation de 1/120 s.

### En jeu courant

| Effet | Code | Technique | Déclencheur | Durée | Emprise à l’écran | Son associé |
| --- | --- | --- | --- | --- | --- | --- |
| Anneau du receveur | effects.ts 35-43 | 2D, ellipse 21k × 10k px, contour sombre 4k puis arc clair 2,8k qui se referme avec la distance du ballon. Jaune si le combo est armé ou pendant un combo d’équipe | `m.phase==='play'`, `m.link` ou `m.rush`, `m.receiver>=0`. Toute passe entre joueurs de champ crée un `link` (match.ts 2410) | Le vol de la passe | Aux pieds du receveur, 31 × 15 px en 540p | Aucun. Bruit de passe (`strike` 0,59) |
| Flèche de une-deux | effects.ts 44-51 | 2D, trait et pointe, mêmes épaisseur et couleur que l’anneau | `link.kind==='return'` et pas encore `returning` | Jusqu’à la remise | 3 m devant le premier passeur | Aucun |
| Rayons des combos d’équipe | effects.ts 52-97 | 2D, onze dessins au trait (un `case` par club : éclairs, ondes, sillage, brume, vague, rails, ruban, soleil, spirale, chevrons, zigzag), ancrés sur le ballon, tournés selon sa vitesse, trait 2,2 px, halo `shadowBlur` 5, couleurs `accent` et `primary` du club | `m.rush` non nul et un receveur | 180 pas au plus, ou 48 pas après la frappe finale. À vitesse 0,6, soit 2,5 s réelles au plus | 10 à 41 px × k autour du ballon | `sound.ts` 441-452 : 1 à 5 impulsions `tone` + `hiss` par club, réaction de tribune `special` |
| Bandeau `#teamAction` | main.ts 470-476, matchday.css 282-283 | HTML : nom du combo en haut (12 vh), cadre de 5 px et lueur intérieure de 2 em sur tout l’écran | `game.rush` | Comme les rayons | Tout le pourtour, titre de 3,5 vh | Idem |
| Ralenti du combo d’équipe | main.ts 645 | Temps : `dt × 0,6` pour la simulation, le son et la scène | `game.rush` et écran de jeu | Comme les rayons | Tout | — |
| Jauge d’équipe `#meters` | main.ts 461-468 | HTML, deux barres 0-30, or à 30 | Points de passe, d’interception, de combo | Permanent | Sous le score | Aucun |
| Anneaux de charge | effects.ts 177-186 | 2D, trois arcs de 1,45 rad qui tournent (9 rad/s) autour du ballon au sol, rayon `(12+23c+3j)k`, épaisseur `(2+3c)k`, couleur de la spéciale et crème | `charge>0` et le joueur visé est le joueur actif | La tenue de Tir, 0,58 s (0,25 s pour Zeca) | 9 à 28 px de rayon autour du ballon | `cueSpecial` (specials/sound.ts) dès 18 % : 1 à 5 notes montantes propres à la spéciale |
| Jauge de charge `#power` | main.ts 438-444, style.css 123-124 | HTML, trait de 3-4 px sous le nom du porteur, turquoise pendant la charge, couleur de la spéciale sinon, texte « Charge… », recharge « 12 s » | `power.value`, recharge d’équipe | Permanent | Fiche du porteur, en haut à gauche | — |
| Marque de préparation et d’impact (`signal`) | specials/mark.ts 74-112 | 2D : 14 éclats projetés depuis le sol sur un cercle de 0,43 à 0,98 m, trait 2-3k, plus le sceau de la spéciale (`seal`, tracé au trait dans un repère de 24 unités, contour sombre 4,2 puis couleur 2,1) | Pour chaque joueur : charge en cours (locale, IA ou reçue du réseau), geste en cours (`m.moves`), ou 0,32 s après la frappe spéciale | Charge, puis durée du geste (0,56 à 12 s), ou 0,32 s | Autour du joueur. Sceau de 13 à 26 px × k. À 1,18 m de haut pour un gardien | `cueSpecial`, puis `boost` : `tone` 175→740 Hz et `hiss` (sound.ts 453-456) |
| Sceaux | specials/mark.ts 7-52 | 44 tracés SVG, un par spéciale, tous différents | Appelés par `signal`, `flourish`, la visée de la Lucarne | — | — | — |
| Visée de la Lucarne | specials/mark.ts 106-110 | 2D, sceau posé sur la lucarne visée | Charge d’Issa (`top`) | La charge | 17 px | — |
| Traînée de spéciale | effects.ts 163-176, trail.ts | 2D : ruban de 16 points espacés de 0,24 m, épaisseur `(1+13f)k` (19 pour le Canon, 7 pour Flèche et Rasante, 10 pour la Vrille), halo `shadowBlur` 9k, motif propre aux huit spéciales d’origine (`legacy` 0-7 : éclair en dents de scie, double ruban, chevrons, ondes, pétales, anneaux, stries, double brin), ondulation simple pour les 36 autres, puis un sceau tous les cinq points (`flourish`) | `m.boosted` et spéciale de type passe, tir, dribble ou `fake` (`isBallTrail`) | Le vol, puis fondu de 0,19 s | Jusqu’à 3,6 m derrière le ballon, tête du ruban sur le ballon | Bruit de frappe |
| Rayons 3D | specials/rays.ts | Lignes 3D (`app.drawLines`, test de profondeur actif) : 24 segments en hélice derrière le ballon, rayon 0,12 à 0,30 m, couleur de la spéciale, nombre de tours pris dans `note[3]` (1 à 5) | Mêmes conditions que la traînée, vitesse > 0,8 m/s, hors effets réduits | Le vol | Cylindre de 0,6 m derrière le ballon | — |
| Resserrement du champ | specials/rays.ts 30 | Caméra : `fov × (1 − 0,023 sin)` | Pendant `kick` du tireur, hors remise en jeu | 0,32 s | Tout, 2,3 % | — |
| Carte de spéciale `#rush` | roster.ts 83-96, arcade.css 76-80 et 189-198 | HTML : portrait, nom de la spéciale, joueur et libellé du son, sur un éclat hachuré. Entre par la droite (par la gauche pour l’adversaire) | Événement `boost` en phase de jeu | 0,82 s (`setTimeout` et animation CSS) | 21 vmin × 16 vmin à 20-23 % du haut, bord droit | Celui de `boost` |
| Pose de signature | specials/gesture.ts | Squelette : buste, bras, jambe libre selon `pose` du catalogue | Charge, geste, 0,32 s après la frappe | — | Le joueur | — |
| Étincelles de contact | effects.ts 227-237 | 2D : 8 particules (27 si spéciale) de 2 × 3 px × k, jaune pâle, vitesses tirées par `Math.random` | Événements `kick`, `tackle` ou `post` | 0,41 s | Départ sur le ballon, 30 à 60 px de portée | `strike` (1 pour un tir, 0,59 passe, 0,37 tacle, 0,46 + trois partiels métalliques pour le poteau) |
| Poussière de course et de glissade | effects.ts 202-214, 231-237 | 2D : ellipses beiges à 23 % d’opacité qui grossissent, 2 par appui marqué, 4 par image de glissade, `Math.random` | Stades `kribi, biyem, douala, buenos, dschang` seulement. Appui posé (`prints` de sole.ts) avec changement d’allure, course > 3,8 m/s ou glissade | 0,41 s | 6 à 18 px sous les pieds | Pas de bruit propre (pas : `hiss`) |
| Traces dans le sable | effects.ts 215-225 | 2D : 72 ellipses brunes à 27 % | Kribi, à chaque appui | 3 s | Sous les pieds | — |
| Vibration du cadre et du filet | net.ts, scene.ts 257-258 | Maillage déformé | Événement `post` | 0,84 s | La cage | Poteau |
| Anneau du joueur actif, pointeur, offre de passe, prochain défenseur | pitch.ts 247, scene.ts, style.css 41, 205, 237 | Maillage au sol et éléments HTML | Permanent en jeu | — | — | — |
| Bulle du public | effects.ts 294-325, sound.ts 330-340 | 2D : étiquette crème arrondie, inclinée de 2,6°, texte 14-22 px, pointe vers un spectateur visible du bon côté, sinon préfixe « Public · » | `audio.speech` : réaction `score`, `save`, `miss`, `special`, `chance`… après un délai de 0,2 à 0,5 s (`Math.random`) | 1,55 s, 2,25 s pour un but | Près de la tribune, ou à 29 % du haut | Chœur de tribune |
| Visée de touche | effects.ts 100-113 | 2D : tirets jaunes animés et pointe, trait 4k | Touche des Verts, cible choisie, avant l’élan | Jusqu’au lancer | Du lanceur au receveur | — |
| Craie d’entraînement | effects.ts 114-160 | 2D : chevrons, ligne en tirets, cercle, équerres des lucarnes | Leçons 1 à 6 de la cour | La consigne | Au sol | — |
| Numéros d’épaule | scene.ts 704 | 2D | Écran en portrait | Permanent | Au-dessus des joueurs | — |

### But et célébration

| Effet | Code | Technique | Déclencheur | Durée | Emprise | Son |
| --- | --- | --- | --- | --- | --- | --- |
| Caméra de filet | scene.ts 369-376 | Caméra au ras de la ligne, focale 39° → 33° | `phase==='goal'`, 0 à 0,69 s | 0,69 s | Tout | `hiss` 3 560 Hz, cri de joie, jingle |
| Filet creusé | net.ts, scene.ts 258 | Maillage : poche de 52 à 71 cm, onde | Idem | 1,12 s | La cage | — |
| Éclatement du but | effects.ts 265-279 | 2D additif : 34 lames triangulaires (orange, crème, menthe) de 2 à 5 px d’épaisseur, rayon de 9 à 68 % du petit côté de l’écran, opacité `0,71 sin` | `goal` entre 0,056 et 0,62 s, hors effets réduits | 0,52 s | Rayonne depuis le ballon jusqu’aux bords | — |
| Mot `#cue` « BUT ! » | main.ts 445, style.css 44, 195-200 | HTML, 5,4 vw, puis carton `glory` avec le nom du buteur en bas à gauche | Phase de but | 3,55 s | Bas de l’écran | — |
| Bandeau `#goalFlash` | scene.ts 242-255, street.css 50-57 | HTML : cri (« Dedans ! », selon la variante) et « nom ★ score » sur un bandeau incliné, glisse de gauche à droite | 0,43 à 1,06 s, hors effets réduits | 0,63 s | 40 % de la hauteur, toute la largeur | — |
| Score qui saute | matchday.css 225-229 | CSS, 0,42 s | Classe `celebrate` | 0,42 s | Tableau de score | — |
| Caméra de célébration | celebration.ts 366-385 | Caméra basse en orbite, cinq variantes tirées par `Math.random` (goalShow.ts) | 0,69 à 3,55 s | 2,86 s | Tout | — |
| Confettis | effects.ts 280-293 | 2D : 48 rectangles de 10 × 5 px × k en deux colonnes latérales | 0,86 à 3,48 s | 2,6 s | 22 à 48 % de part et d’autre du centre | — |
| Bokeh | effects.ts 253-262 | 2D additif : 47 disques de 1,5 à 6,5 px × k, atténués au centre | Après 0,68 s | 2,9 s | Tout l’écran | — |
| Poussière de glissade | effects.ts 239-252 | 2D : 35 dégradés radiaux beiges, 42 % d’opacité au plus | Variante Glissade, 1,49 à 2,6 s | 1,1 s | 36 à 230 px autour des genoux | — |

### Penalties

| Effet | Code | Technique | Déclencheur | Durée | Emprise | Son |
| --- | --- | --- | --- | --- | --- | --- |
| Cible et jauge du pupitre | shootout/desk.ts, desk.css | HTML : réticule dont le diamètre suit la dispersion, jauge de puissance, minuteur | Séance | Avant la frappe | Dans la cage, et en bas à gauche | Sifflet, trois notes de tribune |
| Gel, ralenti, zoom | shootout/cinema.ts 69-99 | Temps : gel de 60 à 75 ms au contact, reprise progressive, zoom de 8 % sur 0,3 s | Contact du gardien, hors effets réduits | 1,78 s | Tout | `save` : `strike`, `tone` 138→54 Hz |
| Secousse | shootout/direction.ts 74-80 | Caméra : bruit de gradient, 8 px et 1,5° au plus, `trauma=(0,4−1,5 t)²` | Idem | 0,27 s | Tout | — |
| Éclats | shootout/direction.ts 82-110 | 2D : 17 traits de 2k px, crème et or au contact, verts ou terre à la réception du plongeon | Contact du gardien, puis 0,62 s après le plongeon | 0,36 s | 40 à 60 px autour du gant, puis du sol | — |
| Reprise au ralenti | cinema.ts 72-78, bouton `#pgFilm` | Caméra latérale, vitesse 0,5 | Arrêt, ou but décisif | 2 s | Tout | — |
| Repères de penalty du calque 2D | effects.ts 187-201 | 2D : cercle orange au sol et viseur | `!m.spot` et penalty des Verts | — | — | — |

### Début et fin

| Effet | Code | Technique | Déclencheur | Durée | Emprise | Son |
| --- | --- | --- | --- | --- | --- | --- |
| Carte de match et décompte | main.ts 324-326, 445, 688-691, loading.ts | HTML : carte du stade, puis « 3, 2, 1, Go ! » dans `#cue` | `openMatch` | 3,1 s | Centre | Sifflet et jingle à la fin du décompte |
| Fin de match | ui/endScreens.ts, endScreens.css 34-48 | HTML : bandeau « sifflet » qui entre par la gauche, puis résultats | Événement `end` | 1,5 s puis écran de résultats | Centre | Triple sifflet |

`lightKit` (scene.ts 139) n’est pas un effet : sur un appareil tactile à quatre cœurs ou moins, il force le niveau de détail bas des personnages (`r.lod`), sans toucher au calque 2D ni aux lignes 3D.

## 2. Verdicts

| Effet | Verdict | Preuve |
| --- | --- | --- |
| Traînée de spéciale | **gênant** | [mesure] Film `thunder` : ballon couvert à 95 % au pire (image 36), 13 % en moyenne sur 42 mesures, charge et attente comprises. Images fixes : 92 % (`thunder`, `boost+0.07`), 89 % (`thunder`, `boost+0.3`), 99 % (`switch`), 98 % (`bike`), 81 % (`turn`), 69 % (`half`), et 84 puis 92 % sur la frappe finale de `triangle`. [image] La tête du ruban, son halo et le dernier sceau sont dessinés sur le ballon pendant tout le vol : on suit une flamme, plus le ballon |
| Traînée, différences entre spéciales | **incohérent** | [code] trail.ts 13 : seules les huit spéciales `legacy` ont un motif. Les 36 autres partagent le même ruban et la même ondulation : elles ne se distinguent que par la couleur, le sceau de 24 unités répété le long du ruban et le nombre de tours des rayons 3D |
| Rayons 3D | **faible** | [image] `thunder` `boost+0.07` et `boost+0.3` : l’hélice de 24 segments d’un pixel se confond avec le ruban 2D. [code] Seul effet du jeu caché par les joueurs et le décor, alors que le ruban 2D qui l’accompagne passe devant tout |
| Carte `#rush` | **gênant** | [image] `thunder` `boost+0.3` et `triangle` `combo+0.5` : la carte couvre la cage et le gardien adverse, côté droit, pendant les 0,82 s où le tir arrive. Pour une spéciale adverse elle couvre notre propre cage. [code] Fermée par `setTimeout`, donc en temps réel : pendant un combo d’équipe au ralenti elle dure moins longtemps en temps de jeu |
| Anneaux de charge | **correct**, épais près du joueur | [mesure] `thunder` à 0,85 s : ballon couvert à 10 %, porteur à 40 %. `jauge` à 0,9 s : 5 % et 37 %. [image] Les arcs passent devant les jambes du porteur |
| Marque `signal` (éclats et sceau) | **incohérent** | [image] `thunder` 0,85 s, `magnet` `boost+0.2`, `turn` `boost+0.3` : sceau lisible, mais dessiné devant le joueur. [mesure] `turn` : porteur couvert à 36 %. `magnet` à l’arrêt : ballon 29 %, gardien 36 %. [code] Pour l’invité du Wi-Fi, `progress` reconstruit la phase d’un geste à partir de la recharge au vingtième de seconde : la marque d’un dribble ou d’une parade n’a pas la même phase sur les deux écrans |
| Rayons des combos d’équipe | **faible** | [image] `triangle` (`rush+0.2`, `rush+0.7`), `neon` et `vesuvio` (`rush+0.5`) : motif de 15 à 30 px, trait de 2 px, illisible à cette échelle et impossible à distinguer d’un club à l’autre. [mesure] 0 à 2 % du ballon couvert sur ces quatre images : les dessins commencent à 10 px du centre |
| Bandeau `#teamAction` | **correct** | [image] `triangle`, `neon` : nom lisible, cadre coloré. Seul signe clair du combo à l’échelle du film |
| Ralenti du combo d’équipe | **correct** | [essai] `triangle` : passes à 0,50 et 0,90 s, frappe à 1,35 s. La carte `#rush` et les animations CSS ne suivent pas ce ralenti |
| Anneau du receveur et flèche de une-deux | **correct**, passe devant le joueur | [image] `une-deux` `pass+0.2` : anneau et flèche lisibles. [code] Dessinés après le rendu 3D : l’anneau, posé au sol, passe sur les chevilles du receveur au lieu de passer derrière |
| Étincelles de frappe | **faible** | [image] `frappe-puissante` `kick` et `kick+0.07` (Douala, nuit) : quelques points pâles de 2 px près du pied. [mesure] 20 % du ballon touché sur l’image de la frappe, 0 % à `kick+0.07` et `kick+0.2` : l’effet a déjà quitté le ballon et ne se lit pas. Même effet pour un tir, un tacle (27 %), une interception (22 %) et un poteau |
| Étincelles au poteau | **faible** | [image] `poteau` `post` et `post+0.1` (Londres, nuit) : rien de lisible à l’échelle du film. [mesure] 21 % du ballon sur l’image du choc, 0 % un dixième de seconde plus tard |
| Poussière de glissade | **faible** et **incohérent** | [image] `tacle-glisse` `tackle` et `tackle+0.1` (Douala) : voile beige à peine visible. [mesure] 24 % du ballon touché au contact (étincelles et voile, dessinés devant lui), 1 % ensuite. [code] Absente de cinq stades sur dix, y compris la pelouse de Tokyo et le béton de Rio |
| Traces dans le sable | non vérifié | [code] Kribi seulement. Aucune image prise |
| Éclatement du but | **faible** | [image] `but-ordinaire` `goal+0.3` (Biyem-Assi, nuit) : une dizaine de traits fins dispersés vers les bords, aucun éclat autour du ballon. Les lames partent à 9 % du petit côté de l’écran et s’éloignent : le centre reste vide |
| Bandeau `#goalFlash` | **gênant** | [image] `but-ordinaire` `goal+0.75` : le bandeau occupe 40 % de la hauteur et cache le buteur au début de sa célébration |
| Mot « BUT ! » | **correct** | [image] `but-ordinaire` `goal+0.3`, `penalty-marque` `goal+0.3` |
| Confettis et bokeh | **faible** | [image] `celebration-glissade` `goal+2` (Tokyo, nuit) : confettis de 7 × 4 px sur les côtés, bokeh indiscernable |
| Poussière de la glissade de célébration | **faible** | [image] `celebration-glissade` `goal+2` : pas de panache visible aux genoux |
| Variante de célébration | **incohérent** entre deux appareils | [code] scene.ts 233 et goalShow.ts : tirée par `Math.random` sur chaque appareil. Rien dans duoProtocol.ts ni duoRoom.ts ne la transmet : l’hôte et l’invité peuvent voir deux danses et deux cris différents pour le même but |
| Bulle du public | **gênant** quand la tribune est hors champ | [image] `sortie` `out+0.3` (Kribi) : « Public · Vas-y ! » posé au milieu du terrain, sur le jeu, à 29 % de la hauteur. `bulle-public` `save+0.6`, `penalty-arrete` `miss+1.2`, `celebration-glissade` : accrochée à la tribune, lisible. [code] Texte, variante et délai tirés par `Math.random` sur chaque appareil |
| Éclats et secousse de penalty | **correct** | [image] `penalty-arrete` `save+0.03` : éclats nets autour du gant. [mesure] 37 % du ballon couvert pendant le gel de 60 à 75 ms, 3 % à `save+0.2` |
| Reprise au ralenti | **correct** | [image] `penalty-arrete` `miss+1.2` : plan latéral, bouton « Ralenti ›› Passer » |
| Cible et jauge du pupitre | **correct** | [image] `penalty-arrete` 0,5 s, `penalty-marque` 0,8 s |
| Repères de penalty du calque 2D | **cassé** (code mort) | [code] effects.ts 187 exige `!m.spot`. Toute séance crée un `spot` (match.ts 981, `penalty`) : le cercle orange et le viseur ne sont plus dessinés que dans la relecture `classicPenalties` |
| Visée de touche | **correct** | [image] `touche` 1,5 s |
| Craie d’entraînement | **correct** | [image] `craie-couloir` et `craie-lucarnes` à 1 s. [mesure] 0 % du ballon, 3 % du porteur |
| Jauge de charge `#power` | **faible** | [image] `thunder` 0,85 s : trait de 3 px sous le nom, loin du ballon. La charge se lit sur les anneaux, pas sur la jauge |
| Fin de match | non vérifié à l’image, défaut latent | [image] `fin-match` `end+0.5` et `end+2` : le banc ne montre pas le bandeau du sifflet et rend l’écran de résultats flou, sans texte. C’est très probablement son pilotage des animations CSS de endScreens.css, pas le jeu : moment à corriger avant de juger. [code] Après `end`, `Match.update` ne vide plus `m.events` (match.ts 422-423) et la scène continue d’appeler `effects` : un `kick`, `tackle` ou `post` tombé sur le dernier pas ferait naître des étincelles à chaque image de l’écran de fin |
| Décompte | **correct** | [image] `coup-envoi` à 1, 2,5 et 3,3 s |

### Constats transversaux

- **Aucune occlusion sur le calque 2D.** `#effects` est un second canevas posé sur le rendu (style.css 119). Anneau du receveur, flèche, marques, traînée, anneaux de charge, poussière, étincelles et éclatement passent devant les joueurs, les poteaux et le filet. Seuls les rayons 3D de `rays.ts` respectent la profondeur.
- **Trois techniques, trois écritures.** Le calque 2D trace des traits de 2 à 19 px avec halo. Les lignes 3D font un pixel, sans halo. Les bandeaux HTML sont des aplats hachurés à contour épais. Les durées ne s’accordent pas non plus : 0,19 s de fondu pour la traînée, 0,32 s pour la marque d’impact, 0,41 s pour les étincelles, 0,82 s pour la carte.
- **Échelle.** Les tailles 2D suivent la hauteur de l’écran (`k`), pas la distance de la caméra. En vue de dessus, le ballon fait une dizaine de pixels en 540p quand la tête du ruban en fait 10 à 14, halo en plus : c’est la cause directe des couvertures de 69 à 99 %.
- **Hasard et horloge locale.** Étincelles et poussière (`Math.random`, effects.ts 209-228), variante de célébration, bulle du public, phase des motifs (`clock` de la scène, propre à chaque appareil), fermeture de la carte `#rush` (`setTimeout`). L’invité du Wi-Fi reçoit les événements (`kick`, `boost`, `goal`…), les positions à 20 Hz, `boosted`, `boostPlayer`, la charge sur un octet, et par le message `motion` : `rush`, `link`, `trick`, jauges et `playTick`. Il ne reçoit ni `m.moves`, ni la trajectoire (`flight`), ni aucun tirage d’effet. Les deux écrans montrent donc le même moment avec des particules, une danse et une bulle différentes.
- **Effets réduits.** `prefers-reduced-motion` ou le réglage du jeu coupent les rayons 3D, le bandeau de but, l’éclatement, les éclats de penalty et la secousse. La traînée, les étincelles et les confettis restent.

## 3. Moments sans effet

| Moment | Image | Son | Preuve |
| --- | --- | --- | --- |
| Frappe ordinaire puissante | 8 étincelles de 2 px au départ, comme pour une passe ratée. Rien pendant le vol, rien selon la puissance | `strike` à pleine force, cri d’effort du tireur | [image] `frappe-puissante`, [essai] `kick` à 0,70 s |
| Poteau | 8 étincelles de 2 px, vibration du cadre et onde du filet | `strike` 0,46 et trois partiels (491, 1 230, 2 070 Hz), bulle `miss` | [image] `poteau` : seule la vibration existe à l’écran |
| Transversale | Comme le poteau, même événement `post`. Le toit du filet se soulève | Identique au poteau | [essai] `transversale` : `post` à 1,15 s. [code] |
| Arrêt du gardien | Rien sur le calque d’effets en jeu courant. Plongeon et prise du gardien, bulle `save` | `strike` 0,36 et `hiss` 950 Hz, réaction de tribune | [image] `arret` `save` et `save+0.1` : aucun effet. [mesure] 0 % |
| Tacle réussi | 8 étincelles de 2 px. Le porteur trébuche (`stumble`) | Cri d’effort, `strike` 0,37 et `hiss` 1 540 Hz | [image] `tacle` `tackle` |
| Tacle glissé | Étincelles, poussière dans cinq stades seulement | Idem | [image] `tacle-glisse` |
| Interception | Même événement `tackle` que le tacle : 8 étincelles. +2 à la jauge d’équipe, sans retour visuel | Idem tacle | [image] `interception` `tackle` |
| Dribble réussi | Rien. Le geste déclenche `trick`, l’esquive `dodge` : aucun des deux n’est lu par effects.ts. L’adversaire trébuche | `dodge` : `hiss` 1 750 Hz et `tone` 275→530 Hz. Rien pour `trick` | [essai] cinq gestes : `trick` à 0,50 s. [code] sound.ts 475-477 |
| Ballon qui sort | Rien sur le ballon ni sur la ligne. Le calque est remis à zéro (`m.restartKind`). Ramasseur, caméra de remise en jeu, parfois une bulle du public | Coup de sifflet | [image] `sortie` `out+0.3` et `out+2` |
| Coup d’envoi | Décompte « 3, 2, 1, Go ! », message « À toi d’engager ». Rien sur le terrain | Sifflet et jingle de quatre notes | [image] `coup-envoi` |
| Fin de mi-temps | N’existe pas : le match dure 180 s d’un seul tenant (`DURATION`, match.ts 60) | — | [code] |
| Fin de match | Bandeau HTML puis résultats. Rien sur le terrain, pas de ralenti ni d’arrêt sur image | Triple sifflet, fond de tribune coupé en 0,34 s | [code] ui/endScreens.ts, sound.ts 493-501. Image du banc inexploitable |

## 4. Comment refaire les clips

Depuis la racine, avec `CHROME_PATH`, Node 22 et FFmpeg. Le détail des options, le plan de paliers et la raison de sa réduction sont dans [renders/effets/README.md](renders/effets/README.md).

```sh
git worktree add ../pg-avant c0f33eb          # une fois ; node_modules est lié par le banc
node scripts/filme-effets.mjs --tag avant --palier A --couverture
node scripts/filme-effets.mjs --tag avant --palier B,C,stades --couverture
node scripts/filme-effets.mjs --tag apres --palier tout --couverture
node scripts/filme-effets.mjs --cote-a-cote --palier A,B,C
```

Les images de cet audit :

```sh
node scripts/filme-effets.mjs --tag avant --seul thunder --images 0.85,boost+0.07,boost+0.3 --couverture
node scripts/filme-effets.mjs --tag avant --seul but-ordinaire --images goal+0.3,goal+0.75,goal+1.5
node scripts/filme-effets.mjs --tag avant --seul frappe-puissante --images kick,kick+0.07,kick+0.2 --couverture
```

Plan réduit : palier A, les 93 moments une fois en 960 × 540 vue de dessus, sur six stades et deux heures en rotation ; palier B, douze moments clés en vue trois quarts et en 390 × 844 ; palier C, quatre moments en 1920 × 1080 de jour et de nuit ; vingt images de l’éclatement de but dans les dix stades. Le rendu logiciel du conteneur (0,35 s par image en 540p) interdit la matrice complète.

## Direction

Ces règles sont fixées avant toute retouche d'effet et tenues partout. Elles viennent de l'audit ci-dessus et de la [recherche](recherche-effets.md). Les chiffres sont des plafonds : une famille peut faire moins, jamais plus.

### 1. Le ballon et les joueurs restent visibles

- Aucun effet ne cache le ballon, le porteur, le receveur ni le gardien pendant que le jeu continue (`m.phase==='play'`).
- Les effets du ballon vivent **derrière lui** (à l'opposé de sa vitesse), **au sol** (hauteur ≤ 6 cm) ou **autour** (anneau de rayon ≥ 0,5 m). Rien n'est émis entre le ballon et la caméra.
- Mesure sur les clips (`--couverture`) : dans le disque du ballon à l'écran, la part de pixels modifiés par les effets reste **≤ 15 % en moyenne et ≤ 35 % en pointe** sur un clip de jeu. Même règle pour la boîte tête-pieds du porteur.
- Un effet qui remplit l'écran n'existe que quand le jeu est arrêté (après un but, fin de match, séance de tirs entre deux tirs).
- Les effets du terrain sont dessinés en 3D avec la profondeur : un joueur placé devant un effet le cache.

### 2. Un seul style

- Formes nettes et dessinées, cernées du **trait d'encre des personnages** (`ink.ts`), épaisseur unique (`TRAIT` de l'atlas).
- **Deux valeurs plus un rehaut** par effet : la teinte, son ombre, un rehaut clair. Jamais de dégradé flou ni de fumée réaliste. La case `halo` (seule forme douce) est réservée au mélange additif : cœur d'un impact de spéciale ou de but pendant 0,1 s au plus, flashs de téléphone en tribune.
- **Peu de formes, grosses** : 10 formes au plus par effet de jeu, 14 pour une spéciale, hors semis au sol.
- Cadence dessinée : les fumées et poussières changent de pose 12 fois par seconde, les éclats 24 fois ; les positions restent fluides.
- Toutes les formes viennent de l'atlas (`formes.ts` et cases déclarées par les familles). Pas d'image importée.

### 3. Un minutage commun

À 60 images par seconde :

| Temps | Durée | Règle |
|---|---|---|
| Anticipation | 80 à 200 ms (la charge dure tant qu'elle est tenue) | Petite, près du joueur, lisible avant l'impact. Le son d'élan part avec elle. |
| Impact | sommet en 2 à 4 images (33 à 67 ms) | La plus grande taille et le seul rehaut presque blanc. Forme d'impact tenue 6 images au plus. |
| Suite | sillage tant que le vol dure | Tête contrastée sur le ballon, queue qui s'affine. |
| Retombée | ≤ 0,4 s en jeu, ≤ 0,6 s tout compris | Plus terne, rétrécit au lieu de fondre. Rien de mou. |
| Jeu arrêté (but) | jusqu'à 3,55 s, durée de la célébration | Seul moment des effets longs. |

Un effet qui gêne est d'abord raccourci de moitié, ensuite seulement réduit.

### 4. Une hiérarchie à paliers fermés

Plus le moment compte, plus l'effet est fort. Les tailles des paliers 1 et 2 ont été relevées après le premier tour de relecture (1,2 et 1,4 m au départ : invisibles en vue de dessus et sur téléphone). Chaque palier a un **marqueur que les paliers inférieurs n'ont jamais**.

| Palier | Moments | Taille au plus | Marqueur réservé | Caméra et temps |
|---|---|---|---|---|
| 0 · Ordinaire | passe, contrôle, course, ballon qui sort | 0,6 m | aucun : poussière du sol, anneau du receveur | rien |
| 1 · Appuyé | frappe puissante, tacle réussi, interception, duel gagné, geste réussi, poteau, transversale, arrêt | 1,8 m | **étoile d'impact** et sillage court sans motif (frappe : 0,15 s) | secousse légère ; poteau, barre et arrêt : arrêt sur image léger |
| 2 · Petit combo | une-deux, passe et frappe, profondeur et reprise, talonnade et frappe | 2 m | **lien** dessiné entre les deux joueurs | resserrement léger à la réussite |
| 3 · Spéciale | les 44 signatures | 2,5 m | **sillage à motif propre et marque du joueur** | resserrement moyen au départ, arrêt sur image moyen, secousse moyenne à l'arrivée |
| 4 · Combo d'équipe | les 11 séquences de club | 3 m | **bandeau `#teamAction` et motif du club** sur les trois relais | resserrement fort ; le ralenti à 0,6 existant |
| 5 · But | ordinaire < sur spéciale < sur combo d'équipe < décisif | plein cadre, jeu arrêté | **confettis, tribune, bandeau `#goalFlash`** | arrêt sur image fort, secousse forte, une seule fois |

Un geste ordinaire ne ressemble jamais à une spéciale : pas de sillage à motif, pas de marque, pas de resserrement sous le palier 3. Une spéciale de gardien est défensive : elle vit autour des mains et de la cage (mur, filet, aimant, envergure) et n'emprunte rien aux frappes (ni sillage, ni étoile de départ).

### 5. Des couleurs qui disent qui agit

- Gestes ordinaires et collectifs : couleurs du club (`club(team).primary` et `accent`). Spéciales : couleur de la signature (`catalog.ts`). Impacts neutres (poteau, barre) : blanc cassé `#fff7e0`.
- Pas de rouge saturé en éclair. Les deux camps restent distincts par la clarté autant que par la teinte.
- **Chaque spéciale se reconnaît sans la couleur** par trois canaux : le motif de son sillage (ruban), sa marque (glyphe de `mark.ts`) et son rythme (cadence des éclats). Contrôle en niveaux de gris sur les planches.

### 6. Le son va avec l'image

- Il part à la même image que l'effet, jamais avant. Un son par famille, synthétisé par Web Audio (`sons.ts`), sur le bus « effets » existant.
- Il reste sous le public et la musique et ne fait aucun pic : niveaux mesurés et consignés dans [mixage.md](mixage.md). Légère variation de hauteur pour éviter la répétition.
- Aucune nouvelle voix générée.

### 7. Le confort

- **Deux éclairs par seconde au plus** (`feel.flash`), aucun éclair plein écran pendant le jeu.
- Secousse courte et rare : décalage ≤ 0,16 m à 24 m de la caméra, roulis ≤ 1,1°, éteinte en 0,3 s, deux déclenchements par seconde au plus. **La vue de dessus reste stable** : secousse à 35 %, sans roulis.
- Arrêt sur image : 2, 3 ou 5 images, un par seconde au plus, au rendu seulement.
- **« Réduire les effets »** coupe secousses, éclairs, arrêts sur image, ralentis des effets et resserrements du champ. Les particules, les sillages et les sons restent : le jeu se lit pareil.

### 8. Dans l'espace du terrain

- Ce qui appartient au terrain (sillage, impact, poussière, onde au sol, repères de passe, lien de combo, confettis, tribune) est dessiné en 3D par `src/vfx`.
- Le calque 2D (`#effects`) ne garde que ce qui appartient à l'écran : bulles du public, consignes d'entraînement, numéros. Les bandeaux restent en HTML et CSS.

### 9. Budgets

| | Élevée | Économie |
|---|---:|---:|
| Particules vivantes | 640 | 224 |
| Rubans × points | 4 × 28 | 2 × 16 |
| Surface additive à l'écran | 20 % | 9 % |
| Appels de dessin des effets | 2 | 2 |
| Objets créés en jeu | 0 | 0 |

Poids ajouté au jeu : sous 600 Ko (l'atlas est peint au chargement et ne pèse rien).

## Système commun

Tous les effets du terrain passent par [src/vfx](../src/vfx/). `scene.ts` l'appelle une fois par image (`vfx.frame`) ; rien d'autre dans le jeu n'émet de particule.

| Module | Rôle |
|---|---|
| [moteur.ts](../src/vfx/moteur.ts) | Cœur pur (ni DOM ni PlayCanvas) : lit les moments, appelle les familles, fait vivre particules et rubans, écrit les sommets. Les tests le font tourner tel quel sous Node. |
| [moments.ts](../src/vfx/moments.ts) | Traduit `m.events` et quelques transitions en vingt « moments » (`kick`, `power`, `boost`, `arrival`, `post`, `bar`, `save`, `tackle`, `dodge`, `trick`, `combo`, `rush`, `goal`, `out`, `kickoff`, `end`…). La graine du hasard d'un moment est son type et son rang dans la partie : l'invité du Wi-Fi tire les mêmes nombres. |
| [pool.ts](../src/vfx/pool.ts) | Réserve de 768 particules dans un seul tableau typé, brouillon réutilisé, priorités (ambiance, normal, clé), rebond, cadence dessinée. |
| [ribbons.ts](../src/vfx/ribbons.ts) | Six rubans de sillage en file, motif répété le long du vol. |
| [build.ts](../src/vfx/build.ts), [batch.ts](../src/vfx/batch.ts) | Deux lots de sommets (dessin encré, additif), deux appels de dessin, test de profondeur, plafond de surface additive. |
| [atlas.ts](../src/vfx/atlas.ts), [formes.ts](../src/vfx/formes.ts) | Atlas peint au chargement sur un canvas : masques (intérieur, rehaut, ombre) que le matériau combine avec la teinte et le trait d'encre. Aucun fichier d'image. |
| [feel.ts](../src/vfx/feel.ts) | Caméra et temps : secousse, resserrement, arrêt sur image, ralenti des effets, éclairs, avec limites par seconde (section « Caméra et temps »). |
| [quality.ts](../src/vfx/quality.ts), [reglages.ts](../src/vfx/reglages.ts) | Qualité Auto, Élevée, Économie, et son bouton dans les options. |
| [catalogue.ts](../src/vfx/catalogue.ts), [sons.ts](../src/vfx/sons.ts) | Recettes nommées (`effet('famille.nom')`), familles, palette de douze sons synthétisés. |
| [ecran.ts](../src/vfx/ecran.ts), [effets.css](../src/vfx/effets.css) | Ce qui appartient à l'écran : bandeau de but, plaque du combo d'équipe, carte de spéciale, jauge. |
| [calque/](../src/vfx/calque/) | Ce qui reste du calque 2D : bulles du public et craie d'entraînement. |

### Les cinq familles

| Famille | Fichiers | Contenu | Détail |
|---|---|---|---|
| Spéciales | `familles/speciales*.ts` | Quatre temps pour les 33 spéciales de champ (préparation, départ, vol, arrivée), sillage, semis et marque propres à chacune ; famille défensive à part pour les 11 gardiens | [specials.md](specials.md#effets), [passes](renders/effets/passes/speciales.md) |
| Jeu | `familles/jeu*.ts` | Sol de chaque stade, repères de passe, frappe puissante, poteau, barre, arrêt, tacles, interception, duel, cinq gestes, quatre petits combos, onze combos d'équipe, sortie, engagement, fin | [combos.md](combos.md), [passes](renders/effets/passes/jeu.md) |
| Buts | `familles/buts*.ts`, `net.ts`, `goalShow.ts` | Éclatement en quatre paliers derrière le ballon, confettis, glissade, tribune propre à chaque stade, filet selon la force du tir, variante de célébration commune aux deux appareils | [buts.md](buts.md), [filet.md](filet.md), [celebrations.md](celebrations.md), [passes](renders/effets/passes/buts.md) |
| Penalties | `familles/penalties.ts` | Tension, élan, frappe, arrêt aussi fort qu'un but, poteau, réception du plongeon | [penalty.md](penalty.md), [passes](renders/effets/passes/penalties.md) |
| Interface et son | `ecran.ts`, `effets.css`, `sons.ts`, `familles/interface.ts` | Une seule écriture pour bandeaux, carte, jauge et annonces ; bulles qui évitent ballon et joueurs ; douze sons mesurés dans le vrai mixage | [mixage.md](mixage.md), [sons.md](sons.md), [passes](renders/effets/passes/interface.md) |

Chaque famille a fait au moins trois passes jugées sur ses propres images ; le journal de chaque passe est dans [renders/effets/passes](renders/effets/passes/).

### Règles pour écrire un effet

- Un fichier de famille est pur : ni DOM, ni PlayCanvas, ni `Math.random`. Il lit le match, n'y écrit rien.
- Aucun objet, tableau ni fermeture créé dans `on` ou `frame` ; quantités toujours par `ctx.n()` (réglage de qualité) ; caméra et temps seulement par `ctx.feel`.
- Tout se déduit de ce que l'invité du Wi-Fi reçoit aussi. Le dernier tireur (`lastKicker`) et `comboResult` ne sont pas transmis : ne pas s'y fier.
- Les mots des sanctions restent hors des sources (`tests/tacles.test.mjs`).

## Caméra et temps

Un seul module secoue, resserre, fige ou ralentit pour les effets : [src/vfx/feel.ts](../src/vfx/feel.ts). Les familles demandent une intensité nommée, le module applique les limites. La règle : **le ralenti et l'arrêt des effets ne touchent que le rendu et le son, jamais l'horloge de la simulation, sauf là où le code du jeu le faisait déjà** (combo d'équipe, démonstrations).

### Intensités et limites

| | Légère | Moyenne | Forte | Limite |
|---|---:|---:|---:|---|
| Secousse (`shake`), trauma ajouté | 0,44 | 0,60 | 0,78 | amplitude = trauma² × 0,16 m, roulis ≤ 0,7°, éteinte en 0,28 s, **2 départs par seconde** |
| Resserrement (`punch`), part du champ | 1,4 % | 2,6 % | 4 % | 0,3 s ; un second resserrement reprend la valeur du premier, sans saut |
| Arrêt sur image (`stop`) | 2 images | 3 images | 5 images | à 60 Hz ; **1 par seconde** ; au rendu seulement |
| Éclair (`flash`) | — | — | — | 2 par seconde, à demander avant tout éclair additif large |

- **Vue de dessus** : secousse à 35 %, sans roulis. En 960 × 540, d'après le champ et la distance de chaque vue : une secousse forte déplace l'image d'un pixel en vue de dessus, de quatre en vue trois quarts (2,5 pour une moyenne, 1,4 pour une légère). Le décalage est une translation de la caméra : au plan de filet du but, à 3 m du ballon, la même secousse forte pèse une dizaine de pixels. C'est le sommet du jeu, et le seul plan rapproché.
- **Secousse dirigée** : `shake(force,droite,haut)` pousse la caméra une fois dans l'axe du choc (plan de l'image), puis la ramène en 0,24 s. Sans direction, bruit continu.
- **Secousse pilotée** : `drive(niveau,horloge)` suit une enveloppe venue d'ailleurs. Seule la réalisation des tirs au but s'en sert ; le départ compte dans la limite des deux par seconde.
- **Arrêt sur image** : l'image de la demande est rendue (c'est l'impact), les suivantes sont tenues. Pendant l'arrêt les effets attendent (`slow` vaut 0), la secousse et le resserrement aussi : ils se jouent à la reprise. La simulation continue : à la reprise le jeu a avancé de 2 à 5 pas. Un arrêt finit toujours, même si le pas de la scène est nul (13 images au plus).
- **« Réduire les effets »** : toutes ces demandes rendent faux. Les particules, les sillages et les sons restent.

### Qui secoue, zoome, ralentit ou fige

| Où | Quoi | Par `feel` ? | Pourquoi |
| --- | --- | --- | --- |
| Familles d'effets (`src/vfx/familles`) | Secousse, resserrement, arrêt sur image, éclair | **oui** | Seul chemin permis ; `tests/vfx-camera.test.mjs` vérifie qu'aucune famille ne touche la caméra, le rendu ni une horloge. |
| [vfx/index.ts](../src/vfx/index.ts) | Applique `feel.offset` à la caméra après le cadrage de la scène, rend « image à tenir » | **oui** | [scene.ts](../src/scene.ts) coupe alors `app.autoRender` pour cette image. |
| Arrêt d'un penalty, secousse | Enveloppe `(0,4 − 1,5 t)²` de [cinema.ts](../src/shootout/cinema.ts) pendant 0,27 s | **oui**, depuis cette refonte (`drive`) | L'ancienne `shake` de `direction.ts` écrivait dans la caméra sans limite ni vue stable, et valait 1,3 px au plus. Durée et enchaînement inchangés. |
| Arrêt d'un penalty, gel | Scène à pas nul pendant 60 à 75 ms | non | Mise en scène de la séance : le cinéma rejoue une **copie** du match, la simulation n'attend pas (`tests/shootout.test.mjs` P14). Les effets nés au contact restent dessinés pendant ce gel. |
| Arrêt d'un penalty, ralenti | Copie rejouée à 0,3 pendant 0,6 s, puis rattrapage | non | Idem. Les effets suivent ce pas : la famille « penalties » compte ses formes d'impact en temps réel. |
| Arrêt d'un penalty, zoom | Champ réduit de 8 % sur 0,66 s (`take.zoom`, scene.ts) | non | Idem. `feel.punch` s'ajoute par-dessus sans le remplacer. |
| Reprise au ralenti | Copie rejouée à 0,5 pendant 2 s, caméra latérale | non | Idem. Les effets rejouent, sans caméra, sans éclair, sans son. |
| Combo d'équipe | `dt × 0,6` pour la simulation, le son et la scène ([main.ts](../src/main.ts) 646) | non | Règle de jeu existante : c'est le seul endroit où le temps simulé ralentit. Les durées de `feel` s'y étirent d'autant (un arrêt fort y tient 8 images). |
| Frappe d'une spéciale | Resserrement de 2,3 % pendant 0,32 s (`specials/rays.ts`, 0.9.0) | **oui** après la refonte | Repris par la famille « spéciales » avec `punch`. |
| But | Caméra de filet, champ 39° → 33° en 0,69 s (scene.ts) | non | Plan de la mise en scène du but, pas un choc. L'arrêt sur image fort du but tient la dernière image d'avant ce plan, puis coupe. |
| Célébration | Caméra basse en orbite, champ fixe ([celebration.ts](../src/celebration.ts)) | non | Plan de caméra. La simulation n'y est pas ralentie : elle décompte 3,55 s au pas normal. |
| Relance, touche, ramasseur, vue de dessus | Zooms de cadrage (scene.ts, `returnCamera.ts`, `camera.ts`) | non | Cadrage du jeu. La secousse s'applique après eux. |
| Galerie « Voir le geste » | Match de démonstration avancé à 0,29, 0,35 ou 0,52 ([showcase.ts](../src/showcase.ts)) | non | Ralenti d'une simulation à part, hors match. |
| Entrée de séance et fin de match | Scène à pas nul pendant 0,4 s (main.ts 719) | non | Tenue du plan. Les effets n'avancent pas pendant ce temps. |
| Pause | Image copiée sur un canevas, rendu coupé ([pause.ts](../src/pause.ts)) | non | Interface. |
| Wi-Fi sur écran tactile | Rendu plafonné à 60 images par seconde (main.ts 636) | non | Débit, pas un effet. |

### Vérifié, et ce qui reste à corriger hors de ce module

- La suite d'états d'un match de deux minutes est identique avec des arrêts sur image forcés chaque seconde, sans arrêt, et sans effets du tout (`tests/vfx-camera.test.mjs`). L'invité du Wi-Fi reste donc synchrone : rien de ce qui part sur le réseau ne dépend d'un arrêt.
- Sur le banc (`camera-poteau`, `camera-but`), l'image de l'impact est rendue puis tenue 2 et 5 pas, et la reprise est nette. Le banc rend chaque image filmée ; ces deux moments refont la boucle du jeu.
- Corrigé à l'intégration : pendant une image tenue, `scene.ts` sort de `frame` dès que `vfx.frame` rend vrai. Ni la scène, ni le calque 2D, ni les repères HTML ne sont redessinés (le pointeur glissait de 6 px pendant un arrêt léger).
- Corrigé à l'intégration : l'option « Réduire les effets » n'est plus passée comme `quiet`. Elle coupe caméra, temps et éclairs, et garde particules, sillages et sons, comme le veut la direction.
- Corrigé à l'intégration : quand la réalisation des tirs au but affiche sa copie du match, les effets ne sont plus vidés (`moteur.ts` reconnaît le même ballon et le même score).
- Le banc de tournage ne rend pas une image tenue et n'y mesure pas la couverture du ballon : avant ce correctif, l'image d'avant l'impact était comparée à l'état d'après, d'où de fausses pointes à 60–98 % sur l'image du départ d'une spéciale.

<!-- fin caméra et temps -->
