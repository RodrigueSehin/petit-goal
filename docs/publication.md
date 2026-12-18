# Site et statistiques

Le site indiqué par LN est [petitgoal.lndev.me](https://petitgoal.lndev.me/). Le 18 décembre 2026, le domaine HTTP redirigeait vers HTTPS. Le projet Vite existant était relié à la branche principale du [dépôt](https://github.com/ln-dev7/petit-goal). La précédente publication portait le commit `a3fbe9d`. Les parties se jouent dans le navigateur contre l’IA.

## Dépôt public et soutien

Le pied de l’accueil propose un accès discret au dépôt officiel, près de la signature de LN. Les deux liens ouvrent un nouvel onglet sans interrompre le jeu. Le [fichier de soutien](../.github/FUNDING.yml) indique à GitHub la [page Chariow de LN](https://lndev.mychariow.shop/prd_3cu1s0). GitHub gère l’affichage du [bouton de soutien](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/displaying-a-sponsor-button-in-your-repository). Aucun paiement ne passe par le jeu. Le soutien ne modifie pas les [droits accordés](droits.md).

## Intégration

- Dépendance installée avec `npm install @vercel/analytics`. La version 2.0.1 est verrouillée par [package-lock.json](../package-lock.json). La [notice MIT](../public/licenses/Vercel-Analytics.txt) accompagne la distribution.
- Le point d’entrée du jeu est [main.ts](../src/main.ts). C’est une application TypeScript avec Vite. [analytics.ts](../src/analytics.ts) appelle une fois la fonction JavaScript `inject` de Vercel en mode production. La [documentation de configuration du paquet](https://vercel.com/docs/analytics/package) donne ce point d’entrée pour une application JavaScript.
- La condition exige simultanément une compilation de production, l’origine HTTPS de Petit Goal et l’absence du marqueur propre au fichier autonome. Les essais sur Vite, les aperçus, un fichier ouvert directement et les liens du lanceur Wi-Fi ne chargent aucun script de mesure.
- Le jeu ne commande que les pages vues. Il retire la recherche et le fragment de l’URL dans `beforeSend`. Aucune statistique de score, de touche ou de manette n’est envoyée par le jeu. Ne jamais communiquer de clé, de jeton ni d’adresse de test privée. Si le domaine change, adapter la condition et le test ensemble.
- Le [guide Vercel](https://vercel.com/docs/analytics/quickstart) distingue l’activation du service et le déploiement du code. Le projet indiquait déjà Web Analytics activé lors de l’intégration. Aucun abonnement ni réglage de facturation modifié.

## Vérifications

1. Lancer `npm run portable`, puis `PETIT_GOAL_SOAK=1 npm test`. Le [test d’interface](../tests/interface.test.mjs) fournit un document factice au client Vercel, vérifie un seul script sur le domaine principal et aucun chargement sur les autres origines. Il ne produit pas de visite.
2. Après les commits, envoyer la branche une seule fois. Comparer le statut Vercel du commit avec le déploiement de production. Vérifier que le site affiche le nouveau menu et que la réponse à `/_vercel/insights/script.js` est un script valide.
3. Dans le tableau Web Analytics du projet, contrôler les visites après des ouvertures réelles. Un navigateur qui bloque la mesure peut tout de même jouer. Le succès HTTP du script seul ne garantit pas l’apparition d’une visite dans les statistiques.
