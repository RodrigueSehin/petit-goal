# Suite de Petit Poto

## 18 décembre 2026 · 0.8.0

La [revue des quinze étapes](revision-08.md) précise les réalisations, les corrections de la relecture, les mesures et ce qui reste à valider sur matériel. Les [décisions](decisions.md) expliquent les changements de règles. Les jalons précédents restent ici pour l'historique.

## Priorités après 0.7.0

1. Commencer par les [deux mesures graphiques du contrôle 24](revision-07.md), puis mesurer deux minutes sur un Android de milieu de gamme, en 3 contre 3 puis avec les deux gardiens. Archiver les temps de trame et la chauffe. Comparer la coupe à 90° et les reprises de volée entre les deux modèles.
2. Compléter la [grille matérielle](reseau.md) sur iPhone, Android, Windows et Mac. Tester refus caméra, second plan et reprise à 29 secondes. Tester deux manettes physiques.
3. Reprendre la réception du gardien sur le flanc, les chutes, les torsades et les plis aux hanches, puis ajouter les captations avec l’accord des joueurs. L’étape 8 attend les vidéos de LN.
4. Après vérification de l’accès et du solde ElevenLabs, enregistrer les dix ambiances régionales dans l’ordre de la [liste des stades](stades.md) et documenter chaque prise dans le [journal](sons.md).

## Historique des propositions

Les [résultats de la 0.7.0](revision-07.md) précisent ce qui est désormais disponible. Aucune de ces étapes ne lance de service ni de dépense.

## 1. Valider les sensations sur le matériel visé

| Question | Essai proposé | Décision à prendre |
| --- | --- | --- |
| La sortie est-elle lisible ? | Faire sortir Yvan, relancer puis se faire contrer | Mesurer si le retour laisse une ouverture exploitable sans condamner chaque prise de risque |
| Les six défis enseignent-ils les commandes ? | Laisser un débutant atteindre le jeu libre sur chaque périphérique | Relever les étapes répétées et les erreurs de compréhension |
| Le gardien est-il juste ? | Alterner angles, face-à-face, tirs en course et frappes puissantes sur les trois niveaux face à un humain | Comparer les tirs cadrés, prises, parades et secondes chances aux [mesures isolées](simulation.md) |
| Le rendu animé reste-t-il lisible ? | Basculer de jour et de soir sur un écran de téléphone, observer les épaules, l’ourlet et les jambes en glissade | Ajuster les traits et les ombres selon la taille affichée |
| La spéciale est-elle compréhensible ? | Regarder les huit gestes en galerie, reprendre la manette et lancer Flèche après une prise | Contrôler que la visée et le délai de recharge sont compris |
| La caméra garde-t-elle les bonnes options de passe ? | Filmer une relance, une touche proche et un contre rapide dans les trois vues | Ajuster anticipation, recul ou vitesse de suivi dans scene.ts |
| Les gestes répondent-ils ? | Faire plusieurs passes en courant, maintenir Tir puis le relâcher tôt, jouer une séance avec la DualSense et avec les pouces | Ajuster la zone morte du stick et le seuil de charge |
| Les fautes semblent-elles justes ? | Relever les actions contestées, enregistrer placements, vitesses, camp, graine et verdict puis les rejouer en test | Modifier un seuil à la fois et conserver un cas de non-régression par erreur |
| L’ambiance reste-t-elle discrète ? | Comparer écouteurs, haut-parleurs du Mac et deux téléphones | Ajuster les gains et le délai entre commentaires, écouter les formulations avec des joueurs camerounais |
| Les appareils chauffent-ils ? | Mesurer cadence, mémoire et temps de chargement pendant dix minutes sur un Android et un iPhone | Définir un niveau économique, viser 30 images/s stables au minimum sur les appareils choisis |

## 2. Améliorer la production visuelle

- Enregistrer les références de course et de contrôle avec des personnes volontaires. Pour la suite, travailler un squelette avec déformation continue des épaules et des genoux. Garder les tests de position de paume et de stabilité des appuis.
- Vérifier les silhouettes, la lisibilité des deux camps et l’absence de traversées du tissu sur chaque animation. Ajouter des variantes de célébration seulement après validation de la première.
- Préparer des coiffures et des accessoires moins détaillés pour les personnages éloignés. Comparer le gain de temps de rendu à la perte de détails en photo et en mouvement.
- Ajouter une option de réglage séparé pour les voix, les bruits de terrain et le public si les essais le justifient.

## 3. Préparer la distribution

Contrôler la diffusion du [site indiqué par LN](publication.md), les règles de confidentialité et les droits des éléments sonores. Contrôler les pages depuis un téléphone sans les fichiers du développeur, les chargements lents, les interruptions, les droits des voix et les mentions. Le HTML autonome et le Wi-Fi restent utiles pour des essais locaux.

Le jeu à plusieurs personnes sur Internet est une suite possible. Un premier essai opposerait deux personnes, une par équipe, chacune avec deux partenaires contrôlés par l’ordinateur. Il faudrait définir l’autorité du serveur sur le score, la prédiction des déplacements, la resynchronisation, la gestion d’une déconnexion et la durée de vie des invitations. Mesurer la latence réelle avant de choisir l’hébergement et son budget.
