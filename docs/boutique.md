# La boutique en POTO COINS

Première étape de la phase 4 du plan produit (monétisation responsable) : **aucun argent réel**. L’onglet **Boutique** du profil (accueil → bandeau du profil) rassemble tout ce qui se débloque dans le jeu : coiffures, couleurs de cheveux, visages, bandeau et ses couleurs, thèmes de la carte de résultat.

## Comment ça marche

- Chaque article a **un prix en POTO COINS** ou **un niveau à atteindre**, jamais les deux. Les POTO COINS se gagnent en jouant et avec les défis (voir le profil).
- **Essayer** met l’article sur l’avatar sans rien acheter ni enregistrer ; **Finir l’essai** ou la fermeture du profil l’efface. On peut essayer aussi les articles réservés à un niveau.
- **Acheter** se fait en deux temps (Acheter, puis Confirmer · prix), pour éviter un clic de trop. L’article acheté est porté tout de suite.
- Un article déjà acquis, trop cher ou réservé à un niveau ne débite jamais rien. Atteindre le niveau donne l’article sans payer.

## Principes de la stratégie, tenus

| Principe | Où |
| --- | --- |
| Pas d’avantage en match | Seuls l’apparence de l’avatar et le thème de la carte de résultat changent |
| Prix clairs | Prix fixes, affichés avant l’achat, et ce qu’il manque en pièces |
| Récompenses gratuites accessibles | Chaque niveau débloque des articles sans dépenser ; les couleurs et coiffures libres restent libres |
| Rien qui ressemble à un jeu d’argent | Aucun tirage au sort ni coffre : `tests/career.test.mjs` interdit `Math.random` dans la boutique |

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `src/career/unlocks.ts` | Prix et niveaux (`LOCKED`), catalogue (`shopItems`), état d’un article (`shopState`), achat (`buy`), port (`wear`) |
| `src/career/shop.ts` | L’écran : aperçu de l’avatar, articles par catégorie, boutons |
| `src/career/profile.ts` | L’onglet et les actions (essayer, acheter, porter) |

La boutique n’envoie rien au serveur. Seul un compteur anonyme d’achats par jour (`buy`, voir [la mesure](mesure.md)) permet de savoir si elle sert, sans jamais dire quel article ni à quel prix.

## Ce qui reste hors de portée tant que les indicateurs ne sont pas réunis

Le plan réserve la suite (achats avec de l’argent réel, pass saisonnier, tournois sponsorisés, partenariats) à une rétention validée, par exemple J7 au-dessus de 15 % et une communauté active dans plusieurs quartiers. Les achats réels demandent en plus un vrai compte, des conditions de vente, un contrôle des achats des mineurs et un moyen de paiement local (Orange Money, MTN MoMo, Wave) : c’est un chantier juridique à part entière.
