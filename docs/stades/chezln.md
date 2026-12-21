# Chez LN · Yaoundé

La lumière de référence évoque 16 h 45 dans ce quartier fictif. Les deux formats de terrain partagent la même terrasse. Chez LN accueille les matchs en mode La Santé par défaut. L’entraînement reste dans la cour de Mado.

**Palette** `#143748` · `#08887f` · `#c75a39` · `#ffb83f`

**Matières** — herbe rase, terre cuite, verrière et aluminium peint.

**Ambiance sonore** — un carillon et les bruits de la rue accompagnent les tribunes. **Langue** — les quatre terrains de Yaoundé partagent les quinze répliques existantes en français camerounais.

## Trois signatures

- Atelier vitré entre un étal de fruits et un kiosque à boissons, avec un vendeur de chaque côté de l’entrée.
- Toits étagés entre deux crêtes au-delà de la terrasse.
- Pelouse tondue en chevrons et monogramme LN ton sur ton dans le rond central.

## Cinq animations

- Ventilateurs sous la pergola et flammes de tissu au vent.
- Papillons au-dessus des jardinières.
- Cycliste sur son vélo turquoise derrière les spectateurs.
- Chien fauve sur la terrasse et chien brun dans la rue.
- Passante sur le trottoir de la colline et moto orange en contrechamp.

## Pancartes

Travora et Travora Books encadrent la terrasse. Tchope marque le kiosque à boissons. La plus petite pancarte, Shadcn Pages, se trouve à l’extrémité gauche, près des arbres.

Les quatre logos viennent du [portfolio de LN](https://lndev.me/en/projects). Le [script de fabrication](../../scripts/terrace-signs.mjs) lit les fichiers de [art/chez-ln](../../art/chez-ln/) et réunit les quatre pancartes dans une [texture locale](../../public/chez-ln.webp) de 512 × 512 pixels. La version autonome embarque aussi cette texture.

Pour régénérer les pancartes, installe les dépendances avec `npm ci`. Installe ensuite Chromium avec `npx playwright-core install chromium` ou indique le chemin du navigateur dans `CHROME_PATH`. Lance `node scripts/terrace-signs.mjs` à la racine du projet.

[Planche de repérage](chezln/README.md) · [Implantation](../../src/stadiumLayers.ts) · [Trajets](../../src/routes/chezln.ts) · [Bordures](../../src/fonds/chezln.ts)
