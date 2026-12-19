# Relais en direct pour jouer entre inconnus

Ce dossier prépare le match à deux entre personnes qui ne se connaissent pas et ne partagent pas le même Wi-Fi. **Rien n’est branché au jeu** : aucun fichier du jeu n’importe ce dossier, et rien n’est déployé.

## Le problème

Aujourd’hui, les deux appareils se parlent en direct (WebRTC), après s’être trouvés grâce à [api/duo.js](../api/duo.js). Sur le même Wi-Fi, ça marche. Entre deux réseaux différents, surtout deux réseaux mobiles, la connexion directe échoue souvent, et le jeu refuse les serveurs relais WebRTC (TURN). Il faut donc un relais : chaque joueur ouvre une connexion WebSocket vers un serveur, qui fait passer les paquets à l’autre.

Le relais ne remplace pas la logique du match. L’hôte calcule toujours la partie à 120 Hz, l’invité reçoit les instantanés et envoie ses commandes, comme dans [Room](../src/duoRoom.ts). Seul le tuyau change.

## PartyKit ou Ably : le choix

Je choisis **PartyServer sur Cloudflare**, la suite de PartyKit. La plateforme hébergée de PartyKit a fermé le 23 octobre 2026 et `partykit deploy` ne marche plus. PartyKit recommande désormais PartyServer, déployé sur son propre compte Cloudflare avec `wrangler`.

Calcul pour un match de 3 minutes, avec les messages regroupés toutes les 50 ms (20 messages par seconde et par joueur, soit 7 200 messages reçus par le serveur) :

| | Ably, formule Free | PartyServer, Cloudflare Workers Free |
| --- | --- | --- |
| Ce qui est compté | Chaque envoi **et** chaque réception : 14 400 messages par match | Seuls les messages reçus par le serveur. Les messages envoyés aux joueurs sont gratuits |
| Quota | 6 millions de messages par mois | 100 000 requêtes Durable Objects par jour, remises à zéro à minuit UTC |
| Matchs par mois | Environ 415 (une quinzaine par jour) | Environ 270 par jour si la règle « 20 messages = 1 requête » s’applique au plan gratuit, environ 13 par jour sinon |
| Joueurs | **500 utilisateurs actifs par mois au maximum**, 500 connexions simultanées | Pas de plafond de joueurs. Chaque match a sa propre salle |
| Débit par joueur | 50 messages par seconde au maximum | Non précisé sur la page des tarifs |
| Au-delà | Débit réduit à 1 600 messages par heure jusqu’au mois suivant : les matchs se figent | Erreurs jusqu’à minuit UTC |
| Formule payante | Facturée par utilisateur actif mensuel | 5 $ par mois minimum, avec la même règle de 20 pour 1 |

Ce qui décide : le plafond de 500 joueurs par mois d’Ably et le double comptage des messages. Cloudflare ne compte pas les messages envoyés aux joueurs, et la documentation applique la règle de 20 pour 1 à la facturation. Elle ne dit pas clairement si cette règle vaut aussi pour le quota gratuit. Après le premier déploiement, je regarderais dans le tableau de bord Cloudflare combien de requêtes un vrai match a consommé : on saura alors quel chiffre est le bon.

