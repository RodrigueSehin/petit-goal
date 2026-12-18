# Petit Goal 0.6.0

**18 décembre 2026 · Football de quartier**

Ouvrir **Équipes et terrain**, faire défiler les équipes puis les villes. À gauche du nom du terrain, l’aperçu provient de la caméra du jeu. Comparer Chez Mado à Yaoundé, Camp TSF à Douala et les chutes de la Lobé à Kribi. Le bouton **Valider** mémorise les choix sur cet appareil. La règle **La Santé** est sélectionnée à la première ouverture.

**2J** propose de s’affronter ou de jouer ensemble contre l’IA. Consulter [le guide des connexions](reseau.md) pour les touches, les lanceurs Wi-Fi, l’échange des codes et les essais matériels. **Commandes** contient les trois volumes. Le son reste désactivé au démarrage.

## Suivi du cahier des charges

| Lot | État vérifié | Reste à vérifier ou produire |
| --- | --- | --- |
| 0 · Mesures de départ | Version, constantes, modèle d’origine, 24 graines, séquence technique de 10 s | Mesures sur téléphone physique et captures comparables en match |
| 1 · Squelette | 8 armatures Blender, poids normalisés et 24 primitives pour le groupe initial | Continuité de toutes les coutures en poses extrêmes et comparaison visuelle exhaustive |
| 2 · Clips | 5 cycles originaux exportés à 60 Hz dans un GLB commun | Transfert de prises Mixamo, NLA et catalogue complet de gestes |
| 3 · Graphe | 5 allures dans le graphe PlayCanvas avec vitesse bornée et calage de phase | Étendre les transitions du graphe aux actions qui restent procédurales |
| 4 · Correction des poses | Appuis, chevilles, buste et regard. Continuité mesurée sur les pistes des allures | Contrôler les sauts d’angles sur le squelette entier en match |
| 5 · Actions | 90 départs de frappe de LN à chacune des cadences 30, 60 et 120 Hz. Tests de passe, touche, célébration et conduite | Étendre le contrôle géométrique des frappes aux 44 profils |
| 6 · Tissus | Deux pans, manches et shorts pilotés par ressorts amortis | Transfert complet des poids des coques et collisions du tissu en gros plan |
| 7 · Performances | Trois GLB de 4 725 924 octets au total, enveloppe fixe et mesure sur 120 s | 60 i/s sur un Android de milieu de gamme pendant deux minutes |
| 8 · Captures de quartier | **En attente des vidéos de LN** | Filmer les gestes de vrais joueurs à Biyem-Assi avec leur accord |
| §8 · Pieds | Sur 8 personnages, quatre séquences à 60 Hz. Vitesse moyenne maximale de 1,438 cm/s sur les pointes en contact | Contrôle sur la géométrie finale dessinée par le GPU |
| §9 · Gardien | 99 arrêts à deux mains sur 100 au seuil de 18 cm, 100 à une main au minimum, 45 prises sur 45. Grand terrain et pénos. Petit Goal et Mini Goal sans gardien courant | Réception sur le flanc, pas croisés et captures spécialisées |
| §10 · Expression | 11 formes de bouche et repères pour les 20 prises locales, 19 exploitées en jeu | Contrôle image par image, mâchoire et regard indépendants |
| §11 · Cheveux | 12 familles de coupes avec amplitudes et ressorts | Flexion et collision de chaque mèche, cartes de cheveux |
| §12 · Tacles | 15 décisions fixes, 500 approches géométriques puis 500 décisions IA, avantage, coup franc, pénalty et cartons | Affiner les contacts aux chevilles, les chutes directionnelles et les glissades. Le geste à deux jambes est reconnu par la règle mais ne fait pas partie des commandes |
| §13 · Référence | [Étude des mouvements](references.md) et séquence comparative calculée avec les poses du jeu | Captures du rendu GPU sur plusieurs appareils |
| §14 · Équipes | [11 équipes et 44 profils](equipes.md), 110 confrontations distinctes, tenues de rechange et prénoms conservés | Vérification des noms si exploitation commerciale |
| §15 · Terrains | [10 lieux](stades.md), 40 couples lieu et règle simulés, 60 changements de décor sans erreur dans le test sans GPU. Deux terrains vérifiés en WebGL mobile simulé | Contrôle visuel sur tous les appareils, jour et nuit |
| §16 · Voix | [Ambiances et journal des crédits](sons.md). Aucun crédit dépensé dans cette version | Les 10 packs régionaux attendent un accès API. Offre inconnue. [Une offre gratuite limite l’usage à des fins non commerciales](https://elevenlabs.io/terms-of-use) |
| §17 · Deux joueurs | Clavier, manettes, tactile, salon WebSocket et codes WebRTC. Tests locaux et simulations de délais et de pertes | Essais de deux téléphones réels, compatibilité des navigateurs, des réseaux et des manettes |
| §18 · Chargement | Réception réelle des octets, ville, ballon, silhouette et mouvement réduit. Aperçu des terrains et nouveaux surnoms | Chronométrer le premier rendu sur Android |

## Refaire les vérifications

```sh
npm ci
npm run portable
PETIT_GOAL_SOAK=1 PG_LOOPBACK=1 npm test
```

La dernière commande ouvre temporairement deux ports de test sur la boucle locale. La campagne longue joue 180 matchs. Le test de référence rejoue deux séries de 24 matchs, avec et sans déclenchement du geste de tacle. Le test de positions vérifie les mesures sur la géométrie source. La [fiche des appuis](mesure-appuis.md) détaille la méthode. Les [décisions](decisions.md) expliquent ce qui change pour l’arbitre et pour le rendu.
