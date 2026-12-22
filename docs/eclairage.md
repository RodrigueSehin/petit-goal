# Éclairage de Petit Poto

Le réglage **Moment de la journée** propose **Jour**, **Après-midi** et **Nuit**. La clé `pg.light` accepte `day`, `afternoon` et `dusk`. Les anciens choix restent valables.

## Passer du jour à la nuit

Depuis l’accueil ou en match, appuie sur **N** ou touche l’icône de lumière pour passer au moment suivant. Sur manette, clique sur le pavé tactile de la DualSense ou appuie sur **Affichage** (View) sur Xbox. Ce raccourci dépend de la détection de la manette et du bouton par le navigateur. Le clic du stick gauche reste libre pour éviter un changement d’heure involontaire en pleine course. Le clic du stick droit sert à prendre le gardien en défense.

Tu peux aussi choisir directement l’une des trois lumières dans **Commandes → Réglages**. Les transitions reprennent depuis la couleur affichée, même si tu changes d’avis en cours de route. La coupe fixe son éclairage au début de chaque tour. Un changement en coupe vaut pour ce match et conserve ton réglage habituel à l’accueil.

[twilight.ts](../src/twilight.ts) fait évoluer le temps de 0 à 1 en 3,2 s, ou 0,5 s avec la préférence système de réduction des animations. La progression ralentit aux deux extrémités. Le poids de la lumière ambrée, `4 × nuit × (1 − nuit)`, atteint son maximum à mi-chemin. Les ombres s’allongent, le ciel et la brume prennent des tons de pêche. Le bouton et le voile du menu utilisent la même commande de changement d’heure. Les lampes et les fenêtres commencent à s’éclairer à 35 % du mélange nocturne. Les lucioles suivent à 64 %. À l’aube, elles s’éteignent en premier.

## Le ciel

[src/sky.ts](../src/sky.ts) prépare au chargement deux panoramas de 2 048 × 400 pixels. Le jeu les dessine localement sur un cylindre de 57 m de rayon. Une graine fixe conserve la même silhouette de nuages, de toits et de collines au changement d’heure. Le matériau du ciel mélange les deux panoramas dans une seule passe et rehausse la teinte des nuages à mi-parcours. Le quartier est rendu une seule fois par image. Les deux cartes et leurs niveaux de détail représentent environ 8,3 Mio de mémoire graphique en RGBA 8 bits.

Les cumulus combinent un socle étiré et des lobes arrondis de plusieurs tailles. Trois fréquences de bruit érodent leurs bords. La pente du relief et la distance au soleil déterminent les tons crème et les ombres bleutées. La nuit conserve les volumes sous un ciel cobalt et violet, avec une bande corail basse. Les étoiles sont écartées du disque lunaire et des nuages les plus opaques. Des variations de teinte dessinent les reliefs de la lune. Les quatre lignes de collines comprennent des toitures et des points de lumière.

Le champ de vision détermine la portion de ciel visible. Une caméra haute orientée vers la pelouse peut masquer la lune ou le soleil derrière les bâtiments. Le panorama et ses astres restent fixes dans le quartier.

## Le terrain et les joueurs

Le matériau des joueurs reçoit aussi un léger reflet bleu sur les contours et un éclairage indirect de nuit. Les barres claires bénéficient d’une faible émission. La lumière principale est la seule à calculer une carte d’ombres. L’éclairage secondaire aide à lire les silhouettes, tandis que les lampes de proximité apportent des touches chaudes aux abords du terrain.

Les valeurs suivantes correspondent à Chez Mado. Chaque lieu conserve sa propre teinte de jour.

| Paramètre | Jour | Après-midi | Nuit |
| --- | --- | --- | --- |
| Source principale | `#ffe2b6` à 1,67 | `#ffb372` à 1,38 | `#85c6ff` à 0,83 |
| Intensité des ombres | 0,78 | 0,74 | 0,62 |
| Éclairage secondaire | `#deeaff` à 0,41 | `#ffd7ab` à 0,52 | `#c2deff` à 0,40 |
| Lumière ambiante | `#a8b1c7` | `#ad9296` | `#475e8c` |
| Brume linéaire | `#ffe4c2` de 43 à 121 m | `#ffa477` de 40,5 à 113,5 m | `#273460` de 38 à 106 m |

La nuit, le reflet sur les panneaux clairs du [ballon](../src/pitch.ts) aide à le suivre jusque dans l’ombre du porteur. L’éclairage d’appoint augmente sans éclaircir le ciel. Le passage de jour à après-midi prend 1,6 s, celui d’après-midi à nuit aussi.

## Pluie fine

Chaque match a 35 % de chances de connaître une seule [averse](../src/rain.ts). Quatre averses sur cinq commencent entre 60 et 100 secondes de jeu. Les autres commencent entre 10 et 36 secondes. La durée totale de 15 à 29 secondes au chrono comprend 3,5 secondes d’apparition et 4 secondes de disparition. Le terrain conserve sa physique. [Les flaques de Douala](stades.md) restent présentes même par temps sec.

La pluie suit le terrain en 3D avec un maximum de 840 gouttes sur ordinateur, 360 sur mobile ou en qualité basse et 120 en effets réduits. Les gouttes passent derrière les joueurs et se fondent à proximité de la caméra. L’entraînement, les démonstrations, les tirs au but et les célébrations restent dégagés. En réseau, la session et la manche donnent le même horaire aux deux joueurs. Les [tests](../tests/rain.test.mjs) vérifient le tirage sur 10 000 graines, les fondus et les limites de rendu.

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
- À chaque changement de décor, comparer l’accueil, les deux buts et l’axe du terrain dans les trois éclairages. Vérifier que les grilles masquent les vitres, que les figurants passent devant les halos et que la pelouse conserve assez de contraste pour lire la balle.
