# Petit Poto sur Neon

Ce dossier rassemble tout ce que [Neon](https://neon.com/) (Postgres serverless) apporte à Petit Poto. **Trois routes sont branchées** depuis la phase 2 du plan produit : `/api/players`, `/api/matches` et `/api/leaderboard` (fichiers de [api/](../api/) à la racine, qui importent `neon/lib`). Les autres (invitations, joueurs en ligne, partie rapide) restent en réserve : les invitations « Sur le même Wi-Fi » passent toujours par [api/duo.js](../api/duo.js) et Upstash.

## Ce qui est prêt

| Partie | Fichiers | Ce que ça fait |
| --- | --- | --- |
| Schéma | [migrations/0001_init.sql](migrations/0001_init.sql) | Six tables et une vue : invitations, limites de débit, joueurs en ligne, file de partie rapide, profils, matchs. |
| Quartiers | [migrations/0002_quartiers.sql](migrations/0002_quartiers.sql) | Quartier du joueur (gardé avec chaque match), codes de transfert, vue `counted_sides` (trois matchs au plus par jour contre le même adversaire), bornes élargies à 16 clubs et 17 terrains. |
| Invitations Wi-Fi | [lib/store.mjs](lib/store.mjs), [api/duo.js](api/duo.js) | Le même service qu’aujourd’hui, mais sur Neon au lieu d’Upstash. Il réutilise tel quel [server/invitations.mjs](../server/invitations.mjs). |
| Joueurs en ligne | [lib/presence.mjs](lib/presence.mjs), [api/presence.js](api/presence.js) | Compte les onglets ouverts dans les 45 dernières secondes, et combien sont en match ou dans la file. |
| Partie rapide | [lib/quick.mjs](lib/quick.mjs), [api/quick.js](api/quick.js) | Met en relation avec la première personne en attente, sur tout le site ou sur le même réseau. Deux personnes ne prennent jamais le même adversaire. |
| Profils | [lib/players.mjs](lib/players.mjs), [api/players.js](api/players.js) | Un pseudo sans compte ni e-mail, gros mots refusés. Le navigateur garde une clé secrète, la base n’en garde que l’empreinte. Un code de transfert (huit caractères, dix minutes, une fois) déplace le profil sur un autre appareil. |
| Matchs et historique | [lib/matches.mjs](lib/matches.mjs), [api/matches.js](api/matches.js) | Chaque appareil envoie le résultat. Le match compte seulement si les deux résultats concordent. |
| Classements | [lib/leaderboard.mjs](lib/leaderboard.mjs), [api/leaderboard.js](api/leaderboard.js) | Joueurs, quartiers et clubs, sur la semaine, le mois ou depuis le début. 3 points la victoire, 1 le nul. Les tirs au but départagent un nul. Joueurs et quartiers ne comptent que les matchs entre deux profils, trois au plus par jour contre le même adversaire. |
| Nettoyage | [lib/cleanup.mjs](lib/cleanup.mjs) | Neon ne fait pas expirer les lignes seul. Une requête sur 40 efface les invitations, tickets et présences périmés. |
| Saisons | [lib/periods.mjs](lib/periods.mjs) | Saison au trimestre civil, tournoi du week-end (vendredi 18 h – lundi 0 h), mois du ROI DU QUARTIER, en temps universel (l’heure d’Abidjan). Tout se calcule à partir des matchs confirmés : aucune table à remettre à zéro. |
| Coupe d’Abidjan | [lib/cup.mjs](lib/cup.mjs) | Une coupe par mois entre les neuf quartiers, un tour par semaine (jours 1-7 barrage 8e/9e, 8-14 quarts, 15-21 demies, 22-fin finale). Chaque confrontation se joue sur les points des joueurs de chaque quartier pendant le tour ; têtes de série d’après le mois précédent ; égalité : différence de buts puis meilleure tête de série. Une coupe où personne n’a joué n’a pas de champion. Tout se recalcule des matchs confirmés. |
| Titres | [lib/awards.mjs](lib/awards.mjs) | Titres d’un joueur sur les périodes terminées : roi d’un quartier sur un mois, champion d’une saison, podium d’un tournoi du week-end. Rien n’est stocké : ils se recalculent à partir des matchs confirmés. |
| Tests | [tests/](tests/) | 18 tests sur un vrai Postgres en mémoire (PGlite), sans base Neon. |

## Ce que Neon ne fait pas ici

Le match lui-même ne passe jamais par Neon. Aujourd’hui, l’hôte envoie 20 instantanés par seconde et l’invité 120 commandes par seconde, directement d’appareil à appareil (WebRTC). Une base de données répond en quelques dizaines de millisecondes par requête et facture chaque réveil : elle sert à **se trouver** et à **garder les résultats**, pas à faire vivre le match. Pour jouer entre inconnus, le jeu utilise déjà le [relais en direct](../relay/README.md), avec une file sur Upstash.

## Créer la base

1. Dans Vercel, projet Petit Poto → **Storage** → **Neon** → formule **Free**, région la plus proche des joueurs (Francfort pour l’Afrique centrale et l’Europe). Relier la base au projet. Vercel ajoute `DATABASE_URL`.
2. Dans la console Neon, ouvrir **SQL Editor**, coller le fichier [migrations/0001_init.sql](migrations/0001_init.sql) et l’exécuter, puis [migrations/0002_quartiers.sql](migrations/0002_quartiers.sql). Variante en terminal : `cd neon && npm install && DATABASE_URL=… npm run migrate`.
3. Dans Vercel → **Settings → Environment Variables**, ajouter `PETIT_GOAL_SECRET` : une longue chaîne aléatoire (`openssl rand -base64 32`). Elle signe les empreintes de réseau, de clés et d’onglets. Ne jamais la préfixer par `VITE_`.
4. Seulement pour la partie rapide par relais : ajouter `RELAY_SECRET`, la même valeur que dans Cloudflare (voir [relay/README.md](../relay/README.md)).

## Brancher plus tard

Déjà fait pour les profils, les matchs et les classements (onglet **En ligne** du profil, envoi des matchs à deux depuis [src/career/online.ts](../src/career/online.ts)). Pour les autres routes, côté serveur :

1. Copier le fichier de [neon/api](api/) dans `api/` à la racine. Les chemins d’import sont déjà écrits pour cet emplacement.
2. Ajouter `"@neondatabase/serverless": "^1.2.2"` aux dépendances du `package.json` racine.
3. Redéployer.

Pour les invitations Wi-Fi, il suffit de remplacer `api/duo.js` par [neon/api/duo.js](api/duo.js). Je conseille de garder Upstash pour ça : il fait expirer les codes seul et ne se met pas en veille.

Côté jeu, il restera à écrire les écrans. Toutes les routes prennent du JSON en `POST` depuis le site lui-même, sauf le classement en `GET`.

| Route | Envoi | Réponse |
| --- | --- | --- |
| `/api/presence` | `{action:'ping', visitor, place:'menu'\|'queue'\|'match'}` toutes les 30 s, `{action:'leave', visitor}` à la fermeture, `{action:'count'}` | `{online, playing, waiting}` |
| `/api/quick` | `{action:'join', transport:'direct', mode, rule, club, sdp, where:'world'\|'network'}` | Hôte : `{role:'host', ticket, key}`. Invité : `{role:'guest', ticket, key, club, sdp}` (l’offre de l’hôte) |
| `/api/quick` | `{action:'poll', ticket, key}` toutes les 1 à 2 s par l’hôte | `{status:'waiting'}` ou `{status:'matched', club, sdp?}` |
| `/api/quick` | `{action:'answer', ticket, key, sdp}` par l’invité, `{action:'leave', ticket, key}` | `200` |
| `/api/quick` | `transport:'relay'` au lieu de `direct`, sans `sdp` | `relay:{room, role, exp, sig}` pour se connecter au relais |
| `/api/players` | `{action:'create', pseudo}`, `{action:'rename'\|'me'\|'delete', id, key, …}` | `{id, pseudo, key}` à garder dans `localStorage` |
| `/api/matches` | `{action:'report', session, round, side, result:{rule, ground, clubs:[d,e], score:[d,e], pens, seconds}, player?:{id,key}}` | `{status:'pending'\|'confirmed'\|'disputed'}` |
| `/api/matches` | `{action:'history', player}` | Les 20 derniers matchs confirmés |
| `/api/leaderboard` | `GET ?board=players\|quartiers\|clubs&period=week\|month\|all\|season\|weekend` | Les 20 premiers, mis en cache 60 s. `season` : le trimestre civil en cours ; `weekend` : du vendredi 18 h au lundi 0 h (UTC) |
| `/api/leaderboard` | `GET ?board=kings` | ROI DU QUARTIER du mois civil en cours : le premier de chaque quartier, `eligible` à partir de 5 matchs |
| `/api/leaderboard` | `GET ?board=cup` | Coupe d’Abidjan du mois en cours : têtes de série, quatre tours (barrage, quarts, demies, finale), confrontations et champion |
| `/api/leaderboard` | `GET ?board=hall` | Hall of Fame : rois des 12 derniers mois terminés, champions des 8 dernières saisons terminées (5 matchs minimum), vainqueurs des 8 derniers tournois du week-end (3 matchs minimum), champions des 5 dernières Coupes d’Abidjan |
| `/api/players` | `{action:'me', id, key}` | Bilan, plus `season`, `previous` (saison précédente) et `weekend` : `{id, played, points}`, pour la division, et `awards` : titres permanents (`king`, `champion`, `weekend` avec son rang) qui débloquent couronne, maillots et badges dans le jeu |

`visitor` est un identifiant aléatoire tiré par l’onglet (`crypto.randomUUID()` sans tirets, par exemple). `session` et `round` existent déjà dans [Room](../src/duoRoom.ts) : l’hôte partage `session` avec l’invité à chaque message. Seuls les matchs en face à face s’envoient, pas la coopération contre l’IA.

La partie rapide en `direct` réutilise le parcours actuel : l’hôte crée son offre WebRTC comme pour **Créer une partie**, l’invité répond comme pour **Rejoindre**.

## Limites à connaître

- **Veille.** Sur la formule gratuite, Neon s’endort après 5 minutes sans requête. La première requête après une pause attend le réveil, quelques centaines de millisecondes à une ou deux secondes.
- **Heures de calcul.** Le plan gratuit donne 100 CU-heures par projet et par mois. À la plus petite taille (0,25 CU), cela fait environ 400 heures d’éveil. Chaque réveil coûte au moins les 5 minutes avant la mise en veille. Une fois les heures épuisées, la base reste coupée jusqu’au mois suivant.
- **Joueurs en ligne.** C’est la partie la plus coûteuse : un ping toutes les 30 s garde Neon éveillé tant qu’une seule personne est sur le site. Je conseille de n’envoyer les pings que dans le menu 2J et la file d’attente, ou de garder ce compteur sur Upstash, fait pour ça.
- **Classement.** Il est mis en cache 60 s par Vercel, donc il réveille peu Neon.
- **Triche.** Un match ne compte que si les deux appareils envoient le même résultat, et un profil contre lui-même ne compte pas. Quelqu’un qui contrôle deux appareils et deux profils peut encore inventer des résultats.
- **Inconnus en direct.** La partie rapide `where:'world'` en `direct` trouve un adversaire n’importe où, mais la connexion WebRTC échoue souvent entre deux réseaux mobiles. Utiliser `transport:'relay'`, comme le mode **En ligne** actuel.

## Ce qui reste sur Upstash

Tant que rien n’est branché, tout : les invitations « Sur le même Wi-Fi » utilisent Upstash for Redis en production. Si Neon est branché un jour, le partage que je conseille est le suivant. Upstash garde les invitations Wi-Fi et éventuellement le compteur en ligne. Neon garde ce qui doit durer : profils, matchs, classements, et la file de partie rapide.
