# Recette de Petit Goal 0.2.0

Édition privée du 18 décembre 2026. Les contrôles ci-dessous portent sur la version installée dans le dossier du Bureau. Les réglages de présentation ont aussi été examinés au fil de la réalisation sur une copie de travail. Le [plan comparatif](references.md) relie les changements aux deux jeux observés.

## Résultats de compilation et de simulation

| Contrôle | Résultat |
| --- | --- |
| `npm run portable` sous Node 22.22.2 | Vérification TypeScript et compilation Vite réussies. Un HTML autonome de 16,03 Mo, deux GLB, vingt extraits MP3 dont dix-neuf utilisés et les notices de licences. |
| `PETIT_GOAL_SOAK=1 npm test` | 87 tests réussis, aucun échec, aucune omission. Un de ces tests exécute 180 matchs simulés de trois minutes sans entrée humaine. |
| Match | Trois niveaux, passes et interceptions, contrôle orienté, accélération, changement de joueur, deux formats de cage, frappes chargées, sorties, règles de victoire, séances et penalties isolés. [Mesures du moteur](simulation.md). |
| Tacles | Vérification des deux camps, de l’ordre des contacts et de 360 orientations. Un défenseur qui joue la balle garde le bénéfice d’un choc quasi simultané. La décision reste une règle du jeu à ajuster sur des situations contestées. |
| Bras et jambes | 121 instants de préparation de touche sur chaque ligne pour les deux paumes, avec une tolérance de 1 cm au bord du ballon. Tests sur les semelles du GLB, les virages et la reprise de course. L’élan du penalty est testé à 30, 60, 120 et 144 images par seconde simulées. |
| Filet | Mesures du déplacement des mailles au fond, au toit et sur les côtés, du retour au repos et de la remise à zéro au changement de cage. |
| Entrées | Événements de clavier, gâchettes et manettes virtuelles standard, perte de focus et contacts simultanés. Le test de recouvrement porte sur les deux côtés et le ballon. |
| Téléphone | Adresse Wi-Fi, sous-réseau, méthode HTTP, durée, code QR et refus de ressources autres que le jeu testés sans ouvrir de serveur sur le réseau local. |
| Atelier | Les dix boutons de pose sont vérifiés par `tests/workshop.test.mjs`. Une erreur où Frappe ouvrait la mise en jeu a été reproduite et corrigée. Le plan du tireur a été contrôlé à nouveau. |

La compilation sur le Bureau et celle de préparation ont donné la même empreinte SHA-256 pour le HTML autonome.

```text
50c30f3ddd136e8663853d05d7f8fd9130654e22c75b7ecfde07a8be5e37dc51
```

## Contrôles dans le navigateur

1. Ouvrir la version autonome via HTTP sur la boucle locale. Le menu montre le duel de Loïc et Aïcha, le logo, le niveau de pressing et le lien LN. Le son est coupé au chargement. Le sélecteur revient de Petit Goal à Mini Goal en un cran vers la gauche, sans option de développement.
2. Comparer le cadrage en trois quarts, la vue large, la vue de côté et l’éclairage de soirée. Le changement d’heure conserve les silhouettes sur le terrain. L’horizon et les lampadaires sont visibles en vue basse. Le chevron de passe et le marqueur jaune sont distincts.
3. Sur une fenêtre de 844 × 390, activer la disposition inversée et les grandes commandes. Passer en 390 × 844 et contrôler la séparation du score, des outils et des commandes. Après ajustement, reprendre la version autonome en 812 × 375, stick à gauche. Les boutons des deux passes supplémentaires se retirent hors possession. Les silhouettes et le ballon peuvent toujours passer sous les commandes, désormais translucides lors du recouvrement.
4. En Mini Goal, observer une sortie latérale, la balle tenue en position haute, le retour au jeu, l’appel « Ah, le poteau ! », la pause et le retour au menu.
5. Sur le serveur de développement du Mac, `?touche=face` puis Jouer conduit à la touche sur la ligne opposée. `?penos=1` puis Jouer ouvre la séance avec le gardien et les deux poteaux en vue. `?atelier=1` permet d’inspecter les poses sans minuterie. Le plan Glisse réunit la buteuse et ses deux partenaires. La pose Filet illustre le creux au point d’impact.
6. Une manette PlayStation a été signalée connectée par le navigateur pendant les essais. La coupure et la reconnexion, les gâchettes et la latence doivent encore être évaluées en conditions réelles. Les tests Xbox utilisent un périphérique simulé.

## Limites et prochain essai

- Les dimensions de navigateur ne reproduisent pas les performances, les encoches, le Bluetooth ou le multipoint d’un appareil physique. Le QR n’a pas été publié sur le réseau. Tester avec le [lanceur à la demande](telephone.md).
- La version autonome a été exécutée en HTTP local. L’ouverture directe par le protocole fichier n’a pas été confirmée dans ce navigateur.
- Les appels ont été montés et contrôlés séparément. Le niveau relatif de la voix, de la moto et de la foule sur de vrais haut-parleurs de téléphone reste à écouter.
- Les cheveux et les articulations sont stylisés. Les mèches sont entraînées par groupes. Le solveur de semelle gère le terrain, la collision de la balle conserve une portée simplifiée. Sur les grands virages, le pied d’appui peut se recaler.
- Les 180 simulations contrôlent la stabilité numérique. Jouer des parties avec des débutants et des habitués reste nécessaire pour juger le rythme des récupérations et la difficulté des pénos.
- La publication sur Internet, les droits de diffusion des prises, le jeu entre personnes distantes et les objectifs de performance sont repris dans la [feuille de route](feuille-de-route.md).
