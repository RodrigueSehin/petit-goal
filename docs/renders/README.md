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
