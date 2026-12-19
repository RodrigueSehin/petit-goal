# Petit Goal 0.9.0 · Bilan des dix étapes

18 décembre 2026 · [Jouer](https://petitgoal.lndev.me/) · [Commandes](commandes.md) · [Avant et après](renders/README.md) · [Relecture](relecture.md) · [Décisions](decisions.md)

Le match par défaut reste **La Santé**, trois joueurs de champ et un gardien par équipe. Le premier appui met le ballon en jeu. La caméra démarre au-dessus du terrain. Le son est actif au premier match et le navigateur mémorise ensuite le choix du joueur.

| Étape | État | Tests réussis | Preuve |
|---|---|---:|---|
| 1 · Référence | Fait | 340 | [Séries initiales](renders/README.md) sur le jeu de la révision `3a6cb64`. [200 tirs de référence](penalty-avant.csv). |
| 2 · Buts | Fait | 343 | [20 cages mesurées](buts.md), profondeur au sol de 2,08 m pour les grands buts. [Quatre vues par ville](renders/buts/). |
| 3 · Gardien | Fait | 350 | [71 puis 148 arrêts](penalty.md) sur les mêmes 200 tirs avec la bonne lecture. À 65 % de puissance, 71 % d’arrêts avec le bon choix et 3 % à l’opposé. |
| 4 · Penalty | Fait | 351 | [Visée et dix duels](renders/penalty/apres/). Pose, recul, alternance de vues et parade. 50 séances synchronisées avec 150 ms dans chaque sens. |
| 5 · Gestes et défense | Fait | 374 | [Cinq gestes](renders/gestes/apres/), 681 réussites sur 1 000 essais. [Sélection](changement-joueur.md) de 11 à 20 choix conformes sur 20. [Guide](renders/commandes/apres/). |
| 6 · Quartiers et sorties | Fait | 384 | [Dix rues](renders/passants/), 300 cas dirigés. Sur [749 sorties](ramassage.md), 71 récupérées par le joueur et 678 par les enfants. |
| 7 · Caméra et pause | Fait | 389 | [Vue de dessus](renders/camera/apres/), match figé, six ou huit fiches. [Six largeurs vérifiées](renders/pause/apres/) avec et sans gardien. |
| 8 · Partage | Fait | 398 | [Métadonnées et aperçus](seo.md), [kit bilingue](../brand/README.md), affiche de 1 200 × 630. |
| 9 · Combos, gardiens et célébrations | Fait | 412 | [4 combos courts et 11 collectifs](combos.md), [11 spéciales de gardien](specials.md), [27 leçons](renders/combos/apres/lecons/) sur trois supports simulés. [200 buts](renders/celebrations/apres/) sans gardien dans le plan du trio. |
| 10 · Recette complète | Non fait | 412 | [Mesures sur Mac](frequences-09.json) et relecture validées. Le seuil de 60 images/s reste à mesurer sur téléphone physique. |

Chaque ligne inclut la vérification TypeScript et une campagne de 180 matchs. La dernière exécution de `npm test` compte 412 réussites, zéro échec et zéro test ignoré. Les séquences collectives sont devenues disponibles dans 127 matchs sur 180, toutes après 60 % du temps. Sur 10 000 relances de gardien vers la cage vide, aucune n’a marqué.

## Contrôles et limites

- **Performances.** Sur les dix stades avec Chromium et Metal sur Mac, 119,98 à 120,03 images/s en 1 440 × 900 et 119,99 à 120,03 en émulation tactile 844 × 390. Après 30 images de chauffe par essai, 600 intervalles de rendu ont été mesurés par configuration. Sur les 12 000 intervalles, aucun ne dépasse 25 ms et le 95ᵉ centile le plus élevé est de 9,2 ms. L’émulation reprend la taille d’écran et les entrées tactiles sur le GPU du Mac. Pour valider la dernière étape, ouvrir [le compteur intégré](https://petitgoal.lndev.me/?mesure=1&particules=24) sur un téléphone, jouer au moins deux minutes à huit dans chaque stade et relever le débit et le 95ᵉ centile des temps d’image. Le compteur reste local.
- **Fichier autonome.** `npm run portable` puis `node scripts/controle-portable.mjs` vérifient le lancement, la pause, les huit fiches et la reprise sans accès réseau à 1 280 × 800, 844 × 390 et 390 × 844. Les commandes PS5 et Xbox ont été simulées. Le ressenti sur manette physique reste à contrôler.
- **Tribunes.** [150 répliques, 15 voix](sons.md), 1 568 crédits ElevenLabs pour cette version. Total du projet de 1 968 sur 2 000. Les accents régionaux et certaines exclamations méritent encore une écoute locale.
- **Livraison.** Neuf commits dans le premier envoi, puis un dernier pour la recette. Les deux joueurs doivent charger la même version du [protocole réseau](reseau.md). Les essais sur deux appareils réels et le service d’invitations en production restent hors de ce lot.
