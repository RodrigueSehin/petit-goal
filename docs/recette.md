# Recette de Petit Goal 0.4.0

Édition privée du 18 décembre 2026. Les contrôles ci-dessous portent sur la version installée dans le dossier du Bureau. Les réglages de présentation ont aussi été examinés au fil de la réalisation sur une copie de travail. Le [plan comparatif](references.md) relie les changements aux deux jeux observés.

## Résultats de compilation et de simulation

| Contrôle | Résultat |
| --- | --- |
| `npm run portable` sous Node 22.22.2 | Vérification TypeScript et compilation Vite réussies. Un HTML autonome de 16,73 Mo, deux GLB, vingt extraits MP3 dont dix-neuf utilisés et les notices de licences. |
| `PETIT_GOAL_SOAK=1 npm test` | 135 tests réussis, aucun échec, aucune omission. Un de ces tests exécute 180 matchs simulés de trois minutes sans entrée humaine. |
| Match | Trois niveaux, passes et interceptions, contrôle orienté, accélération, changement de joueur, trois formats de cage, frappes chargées, sorties, règles de victoire, séances et penalties isolés. [Mesures du moteur](simulation.md). |
| Tacles | Vérification des deux camps, de l’ordre des contacts et de 360 orientations. Un défenseur qui joue la balle garde le bénéfice d’un choc quasi simultané. La décision reste une règle du jeu à ajuster sur des situations contestées. |
| Bras et jambes | 121 instants de préparation de touche sur chaque ligne pour les deux paumes, avec une tolérance de 1 cm au bord du ballon. Tests sur les semelles du GLB, les virages et la reprise de course. L’élan du penalty est testé à 30, 60, 120 et 144 images par seconde simulées. |
| Filet | Mesures du déplacement des mailles au fond, au toit et sur les côtés, du retour au repos et de la remise à zéro au changement de cage. |
| Entrées | Événements de clavier, gâchettes et manettes virtuelles standard, perte de focus et contacts simultanés. Le test de recouvrement porte sur les deux côtés et le ballon. |
| Téléphone | Adresse Wi-Fi, sous-réseau, méthode HTTP, durée, code QR et refus de ressources autres que le jeu testés sans ouvrir de serveur sur le réseau local. |
| Atelier | Les dix-sept choix de plan sont vérifiés par `tests/workshop.test.mjs`. Une erreur où Frappe ouvrait la mise en jeu a été reproduite et corrigée. Le plan du tireur a été contrôlé à nouveau. |

La compilation sur le Bureau et celle de préparation ont donné la même empreinte SHA-256 pour le HTML autonome.

```text
0d5eda186e7267149006415a76f316b765f1e37bd45ee266bf343daeae54c5ff
```

## Contrôles propres à la révision 0.4

- Les [tests de match](simulation.md) couvrent notamment 720 situations de sortie de but. Dans les 90 parties avec contrôle d’équipe et aucune intervention humaine, le premier joueur à reprendre la relance du gardien vert était le destinataire prévu dans 665 cas sur 667. Les 90 autres parties concernent le contrôle individuel interne.
- La galerie emploie les actions du match. Les tests lancent les six démonstrations et vérifient le résultat des passes, les trajectoires, les recharges et la durée aux différentes cadences. Le bouton **Voir le geste** a été examiné au navigateur sur la fiche d’Aïcha, de Brice et de LN.
- Les examens de la course et des quatre célébrations en atelier complètent les contrôles de projection du modèle. Le test du tirage vérifie la répartition et l’absence de répétition. Les petites cages ont été inspectées de biais et les tests de la traverse tiennent compte de la différence de profondeur du toit.
- Les contrôles ont porté notamment sur 1 070 × 610, 945 × 542, 844 × 390 et 390 × 844. La fiche en portrait a été déplacée. Sur la partie La Santé, le chargeur, les commandes, le passage à la défense, la pause et le chevron de relance ont été inspectés. L’atelier a servi à vérifier la distance des pénos et le mouvement de la touche.

- En jouant la séance sur le serveur du Bureau en 1 280 × 720, la réplique initiale du public apparaissait sur le visage de Brice. La position tient désormais compte de la hauteur projetée de la barre et de la place entre les commandes. Un test protège la zone comprise entre les montants et le ballon pour neuf formats et trois largeurs de bulle.

