# Mesure d’audience

Phase 0 du [plan produit](../PLAN-PRODUIT.md) : mesurer l’état de départ avant d’ajouter profil, XP et défis, pour savoir ensuite si ces fonctions font revenir les joueurs.

## Deux mesures complémentaires

| Mesure | Ce qu’elle donne | Où |
| --- | --- | --- |
| Vercel Web Analytics | Pages vues, pays, appareils | [src/analytics.ts](../src/analytics.ts), tableau de bord Vercel |
| Compteurs Petit Poto | Matchs lancés, terminés, quittés, partages, invitations, retour à J1, J7 et J30 | [src/audience.ts](../src/audience.ts), [api/metrics.js](../api/metrics.js), [server/metrics.mjs](../server/metrics.mjs) |

Les événements personnalisés de Vercel (`track`) demandent une offre payante, et Vercel ne calcule pas de rétention. Les compteurs Petit Poto utilisent donc l’Upstash déjà branché pour les invitations Wi-Fi (`api/duo.js`) et la partie rapide (`api/quick.js`) : aucune nouvelle base, aucune nouvelle variable d’environnement.

## Événements

| Événement | Quand | Données envoyées |
| --- | --- | --- |
| `visit` | Première ouverture du jeu de la journée | Jour de la première visite de ce navigateur, nombre de jours depuis |
| `start` | Lancement d’un match | Mode : `timed` (La Santé), `mini` (Petit Poto), `maracana`, `cup` (Coupe TCHIN-TCHIN), `worldcup` (Coupe du Monde de Maracana), `duo` (à deux), `training` |
| `end` | Fin réglementaire d’un match | Mode et résultat vu du joueur : `win`, `draw`, `loss` (tirs au but compris) |
| `left` | Retour à l’accueil avant la fin | Mode |
| `share` | Photo souvenir d’une victoire en coupe | — |
| `invite` | Création d’un code d’invitation | — |
| `online` | Profil mis en ligne (onglet En ligne du profil) | — |
| `buy` | Achat en POTO COINS à la boutique | Rien : ni l’article, ni le prix |

Le serveur n’incrémente que des totaux par jour (`pg:m:<jour>:…`) et par cohorte de premier jour (`pg:r:<cohorte>:<0|1|7|30>`). Les clés expirent après 400 jours.

## Vie privée

- Aucun identifiant de joueur, aucun cookie, aucun pseudo, aucune adresse IP gardée. Le navigateur garde seulement deux dates : `pg.metrics.first` et `pg.metrics.last`.
- L’adresse IP sert uniquement à limiter le débit (60 événements par minute), sous forme d’empreinte HMAC avec une durée de vie de 65 secondes, comme pour la partie rapide.
- Le serveur n’accepte que les événements de la liste ci-dessus et les requêtes venant du site lui-même.
- La mesure n’est active que sur le site de production, jamais en développement ni dans la version portable.

## Lire l’état de départ

```sh
UPSTASH_REDIS_REST_URL=… UPSTASH_REDIS_REST_TOKEN=… npm run audience -- 14
```

Le script affiche, jour par jour : visites, matchs lancés, terminés et quittés, matchs par visite, taux de matchs terminés, partages, invitations, et la part des navigateurs revenus à J1, J7 et J30 pour la cohorte de ce jour. Les valeurs des variables se trouvent dans Vercel, **Settings → Environment Variables** (`KV_REST_API_URL` et `KV_REST_API_TOKEN` conviennent aussi).

## Indicateurs de départ à relever

Après deux semaines de mesure, noter dans le plan produit :

| Indicateur | Lecture |
| --- | --- |
| Matchs par visite | Engagement d’une session |
| Taux de matchs terminés | Qualité de l’expérience ; un taux bas signale des matchs trop longs ou des abandons |
| Retour à J1, J7, J30 | Capacité à faire revenir ; c’est ce que la phase 1 doit améliorer |
| Partages et invitations | Viralité de départ |

Ces chiffres servent de référence pour juger la phase 1 (profil, XP, défis, carte de résultat) et pour décider de la phase 4 (le plan propose d’attendre un retour à J7 supérieur à 15 %).

## Joueurs en ligne

L’accueil affiche « N joueurs en ligne · M en match » sous le profil, à partir de deux joueurs. Le jeu ([src/presence.ts](../src/presence.ts)) envoie un signal à [api/presence.js](../api/presence.js) au démarrage, à chaque passage entre l’accueil et un match, puis une fois par minute tant que l’onglet est visible ; il prévient de son départ à la fermeture.

- **Données.** L’onglet tire un identifiant au hasard, gardé dans `sessionStorage` (il disparaît avec l’onglet). Le serveur ([server/presence.mjs](../server/presence.mjs)) n’en garde que l’empreinte, dans deux ensembles Upstash (`pg:on:menu`, `pg:on:match`), et l’oublie 75 s après le dernier signal. Rien n’est lié au profil ni à l’adresse IP, qui ne sert qu’à limiter le débit (20 signaux par minute et par réseau).
- **Coût.** Un signal coûte six commandes Upstash (deux pour la limite, quatre pour le compteur). Un onglet ouvert une heure en consomme environ 360 : la formule gratuite d’Upstash couvre donc un peu plus de mille heures de jeu par mois. Au-delà, espacer les signaux ou passer à la formule payante.
- **Hors production.** Rien n’est envoyé en local ni dans la version hors ligne, et le compteur reste caché.
