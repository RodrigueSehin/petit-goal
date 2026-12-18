# Changer de joueur en défense

## Audit sur le contrôle d’équipe avant correction

Les 20 positions ont été rejouées à 120 Hz en La Santé normale. Balle à (0, 0), appui sur Changer au premier pas. En conduite, le défenseur attendu est à (−1,7, 0,8), ses partenaires à (−3, −2) et (−5, 2). Sur passe de 10 m/s vers −x, positions (−5, 1,25), (1,4, 1,3) et (6, −3). Tous les z sont inversés sur les lignes paires. Les identifiants 0, 1 et 6 tournent dans cet ordre en commençant par le joueur attendu. Celui-ci récupère encore 0,63 s aux lignes 1, 6, 11 et 16.

| Cas | Balle | Actif | Stick z | Choix 0.8 | Attendu |
|---:|---|---:|---:|---:|---:|
| 1 | Conduite | 0 | 0 | 1 | 0 |
| 2 | Conduite | 1 | 0 | 6 | 1 |
| 3 | Conduite | 6 | 1 | 1 | 6 |
| 4 | Conduite | 0 | 0 | 1 | 0 |
| 5 | Conduite | 6 | 0 | 1 | 1 |
| 6 | Conduite | 0 | 0 | 6 | 6 |
| 7 | Conduite | 1 | 1 | 6 | 0 |
| 8 | Conduite | 6 | 0 | 1 | 1 |
| 9 | Conduite | 1 | 0 | 6 | 6 |
| 10 | Conduite | 6 | 0 | 0 | 0 |
| 11 | Conduite | 0 | 1 | 1 | 1 |
| 12 | Conduite | 1 | 0 | 6 | 6 |
| 13 | Passe vers −x | 0 | 0 | 1 | 0 |
| 14 | Passe vers −x | 1 | 0 | 6 | 1 |
| 15 | Passe vers −x | 6 | 1 | 0 | 6 |
| 16 | Passe vers −x | 0 | 0 | 1 | 0 |
| 17 | Passe vers −x | 6 | 0 | 1 | 1 |
| 18 | Passe vers −x | 0 | 0 | 6 | 6 |
| 19 | Passe vers −x | 1 | 1 | 0 | 0 |
| 20 | Passe vers −x | 6 | 0 | 1 | 1 |

## Cause et correction

Dans `Match.controls` et `controlSecond`, un appui excluait toujours le joueur courant et déplaçait la cible de 16 m dans la direction de course. `nearest` ajoutait quatre mètres par seconde de récupération à la distance instantanée. Le gardien était déjà exclu. La bascule automatique se faisait même sur un porteur adverse. Le rejeu donne 11 choix attendus sur 20, puis 20 sur 20 après correction.

En contrôle d'équipe, `defensiveOrder` classe les joueurs de champ par distance au ballon porté ou arrêté. Lorsque la balle voyage, le calcul cherche le point de rencontre le plus tôt sur les 1,2 prochaines secondes, tient compte des deux vitesses, de la hauteur, de la récupération et de la couverture du but. Un joueur déjà bien placé peut rester actif. La commande répétée sous 600 ms parcourt ce classement. Après un changement, le joueur conserve sa lancée pendant 200 ms. L'automatisme attend au moins 500 ms après un appui et 250 ms entre ses propres choix. Un gardien volant qui perd la balle retrouve sa cage et rend la main à un joueur de champ.

Le triangle plein indique le joueur dirigé, le chevron son remplaçant possible. La commande dédiée au gardien est P ou R3. Le toucher direct vise un coéquipier de champ. La sélection reste dans chaque équipe, sans prendre le joueur du partenaire en coopération.