## Archive des contrôles de la révision 0.3

- Le banc de tir de [la simulation](simulation.md) répète les tirs à trois niveaux et deux vitesses. Avec les nouveaux gardiens, la campagne de 180 matchs va à son terme. Les relances conservent la direction malgré un appui plus court qu’un pas physique.
- La caméra du penalty conserve les deux poteaux et l’élan du 9:21 au 21:9. La visée reste verrouillée même à 144, 165 et 240 images par seconde simulées.
- La [galerie](portraits.md), le changement de rendu et les deux bannières ont été inspectés en navigateur. Le contrôle Blender porte sur 2 400 poses de hanche. Les tests de prise vérifient les deux paumes sur les deux orientations.
- L’atelier a servi à examiner Prise, Parade, Péno et Frappe. Le menu a été examiné notamment à 1 280 × 720, 844 × 390 et 390 × 844. Le 2-0 a été lancé en simulation d’écran de téléphone avec les commandes tactiles visibles.

## Parcours de régression dans le navigateur

Ces manipulations reprennent aussi les essais de la version précédente. Les périphériques physiques demandent un essai séparé.

1. Ouvrir la version autonome via HTTP sur la boucle locale. Le menu montre le duel de Loïc et Aïcha, le logo, le niveau de difficulté et le lien LN. Le son est coupé au chargement. Le sélecteur passe de La Santé à Mini Goal en un cran vers la droite, sans option de développement.
2. Comparer le cadrage en trois quarts, la vue large, la vue de côté et l’éclairage de soirée. Le changement d’heure conserve les silhouettes sur le terrain. L’horizon et les lampadaires sont visibles en vue basse. Le chevron de passe et le marqueur jaune sont distincts.
3. Sur une fenêtre de 844 × 390, activer la disposition inversée et les grandes commandes. Passer en 390 × 844 et contrôler la séparation du score, des outils et des commandes. Après ajustement, reprendre la version autonome en 812 × 375, stick à gauche. Les boutons des deux passes supplémentaires se retirent hors possession. Les silhouettes et le ballon peuvent toujours passer sous les commandes, désormais translucides lors du recouvrement.
4. En Mini Goal, observer une sortie latérale, la balle tenue en position haute, le retour au jeu, l’appel « Ah, le poteau ! », la pause et le retour au menu.
5. Sur le serveur de développement du Mac, `?touche=face` puis Jouer conduit à la touche sur la ligne opposée. `?penos=1` puis Jouer ouvre la séance avec le gardien et les deux poteaux en vue. `?atelier=1` permet d’inspecter les poses sans minuterie. Le plan Glisse réunit la buteuse et ses deux partenaires. La pose Filet illustre le creux au point d’impact.
6. Une manette PlayStation a été signalée connectée par le navigateur pendant les essais de la version 0.2. La coupure et la reconnexion, les gâchettes et la latence doivent encore être évaluées en conditions réelles. Les tests Xbox utilisent un périphérique simulé.

## Limites et prochain essai

- Les dimensions de navigateur ne reproduisent pas les performances, les encoches, le Bluetooth ou le multipoint d’un appareil physique. Le QR n’a pas été publié sur le réseau. Tester avec le [lanceur à la demande](telephone.md).
- La version autonome a été exécutée en HTTP local. L’ouverture directe par le protocole fichier n’a pas été confirmée dans ce navigateur.
- Les appels ont été montés et contrôlés séparément. Le niveau relatif de la voix, de la moto et de la foule sur de vrais haut-parleurs de téléphone reste à écouter.
- Les cheveux et les articulations sont stylisés. Les mèches sont entraînées par groupes. Le solveur de semelle gère le terrain, la collision de la balle conserve une portée simplifiée. Sur les grands virages, le pied d’appui peut se recaler.
- Les 180 simulations contrôlent la stabilité numérique. Jouer des parties avec des débutants et des habitués reste nécessaire pour juger le rythme des récupérations et la difficulté des pénos.
- La publication sur Internet, les droits de diffusion des prises, le jeu entre personnes distantes et les objectifs de performance sont repris dans la [feuille de route](feuille-de-route.md).
