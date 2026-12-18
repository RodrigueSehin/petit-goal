# Éclairage de Petit Goal

Révision 0.5.1 du 18 décembre 2026. Le bouton de lumière appelle `timeOfDay(dusk)`. La valeur vraie conserve le nom interne `dusk` des préférences enregistrées et sélectionne la nuit.

## Passer du jour à la nuit

La touche **N** ou le bouton lune ou soleil lance la transition depuis l’accueil ou pendant la partie. Le choix est manuel. Le jeu enregistre la destination et la charge immédiatement à la prochaine ouverture. Un nouvel appui inverse le trajet depuis le point atteint, même en plein crépuscule. Le score, le contrôle et le chronomètre du match suivent leur cours normal.

[twilight.ts](../src/twilight.ts) fait évoluer le temps de 0 à 1 en 3,2 s, ou 0,5 s avec la préférence système de réduction des animations. La progression ralentit aux deux extrémités. Le poids de la lumière ambrée, `4 × nuit × (1 − nuit)`, atteint son maximum à mi-chemin. Les ombres s’allongent, le ciel et la brume prennent des tons de pêche. Le bouton et le voile du menu utilisent la même commande de changement d’heure. Les lampes et les fenêtres commencent à s’éclairer à 35 % du mélange nocturne. Les lucioles suivent à 64 %. À l’aube, elles s’éteignent en premier.

## Le ciel

[src/sky.ts](../src/sky.ts) prépare au chargement deux panoramas de 2 048 × 400 pixels. Le jeu les dessine localement sur un cylindre de 57 m de rayon. Une graine fixe conserve la même silhouette de nuages, de toits et de collines au changement d’heure. Le matériau du ciel mélange les deux panoramas dans une seule passe et rehausse la teinte des nuages à mi-parcours. Le quartier est rendu une seule fois par image. Les deux cartes et leurs niveaux de détail représentent environ 8,3 Mio de mémoire graphique en RGBA 8 bits.

Les cumulus combinent un socle étiré et des lobes arrondis de plusieurs tailles. Trois fréquences de bruit érodent leurs bords. La pente du relief et la distance au soleil déterminent les tons crème et les ombres bleutées. La nuit conserve les volumes sous un ciel cobalt et violet, avec une bande corail basse. Les étoiles sont écartées du disque lunaire et des nuages les plus opaques. Des variations de teinte dessinent les reliefs de la lune. Les quatre lignes de collines comprennent des toitures et des points de lumière.

Le champ de vision détermine la portion de ciel visible. Une caméra haute orientée vers la pelouse peut masquer la lune ou le soleil derrière les bâtiments. Le panorama et ses astres restent fixes dans le quartier.

## Le terrain et les joueurs

Le matériau des joueurs reçoit aussi un léger reflet bleu sur les contours et un éclairage indirect de nuit. Les barres claires bénéficient d’une faible émission. La lumière principale est la seule à calculer une carte d’ombres. L’éclairage secondaire aide à lire les silhouettes, tandis que les lampes de proximité apportent des touches chaudes aux abords du terrain.

| Paramètre | Jour | Nuit |
| --- | --- | --- |
| Source principale | `#ffe2b6` à 1,67 | `#74bdff` à 0,63 |
| Intensité des ombres | 0,78 | 0,81 |
| Éclairage secondaire | `#deeaff` à 0,41 | `#a3cdff` à 0,26 |
| Lumière ambiante | `#a8b1c7` | `#364c78` |
| Brume linéaire | `#ffe4c2` de 30 à 76 m | `#273460` de 17 à 66 m |

Une première vérification en vue de match a révélé une pelouse de nuit trop proche du jour. La deuxième passe a réduit la principale de 1,04 à 0,63 et refroidi la lumière secondaire. Le contraste entre les maillots et la visibilité du ballon sont à contrôler aussi sur un téléphone avec une luminosité d’écran faible.

## Les fenêtres, la boutique et les lucioles

[src/lanterns.ts](../src/lanterns.ts) reprend les repères de [scripts/neighborhood.py](../scripts/neighborhood.py). Les neuf maisons proches utilisent leur largeur, profondeur, rotation et nombre d’étages. Les vitrages lumineux sont placés entre le verre et les grilles. Une partie reste éteinte pour garder de la variation. Les trois ampoules de rue suivent les positions de `pole()`. Sept ampoules pendent sous l’auvent de Chez Mado.

Le calcul applique d’abord la rotation et la translation de `frame()`. Une position Blender obtenue en mètres devient `[x × blockX, z, −y × blockZ]` dans le jeu. Vérifier les appels à `house()`, `win()`, `boutique()` et `pole()` après chaque déplacement dans Blender. Ces repères sont transcrits dans le code et ne se mettent pas à jour automatiquement à partir du GLB.

La nuit ajoute deux maillages au quartier. Le premier regroupe les vitres et les ampoules en 312 triangles. Le second utilise 140 triangles pour les dix halos et soixante lucioles. Les halos s’orientent face à la caméra et conservent le test de profondeur. Les lucioles suivent la bordure extérieure du grand terrain. Leurs phases indépendantes décalent les variations de lumière et de hauteur. L’option système de réduction du mouvement fige leur déplacement et leur scintillement.

Cinq sources ponctuelles sans ombre éclairent localement les trois lampadaires et la boutique. Ce choix évite cinq calculs d’ombres supplémentaires. La lumière peut traverser un obstacle proche. Le jour désactive cet ensemble et suspend la mise à jour de ses sommets.

## Vérifications

- Les [tests de transition](../tests/twilight.test.mjs) comparent les teintes à 30, 60 et 120 Hz, l’ordre d’allumage, la reprise en sens inverse, la préférence mémorisée et le passage en mode réduit.

- Compilation TypeScript avec `./node_modules/.bin/tsc --noEmit`.
- Contrôle des couleurs et des silhouettes des deux panoramas avant les détails du relief urbain.
- Essai hors écran avec le périphérique de test `NullGraphicsDevice` de PlayCanvas. Après 150 mises à jour et une rotation de caméra, le maillage fixe conserve 404 sommets et le maillage animé 280. Toutes les coordonnées sont finies et les indices sont valides. Ce contrôle vérifie la géométrie, sans mesurer la cadence graphique.
- Deux cycles jour puis nuit sur ce même périphérique confirment que la couleur de la brume, l’intensité de la source principale et l’activation des lampes reviennent à leurs valeurs attendues.
- À chaque changement de décor, comparer l’accueil, les deux buts et l’axe du terrain dans les deux éclairages. Vérifier que les grilles masquent les vitres, que les figurants passent devant les halos et que la pelouse conserve assez de contraste pour lire la balle.
