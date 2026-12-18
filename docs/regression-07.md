# P23 · Relecture des matchs de Biyem-Assi

## Résultat du 18 décembre 2026

Les 24 matchs de référence de la version 0.6.0 ont été rejoués deux fois depuis [le même fichier témoin](../tests/fixtures/biyem-060.json). Les trois niveaux alternent, sur le terrain de Biyem-Assi en mode La Santé. L’entrée scriptée donne le coup d’envoi et demande la relance du gardien. Elle n’active aucune spéciale et laisse le gardien humain immobile sur les pénalties.

- Avec les règles historiques, les 24 scores et les 24 journaux correspondent entièrement, jusqu’au numéro d’image de chaque événement.
- Avec la nouvelle règle, les 21 matchs sans pénalty correspondent entièrement. Les trois autres journaux restent identiques jusqu’au premier pénalty inclus. Dans chacun des trois cas, le premier changement est l’instant de la frappe qui suit la faute.
- Les 24 matchs supplémentaires sans déclenchement du tacle conservent le témoin de la 0.5.2.

Cette série sert à détecter une régression. Les scores très déséquilibrés proviennent d’adversaires qui jouent contre des humains simulés sans commandes de jeu courant. Ils ne mesurent pas la difficulté d’un match joué normalement.

## Trois scores différents

Les numéros d’image commencent à zéro et suivent le [pilote de référence](../scripts/reference.mjs) à 60 images par seconde. La simulation exécute deux pas par image. Toutes les fautes à l’origine des écarts donnent un pénalty à la seconde équipe.

| Graine | Faute et score à cet instant | Frappe 0.6.0 → actuelle | Score final 0.6.0 → actuel | Score de contrôle |
| --- | --- | --- | --- | --- |
| 1008 | 6 441, 0–3 | 6 575 → 6 580 | 0–8 → 0–9 | 0–8 |
| 1011 | 1 933, 0–0 | 2 068 → 2 110 | 0–6 → 0–8 | 0–6 |
| 1020 | 6 936, 0–4 | 7 042 → 7 109 | 0–10 → 0–8 | 0–9 |

- **1008.** Le premier pénalty entre à l’image 6 604 en relecture et 6 602 avec la nouvelle balistique. La trajectoire et la vitesse ont changé. L’ancien déroulement comportait ensuite un second pénalty à l’image 8 377, arrêté. Il disparaît dans le match courant. Le contrôle retrouve ce deuxième pénalty et le score de 0–8.
- **1011.** La première frappe entre dans les deux cas, à l’image 2 096 puis 2 130. La suite des décisions d’IA conduit à deux buts supplémentaires dans le jeu courant. Le contrôle conserve le pénalty actuel et retrouve le score de 0–6.
- **1020.** La frappe à mi-hauteur touchait le poteau à l’image 7 070. La nouvelle frappe basse franchit la ligne à l’image 7 130, à environ 41 cm de haut. La remise en jeu passe du renvoi de but à l’engagement au milieu. La suite de la rencontre change même après le réalignement du générateur. Le second pénalty de l’ancien match, à l’image 9 426, n’est plus obtenu.

## Isoler la cause

Pour ces trois premières frappes de l’IA, l’ancienne règle consommait quatre tirages pseudo-aléatoires. La règle courante en consomme onze, sept pour choisir la cible, la puissance et l’attente, puis quatre pour les deux écarts gaussiens. À graine, commandes et règles identiques, le match est déterministe. Consommer sept tirages de plus décale cependant les décisions qui suivent le tir.

La colonne **Score de contrôle** vient d’une expérience limitée au [test de relecture](../tests/reference07.test.mjs). Le test rejoue le nouveau pénalty et vérifie le décalage exact de sept tirages. Juste après la frappe, il rétablit l’état historique du générateur. La trajectoire reste celle de la nouvelle règle. Cette expérience distingue le décalage des décisions ultérieures du changement direct de l’issue du tir. Aucun réalignement n’est appliqué dans le jeu.

Les trois cas ont chacun une empreinte SHA-256 du journal courant complet et du score. Une future modification qui changerait un événement après le premier pénalty sera donc détectée, même si le score reste identique.

## Reproduire

```sh
node --experimental-strip-types --test tests/reference07.test.mjs tests/challenges.test.mjs tests/approach.test.mjs tests/charge.test.mjs tests/keepers.test.mjs tests/keeperPose.test.mjs tests/match.test.mjs tests/teams.test.mjs
```

Lors du contrôle ciblé avec Node 22, 122 tests ont réussi sans omission sur ces huit fichiers.