Sources : [formule Free d’Ably](https://ably.com/docs/platform/pricing/free), [comptage des messages d’Ably](https://ably.com/docs/platform/pricing/message-counting), [limites d’Ably](https://ably.com/docs/platform/pricing/limits), [tarifs des Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing), [fermeture de la plateforme PartyKit](https://docs.partykit.io/guides/deploy-to-cloudflare). Lu le 19 décembre 2026.

## Ce qui est prêt

| Fichier | Rôle |
| --- | --- |
| [src/server.ts](src/server.ts) | Le relais. Une salle par match, deux places (hôte et invité). Il vérifie l’origine et le laissez-passer, fait passer les paquets binaires à l’autre joueur, prévient quand l’autre arrive ou part, et remplace une ancienne connexion lors d’une reconnexion. Hibernation activée : une salle silencieuse ne coûte rien. |
| [src/pass.ts](src/pass.ts) | Vérifie le laissez-passer signé (HMAC) que délivre la mise en relation. Sans lui, personne ne peut entrer dans une salle. |
| [wrangler.jsonc](wrangler.jsonc) | Configuration Cloudflare, avec des Durable Objects adossés à SQLite comme l’exige le plan gratuit. |
| [client/relayLink.ts](client/relayLink.ts) | Le remplaçant de `DirectLink` côté jeu, avec la même interface pour `Room`. Il regroupe les messages toutes les 50 ms, ne garde que le dernier instantané et se reconnecte seul pendant une dizaine de secondes. |
| [client/frames.ts](client/frames.ts) | Le format de regroupement des messages. |
| [tests/](tests/) | 5 tests : regroupement, laissez-passer signé par Neon et vérifié par le relais, client. |

Le serveur n’a pas encore été compilé ni lancé avec `wrangler`. Les tests couvrent le format, le laissez-passer et le client.

## Se trouver : Neon, Redis ou le relais lui-même

Le relais ne fait que transporter. Il faut toujours un service qui met deux joueurs ensemble et leur donne le même nom de salle et chacun un laissez-passer.

1. **Neon, déjà prêt.** [neon/lib/quick.mjs](../neon/lib/quick.mjs) avec `transport:'relay'` gère la file et renvoie `relay:{room, role, exp, sig}` à chaque joueur. Il faut seulement que `RELAY_SECRET` soit le même sur Vercel et sur Cloudflare. Voir [neon/README.md](../neon/README.md).
2. **Redis (Upstash), plus tard.** Même logique, en un seul script Lua appelé avec `EVAL` par l’API REST d’Upstash, pour que la prise d’un adversaire soit atomique :

   ```lua
   -- KEYS[1] = pg:queue:<mode>:<règle>   ARGV = ticket, club, salle, maintenant (ms)
   while true do
     local t = redis.call('ZRANGE', KEYS[1], 0, 0)[1]
     if not t then break end
     redis.call('ZREM', KEYS[1], t)
     if redis.call('EXISTS', 'pg:quick:' .. t) == 1 then
       redis.call('HSET', 'pg:quick:' .. t, 'status', 'matched', 'room', ARGV[3], 'partner_club', ARGV[2])
       return {'guest', t, redis.call('HGET', 'pg:quick:' .. t, 'club')}
     end
   end
   redis.call('HSET', 'pg:quick:' .. ARGV[1], 'status', 'waiting', 'club', ARGV[2])
   redis.call('EXPIRE', 'pg:quick:' .. ARGV[1], 30)
   redis.call('ZADD', KEYS[1], ARGV[4], ARGV[1])
   return {'host', ARGV[1]}
   ```

   L’hôte relance toutes les secondes (`EXPIRE` à 30 s) et reçoit sa salle quand son ticket passe à `matched`. Le compteur en ligne tient en `ZADD pg:online <maintenant> <onglet>`, `ZREMRANGEBYSCORE` des plus vieux de 45 s et `ZCARD`.
3. **Le relais lui-même, en option.** Une seconde salle PartyServer « Lobby » pourrait tenir la file et compter les joueurs en ligne par leurs connexions ouvertes, sans base de données. C’est la plus simple à faire vivre, mais chaque minute passée dans le menu compte alors dans le quota Cloudflare.

Mon conseil : garder Upstash pour le Wi-Fi tel quel, et prendre Neon pour la partie rapide le jour où on la branche, puisqu’il garde aussi les profils et les classements.

## Mettre en service

Tout se fait sur le compte Cloudflare de LN, avec la formule **Workers Free**. Rien n’a été créé.

1. Créer un compte Cloudflare, puis dans ce dossier : `npm install`, `npx wrangler login`.
2. Choisir un secret partagé (`openssl rand -base64 32`). Le donner au relais avec `npx wrangler secret put RELAY_SECRET`, et le même dans Vercel sous `RELAY_SECRET`.
3. Vérifier `ALLOWED_ORIGINS` dans [wrangler.jsonc](wrangler.jsonc) (le site du jeu), puis `npm run deploy`. Wrangler affiche l’adresse du relais, du type `https://petit-goal-relay.<compte>.workers.dev`.
4. Brancher la partie rapide côté Neon (voir [neon/README.md](../neon/README.md)) avec `transport:'relay'`.

## Brancher dans le jeu

1. Copier [client/frames.ts](client/frames.ts) et [client/relayLink.ts](client/relayLink.ts) dans `src/`.
2. Dans [src/duo.ts](../src/duo.ts), là où le jeu crée `new DirectLink(role, room.receive)` puis `room.attach(peer)`, créer à la place `new RelayLink(adresseDuRelais, relay, room.receive)` pour une partie rapide hors du Wi-Fi. `relay` est le laissez-passer reçu de `/api/quick`. `Room` ne change pas : il reçoit les mêmes `{"kind":"linked"}` et `{"kind":"lost"}`.
3. Garder la connexion directe pour **Sur le même Wi-Fi** : elle est gratuite et plus rapide. Le relais ne sert qu’entre inconnus.
4. Ajouter l’adresse du relais à la politique de sécurité du site si elle limite `connect-src`.

## Limites

- **Latence.** Les paquets font un détour par Cloudflare. La salle s’installe près du premier joueur connecté. L’invité garde son recul de 100 ms et sa correction, et le regroupement ajoute jusqu’à 50 ms à ses commandes.
- **Quota gratuit.** Les chiffres plus haut sont des estimations pour un match de 3 minutes. Les tirs au but et les revanches allongent la séance.
- **Triche.** Le relais ne lit pas le match. Le résultat compte pour les classements seulement si les deux appareils l’envoient pareil (voir [neon/lib/matches.mjs](../neon/lib/matches.mjs)).
