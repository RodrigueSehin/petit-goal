# Son du match

État du 18 décembre 2026. Le fichier [src/sound.ts](../src/sound.ts) produit les bruitages avec Web Audio et déclenche des répliques locales. L’[inventaire des voix](voix.md) documente leurs origines et leur préparation. La couche sonore ne contacte aucun service de synthèse. Elle ne contient aucune clé.

## État initial et paroles visibles

Le jeu s’ouvre en silence, même si le son avait été activé lors d’une précédente ouverture. Le bouton du haut-parleur autorise ensuite Web Audio. Le volume général est réglé à 0,65, le gain du groupe de voix de fond à 0,185 et les bruits continus à 34 % de leur premier niveau de travail. L’objectif est de garder au premier plan la frappe et les appels. Ces valeurs n’agissent pas sur le volume du téléphone ou du Mac.

La sélection d’une réplique reste active en silence. Le texte est raccourci quand il faut le lire en un coup d’œil. Une bulle suit le personnage ou le spectateur choisi. Un libellé de groupe prend le relais hors champ. Certaines interventions sonores de fin de match sont jouées après le passage à l’écran de résultat, qui affiche déjà l’issue du match.

## Ce qu’on entend

Le premier plan suit le ballon. Chaque passe et chaque tir associent deux résonances graves à un impact sec. Un contre ajoute un frottement. Les renvois contre les montants superposent trois résonances métalliques. Le son se déplace légèrement à gauche ou à droite selon la position du ballon. Les pas suivent la vitesse du joueur actif.

L’arrière-plan combine deux bandes de bruit filtré et de rares chants d’oiseaux synthétiques. Pour un but, un tampon stéréo reproduit quarante voix de synthèse très courtes, sans paroles, avec des hauteurs et des durées différentes. Des applaudissements irréguliers les accompagnent. Le tampon est préparé une fois à l’activation du son pour épargner du calcul au moment du but. Le sifflet d’engagement est simple et le coup de sifflet final est triple.

Un compresseur réduit les crêtes, avec un seuil de -9 dB et un rapport de 5 pour 1. L’ambiance continue baisse de moitié quand quelqu’un parle, puis remonte progressivement. Le réglage cherche d’abord à rendre les indications compréhensibles sur les petits haut-parleurs.

## Une moto dans la rue voisine

Le premier passage peut survenir 15 à 27 secondes après le démarrage de l’ambiance. Les suivants sont espacés de 36 à 61 secondes au minimum selon le délai tiré au sort. Le moteur attend une accalmie dans le jeu, sans réplique, bulle, événement, remise en jeu ou séance de tirs au but. Une partie courte peut ainsi se terminer sans passage.

La fonction `motorcycle` synthétise un tampon mono de quatre secondes à 12 kHz, conservé en mémoire après la première utilisation. Trois harmoniques et un bruit de roulement filtré suggèrent un moteur au loin. La hauteur descend à l’approche du milieu du passage. La vitesse de lecture varie de 0,93 à 1,08 et le panoramique passe de −0,64 à +0,64 ou en sens inverse. Le gain de 0,014 rejoint le groupe d’ambiance pour que chaque nouvelle réplique atténue aussi le moteur.

Le passage utilise l’horloge du jeu et celle de Web Audio. La pause suspend les deux. Couper le son ou quitter le match arrête la source. La réactivation programme un nouveau délai. Aucune requête réseau, minuterie indépendante ou voix supplémentaire n’est nécessaire.

## Déclenchement des voix

Dix-neuf fichiers de [public/voices](../public/voices) sont branchés. Les noms ci-dessous correspondent aux fichiers MP3. Les indications ordinaires attendent entre 3,6 et 6,1 secondes après la fin de la voix précédente, ou de 3,2 à 5,5 secondes après le début d’une bulle muette. Une situation qui se produit trop tôt peut passer sans commentaire. Seul un but peut interrompre une réplique en cours pendant le jeu. Le retour au menu et la coupure du son arrêtent volontairement la lecture.

| Réplique | Situation |
| --- | --- |
| `depart`, `sante` | Premier engagement, avec un appel spécifique pour La Santé. Si l’audio est indisponible au départ, la bulle est affichée seule. |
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

- Pour la moto, un essai avec un contexte audio simulé a vérifié le silence initial, la suspension, la priorité des voix, le trajet stéréo, la répétition, la déconnexion et la coupure du son. Une génération du signal a donné une crête de 0,011 et une valeur efficace de 0,0026 après le gain de la moto, avant le panoramique et le volume général. La présence du moteur reste à apprécier à l’écoute en situation.
- Compilation stricte sous TypeScript et vérification des règles de déclenchement par scénarios locaux pour les deux départs, l’alerte, la frappe lointaine, le 2-0 et les deux annonces finales.
- Décodage des dix-neuf MP3 embarqués dans Chromium sans interface. Rendu hors ligne et écoute d’une séquence stéréo de dix secondes à 44,1 kHz avec départ, passe, tacle, frappe, poteau, but, public, fin et victoire. Cette séquence artificielle rapproche les actions pour juger le mixage. Le rendu a donné une crête d’environ 0,73 sur l’échelle numérique normalisée. Les variations aléatoires changent ce chiffre.
- Reste à écouter sur une sélection de téléphones avec et sans écouteurs et à faire valider les intonations par des joueurs locaux. Le public et le quartier sont pour le moment synthétiques. Des prises d’ambiance autorisées sur le terrain pourraient les remplacer.
