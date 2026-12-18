# Son du match

État du 18 décembre 2026. Le fichier [src/sound.ts](../src/sound.ts) produit les bruitages avec Web Audio et déclenche des répliques locales. L’[inventaire des voix](voix.md) documente leurs origines et leur préparation. La couche sonore ne contacte aucun service de synthèse. Elle ne contient aucune clé.

## Ce qu’on entend

Le premier plan suit le ballon. Chaque passe et chaque tir associent deux résonances graves à un impact sec. Un contre ajoute un frottement. Les renvois contre les montants superposent trois résonances métalliques. Le son se déplace légèrement à gauche ou à droite selon la position du ballon. Les pas suivent la vitesse du joueur actif.

L’arrière-plan combine deux bandes de bruit filtré et de rares chants d’oiseaux synthétiques. Pour un but, un tampon stéréo reproduit quarante voix de synthèse très courtes, sans paroles, avec des hauteurs et des durées différentes. Des applaudissements irréguliers les accompagnent. Le tampon est préparé une fois à l’activation du son pour épargner du calcul au moment du but. Le sifflet d’engagement est simple et le coup de sifflet final est triple.

Un compresseur réduit les crêtes, avec un seuil de -9 dB et un rapport de 5 pour 1. L’ambiance continue baisse de moitié quand quelqu’un parle, puis remonte progressivement. Le réglage cherche d’abord à rendre les indications compréhensibles sur les petits haut-parleurs.

## Déclenchement des voix

Dix-neuf fichiers de [public/voices](../public/voices) sont branchés. Les noms ci-dessous correspondent aux fichiers MP3. Les indications ordinaires attendent entre 3,6 et 6,1 secondes après la fin de la voix précédente. Une situation qui se produit trop tôt peut passer sans commentaire. Seul un but peut interrompre une réplique en cours pendant le jeu. Le retour au menu et la coupure du son arrêtent volontairement la lecture.

| Réplique | Situation |
| --- | --- |
| `depart`, `sante` | Premier engagement, avec un appel spécifique pour La Santé. Si le décodage prend plus de 1,15 s après l’engagement, l’annonce est abandonnée. |
| `bien` | Le joueur ou un coéquipier contrôle la passe qui lui était destinée. |
| `presse`, `attention` | L’adversaire conserve le ballon. L’avertissement prend priorité à moins de 8 m de la ligne de but des Verts. |
| `tire` | Un Vert tient le ballon dans le dernier tiers, dans un angle favorable. |
| `derriere` | Un adversaire se trouve à moins de 2,6 m dans le dos du porteur, selon le sens de l’attaque. |
| `vas` | Aucun adversaire dans le couloir immédiat devant le porteur. |
| `donne`, `ici` | Un partenaire se démarque. La voix vient légèrement de son côté. |
| `tourne` | Le porteur conserve la balle sous pression sans option évidente. |
| `poteau` | Le moteur signale un montant ou la barre. Une réaction peut arriver plus tôt que l’appel ordinaire suivant. |
| `but`, `dedans` | Réactions alternées aux buts des deux équipes. |
| `frappe` | Un but suit directement une frappe estimée à plus de 8 m. La priorité reste au 2-0 décisif. |
| `deux` | Le score exact de 2-0 ou 0-2 termine un match du dimanche. |
| `repart` | Réengagement après le deuxième but, puis une fois tous les trois buts si le match continue. |
| `gagne`, `fini` | Après le triple coup de sifflet, la victoire des Verts déclenche la première annonce. Un nul ou une défaite déclenche la seconde. |

Le vingtième fichier, `pont.mp3`, reste disponible mais silencieux. Le moteur n’identifie pas encore un petit pont avec certitude. Une future version pourra ajouter un événement distinct une fois les trajectoires entre les deux appuis correctement détectées.

## Intégration et maintenance

1. Créer `new Sound(localAsset)` après chargement de la page. La fonction injectée fournit un chemin local ou une URL embarquée. La lecture des MP3 utilise le mode de même origine et refuse les redirections.
2. Appeler `enable(true)` sur un geste utilisateur. Le navigateur crée le contexte, puis charge et décode les MP3 en mémoire. Si une manette seule ne suffit pas à autoriser le son, un clic, une touche ou un contact sur l’écran permet de réessayer. Un fichier manquant est ignoré pour préserver la partie.
3. Appeler `start(match)` après le compte à rebours. À chaque image de jeu, appeler `update(match, dt)` immédiatement après la simulation, y compris à la dernière image du match. Le tableau des événements doit encore être disponible.
4. Appeler `pause(true)` et `pause(false)` pour suspendre et reprendre le contexte. Utiliser `enable(false)` pour couper le son et `stop()` pour quitter la partie. Les sources actives sont arrêtées, les tampons conservés pour la revanche.
5. Pour remplacer un appel, changer le MP3 de même nom, noter sa provenance et sa nouvelle durée, puis reconstruire la distribution. Pour une réplique inédite, ajouter le nom dans `lines`, définir son déclencheur et vérifier qu’aucun commentaire ne masque le coup de sifflet ou le suivant.

## Contrôles réalisés

- Compilation stricte sous TypeScript et vérification des règles de déclenchement par scénarios locaux pour les deux départs, l’alerte, la frappe lointaine, le 2-0 et les deux annonces finales.
- Décodage des dix-neuf MP3 embarqués dans Chromium sans interface. Rendu hors ligne et écoute d’une séquence stéréo de dix secondes à 44,1 kHz avec départ, passe, tacle, frappe, poteau, but, public, fin et victoire. Cette séquence artificielle rapproche les actions pour juger le mixage. Le rendu a donné une crête d’environ 0,73 sur l’échelle numérique normalisée. Les variations aléatoires changent ce chiffre.
- Reste à écouter sur une sélection de téléphones avec et sans écouteurs et à faire valider les intonations par des joueurs locaux. Le public et le quartier sont pour le moment synthétiques. Des prises d’ambiance autorisées sur le terrain pourraient les remplacer.
