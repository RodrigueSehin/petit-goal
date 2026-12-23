# Référencement et partage de Petit Poto

## Une adresse publique

La constante [`SITE_URL`](../src/site.ts) vaut [https://petit-goal-flax.vercel.app/](https://petit-goal-flax.vercel.app/), barre oblique finale comprise. Le dossier de publication et la condition d’origine des statistiques confirment ce domaine. À la vérification du 18 décembre 2026, Vite emploie une base relative, `package.json` ne fixe aucun autre hôte et le dépôt n’a ni `vercel.json`, ni `CNAME`, ni workflow de déploiement prescrivant une autre adresse.

Le menu et les seize stades occupent la même page. Les paramètres de mode, les outils de développement et les invitations privées par fragment ne créent pas de page publique supplémentaire. Le plan de site ne contient donc que l’accueil. Aucun lien de partage public ne cible un stade particulier. Une seule affiche française est publiée, avec un exemplaire anglais dans le [kit de marque](../brand/README.md).

## Ce que le site livre

Le [greffon Vite](../scripts/brand/site.mjs) complète l’en-tête de [la page](../index.html) à la compilation. Le HTML contient déjà le titre, la langue, la description, l’adresse canonique, la couleur du thème, la fenêtre d’affichage, les icônes, les balises Open Graph et la grande carte X. Un bloc JSON-LD décrit le jeu, son éditeur LN, ses plateformes et ses modes pour une ou deux personnes. La lecture de ces informations ne nécessite pas d’exécuter le jeu.

Vite écrit `robots.txt`, `sitemap.xml`, `site.webmanifest` et `partage.jpg` dans `dist/`. Le manifeste référence quatre PNG de 192 et 512 px, en version ordinaire et adaptative. L’icône Apple mesure 180 px. L’onglet garde l’étoile en SVG ou en ICO de 16, 32 et 48 px. Le fichier autonome incorpore le SVG et retire les liens de chargement d’icônes et de manifeste pour rester utilisable hors ligne.

## Reproduire les visuels

Avec Node 22.22.2 et les dépendances installées par `npm ci`, lancer les commandes à la racine du dépôt.

1. Après une modification de scène, de personnage ou de typographie, lancer `npm run brand`. Cette commande reconstruit les 49 fichiers du kit, leur inventaire, les icônes publiques et les éléments de composition de [scripts/brand](../scripts/brand/). Elle utilise Chromium via Playwright. S’il manque, lancer `npx playwright-core install chromium` ou définir `CHROME_PATH` sur l’exécutable local.
2. Lancer `npm run build` pour publier. [Le même générateur](../scripts/brand/posters.mjs) recompose le JPEG à chaque compilation à partir de la scène de Chez Mado, du logo SVG actuel et du lettrage en Permanent Marker. Ces éléments sont versionnés afin de construire le site sans navigateur ni WebGL sur l’hébergeur. Les captures et les bannières du kit restent hors de `dist/`.
3. Lancer `npm run seo:preview` pour reconstruire le site et ouvrir ensuite `portable/Apercu-partage.html`. Cette page relit le HTML compilé et intègre les images locales correspondant aux balises de WhatsApp, Facebook, X et LinkedIn. Aucune requête ne part vers les réseaux. Ce sont des simulations, le rendu final dépend aussi des versions d’application et de leurs caches.
4. Lancer `npm run brand:review` pour reconstruire ces aperçus et produire la planche complète, ses trois sections et les aperçus ordinateur et téléphone dans `portable/marque/`.
5. Lancer `node --experimental-strip-types --test tests/seo.test.mjs` ou `npm test`. Les tests SEO reconstruisent le site dans un dossier temporaire. Ils vérifient les balises, les dimensions réelles, les poids, le manifeste, les fichiers d’indexation, les deux langues, le JSON-LD et les cartes locales.

Les douze captures sont extraites du canevas de parties simulées à 120 Hz en vue de dessus. Pour les affiches, le même moteur place le duel devant l’enseigne de Chez Mado. Un deuxième angle, plus large, garde les deux joueurs et le ballon dans le bandeau YouTube. Toute correction passe par les scripts.

## Formats et références

Contrôles du 18 décembre 2026. Les dimensions indiquent la largeur puis la hauteur en pixels.

| Support | Livré | Vérification |
| --- | --- | --- |
| Partage | 1200 × 630 | JPEG inférieur à 300 000 octets, marge utile de 60 px. [Meta](https://developers.facebook.com/docs/sharing/best-practices/) recommande au moins 1080 px de large. [LinkedIn](https://www.linkedin.com/help/linkedin/answer/a521928) demande au minimum 1200 × 627. |
| [X](https://help.x.com/en/managing-your-account/common-issues-when-uploading-profile-photo) | 1500 × 500 | Dimensions recommandées pour l’en-tête. |
| [YouTube](https://support.google.com/youtube/answer/10456525?hl=fr) | 2560 × 1440 | Zone sûre officielle de 1235 × 338 au format minimal de 2048 × 1152. La planche montre une coupe centrée de 1542 × 422, légèrement resserrée après mise à l’échelle. |
| [Facebook](https://fr-fr.facebook.com/business/learn/lessons/facebook-creator-page) | 851 × 315 | Couverture de page en JPEG de moins de 100 000 octets. |
| [Instagram](https://business-auth.facebook.com/business/ads-guide/update/carousel/instagram-feed/outcome-sales?locale=en_GB) | 1080 × 1080 | Format carré du guide Meta pour les carrousels du fil. |
| [Story Instagram](https://en-gb.facebook.com/business/ads-guide/update/carousel/instagram-story/outcome-engagement/pixel) | 1080 × 1920 | Format vertical 9/16 retenu pour le kit, conforme au minimum du carrousel Story. Les [publicités à image unique](https://en-gb.facebook.com/business/ads-guide/update/image/instagram-story/traffic?locale=en_GB) ont une recommandation distincte de 1440 × 2560. |
| [Capsules de boutique](https://partner.steamgames.com/doc/store/assets/standard) | 616 × 353 et 920 × 430 | Les deux formats promotionnels demandés ont leur accroche localisée. Steamworks indique actuellement 1232 × 706 pour sa capsule principale et 920 × 430 pour l’en-tête. Une soumission Steam demanderait aussi d’enlever l’accroche. |

## Contrôle de la version 0.9

La dernière construction produit un JPEG de 253 858 octets à 1 200 × 630. Voir [l’ancien aperçu](renders/partage/avant/partage.png), les nouveaux aperçus [ordinateur](renders/partage/apres/apres.png) et [téléphone](renders/partage/apres/apres-mobile.png) et [la planche du kit](renders/partage/apres/planche.jpg). Les cartes ont été simulées localement. Les services externes peuvent conserver une version en cache.
