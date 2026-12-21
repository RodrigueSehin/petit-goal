# Chez DJESS · Cocody

La lumière de référence évoque 16 h 45 dans ce quartier fictif de Cocody. Les deux formats de terrain partagent la même terrasse. Chez DJESS accueille les matchs en mode La Santé par défaut. L’entraînement reste dans la cour de Tantie Adjoua.

**Palette** `#143748` · `#08887f` · `#c75a39` · `#ffb83f`

**Matières** — herbe rase, terre cuite, verrière et aluminium peint.

**Ambiance sonore** — un carillon et les bruits de la rue accompagnent les tribunes. **Langue** — jeu de répliques propre en français ivoirien (`fr-CI`), avec Cocody scandé. Textes de travail, à faire relire par des locuteurs ; le chœur est synthétisé.

## Trois signatures

- Maison-atelier vitrée entre un étal de fruits et un kiosque à boissons, avec un vendeur de chaque côté de l’entrée.
- Toits étagés entre deux crêtes au-delà de la terrasse.
- Pelouse tondue en chevrons et monogramme DJ ton sur ton dans le rond central.

## Cinq animations

- Ventilateurs sous la pergola et flammes de tissu au vent.
- Papillons au-dessus des jardinières.
- Cycliste sur son vélo turquoise derrière les spectateurs.
- Chien fauve sur la terrasse et chien brun dans la rue.
- Passante sur le trottoir de la colline et moto orange en contrechamp.

## Pancartes

Garba Express et Alloco Bar encadrent la terrasse. Bissap Frais marque le kiosque à boissons. La plus petite pancarte, Coiffure Awa, se trouve à l’extrémité gauche, près des arbres. Les noms sont fictifs.

Les quatre pictogrammes sont des dessins originaux dans [art/chez-djess](../../art/chez-djess/). Le [script de fabrication](../../scripts/terrace-signs.mjs) les réunit en quatre pancartes dans une [texture locale](../../public/chez-djess.webp).

Pour régénérer les pancartes, installe les dépendances avec `npm ci`. Installe ensuite Chromium avec `npx playwright-core install chromium` ou indique le chemin du navigateur dans `CHROME_PATH`. Lance `node scripts/terrace-signs.mjs` à la racine du projet.

[Planche de repérage](chezln/README.md) · [Implantation](../../src/stadiumLayers.ts) · [Trajets](../../src/routes/chezln.ts) · [Bordures](../../src/fonds/chezln.ts)
